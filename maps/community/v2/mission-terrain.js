// A mission uses shared triangle collision and an explicit list of physical,
// animated and acoustic props. Imported names only identify nodes in this scene.
import {validateSurfaces,contactsAt} from './terrain.js';

const inRange=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const list=(v,min,max=min)=>Array.isArray(v)&&inRange(v.length,min,max);
const vec=(v,n=3)=>list(v,n)&&v.every(x=>inRange(x,-256,256));
const label=s=>typeof s==='string'&&/^[a-z0-9_][a-z0-9_-]{0,63}$/.test(s);
const salt=v=>list(v,1,64)&&v.every(b=>Number.isInteger(b)&&inRange(b,0,255));
const box=(lo,hi,n=3)=>vec(lo,n)&&vec(hi,n)&&lo.every((x,i)=>x<hi[i]);
const check=(ok,msg)=>{if(!ok)throw Error('Invalid mission '+msg)};
function fields(value,keys){
  check(value && Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length===keys.length&&
    keys.every(k=>Object.hasOwn(value,k)),'fields');
}

// One short Opus loop per emitter. Check page boundaries, stream continuity,
// channel count and elapsed samples before handing the bytes to Web Audio.
function validateLoop(text){
  check(typeof text==='string'&&text.length<=512*1024&&text.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(text),'loop');
  const raw=atob(text);
  check(btoa(raw)===text,'loop encoding');
  const u8=i=>raw.charCodeAt(i),u32=i=>u8(i)+256*u8(i+1)+65536*u8(i+2)+16777216*u8(i+3);
  const id=u32(14);
  let offset=0,page=0,time=0;
  while(offset<raw.length){
    const parts=u8(offset+26),start=offset+27+parts;
    let next=start;
    for(let i=offset+27;i<start;i++)next+=u8(i);
    const samples=u32(offset+6);
    check(parts>0&&next<=raw.length&&raw.startsWith('OggS\x00',offset)&&
      u8(offset+5)===(page===0?2:next===raw.length?4:0)&&
      u32(offset+14)===id&&u32(offset+18)===page&&u32(offset+10)===0&&
      inRange(samples,time,48000*24)&&page<256,'loop page');
    if(page===0)check(next-start===19&&raw.startsWith('OpusHead\x01\x01',start)&&u8(start+18)===0,'loop header');
    if(page===1)check(next-start<=8192&&raw.startsWith('OpusTags',start),'loop tags');
    page++;time=samples;offset=next;
  }
  check(page>=3&&time>0,'loop length');
}

