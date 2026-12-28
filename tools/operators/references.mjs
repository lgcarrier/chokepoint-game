// node tools/operators/references.mjs
// Read the current, local game artwork. No match, server or network connection
// is needed. PNGs in output/ are authoring references, never runtime assets.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {CP_WEAPON_DATA} from '../../engine/combat/arsenal.js';
import '../../assets/hud/items/index.js';

const root = new URL('../../assets/',import.meta.url);
const work = new URL('../../output/whole-operators/',import.meta.url);
const output = new URL('references/',work);
const archive = new URL('original/roster/',work);
const archivedCostumes = process.argv.includes('--original-costumes');
const json = async path => JSON.parse(await readFile(new URL(path,root),'utf8'));
const roster = await json('vintage/roster.json');
const skins = [...roster.OPS,...roster.MRC];
// Take the union so an older roster with gaps can supply the same references.
const items = [...new Set(skins.flatMap(skin=>roster.heldItems[skin]))];
const buy = CPItemAtlas.sheets.buy;
const base = id=>id.replace(/_suppressed$/,'');
const suppressed = id=>base(id)!==id;
const label = id=>({unarmed:'Unarmed',c4:'C4'}[id] ??
  CP_WEAPON_DATA.items[base(id)].display_name+(suppressed(id)?' · Suppressed':''));

// Use the runtime's outfit and shield mapping. No copy of the pistol aliases.
globalThis.location = new URL('../../',import.meta.url);
const {VintageAssets} = await import('../../engine/sprites/atlas.js');
const companions = items.filter(id=>VintageAssets.ballisticShieldView(skins[0],base(id),suppressed(id)));
const variants = [...items,...companions.map(id=>'ballistic_shield_'+id)];
const manifest = {directions:['front','front left','left','rear left','rear','rear right','right','front right'],
  items,companions,operators:{}};

async function weapon(skin,item) {
  const team = roster.OPS.includes(skin) ? 'OPS' : 'MRC';
  const shield = item.startsWith('ballistic_shield');
  const companion = shield ? item.slice('ballistic_shield_'.length)||'kron_p28' : null;
  const id = shield ? 'ballistic_shield' : item==='defusal_kit' ? 'defuse' : base(item);
  const key = VintageAssets.viewKey(skin,id,team,companion && base(companion),suppressed(item));
  if (!key) throw Error('Missing first-person sheet for '+skin+'/'+item);
  const meta = await json('vintage/'+key+'.json');
  // The kit is a passive purchase with no idle. Use the fullest visible key
  // once it enters the frame, not the tiny sliver at the start of the action.
  const clip = id==='defuse' ? 'kit_full' : shield || !suppressed(item) ? 'idle' : 'idleSuppressed';
  const index = id==='defuse' ? meta.clips[clip].reduce((best,f,i,list)=>
    f.w*f.h>list[best].w*list[best].h?i:best,0) : 0;
  const icons = companion ? [id,companion] : [item];
  const frame = (clip,index)=>{
    const {x,y,w,h} = meta.clips[clip][index];
    const cell = [x,y,w,h].join(',');
    return {clip,index,w,h,gun:meta.gunFrames?.[cell],hands:meta.frames[cell]};
  };
  const frames = [frame(clip,index)];
  if (shield) frames.push(frame('raised',0));
  if (frames.some(f=>!f.gun || !f.hands) || icons.some(id=>!buy.frames[id]))
    throw Error('Incomplete reference for '+skin+'/'+item);
  const asset = name=>new URL(name,new URL('vintage/'+key+'.json',root)).href.slice(root.href.length);
  return {key,icons,frames,density:meta.density,gun:asset(meta.gunLayer),hands:asset(meta.image)};
}

