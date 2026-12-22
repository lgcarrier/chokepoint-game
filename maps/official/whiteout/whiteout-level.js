import { matchPerformance } from '../../../engine/performance.js';
import { addWhiteoutCollision, createWhiteoutLayout } from './whiteout-layout.js';
import { createChasmMaterials } from '../../shared/chasm-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { createWhiteoutGranite } from './whiteout-rock.js';
import { whiteoutFinishes } from './whiteout-finishes.js';
import { buildWhiteoutTerrain } from './whiteout-terrain.js';
import { buildWhiteoutProps } from './whiteout-props.js';
import { whiteoutLighting, whiteoutStorm } from './whiteout-environment.js';
import { Mn } from '../../../engine/world.js';

// North is -Z. Looking north from the southern valley keeps the crash on the
// left and the rescue village on the right, as on the planning illustration.
async function C1(G) {
  matchPerformance(G);
  const T = G.THREE, vec = (...p) => new T.Vector3(...p);
  const layout = createWhiteoutLayout();
  const {crates} = addWhiteoutCollision(G.physics,layout);
  const root = new T.Group();
  root.name = 'whiteout-mountain-pass';
  G.scene.add(root);
  const kit = createChasmMaterials(G), draw = createChasmMesher(T,kit);
  kit.canyonGranite = createWhiteoutGranite(G);
  const finishes = whiteoutFinishes(T,kit,layout);
  const climate = window.CZWhiteoutClimate;
  const terrain = buildWhiteoutTerrain(G,layout,kit,draw,root,finishes.tracks);
  const dressing = buildWhiteoutProps(G,root,layout,kit,draw,1-climate.daylight);
  const built = draw.build(root);
  whiteoutLighting(G,root,climate);
  const storm = whiteoutStorm(G,layout,climate);
  const sky = G.scene.getObjectByName('sky').material.uniforms;
  const {groundAt,anchors} = layout;
  function eye(x,z) { return [x,groundAt(x,z)+1.62,z]; }
  const cave = anchors.east_ice_caves;
  const overviewLens = {fov:37,exposure:1.02};
  const shots = {
    overview:[58,89,151, 50,.5,44],
    ridge:[...eye(42,16), 25,5.7,30],
    valley:[...eye(50,88), 48,-1,58],
    site_a:[...eye(27,33), 13,6.2,21],
    site_b:[...eye(78,33), 85,5.8,19],
    bridge:[36,layout.bridgeAt(36)+1.64,40, 69,4.8,40],
    gorge:[...eye(51,59), 48,3.5,39],
    forest:[...eye(19.4,62), 15.6,2.6,51],
    caves:[cave[0],cave[1]+1.60,cave[2], ...eye(layout.caveSection(cave[2]-7).x,cave[2]-7)],
    west_switchback:[...eye(40,57), 49,-3,64],
    east_switchback:[...eye(65,54), 48,2.8,42],
    ...layout.mouths.shots,
  };
  const cameras = ['valley','forest','site_a','bridge','gorge','caves','site_b'];
  const ambientSources = [
    {id:'canyon-wind',position:[50,3,43],synth:'wind',variant:storm?'alpine_blizzard':'wind',
      diffuse:true,range:180,gain:storm ? .22 : .095},
    {id:'river-pressure',position:[51,-5.7,54],synth:'ice_groan',range:25,gain:.13,triggered:true,interval:21},
    {id:'bridge-tension',position:[51,4.1,40],synth:'rope_creak',range:16,gain:.105,triggered:true,interval:13},
    {id:'meltwater',position:[cave[0],cave[1]+1.5,cave[2]],synth:'drip',range:17,gain:.11},
  ];
  const cameraNear = G.camera.near;
  let cutawayActive = false;
  const tune = G.render.tune, clearHaze = tune.volFarHaze, clearDensity = tune.volSigma;
  function stormAt(x,y,z) {
    return {intensity:storm?.intensityAt(x,z) ?? 0,
      exposure:storm?.exposureAt(x,y,z) ?? (layout.caveAt(x,y,z)?0:1)};
  }
  function update(dt=0) {
    if (storm) {
      storm.update(dt);
      const {x,y,z} = G.camera.position, local = stormAt(x,y,z);
      sky.uChasmGust.value = .48*storm.wind.gust+.52*local.intensity;
      sky.uChasmWhiteout.value = local.intensity;
      sky.uChasmDrift.value.x += storm.wind.x*dt*.003;
      sky.uChasmDrift.value.y += storm.wind.z*dt*.003;
      if (!cutawayActive) {
        const blowing = local.intensity*local.exposure;
        tune.volFarHaze = clearHaze+.085*storm.wind.gust+.27*blowing;
        tune.volSigma = clearDensity+.0004*storm.wind.gust+.0016*blowing;
      }
    }
    dressing.update(dt);
    G.render.post.wet = 0;
  }
  function cutaway(active) {
    cutawayActive = !!active;
    const section = root.getObjectByName('whiteout-section-shell');
    if (section) section.visible = !active;
    storm?.setCutaway(active);
    const ranges = G.backdrop?.root;
    if (ranges) ranges.visible = !active;
    G.camera.near = active ? 8 : cameraNear;
    G.camera.updateProjectionMatrix();
    tune.volFarHaze = active ? .018 : clearHaze;
    tune.volSigma = active ? .00012 : clearDensity;
    if (!active) update(0);
  }
  if (storm) {
    function release(event) {
      if (event.persisted) return;
      window.removeEventListener('pagehide',release);
      storm.dispose();
    }
    window.addEventListener('pagehide',release);
  }
  let triangles=0, meshes=0;
  root.traverse(o => {
    if (!o.isMesh) return;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3 * (o.isInstancedMesh ? o.count : 1);
    meshes++;
  });
  const stats = {tris:triangles,meshes,materials:Object.keys(kit).length,
    props:Object.values(dressing.catalogue).reduce((sum,n)=>sum+n,0),brushes:layout.boxes.length,
    crates:crates.length,doors:0,breakables:0};
  const diagnostics = () => ({map:'whiteout',geometry:{...built,...stats},terrain,bake:finishes.bake,
    caveMouths:{portals:layout.mouths.portals,boulders:layout.mouths.boulders,icicles:layout.mouths.icicles,
      junctionFaces:layout.mouths.junctionFaces},catalogue:dressing.catalogue,
    nav:G.physics.matchDebug.stats(),climate:{...climate,sun:Mn.dir.toArray()},
    storm:storm?.diagnostics() ?? null, beacons:dressing.emitters.length, practicalLights:dressing.lights.map(lamp=>({
      name:lamp.name, position:lamp.position.toArray(), intensity:lamp.intensity, visible:lamp.visible})),
    mountains:G.backdrop?.root?.userData?.scenery});
  window.__whiteout = {hour:climate.hour,weather:climate.weather,shots,layout,overviewLens,cutaway,diagnostics,stormAt};
  const start = vec(...layout.spawns.MRC[0]), probe = vec(), down = vec(0,-1,0);
  update(0);
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:start,yaw:0},extraction:{pos:start,radius:2},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:cameras.map(k=>({pos:shots[k].slice(0,3),look:shots[k].slice(3)})),
    interiorBoxes:[],skylights:[],shedLights:dressing.lights,
    vantage:{stairsFoot:vec(...anchors.mid_frozen_ravine),roof:vec(...anchors.mid_suspension_bridge)},
    drawWeather:storm?.draw,obscuresSight:storm?.obscuresSight,windAcousticsAt:storm?.windAcousticsAt,
    ambientSources,ambientGain(id,base) {
      const {x,y,z} = G.camera.position;
      if (id==='canyon-wind') return base*(storm?.windAcousticsAt(x,y,z).gain ?? (layout.caveAt(x,y,z) ? .25 : 1));
      return base;
    },
    spriteDaylightAt(pos) {
      let daylight=climate.daylight;
      for (const light of dressing.lights) {
        const reach=Math.min(8,light.distance);
        if (reach>0 && light.visible && light.intensity>0)
          daylight=Math.max(daylight,1-light.position.distanceToSquared(pos)/(reach*reach));
      }
      return .23+.77*daylight;
    },
    groundSurfaceAt(x,z) {
      const feet=G.player?.pos;
      const origin=feet && Math.hypot(feet.x-x,feet.z-z)<.85 ? feet.y+.42 : layout.exposedHeightAt(x,z)+.42;
      return G.physics.raycast(probe.set(x,origin,z),down,50)?.surface || 'snow';
    },
    reset(){},update,
  };
}

export { C1 };
