// A rescue and a pair of solo editions share a single ordered collision mesh.
// The restored edition stops before the optional extra layer.
import {contactsAt,validateSurfaces} from './terrain.js';
import {linkRelay,rescueLocations} from './mission-terrain.js';
import {createLadders} from './ladders.js';

const num=(x,lo=-256,hi=256)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(a,min,max=min)=>Array.isArray(a)&&num(a.length,min,max);
const vec=(a,n=3)=>list(a,n)&&a.every(v=>num(v));
const label=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const salt=a=>list(a,1,96)&&a.every(v=>Number.isInteger(v)&&num(v,0,255));
const check=(ok,field)=>{if(!ok)throw Error('Invalid rural '+field);};
function fields(v,keys){
  check(v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&
    keys.every(k=>Object.hasOwn(v,k)),'fields');
}
function bounds({min,max},limit=32,n=3){
  check(vec(min,n)&&vec(max,n)&&min.every((v,i)=>num(max[i]-v,.005,limit)),'volume');
}

export function validateRuralTerrain(t,names){
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water',
    'interiorBoxes','extraction','enemySpawns','zones','relays','visitor','audio','doors','ladders',
    'breakables','teams','cast','hostages','guards','rescue','radius','baseCount','premise'],480);
  check(!t.crates.length&&Number.isInteger(t.baseCount)&&num(t.baseCount,1,t.collision.length),'layers');
  check(typeof t.premise==='string'&&/^[\p{L}\p{N} .,!?’'_-]{1,192}$/u.test(t.premise),'premise');
  fields(t.visitor,['hostage','restored','remaster']);
  fields(t.cast,['salt','theme']);
  check(Object.values(t.visitor).every(salt)&&salt(t.cast.salt)&&list(t.cast.theme,0,64)&&t.cast.theme.every(label),'cast');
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
    zones.has(s[1])&&vec(s[2])&&inside(s[2])),'patrol');
  const ground=t.enemySpawns.filter(s=>s[0]==='ground').length;
  check(ground>=6&&ground<t.enemySpawns.length,'patrol types');
  check(list(t.relays,3)&&new Set(t.relays.map(r=>r.id)).size===3,'objectives');
  for(const r of t.relays){
    fields(r,['id','label','pos','zone','yaw']);
    check(label(r.id)&&vec(r.pos)&&inside(r.pos)&&zones.has(r.zone)&&num(r.yaw,-7,7)&&
      typeof r.label==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,60}$/u.test(r.label),'relay');
  }
  check(list(t.audio,0,24)&&new Set(t.audio.map(a=>a.id)).size===t.audio.length,'emitters');
  for(const a of t.audio){
    const radio=a.breakable===true;
    fields(a,['id','position','synth','range','gain',...(radio?['eqProfile','breakable']:[])]);
    check(label(a.id)&&vec(a.position)&&num(a.range,1,128)&&num(a.gain,0,1)&&
      (radio?a.eqProfile==='am_radio'&&a.synth==='guitar':['wind','hum','drip'].includes(a.synth)),'emitter');
  }
  check(list(t.doors,0,32)&&list(t.breakables,0,96)&&list(t.ladders,0,32),'props');
  for(const b of t.ladders){
    fields(b,['min','max']);bounds(b,40);
    const w=b.max[0]-b.min[0],d=b.max[2]-b.min[2];
    check(Math.min(w,d)<=1&&Math.max(w,d)<=8&&b.max[1]-b.min[1]>=.5,'ladder');
  }
  const ids=new Set();
  let triangles=0;
  function interactive(b,keys){
    fields(b,['id','min','max','positions',...keys]);bounds(b,16);
    const p=b.positions;
    check(list(p,9,512*9)&&p.length%9===0&&(triangles+=p.length/9)<=1024&&
      p.every((x,i)=>num(x,b.min[i%3]-.001,b.max[i%3]+.001)),'moving collision');
    const node=names.get(b.id);
    check(label(b.id)&&!ids.has(b.id)&&node?.kind==='Group'&&node.name===b.id&&node.children.length,'interactive group');
    ids.add(b.id);
  }
  for(const b of t.breakables){
    interactive(b,['glass','health']);check(typeof b.glass==='boolean'&&num(b.health,1,10000),'breakable');
  }
  for(const d of t.doors){
    interactive(d,['wait','speed','pivot','angle']);
    check(num(d.wait,2,120)&&num(d.speed,.01,32)&&num(d.angle,.01,2*Math.PI),'door motion');
    check(vec(d.pivot)&&d.pivot.every((x,i)=>num(x,d.min[i]-.25,d.max[i]+.25)),'pivot');
  }
  fields(t.teams,['OPS','MRC']);
  const points=(a,min,max)=>list(a,min,max)&&a.every(v=>vec(v)&&inside(v));
  check(Object.values(t.teams).every(starts=>points(starts,5,32))&&num(t.radius,1,16),'team starts');
  check(points(t.hostages,4,6)&&points(t.guards,5,16)&&points(t.rescue,1,16),'rescue points');
  return t;
}

