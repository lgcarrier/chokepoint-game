// Shared geometry for a solo relay mission and a hostage rescue round.
// Movable panels use box collisions that clear the portal only once open.
import {contactsAt,validateSurfaces} from './terrain.js';
import {linkRelay} from './mission-terrain.js';
import {createLadders} from './ladders.js';
import {createEscortObjectives} from '../../../engine/bots/escort.js';

const num=(x,lo=-256,hi=256)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(a,min,max=min)=>Array.isArray(a)&&num(a.length,min,max);
const vec=(a,n=3)=>list(a,n)&&a.every(v=>num(v));
const label=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const salt=a=>list(a,1,96)&&a.every(v=>Number.isInteger(v)&&num(v,0,255));
const check=(ok,field)=>{if(!ok)throw Error('Invalid quay '+field);};
function fields(v,keys){
  check(v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&
    keys.every(k=>Object.hasOwn(v,k)),'fields');
}
function bounds({min,max},limit=32,n=3){
  check(vec(min,n)&&vec(max,n)&&min.every((v,i)=>num(max[i]-v,.005,limit)),'volume');
}

export function validateQuayTerrain(t,names){
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water',
    'interiorBoxes','extraction','enemySpawns','zones','relays','visitor','audio','doors','boxes','ladders',
    'breakables','teams','cast','hostages','guards','rescue','vantage','coverPoints'],256,{layeredContacts:true});
  check(!t.crates.length,'crates');
  fields(t.visitor,['hostage','standard']);
  fields(t.cast,['salt','theme']);
  check(Object.values(t.visitor).every(salt)&&salt(t.cast.salt)&&list(t.cast.theme,0,64)&&t.cast.theme.every(label),'cast');
  check(list(t.interiorBoxes,0,64)&&list(t.zones,1,16),'areas');
  for(const b of t.interiorBoxes){
    check(vec(b,6),'room');bounds({min:b.slice(0,3),max:b.slice(3)},256);
  }
  for(const z of t.zones){
    fields(z,['name','min','max']);bounds(z,512,2);check(label(z.name),'zone');
  }
  const points=(a,min,max)=>list(a,min,max)&&a.every(v=>vec(v)&&inside(v));
  check(points(t.coverPoints,0,64)&&points(t.vantage,2,2),'stations');
  check(vec(t.extraction,4)&&inside(t.extraction.slice(0,3))&&num(t.extraction[3],.5,16),'extraction');
  check(list(t.enemySpawns,1,64)&&t.enemySpawns.every(s=>list(s,3)&&s[0]==='ground'&&
    label(s[1])&&vec(s[2])&&inside(s[2])),'patrol');
  check(list(t.relays,3)&&new Set(t.relays.map(r=>r.id)).size===3,'objectives');
  for(const r of t.relays){
    fields(r,['id','label','pos','zone','yaw']);
    check(label(r.id)&&vec(r.pos)&&inside(r.pos)&&label(r.zone)&&num(r.yaw,-7,7)&&
      typeof r.label==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,60}$/u.test(r.label),'relay');
  }
  check(list(t.audio,0,24)&&new Set(t.audio.map(a=>a.id)).size===t.audio.length,'emitters');
  for(const a of t.audio){
    const radio=a.breakable===true;
    fields(a,['id','position','synth','range','gain',...(radio?['eqProfile','breakable']:[])]);
    check(label(a.id)&&vec(a.position)&&num(a.range,1,128)&&num(a.gain,0,1)&&
      (radio?a.eqProfile==='am_radio'&&a.synth==='guitar':['wind','hum','drip'].includes(a.synth)),'emitter');
  }
  check(list(t.boxes,0,256)&&list(t.doors,0,32)&&list(t.breakables,0,96)&&list(t.ladders,0,32),'props');
  for(const b of t.boxes){
    fields(b,['min','max','surface']);bounds(b);
    check(['metal','concrete','wood','rubber','dirt','glass'].includes(b.surface),'solid');
  }
  for(const b of t.ladders){
    fields(b,['min','max']);bounds(b,40);
    const w=b.max[0]-b.min[0],d=b.max[2]-b.min[2];
    check(Math.min(w,d)<=1&&Math.max(w,d)<=8&&b.max[1]-b.min[1]>=.5,'ladder');
  }
  const ids=new Set();
  function interactive(b,keys){
    fields(b,['id','min','max',...keys]);bounds(b,16);
    const node=names.get(b.id);
    check(label(b.id)&&!ids.has(b.id)&&node?.kind==='Group'&&node.name===b.id&&node.children.length,'interactive group');
    ids.add(b.id);
  }
  for(const b of t.breakables){
    interactive(b,['glass','health']);check(typeof b.glass==='boolean'&&num(b.health,1,10000),'breakable');
  }
  for(const d of t.doors){
    const rotating=Object.hasOwn(d,'pivot');
    interactive(d,['wait','speed',...(rotating?['pivot','angle']:['axis','distance'])]);
    check(num(d.wait,0,120)&&num(d.speed,.01,32),'door timing');
    if(rotating)check(vec(d.pivot)&&d.pivot.every((x,i)=>num(x,d.min[i]-.25,d.max[i]+.25))&&
      num(d.angle,.01,2*Math.PI),'pivot');
    else check(vec(d.axis)&&Math.abs(Math.hypot(...d.axis)-1)<1e-5&&num(d.distance,.01,16),'slide');
  }
  const area=b=>{fields(b,['min','max']);bounds(b,32);check(inside(b.min)&&inside(b.max),'round area');};
  fields(t.teams,['OPS','MRC']);
  for(const team of Object.values(t.teams)){
    fields(team,['starts','buyZones']);
    check(points(team.starts,5,16)&&list(team.buyZones,1,8),'starts');
    team.buyZones.forEach(area);
  }
  check(points(t.hostages,4,6)&&points(t.guards,5,16),'rescue points');area(t.rescue);
  return t;
}

