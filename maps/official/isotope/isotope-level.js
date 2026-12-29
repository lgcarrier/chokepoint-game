import { matchMaterial } from '../../shared/industrial-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { buildIsotopeArt, isotopeCoastCorners } from './isotope-art.js';
import { matchPerformance } from '../../../engine/performance.js';
import { addIsotopeCollision, createIsotopeLayout } from './isotope-layout.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { isotopeLighting } from './isotope-environment.js';

// Breaker is a sliding service leaf. Nearby players and bots operate both sides.
// The launch gallery keeps its permanent safety grilles when a roof pane breaks.
function isotopeFittings(G, root, layout) {
  const T = G.THREE;
  const glass = new T.MeshStandardMaterial({color:0x9fc6cb, roughness:.24, metalness:.15,
    transparent:true, opacity:.38, depthWrite:false});
  const steel = matchMaterial(G,'paint_teal',false);
  const items = [];
  function add(id,min,max,material,surface) {
    const size = max.map((v,i) => v-min[i]);
    const mesh = new T.Mesh(new T.BoxGeometry(...size),material);
    mesh.position.set(...min.map((v,i) => v+size[i]/2));
    mesh.name = 'isotope-'+id;
    mesh.receiveShadow = true;
    root.add(mesh);
    const item = {mesh,min,max,surface,id,box:null,broken:false};
    items.push(item);
    return item;
  }
  for (const pane of layout.glass) add(pane.id,pane.min,pane.max,glass,'glass');
  const portal = layout.doors.find(d => d.style === 'breaker' && d.plane === 54);
  const z = portal.plane;
  const leaf = add('breaker-leaf',[portal.start,portal.bottom,z-.07],[portal.end,portal.top,z+.07],steel,'metal');
  const origin = leaf.mesh.position.clone(), width = portal.end - portal.start;
  const handle = new T.Mesh(new T.BoxGeometry(.38,.07,.26),matchMaterial(G,'steel_galv',false));
  handle.position.set(-width*.30,-.32,0);
  leaf.mesh.add(handle);
  // Keep both faces, their rubbing strips and the inspection hatch parented
  // to the moving leaf. Destruction and round reset operate on the assembly.
  const trim=createChasmMesher(T,{});
  const iron=matchMaterial(G,'steel_dark',false),zinc=handle.material;
  const yellow=matchMaterial(G,'paint_yellow',false);
  const half=width/2,hh=(portal.top-portal.bottom)/2;
  for(const side of [-1,1]){
    function strip(mat,x0,y0,x1,y1,depth){
      const z=side*depth;
      trim.box(mat,x0,y0,z-.006,x1,y1,z+.006);
    }
    strip(iron,-half+.024,-hh+.05,half-.024,-hh+.31,.077);
    for(const at of [-half+.08,half-.16]){
      strip(zinc,at,-hh+.05,at+.08,hh-.05,.078);
      for(let i=0;i<6;i++)strip(yellow,at,-hh+.58+i*.32,at+.08,-hh+.73+i*.32,.091);
    }
    strip(iron,-.72,.08,.72,.91,.08);
    strip(zinc,-.65,.15,.65,.84,.093);
    for(let i=0;i<6;i++)strip(iron,-.61,.21+i*.1,.61,.258+i*.1,.105);
    for(const h of [-.76,1.16])strip(zinc,-half+.15,h,half-.15,h+.044,.078);
  }
  trim.build(leaf.mesh);
  for(const piece of leaf.mesh.children)piece.castShadow=false;
  let opening = 0, hold = 0, priorOpen = false, creak;
  function doorSound(actor) {
    const audio = G.audio;
    if (!audio?.ctx) return;
    if (!creak || creak.sampleRate !== audio.ctx.sampleRate) {
      const rate = audio.ctx.sampleRate;
      creak = audio.ctx.createBuffer(1,Math.ceil(.48*rate),rate);
      const samples = creak.getChannelData(0);
      let phase = 0;
      for (let i=0;i<samples.length;i++) {
        const t=i/rate, progress=i/samples.length;
        phase += 2*Math.PI*(420-210*progress+52*Math.sin(36*t))/rate;
        const envelope = Math.sin(Math.PI*progress)**1.3;
        samples[i] = envelope*(.33*Math.sin(phase)+.14*Math.sin(phase*2.98)+.07*Math.sin(phase*5.07));
      }
    }
    audio.emitGameplaySound({type:'impact',buffer:creak,source:actor,position:origin,range:18,gain:.39,local:false});
  }
  G.events.on('player:land',event => {
    const p = event.pos || G.player?.pos, {min,max} = layout.vent;
    if (p && p.y < -1 && event.speed > 5 && p.x >= min[0] && p.x <= max[0] && p.z >= min[2] && p.z <= max[2]) {
      G.audio?.emitGameplaySound?.({type:'impact',surface:'vent',source:G.matchRounds?.human,position:p,range:24,gain:.47,local:false});
    }
  });
  function collider(item) {
    if (item.box) G.physics.removeBox(item.box);
    item.box = item.broken ? null : G.physics.addBox(
      item.min,item.max,{surface:item.surface,tag:item.id,noNav:true});
  }
  let snapshot = false;
  function reset() {
    opening = hold = 0; priorOpen = false;
    leaf.mesh.position.copy(origin);
    for (const item of items) {
      item.broken = snapshot; item.mesh.visible = !snapshot;
      collider(item);
    }
  }
  G.events.on('impact', hit => {
    if (!hit?.point || hit.enemy) return;
    const p = hit.point;
    for (const item of items) {
      const b = item.box;
      if (!b || hit.surface !== item.surface || p.x < b.min.x-.015 || p.x > b.max.x+.015 ||
        p.y < b.min.y-.015 || p.y > b.max.y+.015 || p.z < b.min.z-.015 || p.z > b.max.z+.015) continue;
      item.broken = true;
      item.mesh.visible = false;
      collider(item);
      if (item.surface === 'glass') {
        hit.audioHandled = true;
        G.events.emit('world:glassBreak',{position:p,source:hit.source});
      }
      break;
    }
  });
  reset();
  return {
    useSnapshotView() { snapshot = true; reset(); },
    reset, broken:() => items.filter(item => item.broken).map(item => item.id),
    cutaway(active) {for (const item of items) if (item.id.startsWith('skylight')) item.mesh.visible = !active && !item.broken;},
    update(dt) {
      if (leaf.broken || G.game?.state !== 'playing') return;
      const actors = G.matchRounds?.state?.players || [];
      const near = actors.find(p => p.alive && Math.abs(p.position.y) < 1.1 &&
        Math.abs(p.position.x-origin.x) < width*.5+.8 && Math.abs(p.position.z-z) < 3.1);
      hold = near ? 1 : Math.max(0,hold-dt);
      const open = hold > 0;
      if (open && !priorOpen) doorSound(near);
      priorOpen = open;
      const next = Math.min(1,Math.max(0,opening+(open ? 4.4 : -1.5)*dt));
      if (next === opening) return;
      opening = next;
      leaf.mesh.position.x = origin.x+width*opening;
      leaf.box.min.x = leaf.min[0] + width*opening;
      leaf.box.max.x = leaf.max[0] + width*opening;
    },
  };
}