async function setup({buy,items,companions,skins,labels}) {
  function canvas(width,height) {
    const el = document.createElement('canvas');
    el.width=width; el.height=height;
    return el;
  }
  async function image(path) {
    const response = await fetch('/'+path);
    if (!response.ok) throw Error('Missing atlas '+path);
    return createImageBitmap(await response.blob());
  }
  function place(ctx,source,x,y,w,h) {
    const scale=Math.min(w/source.width,h/source.height);
    const width=Math.round(source.width*scale),height=Math.round(source.height*scale);
    ctx.drawImage(source,x+Math.round((w-width)/2),y+Math.round((h-height)/2),width,height);
  }
  function board(title,cols,rows,w,h) {
    const surface=canvas(cols*w,rows*h+42);
    const ctx=surface.getContext('2d');
    ctx.fillStyle='#202831';
    ctx.fillRect(0,0,surface.width,surface.height);
    ctx.imageSmoothingQuality='high';
    ctx.fillStyle='white';
    ctx.font='bold 18px sans-serif';
    ctx.fillText(title,12,27);
    return {surface,slot(i,name) {
      const x=(i%cols)*w,y=42+Math.floor(i/cols)*h;
      ctx.fillStyle='#54606a';
      ctx.fillRect(x+1,y+1,w-2,h-2);
      ctx.fillStyle='#ffdc9d';
      ctx.font='bold 14px sans-serif';
      ctx.fillText(name,x+11,y+21);
      return (src,dx,dy,width,height)=>place(ctx,src,x+dx,y+dy,width,height);
    }};
  }
  const arsenal=board('Buy menu and first-person views   /   Cold Front',4,Math.ceil(items.length/4),397,148);
  const shields=board('Shield companions   /   Buy menu, lowered and raised',2,Math.ceil(companions.length/2),654,185);
  const costumes=board('Uniforms   /   Idle in eight directions, front and side crouch',1,skins.length,1200,186);
  const shop=await image('hud/items/'+buy.images.base);
  const png=surface=>surface.toDataURL('image/png').split(',')[1];
  function icon(id) {
    const rect=buy.frames[id];
    const art=canvas(rect[2],rect[3]);
    art.getContext('2d').drawImage(shop,...rect,0,0,rect[2],rect[3]);
    return art;
  }
  async function costume({skin,path,cells,tiles,cellWidth}){
    const source=await image(path);
    try {
      const {VintageAssets}=await import('/engine/sprites/atlas.js');
      const T=await import('/vendor/three/three.module.min.js');
      const surface=VintageAssets.createActorSurface(T);
      const actor={frames:{columns:8},image:source,vintageCells:cells,vintageTiles:tiles,texture:surface.texture};
      const figures=cells.map((cell,index)=>{
        const [rect,x,y,,,parts]=VintageAssets.actorCell(actor,index>>3,index%8);
        const single=canvas(160,224);
        const dx=80+2*x-cellWidth,dy=2*y-20;
        if(dx<0||dy<0||dx+rect[2]>single.width||dy+rect[3]>single.height)
          throw Error('Costume clipped for '+skin);
        surface.draw(actor,rect,parts);
        single.getContext('2d').drawImage(surface.canvas,0,0,rect[2],rect[3],dx,dy,rect[2],rect[3]);
        return single;
      });
      surface.texture.dispose();
      const art=canvas(8*160,2*224);
      figures.forEach((fig,i)=>art.getContext('2d').drawImage(fig,(i%8)*160,Math.floor(i/8)*224));
      const slot=costumes.slot(skins.indexOf(skin),skin);
      [...figures.slice(0,8),figures[8],figures[10]].forEach((fig,i)=>slot(fig,i*120,24,120,160));
      if (skin==='cold_front') {
        const empty=arsenal.slot(items.indexOf('unarmed'),'Unarmed · no first-person item');
        [0,1,2,4].forEach((d,i)=>empty(figures[d],i*99,28,99,114));
      }
      return png(art);
    } finally {source.close();}
  }
  async function load({skin,item,recipe}) {
    const {density,frames,icons}=recipe;
    const pictures=icons.map(icon);
    const side=icons.length>1;
    const views=frames.map(({w,h})=>canvas(density*w,density*h));
    // Same compositing order and registered coordinates as gear-renderer.js.
    for (const layer of ['gun','hands']) {
      const atlas=await image(recipe[layer]);
      try {
        frames.forEach((frame,i)=>{
          const [rect,x,y,r,b]=frame[layer];
          if (x<0||y<0||r>frame.w||b>frame.h||rect[0]<0||rect[1]<0||
              rect[0]+rect[2]>atlas.width||rect[1]+rect[3]>atlas.height)
            throw Error('Invalid '+layer+' crop for '+skin+'/'+item);
          views[i].getContext('2d').drawImage(atlas,...rect,density*x,density*y,density*(r-x),density*(b-y));
        });
      } finally {atlas.close();}
    }
    const width=Math.max(512*pictures.length,...views.map(v=>v.width));
    const art=canvas(width,256+views.reduce((sum,v)=>sum+v.height,0));
    const ctx=art.getContext('2d');
    pictures.forEach((img,i)=>place(ctx,img,i*width/pictures.length,0,width/pictures.length,256));
    let top=256;
    for (const view of views) {
      ctx.drawImage(view,Math.floor((width-view.width)/2),top);
      top+=view.height;
    }
    if (skin==='cold_front') {
      const i=items.indexOf(item);
      if (i>=0) {
        const slot=arsenal.slot(i,labels[item]);
        slot(pictures[0],8,28,155,114);
        slot(views[0],170,28,218,114);
      } else {
        const slot=shields.slot(companions.indexOf(icons[1]),labels[icons[1]]);
        slot(pictures[1],6,26,140,150);
        slot(views[0],150,26,245,150);
        slot(views[1],402,26,245,150);
      }
    }
    return png(art);
  }
  return {costume,load,icon:id=>png(icon(id)),
    sheets:()=>({arsenal:png(arsenal.surface),companions:png(shields.surface),costumes:png(costumes.surface)})};
}

