import '../identity.js';
import {CP_WEAPON_DATA} from '../combat/arsenal.js';
import {VintageAssets} from './atlas.js';
import {loadOperator} from './inspector-operator-render.js';
import {openLog, selection, tags} from './inspector-operator-log.js';
import {createLineup} from './inspector-operator-lineup.js';

const $ = id => document.getElementById(id);
const make = (tag, text, css) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (css) el.className = css;
  return el;
};
const pressed = id => $(id).getAttribute('aria-pressed') === 'true';
const press = (id,on) => $(id).setAttribute('aria-pressed',String(on));
const directions = ['Front','Front left','Left','Rear left','Rear','Rear right','Right','Front right'];
const everyAngle = directions.map((_,i)=>i);
const actionLabels = {idle:'Idle', fireLeft:'Fire left', rearPistol:'Rear pistol reaction',
  sheetWalk:'Walk · original', sheetRaisedWalk:'Raised walk · original'};
const title = id => id.replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/^./,c=>c.toUpperCase());
const actionName = id => actionLabels[id] || title(id);
const {guns} = CP_WEAPON_DATA;
const equipment = {base:'Base poses', unarmed:'Unarmed', c4:'C4', defusal_kit:'Defusal kit',
  ballistic_shield:'Ballistic shield', frag_grenade:'Frag grenade', stun_grenade:'Stun grenade',
  smoke_grenade:'Smoke grenade', combat_knife:'Combat knife'};
const gunId = item => item.replace(/_suppressed$/,'');
function itemName(item) {
  const gun = guns[gunId(item)];
  return gun ? gun.name+(gun.id!==item?' · Suppressed':'') : equipment[item] || title(item);
}
function category(item) {
  return guns[gunId(item)]?.category || (['base','unarmed'].includes(item)?'Body':'Equipment');
}
const categories = {Rifle:'Rifles',Sniper:'Sniper rifles',SMG:'SMGs',Shotgun:'Shotguns',
  'Machine gun':'Machine guns',Pistol:'Pistols',Equipment:'Equipment',Body:'Body'};
const intro = new URLSearchParams(location.search);
const buy = new Image();
buy.src = 'assets/hud/items/buy_atlas.png';
const state = {operator:'gi_7',item:'kestrel_m4',action:'idle',frame:1,direction:0};
let roster, characters, variants, log, model, clip, request = 0, playing = false;
let elapsed = 0, tick = 0, raf, toastTimer, pan = {x:0,y:0}, drag;
const poses = new Map();
let lensPoint;
const rows = new Map(), cells = new Map();
const choices = operator => roster.heldItems[operator] ? variants : ['base'];
const activeDirections = () => clip.directions || everyAngle;
const loop = (value,count) => (value%count+count)%count;
const characterName = skin => characters.get(skin)?.name || skin;
const fallback = (skin,item) => item!=='base' && !roster.heldItems[skin]?.includes(item);