export function validateMissionTerrain(t) {
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water',
    'interiorBoxes','extraction','enemySpawns','zones','vantage','relays','lamps','pool','animals',
    'teams','rescue','hostages','guards','radius','destructibles','visitor','cast','audio']);
  check(t.crates.length===0&&list(t.interiorBoxes,0,1024)&&t.interiorBoxes.every(b=>vec(b,6)),'interiors');
  check(vec(t.extraction,4)&&inRange(t.extraction[3],.5,16)&&list(t.vantage,2)&&t.vantage.every(v=>vec(v)),'extraction');
  check(list(t.zones,1,16),'zones');
  for(const v of t.zones){
    fields(v,['min','max','name']);check(label(v.name)&&box(v.min,v.max,2),'zone');
  }
  const known=z=>t.zones.some(v=>v.name===z);
  check(list(t.enemySpawns,0,96)&&t.enemySpawns.every(r=>list(r,3)&&['ground','air'].includes(r[0])&&known(r[1])&&vec(r[2])),'encounters');
  check(list(t.relays,0,8),'relays');
  for(const r of t.relays){
    fields(r,['id','pos','label','yaw','zone']);
    check(label(r.id)&&vec(r.pos)&&known(r.zone)&&inRange(r.yaw,-7,7)&&
      typeof r.label==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,60}$/u.test(r.label),'relay');
  }
  check(list(t.pool,0,16)&&t.pool.every(label)&&list(t.lamps,0,512)&&
    t.lamps.every(v=>vec(v,5)&&inRange(v[3],0,128)&&inRange(v[4],.1,64)),'light pool');
  check(list(t.animals,0,48)&&list(t.destructibles,0,128),'prop count');
  for(const a of t.animals){
    fields(a,['name','clock','peck','yaw']);
    check(label(a.name)&&inRange(a.clock,0,600)&&inRange(a.yaw,-7,7)&&typeof a.peck==='boolean','decoration');
  }
  for(const b of t.destructibles){
    fields(b,['min','max','id','actor','health','surface']);
    check(label(b.id)&&box(b.min,b.max)&&Number.isInteger(b.actor)&&inRange(b.actor,-1,t.animals.length-1)&&
      inRange(b.health,1,10000)&&['glass','wood','metal'].includes(b.surface),'destructible');
  }
  fields(t.teams,['OPS','MRC']);
  const positions=(a,min,max)=>list(a,min,max)&&a.every(v=>vec(v)&&inside(v));
  check(Object.values(t.teams).every(v=>positions(v,5,32))&&positions(t.rescue,1,16)&&
    positions(t.hostages,4,6)&&positions(t.guards,5,16)&&inRange(t.radius,1,16),'rescue areas');
  fields(t.visitor,['hostage','standard']);
  fields(t.cast,['salt','theme']);
  check(Object.values(t.visitor).every(salt)&&salt(t.cast.salt)&&list(t.cast.theme,0,64)&&t.cast.theme.every(label),'cast');
  check(list(t.audio,0,24)&&new Set(t.audio.map(a=>a.id)).size===t.audio.length,'audio');
  let bytes=0;
  for(const a of t.audio){
    const props=['id','position','synth','eqProfile','range','gain'];
    if(a.breakable===true){
      props.push('breakable','bounds','nativeBrush');
      check(list(a.bounds,2)&&box(...a.bounds)&&t.destructibles.some(v=>v.id===a.nativeBrush),'speaker');
    }
    if(Object.hasOwn(a,'clip')){
      props.push('clip');validateLoop(a.clip);
      check((bytes+=a.clip.length)<=2*1024*1024,'audio budget');
    }
    fields(a,props);
    check(label(a.id)&&vec(a.position)&&['opera','guitar','waltz','flamenco'].includes(a.synth)&&
      ['am_radio','open_window','muffled_wall'].includes(a.eqProfile)&&inRange(a.gain,0,1)&&inRange(a.range,1,256),'sound');
  }
  return t;
}

function illumination(G,t,root){
  const lamps=t.pool.map(id=>root.getObjectByName(id));
  check(lamps.every(o=>o?.isPointLight),'lamp node');
  let elapsed=1;
  function update(dt=1){
    elapsed+=dt;if(elapsed<.25)return;elapsed=0;
    const p=G.camera.position;
    const candidates=t.lamps.map(v=>({v,d:(v[0]-p.x)**2+(v[1]-p.y)**2+(v[2]-p.z)**2}))
      .filter(a=>a.d<22*22).sort((a,b)=>a.d-b.d);
    lamps.forEach((o,i)=>{
      const v=candidates[i]?.v;
      o.intensity=v?v[3]:0;
      if(v){o.distance=v[4];o.position.fromArray(v);o.updateMatrixWorld(true);}
    });
  }
  const prior=G.scene.onBeforeRender;
  G.scene.onBeforeRender=function(renderer,scene,camera,...rest){
    prior?.call(this,renderer,scene,camera,...rest);
    if(camera===G.camera)update(.26);
  };
  update();
  return {lamps,update};
}

