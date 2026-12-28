// node tools/operators/d8/audit.mjs
// Inspect every installed loadout and every distinct pose. Render a stratified
// sample in memory, one or more poses for every clip and every camera slot.
import assert from 'node:assert/strict';
import {closeSync,fstatSync,mkdirSync,openSync,readFileSync,readSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Studio,loadPNG} from '../studio.mjs';
import {glove} from '../hands.mjs';
import {equipment} from '../operator.mjs';
import {performanceFor} from '../clips.mjs';
import {base,root,skins,variants,performance as plan,job,jobs,resolvePose,elevations,directions} from './catalog.mjs';
import {guide,model} from './guide.mjs';
import {reference} from './sheet.mjs';
import '../../../assets/hud/items/index.js';

const start=performance.now();
const assets=fileURLToPath(new URL('../../../assets/',import.meta.url));
globalThis.location=new URL('../../../',import.meta.url);
const {VintageAssets}=await import('../../../engine/sprites/atlas.js');
const json=file=>JSON.parse(readFileSync(file,'utf8'));
const vintage=join(assets,'vintage');
const roster=json(join(vintage,'roster.json'));
const refs=json(join(base,'references/index.json'));
const buy=CPItemAtlas.sheets.buy,icons=loadPNG(join(assets,'hud/items',buy.images.base));
const views=elevations.flatMap(elevation=>Array.from({length:directions(elevation)},(_,dir)=>({elevation,dir})));
const stats={loadouts:0,clips:0,rows:0,installedCells:0,sheets:0,paintSlots:0,aliasSlots:0,
  modelStates:0,poseComparisons:0,handTransforms:0,meshTransforms:0,costumes:0,buyIcons:0,firstPerson:0,
  rasterized:0,views:Object.fromEntries(elevations.map(v=>[v,0])),margin:Infinity};
const errors=[],records=[],meshes=new Set(),sizes=new Map();
function check(ok,why){if(!ok)throw Error(why);}
function attempt(where,fn){
  try{fn();}
  catch(e){errors.push({where,message:e.message.slice(0,350)});}
}

// Read just the canvas headers of large packed WebPs. For authoring
// references, decode the actual PNG and check the occupied panels.
function size(path){
  if(!sizes.has(path)){
    const fd=openSync(path,'r'),buf=Buffer.alloc(30);
    try{
      check(readSync(fd,buf)===30&&buf.toString('ascii',8,16)==='WEBPVP8X'&&buf.readUInt32LE(4)+8===fstatSync(fd).size,
        'Invalid WebP '+path);
      sizes.set(path,[buf.readUIntLE(24,3)+1,buf.readUIntLE(27,3)+1]);
    }finally{closeSync(fd);}
  }
  return sizes.get(path);
}
function panel(img,x,y,w,h){
  check(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height,'Clipped reference panel');
  let ink=0;
  // A shield and its sidearm share the top band of an odd-width PNG.
  for(let j=y;j<y+h;j++)for(let i=Math.ceil(x);i<x+w;i++)if(img.data[(j*img.width+i)*4+3]>=118&&++ink>100)return;
  throw Error('Empty reference panel at '+x+','+y);
}
function source(skin,item) {
  const recipe=refs.operators[skin][item];
  const file=reference(skin,item),image=loadPNG(file);
  if(item==='unarmed'){
    assert.deepEqual(recipe,{key:'roster/'+skin+'-unarmed',poses:['idle','crouch']});
    check(readFileSync(file).equals(readFileSync(reference(skin,'costume'))),'Wrong costume');
    assert.deepEqual([image.width,image.height],[1280,448]);
    for(let i=0;i<16;i++)panel(image,i%8*160,(i>>3)*224,160,224);
    stats.costumes++;
    return;
  }
  const shield=item.startsWith('ballistic_shield'),kit=item==='defusal_kit';
  const companion=shield?item.slice('ballistic_shield_'.length)||'kron_p28':null;
  const raw=id=>id.replace(/_suppressed$/,'');
  const suppressed=item.endsWith('_suppressed');
  const iconList=shield?['ballistic_shield',companion]:[item];
  assert.deepEqual(recipe.icons,iconList);
  const id=kit?'defuse':shield?'ballistic_shield':raw(item);
  const key=VintageAssets.viewKey(skin,id,roster.OPS.includes(skin)?'OPS':'MRC',companion&&raw(companion),suppressed);
  assert.equal(recipe.key,key);
  const path=join(vintage,key+'.json'),meta=json(path);
  assert.equal(recipe.density,meta.density);
  for(const [i,name] of iconList.entries()){
    panel(icons,...buy.frames[name]);
    panel(image,i*image.width/iconList.length,0,image.width/iconList.length,256);
    stats.buyIcons++;
  }
  const expected=shield?['idle','raised']:[kit?'kit_full':suppressed?'idleSuppressed':'idle'];
  assert.deepEqual(recipe.frames.map(f=>f.clip),expected);
  let y=256;
  for(const f of recipe.frames){
    const clip=meta.clips[f.clip];
    const index=kit?clip.reduce((largest,rect,i)=>rect.w*rect.h>clip[largest].w*clip[largest].h?i:largest,0):0;
    const {x,y:top,w,h}=clip[index],cell=[x,top,w,h].join(',');
    assert.deepEqual(f,{clip:f.clip,index,w,h,gun:meta.gunFrames[cell],hands:meta.frames[cell]});
    for(const layer of ['gun','hands']){
      const atlas=resolve(dirname(path),layer==='gun'?meta.gunLayer:meta.image);
      assert.equal(atlas,join(assets,recipe[layer]));
      const [aw,ah]=size(atlas),[[left,t,rw,rh],u,v,r,b]=f[layer];
      check(left>=0&&t>=0&&rw>0&&rh>0&&left+rw<=aw&&t+rh<=ah&&u>=0&&v>=0&&r<=w&&b<=h,
        'Clipped '+layer+' in '+f.clip);
    }
    panel(image,0,y,image.width,h*meta.density);
    y+=h*meta.density;
    stats.firstPerson++;
  }
  assert.equal(image.height,y);
}

