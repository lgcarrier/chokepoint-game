import { matchPerformance } from '../../../engine/performance.js';
import { addCanopyCollision, createCanopyLayout } from './canopy-layout.js';
import { buildCanopyArt } from './canopy-art.js';
import { createCanopyWeather } from './canopy-environment.js';

// Metres, +Y up. From the extraction clearing, the temple is on the left
// and the communications hangar is on the right, as in the planning view.
async function C1(G) {
  matchPerformance(G);
  const T = G.THREE;
  const layout = createCanopyLayout();
  const {crates} = addCanopyCollision(G.physics,layout);
  const root = new T.Group();
  root.name = 'canopy-jungle-ruins';
  G.scene.add(root);
  const art = buildCanopyArt(G,root,layout);
  const weather = createCanopyWeather(G,root,layout);
  const vec = coordinates => new T.Vector3(...coordinates);
  const start = vec(layout.spawns.OPS[0]);
  const shots = {
    overview:[27,108,198, 50,.5,50],
    terrace:[26,5.12,34, 14,5.65,21],
    trail:[16,1.64,65, 19,2.65,44],
    aqueduct:[54,-.85,56.8, 54,0.45,42],
    hangar:[78,2.65,31, 86,3.25,18],
    river:[53,-.88,66, 55,-.40,47],
    tunnels:[83,-.36,62, 83,-.25,43],
    extraction:[48.2,1.65,94.5, 59.4,1.35,87.8],
    camp:[42,2.65,20, 49,2.5,10],
  };
  const overviewLens = {fov:29.5,exposure:1.06};
  const tour = ['extraction','trail','terrace','aqueduct','hangar'];
  const stats = {...art.stats, tris:art.stats.triangles, meshes:art.stats.staticDraws,
    brushes:layout.boxes.length, ramps:layout.floors.filter(f=>f.ya!==f.yb).length,
    crates:crates.length, doors:0, breakables:0};
  const diagnostics = () => ({map:'canopy', geometry:stats, weather:weather.snapshot(),
    nav:G.physics.matchDebug.stats()});
  const sky=G.scene.getObjectByName('sky').material.uniforms;
  function cutaway(active) {
    sky.uCanopySection.value=active?1:0;
    art.cutaway(active);
    weather.cutaway(active);
  }
  window.__canopy = {layout, shots, overviewLens, cutaway, diagnostics};
  const down = new T.Vector3(0,-1,0), origin = new T.Vector3();
  return {
    root, layout, weather, crates, stats, diagnostics, playerStart:{pos:start,yaw:0},
    extraction:{pos:vec(layout.rescueGoal),radius:4}, objectives:[], enemySpawns:[],
    coverPoints:[], placed:[], zones:layout.zones,
    cinematicPath:tour.map(id=>({pos:shots[id].slice(0,3), look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),
    skylights:[], shedLights:weather.lights, ambientSources:weather.ambientSources,
    ambientGain:weather.ambientGain, spriteDaylightAt:weather.spriteDaylightAt,
    vantage:{stairsFoot:vec(layout.rescueGoal),roof:vec(layout.hostages[0])},
    groundSurfaceAt(x,z) {
      const feet = G.player?.pos;
      const y = feet && Math.hypot(x-feet.x,z-feet.z)<.85 ? feet.y+.42 : 15;
      return G.physics.raycast(origin.set(x,y,z),down,24)?.surface || 'dirt';
    },
    reset(){},
    update(dt) {art.update(dt);weather.update(dt);},
  };
}

export { C1 };
