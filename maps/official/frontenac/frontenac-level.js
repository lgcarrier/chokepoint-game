import { matchPerformance } from '../../../engine/performance.js';
import { createFrontenacLayout } from './frontenac-layout.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { buildFrontenacArt } from './frontenac-art.js';
import { createFrontenacWeather } from './frontenac-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createFrontenacLayout(),{crates}=addBasiliqueCollision(G.physics,layout,'frontenac-guard');
  const root=new T.Group();root.name='terrasse-des-flocons';G.scene.add(root);
  const art=buildFrontenacArt(G,layout,root);
  const weather=createFrontenacWeather(G,root,layout,art);
  const shots={
    overview:[4,83,164,51,8,54],
    plaza:[48,-5.38,108,45,6,58],
    landing:[47,.12,81.7,48,6,57],
    boardwalk:[28,7.12,50,55,8.4,46],
    west:[21,7.12,51,20,9,38],
    bastion:[25,8.12,37,11,8.9,29],
    chateau:[13,8.12,35,30,14,32],
    court:[46,7.62,23.5,46,12,8],
    gallery:[58,7.62,21,68,8.3,23],
    ballroom:[81,7.62,36,78,9.6,16],
    curtain:[87.5,7.62,32,90,9,18],
    arch:[43,.12,81.8,49,1.08,77],
    crypt:[54,.12,68,54,1.8,48],
    tunnel:[83,1.62,62,83,6,46],
    funicular:[83,-5.38,92,83,2,61],
    trim:[35,7.62,22,30,6.94,23],
    skyline:[22,14,65,45,16,26],
    gates:[47,7.12,54,48,10.5,38],
    approach:[21,8.12,37,14,8.9,30],
    descent:[20,7.12,54.1,29,1,76],
    station:[72,-5.38,99.4,84,-3.4,95],
    terrace:[40,7.12,54.6,57,9.15,47],
    panorama:[26,14,76,46,16.9,30],
    gatehouse:[49,3.27,88,49,7,32],
    river:[39,7.12,53,50,-5,105]
  };
  const overviewLens={fov:37,exposure:1};
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'frontenac',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,bands:art.wallBands.length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__frontenac={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.vipGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['skyline','landing','bastion','crypt','ballroom','boardwalk'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.anchors.south_cliff_landing),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      const surface=G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'stone';
      return surface==='snowy_cobblestone'&&weather.season!=='winter'?'stone':surface;
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
