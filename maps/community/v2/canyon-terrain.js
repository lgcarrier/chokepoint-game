// Layered solo encounters share the mission controller, relay animation,
// triangle collision and ladder solver. Lifts keep their own collision hulls.
import {contactsAt,validateSurfaces} from './terrain.js';
import {linkRelay} from './mission-terrain.js';
import {createLadders} from './ladders.js';

const num=(x,lo=-256,hi=256)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(a,min,max=min)=>Array.isArray(a)&&num(a.length,min,max);
const vec=(a,n=3)=>list(a,n)&&a.every(v=>num(v));
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const check=(ok,field)=>{if(!ok)throw Error('Invalid vertical mission '+field);};
function fields(v,keys){
  check(v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&
    keys.every(k=>Object.hasOwn(v,k)),'fields');
}
function bounds({min,max},limit,n=3){
  check(vec(min,n)&&vec(max,n)&&min.every((x,i)=>num(max[i]-x,.005,limit)),'volume');
}

export function validateCanyonTerrain(t,names){
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water',
    'interiorBoxes','extraction','enemySpawns','zones','relays','visitor','audio','doors','buttons','ladders'],288);
  check(!t.crates.length&&list(t.visitor,1,96)&&t.visitor.every(v=>Number.isInteger(v)&&num(v,0,255)),'metadata');
  check(list(t.interiorBoxes,0,64)&&list(t.zones,1,16),'areas');
  for(const b of t.interiorBoxes){
    check(vec(b,6),'room');
    bounds({min:b.slice(0,3),max:b.slice(3)},256);
  }
  const zones=new Set();
  for(const z of t.zones){
    fields(z,['name','min','max']);bounds(z,512,2);
    check(id(z.name)&&!zones.has(z.name),'zone');zones.add(z.name);
  }
  check(vec(t.extraction,4)&&inside(t.extraction.slice(0,3))&&num(t.extraction[3],.5,16),'extraction');
  check(list(t.enemySpawns,7,64)&&t.enemySpawns.every(s=>list(s,3)&&['air','ground'].includes(s[0])&&
    zones.has(s[1])&&vec(s[2])&&inside(s[2])),'patrol');
  const ground=t.enemySpawns.filter(s=>s[0]==='ground').length;
  check(ground>=6&&ground<t.enemySpawns.length,'patrol types');
  check(list(t.relays,3)&&new Set(t.relays.map(r=>r.id)).size===3,'objectives');
  for(const r of t.relays){
    fields(r,['id','label','pos','zone','yaw']);
    check(id(r.id)&&vec(r.pos)&&inside(r.pos)&&zones.has(r.zone)&&num(r.yaw,-7,7)&&
      typeof r.label==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,60}$/u.test(r.label),'relay');
  }
  check(list(t.audio,0,24)&&new Set(t.audio.map(a=>a.id)).size===t.audio.length,'emitters');
  for(const a of t.audio){
    fields(a,['id','position','synth','range','gain']);
    check(id(a.id)&&vec(a.position)&&['wind','hum','drip','crickets'].includes(a.synth)&&
      num(a.range,1,128)&&num(a.gain,0,1),'emitter');
  }
  check(list(t.ladders,0,32)&&list(t.doors,0,32)&&list(t.buttons,0,48),'interactive count');
  for(const b of t.ladders){
    fields(b,['min','max']);bounds(b,40);
    const w=b.max[0]-b.min[0],d=b.max[2]-b.min[2];
    check(Math.min(w,d)<=1&&Math.max(w,d)<=8&&b.max[1]-b.min[1]>=.5,'ladder');
  }
  const ids=new Set(),lifts=new Set();
  let triangles=0;
  for(const d of t.doors){
    const fixed=d.kind==='fixed',lift=d.kind==='lift';
    fields(d,['id','kind','min','max','positions',...(fixed?[]:['axis','speed','distance']),...(d.kind==='slide'?['wait']:[])]);
    bounds(d,12);
    const group=names.get(d.id);
    check(id(d.id)&&!ids.has(d.id)&&group?.kind==='Group'&&group.name===d.id&&group.children.length,'door group');
    ids.add(d.id);
    const p=d.positions;
    check(list(p,9,512*9)&&p.length%9===0&&(triangles+=p.length/9)<=1024&&
      p.every((x,i)=>num(x,d.min[i%3]-.001,d.max[i%3]+.001)),'door triangles');
    if(fixed)continue;
    check(vec(d.axis)&&Math.abs(Math.hypot(...d.axis)-1)<1e-5&&num(d.speed,.01,32)&&
      num(d.distance,.01,48),'travel');
    if(lift){
      check(Math.abs(d.axis[1])===1,'lift axis');lifts.add(d.id);
    }else check(d.kind==='slide'&&d.axis[1]===0&&num(d.wait,2,120),'sliding door');
  }
  for(const b of t.buttons){
    fields(b,['target','min','max','delay']);bounds(b,4);
    check(lifts.has(b.target)&&num(b.delay,0,30),'lift switch');
  }
  for(const lift of lifts)check(t.buttons.some(b=>b.target===lift),'unreachable lift');
  return t;
}

