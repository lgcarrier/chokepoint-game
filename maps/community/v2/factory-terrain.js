// Factory levels share the static triangle solver, layered navigation, team
// spawns and planting rules with other defusal levels. All moving volumes are
// local to the level and reference named groups in its validated scene.
import {contactsAt,installRounds,validateTerrain} from './terrain.js';
import {createLadders} from './ladders.js';
import {createConnector} from './connector.js';

const num=(n,lo=-256,hi=256)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const list=(a,lo,hi=lo)=>Array.isArray(a)&&num(a.length,lo,hi);
const vec=a=>list(a,3)&&a.every(x=>num(x));
const label=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const check=(ok,name)=>{if(!ok)throw Error('Invalid factory '+name);};
function fields(o,keys){
  check(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&
    keys.every(k=>Object.hasOwn(o,k)), 'fields');
}
function extent({min,max},limit=192){
  check(vec(min)&&vec(max)&&min.every((x,i)=>num(max[i]-x,.005,limit)), 'volume');
}
function unique(rows){
  return new Set(rows.map(row=>row.id)).size===rows.length;
}

export function validateFactoryTerrain(t,names,{rail=false}={}){
  fields(t,['collision','contacts','water','crates','bounds','cameras','playerStart','visitor','teams',
    'sites','breakables','doors','ladders','hazards','affinitySeeds','audio',...(rail?['connector']:[])]);
  const {visitor,audio,doors,breakables,ladders,hazards,connector,...terrain}=t;
  // The pipework can span several elevations in one horizontal cell.
  validateTerrain(terrain,{dense:true,sphericalBuyZones:true});
  check(!terrain.crates.length&&list(visitor,1,96)&&visitor.every(x=>Number.isInteger(x)&&num(x,0,255)), 'metadata');
  check(list(doors,0,32)&&list(breakables,0,96)&&list(ladders,0,32)&&list(hazards,0,32),'counts');
  if(rail){
    fields(connector,['upper','lower','lanes']);
    const {upper,lower,lanes}=connector;
    check(vec(upper)&&vec(lower)&&Number.isInteger(lanes)&&num(lanes,1,4)&&
      upper[0]===lower[0]&&num(upper[1]-lower[1],.42,1)&&num(Math.abs(upper[2]-lower[2]),.5,2.2)&&
      [upper,lower].every(p=>p.every((v,i)=>num(v,t.bounds.min[i],t.bounds.max[i]-(i===0?(lanes-1)*1.5:0)))),'connector');
  }
  validateMovingProps({doors,breakables,ladders},names,{demolition:true,rail});
  for(const b of hazards){
    fields(b,['min','max','damage']);extent(b);
    check(num(b.damage,0,1e6),'hazard');
  }
  check(list(audio,0,24)&&unique(audio),'emitters');
  for(const row of audio){
    const music=row.synth==='waltz'||row.synth==='flamenco';
    const triggered=rail&&['bird','flyby'].includes(row.synth);
    fields(row,['id','position','range','gain','synth',...(triggered?['triggered']:music?['eqProfile']:[])]);
    if(triggered)check(row.triggered===true,'trigger');
    check(label(row.id)&&vec(row.position)&&num(row.range,1,128)&&num(row.gain,0,1)&&
      (triggered||music&&['muffled_wall','open_window'].includes(row.eqProfile)||!music&&
        ['wind','hum','crickets'].includes(row.synth)),'ambience');
  }
  return t;
}

