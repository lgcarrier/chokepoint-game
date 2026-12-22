// Both modes keep cargo as permanent cover. Only defusal adds the planting
// ledge, after the patrol graph has been built and the relays checked.
import {contactsAt,validateSurfaces,zoneBox} from './terrain.js';
import {validateCover,validateDryAudio} from './desert-terrain.js';
import {linkRelay} from './mission-terrain.js';

const num=(x,lo=-256,hi=256)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(a,min,max=min)=>Array.isArray(a)&&num(a.length,min,max);
const vec=(a,n=3)=>list(a,n)&&a.every(v=>num(v));
const label=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const salt=a=>list(a,1,96)&&a.every(v=>Number.isInteger(v)&&num(v,0,255));
const check=(ok,field)=>{if(!ok)throw Error('Invalid oasis '+field);};
function fields(v,keys){
  check(v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&
    keys.every(k=>Object.hasOwn(v,k)),'fields');
}
function bounds({min,max},limit=32,n=3){
  check(vec(min,n)&&vec(max,n)&&min.every((v,i)=>num(max[i]-v,.005,limit)),'volume');
}

export function validateOasisTerrain(t,names){
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water','cover',
    'interiorBoxes','extraction','enemySpawns','zones','relays','visitor','audio','vantage','cargo','teams',
    'sites','siteGoals','ledge']);
  check(!t.crates.length&&list(t.vantage,2)&&t.vantage.every(p=>vec(p)&&inside(p)),'vantage');
  validateCover(t.cover,t.bounds);
  validateDryAudio(t.audio);
  fields(t.visitor,['defusal','standard']);
  check(Object.values(t.visitor).every(salt),'visitor');
  // Navigation floors have already been rounded to float32.
  const onGrid=p=>p.every((x,i)=>num(x,t.bounds.min[i]-.0001,t.bounds.max[i]+.0001));
  check(list(t.interiorBoxes,0,512)&&list(t.zones,1,16),'areas');
  for(const b of t.interiorBoxes){
    check(vec(b,6),'room');bounds({min:b.slice(0,3),max:b.slice(3)},256);
  }
  const zones=new Set();
  for(const z of t.zones){
    fields(z,['name','min','max']);bounds(z,512,2);
    check(label(z.name)&&!zones.has(z.name),'zone');zones.add(z.name);
  }
  check(vec(t.extraction,4)&&inside(t.extraction.slice(0,3))&&num(t.extraction[3],.5,16),'extraction');
  check(list(t.enemySpawns,7,64)&&t.enemySpawns.every(s=>list(s,3)&&['air','ground'].includes(s[0])&&
    zones.has(s[1])&&vec(s[2])&&onGrid(s[2])),'patrol');
  const ground=t.enemySpawns.filter(s=>s[0]==='ground').length;
  check(ground>=6&&ground<t.enemySpawns.length,'patrol types');
  check(list(t.relays,3)&&new Set(t.relays.map(r=>r.id)).size===3,'objectives');
  for(const r of t.relays){
    fields(r,['id','label','pos','zone','yaw']);
    check(label(r.id)&&vec(r.pos)&&inside(r.pos)&&zones.has(r.zone)&&num(r.yaw,-7,7)&&
      typeof r.label==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,60}$/u.test(r.label),'relay');
  }
  function volume(b,limit){
    fields(b,['min','max']);bounds(b,limit);
    check(inside(b.min)&&inside(b.max),'zone bounds');
  }
  fields(t.teams,['OPS','MRC']);
  for(const team of Object.values(t.teams)){
    fields(team,['starts','buyZones']);
    check(list(team.starts,5,32)&&team.starts.every(p=>vec(p)&&inside(p))&&list(team.buyZones,1,8),'spawns');
    for(const b of team.buyZones)volume(b,64);
  }
  fields(t.sites,['A','B']);fields(t.siteGoals,['A','B']);
  const contains=(b,p)=>p.every((n,i)=>num(n,b.min[i],b.max[i]));
  for(const key of ['A','B']){
    const b=t.sites[key],goal=t.siteGoals[key];
    volume(b,24);
    check(vec(goal)&&contains(b,goal)&&b.max[1]-b.min[1]<=10,'site goal');
  }
  const {A,B}=t.sites;
  check(A.max.some((x,i)=>x<=B.min[i]||B.max[i]<=A.min[i]),'overlapping sites');
  volume(t.ledge,8);
  check(contains(A,t.ledge.min)&&contains(A,t.ledge.max),'ledge');
  check(list(t.cargo,0,64)&&new Set(t.cargo.map(c=>c.id)).size===t.cargo.length,'cargo count');
  for(const c of t.cargo){
    fields(c,['id','min','max']);bounds(c,16);
    const n=names.get(c.id);
    check(inside(c.min)&&inside(c.max)&&label(c.id)&&n?.kind==='Group'&&n.name===c.id&&n.children.length,'cargo');
  }
  return t;
}

