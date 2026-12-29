import { addDrydockCollision, createDrydockLayout, drawDrydockRoofs, drydockBreakableBox, drydockTriangles } from './drydock-brushes.js';
import { matchPerformance } from '../../../engine/performance.js';
import { createDrydockMaterialKit } from './drydock-materials.js';
import { drydockFloorWear } from '../../shared/drydock-finishes.js';
import { buildDrydockArchitecture } from './drydock-architecture.js';
import { drydockLighting, drydockPerimeter } from '../../shared/drydock-environment.js';
import { harborProps, ob } from '../../../engine/world.js';
import { buildDrydockProps, drydockMergeProps } from './drydock-props.js';
import { DRYDOCK_BOOTH_EQUIPMENT, DRYDOCK_PLACEMENTS } from './drydock-placements.js';
import { drydockDetailKit, drydockDistrict } from './drydock-district.js';
import { drydockTerminal } from './drydock-terminal.js';

// Every visible face is gathered by material and shadow setting, so the whole
// depot draws in a handful of calls. UVs are world metres on the face's plane.
function createDrydockMesher(T, kit, terrain) {
  const grades = [...terrain.ramps, ...terrain.boxes].filter(b => b.material.endsWith('Floor'));
  // Raised walkways can meet the same face as the ground below them.
  const decks = [...terrain.ramps, ...terrain.boxes].filter(b =>
    b.topMaterial === 'guardPaving' || b.material === 'guardPaving' || b.material === 'roofSheet' ||
    (b.material === 'steelDeck' && (b.stairs || b.max[1] === 3.2 || b.max[1] === 7)) ||
    (b.material === 'ashlar' && b.max[1] === 3.2));
  const batches = new Map(), floors = new Map();
  const pigments = new Map();
  let triangles = 0;
  function batchFor(material, castShadow, point) {
    if (!kit[material]) throw new Error('Dry Dock material is missing: ' + material);
    // Several brush names share one finish: batch by the finish itself.
    // Spatially group the detailed metalwork, so e.g. the entire workshop
    // can be culled from the western arcade. Never split an individual face.
    let region = '';
    if (material === 'enamel') {
      const [x,,z] = point;
      region = '-'+(x<34 ? 'west' : x<68 ? 'centre' : 'east')+(z<45 ? '-north' : '-south');
    }
    const key = kit[material].uuid + region + (castShadow ? '' : '-receiver');
    let batch = batches.get(key);
    if (!batch) {
      batch = { name: material + region + (castShadow ? '' : '-receiver'), material: kit[material], castShadow,
        position: [], normal: [], uv: [], color: [], gap: [] };
      batches.set(key, batch);
    }
    return batch;
  }
  // Height above the walkable ground in front of a wall. Masonry' masonry
  // uses it to keep the dirt band at the foot of every wall.
  const gradeEdges = [0,2].map(axis => [...new Set([...grades,...decks].flatMap(g => [g.min[axis],g.max[axis]]))]);
  function nearestFloor(x,z) {
    const key = x + ',' + z;
    if (floors.has(key)) return floors.get(key);
    // Ramps precede their foundations, so an equal distance picks the slope.
    let nearest = Infinity, surface;
    for (const floor of grades) {
      const dx = Math.max(floor.min[0]-x,0,x-floor.max[0]);
      const dz = Math.max(floor.min[2]-z,0,z-floor.max[2]);
      const distance = dx*dx + dz*dz;
      if (distance >= nearest) continue;
      nearest = distance; surface = floor;
      if (distance === 0) break;
    }
    floors.set(key,surface);
    return surface;
  }
  function gradeAt(surface,x,z) {
    if (!surface.axis) return surface.max[1];
    const axis = surface.axis === 'x' ? 0 : 2;
    const t = ((axis === 0 ? x : z) - surface.min[axis]) / (surface.max[axis] - surface.min[axis]);
    return surface.ya + Math.max(0,Math.min(1,t)) * (surface.yb - surface.ya);
  }
  function poly(material, points, hint, options = {}) {
    const batch = batchFor(material, options.castShadow !== false, points[0]);
    const corners = drydockTriangles([{ points, normal: hint }]);
    const a = corners[0], b = corners[1], c = corners[2];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) n[k] /= length;
    const upright = Math.abs(n[1]) < .5, turned = upright && kit.vertical.has(material);
    const top = Math.max(...points.map(p => p[1])), shade = options.shade ?? 1;
    if (options.tint && !pigments.has(options.tint)) pigments.set(options.tint, new T.Color(options.tint));
    const pigment = pigments.get(options.tint);
    for (const p of corners) {
      batch.position.push(p[0], p[1], p[2]);
      batch.normal.push(n[0], n[1], n[2]);
      let s, t;
      if (options.uv) [s, t] = options.uv(p);
      else if (!upright) [s, t] = [p[0], p[2]];
      else if (Math.abs(n[0]) > Math.abs(n[2])) [s, t] = [p[2], p[1]];
      else [s, t] = [p[0], p[1]];
      if (turned) [s, t] = [t, s];
      if (material === 'vaultLining') { s *= 3.2; t *= 2; }
      if (material === 'guardPaving') { s *= 3; t *= 3; }
      batch.uv.push(s, t);
      if (pigment) batch.color.push(shade*pigment.r,shade*pigment.g,shade*pigment.b);
      else batch.color.push(shade, shade, shade);
      if (material === 'thresholdSand') batch.color.push(options.opacityAt(p));
      let gap = 25;
      if (upright && options.grounded) {
        const x = p[0] + n[0]*.03, z = p[2] + n[2]*.03;
        const ground = gradeAt(nearestFloor(x,z),x,z);
        // A sample that lands inside solid masonry says nothing about the ground.
        if (ground < top - .6) gap = p[1] - ground;
      }
      batch.gap.push(gap);
    }
    triangles += corners.length / 3;
  }
  const FACES = [
    [0, 1, [1, 0, 0]], [0, -1, [-1, 0, 0]], [1, 1, [0, 1, 0]], [1, -1, [0, -1, 0]], [2, 1, [0, 0, 1]], [2, -1, [0, 0, -1]],
  ];
  function box(material, x0, y0, z0, x1, y1, z1, options = {}) {
    const min = [x0, y0, z0], max = [x1, y1, z1];
    for (const [axis, side, normal] of FACES) {
      if (options.skip?.(axis, side)) continue;
      const p = side > 0 ? max[axis] : min[axis], a = (axis + 1) % 3, b = (axis + 2) % 3;
      const corner = (s, t) => { const q = [0, 0, 0]; q[axis] = p; q[a] = s ? max[a] : min[a]; q[b] = t ? max[b] : min[b]; return q; };
      if (axis === 1) {
        poly(side > 0 && (options.topMaterial || (options.grounded && kit.tops[material])) || material,
          [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)], normal, { ...options, grounded: false });
        continue;
      }
      // Long walls are cut every four metres so the ground they stand on is
      // sampled where it is visible, not at corners buried in a neighbour.
      const run = axis === 0 ? 2 : 0, length = max[run] - min[run];
      const pieces = options.grounded ? Math.max(1, Math.ceil(length / 4)) : 1;
      const trim = options.grounded && kit.wallFinishes.has(material);
      const cuts = new Set(Array.from({length:pieces+1},(_,k)=>min[run]+length*k/pieces));
      if (trim) for (const edge of gradeEdges[run===0?0:1]) if (edge>min[run] && edge<max[run]) cuts.add(edge);
      const ordered = [...cuts].sort((a,b)=>a-b);
      for (let k = 1; k < ordered.length; k++) {
        const from = ordered[k-1], to = ordered[k];
        const at = (s, y) => { const q = [0, y, 0]; q[axis] = p; q[run] = s; return q; };
        // Both ends follow the same floor. A grade on the other side of an
        // adjoining brush must never taper a flat stone course into the ground.
        let lowA = y0, lowB = y0;
        function strip(finish, highA, highB, style) {
          const a = Math.max(lowA, Math.min(highA,y1)), b = Math.max(lowB, Math.min(highB,y1));
          if (a > lowA || b > lowB) {
            const quad = [at(from,lowA),at(to,lowB)];
            if (b > lowB) quad.push(at(to,b));
            if (a > lowA) quad.push(at(from,a));
            poly(finish,quad,normal,style);
          }
          lowA=a; lowB=b;
        }
        if (trim) {
          const mid = at((from+to)/2,0), x=mid[0]+normal[0]*.03, z=mid[2]+normal[2]*.03;
          const ground = nearestFloor(x,z);
          const supports = [ground,...decks.filter(s => x>=s.min[0] && x<=s.max[0] && z>=s.min[2] && z<=s.max[2])];
          if (Number.isFinite(options.trimBase)) supports.push({max:[0,options.trimBase,0]});
          supports.sort((a,b) => gradeAt(a,x,z)-gradeAt(b,x,z));
          const start = at(from,0), end = at(to,0);
          for (const s of supports) {
            const a=gradeAt(s,start[0],start[2]), b=gradeAt(s,end[0],end[2]);
            if (Math.max(a,b)+.35 <= y0 || Math.min(a,b) >= y1) continue;
            strip(material,a,b,options);
            strip(options.kickplate || 'ashlar',a+.35,b+.35,{...options,grounded:false,shade:options.kickplate ? .68 : .32});
            if (material==='sandstone') strip('ashlar',a+.90,b+.90,{...options,grounded:false});
          }
        }
        strip(material,y1,y1,options);
      }
    }
  }
  // A prism along one horizontal axis, for tanks, wheels and lamp bodies.
  function cylinder(material, axis, centre, radius, length, segments = 14, options = {}) {
    const ring = [], [cx, cy, cz] = centre, h = length / 2;
    for (let k = 0; k < segments; k++) {
      const angle = k / segments * Math.PI * 2, r0 = Math.cos(angle) * radius, r1 = Math.sin(angle) * radius;
      ring.push(axis === 'x' ? [[cx - h, cy + r0, cz + r1], [cx + h, cy + r0, cz + r1], [0, r0, r1]]
        : axis === 'z' ? [[cx + r0, cy + r1, cz - h], [cx + r0, cy + r1, cz + h], [r0, r1, 0]]
        : [[cx + r0, cy - h, cz + r1], [cx + r0, cy + h, cz + r1], [r0, 0, r1]]);
    }
    for (let k = 0; k < segments; k++) {
      const p = ring[k], q = ring[(k + 1) % segments];
      poly(material, [p[0], p[1], q[1], q[0]], [p[2][0] + q[2][0], p[2][1] + q[2][1], p[2][2] + q[2][2]], options);
    }
    const end = axis === 'x' ? [1, 0, 0] : axis === 'z' ? [0, 0, 1] : [0, 1, 0];
    poly(material, ring.map(p => p[0]), end.map(v => -v), options);
    poly(material, ring.map(p => p[1]), end, options);
  }

  function layout(layoutData) {
    const visible = layoutData.boxes.filter(brush => brush.render), EPS = 1e-4;
    const hidden = (a, axis, side) => {
      const plane = side > 0 ? a.max[axis] : a.min[axis], u = (axis + 1) % 3, v = (axis + 2) % 3;
      for (const b of visible) {
        if (b === a) continue;
        if (side > 0 ? !(b.min[axis] <= plane + EPS && b.max[axis] > plane + EPS)
          : !(b.max[axis] >= plane - EPS && b.min[axis] < plane - EPS)) continue;
        if (b.min[u] <= a.min[u] + EPS && b.max[u] >= a.max[u] - EPS &&
            b.min[v] <= a.min[v] + EPS && b.max[v] >= a.max[v] - EPS) return true;
      }
      return false;
    };
    for (const brush of visible) {
      const base = brush.min[1];
      const raisedBase = (brush.material === 'plaster' && base === 2.5) ||
        (['concreteWall','corrugated'].includes(brush.material) && base === 3.2);
      const warehouseWall = brush.min[0]>=68 && brush.max[0]<=94 && brush.min[2]>=22 && brush.max[2]<=56;
      box(brush.finish || brush.material, ...brush.min, ...brush.max, { castShadow: brush.castShadow, grounded: true,
        trimBase: raisedBase ? base : undefined, topMaterial: brush.topMaterial,
        kickplate: warehouseWall ? 'steelDoor' : undefined,
        skip: (axis, side) => (axis === 1 && side < 0 && brush.min[1] < -3.9) || hidden(brush, axis, side) });
    }
    for (const item of layoutData.ramps) {
      if (!item.stairs) {
        for (const face of item.polys) poly(item.finish || item.material, face.points, face.normal, { castShadow: item.castShadow, grounded: true });
        continue;
      }
      // Treads straddle the collision slope, so feet never sink more than half a riser.
      const { min, max, axis, ya, yb } = item, rise = Math.abs(ya - yb), count = Math.max(1, Math.round(rise / .2));
      const k = axis === 'x' ? 0 : 2, run = (max[k] - min[k]) / count, climbing = yb > ya;
      for (let step = 0; step < count; step++) {
        const order = climbing ? step : count - 1 - step, top = min[1] + rise * (order + .5) / count;
        const lo = min.slice(), hi = max.slice();
        lo[k] = min[k] + step * run; hi[k] = lo[k] + run; hi[1] = top;
        box(item.material, ...lo, ...hi, { castShadow: item.castShadow,
          skip: (faceAxis, side) => faceAxis === 1 && side < 0 });
      }
    }
  }
  function build(root) {
    for (const batch of batches.values()) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(batch.position, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.normal, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uv, 2));
      geometry.setAttribute('color', new T.Float32BufferAttribute(batch.color, batch.material === kit.thresholdSand ? 4 : 3));
      geometry.setAttribute('wallFloorGap', new T.Float32BufferAttribute(batch.gap, 1));
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry, batch.material);
      mesh.name = 'drydock-' + batch.name;
      mesh.castShadow = batch.castShadow;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    return { meshes: batches.size, triangles };
  }
  return { poly, box, cylinder, layout, build };
}

