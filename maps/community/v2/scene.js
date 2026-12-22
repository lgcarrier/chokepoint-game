import { backdrop, paintEquipment, paintSigns } from './art.js';
import { createIndustrialKit } from './materials.js';
import { surfaces } from './kit.js';

// The shader is part of the trusted industrial/1 renderer. Packages only set
// the numeric parameters of the sky, sun and post-processing.
function configure(api, {sun,sky}) {
  api.Mn.dir.set(...sun.direction).normalize();
  api.Mn.color.setRGB(...sun.color);
  api.Mn.intensity = sun.intensity;
  for (const [key,rgb] of Object.entries(sky)) api.en[key].setRGB(...rgb);
  api.H6 = `
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.);
      float s = max(dot(d, uSunDir), 0.);
      float towards = dot(normalize(d.xz + vec2(.0001)), normalize(uSunDir.xz)) * .5 + .5;
      vec3 horizon = mix(uHorAway, uHor, towards * towards);
      vec3 sky = mix(horizon, uZen, pow(smoothstep(0., .95, h), .50));
      sky += uSunCol * (.10 * pow(s, 12.) + .4 * pow(s, 140.));
      sky += uSunCol * (1. - uEnv) * 36. * smoothstep(.99993, .99998, s);
      gl_FragColor = vec4(mix(sky, vec3(.19, .19, .17), smoothstep(0., .55, -d.y)), 1.);
    }`;
  for (const preset of Object.values(api.Pr)) preset.rain = 0;
}

function dryGround(G, prefix) {
  return {
    stub: false, kind: 'dry-'+prefix, wetnessAt: () => 0, isPuddle: () => false,
    surfaceAt: (x, z) => G.level?.groundSurfaceAt(x, z) || 'concrete',
    update() { G.render.post.wet = 0; G.mats.uniforms.wet.value = 0; },
  };
}

function addCollision(physics, brushes, prefix) {
  const crates = [];
  for (const brush of brushes) {
    const solid = physics.addBox(brush.min, brush.max, {
      surface: surfaces[brush.material], tag: prefix + '-' + brush.material,
    });
    if (brush.material === 'steelCrate') crates.push({min: solid.min, max: solid.max});
  }
  physics.build();
  return crates;
}

// Render with a constant per-face UV scale. Brushes sharing a material
// and shadow setting render in one draw.
function buildMeshes(T, root, brushes, materials, prefix) {
  const cube = new T.BoxGeometry(1, 1, 1);
  const { position, normal, uv } = cube.attributes;
  const batches = new Map();
  for (const {min, max, material, castShadow} of brushes) {
    const key = material + (castShadow ? '' : '-receiver');
    let batch = batches.get(key);
    if (!batch) {
      batch = { material: materials[material], castShadow, positions: [], normals: [], uvs: [], indices: [] };
      batches.set(key, batch);
    }
    const [w, h, d] = max.map((v, i) => v - min[i]);
    const scales = [[d,h], [d,h], [w,d], [w,d], [w,h], [w,h]];
    const tile = batch.material.userData.tileMeters;
    const offset = batch.positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      batch.positions.push(min[0] + w * (position.getX(i) + .5),
        min[1] + h * (position.getY(i) + .5), min[2] + d * (position.getZ(i) + .5));
      batch.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      const [su, sv] = scales[Math.floor(i / 4)];
      batch.uvs.push(uv.getX(i) * su / tile, uv.getY(i) * sv / tile);
    }
    for (const index of cube.index.array) batch.indices.push(offset + index);
  }
  cube.dispose();
  for (const [name, batch] of batches) {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(batch.indices);
    geometry.setAttribute('position', new T.Float32BufferAttribute(batch.positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.normals, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uvs, 2));
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, batch.material);
    mesh.name = prefix + '-' + name;
    mesh.castShadow = batch.castShadow;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return batches.size;
}