await mkdir(new URL('buy/',output),{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
async function save(file,data) {
  if (!data) throw Error('No PNG output for '+file);
  await writeFile(new URL(file+'.png',output),data,'base64');
}
try {
  const page=await browser.newPage();
  // Route every request to a local file. No dev server or external assets.
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if (url.origin!=='http://localhost') return route.abort();
    if (url.pathname==='/') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    if (archivedCostumes && skins.some(skin=>url.pathname==='/original/'+skin+'-unarmed.webp'))
      return route.fulfill({path:fileURLToPath(new URL(url.pathname.slice('/original/'.length),archive))});
    if (/^\/(engine\/sprites|vendor\/three)\/[a-z0-9.-]+\.js$/.test(url.pathname))
      return route.fulfill({path:fileURLToPath(new URL('..'+url.pathname,root))});
    const file=new URL(url.pathname.slice(1),root);
    if (!file.href.startsWith(root.href)) return route.abort();
    return route.fulfill({path:fileURLToPath(file)});
  });
  await page.goto('http://localhost/');
  const art=await page.evaluateHandle(setup,{buy,items,companions,skins,
    labels:Object.fromEntries(items.map(item=>[item,label(item)]))});
  const sheets=async()=>{
    for (const [name,data] of Object.entries(await art.evaluate(api=>api.sheets()))) await save(name,data);
  };
  if(!archivedCostumes)for (const id of items.filter(item=>item!=='unarmed')) await save('buy/'+id,await art.evaluate((api,id)=>api.icon(id),id));
  for (const skin of skins) {
    await mkdir(new URL(skin+'/',output),{recursive:true});
    const key='roster/'+skin+'-unarmed';
    const {image,grid,frames,tiles}=archivedCostumes
      ? JSON.parse(await readFile(new URL(skin+'-unarmed.json',archive),'utf8'))
      : await json('vintage/'+key+'.json');
    const select=list=>['idle','crouch'].flatMap(name=>{
      const start=grid.columns*grid.actions[name].row;
      return list.slice(start,start+grid.columns);
    });
    const cells=select(frames);
    if (grid.columns!==8 || cells.length!==16 || cells.some(c=>!c)) throw Error('Incomplete costume '+skin);
    const path=(archivedCostumes?'original/':'vintage/roster/')+image;
    const file=await art.evaluate((api,part)=>api.costume(part),{skin,cells,tiles:tiles&&select(tiles),path,cellWidth:grid.cellWidth});
    if(archivedCostumes){
      await save(skin+'/original',file);
      continue;
    }
    await save(skin+'/costume',file);
    await save(skin+'/unarmed',file);
    manifest.operators[skin]={unarmed:{key,poses:['idle','crouch']}};
  }
  await save(archivedCostumes?'originals':'costumes',await art.evaluate(api=>api.sheets().costumes));
  if(!archivedCostumes)for (const skin of ['cold_front',...skins.filter(s=>s!=='cold_front')]) {
    for (const item of variants) {
      if (item==='unarmed') continue;
      const recipe=await weapon(skin,item);
      const file=await art.evaluate((api,args)=>api.load(args),{skin,item,recipe});
      await save(skin+'/'+item,file);
      manifest.operators[skin][item]=recipe;
    }
    if (skin==='cold_front') await sheets();
    console.log(skin,items.length,'held states and',companions.length,'shield pairs');
  }
  if(!archivedCostumes)await writeFile(new URL('index.json',output),JSON.stringify(manifest,null,2)+'\n');
  console.log('Reference sheets saved in',fileURLToPath(output));
} finally {await browser.close();}
