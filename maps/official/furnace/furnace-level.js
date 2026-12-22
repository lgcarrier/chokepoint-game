import { matchPerformance } from '../../../engine/performance.js';
import { addFurnaceCollision, createFurnaceBrushes } from './furnace-brushes.js';
import { createFurnaceMaterialKit } from './furnace-materials.js';
import { buildFurnaceEquipment } from './furnace-equipment.js';
import { furnaceLighting } from './furnace-environment.js';

// Render the draft's original per-face UV scale. Brushes sharing a material
// and shadow setting render in one draw, including all 25 stair treads.
function buildFurnaceMeshes(T, root, brushes, materials) {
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
    mesh.name = 'furnace-' + name;
    mesh.castShadow = batch.castShadow;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return batches.size;
}

async function C1(G) {
  matchPerformance(G);
  const T = G.THREE;
  const vector = (...xyz) => new T.Vector3(...xyz);
  const sourceOnly = new URLSearchParams(location.search).get('source') === '1';
  const brushes = createFurnaceBrushes(sourceOnly);
  const crates = addFurnaceCollision(G.physics, brushes);
  const root = new T.Group();
  root.name = 'furnace';
  G.scene.add(root);
  const materials = createFurnaceMaterialKit(T, 1601, sourceOnly);
  const meshes = buildFurnaceMeshes(T, root, brushes, materials);
  const equipment = sourceOnly ? null : buildFurnaceEquipment(T, root);
  const lighting = furnaceLighting(G, root);

  const shots = {
    mrc_spawn: [ -7, 1.65, 23, 3, 2, 5 ],
    mid: [ 7.8, 1.65, 6.5, -4, 1.5, -4 ],
    site_a: [ 26.8, 1.65, -15.6, 17, 1.5, -5 ],
    catwalk_a: [ 13.4, 3.22, -2.8, 20.2, .9, -9.6 ],
    site_b: [ -26.5, 3.62, -13.8, -17.5, 1.0, -7 ],
    ops_spawn: [ -5, 1.65, -23.5, 2, 2, -12 ],
  };
  const cinematicPath = Object.values(shots).map(shot => ({pos: shot.slice(0, 3), look: shot.slice(3)}));
  const stats = {tris: brushes.length * 12, meshes, brushes: brushes.length, materials: Object.keys(materials).length,
    crates: crates.length, props: 0, doors: 0, breakables: 0};
  const diagnostics = () => ({map: 'furnace', sourceOnly, sourceGeometry: stats, equipment,
    nav: G.physics.matchDebug.stats(), lighting: lighting?.stats});
  window.__furnace = {version: 1, shots, diagnostics};
  return {
    root, brushes, crates, stats, cinematicPath, diagnostics,
    playerStart: {pos: vector(0, 0, 23), yaw: 0},
    extraction: {pos: vector(0, 0, 23), radius: 2},
    objectives: [], enemySpawns: [], coverPoints: [], placed: [],
    zones: [{name: 'yard', min: [-28, -26], max: [28, 26]}],
    interiorBoxes: [], skylights: [], shedLights: lighting?.lamps || [],
    vantage: {stairsFoot: vector(-26.5, 0, -5.5), roof: vector(-26.5, 2, -14)},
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

export { C1 };
