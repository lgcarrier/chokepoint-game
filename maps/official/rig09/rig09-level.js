import { matchPerformance } from '../../../engine/performance.js';
import { createRig09Layout } from './rig09-layout.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { buildRig09Art } from './rig09-art.js';
import { createRig09Weather } from './rig09-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createRig09Layout(),{crates}=addBasiliqueCollision(G.physics,layout,'rig09-guard');
  const root=new T.Group();root.name='rig09-platform';G.scene.add(root);
  const start=performance.now(),art=buildRig09Art(G,layout,root);
  const artGenerationMs=performance.now()-start;
  const weather=createRig09Weather(G,root,layout,art);
  const shots={
    overview:[-15,81,197,47,6,47],
    helipad:[40,11.65,10,56,13,15],
    control:[52,11.65,17,24,8,30],
    short:[32,9.25,21,19,12,30],
    derrick:[28,7.65,43,20,10.3,30],
    winch:[23.6,7.65,39,16,7.2,35],
    west:[17,2.15,65,17,7,49],
    crane:[31,2.15,67,16,3,64],
    pier:[49,-2.35,90,48,1.6,70],
    cargo:[50,-2.35,81,50,2.6,65],
    gallery:[41,2.15,66,56,2,62],
    lower:[42,2.15,41,57,2.1,39],
    hatch:[50,2.15,60,50,8,39],
    truss:[38,7.65,40,67,7.9,40],
    reverse:[62,7.65,40,22,8.6,40],
    manifold:[79,2.15,64,68,2.3,62],
    riser:[72,2.15,60,72,7.8,45],
    processing:[80,7.65,39,77,9,27],
    tanks:[73,7.65,32.5,68,8,36],
    gantry:[68,8.45,15,79,9.8,18],
    catwalk:[72,11.1,20.3,79,8,36],
    mast:[27.5,7.65,48,19.8,17,30],
    berth:[42,1.8,102,49,-1.8,85],
    boats:[46,0,94.8,44,-5.5,98],
  };
  const overviewLens={fov:24.7,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'rig09',artGenerationMs,geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,faces:art.wallBands.length,draws:root.children.filter(m=>m.material?.name==='rig09-kickplate').length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__rig09={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['derrick','truss','processing','gallery','pier','helipad'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.chokes.west),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      return G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'metal';
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
