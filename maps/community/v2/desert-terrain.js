// A dry district uses the same collision and demolition rules across its
// visual editions. Only the named crate groups are taken from the scene.
import {createTerrain,roundLocations,validateTerrain} from './terrain.js';

const num=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(v,lo,hi=lo)=>Array.isArray(v)&&num(v.length,lo,hi);
const label=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(v);
const check=(ok,field)=>{if(!ok)throw Error('Invalid desert '+field);};
function fields(o,keys){
  check(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&
    keys.every(k=>Object.hasOwn(o,k)),'fields');
}

export function validateCover(cover,{min,max}){
  check(list(cover,1,1024),'cover');
  // Bound the work of the shared 256 by 256 shelter rasterizer. A single
  // triangle can cover far more texels than its three coordinates suggest.
  const scale=256/(Math.ceil(Math.max(max[0],max[2])+8)-Math.floor(Math.min(min[0],min[2])-8));
  let triangles=0,cells=0;
  for(const batch of cover){
    fields(batch,['positions','loose']);
    const p=batch.positions;
    check(num(batch.loose,0,1)&&list(p,9,16384*9)&&p.length%9===0&&
      (triangles+=p.length/9)<=16384,'shelter triangles');
    for(let i=0;i<p.length;i+=9){
      for(let j=i;j<i+9;j++)check(num(p[j],min[j%3],max[j%3]),'shelter coordinate');
      const span=j=>1+Math.ceil(scale*(Math.max(p[j],p[j+3],p[j+6])-Math.min(p[j],p[j+3],p[j+6])));
      check((cells+=span(i)*span(i+2))<=1e6,'shelter footprint');
    }
  }
}

export function validateDryAudio(audio){
  check(list(audio,0,24)&&new Set(audio.map(a=>a.id)).size===audio.length,'emitters');
  for(const a of audio){
    fields(a,['id','position','synth','range','gain']);
    check(label(a.id)&&a.id!=='desert-gust'&&list(a.position,3)&&a.position.every(x=>num(x,-256,256))&&
      ['wind','hum','crickets'].includes(a.synth)&&num(a.range,1,128)&&num(a.gain,0,1),'emitter');
  }
}

export function validateDesertTerrain(t,names){
  fields(t,['bounds','cameras','playerStart','collision','contacts','water','crates','crateIds',
    'teams','sites','visitor','cover','audio','affinitySeeds']);
  const {visitor,cover,crateIds,audio,...terrain}=t;
  validateTerrain(terrain);
  fields(visitor,['defusal','remaster']);
  check(Object.values(visitor).every(a=>list(a,1,96)&&a.every(b=>Number.isInteger(b)&&num(b,0,255))),'visitor');
  check(list(crateIds,t.crates.length)&&new Set(crateIds).size===crateIds.length,'crate references');
  for(const id of crateIds){
    const obj=names.get(id);
    check(label(id)&&obj?.kind==='Group'&&obj.name===id&&obj.children.length,'crate group');
  }
  validateDryAudio(audio);
  validateCover(cover,t.bounds);
  return t;
}

export function createDesertTerrain(G,t,root){
  const crates=t.crateIds.map(id=>{
    const object=root.getObjectByName(id);
    check(object?.isGroup,'crate');
    return object;
  });
  const level=createTerrain(G,t,root,crates);
  level.visitorSalt=t.visitor[window.__CHOKEPOINT_MAP.variant];
  level.packageAudio={emitters:t.audio};
  const diagnostics=level.diagnostics;
  level.diagnostics=()=>{
    const info=diagnostics();
    info.breakables.forEach((b,i)=>{b.id=t.crateIds[i];});
    return info;
  };
  return level;
}

export async function installDesertRounds(G,config,t){
  const api=await import('../../../engine/defusal.js');
  return api.installDefusalRounds(G,config,window.__CHOKEPOINT_MAP.name,game=>{
    const locations=roundLocations(game,t,config.teamSize,api);
    if(game.level.windAcousticsAt)Object.assign(locations,api.createWindHearing(game));
    return locations;
  });
}
