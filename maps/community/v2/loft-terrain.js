// Rescue floors share the navigation solver with the industrial scenes.
// Sliding doors are button-operated, and breakable groups include their trim.
import {contactsAt,validateSurfaces,validateConvexZone} from './terrain.js';
import {addMoving,installDoors,validateMovingProps} from './factory-terrain.js';
import {createLadders} from './ladders.js';
export {installLoftRounds} from './loft-rounds.js';

const num=(x,lo=-256,hi=256)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const list=(a,min,max=min)=>Array.isArray(a)&&num(a.length,min,max);
const vec=a=>list(a,3)&&a.every(v=>num(v));
const label=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s);
const salt=a=>list(a,1,96)&&a.every(v=>Number.isInteger(v)&&num(v,0,255));
const check=(ok,field)=>{if(!ok)throw Error('Invalid loft '+field);};
function fields(v,keys){
  check(v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&
    keys.every(k=>Object.hasOwn(v,k)),'fields');
}

export function validateLoftTerrain(t,names){
  const inside=validateSurfaces(t,['bounds','playerStart','cameras','collision','crates','contacts','water',
    'visitor','audio','doors','ladders','breakables','teams','cast','hostages','rescue'],600,{snow:true});
  check(!t.crates.length&&salt(t.visitor),'metadata');
  fields(t.cast,['salt','theme']);
  check(salt(t.cast.salt)&&list(t.cast.theme,0,64)&&t.cast.theme.every(label),'cast');
  check(list(t.doors,0,16)&&list(t.breakables,0,96)&&list(t.ladders,0,32),'props');
  validateMovingProps(t,names);
  check(list(t.audio,0,24)&&new Set(t.audio.map(a=>a.id)).size===t.audio.length,'emitters');
  for(const a of t.audio){
    const speaker=a.synth==='waltz';
    fields(a,['id','position','synth','range','gain',...(speaker?['eqProfile']:[])]);
    check(label(a.id)&&vec(a.position)&&num(a.range,1,128)&&num(a.gain,0,1)&&
      (speaker?a.eqProfile==='pa_ceiling':['wind','hum','drip'].includes(a.synth)),'emitter');
  }
  const points=(a,min,max)=>list(a,min,max)&&a.every(v=>vec(v)&&inside(v));
  const zone=(b,max)=>{
    validateConvexZone(b);
    check(inside(b.min)&&inside(b.max)&&b.max.every((v,i)=>v-b.min[i]<=(i===1?10:max)),'zone');
  };
  fields(t.teams,['OPS','MRC']);
  for(const team of Object.values(t.teams)){
    fields(team,['starts','buyZones']);
    check(points(team.starts,5,32)&&list(team.buyZones,1,12),'starts');
    team.buyZones.forEach(b=>zone(b,64));
  }
  check(points(t.hostages,4,6)&&list(t.rescue,1,8),'rescue points');
  t.rescue.forEach(b=>zone(b,32));
  return t;
}

function panels(G,t,root){
  const items=t.breakables.map(row=>({...addMoving(G,root,row,row.glass?'glass':'metal'),hp:row.health,dead:false}));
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
      const {id,min,max,glass}=item.row;
      if(item.dead||x<min[0]-.08||x>max[0]+.08||y<min[1]-.08||y>max[1]+.08||z<min[2]-.08||z>max[2]+.08)continue;
      item.hp=Math.max(0,item.hp-28);
      if(item.hp===0){
        if(glass){
          hit.audioHandled=true;
          G.events.emit('world:glassBreak',{position:hit.point,source:hit.source});
        }
        toggle(item,true);
        G.events.emit('world:break',{id,pos:hit.point.clone(),kind:glass?'glass':'solid'});
      }
      break;
    }
  });
  reset();
  return {reset,diagnostics:()=>items.map(({row,hp,dead})=>({id:row.id,dead,hp}))};
}

export function createLoftTerrain(G,t,root){
  const {physics,THREE:{Vector3}}=G;
  for(const {positions,surface} of t.collision)
    physics.addTriangles(new Float32Array(positions),Uint32Array.from({length:positions.length/3},(_,i)=>i),surface);
  const ladders=createLadders(G,t.ladders,{deepWall:true});
  const breakables=panels(G,t,root);
  const doors=installDoors(G,t,root,{surface:'metal',showHold:true});
  physics.build();
  const [x,y,z,yaw]=t.playerStart;
  const h=physics.groundHeight(x,z,y+.25);
  check(Number.isFinite(h),'unsupported start');
  const pos=new Vector3(x,h,z);
  function resetObjects(){breakables.reset();doors.reset();}
  G.events.on('match:roundEvent',e=>{if(e.type==='roundStart')resetObjects();});
  const stats={doors:t.doors.length,breakables:t.breakables.length,ladders:t.ladders.length};
  const horizontal=([x,,z])=>[x,z];
  return {
    root,playerStart:{pos,yaw},extraction:{pos:pos.clone(),radius:2},
    packageAudio:{emitters:t.audio},contactMaterial:contactsAt(G,t),visitorSalt:t.visitor,hostageCast:t.cast,
    rescueY:window.__CHOKEPOINT_MAP.worldBox.min[1]-6,objectives:[],enemySpawns:[],coverPoints:[],placed:[],stats,
    cinematicPath:t.cameras.map(v=>({pos:v.slice(0,3),look:v.slice(3)})),
    zones:[{name:'yard',min:horizontal(t.bounds.min),max:horizontal(t.bounds.max)}],
    interiorBoxes:[],skylights:[],shedLights:[],vantage:{stairsFoot:pos.clone(),roof:pos.clone()},
    get onLadder(){return ladders.active;},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos?.y??20;
      return physics.raycast(new Vector3(x,feet+.5,z),new Vector3(0,-1,0),20)?.surface||'concrete';
    },
    diagnostics:()=>({sourceGeometry:stats,doors:doors.diagnostics(),breakables:breakables.diagnostics(),
      button:t.doors[0]?.button??null,ladder:ladders.active,ladderCount:t.ladders.length,nav:physics.matchDebug.stats()}),
    reset(){resetObjects();ladders.reset();},
    update(dt){
      if(G.player?.pos&&G.player.alive)ladders.update(G.player,dt);
      doors.update(dt);
    }
  };
}