function interactiveProps(G,t,root){
  const actors=t.animals.map(a=>{
    const object=root.getObjectByName(a.name),head=a.peck&&object?.children.find(n=>n.isGroup);
    check(object?.isGroup&&(!a.peck||head),'actor node');
    return {...a,object,head};
  });
  const items=t.destructibles.map(data=>{
    const object=root.getObjectByName(data.id);
    check(object?.isGroup,'destructible node');
    return {data,object};
  });
  function reset(){
    for(const a of actors)a.object.visible=true;
    for(const item of items){
      const {min,max,surface,id,health}=item.data;
      item.hp=health;item.object.visible=true;
      item.box??=G.physics.addBox(min,max,{surface,tag:id,noNav:true});
    }
  }
  reset();
  G.events.on('impact',hit=>{
    if(hit?.from!=='player'||!hit.point)return;
    const {x,y,z}=hit.point;
    for(const item of items){
      const {min,max,surface,actor}=item.data;
      if(!item.box||[x,y,z].some((n,i)=>n<min[i]-.06||n>max[i]+.06))continue;
      if((item.hp-=28)<=0){
        if(surface==='glass'){
          hit.audioHandled=true;
          G.events.emit('world:glassBreak',{position:hit.point,source:hit.source});
        }
        item.object.visible=false;
        G.physics.removeBox(item.box);item.box=null;
        if(actor>=0)actors[actor].object.visible=false;
      }
      break;
    }
  });
  function update(dt){
    for(const a of actors)if(a.head&&a.object.visible){
      a.clock+=dt;
      const peck=Math.max(0,Math.sin(a.clock*.85))**12;
      a.head.rotation.x=-peck*.85;
      a.head.position.y=.38-peck*.06;
      // Decomposing a quaternion can shift a half-turn onto X and Z.
      // These props turn around the vertical axis only.
      a.object.rotation.set(0,a.yaw+Math.sin(a.clock*.32)*.08,0);
    }
  }
  return {reset,update};
}

export function linkRelay(T,object,index){
  const group=object.getObjectByName('relay_dynamic');
  check(group?.children.length>=3&&group.children[0].material?.color,'relay dynamics');
  const [light,...parts]=group.children,fan=parts.pop(),data=object.userData;
  fan.rotation.set(0,0,0);
  const live=new T.Color(16752680),off=new T.Color(16721940),flash=new T.Color(16767392);
  let time=((index+1)%7)*.9,after=0,speed=.7,angle=0,velocity=0,goal=0;
  data.beacon=[-.3+.2,2.68,-.14];data.interact=[0,1,.75];data.state='live';
  data.setState=state=>{
    if(!['live','cut','cutting'].includes(state)||data.state===state)return;
    data.state=state;
    if(state==='cut'){after=0;goal=1.32;velocity=2.5;}
    if(state==='live')goal=0;
  };
  data.update=dt=>{
    dt=Math.min(dt||0,.1);time+=dt;
    let power=0,tint=live,target=.7;
    if(data.state==='live')power=5.5+3*Math.sin(time*2.2);
    else if(data.state==='cutting'){
      const pulse=Math.sin(time*2*Math.PI*5.5)>0;
      power=pulse?9:.5;tint=pulse?flash:live;target=2.6+Math.sin(time*9)*1.5;
    }else{
      after+=dt;tint=off;target=0;
      if(after<.3)power=9;
      else if(after<2.6)power=7*(1-(after-.3)/2.3)**2*(Math.sin(after*37)*Math.sin(after*13.3)>-.2?1:.08);
    }
    data.level=power;
    light.material.color.copy(tint).multiplyScalar(power);
    speed+=(target-speed)*Math.min(1,dt*(data.state==='cut'?1.6:3));
    if(Math.abs(speed)>.001)fan.rotateY(speed*dt);
    if(Math.abs(goal-angle)>.0001||Math.abs(velocity)>.001){
      velocity+=(-(angle-goal)*30-velocity*3.2)*dt;
      let next=angle+velocity*dt;
      if(next<0){next=0;velocity=Math.abs(velocity)*.3;}
      if(next>1.9){next=1.9;velocity=-Math.abs(velocity)*.4;}
      for(const part of parts)part.rotateY(angle-next);
      angle=next;
    }
  };
  data.update(0);light.material.color.copy(live).multiplyScalar(6);
}

