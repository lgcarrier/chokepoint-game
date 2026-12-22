import { matchPerformance } from '../../../engine/performance.js';
import { createTarmacLayout } from './tarmac-layout.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { buildTarmacArt } from './tarmac-art.js';
import { createTarmacWeather } from './tarmac-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createTarmacLayout(),{crates}=addBasiliqueCollision(G.physics,layout,'tarmac-guard');
  const root=new T.Group();root.name='tarmac-terminal';G.scene.add(root);
  const start=performance.now(),art=buildTarmacArt(G,layout,root);
  const artGenerationMs=performance.now()-start;
  const weather=createTarmacWeather(G,root,layout,art);
  const shots={
    overview:[118,73,162,50,1,51],
    departures:[45,1.65,92,36,2,79],
    curb:[23,1.65,94,51,2,84],
    security:[46,5.65,10,47,5.7,22],
    long:[25,1.65,78,16,1.9,65],
    escalator:[17.4,1.65,58,17.4,5.6,43],
    lounge:[31,5.65,40,16,5.4,26],
    gate:[11,5.65,31,25,5.2,26],
    jetway:[36,5.65,39,65,5.65,40],
    overlook:[58,5.65,38,76,2.5,25],
    service:[64,5.65,47,79,1.4,47],
    conveyor:[50,-1.85,72,49,-1.8,56],
    lower:[43,-1.85,39,43,-1.8,59],
    sorting:[68,-1.85,65,82,-1.8,64],
    ramp:[81,1.65,46,80,2,27],
    airside:[59,5.65,16,60,1.5,30],
    apron:[65.5,1.65,31,79,3.2,19],
    freighter:[65.6,6.8,35.8,79,3,19],
    cargo:[74.9,1.65,29,75,3,19],
    hold:[75,3.82,18.5,76,1.2,32],
  };
  const overviewLens={fov:27,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'tarmac',artGenerationMs,geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,faces:art.wallBands.length,draws:root.children.filter(m=>m.material?.name==='ymx-kickplate').length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__tarmac={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['freighter','lounge','jetway','conveyor','curb','apron'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.chokes.west),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      return G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'stone';
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
