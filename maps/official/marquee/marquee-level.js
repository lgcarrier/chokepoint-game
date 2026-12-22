import { matchPerformance } from '../../../engine/performance.js';
import { addMarqueeCollision, createMarqueeLayout } from './marquee-layout.js';
import { buildMarqueeArt } from './marquee-art.js';
import { marqueeLighting } from './marquee-environment.js';

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE, v=(...p)=>new T.Vector3(...p);
  const layout=createMarqueeLayout();
  const {crates}=addMarqueeCollision(G.physics,layout);
  const root=new T.Group();
  root.name='marquee-grand-opera';
  G.scene.add(root);
  const art=buildMarqueeArt(G,layout,root);
  const lights=marqueeLighting(G,root,art.fixtures);
  const roofs=layout.boxes.filter(b=>b.kind==='roof');
  const interiorBoxes=roofs.map(({min,max})=>({min:v(min[0],-2.5,min[2]),max:v(max[0],min[1],max[2])}));
  const shots={
    overview:[-41,136,183,57,2.7,46], exterior:[-41,136,183,57,2.7,46],
    auditorium:[44.38,5.63,47.85,71,2.85,48], stage:[72,2.87,47.4,41.6,4.8,47.2],
    foyer:[23,1.65,67,28,3.35,38], marquee:[4,1.66,73.5,18,4.35,62],
    trim:[23.3,1.63,73.3,23.3,1.04,75.85],
    gallery:[43,8.99,39,65,4.05,49], flyloft:[81,9.24,30,87.3,4.6,53],
    backstage:[85.5,2.86,62,94.2,3.1,34], loading:[106,1.64,15,99,2.3,31],
    workbench:[94.1,2.84,57.5,99.0,2.70,53.5],
    flybridge:[90.2,9.24,39.45,79.2,7.65,46.9],
    pit:[59.8,-.16,43.65,63.5,-.94,37.6],
  };
  const stats={...art.stats,tris:art.stats.triangles,meshes:art.stats.staticDraws,
    brushes:layout.boxes.length,ramps:layout.ramps.length,crates:crates.length,
    props:layout.props.length,doors:layout.connections.length,breakables:0};
  const diagnostics=()=>({map:'marquee',geometry:stats,zones:layout.zones.length,
    links:layout.connections.length,roofs:roofs.length,fixtures:art.fixtures.length,
    nav:G.physics.matchDebug?.stats(),catalog:art.catalog});
  const tune=G.render.tune, {volSigma,volFarHaze}=tune;
  function cutaway(active) {
    art.cutaway(active);
    // The verification camera is far outside the playable area.
    G.scene.fog.near=active?220:55;
    G.scene.fog.far=active?500:160;
    tune.volSigma=active ? .00015 : volSigma;
    tune.volFarHaze=active ? .025 : volFarHaze;
  }
  window.__marquee={layout,shots,cutaway,diagnostics,overviewLens:{fov:25,exposure:1.08}};
  const down=v(0,-1,0),probe=v(),start=v(...layout.spawns.OPS[0]);
  return {root,layout,crates,stats,diagnostics,interiorBoxes,
    playerStart:{pos:start,yaw:0},extraction:{pos:v(...layout.extractionGoals.A),radius:4},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['marquee','foyer','auditorium','stage','backstage','loading'].map(id=>({
      pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    skylights:[],shedLights:lights.lamps,vantage:{stairsFoot:v(28,0,46),roof:v(...layout.anchors.stage_fly_loft)},
    groundSurfaceAt(x,z) {
      const feet=G.player?.pos;
      const y=feet&&Math.hypot(x-feet.x,z-feet.z)<.9 ? feet.y+.4 : 10;
      return G.physics.raycast(probe.set(x,y,z),down,15)?.surface||'concrete';
    },
    reset(){cutaway(false);},update:lights.update,
  };
}

export { C1 };