const indices=p=>Uint32Array.from({length:p.length/3},(_,i)=>i);
function movingObjects(G,t,root){
  const {physics,THREE:{Vector3,MathUtils}}=G;
  const up=new Vector3(0,1,0);
  function moving(row){
    const object=root.getObjectByName(row.id);
    check(object?.isGroup,'moving node');
    const group=physics.addMovingTriangles(new Float32Array(row.positions),indices(row.positions),row.glass?'glass':'wood');
    return {row,object,group};
  }
  function pose(d,t){
    const angle=d.row.angle*t*d.direction;
    d.object.quaternion.setFromAxisAngle(up,angle);
    d.object.position.copy(d.pivot).sub(d.pivot.clone().applyQuaternion(d.object.quaternion));
    physics.transformTriangles(d.group,{pivot:d.row.pivot,axis:up.toArray(),angle});
  }
  const doors=t.doors.map(row=>{
    const pivot=new Vector3(...row.pivot),center=new Vector3(...row.min).add(new Vector3(...row.max)).multiplyScalar(.5);
    const door={...moving(row),pivot,center,t:0,hold:0,target:0,direction:1};
    pose(door,0);
    return door;
  });
  const props=t.breakables.map(row=>({...moving(row),hp:row.health,dead:false}));
  function toggle(item,dead){
    item.dead=dead;
    item.object.visible=!dead;
    physics.setTrianglesEnabled(item.group,!dead);
    G.renderer.shadowMap.needsUpdate=true;
  }
  G.events.on('impact',hit=>{
    if(hit?.from!=='player'||!hit.point)return;
    const {x,y,z}=hit.point;
    for(const item of props){
      if(item.dead)continue;
      const {min,max,glass}=item.row;
      // Prefer the actual triangle hit. A nearby pane may share the same bounds.
      if(hit.tri?.movingGroup ? hit.tri.movingGroup!==item.group :
         x<min[0]-.025||x>max[0]+.025||y<min[1]-.025||y>max[1]+.025||z<min[2]-.025||z>max[2]+.025)continue;
      if((item.hp-=28)<=0){
        if(glass){
          hit.audioHandled=true;
          G.events.emit('world:glassBreak',{position:hit.point,source:hit.source});
        }
        toggle(item,true);
      }
      break;
    }
  });
  function reset(){
    for(const d of doors){
      d.t=d.target=d.hold=0;d.direction=1;
      pose(d,0);physics.setTriangleNavigation(d.group,false);
    }
    for(const item of props){item.hp=item.row.health;toggle(item,false);}
    G.renderer.shadowMap.needsUpdate=true;
  }
  function update(player,dt){
    const actors=[player,...(G.enemies?.list||[])].filter(a=>a?.alive&&a.pos&&a.type!=='gull');
    for(const d of doors){
      const {row,center,pivot}=d;
      const distance=a=>Math.hypot(a.pos.x-center.x,a.pos.z-center.z);
      const near=actors.find(a=>distance(a)<2.7&&Math.abs(a.pos.y-row.min[1])<2.2);
      if(near){
        d.hold=row.wait;
        if(d.t<.001&&d.target===0){
          const lever=center.clone().sub(pivot),toward=near.pos.clone().sub(pivot);
          d.direction=-Math.sign(lever.z*toward.x-lever.x*toward.z)||1;
        }
      }else d.hold=Math.max(0,d.hold-dt);
      d.target=d.hold>0?1:0;
      const delta=d.target-d.t,step=dt*(row.speed/row.angle);
      const next=MathUtils.clamp(d.t+Math.sign(delta)*Math.min(Math.abs(delta),step),0,1);
      if(next===d.t)continue;
      pose(d,next);
      // Test the new physical pose before committing it. A blocked door pauses.
      const blocked=actors.some(a=>{
        if(distance(a)>=3||Math.abs(a.pos.y-center.y)>=3)return false;
        const round=a.roundActor;
        const height=a===player?(a.crouching?(a.tuning?.crouchHeight??1.15):(a.tuning?.standHeight??1.8)):
          round?(round.crouching?CZ.movement.crouchHeight:CZ.movement.standHeight):1.3;
        return !physics.canStand(a.pos,height,(a===player||round) ? .32 : .25);
      });
      if(blocked){pose(d,d.t);continue;}
      d.t=next;
      physics.setTriangleNavigation(d.group,d.t>=.999);
      G.renderer.shadowMap.needsUpdate=true;
    }
  }
  const diagnostics=()=>({
    doors:doors.map(d=>({id:d.row.id,t:d.t,target:d.target,position:d.object.position.toArray(),collisionTriangles:d.group.ids.length})),
    breakables:props.map(p=>({id:p.row.id,hp:p.hp,dead:p.dead,collisionEnabled:p.group.enabled}))
  });
  return {update,reset,diagnostics};
}