const indices=p=>Uint32Array.from({length:p.length/3},(_,i)=>i);
function installDoors(G,t,root){
  const T=G.THREE,V=p=>new T.Vector3(...p),physics=G.physics;
  const center=b=>V(b.min).add(V(b.max)).multiplyScalar(.5);
  const moving=[];
  // Preserve source insertion order for coplanar ray hits and platform support.
  for(const row of t.doors){
    const p=new Float32Array(row.positions);
    if(row.kind==='fixed'){
      physics.addTriangles(p,indices(p),'concrete');
      continue;
    }
    const object=root.getObjectByName(row.id);
    check(object?.isGroup,'moving door');
    const group=physics.addMovingTriangles(p,indices(p),'metal');
    moving.push({row,group,object,center:center(row),t:0,target:0,hold:0});
  }
  const buttons=t.buttons.map(row=>({pos:center(row),delay:row.delay,
    lift:moving.find(d=>d.row.id===row.target),pending:null,cooldown:0}));
  const hint=document.createElement('div');
  hint.id='lift-hint';hint.hidden=true;hint.setAttribute('role','status');
  hint.style.cssText='position:fixed;left:50%;top:66%;transform:translateX(-50%);padding:10px 16px;background:#111b20dd;color:#f4e7c9;border:1px solid #a99264;font:13px var(--f-mono,monospace);pointer-events:none;z-index:20';
  document.body.appendChild(hint);
  let uses=0;
  function apply(d){
    const {axis,distance}=d.row;
    d.object.position.set(...axis).multiplyScalar(d.t*distance);
    physics.translateTriangles(d.group,axis.map(v=>v*d.t*distance));
  }
  function reset(){
    uses=0;hint.hidden=true;
    for(const d of moving){d.t=d.target=d.hold=0;apply(d);}
    for(const b of buttons){b.cooldown=0;b.pending=null;}
  }
  function switches(p,dt){
    for(const b of buttons){
      b.cooldown=Math.max(0,b.cooldown-dt);
      if(b.pending!==null&&(b.pending-=dt)<=0){
        if(Math.abs(b.lift.t-b.lift.target)<.001){
          b.lift.target=b.lift.target>.5?0:1;uses++;
        }
        b.pending=null;
      }
      const eye=p.eye||p.pos,dist=eye.distanceTo(b.pos);
      if(dist>=2.2)continue;
      const blocked=()=>physics.raycast(eye,b.pos.clone().sub(eye).normalize(),dist)?.dist<dist-.22;
      if(G.game?.state==='playing'&&!blocked()){
        const french=globalThis.CZMapLanguage?.language==='fr';
        hint.hidden=false;
        hint.textContent=b.pending!==null?
          (french?'ASCENSEUR ACTIVÉ · MONTEZ MAINTENANT':'ELEVATOR ACTIVATING · BOARD NOW'):
          (french?'E · APPELER OU RENVOYER L’ASCENSEUR':'E · CALL / RETURN ELEVATOR');
      }
      if(!b.cooldown&&G.input.pressed?.('interact')&&!blocked()){
        b.pending=b.delay;b.cooldown=b.delay+1;
      }
    }
  }
  function update(p,dt){
    hint.hidden=true;
    if(!p?.pos||!p.alive)return;
    switches(p,dt);
    for(const d of moving){
      const {min,kind,wait,distance,speed,axis}=d.row;
      const lift=kind==='lift';
      if(!lift){
        const near=(v,r)=>Math.hypot(v.x-d.center.x,v.z-d.center.z)<r&&Math.abs(v.y-min[1])<2.4;
        const enemy=G.enemies?.list?.some(e=>e.alive&&e.pos&&near(e.pos,2.6));
        d.hold=near(p.pos,3.1)||enemy?wait:Math.max(0,d.hold-dt);
        d.target=d.hold>0?1:0;
      }
      const delta=d.target-d.t;
      const next=T.MathUtils.clamp(d.t+Math.sign(delta)*Math.min(Math.abs(delta),dt*speed/distance),0,1);
      if(next===d.t)continue;
      const dy=(next-d.t)*distance*axis[1],{x,y,z}=p.pos;
      const riding=lift&&Math.abs(y-physics.movingGroundHeight(d.group,x,z,y+.13))<.13;
      if(riding&&dy>0){
        const above=p.pos.clone();above.y+=dy;
        const h=p.crouching?(p.tuning?.crouchHeight??1.15):(p.tuning?.standHeight??1.8);
        if(!physics.canStand(above,h,.32))continue;
      }
      d.t=next;apply(d);
      if(riding){p.pos.y+=dy;p.vel.y=0;p.onGround=true;}
      G.renderer.shadowMap.needsUpdate=true;
    }
  }
  reset();
  return {reset,update,diagnostics:()=>({elevatorUses:uses,doors:moving.map(d=>({
    id:d.row.id,t:d.t,target:d.target,position:d.object.position.toArray(),collisionTriangles:d.group.ids.length
  }))})};
}