// Both rescue and defusal use the same geometry and motion budgets.
export function validateMovingProps({doors,breakables,ladders},names,{demolition=false,rail=false}={}){
  const ids=new Set();
  let triangles=0,references=0;
  function moving(row,properties){
    fields(row,['id','min','max','positions',...properties]);
    const {id,min,max,positions:p}=row;
    extent(row,32);
    const node=names.get(id);
    check(label(id)&&!ids.has(id)&&node?.kind==='Group'&&node.name===id&&node.children.length>0,'interactive group');
    ids.add(id);
    check(list(p,9,512*9)&&p.length%9===0&&(triangles+=p.length/9)<=2048,'moving triangles');
    for(let i=0;i<p.length;i+=9){
      for(let k=i;k<i+9;k++) check(num(p[k],min[k%3]-.001,max[k%3]+.001),'moving vertex');
      const span=k=>Math.ceil((Math.max(p[k],p[k+3],p[k+6])-Math.min(p[k],p[k+3],p[k+6]))/2)+2;
      check((references+=span(i)*span(i+2))<=24000,'moving footprint');
    }
  }
  for(const b of breakables){
    moving(b,demolition?['health','glass','site',...(rail?['triggerOnly']:[])]:['health','glass']);
    if(rail)check(b.triggerOnly===true&&!b.glass&&['A','B'].includes(b.site),'cargo trigger');
    check(num(b.health,1,1e8)&&typeof b.glass==='boolean'&&(!demolition||[null,'A','B'].includes(b.site)),'breakable');
  }
  for(const d of doors){
    const rotating=Object.hasOwn(d,'pivot');
    if(!demolition)check(!rotating&&Number.isSafeInteger(d.button)&&num(d.button,0,65535),'door switch');
    moving(d,['axis','speed','wait','triggers',...(demolition?[]:['button']),...(rotating?['pivot','angle']:['distance'])]);
    check(vec(d.axis)&&Math.abs(Math.hypot(...d.axis)-1)<1e-5&&
      num(d.speed,.01,32)&&(d.wait===-1||num(d.wait,0,120))&&list(d.triggers,rotating?0:1,12),'door');
    if(rotating){
      check(vec(d.pivot)&&d.pivot.every((x,i)=>num(x,d.min[i]-.25,d.max[i]+.25))&&
        num(d.angle,-2*Math.PI,2*Math.PI)&&Math.abs(d.angle)>=.01,'door pivot');
    }else check(num(d.distance,.01,16),'sliding distance');
    for(const b of d.triggers){fields(b,['min','max']);extent(b,32);}
  }
  for(const b of ladders){
    fields(b,['min','max']);extent(b,40);
    const width=b.max[0]-b.min[0],depth=b.max[2]-b.min[2];
    check(Math.min(width,depth)<=1&&Math.max(width,depth)<=8&&b.max[1]-b.min[1]>=.5,'ladder');
  }
}

const indices=p=>Uint32Array.from({length:p.length/3},(_,i)=>i);
export function addMoving(G,root,row,surface='wood'){
  const object=root.getObjectByName(row.id);
  check(object?.isGroup,'missing moving group');
  const group=G.physics.addMovingTriangles(new Float32Array(row.positions),indices(row.positions),surface);
  G.physics.setTriangleNavigation(group,true);
  return {row,object,group};
}
function touches(p,{min,max},r){
  return p.x>=min[0]-r&&p.x<=max[0]+r&&p.z>=min[2]-r&&p.z<=max[2]+r&&p.y+1.8>=min[1]&&p.y<=max[1];
}