function installPanels(G,t,root){
  const V=p=>new G.THREE.Vector3(...p);
  const collider=row=>G.physics.addBox(row.min,row.max,{surface:row.glass?'glass':'metal',tag:row.id,noNav:true});
  function panel(row){
    const object=root.getObjectByName(row.id);
    check(object?.isGroup,'panel');
    object.userData.shadowMover=true;
    return {row,object,box:collider(row)};
  }
  const doors=t.doors.map(row=>({...panel(row),t:0,hold:0,center:V(row.min).add(V(row.max)).multiplyScalar(.5)}));
  const items=t.breakables.map(row=>({...panel(row),hp:row.health,dead:false}));
  G.events.on('impact',hit=>{
    if(hit?.from!=='player'||!hit.point)return;
    const {x,y,z}=hit.point;
    for(const item of items){
      const {min,max,glass,id}=item.row;
      if(item.dead||x<min[0]-.07||x>max[0]+.07||y<min[1]-.07||y>max[1]+.07||z<min[2]-.07||z>max[2]+.07)continue;
      if((item.hp-=28)<=0){
        if(glass){
          hit.audioHandled=true;
          G.events.emit('world:glassBreak',{position:hit.point,source:hit.source});
        }
        item.dead=true;item.object.visible=false;
        G.physics.removeBox(item.box);item.box=null;
        G.events.emit('match:break',{id,pos:hit.point.clone()});
      }
      break;
    }
  });
  function reset(){
    for(const b of items){
      b.hp=b.row.health;b.dead=false;b.object.visible=true;
      b.box??=collider(b.row);
    }
    for(const d of doors){
      d.t=d.hold=0;d.object.rotation.y=0;
      d.object.position.set(...(d.row.pivot||[0,0,0]));
      d.box??=collider(d.row);
    }
  }
  function update(dt){
    const state=G.matchRounds?.state;
    for(const d of doors){
      const {min,axis,angle,distance,wait,speed}=d.row;
      const close=p=>p&&Math.hypot(p.x-d.center.x,p.z-d.center.z)<2.9&&Math.abs(p.y-min[1])<2.3;
      const near=state?state.players.some(p=>p.alive&&close(p.position))||
        state.objective?.hostages?.some(h=>h.health>0&&!h.rescued&&close(h.position)):close(G.player.pos);
      d.hold=near?wait:Math.max(0,d.hold-dt);
      const rate=speed/(angle??distance);
      d.t=G.THREE.MathUtils.clamp(d.t+Math.sign((d.hold>0?1:0)-d.t)*dt*rate,0,1);
      if(angle)d.object.rotation.y=d.t*angle;
      else d.object.position.set(...axis).multiplyScalar(d.t*distance);
      if(d.t>.7&&d.box){G.physics.removeBox(d.box);d.box=null;}
      else if(d.t<.02&&!d.box)d.box=collider(d.row);
      if(d.t>0&&d.t<1)G.renderer.shadowMap.needsUpdate=true;
    }
  }
  const diagnostics=()=>({
    doors:doors.map(d=>({id:d.row.id,open:d.t,collision:!!d.box})),
    breakables:items.map(b=>({id:b.row.id,hp:b.hp,broken:b.dead})),
  });
  return {reset,update,diagnostics};
}