function installed(p){
  const atlas=json(join(vintage,'roster',p.key+'.json'));
  const {grid,frames,tiles}=atlas;
  assert.equal(atlas.image,p.key+'.webp');
  const [w,h]=size(join(vintage,'roster',atlas.image));
  assert.deepEqual(grid.actions,p.actions);
  check(grid.wholeBody&&grid.columns===8&&grid.directions===8&&grid.rows===p.aliases.length&&
    frames.length===grid.rows*8&&tiles.length===frames.length,'Incomplete installed sheet');
  for(let i=0;i<frames.length;i++){
    const [[,,width,height],,,,,[x,y]]=frames[i];
    const count=Math.ceil((width+x)/16)*Math.ceil((height+y)/16);
    const data=Buffer.from(tiles[i],'base64');
    check(width>0&&height>0&&data.length===count*2,'Invalid tile crop at '+i);
    let visible=false;
    for(let j=0;j<data.length;j+=2){
      const tile=data.readUInt16LE(j);
      if(tile>w*h/256)throw Error('Invalid tile address at '+i);
      if(tile)visible=true;
    }
    check(visible,'Empty tile list at '+i);
  }
  stats.installedCells+=frames.length;
}

// Compare a fresh, unmerged performance against every requested timeline
// row. Only false and omitted lowered-shield flags are equivalent.
function aliases(p){
  const {skin,item}=p,raw=performanceFor(skin,item),unique=new Map();
  assert.deepEqual(p.actions,raw.actions);
  for(const [clip,{row,count}] of Object.entries(raw.actions)){
    for(let tick=1;tick<=count;tick++){
      const i=row+tick-1,pose=p.aliases[i],state=raw.rows[i];
      const normalize=s=>({...s,raised:!!s.raised});
      assert.deepEqual(normalize(state),normalize(pose.state));
      const key=JSON.stringify(normalize(state),Object.keys(normalize(state)).sort());
      if(!unique.has(key))unique.set(key,pose);
      check(unique.get(key)===pose&&pose.uses.some(u=>u.clip===clip&&u.tick===tick),'Broken alias '+clip+'/'+tick);
      if(pose.clip!==clip||pose.tick!==tick)for(const {elevation,dir} of views){
        const a=resolvePose(skin,item,clip,elevation,dir,tick);
        const b=resolvePose(skin,item,pose.clip,elevation,dir,pose.tick);
        check(a.id===b.id&&a.index===b.index&&a.state===b.state,'Incorrect recovery slot');
        stats.aliasSlots++;
      }
    }
  }
  const occupied=new Set();
  for(const {id,count} of jobs({skin,item})){
    const {cells}=job(id);
    check(cells.length===count&&count>0&&count<=16,'Bad batch size '+id);
    for(const [i,c] of cells.entries()){
      const pose=p.clips[c.clip].find(r=>r.tick===c.tick);
      check(c.id===id&&c.index===i&&c.state===pose?.state&&c.dir<directions(c.elevation),'Wrong slot '+id);
      const key=[c.clip,c.tick,c.elevation,c.dir].join('/');
      check(!occupied.has(key),'Duplicate pose '+key);
      occupied.add(key);
    }
    stats.sheets++;
  }
  check(occupied.size===p.total&&p.total===unique.size*views.length,'Missing pose');
  stats.rows+=raw.rows.length;stats.paintSlots+=p.total;
}

