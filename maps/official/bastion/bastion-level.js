import { matchPerformance } from '../../../engine/performance.js';
import { addBastionCollision, createBastionLayout } from './bastion-layout.js';
import { buildBastionArt } from './bastion-art.js';
import { createBastionWeather } from './bastion-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createBastionLayout(),{crates}=addBastionCollision(G.physics,layout);
  const root=new T.Group();root.name='atlantic-sea-fort';G.scene.add(root);
  const art=buildBastionArt(G,layout,root);
  const weather=createBastionWeather(G,root,layout,art);
  const shots={
    overview:[16,68,132,50,4.4,50],
    boats:[39,1.35,76.52,43,-1.82,77.21],
    landing:[44,1.62,74.15,50.1,2.12,68],
    watch:[28.3,13.47,50.45,16.3,16.29,46.5],
    treasury:[73,12.97,49.55,74.3,13.2,37],
    grille:[74.2,12.97,46.05,75.3,12.7,40],
    parapet:[46,12.97,32.2,53,7.9,47],
    mid:[50,6.27,50.7,47,7.65,38],
    under:[39,-.38,51,56,1.7,45],
    well:[47,-.38,50,41.6,.53,46.6],
    west:[21.3,2.7,54.35,21.3,8.5,43],
    vault:[78.5,1.62,56.8,77.86,6.4,47],
    sea:[25,6.5,85,48,2.3,68],
    steps:[50,9.5,35.6,53,6.4,54],
    trim:[37.5,12.97,30.3,34,12.1,31.6],
    gallery:[42,9.62,57.28,58,9.36,56.7],
    turn:[28.18,9.62,47.6,31.05,9.33,53],
    westEntry:[25.8,9.6,43.61,19,9.64,43.5],
    eastEntry:[74.3,9.6,43.4,81,9.64,43.5],
    cells:[68.3,-.38,54.6,72.1,1.02,60]
  };
  const overviewLens={fov:32,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'bastion',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,bands:art.wallBands.length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__bastion={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['sea','landing','watch','mid','under','treasury'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.anchors.north_parapet_west),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      return G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'stone';
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