export function createRuralTerrain(G,t,root){
  const {physics,THREE:T}=G;
  const V=a=>new T.Vector3(...a);
  G.rng.fork(); // reserve the prop stream before the mission's first encounter
  const {variant,group,worldBox}=window.__CHOKEPOINT_MAP,solo=group==='solo';
  const layers=variant==='restored'?t.collision.slice(0,t.baseCount):t.collision;
  for(const {positions,surface} of layers)
    physics.addTriangles(new Float32Array(positions),indices(positions),surface);
  const doors=movingObjects(G,t,root);
  const ladders=createLadders(G,t.ladders,{sideExit:false,landingMargin:.005});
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
  check(Number.isFinite(floor)&&Math.abs(y-floor)<=2.1,'start floor');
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
  const stats={doors:t.doors.length,breakables:t.breakables.length,ladders:t.ladders.length};
  const rescueY=worldBox.min[1];
  return {
    root,solo,rescueY,safeGroundY:rescueY+2,playerStart:{pos:start,yaw},objectives,
    extraction:{pos:V(t.extraction),radius:t.extraction[3]},enemySpawns,coverPoints,stats,
    zones:t.zones,interiorBoxes:t.interiorBoxes.map(b=>({min:V(b),max:V(b.slice(3))})),
    contactMaterial:contactsAt(G,t),packageAudio:{emitters:t.audio},visitorSalt:t.visitor[variant],hostageCast:t.cast,
    skylights:[],shedLights:[],placed:[],vantage:{stairsFoot:start.clone(),roof:objectives[0].pos.clone()},
    cinematicPath:t.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),
    diagnostics:()=>({sourceGeometry:stats,nav:physics.matchDebug.stats(),...doors.diagnostics(),ladder:ladders.active,
      objectiveChecks,spawnRejections:[],spawnCount:enemySpawns.length,groundSpawnCount:coverPoints.length,
      airSpawnCount:enemySpawns.length-coverPoints.length}),
    get onLadder(){return ladders.active;},
    groundSurfaceAt(x,z){
      return physics.raycast(new T.Vector3(x,G.player?.pos?.y+.1||2,z),new T.Vector3(0,-1,0),2)?.surface||'concrete';
    },
    reset(){ladders.reset();doors.reset();},
    update(dt){
      for(const relay of relays)relay.userData.update(dt);
      G.render.post.wet=0;
      if(!G.matchRounds&&(!G.player?.pos||!G.player.alive))return;
      doors.update(G.player,dt);
      if(G.player?.alive&&(!G.matchRounds||G.matchRounds.canMove))ladders.update(G.player,dt);
    }
  };
}

export async function installRuralRounds(G,config,t,variant,api){
  if(variant==='restored'||variant==='remaster')return;
  check(variant==='hostage','variant');
  return api.installMatchRounds(G,config,{
    mapName:window.__CHOKEPOINT_MAP.name,
    createMap:game=>rescueLocations(game,t,t.extraction[3]),
    createBotObjective:api.createRescueBotObjectives,
    titlePremise:t.premise,
    individualHostageMarkers:true
  });
}