function notify(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>$('toast').hidden=true,3000);
}
function icon(item) {
  const rect = CPItemAtlas.sheets.buy.frames[item];
  if (!rect) {
    const mark = make('span');
    mark.innerHTML = '<svg aria-hidden="true"><use href="#mark"/></svg>';
    return mark;
  }
  const image = make('canvas');
  image.width = rect[2];
  image.height = rect[3];
  image.getContext('2d').drawImage(buy,...rect,0,0,rect[2],rect[3]);
  image.setAttribute('aria-label',itemName(item)+' reference');
  return image;
}
function optionGroup(select,label) {
  const group = make('optgroup');
  group.label = label;
  select.append(group);
  return group;
}
function buildCatalog() {
  characters = new Map();
  const groups = [
    ['Spec-Ops',roster.OPS],['Mercs',roster.MRC],['Special',roster.special],
    ['Hostages',roster.hostages],['NPCs',Object.keys(roster.vintageNPCs)]
  ];
  for (const [team,skins] of groups) {
    const group = optionGroup($('operator'),team);
    for (const skin of skins) {
      if (characters.has(skin)) continue;
      const name = roster.vintageNPCs[skin] || (team==='Hostages'?title(skin).replace(/ [a-d]$/,c=>c.toUpperCase()):CPIdentity.unit(skin));
      characters.set(skin,{name,team,index:characters.size});
      group.append(new Option(name,skin));
    }
  }
  const ids = [...new Set([...Object.values(roster.heldItems).flat(),'base'])];
  variants = Object.keys(categories).flatMap(group=>ids.filter(id=>category(id)===group));
}
function buildLibrary() {
  const {operator,item} = state;
  const actor = characters.get(operator);
  $('operator').value = operator;
  $('portrait').hidden = actor.index>=9;
  $('portrait').style.backgroundPositionX = 100*actor.index/8+'%';
  $('items').replaceChildren();
  $('mobile-item').replaceChildren();
  rows.clear();
  const items = choices(operator);
  let group, heading;
  for (const id of items) {
    const label = categories[category(id)];
    if (group?.label!==label) {
      group = optionGroup($('mobile-item'),label);
      heading = make('h3',label);
      $('items').append(heading);
    }
    group.append(new Option(itemName(id),id));
    const button = make('button');
    const thumb = make('span',null,'thumb');
    thumb.append(icon(id));
    const status = make('b');
    button.append(thumb,make('span',itemName(id)),status);
    button.dataset.item = id;
    button.onclick = () => choose({...state,item:id});
    $('items').append(button);
    rows.set(id,{button,status,heading});
  }
  $('mobile-item').disabled = items.length===1;
  $('mobile-item').value = item;
  $('search').disabled = items.length===1;
  $('total').textContent = items.length;
  filterItems();
}
function filterItems() {
  const term = $('search').value.trim().toLowerCase();
  const visible = new Set();
  for (const [id,{button,heading}] of rows) {
    button.hidden = !(itemName(id)+' '+id+' '+categories[category(id)]).toLowerCase().includes(term);
    heading.hidden = true;
    if (!button.hidden) visible.add(heading);
  }
  visible.forEach(heading=>heading.hidden=false);
  $('no-results')?.remove();
  if (!visible.size) {
    const p = make('p','No matching items.');
    p.id='no-results';
    $('items').append(p);
  }
}
function counts() {
  const {operator,item} = state;
  for (const [id,{button,status}] of rows) {
    const {seen,flagged} = log.item(operator,id);
    const extra = fallback(operator,id);
    status.dataset.kind = flagged?'flag':seen?'pass':extra?'prop':'';
    status.textContent = flagged?'⚑ '+flagged:seen?seen+' ✓':extra?'PROP':'';
    button.title = [itemName(id),extra?'Separate weapon prop':'',seen?seen+' reviewed':'',flagged?flagged+' flagged':''].filter(Boolean).join(' · ');
    button.setAttribute('aria-current',String(id===item));
  }
  const count = log.item(operator,item);
  const total = model && Object.values(model.actions).reduce((n,c)=>n+c.count*(c.directions?.length||8),0);
  $('coverage').textContent = total ? count.seen+' / '+total+' views reviewed · '+count.flagged+' flagged' : '';
  $('flag-count').textContent = log.flagged;
  $('flag-count').classList.toggle('active',!!log.flagged);
  $('checklist').title = log.size+' reviewed · '+log.flagged+' flagged';
}
function pageLink(cell,focus=true) {
  const url = new URL(location.pathname,location.origin);
  url.search = new URLSearchParams(cell);
  if (focus) url.searchParams.set('detail','1');
  return url.href;
}
function syncLink() {
  const url = new URL(pageLink(state,pressed('focus')));
  if (pressed('pixels')) url.searchParams.set('crisp','1');
  if (pressed('scale')) url.searchParams.set('height','1');
  if (!playing && url.href!==location.href) history.replaceState(null,'',url);
}
function linkPeers() {
  const {operator,item} = state;
  const view = new URL('inspector.html',location.href);
  const sound = new URL('sound-inspector.html',location.href);
  if (roster.heldItems[operator] || operator==='vip') view.searchParams.set('operator',operator);
  if (!['unarmed','base'].includes(item)) {
    view.searchParams.set('item',item==='ballistic_shield'?'ballistic_shield_kron_p28':item==='defusal_kit'?'defuse':gunId(item));
    if (item!==gunId(item)) view.searchParams.set('action','idleSuppressed');
    else if (item==='rh_45_covert') view.searchParams.set('action','idle');
    sound.searchParams.set('item',gunId(item));
    sound.searchParams.set('operator',operator);
    if (item!==gunId(item)) sound.searchParams.set('cue','suppressed');
  }
  $('animations-link').href=view.href;
  $('sounds-link').href=sound.href;
}
function fail(error) {
  $('loading').hidden = false;
  $('loading').textContent = 'Could not load this selection. '+error.message;
  $('workspace').setAttribute('aria-busy','false');
  model=clip=null;
  $('angle').textContent='';
  $('source-info').textContent='';
}
async function choose(next) {
  const id = ++request;
  pause();
  const newOperator = !rows.size || next.operator!==state.operator;
  const allowed = choices(next.operator);
  if (!allowed.includes(next.item)) next.item = allowed.includes('kestrel_m4')?'kestrel_m4':'base';
  if (newOperator || rows.get(next.item)?.button.hidden) $('search').value='';
  Object.assign(state,next);
  const {operator,item} = state;
  if (newOperator) buildLibrary();
  else filterItems();
  $('mobile-item').value = item;
  $('workspace').setAttribute('aria-busy','true');
  $('workspace').inert=true;
  $('loading').textContent='Loading sprites…';
  $('loading').hidden=false;
  $('lens').hidden=true;
  $('action').disabled=true;
  $('compare').hidden=!roster.heldItems[operator];
  $('reference').replaceChildren(icon(item));
  $('name').textContent = itemName(item);
  $('name').title = itemName(item);
  const extra = fallback(operator,item);
  $('variant').textContent = characterName(operator)+' · '+(extra?'Separate prop':item==='base'?'Base sheet':'Painted');
  $('variant').dataset.kind = extra?'prop':'';
  linkPeers();
  model=clip=null;
  counts();
  rows.get(item).button.scrollIntoView({block:'nearest'});
  try {
    const active = await loadOperator(operator,item);
    if (id!==request) return;
    model=active;
    $('action').replaceChildren(...Object.keys(model.actions).map(action=>new Option(actionName(action),action)));
    $('action').disabled=false;
    setAction(state.action,state.frame);
    counts();
    $('loading').hidden=true;
    $('workspace').inert=false;
    $('workspace').setAttribute('aria-busy','false');
  } catch (error) { if (id===request) fail(error); }
}
function setAction(action,frame=1) {
  if (!model) return;
  pause();
  const previous = action;
  if (!Object.hasOwn(model.actions,action)) { action='idle'; frame=1; }
  if (action!==previous) notify('That pose is unavailable. Showing idle.');
  clip=model.actions[action];
  state.action=action;
  if (!activeDirections().includes(state.direction)) state.direction=activeDirections()[0];
  $('action').value=action;
  $('scrub').max=clip.count;
  $('fps').textContent=Number(clip.fps.toFixed(2))+' fps';
  for (const id of ['toggle','before','after','scrub']) $(id).disabled=clip.count===1;
  $('scale').hidden = !['crouchWalk','raisedCrouchWalk'].includes(action) && !(state.item==='defusal_kit' && action==='objectiveRaisedKneeling');
  $('angles').classList.toggle('single',activeDirections().length===1);
  cells.forEach(({button},i)=>button.hidden=!activeDirections().includes(i));
  recenter();
  setFrame(Math.min(Math.max(1,frame),clip.count));
}
function paint(target,source) {
  if (target.width!==source.width || target.height!==source.height) {
    target.width=source.width; target.height=source.height;
  }
  const ctx=target.getContext('2d');
  ctx.clearRect(0,0,target.width,target.height);
  ctx.drawImage(source,0,0);
}
function setFrame(frame) {
  state.frame=frame;
  poses.clear();
  for (const i of activeDirections()) {
    const pose=model.render(state.action,frame-1,i,{gameScale:pressed('scale')});
    poses.set(i,pose);
    const {canvas,dimensions}=cells.get(i);
    paint(canvas,pose.canvas);
    dimensions.textContent=pose.width+' × '+pose.height;
  }
  $('scrub').value=frame;
  $('frame').textContent=frame+' / '+clip.count;
  updateSelection();
  layout();
  if (lensPoint && !$('lens').hidden) magnify(lensPoint);
}
function updateSelection() {
  if (!clip) return;
  const {direction}=state;
  const pose=poses.get(direction);
  const angles=activeDirections();
  let remaining=0;
  for (const i of angles) {
    const {button,dot}=cells.get(i);
    const review=log.get({...state,direction:i});
    dot.className='dot'+(review===1?' pass':review?' flag':'');
    if (!review) remaining++;
    button.setAttribute('aria-current',String(direction===i));
    button.title=directions[i]+' · '+(review===1?'Passed':review?'Flagged':'Unreviewed')+' · Double-click for detail';
  }
  const review=log.get(state);
  $('angle').textContent=directions[direction]+' · '+direction*45+'°';
  $('angle').append(make('span',review===1?'Passed':review?'Flagged':'Unreviewed',review===1?'pass':review?'flag':''));
  $('source-info').textContent=pose.width+' × '+pose.height+' px · '+pose.layer+' · '+actionName(state.action);
  $('source-info').title=pose.sources.join('\n')+'\nRow '+(pose.row+1)+', column '+(pose.column+1);
  $('clear').hidden=!review;
  $('pass').disabled=review===1;
  $('batch').hidden=pressed('focus');
  $('batch').firstChild.nodeValue=remaining?'Pass '+remaining+' & next':'Next frame';
  $('turn-prev').hidden=$('turn-next').hidden=angles.length===1;
  if (pressed('focus')) paint($('big'),pose.canvas);
  syncLink();
}
function selectDirection(i) {
  if (!clip || !poses.has(i)) return;
  state.direction=i;
  updateSelection();
}
function turn(delta) {
  const ids=activeDirections();
  selectDirection(ids[loop(ids.indexOf(state.direction)+delta,ids.length)]);
}
function focus(on) {
  press('focus',on);press('all',!on);
  $('stage').classList.toggle('focus',on);
  $('detail').hidden=!on;
  $('lens').hidden=true;
  recenter();
  updateSelection();
  layout();
}
function recenter() { pan={x:0,y:0}; drag=null; }
function layout() {
  if (!clip) return;
  const detail=pressed('focus');
  const {button,canvas}=cells.get(activeDirections()[0]);
  const w=button.clientWidth,h=button.clientHeight;
  const k = Math.min((h-(detail?3:Math.min(39,h*.20)))/(.87*canvas.height),w*.97/canvas.width);
  for (const i of activeDirections()) {
    const el=cells.get(i).canvas;
    el.style.width=Math.max(1,Math.round(el.width*k))+'px';
    el.style.height=Math.max(1,Math.round(el.height*k))+'px';
  }
  if (detail) {
    const view=$('viewport'),big=$('big');
    const scale=Number($('zoom').value)||Math.min(view.clientWidth/big.width,view.clientHeight/big.height);
    const width=Math.round(big.width*scale),height=Math.round(big.height*scale);
    big.style.width=width+'px';big.style.height=height+'px';
    const clamp=(v,limit)=>Math.min(limit,Math.max(-limit,v));
    pan.x=clamp(pan.x,Math.max(0,width-view.clientWidth*.6)/2);
    pan.y=clamp(pan.y,Math.max(0,height-view.clientHeight*.6)/2);
    big.style.marginLeft=pan.x+'px';big.style.marginTop=pan.y+'px';
  }
}
function buildCells() {
  directions.forEach((name,i)=>{
    const button=make('button'),canvas=make('canvas'),dot=make('span',null,'dot');
    const caption=make('div',name,'caption'),dimensions=make('span',null,'dimensions');
    caption.append(make('span',i*45+'°'));
    button.dataset.direction=i;
    button.setAttribute('aria-label',name+' '+i*45+' degrees');
    button.append(canvas,caption,dimensions,dot);
    button.onclick=()=>selectDirection(i);
    button.ondblclick=()=>focus(true);
    cells.set(i,{button,canvas,dot,dimensions});
    $('angles').append(button);
  });
  new ResizeObserver(layout).observe($('stage'));
}
function pause() {
  if (!playing) return;
  playing=false;
  cancelAnimationFrame(raf);
  $('toggle').querySelector('use').setAttribute('href','#play');
  $('toggle').setAttribute('aria-label','Play');
  syncLink();
}
function play() {
  if (!clip || clip.count<=1) return;
  if (playing) return pause();
  playing=true; tick=performance.now();elapsed=0;
  $('toggle').querySelector('use').setAttribute('href','#pause');
  $('toggle').setAttribute('aria-label','Pause');
  const animate=now=>{
    if (!playing) return;
    elapsed+=Math.min(250,now-tick)*Number($('speed').value)*clip.fps/1000;
    tick=now;
    if (elapsed>=1) {
      setFrame(loop(state.frame-1+Math.floor(elapsed),clip.count)+1);
      elapsed%=1;
    }
    raf=requestAnimationFrame(animate);
  };
  raf=requestAnimationFrame(animate);
}
function step(delta) {
  if (!clip) return;
  pause();
  setFrame(loop(state.frame-1+delta,clip.count)+1);
}
function itemStep(delta) {
  const items=choices(state.operator);
  choose({...state,item:items[loop(items.indexOf(state.item)+delta,items.length)]});
}
function nextPose(delta) {
  if (!model) return;
  const list=Object.keys(model.actions);
  setAction(list[loop(list.indexOf(state.action)+delta,list.length)]);
}

