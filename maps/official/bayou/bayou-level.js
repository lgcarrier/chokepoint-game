import { matchPerformance } from '../../../engine/performance.js';
import { addBayouCollision, createBayouLayout } from './bayou-layout.js';
import { createBayouMaterials } from './bayou-materials.js';
import { buildBayouArt } from './bayou-art.js';
import { buildBayouEcology } from './bayou-ecology.js';
import { bayouLighting } from './bayou-environment.js';
import { en } from '../../../engine/world.js';

// A fall into open water returns the player to firm footing. Sample the full
// hull on the boardwalk so a ledge, a rail or the canal water below the bridge
// cannot replace the last safe position on a different elevation.
function bayouWaterRecovery(G,layout) {
  const T=G.THREE,down=new T.Vector3(0,-1,0),probe=new T.Vector3(),safe=new T.Vector3();
  let lastRound,team,timer=0,ready=false,recoveries=0;
  function reset(){ready=false;timer=0;}
  return {reset,count:()=>recoveries,update(dt){
    const player=G.player,rounds=G.matchRounds||G.matchRounds,human=rounds?.human;
    if(!player?.pos||G.game?.state!=='playing'||(rounds&&!human?.alive))return;
    const round=rounds?.state?.round,side=human?.team||'OPS';
    if(round!==lastRound||side!==team){reset();lastRound=round;team=side;}
    const feet=player.pos;
    if(feet.y< -2.8){
      if(!ready){
        const spawnSide=rounds?.mode==='defusal'?(side==='OPS'?'MRC':'OPS'):side;
        safe.fromArray(layout.spawns[spawnSide][2]);
      }
      feet.copy(safe); feet.y+=.035;player.vel.set(0,0,0);player.onGround=false;
      if(human)Object.assign(human.position,{x:feet.x,y:feet.y,z:feet.z});
      recoveries++;return;
    }
    timer-=dt;
    if(timer>0||!player.onGround)return;
    timer=.18;
    for(const [dx,dz] of [[.34,0],[-.34,0],[0,.34],[0,-.34]]){
      const hit=G.physics.raycast(probe.set(feet.x+dx,feet.y+.24,feet.z+dz),down,.48);
      if(!hit)return;
    }
    safe.copy(feet);ready=true;
  }};
}

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,V=(...p)=>new T.Vector3(...p),layout=createBayouLayout();
  const {crates}=addBayouCollision(G.physics,layout),root=new T.Group();
  root.name='bayou-sawmill-and-stilt-landings';G.scene.add(root);
  const kit=createBayouMaterials(G),art=buildBayouArt(G,layout,kit,root),ecology=buildBayouEcology(G,layout,kit,root);
  const light=bayouLighting(G,root,layout),recovery=bayouWaterRecovery(G,layout);
  const shots={
    overview:[29,66,145,50,1,53],card:[68,27,103,40,3.3,35],
    landing:[51.2,1.62,86.7,47.9,3.1,46],sawmill:[14.6,4.7,39.6,15.4,6.85,24],
    outpost:[43.6,4.42,20.3,43.7,5.1,10.4],compound:[84.3,2.13,30.8,81,2.32,16],
    bridge:[37.9,4.17,43.9,56.4,4.45,44.1],canal:[52.2,1.02,56.1,51.7,1.85,42],
    west:[14.7,2.48,62.4,10.1,3.6,43],boathouse:[80.2,.53,74.5,82.5,.75,62.3],
    culvert:[82,.13,61.7,81.9,.26,43],shore:[41.9,1.6,83.7,35,-.7,91.1],
    trim:[79.0,2.11,21.9,79.9,.77,19.6],mill_yard:[24.9,5.12,33.4,13,6.7,22.5],
    airboat:[47.7,2.6,104.5,41.8,-.2,99.2],campfire:[55.9,1.55,90.1,58.6,.52,92.7],
    west_aerial:[6,14.3,68.5,19,3.4,28],
    bridge_aerial:[63,13.1,59.6,48,3.95,40.4],mill_aerial:[35,19,51,15.8,4.4,25.7]
  };
  const overviewLens={fov:42,exposure:1.04},fog=G.scene.fog,farFog=new T.Fog(en.fog,132,292);
  const {volFarHaze,volSigma}=G.render.tune;
  function cutaway(active){
    // The pitched-roof silhouettes identify the ten zones in the mockup.
    G.scene.fog=active?farFog:fog;
    G.render.tune.volFarHaze=active?.014:volFarHaze;G.render.tune.volSigma=active?.00008:volSigma;
  }
  const stats={tris:art.triangles+ecology.stats.treeTriangles+ecology.stats.undergrowthTriangles,
    meshes:art.staticDraws+ecology.stats.treeDraws+4,brushes:layout.boxes.length,ramps:layout.paths.length,
    crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'bayou',geometry:stats,ecology:ecology.stats,catalogue:art.inventory,
    walls:art.walls,baseboards:art.baseboards,baseboardHeight:.35,baseboardDraws:root.children.filter(o=>o.userData.bayouKickplates).length,
    waterRecoveries:recovery.count(),climate:G.backdrop?.storm?.snapshot(),nav:G.physics.matchDebug?.stats()});
  window.__bayou={layout,shots,overviewLens,cutaway,diagnostics};
  const down=V(0,-1,0),probe=V(),start=V(...layout.spawns.OPS[2]);
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:start,yaw:0},extraction:{pos:V(...layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,shedLights:light.lamps,
    ambientSources:light.ambientSources,spriteDaylightAt:light.spriteDaylightAt,
    interiorBoxes:[...layout.buildings.map(b=>({min:V(b.x0,b.y,b.z0),max:V(b.x1,b.eave,b.z1)})),
      {min:V(79.6,-1.5,44),max:V(84.4,1.55,63)}],skylights:[],
    cinematicPath:['landing','west','mill_yard','bridge','canal','culvert','compound'].map(k=>({pos:shots[k].slice(0,3),look:shots[k].slice(3)})),
    vantage:{stairsFoot:V(10,1.8,46),roof:V(16,3.5,26)},
    groundSurfaceAt(x,z,y){
      const feet=G.player?.pos;
      const h=Number.isFinite(y)?y+.31:feet&&Math.hypot(feet.x-x,feet.z-z)<.95?feet.y+.31:14;
      return G.physics.raycast(probe.set(x,h,z),down,24)?.surface||'water';
    },
    reset:recovery.reset,update(dt){ecology.update(dt);recovery.update(dt);}
  };
}

export { C1 };
