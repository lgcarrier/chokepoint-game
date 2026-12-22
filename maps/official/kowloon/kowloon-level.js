import { matchPerformance } from '../../../engine/performance.js';
import { createKowloonLayout } from './kowloon-layout.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { buildKowloonArt } from './kowloon-art.js';
import { createKowloonWeather } from './kowloon-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createKowloonLayout(),{crates}=addBasiliqueCollision(G.physics,layout,'kowloon-guard');
  const root=new T.Group();root.name='kowloon-market';G.scene.add(root);
  const art=buildKowloonArt(G,layout,root);
  const weather=createKowloonWeather(G,root,layout,art);
  const shots={
    overview:[121,91,166,48,1,52],
    street:[44,1.62,90,47,4.5,65],
    transit:[48,5.62,14,41,5.7,20],
    terrace:[25,6.12,39.2,18,6.2,26],
    western:[20,1.62,70,19,4,44],
    long:[19,1.62,57,19,6.6,37],
    bridge:[36,5.94,37,67,6.4,35],
    midnight:[44,1.62,67,45,4.4,35],
    short:[44,1.62,56,39,4.6,40],
    underpass:[45,1.62,42,45.6,4.7,25],
    station:[60,-2.88,72,51,-2.6,63],
    tunnel:[73,-2.88,70,54,-2.7,68],
    east:[79,1.62,55,79,6.5,40],
    loading:[61.5,5.62,22,68,5.65,18],
    hall:[79,5.62,42.5,75,6.1,23],
    stalls:[46.6,1.62,68,49,1.4,65.8],
    roof:[53,22,46,75,6,30],
    market:[45,6.2,39,45,1,68],
    lights:[47.5,1.62,57,38,6,75],
  };
  const overviewLens={fov:28,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'kowloon',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,bands:art.wallBands.length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__kowloon={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['midnight','terrace','market','station','hall','street'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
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