function reviewChanged() {
  counts();
  updateSelection();
}
function passFrame() {
  if (!clip) return;
  pause();
  if (log.get(state) && log.get(state)!==1 && !confirm('Mark this frame as passed and remove its flag?')) return;
  log.change(state,1);
  reviewChanged();
}
function passAndAdvance() {
  if (!clip || pressed('focus')) return;
  pause();
  log.pass(activeDirections().map(direction=>({...state,direction})));
  reviewChanged();
  if (state.frame<clip.count) return step(1);
  if (Object.keys(model.actions).at(-1)!==state.action) return nextPose(1);
  const list=choices(state.operator);
  const item=list[list.indexOf(state.item)+1];
  if (item) return choose({...state,item,action:'idle',frame:1});
  notify('End of '+characterName(state.operator)+'’s sheets.');
}
function describe(s) {
  return characterName(s.operator)+' · '+itemName(s.item);
}
function coordinates(s) {
  return [actionName(s.action),directions[s.direction]+' '+s.direction*45+'°','Frame '+s.frame].join(' · ');
}
function openFlag() {
  if (!clip) return;
  pause();
  const review=log.get(state), pose=poses.get(state.direction);
  $('context').textContent=describe(state);
  $('location').textContent=coordinates(state);
  $('source').textContent=pose.sources.map(f=>f.replace('assets/vintage/','')).join(' + ');
  paint($('proof'),pose.canvas);
  $('note').value=review?.note || '';
  $('note').setCustomValidity('');
  for (const input of $('tags').querySelectorAll('input')) input.checked=review?.tags?.includes(input.value)||false;
  $('defect').showModal();
}
function saveFlag(e) {
  e.preventDefault();
  const selected=[...$('tags').querySelectorAll(':checked')].map(el=>el.value);
  const note=$('note').value.trim();
  if (!selected.length && !note) {
    $('note').setCustomValidity('Pick an issue or leave a note.');
    $('note').reportValidity();
    return;
  }
  log.change(state,{tags:selected,note});
  $('defect').close();
  reviewChanged();
  notify('Flag saved · '+coordinates(state));
}
function showReviews() {
  $('summary').textContent=log.flagged+' flagged · '+(log.size-log.flagged)+' passed';
  $('export').disabled=!log.size;
  const list=$('log'), filter=$('filter').value;
  list.replaceChildren();
  const matches=log.entries().filter(([,r])=>filter==='all'||(filter==='pass')===(r===1));
  let index=0;
  function more() {
    for (const [id,r] of matches.slice(index,index+75)) {
      const target=selection(id), button=make('button');
      button.append(make('span',r===1?'Passed  ·  ':'Flagged  ·  ',r===1?'pass':'flag'),describe(target));
      button.append(make('small',coordinates(target)));
      if (r!==1) button.append(make('small',[...r.tags,r.note].filter(Boolean).join(' · ')));
      button.onclick=()=>{
        $('reviews').close();
        focus(true);
        choose(target);
      };
      list.append(button);
    }
    index+=75;
    if (index<matches.length) {
      const next=make('button','Show more');
      next.onclick=()=>{ next.remove(); more(); };
      list.append(next);
    }
  }
  more();
  if (!matches.length) list.append(make('p',filter==='flag'?'No flagged frames. Select a direction and press F to flag a problem.':'No matching reviews.'));
  list.scrollTop=0;
}
function download(blob,filename) {
  const a=make('a');
  a.href=URL.createObjectURL(blob); a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function setupReview() {
  for (const tag of tags) {
    const label=make('label'), input=make('input');
    input.type='checkbox';input.value=tag;
    label.append(input,tag);
    $('tags').append(label);
  }
  $('issue-form').onsubmit=saveFlag;
  $('issue-form').oninput=()=>$('note').setCustomValidity('');
  $('flag').onclick=openFlag;
  $('pass').onclick=passFrame;
  $('batch').onclick=passAndAdvance;
  $('clear').onclick=()=>{
    if (!clip) return;
    pause();
    if (log.get(state)!==1 && !confirm('Clear the flag and notes for this frame?')) return;
    log.change(state,null);
    reviewChanged();
  };
  $('checklist').onclick=()=>{
    pause();showReviews();$('reviews').showModal();
  };
  $('filter').onchange=showReviews;
  $('export').onclick=()=>{
    download(new Blob([log.serialize(pageLink)],{type:'application/json'}),'chokepoint-operator-reviews.json');
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const file=$('file').files[0];
    $('file').value='';
    if (!file) return;
    try {
      const added=log.merge(JSON.parse(await file.text()));
      showReviews();reviewChanged();
      $('storage').textContent=added+' reviews imported. Existing flags were kept.';
    } catch (error) {
      $('storage').textContent='Import failed. '+error.message;
    }
  };
  $('copy').onclick=async()=>{
    if (!clip) return;
    pause();
    try { await navigator.clipboard.writeText(location.href); notify('Frame link copied'); }
    catch { prompt('Copy frame link',location.href); }
  };
  $('save').onclick=()=>{
    if (!clip) return;
    pause();
    const {operator,item,action,frame,direction}=state;
    const file=[operator,item,action,frame,direction*45+'deg'].join('-')+'.png';
    model.render(action,frame-1,direction).canvas.toBlob(blob=>download(blob,file));
  };
}
function magnify(e) {
  lensPoint=e;
  const canvas=e.target.closest('#angles button')?.querySelector('canvas') ||
    (e.target===$('viewport')?$('big'):null);
  const lens=$('lens');
  if (!canvas || !pressed('zoomLens') || !clip || drag) {lens.hidden=true;return;}
  const rect=canvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)*canvas.width/rect.width, y=(e.clientY-rect.top)*canvas.height/rect.height;
  const ctx=lens.getContext('2d');
  ctx.clearRect(0,0,200,200);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(canvas,100-4*Math.floor(x),100-4*Math.floor(y),canvas.width*4,canvas.height*4);
  lens.hidden=false;
  lens.style.left=(e.clientX+225>innerWidth?e.clientX-216:e.clientX+16)+'px';
  lens.style.top=Math.max(0,Math.min(innerHeight-201,e.clientY-100))+'px';
}
function bindDisplay() {
  $('all').onclick=()=>focus(false);
  $('focus').onclick=()=>focus(true);
  $('turn-prev').onclick=()=>turn(-1);
  $('turn-next').onclick=()=>turn(1);
  $('zoom').onchange=()=>{recenter();layout();};
  $('center').onclick=()=>{recenter();layout();};
  const changeZoom=delta=>{
    const zoom=$('zoom');
    zoom.selectedIndex=Math.max(0,Math.min(zoom.length-1,zoom.selectedIndex+delta));
    layout();
  };
  $('larger').onclick=()=>changeZoom(1);
  $('smaller').onclick=()=>changeZoom(-1);
  const viewport=$('viewport');
  viewport.onpointerdown=e=>{
    viewport.setPointerCapture(e.pointerId);
    drag={x:e.clientX-pan.x,y:e.clientY-pan.y};
  };
  viewport.onlostpointercapture=()=>drag=null;
  viewport.onpointermove=e=>{
    if (drag) {pan={x:e.clientX-drag.x,y:e.clientY-drag.y};layout();}
  };
  $('zoomLens').onclick=()=>{
    press('zoomLens',!pressed('zoomLens'));
    $('lens').hidden=true;
  };
  $('stage').onpointermove=magnify;
  $('stage').onpointerleave=()=>$('lens').hidden=true;
  $('pixels').onclick=()=>{
    press('pixels',!pressed('pixels'));
    $('stage').classList.toggle('crisp',pressed('pixels'));
    syncLink();
  };
  $('scale').onclick=()=>{press('scale',!pressed('scale'));setFrame(state.frame);};
  const swatches=document.querySelectorAll('.swatches button');
  for (const button of swatches) button.onclick=()=>{
    $('stage').dataset.bg=button.dataset.bg;
    for (const s of swatches) s.setAttribute('aria-pressed',String(button===s));
  };
}
function keydown(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') ||
      e.target.closest('select,textarea,input:not([type=range])') || !clip) return;
  const key=e.key.toLowerCase();
  if (/^[1-8]$/.test(key)) return selectDirection(Number(key)-1);
  if (key==='enter' && e.target.closest('button') && !e.target.closest('#angles')) return;
  const commands = {
    ' ':play,arrowleft:()=>step(-1),arrowright:()=>step(1),j:()=>itemStep(-1),k:()=>itemStep(1),
    '[':()=>nextPose(-1),']':()=>nextPose(1), enter:()=>focus(true),escape:()=>focus(false),
    g:()=>focus(false),m:()=>$('zoomLens').click(),p:()=>$('pixels').click(),c:()=>$('compare').click(),
    f:openFlag,a:e.shiftKey?passAndAdvance:passFrame,'?':()=>$('help').click()
  };
  if (!Object.hasOwn(commands,key)) return;
  e.preventDefault();
  if (!e.repeat || key.startsWith('arrow')) commands[key]();
}
async function start() {
  [roster]=await Promise.all([VintageAssets.getRoster(),buy.decode()]);
  buildCatalog();
  log=openLog(({operator,item})=>characters.has(operator)&&choices(operator).includes(item),message=>{
    $('storage').textContent=message;
    notify(message);
  });
  buildCells();
  setupReview();
  bindDisplay();
  const lineup=createLineup({roster,log,characterName,directions,choose,syncLink});
  $('compare').onclick=()=>{
    if (!clip || $('compare').hidden) return;
    pause();
    $('lens').hidden=true;
    lineup(state,model,itemName(state.item)+' · '+actionName(state.action),pressed('scale'),pressed('pixels'));
  };
  $('operator').onchange=e=>choose({...state,operator:e.target.value});
  $('mobile-item').onchange=e=>choose({...state,item:e.target.value});
  $('action').onchange=e=>setAction(e.target.value);
  $('search').oninput=filterItems;
  $('before').onclick=()=>step(-1);
  $('after').onclick=()=>step(1);
  $('toggle').onclick=play;
  $('scrub').oninput=e=>{pause();setFrame(+e.target.value);};
  $('help').onclick=()=>{pause();$('shortcuts').showModal();};
  for (const el of document.querySelectorAll('.dismiss')) el.onclick=()=>el.closest('dialog').close();
  document.addEventListener('keydown',keydown);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  const operator=characters.has(intro.get('operator'))?intro.get('operator'):state.operator;
  if (intro.get('crisp')==='1') $('pixels').click();
  press('scale',intro.get('height')==='1');
  focus(intro.get('detail')==='1');
  await choose({operator,item:intro.get('item') || state.item,action:intro.get('action')||'idle',
    frame:parseInt(intro.get('frame'),10)||1,direction:parseInt(intro.get('direction'),10)||0});
  if (intro.get('lineup')==='1') $('compare').click();
}
start().catch(fail);