// Frame the working berth and the island together at the launcher's 12:7 aspect.
// The backdrop has finished building by the time the first capture asks for it.
function isotopeHarborOverview(T, harbor) {
  const points = [...harbor.framePoints];
  for (const [x,z] of isotopeCoastCorners()) points.push([x,-13.3,z],[x,8,z]);
  const direction = new T.Vector3(-.79,.72,1).normalize();
  const right = new T.Vector3(0,1,0).cross(direction).normalize();
  const up = direction.clone().cross(right);
  const target = new T.Vector3(102,12,50), camera = new T.Vector3(), offset = new T.Vector3();
  const range = 320;
  let tangent;
  for (let pass = 0; pass < 3; pass++) {
    camera.copy(target).addScaledVector(direction,range);
    let left=Infinity,rightEdge=-Infinity,bottom=Infinity,top=-Infinity;
    for (const xyz of points) {
      offset.fromArray(xyz).sub(camera);
      const depth=-offset.dot(direction), x=offset.dot(right)/depth, y=offset.dot(up)/depth;
      left=Math.min(left,x);rightEdge=Math.max(rightEdge,x);
      bottom=Math.min(bottom,y);top=Math.max(top,y);
    }
    tangent=Math.max(Math.max(-left,rightEdge)/(12/7*.94), Math.max(-bottom,top)/.92);
    if (pass<2) target.addScaledVector(right,range*(left+rightEdge)/2).addScaledVector(up,range*(bottom+top)/2);
  }
  return {pose:[...camera.toArray(),...target.toArray()],lens:{fov:2*Math.atan(tangent)*180/Math.PI,exposure:1.06}};
}