function installBreakables(G,t,root){
  const items=t.breakables.map(row=>({...addMoving(G,root,row),hp:row.health,dead:false}));
  function toggle(item,dead){
    item.dead=dead;
    item.object.visible=!dead;
    G.physics.setTrianglesEnabled(item.group,!dead);
  }
  function reset(){
    for(const item of items){
      item.hp=item.row.health;
      toggle(item,false);
    }
  }
  G.events.on('impact',hit=>{
    if(hit?.from!=='player'||!hit.point)return;
    const {x,y,z}=hit.point;
    for(const item of items){
      const {min,max,glass}=item.row;
      if(item.row.triggerOnly||item.dead||x<min[0]-.08||x>max[0]+.08||y<min[1]-.08||y>max[1]+.08||z<min[2]-.08||z>max[2]+.08)continue;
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
  G.events.on('match:roundEvent',event=>{
    if(event.type!=='bombExploded'||!event.site)return;
    for(const item of items)if(item.row.site===event.site)toggle(item,true);
  });
  return {reset,diagnostics:()=>items.map(({row,dead})=>({id:row.id,dead}))};
}

export function installDoors(G,t,root,{surface='wood',showHold=false}={}){
  const items=t.doors.map(row=>({...addMoving(G,root,row,surface),t:0,hold:0}));
  function apply(d){
    const {axis,pivot}=d.row;
    if(pivot){
      const angle=d.row.angle*d.t;
      const {Vector3}=G.THREE;
      d.object.position.set(...pivot);
      d.object.quaternion.setFromAxisAngle(new Vector3(...axis).normalize(),angle);
      d.object.position.sub(new Vector3(...pivot).applyQuaternion(d.object.quaternion));
      G.physics.transformTriangles(d.group,{pivot,axis,angle});
      return;
    }
    const offset=axis.map(x=>x*d.row.distance*d.t);
    d.object.position.set(...offset);
    G.physics.transformTriangles(d.group,{offset});
  }
  function reset(){
    for(const d of items){d.t=0;d.hold=0;apply(d);}
  }
  function update(dt){
    const actors=G.matchRounds?G.matchRounds.state.players.filter(a=>a.alive).map(a=>a.position):
      G.player?.alive?[G.player.pos]:[];
    for(const d of items){
      const {triggers,wait,speed}=d.row;
      const distance=Math.abs(d.row.angle??d.row.distance);
      const near=actors.some(p=>p&&(triggers.length?
        triggers.some(b=>touches(p,b,.34)):touches(p,d.row,1.1)));
      d.hold=near?(wait<0?Infinity:wait):Math.max(0,d.hold-dt);
      const target=near||d.hold>0?1:0;
      if(d.t===target)continue;
      d.t+=Math.sign(target-d.t)*Math.min(Math.abs(target-d.t),dt*speed/distance);
      apply(d);
    }
  }
  reset();
  return {reset,update,diagnostics:()=>items.map(({row,t,hold})=>showHold?{id:row.id,t,hold}:{id:row.id,t})};
}

// Half-second contact ticks are independent per actor and volume. Health,
// death and scoring remain the responsibility of the match controller.
function installHazards(G,volumes){
  const next=new Map();
  let elapsed=0,hits=0;
  function reset(){next.clear();elapsed=0;}
  function update(dt){
    const rounds=G.matchRounds;
    if(!rounds||!['live','planted'].includes(rounds.state.phase))return;
    elapsed+=dt;
    for(const player of rounds.state.players){
      if(!player.alive)continue;
      const pos=player.human?G.player?.pos:player.position;
      if(!pos)continue;
      for(let i=0;i<volumes.length;i++){
        const hazard=volumes[i],key=player.id+':'+i;
        if(!touches(pos,hazard,.32)){next.delete(key);continue;}
        if((next.get(key)||0)>elapsed)continue;
        next.set(key,elapsed+.5);
        rounds.damageEnvironment(player.id,hazard.damage*.5);
        hits++;
      }
    }
  }
  return {reset,update,diagnostics:()=>({volumes:volumes.length,hits,unsupportedBotTicks:0,
    damageApi:typeof G.matchRounds?.damageEnvironment==='function'})};
}

export function createFactoryTerrain(G,t,root){
  const {physics,THREE:{Vector3}}=G;
  for(const {positions,surface} of t.collision)
    physics.addTriangles(new Float32Array(positions),indices(positions),surface);
  const ladders=createLadders(G,t.ladders);
  const breakables=installBreakables(G,t,root);
  const doors=installDoors(G,t,root);
  const hazards=installHazards(G,t.hazards);
  physics.build();
  const connector=t.connector?createConnector(G,t.connector):null;
  const [x,y,z,yaw]=t.playerStart;
  const h=physics.groundHeight(x,z,y+.25);
  check(Number.isFinite(h),'unsupported start');
  const pos=new Vector3(x,h,z);
  function reset(){
    breakables.reset();hazards.reset();ladders.reset();doors.reset();
  }
  G.events.on('match:roundEvent',event=>{if(event.type==='roundStart')reset();});
  const stats={doors:t.doors.length,breakables:t.breakables.length,ladders:t.ladders.length};
  const horizontal=([x,,z])=>[x,z];
  return {
    root,connector,playerStart:{pos,yaw},extraction:{pos:pos.clone(),radius:2},
    packageAudio:{emitters:t.audio},contactMaterial:contactsAt(G,t),visitorSalt:t.visitor,
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],stats,
    cinematicPath:t.cameras.map(v=>({pos:v.slice(0,3),look:v.slice(3)})),
    zones:[{name:'yard',min:horizontal(t.bounds.min),max:horizontal(t.bounds.max)}],
    interiorBoxes:[],skylights:[],shedLights:[],vantage:{stairsFoot:pos.clone(),roof:pos.clone()},
    get onLadder(){return ladders.active;},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos?.y??20;
      return physics.raycast(new Vector3(x,feet+.5,z),new Vector3(0,-1,0),20)?.surface||'concrete';
    },
    diagnostics:()=>({sourceGeometry:stats,doors:doors.diagnostics(),breakables:breakables.diagnostics(),
      connector:connector?.diagnostics(),ladder:ladders.active,hazards:hazards.diagnostics(),nav:physics.matchDebug.stats()}),
    reset,
    update(dt){
      G.render.post.wet=0;
      if(G.player?.pos&&G.player.alive)ladders.update(G.player,dt);
      doors.update(dt);hazards.update(dt);
    },
  };
}

export function installFactoryRounds(G,config,t){
  // Only the demolition cargo doubles as a planting surface.
  return installRounds(G,config,t.connector?{...t,crates:t.breakables}:t);
}