async function C1(i) {
  matchPerformance(i);
  const T = i.THREE;
  const vector = (...xyz) => new T.Vector3(...xyz);
  const layout = createDrydockLayout();
  const { crates, panes } = addDrydockCollision(i.physics, layout);
  const root = new T.Group();
  root.name = 'de_drydock';
  i.scene.add(root);
  const kit = createDrydockMaterialKit(i);
  drydockFloorWear(T, kit, layout);
  const mesher = createDrydockMesher(T, kit, layout);
  mesher.layout(layout);
  buildDrydockArchitecture(mesher, layout);
  drawDrydockRoofs(mesher, layout);
  drydockPerimeter(mesher);
  const b = ob(i);
  const dressing = buildDrydockProps(i, b, mesher, layout);
  dressing.merged = drydockMergeProps(T, b.staticRoot);
  const reviewed = new T.Group();
  reviewed.name = 'reviewed-port-props';
  const inventory = new Map(window.portProps.map(entry => [entry.id, entry]));
  // Only use the printed harbor models for artwork. The surveyed hulls in
  // drydock-placements still own every collision, including the open doors.
  const freight = { ...i, props: harborProps(i) };
  // The annotated roof-run is rebuilt as hollow architecture with an open shaft.
  const appliedReviewIds = new Set(['163f392e-2f26-4221-b161-5a732d5741ad']), templates = new Map();
  for (const placement of DRYDOCK_PLACEMENTS) {
    if (!templates.has(placement.prop)) {
      const printed = /^(container|reefer-|freight-|guard_booth)/.test(placement.prop);
      templates.set(placement.prop, window.buildPortInventoryProp(printed ? freight : i, inventory.get(placement.prop)));
    }
    const item = templates.get(placement.prop).clone();
    const pivot = new T.Group();
    pivot.position.fromArray(placement.position);
    pivot.rotation.y = placement.rotationY;
    pivot.add(item);
    reviewed.add(pivot);
    appliedReviewIds.add(placement.note);
    dressing.props++;
  }
  const officeModels = new Map();
  function officeProp(id, position, yaw, parent = reviewed) {
    if (!officeModels.has(id)) officeModels.set(id, window.buildInteriorProp(i, {id}));
    const object = officeModels.get(id).clone();
    object.position.fromArray(position);
    object.rotation.y = yaw;
    parent.add(object);
    dressing.props++;
  }
  for (const {note, prop, position, rotationY} of DRYDOCK_BOOTH_EQUIPMENT) {
    officeProp(prop, position, rotationY);
    appliedReviewIds.add(note);
  }
  for (const [x,z,yaw] of layout.workstations) {
    const station = new T.Group();
    station.position.set(x,3.2,z); station.rotation.y = yaw;
    reviewed.add(station);
    officeProp('pedestal-desk',[0,0,0],0,station);
    officeProp('swivel-chair',[0,0,.82],Math.PI,station);
    officeProp('monitor-arm',[0,.775,-.19],0,station);
    officeProp('keyboard',[0,.775,.17],0,station);
    officeProp('inbox-tray',[.53,.775,-.06],.08,station);
  }
  drydockMergeProps(T, reviewed);
  root.add(reviewed);
  const lighting = drydockLighting(i, root, mesher);
  const detail = drydockDetailKit(mesher, kit.charts);
  drydockDistrict(detail, layout);
  drydockTerminal(detail, layout);
  const built = mesher.build(root);
  root.add(b.staticRoot, b.dynRoot);

  // Keep each breakable and its collision together across round resets.
  const destructibles = panes.map(({ data, box }) => {
    const { min, max } = data.bounds;
    let object;
    if (data.kind === 'vent') {
      // The four frame rails and five crossed slats match the Chokepoint ceiling grille.
      const w = max[0]-min[0], d = max[2]-min[2];
      object = new T.InstancedMesh(new T.BoxGeometry(1,1,1),kit.steelBar,14);
      const part = new T.Object3D();
      let index = 0;
      function rail(x,z,width,depth,y=0) {
        part.position.set(x,y,z); part.scale.set(width,.045,depth); part.updateMatrix();
        object.setMatrixAt(index++,part.matrix);
      }
      for (const side of [-1,1]) {
        rail(side*(w-.055)/2,0,.055,d);
        rail(0,side*(d-.055)/2,w,.055);
      }
      for (let k=-2;k<=2;k++) {
        rail(k*w/6,0,.025,d-.10,-.021);
        rail(0,k*d/6,w-.10,.025,-.025);
      }
    } else {
      object = new T.Mesh(new T.BoxGeometry(max[0]-min[0],max[1]-min[1],max[2]-min[2]),kit.glass);
    }
    object.name = data.id;
    object.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    object.renderOrder = 2;
    root.add(object);
    return { data, object, box, hp: data.health, dead: false };
  });
  i.events.on('impact', hit => {
    if (hit?.from !== 'player' || !hit.point) return;
    for (const item of destructibles) {
      if (item.dead) continue;
      const p = hit.point, mn = item.data.bounds.min, mx = item.data.bounds.max;
      if (p.x < mn[0] - .06 || p.x > mx[0] + .06 || p.y < mn[1] - .06 || p.y > mx[1] + .06 || p.z < mn[2] - .06 || p.z > mx[2] + .06) continue;
      item.hp -= 28;
      if(item.hp<=0){if(item.data.kind==='glass'){hit.audioHandled=true;i.events.emit('world:glassBreak',{position:p,source:hit.source});}item.dead=true;item.object.visible=false;i.physics.removeBox(item.box);item.box=null;}
      break;
    }
  });
  function reset() {
    if (snapshotView) return;
    for (const item of destructibles) {
      item.hp = item.data.health; item.dead = false; item.object.visible = true;
      if (!item.box) item.box = drydockBreakableBox(i.physics, item.data);
    }
  }
  // The network snapshots carry players and objectives, but no glass state.
  // Match the host's open vents and skylights for every seat, even late joins.
  let snapshotView = false;
  function useSnapshotView() {
    snapshotView = true;
    for (const item of destructibles) {
      if (item.box) i.physics.removeBox(item.box);
      item.box = null;
      item.dead = true;
      item.object.visible = false;
    }
  }

  const shots = {
    staging: [47, 4.18, 89, 50, 3.4, 80],
    courtyard: [50, 1.65, 7, 50, 1.4, 20],
    mid: [49, -.85, 58, 48, -1, 40],
    viaduct: [40, 4.85, 44, 62, 4.6, 44],
    site_a: [70.5, 1.65, 53, 82, 1.6, 36],
    catwalk: [70, 4.85, 24.3, 86, 1.2, 40],
    roof: [81, 8.68, 49, 77, 7.35, 32],
    site_b: [23, 1.68, 26, 16, 2.1, 32],
    card: [30.2, 4.6, 23.6, 15, .8, 37],
    guardhouse: [29, 4.15, 41, 17, 1, 33],
    tunnel: [14, 1.65, 50, 14, 2.6, 74],
    avenue: [81, 4.15, 82, 85, 2, 58],
    overview: [112, 46, 112, 50, 0, 48],
  };
  const cinematicPath = ['staging', 'avenue', 'site_a', 'viaduct', 'site_b', 'courtyard']
    .map(name => ({ pos: shots[name].slice(0, 3), look: shots[name].slice(3) }));
  const stats = { tris: built.triangles, meshes: built.meshes, brushes: layout.boxes.length, ramps: layout.ramps.length,
    materials: Object.keys(kit).length, crates: crates.length, props: dressing.props, doors: 0, breakables: destructibles.length };
  const diagnostics = () => {
    let draws = 0;
    root.traverse(object => { if (object.isMesh && object.visible) draws++; });
    return { map: 'de_drydock', art: { ...kit.cost, ...detail.stats }, geometry: { ...stats, staticDraws: draws },
      broken: destructibles.filter(item => item.dead).map(item => item.data.id),
      nav: i.physics.matchDebug.stats(), lighting: lighting.stats };
  };
  window.__drydock = { version: 1, shots, diagnostics, layout };
  const warehouse = { min: vector(68.5, 0, 22.5), max: vector(93.5, 6.7, 55.5) };
  return {
    root, layout, crates, stats, cinematicPath, diagnostics, appliedReviewIds,
    playerStart: { pos: vector(50, 2.5, 89), yaw: 0 },
    extraction: { pos: vector(50, 2.5, 89), radius: 2 },
    objectives: [], enemySpawns: [], coverPoints: [], placed: b.placed,
    zones: [{ name: 'yard', min: [0, 0], max: [100, 100] }, { name: 'warehouse', min: [68, 22], max: [94, 56] }],
    interiorBoxes: [warehouse],
    skylights: [{ x: 76, z: 33, w: 6, d: 10 }, { x: 86, z: 41, w: 6, d: 10 }],
    shedLights: lighting.lamps,
    vantage: { stairsFoot: vector(82, .1, 57.2), roof: vector(81, 7, 50) },
    groundSurfaceAt(x, z) {
      // Footstep queries pass x/z only, and half this map is stacked. Probe
      // from the walker's own foot height when the query is about the player.
      const feet = i.player?.pos;
      const probe = feet && Math.hypot(x - feet.x, z - feet.z) < .7 ? feet.y + .45 : 12;
      const hit = i.physics.raycast(vector(x, probe, z), vector(0, -1, 0), 18);
      return hit?.surface || 'concrete';
    },
    reset, useSnapshotView,
    update() { i.render.post.wet = 0; },
  };
}

export { C1 };