async function C1(G) {
  matchPerformance(G);
  const T = G.THREE, v = (...p) => new T.Vector3(...p);
  const layout = createIsotopeLayout();
  const {crates} = addIsotopeCollision(G.physics,layout);
  const root = new T.Group();
  root.name = 'isotope-reactor-station';
  G.scene.add(root);
  const rainCover = isotopeRainCover(T,layout);
  const dressing = buildIsotopeArt(G,layout,root,rainCover);
  const lamps = isotopeLighting(G,root), fittings = isotopeFittings(G,root,layout);
  // Fit the cutaway to the actual shoreline in a 12:7 launcher card. A long
  // lens keeps the central vessel and distant garage at comparable scales.
  const target = v(51,-1,49), direction = v(.77,.75,1).normalize(), range = 230;
  const right = v(0,1,0).cross(direction).normalize(), up = direction.clone().cross(right);
  const camera = v(), offset = v();
  root.updateMatrixWorld(true);
  const shells = root.children.filter(mesh => mesh.isMesh && mesh.geometry.attributes.position);
  let tangent;
  for (let pass = 0; pass < 3; pass++) {
    camera.copy(target).addScaledVector(direction,range);
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for (const shell of shells) {
      const vertices = shell.geometry.attributes.position;
      for (let i=0; i<vertices.count; i++) {
        offset.fromBufferAttribute(vertices,i).applyMatrix4(shell.matrixWorld).sub(camera);
        const depth = -offset.dot(direction), x = offset.dot(right)/depth, y = offset.dot(up)/depth;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
    }
    tangent = Math.max(Math.max(-minX,maxX)/(12/7*.95),Math.max(-minY,maxY)/.93);
    if (pass < 2) target.addScaledVector(right,range*(minX+maxX)/2).addScaledVector(up,range*(minY+maxY)/2);
  }
  const shots = {
    reactor_overview:[...camera.toArray(),...target.toArray()],
    site_a:[43,1.65,51.4, 47,2.35,39],
    site_b:[54,-3.35,50.5, 45,-2.4,37],
    heaven:[60,6.15,45.2, 46,1.5,39],
    outside:[69,1.65,63, 88,3.7,39],
    courtyard:[72.5,1.65,76, 92,5.3,67.3],
    north_apron:[35.5,1.65,14.2, 53.5,4.0,7.0],
    security_yard:[31.8,1.65,85, 51,4.25,92.7],
    last_light:[61.4,1.65,91.0, 33.0,5.55,83.8],
    freight:[78,1.65,36.8, 85.9,1.14,29.9],
    dispatch:[32,1.65,75.5, 41.5,1.1,68.5],
    west_ramp:[28,1.65,50.8, 27,-2.5,29],
    tunnel:[77.4,-3.35,32.7, 58,-3.2,32.7],
    lobby:[38,1.65,75.5, 47,2.1,60],
    trim:[40,1.62,59.8, 38.1,.38,55.3],
  };
  const path = ['outside','freight','site_a','heaven','west_ramp','site_b','tunnel'];
  const stats = {...dressing.stats, tris:dressing.stats.triangles, brushes:layout.boxes.length,
    ramps:layout.ramps.length, crates:crates.length, doors:1, breakables:layout.glass.length+1};
  const diagnostics = () => ({map:'isotope',geometry:stats,harbor:G.backdrop?.harbor?.stats,broken:fittings.broken(),
    nav:G.physics.matchDebug.stats(),lighting:{lamps:lamps.length,courtyardSpots:lamps.filter(l=>l.isSpotLight).length,
      weather:G.backdrop?.storm?.snapshot()}});
  const haze = G.render.tune.volFarHaze, sigma = G.render.tune.volSigma;
  function cutaway(active) {
    dressing.cutaway(active);
    fittings.cutaway(active);
    G.render.tune.volFarHaze = active ? .08 : haze;
    G.render.tune.volSigma = active ? .00038 : sigma;
  }
  const reactorLens={fov:2*Math.atan(tangent)*180/Math.PI,exposure:1.06};
  let harborFrame;
  function overview() {
    const harbor=G.backdrop?.harbor;
    if (!harbor) return {pose:shots.reactor_overview,lens:reactorLens};
    return harborFrame ||= isotopeHarborOverview(T,harbor);
  }
  window.__isotope = {layout,diagnostics,cutaway,reactorLens,
    get shots(){return {overview:overview().pose,...shots,...G.backdrop?.harbor?.shots};},
    get overviewLens(){return overview().lens;}};
  const start = v(...layout.anchors.spawn_t), down = v(0,-1,0), probe = v();
  const interior = ['site_a_reactor_hall','site_b_containment_core','outside_garage','t_lobby',
    'control_hut','breaker_squeaky','ct_rot_heaven','secret_service_tunnel','ct_rot_west_ramp'];
  return {
    root, layout, rainCover, crates, stats, diagnostics, reset:fittings.reset, update:fittings.update,
    useSnapshotView:fittings.useSnapshotView,
    playerStart:{pos:start,yaw:0},extraction:{pos:start,radius:2},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:path.map(name => ({pos:shots[name].slice(0,3),look:shots[name].slice(3)})),
    interiorBoxes:interior.map(id => {
      const {min,max,minY,maxY} = layout.zones.find(z => z.id === id);
      return {min:v(min[0],minY,min[1]),max:v(max[0],maxY,max[1])};
    }),
    skylights:layout.glass.filter(p => p.id.startsWith('skylight')).map(({min,max}) => ({
      x:(min[0]+max[0])*.5,z:(min[2]+max[2])*.5,w:max[0]-min[0],d:max[2]-min[2]})),
    shedLights:lamps,vantage:{stairsFoot:v(34.5,0,45),roof:v(...layout.anchors.site_a_rafters_heaven)},
    groundSurfaceAt(x,z) {
      const feet = G.player?.pos;
      const y = feet && Math.hypot(x-feet.x,z-feet.z) < .8 ? feet.y+.42 : 12;
      return G.physics.raycast(probe.set(x,y,z),down,22)?.surface || 'concrete';
    },
  };
}

export { C1 };