export function createCanyonTerrain(G,t,root){
  const {physics,THREE:T}=G;
  const V=a=>new T.Vector3(...a);
  G.rng.fork(); // reserve the prop stream before the mission's first encounter
  for(const {positions,surface} of t.collision)
    physics.addTriangles(new Float32Array(positions),indices(positions),surface);
  const doors=installDoors(G,t,root);
  const ladders=createLadders(G,t.ladders);
  const relays=[];
  root.traverse(o=>{if(o.isGroup&&o.name==='relay_node')relays.push(o);});
  check(relays.length===t.relays.length,'relay count');
  const objectives=t.relays.map((r,i)=>{
    const object=relays[i];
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
  const stats={doors:t.doors.length,breakables:0,ladders:t.ladders.length};
  const rescueY=window.__CHOKEPOINT_MAP.worldBox.min[1];
  return {
    root,solo:true,rescueY,safeGroundY:rescueY+3,playerStart:{pos:start,yaw},objectives,
    extraction:{pos:V(t.extraction),radius:t.extraction[3]},enemySpawns,coverPoints,stats,
    zones:t.zones,interiorBoxes:t.interiorBoxes.map(b=>({min:V(b),max:V(b.slice(3))})),
    contactMaterial:contactsAt(G,t),packageAudio:{emitters:t.audio},visitorSalt:t.visitor,
    skylights:[],shedLights:[],placed:[],vantage:{stairsFoot:start.clone(),roof:objectives[0].pos.clone()},
    cinematicPath:t.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),
    diagnostics:()=>({sourceGeometry:stats,nav:physics.matchDebug.stats(),...doors.diagnostics(),ladder:ladders.active,
      objectiveChecks,spawnCount:enemySpawns.length,groundSpawnCount:coverPoints.length,
      airSpawnCount:enemySpawns.length-coverPoints.length}),
    get onLadder(){return ladders.active;},
    groundSurfaceAt(x,z){
      return physics.raycast(new T.Vector3(x,G.player?.pos?.y+.1||2,z),new T.Vector3(0,-1,0),2)?.surface||'concrete';
    },
    reset(){ladders.reset();doors.reset();},
    update(dt){
      for(const relay of relays)relay.userData.update(dt);
      G.render.post.wet=0;
      doors.update(G.player,dt);
      if(G.player?.pos&&G.player.alive)ladders.update(G.player,dt);
    }
  };
}