function locations(api, G, data, variant) {
  const {floor, staging} = api.createDefusalLocations(G, data.names.en);
  const zone = ([x,y,z,X,Y,Z]) => ({min:{x,y,z}, max:{x:X,y:Y,z:Z}});
  const positions = points => points.map(p=>floor(...p));
  const spawns = {}, buyZones = {}, sites = {}, siteGoals = {}, sitePositions = {};
  for (const team of ['OPS','MRC']) {
    spawns[team] = positions(data.spawns[team]);
    buyZones[team] = [zone(data.buyZones[team])];
  }
  for (const [id,site] of Object.entries(variant.sites)) {
    sites[id] = zone(site.zone);
    sitePositions[id] = positions(site.posts);
    siteGoals[id] = sitePositions[id][0];
  }
  return {spawns,buyZones,sites,siteGoals,sitePositions,staging,crates:G.level.crates};
}

export function createScene(api, data, mode) {
  const variant = data.variants.find(v=>v.id===mode);
  if (!variant || mode!=='defusal') throw Error('Unsupported mission');
  const prefix = data.id.slice(4);
  const sourceOnly = new URLSearchParams(location.search).get('source')==='1' && !!data.sourceBrushes;
  return {
    configure: () => configure(api,data.environment),
    level: G => buildLevel(api,G,data,prefix,sourceOnly),
    backdrop: G => backdrop(G,data.art,prefix,sourceOnly),
    ground: G => dryGround(G,prefix),
    installRounds: (G,config) => api.installDefusalRounds(G,config,data.names.en,
      game=>locations(api,game,data,variant))
  };
}

async function buildLevel(api,G,data,prefix,sourceOnly) {
  api.matchPerformance(G);
  const T = G.THREE;
  const vector = (...xyz) => new T.Vector3(...xyz);
  const brushes = sourceOnly ? data.sourceBrushes : data.brushes;
  const crates = addCollision(G.physics,brushes,prefix);
  const root = new T.Group();
  root.name = prefix;
  G.scene.add(root);
  const materials = createIndustrialKit(T,data.seed,sourceOnly,prefix);
  const meshes = buildMeshes(T,root,brushes,materials,prefix);
  const equipment = sourceOnly ? null : paintEquipment(T,root,data.art,prefix);
  G.render.post.wet = 0;
  G.mats.uniforms.wet.value = 0;
  Object.assign(G.render.tune,data.environment.tune);
  if (!sourceOnly) paintSigns(T,root,data.art,prefix);
  const lighting = {weather:'dry',sunDirection:api.Mn.dir.toArray()};
  const {shots} = data;
  const cinematicPath = Object.values(shots).map(shot => ({pos: shot.slice(0, 3), look: shot.slice(3)}));
  const stats = {tris: brushes.length * 12, meshes, brushes: brushes.length, materials: Object.keys(materials).length,
    crates: crates.length, props: 0, doors: 0, breakables: 0};
  const diagnostics = () => ({map: prefix, sourceOnly, sourceGeometry: stats, equipment,
    nav: G.physics.matchDebug.stats(), lighting});
  window.__cpmap = {version: 2, shots, diagnostics};
  if (prefix==='furnace') window.__furnace = window.__cpmap;
  return {
    root, brushes, crates, stats, cinematicPath, diagnostics, packageAudio:data.audio,
    playerStart: {pos: vector(...data.playerStart), yaw: 0},
    extraction: {pos: vector(...data.playerStart), radius: 2},
    objectives: [], enemySpawns: [], coverPoints: [], placed: [],
    zones: data.zones,
    interiorBoxes: [], skylights: [], shedLights: [],
    vantage: {stairsFoot: vector(...data.vantage.stairsFoot), roof: vector(...data.vantage.roof)},
    groundSurfaceAt(x, z) {
      // Footstep queries pass x/z, although the inspection decks have another
      // walkable floor underneath. Select support at the current foot height.
      const feet = G.player?.pos;
      const probe = feet && Math.hypot(x - feet.x, z - feet.z) < .7 ? feet.y + .45 : 8;
      const hit = G.physics.raycast(vector(x, probe, z), vector(0, -1, 0), 12);
      return hit?.surface || 'concrete';
    },
    reset() {},
    update() { G.render.post.wet = 0; },
  };
}