function geometry({geo,m,s,color}){
  if(!meshes.has(geo)){
    const {position,normal}=geo.attributes,indices=geo.index.array;
    check(position.array.length===normal.array.length&&position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite)
      &&indices.length>=3&&indices.every(x=>x>=0&&x*3<position.array.length),'Invalid geometry');
    meshes.add(geo);
  }
  check(m.elements.every(Number.isFinite)&&s.every(n=>n!==0&&Number.isFinite(n))&&Number.isFinite(color),'Invalid transform');
  stats.meshTransforms++;
}
function rigFor(state){
  const rig=model(state),{g,pose}=rig;
  for(const part of g.parts)geometry(part);
  check(pose.legs.length===2&&Number.isFinite(pose.rise)&&Number.isFinite(pose.sway),'Wrong pose');
  // Recover the actual palm transforms used by the shared equipment model,
  // and confirm both hands are present on the corresponding sides of the rig.
  const sample=new Studio(),hands=equipment(sample,state,pose);
  const empty=state.item==='unarmed'||(state.event==='throw'&&state.stage===1)||
    (state.item==='c4'&&state.event==='objective');
  check(!!sample.parts.length===!empty,'Unexpected held item state');
  check(hands.length===2,'Wrong number of hands');
  sample.parts.length=0;
  for(const [i,{rot,p,kind}] of hands.entries()){
    check(p.length===3&&p.every(Number.isFinite)&&rot.length===3&&rot.every(Number.isFinite),'Bad hand transform');
    glove(sample,state.skin,p,i?1:-1,rot,kind);
    stats.handTransforms++;
  }
  for(const hand of sample.parts){
    check(g.parts.some(q=>q.geo===hand.geo&&q.s[0]===hand.s[0]&&q.m.elements.every((x,i)=>x===hand.m.elements[i])),
      'Missing or misplaced hand mesh');
  }
  stats.modelStates++;
  return rig;
}

// Some stages move only a trigger finger or the other hand. Compare the
// entire rig for candidate collisions, never just the outer silhouette.
function distinct(seen,{pose,g},tag) {
  const key=JSON.stringify([pose.sway,pose.rise,g.parts.length,pose.head,
    pose.legs.map(x=>x.ankle),g.parts.at(-1).m.elements]);
  const candidates=seen.get(key)??[];
  for(const other of candidates){
    stats.poseComparisons++;
    const same=g.parts.every(({geo,m,s,color},i)=>{
      const q=other.g.parts[i];
      return q.geo===geo&&q.color===color&&s.every((v,j)=>v===q.s[j])&&m.elements.every((v,j)=>v===q.m.elements[j]);
    });
    check(!same,'Duplicate geometry of '+other.tag);
  }
  candidates.push({g,tag});
  seen.set(key,candidates);
}

function raster(state,view,rig) {
  const {bounds:[l,t,r,b],data,scale}=guide({state,...view},1,rig);
  const margin=Math.min(l,t,384-r,256-b);
  check(margin>=1&&scale>0&&Number.isFinite(scale),'Clipped or invalid guide');
  let area=0;
  for(let y=t;y<b;y++)for(let x=l;x<r;x++)if(data[(y*384+x)*4+3])area++;
  check(area>1000,'Insufficient projected coverage '+area);
  stats.rasterized++;stats.views[view.elevation]++;
  stats.margin=Math.min(margin,stats.margin);
}
function audit(skin,item,offset){
  const p=plan(skin,item),key=p.key;
  attempt(key+' references',()=>source(skin,item));
  attempt(key+' installed',()=>installed(p));
  attempt(key+' aliases',()=>aliases(p));
  const clips=Object.values(p.clips).filter(seq=>seq.length),queue=new Map();
  // Offset the sample across skins and variants so the same action isn't
  // always projected from the same direction or at the same phase.
  for(let i=0;i<Math.max(views.length,clips.length);i++){
    const seq=clips[i%clips.length],pose=seq[(i+offset)%seq.length];
    const list=queue.get(pose)??[];
    list.push(views[(i+offset)%views.length]);
    queue.set(pose,list);
  }
  const first=stats.rasterized,seen=new Map();
  for(const seq of clips)for(const pose of seq){
    const tag=key+'/'+pose.clip+'/'+pose.tick;
    attempt(tag,()=>{
      const rig=rigFor(pose.state);
      distinct(seen,rig,tag);
      const samples=pose.clip==='death'?views:queue.get(pose)??[];
      for(const v of samples)attempt(tag+'/'+v.elevation+'/'+v.dir,()=>raster(pose.state,v,rig));
    });
  }
  stats.loadouts++;stats.clips+=clips.length;
  records.push({skin,item,clips:clips.length,rows:p.aliases.length,poses:p.total/views.length,
    slots:p.total,rasterized:stats.rasterized-first});
}

assert.deepEqual(skins,[...roster.OPS,...roster.MRC]);
for(const [i,skin] of skins.entries()){
  const entries=[...roster.heldItems[skin],...roster.shieldCompanions[skin].map(v=>'ballistic_shield_'+v)];
  assert.deepEqual(new Set(entries),new Set(variants));
  for(const [j,item] of variants.entries())audit(skin,item,7*i+11*j);
  console.log(skin,stats.modelStates,'poses,',stats.rasterized,'rasters,',errors.length,'errors');
}
stats.meshes=meshes.size;
stats.seconds=Math.round((performance.now()-start)/100)/10;
const out=join(root,'qa');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'coverage.json'),JSON.stringify({stats,errors,records},null,2)+'\n');
console.log(stats);
if(errors.length){console.error(errors.slice(0,10));process.exitCode=1;}
