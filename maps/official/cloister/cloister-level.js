import { matchPerformance } from '../../../engine/performance.js';
import { addCloisterCollision, createCloisterLayout } from './cloister-layout.js';
import { buildCloisterArt } from './cloister-art.js';
import { createCloisterWeather } from './cloister-environment.js';

// The south-facing section view exposes the covered east route and cistern.
// Normal eye-level shots keep their overhead masonry and weather shelter.
async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createCloisterLayout(),{crates}=addCloisterCollision(G.physics,layout);
  const root=new T.Group();root.name='coastal-abbey';G.scene.add(root);
  const art=buildCloisterArt(G,layout,root);
  const weather=createCloisterWeather(G,root,layout,art);
  const shots={
    overview:[83,76,162,49,-2.3,57],
    site_a:[26.6,5.13,35,12.3,8.05,18.1],
    site_b:[80.5,1.65,31.8,88.6,3.1,16.9],
    garden:[53,2.14,19.6,42.9,3.15,9.9],
    gatehouse:[43.6,1.64,93.2,51.8,2.0,80.5],
    coast:[13.4,1.75,64.2,8.5,4.6,46],
    steps:[40.6,2.14,27.9,26.7,5.72,26.35],
    mid:[58,2.14,47.45,46.9,3.5,35.9],
    cistern:[46.2,-1.56,68.9,55,-1.45,53.3],
    connector:[66.7,1.64,24.8,76.8,2.6,28.1],
    tunnel:[82.2,-1.86,66.1,83.2,-1.02,47.3],
    trim:[90.3,1.6,26.6,94.9,.48,29]
  };
  const overviewLens={fov:33,exposure:1.08};
  // The survey camera looks across the whole island. Keep the ground-level
  // fog distance for gameplay and move it beyond the island for this view.
  const groundFog=G.scene.fog, surveyFog=new T.Fog(groundFog.color,180,370);
  const tune=G.render.tune,groundHaze=tune.volFarHaze,groundDensity=tune.volSigma;
  function cutaway(enabled){
    art.cutaway(enabled);weather.cutaway(enabled);
    G.scene.fog=enabled?surveyFog:groundFog;
    tune.volFarHaze=enabled?.012:groundHaze;
    tune.volSigma=enabled?.00003:groundDensity;
  }
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:2,breakables:0};
  const diagnostics=()=>({map:'cloister',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    inventory:art.inventory,baseboards:{height:.35,walls:layout.walls.length,bands:art.wallBands.length,
      missing:layout.walls.filter(wall=>!art.wallBands.some(b=>b.wall===wall.id && b.height===.35)).map(wall=>wall.id)},
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__cloister={layout,shots,overviewLens,cutaway,diagnostics};
  const down=new T.Vector3(0,-1,0),origin=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:vec(layout.spawns.OPS[2]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['gatehouse','coast','site_a','mid','cistern','site_b'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.anchors.cloister_steps_short),roof:vec(layout.siteGoals.A)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.4:16;
      return G.physics.raycast(origin.set(x,y,z),down,30)?.surface||'stone';
    },
    reset(){},update(dt){art.update?.(dt);weather.update(dt);}
  };
}

export { C1 };