export function createOasisTerrain(G,t,root){
  const {physics,THREE:T}=G,{group,variant}=window.__CHOKEPOINT_MAP,solo=group==='solo';
  const V=a=>new T.Vector3(...a);
  G.rng.fork(); // static scenery reserves the same stream as other patrol levels
  for(const {positions,surface} of t.collision)
    physics.addTriangles(new Float32Array(positions),Uint32Array.from({length:positions.length/3},(_,i)=>i),surface);
  const relays=[];
  root.traverse(o=>{if(o.isGroup&&o.name==='relay_node')relays.push(o);});
  check(relays.length===t.relays.length,'relay count');
  const objectives=t.relays.map((r,i)=>{
    const object=relays[i];object.visible=solo;
    linkRelay(T,object,i);
    return {...r,pos:V(r.pos),object};
  });
  physics.build();
  const [x,y,z,yaw]=t.playerStart;
  const floor=physics.groundHeight(x,z,y+.2);
  check(Number.isFinite(floor)&&Math.abs(y-floor)<=.2,'start floor');
  const start=new T.Vector3(x,floor,z);
  const enemySpawns=t.enemySpawns.map(([type,zone,p])=>{
    const pos=V(p);
    if(type==='ground')check(physics.nav.findPath(start,pos),'unreachable patrol');
    else for(const dx of [-1.2,0,1.2])for(const dz of [-1.2,0,1.2])
      check(physics.canStand(new T.Vector3(pos.x+dx,pos.y,pos.z+dz),1.3,.65),'air patrol clearance');
    return {type,zone,pos};
  });
  const objectiveChecks=objectives.map(({id,pos})=>{
    const floor=physics.groundHeight(pos.x,pos.z,pos.y+.1),path=physics.nav.findPath(start,pos);
    check(Math.abs(floor-pos.y)<=.15&&path,'unreachable relay');
    return {id,floor,pathNodes:path.length};
  });
  const coverPoints=enemySpawns.filter(s=>s.type==='ground').map(s=>s.pos.clone());
  const stats={doors:0,breakables:0,ladders:0,sourceCrates:t.cargo.length};
  return {
    root,solo,playerStart:{pos:start,yaw},objectives,stats,enemySpawns,coverPoints,
    extraction:{pos:V(t.extraction),radius:t.extraction[3]},zones:t.zones,
    interiorBoxes:t.interiorBoxes.map(b=>({min:V(b),max:V(b.slice(3))})),
    contactMaterial:contactsAt(G,t),packageAudio:{emitters:t.audio},visitorSalt:t.visitor[variant],
    skylights:[],shedLights:[],placed:[],vantage:{stairsFoot:V(t.vantage[0]),roof:V(t.vantage[1])},
    cinematicPath:t.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),
    diagnostics:()=>({sourceGeometry:stats,nav:physics.matchDebug.stats(),doors:[],breakables:[],
      objectiveChecks,spawnRejections:[],spawnCount:enemySpawns.length,groundSpawnCount:coverPoints.length,
      airSpawnCount:enemySpawns.length-coverPoints.length}),
    groundSurfaceAt:()=> 'concrete',
    reset(){},
    update(dt){
      for(const relay of relays)relay.userData.update(dt);
      G.render.post.wet=0;
    }
  };
}

// All native starts are available. The tactical coordinator ranks positions
// on concentric rings around the two authored goals.
export function oasisLocations(G,t,api){
  const {floor,staging}=api.createDefusalLocations(G,window.__CHOKEPOINT_MAP.name);
  const spawns={},buyZones={},sites={},siteGoals={},sitePositions={};
  for(const team of ['OPS','MRC']){
    spawns[team]=t.teams[team].starts.map(p=>floor(...p));
    buyZones[team]=t.teams[team].buyZones.map(zoneBox);
  }
  for(const key of Object.keys(t.sites))sites[key]=zoneBox(t.sites[key]);
  for(const key of ['A','B']){
    siteGoals[key]=floor(...t.siteGoals[key]);
    sitePositions[key]=staging(siteGoals[key]);
    check(sitePositions[key].length>=3,'staging positions');
  }
  return {spawns,buyZones,sites,siteGoals,sitePositions,staging,crates:t.cargo.map(zoneBox),
    affinitySeeds:t.affinitySeeds,...(G.level?.windAcousticsAt&&api.createWindHearing(G))};
}

export async function installOasisRounds(G,config,t,variant){
  if(variant==='standard')return;
  check(variant==='defusal','variant');
  const api=await import('../../../engine/defusal.js');
  G.physics.addBox(t.ledge.min,t.ledge.max,{surface:'bomb_ledge'});
  G.physics.build();
  return api.installDefusalRounds(G,config,window.__CHOKEPOINT_MAP.name,game=>oasisLocations(game,t,api));
}