export function createMissionTerrain(G,t,root){
  const V=a=>new G.THREE.Vector3(...a);
  for(const {positions,surface} of t.collision){
    G.physics.addTriangles(new Float32Array(positions),Uint32Array.from({length:positions.length/3},(_,i)=>i),surface);
  }
  const props=interactiveProps(G,t,root);
  const lights=illumination(G,t,root);
  G.physics.build();
  const solo=window.__CHOKEPOINT_MAP.group==='solo';
  // The procedural level builder reserves a stream for its props. Keep
  // mission spawns on the same seed when using pre-built props instead.
  if(solo)G.rng.fork();
  const [x,y,z,yaw]=t.playerStart, floor=G.physics.groundHeight(x,z,y+.2);
  check(Number.isFinite(floor)&&Math.abs(y-floor)<.2,'player floor');
  const enemySpawns=t.enemySpawns.map(([type,zone,pos])=>({type,zone,pos:V(pos)}));
  const relays=[];root.traverse(node=>{if(node.name==='relay_node'&&node.isGroup)relays.push(node);});
  check(t.relays.length===relays.length,'relay count');
  const objectives=t.relays.map((r,i)=>{
    const object=relays[i];object.visible=solo;
    linkRelay(G.THREE,object,i);
    return {...r,object,pos:V(r.pos)};
  });
  const stats={doors:0,ladders:0,breakables:t.destructibles.length};
  return {
    root,solo,playerStart:{pos:V([x,floor,z]),yaw},extraction:{pos:V(t.extraction),radius:t.extraction[3]},
    enemySpawns,objectives,coverPoints:enemySpawns.filter(p=>p.type==='ground').map(p=>p.pos.clone()),
    contactMaterial:contactsAt(G,t),packageAudio:{emitters:t.audio},visitorSalt:t.visitor[window.__CHOKEPOINT_MAP.variant],
    hostageCast:t.cast,interiorBoxes:t.interiorBoxes.map(b=>({min:V(b),max:V(b.slice(3))})),
    zones:t.zones,skylights:[],shedLights:lights.lamps,placed:[],vantage:{stairsFoot:V(t.vantage[0]),roof:V(t.vantage[1])},
    cinematicPath:t.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),stats,
    diagnostics:()=>({sourceGeometry:stats,doors:[],nav:G.physics.matchDebug.stats()}),
    groundSurfaceAt:()=> 'concrete',reset:props.reset,
    update(dt){
      for(const o of relays)o.userData.update(dt);
      props.update(dt);lights.update(dt);G.render.post.wet=0;
    }
  };
}

export function rescueLocations(G,t,rescueRadius=t.radius){
  const {physics,THREE:{Vector3}}=G;
  const floor=([x,y,z])=>{
    const h=physics.groundHeight(x,z,y+.025);
    check(Number.isFinite(h)&&physics.canStand(new Vector3(x,h,z),1.8,.32),'standing floor');
    const n=physics.matchDebug.nearestNav(x,h,z);
    check(n&&Math.hypot(n.x-x,n.z-z)<=1.1&&Math.abs(n.y-h)<=.3,'navigation');
    return {x,y:h,z};
  };
  const spawns={OPS:t.teams.OPS.map(floor),MRC:t.teams.MRC.map(floor)};
  const hostages=t.hostages.map(floor),rescue=t.rescue.map(floor);
  const zone=radius=>({x,y,z})=>({min:{x:x-radius,y:y-.01,z:z-radius},max:{x:x+radius,y:y+2.5,z:z+radius}});
  return {spawns,buyZones:{OPS:spawns.OPS.map(zone(t.radius)),MRC:spawns.MRC.map(zone(t.radius))},
    hostages,guardPositions:t.guards.map(floor),rescueZones:rescue.map(zone(rescueRadius)),
    rescueGoal:{...rescue[0]},affinitySeeds:t.affinitySeeds};
}

export async function installMissionRounds(G,config,terrain,variant,api){
  if(variant==='standard')return;
  check(variant==='hostage','variant');
  return api.installMatchRounds(G,config,{
    mapName:window.__CHOKEPOINT_MAP.name,
    createMap:game=>rescueLocations(game,terrain),
    createBotObjective:api.createRescueBotObjectives,
    titlePremise:'Escort the hostages to the rescue zone. Mercs defend the building.',
    individualHostageMarkers:true
  });
}
