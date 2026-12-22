import { matchPerformance } from '../../../engine/performance.js';
import { addBasiliqueCollision, createBasiliqueLayout } from '../../shared/basilique-layout.js';
import { buildBasiliqueArt } from '../../shared/basilique-art.js';
import { createBasiliqueWeather } from '../../shared/basilique-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createBasiliqueLayout(),{crates}=addBasiliqueCollision(G.physics,layout);
  const root=new T.Group();root.name='mont-royal-sanctuary';G.scene.add(root);
  const art=buildBasiliqueArt(G,layout,root);
  const weather=createBasiliqueWeather(G,root,layout,art);
  const shots={
    overview:[136,107,192,50,4,55],
    boulevard:[49,-4.38,104,49,13,37],
    esplanade:[50,1.62,78.1,49,13,35],
    pilgrimage:[49,5.62,57,49,11,34],
    bronze:[49,6.62,43,49,8.5,34],
    west:[29,1.62,75.8,28.5,4,57],
    colonnade:[24.8,7.12,37.3,14,8.1,25],
    garden:[44,6.62,11.4,50,10,21],
    gallery:[59,6.62,24,68,8.3,18],
    nave:[78.5,6.62,36.2,82,10,15],
    arch:[58,1.62,77,60,1.8,69],
    crypt:[62,1.62,57,51,1.7,55],
    tunnel:[75,1.62,57,74,5,43],
    vestry:[61,1.62,52.5,61,6,39],
    trim:[34.1,6.62,24.7,30,5.87,23],
    city:[52,6.62,46,50,-4,118],
    skyline:[19,19,75,53,15,28],
    sanctuary:[46,6.62,17.5,48,6.8,7],
    crossing:[49,6.62,34,49,6.3,53]
  };
  const overviewLens={fov:34,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'basilique',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,bands:art.wallBands.length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__basilique={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.vipGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['skyline','esplanade','colonnade','crypt','nave','bronze'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.anchors.north_sanctuary_west),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      return G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'stone';
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
