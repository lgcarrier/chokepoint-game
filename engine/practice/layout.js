// Build after the level and its horizon, before baking the shared physics.
// Surfaces and exercise markers use the same dimensions as the colliders.
export function addPracticeLayout(G, data) {
  const {
    floor: FLOOR,
    bounds: [xMin, xMax, zMin, zMax],
    parts,
    checkpoints,
    targets,
    courseSpawn,
    rangeSpawn,
    cinematicPath,
  } = data;
  const T = G.THREE,
    group = new T.Group(),
    colliders = [],
    owned = [],
    pads = [];
  const bounds = G.physics.bounds;
  if (bounds?.min && bounds?.max) {
    bounds.min.x = Math.min(bounds.min.x, xMin);
    bounds.min.z = Math.min(bounds.min.z, zMin);
    bounds.max.x = Math.max(bounds.max.x, xMax);
    bounds.max.z = Math.max(bounds.max.z, zMax);
  }
  group.name = 'Training platform';
  G.scene.add(group);
  const makeMaterial = (color, extra = {}) => {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, ...extra });
    owned.push(m);
    return m;
  };
  const deck = makeMaterial('#555955'),
    edge = makeMaterial('#dbb04e'),
    dark = makeMaterial('#222d30'),
    bright = makeMaterial('#e9ddba'),
    orange = makeMaterial('#df7043'),
    steel = makeMaterial('#65757a', { metalness: 0.62, roughness: 0.48 });
  const cube = new T.BoxGeometry(1, 1, 1);
  owned.push(cube);
  function box(id, min, max, material, collision = true, surface = 'concrete') {
    const size = max.map((v, i) => v - min[i]),
      mesh = new T.Mesh(cube, material);
    mesh.name = id;
    mesh.position.set(...min.map((v, i) => (v + max[i]) / 2));
    mesh.scale.set(...size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collision) colliders.push(G.physics.addBox(min, max, { surface, tag: 'practice-' + id, noNav: true }));
    return mesh;
  }
  function sign(text, x, y, z, w = 4, h = 0.8) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#17272a';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#d9bd71';
    ctx.lineWidth = 9;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = '#f4f1df';
    ctx.font = 'bold 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 100, 950);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    owned.push(texture);
    const mat = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide });
    owned.push(mat);
    const geo = new T.PlaneGeometry(w, h);
    owned.push(geo);
    const plane = new T.Mesh(geo, mat);
    plane.position.set(x, y, z);
    group.add(plane);
    const bottom = y - h / 2;
    if (bottom > FLOOR + 0.08)
      for (const dx of [-w * 0.44, w * 0.44])
        box('sign-post', [x + dx - 0.035, FLOOR, z - 0.035], [x + dx + 0.035, bottom, z + 0.035], steel, false);
    return plane;
  }
  // The distant skyline is instanced and extends through the training deck.
  // Suppress only instances intersecting its occupied volume, preserving the
  // rest of the original harbour backdrop and restoring them on disposal.
  const hiddenInstances = [],
    clippedSkyline = [];
  const skyline = G.scene.getObjectByName('skyline');
  if (skyline) {
    G.scene.updateMatrixWorld(true);
    const trainingBox = new T.Box3(
      new T.Vector3(xMin - 0.5, FLOOR - 1, zMin - 0.5),
      new T.Vector3(xMax + 0.5, FLOOR + 9, zMax + 0.5),
    );
    skyline.traverse((object) => {
      if (object.isMesh && !object.isInstancedMesh && object.geometry?.attributes?.position) {
        const original = object.geometry,
          position = original.attributes.position,
          index = original.index;
        const length = index?.count ?? position.count,
          indices = [],
          groups = [];
        const originalGroups = original.groups.length
          ? original.groups
          : [{ start: 0, count: length, materialIndex: 0 }];
        const a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3(),
          triangle = new T.Box3();
        let removed = 0;
        for (const segment of originalGroups) {
          const begin = indices.length,
            end = Math.min(length, segment.start + segment.count);
          for (let j = segment.start; j + 2 < end; j += 3) {
            const ia = index ? index.getX(j) : j,
              ib = index ? index.getX(j + 1) : j + 1,
              ic = index ? index.getX(j + 2) : j + 2;
            a.fromBufferAttribute(position, ia).applyMatrix4(object.matrixWorld);
            b.fromBufferAttribute(position, ib).applyMatrix4(object.matrixWorld);
            c.fromBufferAttribute(position, ic).applyMatrix4(object.matrixWorld);
            triangle.setFromPoints([a, b, c]);
            if (triangle.intersectsBox(trainingBox)) {
              removed++;
              continue;
            }
            indices.push(ia, ib, ic);
          }
          if (indices.length > begin)
            groups.push({ start: begin, count: indices.length - begin, materialIndex: segment.materialIndex });
        }
        if (removed) {
          const geometry = original.clone();
          geometry.setIndex(indices);
          geometry.clearGroups();
          for (const g of groups) geometry.addGroup(g.start, g.count, g.materialIndex);
          object.geometry = geometry;
          clippedSkyline.push({ object, original, geometry, removed });
        }
        return;
      }
      if (!object.isInstancedMesh || !object.geometry) return;
      object.geometry.computeBoundingBox();
      if (!object.geometry.boundingBox) return;
      const local = new T.Matrix4(),
        world = new T.Matrix4();
      for (let index = 0; index < object.count; index++) {
        object.getMatrixAt(index, local);
        world.multiplyMatrices(object.matrixWorld, local);
        const box = object.geometry.boundingBox.clone().applyMatrix4(world);
        if (!box.intersectsBox(trainingBox)) continue;
        hiddenInstances.push({ object, index, matrix: local.clone() });
        object.setMatrixAt(index, new T.Matrix4().makeScale(0, 0, 0));
      }
      object.instanceMatrix.needsUpdate = true;
    });
  }

  const finishes = { deck, edge, dark, bright, orange, steel };
  const stepBlocks = [];
  for (const part of parts) {
    if (part.kind === 'box') {
      const { id, min, max, finish, surface, step } = part;
      box(id, min, max, finishes[finish], surface !== null, surface);
      if (step) stepBlocks.push({ id, side: step, min, max });
      continue;
    }
    if (part.kind === 'sign') {
      sign(part.text, ...part.position, part.width, part.height);
      continue;
    }
    const { material: id, fr, en, color, x, z } = part,
      i = pads.length;
    const min = [x - 2, FLOOR, z - 2],
      max = [x + 2, FLOOR + 0.08, z + 2];
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const paint = canvas.getContext('2d');
    paint.fillStyle = color;
    paint.fillRect(0, 0, 256, 256);
    // Deterministic, repeated marks provide readable tactile material character.
    let seed = 1471 + i * 2971;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    if (['wood', 'vent', 'metal', 'asphalt', 'grate', 'ladder'].includes(id)) {
      paint.strokeStyle = ['grate', 'ladder'].includes(id) ? '#c1c8b7' : '#313a3a';
      paint.lineWidth = id === 'ladder' ? 8 : 3;
      for (let k = 0; k < 9; k++) {
        paint.beginPath();
        paint.moveTo(k * 32, 0);
        paint.lineTo(k * 32, 256);
        paint.stroke();
      }
      if (id === 'grate')
        for (let k = 0; k < 9; k++) {
          paint.beginPath();
          paint.moveTo(0, k * 32);
          paint.lineTo(256, k * 32);
          paint.stroke();
        }
    } else if (['stone', 'gravel', 'dirt', 'sand', 'snow'].includes(id)) {
      for (let k = 0; k < 280; k++) {
        paint.fillStyle = k % 2 ? 'rgba(245,235,205,.20)' : 'rgba(20,25,26,.19)';
        const d = id === 'sand' ? 1.7 : id === 'snow' ? 2.6 : 4;
        paint.fillRect(random() * 256, random() * 256, d * (0.3 + random()), d * (0.3 + random()));
      }
      if (id === 'stone') {
        paint.strokeStyle = '#666f6c';
        paint.lineWidth = 4;
        for (let k = 0; k < 5; k++) {
          paint.beginPath();
          paint.moveTo(0, k * 64);
          paint.lineTo(256, k * 64);
          paint.stroke();
        }
      }
    } else if (id === 'water' || id === 'water_deep') {
      paint.strokeStyle = 'rgba(225,247,245,.45)';
      paint.lineWidth = 3;
      for (let k = 0; k < 14; k++) {
        paint.beginPath();
        const y = random() * 256;
        paint.moveTo(random() * 170, y);
        paint.lineTo(80 + random() * 170, y);
        paint.stroke();
      }
    } else if (id === 'glass') {
      paint.strokeStyle = 'rgba(225,255,255,.65)';
      paint.lineWidth = 6;
      paint.beginPath();
      paint.moveTo(20, 230);
      paint.lineTo(230, 20);
      paint.stroke();
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(2, 2);
    owned.push(texture);
    const mat = makeMaterial('#ffffff', {
      map: texture,
      metalness: ['metal', 'vent', 'ladder', 'grate'].includes(id) ? 0.55 : 0.02,
      roughness: id === 'glass' ? 0.2 : 0.8,
      transparent: id === 'glass',
      opacity: id === 'glass' ? 0.78 : 1,
    });
    box('surface-' + id, min, max, mat, true, id);
    if (id === 'water' || id === 'water_deep') {
      const depth = id === 'water' ? 0.12 : 0.8,
        water = makeMaterial(id === 'water' ? '#65b8c3' : '#438ca3', {
          transparent: true,
          opacity: 0.48,
          roughness: 0.2,
          metalness: 0.12,
          depthWrite: false,
        });
      box(
        'water-volume-' + id,
        [x - 1.94, FLOOR + 0.08, z - 1.94],
        [x + 1.94, FLOOR + 0.08 + depth, z + 1.94],
        water,
        false,
      );
    }
    sign(fr + '  /  ' + en, x, FLOOR + 1.36, z - 2.3, 3.7, 0.58);
    pads.push({
      id,
      material: id,
      min,
      max,
      top: max[1],
      waterDepth: id === 'water' ? 0.12 : id === 'water_deep' ? 0.8 : 0,
    });
  }
  function audioMaterialAt(p) {
    if (!p || !Number.isFinite(p.x + p.y + p.z)) return null;
    const pad = pads.find(
      (a) => p.x >= a.min[0] && p.x <= a.max[0] && p.z >= a.min[2] && p.z <= a.max[2] && Math.abs(p.y - a.top) < 0.2,
    );
    return pad?.material ?? null;
  }

  const layout = {
    root: group,
    bounds: { min: [xMin, FLOOR, zMin], max: [xMax, FLOOR + 4, zMax] },
    spawn: { pos: courseSpawn.position, yaw: courseSpawn.yaw },
    courseSpawn,
    rangeSpawn,
    surfaces: pads,
    checkpoints,
    stepBlocks,
    targets,
    audioMaterialAt,
    cinematicPath,
    diagnostics() {
      return {
        hiddenSkylineInstances: hiddenInstances.length,
        clippedSkylineTriangles: clippedSkyline.reduce((n, x) => n + x.removed, 0),
        pads: pads.map((p) => ({ id: p.id, min: p.min, max: p.max, waterDepth: p.waterDepth })),
        colliders: colliders.length,
        checkpoints: checkpoints.length,
        targets: targets.length,
      };
    },
    dispose() {
      for (const { object, original, geometry } of clippedSkyline) {
        object.geometry = original;
        geometry.dispose();
      }
      for (const { object, index, matrix } of hiddenInstances) {
        object.setMatrixAt(index, matrix);
        object.instanceMatrix.needsUpdate = true;
      }
      for (const c of colliders) G.physics.removeBox?.(c);
      group.removeFromParent();
      for (const item of owned) item.dispose?.();
    },
  };

  G.level.playerStart = { pos: new T.Vector3(...courseSpawn.position), yaw: courseSpawn.yaw };
  G.level.objectives = [];
  G.level.enemySpawns = [];
  G.level.extraction = null;
  G.level.cinematicPath = cinematicPath;
  G.practiceLayout = layout;
  return layout;
}
