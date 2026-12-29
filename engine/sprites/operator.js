import { VintageAssets } from './atlas.js';
import { createOperatorPicker } from './operator-picker.js';

// The training charge uses the active operator's sleeve, glove and skin
// swatches. Neither the atlas pixels nor the arm matte are modified.
function readOperatorCloth(id, image) {
  const size = image.height;
  if (!size || image.width !== size * 3) throw Error('Invalid operator cloth sheet: ' + id);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = size;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(image, 0, 0);
  return {id, size, data: ctx.getImageData(0, 0, canvas.width, size).data};
}

function createArmPainter() {
  const frameCache = new Map(), exposure = new WeakMap();
  const budget = 8 * 1024 * 1024;
  let used = 0;
  const source = canvas(1,1,true).getContext('2d'), mask = canvas(1,1,true).getContext('2d');

  function canvas(w,h,readback=false) {
    const el=document.createElement('canvas'); el.width=w; el.height=h;
    if (readback) el.getContext('2d',{willReadFrequently:true});
    return el;
  }
  function pixels(ctx,image,f) {
    if (ctx.canvas.width!==f.w || ctx.canvas.height!==f.h) {
      ctx.canvas.width=f.w; ctx.canvas.height=f.h;
    } else ctx.clearRect(0,0,f.w,f.h);
    ctx.drawImage(image,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
    return ctx.getImageData(0,0,f.w,f.h);
  }
  const region = red => red < 96 ? 0 : red < 160 ? 1 : 2;
  const luma = (data,i) => (data[i]*54 + data[i+1]*183 + data[i+2]*19) >>> 8;
  function tonalReference(atlas) {
    if (exposure.has(atlas)) return exposure.get(atlas);
    const first = atlas.frames.idle[0];
    const rgb = pixels(source,atlas.image,first).data, uv = pixels(mask,atlas.arms,first).data;
    const hist = Array.from({length:3}, () => new Uint32Array(256));
    const counts = [0,0,0];
    for (let i=0;i<uv.length;i+=4) if (uv[i+3]>=128 && rgb[i+3]>=128) {
      const material=region(uv[i]); hist[material][luma(rgb,i)]++; counts[material]++;
    }
    // One reference per material per weapon makes highlights consistent as
    // the arms move out of frame and back during reload.
    const median = hist.map((bins, material) => {
      if (!counts[material]) return [79,49,118][material];
      let count=0;
      for (let v=0;v<256;v++) if ((count+=bins[v])*2>=counts[material]) return v;
      return 128;
    });
    const curves=median.map(mid => Array.from({length:256}, (_,lum) => [
      Math.pow(Math.min(2.35,Math.max(.18,(lum+8)/(mid+8))),.78),
      Math.max(0,lum-mid)*.12
    ]));
    exposure.set(atlas, curves);
    return curves;
  }

  function clearFrames() {
    frameCache.clear(); used=0;
  }
  function pigment(id,atlas,f,cloth) {
    const address = cloth.id+'/'+id+'/'+f.x+'/'+f.y+'/'+f.w+'/'+f.h;
    if (frameCache.has(address)) {
      const hit=frameCache.get(address); frameCache.delete(address); frameCache.set(address,hit);
      return hit;
    }
    const curves=tonalReference(atlas);
    const rgb=pixels(source,atlas.image,f).data, img=pixels(mask,atlas.arms,f), uv=img.data;
    const {size,data:swatches}=cloth;
    let painted=0;
    for (let i=0;i<uv.length;i+=4) {
      if (!uv[i+3] || !rgb[i+3]) { uv[i+3]=0; continue; }
      const part=region(uv[i]);
      const col=(uv[i+1]*size)>>>8, row=(uv[i+2]*size)>>>8;
      const texel=4*((row*3+part)*size+col);
      const [gain,specular]=curves[part][luma(rgb,i)];
      for(let c=0;c<3;c++) uv[i+c]=swatches[texel+c]*gain+specular;
      painted++;
    }
    const bytes=painted ? rgb.length : 0;
    const result = {image:null,painted,bytes};
    if (painted) {
      result.image=canvas(f.w,f.h);
      result.image.getContext('2d').putImageData(img,0,0);
    }
    while(frameCache.size && (used+bytes>budget || frameCache.size>=128)) {
      const oldest=frameCache.keys().next().value; used-=frameCache.get(oldest).bytes; frameCache.delete(oldest);
    }
    used+=bytes; frameCache.set(address,result);
    return result;
  }
  function paintArms(ctx,id,atlas,f,x,y,w,h,cloth) {
    if (!atlas.arms) return 0;
    const tint=pigment(id,atlas,f,cloth);
    if (tint.image) {
      // Keep the original alpha, including translucent smoke and antialiased
      // edges. Never round-trip unaffected item pixels through ImageData.
      ctx.save();ctx.globalCompositeOperation='source-atop';
      ctx.drawImage(tint.image,0,0,f.w,f.h,x,y,w,h);ctx.restore();
    }
    return tint.painted;
  }

  return {paintArms, clearFrames};
}

// Each arm matte shares its atlas's packing. Red selects sleeve/glove/skin,
// green/blue are garment coordinates and alpha is coverage. The World and
// pickup renderers always use the original item sheet.
async function createOperator(G) {
  const roster = await VintageAssets.getRoster();
  const teams = {OPS:roster.OPS, MRC:roster.MRC, vip:roster.special};
  const groupFor = id => Object.keys(teams).find(team => teams[team].includes(id));
  const ids = Object.values(teams).flat();
  const query = new URLSearchParams(location.search);
  const match = window.__CHOKEPOINT_MAP.mode !== 'practice';
  let side = match ? G.matchRounds?.human?.team || (CPIdentity.side(query.get('team')) === 'MRC' ? 'MRC' : 'OPS') : null;
  let vipRole = !!G.matchRounds?.human?.isVip;
  const key = 'chokepoint.operators.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const choices = {};
  for (const [team, group] of Object.entries(teams)) choices[team] = group.includes(saved?.[team]) ? saved[team] : group[0];
  choices.practice = ids.includes(saved?.practice) ? saved.practice : choices.OPS;
  // The VIP plays on OPS but has an independent uniform preference.
  const role = () => vipRole ? 'vip' : side || 'practice';
  const allowed = () => teams[role()] || ids;
  const requested = query.get('operator');
  function save(id) {
    choices[role()]=id;
    if (!side) choices[groupFor(id)]=id;
    try { localStorage.setItem(key, JSON.stringify(choices)); } catch {}
  }
  if (allowed().includes(requested)) save(requested);
  let skin = choices[role()];
  const cloth = new Map(await Promise.all(ids.map(async id =>
    [id, readOperatorCloth(id, await VintageAssets.operatorImage(id))])));
  const rows = [], painter = createArmPainter();
  const clearFrames = painter.clearFrames;
  function paintArms(ctx,id,atlas,f,x,y,w,h) {
    return painter.paintArms(ctx,id,atlas,f,x,y,w,h,cloth.get(skin));
  }

  function sync() {
    const next=choices[role()];
    if (skin!==next) { skin=next; clearFrames(); G.events.emit('operator:changed', {skin}); }
    if (G.player) G.player.skin=skin;
    const human=G.matchRounds?.human;
    if (human) human.skin=skin;
    const team = groupFor(skin);
    for (const {picker, sides} of rows) {
      picker.show(G.matchRounds && !human ? null : team,skin);
      if (sides) {
        sides.setAttribute('aria-label', globalThis.CZMapLanguage?.language === 'fr' ? 'Choisir son camp' : 'Choose your side');
        for (const button of sides.children) {
          const key = button.value;
          button.textContent = key === 'vip' ? 'VIP' : CPIdentity.name(key);
          button.setAttribute('aria-pressed', String(key === team));
        }
      }
    }
    const practice=document.querySelector('.arsenal-practice');
    if (practice) {
      const url=new URL(practice.href);
      url.searchParams.set('operator',skin); practice.href=url.href;
    }
  }
  function select(id) {
    if (!allowed().includes(id)) return false;
    save(id);
    sync();
    return true;
  }
  function choose(id) {
    if (select(id) && requested) {
      const url = new URL(location.href);
      url.searchParams.set('operator',skin);
      if (side) url.searchParams.set('team',role());
      history.replaceState(history.state,'',url);
    }
  }
  function mount() {
    const anchors = document.querySelectorAll('.m-title .m-actions, [data-s="paused"] .m-actions, #range-operator');
    for (const actions of anchors) {
      if (!actions || rows.some(record=>record.actions===actions)) continue;
      // Training has no team menu of its own. Keep every uniform available.
      let sides;
      if (!match) {
        sides = document.createElement('div');
        sides.className = 'cp-title-teams';
        sides.setAttribute('role','group');
        for (const key of Object.keys(teams)) {
          const button = document.createElement('button');
          button.type = 'button';
          button.value = key;
          button.className = 'btn';
          button.onclick = () => choose(choices[key]);
          sides.append(button);
        }
        actions.before(sides);
      }
      const picker = createOperatorPicker(roster, choose, G.events);
      actions.before(picker.element);
      rows.push({actions,picker,sides});
    }
    sync();
    if (rows.length===2 || document.getElementById('range-operator')) observer.disconnect();
  }
  const observer=new MutationObserver(mount);
  observer.observe(document.body,{childList:true,subtree:true}); mount();
  window.addEventListener('maplanguagechange',sync);
  return {get skin(){return skin;}, get team(){return side || (teams.MRC.includes(skin) ? 'MRC' : teams.OPS.includes(skin) ? 'OPS' : null);}, select, paintArms,
    skinFor:actor => choices[actor.isVip ? 'vip' : actor.team],
    setMatchSide(next,isVip=false) { if (match && (next==='OPS' || next==='MRC')) {side=next; vipRole=!!isVip; sync();} },
    dispose(){window.removeEventListener('maplanguagechange',sync);observer.disconnect();for(const {picker,sides} of rows){picker.element.remove();sides?.remove();}clearFrames();cloth.clear();}
  };
}

export { createOperator, createArmPainter, readOperatorCloth };