export function createQuayTerrain(G,t,root){
  const {physics,THREE:T}=G,V=p=>new T.Vector3(...p);
  const {group,variant}=window.__CHOKEPOINT_MAP,solo=group==='solo';
  // Preserve the independent prop streams for the hall and the office.
  G.rng.fork();G.rng.fork();
  for(const {positions,surface} of t.collision)
    physics.addTriangles(new Float32Array(positions),Uint32Array.from({length:positions.length/3},(_,i)=>i),surface);
  const ladders=createLadders(G,t.ladders,{straightExit:true});
  const panels=installPanels(G,t,root);
  for(const {min,max,surface} of t.boxes)physics.addBox(min,max,{surface});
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
  const floor=physics.groundHeight(x,z,y+1.5);
  check(Number.isFinite(floor)&&Math.abs(y-floor)<.2,'start floor');
  const enemySpawns=t.enemySpawns.map(([type,zone,p])=>({type,zone,pos:V(p)}));
  const stats={doors:t.doors.length,breakables:t.breakables.length,ladders:t.ladders.length};
  return {
    root,solo,safeGroundY:-.5,rescueY:-1.6-2.2,playerStart:{pos:new T.Vector3(x,floor,z),yaw},objectives,stats,
    extraction:{pos:V(t.extraction),radius:t.extraction[3]},enemySpawns,coverPoints:t.coverPoints.map(V),
    zones:t.zones,interiorBoxes:t.interiorBoxes.map(b=>({min:V(b),max:V(b.slice(3))})),
    contactMaterial:contactsAt(G,t),packageAudio:{emitters:t.audio},visitorSalt:t.visitor[variant],hostageCast:t.cast,
    skylights:[],shedLights:[],placed:[],vantage:{stairsFoot:V(t.vantage[0]),roof:V(t.vantage[1])},
    cinematicPath:t.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),
    diagnostics:()=>({sourceGeometry:stats,nav:physics.matchDebug.stats(),...panels.diagnostics(),ladder:ladders.active}),
    get onLadder(){return ladders.active;},
    groundSurfaceAt:()=> 'concrete',
    reset(){ladders.reset();panels.reset();},
    update(dt){
      for(const relay of relays)relay.userData.update(dt);
      if(!G.player?.pos||(!G.player.alive&&!G.matchRounds))return;
      panels.update(dt);
      if(!G.matchRounds||G.matchRounds.canMove)ladders.update(G.player,dt);
    }
  };
}

function rescueLocations(G,t){
  function point([x,y,z]){
    const n=G.physics.matchDebug.nearestNav(x,y,z);
    check(n&&Math.hypot(n.x-x,n.z-z)<=1.1&&Math.abs(n.y-y)<=.3,'navigation');
    return {x:n.x,y:n.y,z:n.z};
  }
  const vector=([x,y,z])=>({x,y,z});
  const area=b=>({min:vector(b.min),max:vector(b.max)});
  const spawns={},buyZones={};
  for(const [team,row] of Object.entries(t.teams)){
    spawns[team]=row.starts.map(point);
    buyZones[team]=row.buyZones.map(area);
  }
  point(t.extraction);
  return {spawns,buyZones,hostages:t.hostages.map(point),guardPositions:t.guards.map(point),
    rescueZones:[area(t.rescue)],affinitySeeds:t.affinitySeeds};
}

export async function installQuayRounds(G,config,t,variant,api){
  if(variant==='standard')return;
  check(variant==='hostage','variant');
  return api.installMatchRounds(G,config,{
    mapName:window.__CHOKEPOINT_MAP.name,
    createMap:game=>rescueLocations(game,t),
    createBotObjective:options=>createEscortObjectives(G,options,api.createRescueBotObjectives),
  });
}
