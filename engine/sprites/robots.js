export async function installVintageRobots(G) {
  const T = G.THREE;
  const { atlas, sheet: sheetURL } = G.level.robots;
  const root = new T.Group();
  root.name = 'Vintage mission robots';
  root.userData.flashbangActor = true;
  G.scene.add(root);
  const sheets = new Map(),
    records = new Map();
  const loader = new T.TextureLoader();
  const rotation = new T.Matrix4(),
    inverse = new T.Quaternion(),
    eye = new T.Vector3();
  const up = new T.Vector3(),
    center = new T.Vector3(),
    direction = new T.Vector3(),
    right = new T.Vector3();
  const diagnostics = { ready: false, errors: [], active: 0, directions: atlas.directions };
  let disposed = false;
  function request(sheet) {
    let entry = sheets.get(sheet.file);
    if (entry && (!entry.failedAt || performance.now() - entry.failedAt < 30000)) return entry;
    entry = { texture: null, lastUsed: performance.now(), failedAt: 0 };
    sheets.set(sheet.file, entry);
    entry.loading = loader
      .loadAsync(sheetURL(sheet.file))
      .then((texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = T.SRGBColorSpace;
        // Tightly packed cells have explicit transparent gutters. Avoid filtering
        // adjacent cells together at long range through atlas-wide mip levels.
        texture.minFilter = T.LinearFilter;
        texture.magFilter = T.LinearFilter;
        texture.generateMipmaps = false;
        entry.texture = texture;
      })
      .catch((error) => {
        entry.failedAt = performance.now();
        diagnostics.errors.push('Could not load ' + sheet.file + ': ' + error.message);
      });
    return entry;
  }
  // Choose common play elevations first. A sudden angle change can continue
  // using the closest resident sheet while its more accurate view streams in.
  const hound = atlas.types.hound,
    gull = atlas.types.gull;
  await Promise.all([
    request(hound.sheets[hound.elevations.indexOf(0)]).loading,
    request(gull.sheets[gull.elevations.indexOf(-48)]).loading,
  ]);
  diagnostics.ready = diagnostics.errors.length === 0;
  const worldUp = new T.Vector3(0, 1, 0);
  const lightPosition = new T.Vector3(),
    lightDirection = new T.Vector3();
  let keyLight;
  G.scene.traverse((node) => {
    if (node.isDirectionalLight && (!keyLight || node.intensity > keyLight.intensity)) keyLight = node;
  });
  function shade(record) {
    if (record.lastProbe && record.lastProbe.distanceToSquared(center) < 0.36) return;
    if (!record.lastProbe) record.lastProbe = new T.Vector3();
    record.lastProbe.copy(center);
    const inside = (G.level?.interiorBoxes || []).some(
      ({ min, max }) =>
        center.x > min.x &&
        center.x < max.x &&
        center.y > min.y &&
        center.y < max.y &&
        center.z > min.z &&
        center.z < max.z,
    );
    let occluded = false;
    if (keyLight && !inside) {
      keyLight.getWorldPosition(lightPosition);
      keyLight.target.getWorldPosition(lightDirection);
      lightDirection.subVectors(lightPosition, lightDirection).normalize();
      occluded = !!G.physics.raycast(center, lightDirection, 40);
    }
    const value = (inside ? 0.55 : occluded ? 0.73 : 1) * (G.level?.spriteDaylightAt?.(center) ?? 1);
    record.plane.material.color.setRGB(value, value, inside ? value * 1.04 : value);
  }
  function register(enemy) {
    const material = new T.MeshBasicMaterial({ alphaTest: 0.36, side: T.DoubleSide, toneMapped: false });
    const plane = new T.Mesh(new T.PlaneGeometry(1, 1), material);
    plane.name = 'Vintage ' + enemy.type;
    plane.castShadow = true;
    plane.visible = false;
    root.add(plane);
    return { enemy, plane, lastSheet: null, lastFrame: -1, seen: false };
  }
  function restore(record) {
    record.plane.removeFromParent();
    record.plane.geometry.dispose();
    record.plane.material.dispose();
  }
  function pose(enemy) {
    if (enemy.type === 'gull') {
      if (!enemy.alive && enemy.lostRotor >= 0) return 4 + enemy.lostRotor;
      const spin = enemy.rig.bones.rotor0.rotation.y;
      return ((Math.floor(spin / (Math.PI / 8)) % 4) + 4) % 4;
    }
    if (!enemy.alive) return enemy.dieT < 0.22 ? 6 : 7;
    if (enemy.crouch > 0.06 || enemy.es === 'tele' || enemy.es === 'wind') return 5;
    if (enemy.speed > 0.16) {
      const pair = enemy.sw >= 0 ? enemy.sw : enemy.lastPair;
      return 1 + 2 * pair + (enemy.sw >= 0 && enemy.swT < 0.5 ? 0 : 1);
    }
    return 0;
  }
  function nearest(plan, elevation) {
    let index = 0;
    for (let i = 1; i < plan.elevations.length; i++)
      if (Math.abs(plan.elevations[i] - elevation) < Math.abs(plan.elevations[index] - elevation)) index = i;
    return index;
  }
  function draw(record) {
    const { enemy, plane } = record,
      plan = atlas.types[enemy.type],
      group = enemy.rig.group;
    center
      .set(0, plan.center + (enemy.type === 'gull' ? enemy.rig.bones.body.position.y : 0), 0)
      .applyQuaternion(group.quaternion)
      .add(enemy.pos);
    shade(record);
    inverse.copy(group.quaternion).invert();
    direction.copy(eye).sub(center).normalize().applyQuaternion(inverse);
    const elevation = (Math.asin(Math.max(-1, Math.min(1, direction.y))) * 180) / Math.PI;
    let index = nearest(plan, elevation);
    if (!request(plan.sheets[index]).texture) {
      let distance = Infinity,
        best = -1;
      for (let i = 0; i < plan.sheets.length; i++) {
        if (!sheets.get(plan.sheets[i].file)?.texture) continue;
        const d = Math.abs(plan.elevations[i] - elevation);
        if (d < distance) {
          distance = d;
          best = i;
        }
      }
      if (best < 0) return;
      index = best;
    }
    const sheet = plan.sheets[index],
      entry = sheets.get(sheet.file);
    entry.lastUsed = performance.now();
    const facing = Math.round((Math.atan2(direction.x, direction.z) * atlas.directions) / (2 * Math.PI));
    const poseIndex = pose(enemy);
    const frame = poseIndex * atlas.directions + ((facing + atlas.directions) % atlas.directions);
    const [sx, sy, w, h, x, y] = sheet.frames[frame];
    if (record.lastSheet !== sheet || record.lastFrame !== frame) {
      const uv = plane.geometry.attributes.uv;
      const u0 = (sx + 0.5) / sheet.width,
        u1 = (sx + w - 0.5) / sheet.width;
      const v0 = 1 - (sy + h - 0.5) / sheet.height,
        v1 = 1 - (sy + 0.5) / sheet.height;
      uv.setXY(0, u0, v1);
      uv.setXY(1, u1, v1);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u1, v0);
      uv.needsUpdate = true;
      if (!plane.material.map) plane.material.needsUpdate = true;
      plane.material.map = entry.texture;
      record.lastSheet = sheet;
      record.lastFrame = frame;
      plane.scale.set((w * plan.span) / atlas.cell, (h * plan.span) / atlas.cell, 1);
    }
    up.copy(worldUp).applyQuaternion(group.quaternion);
    rotation.lookAt(eye, center, up);
    plane.quaternion.setFromRotationMatrix(rotation);
    right.setFromMatrixColumn(rotation, 0);
    up.setFromMatrixColumn(rotation, 1);
    plane.position
      .copy(center)
      .addScaledVector(right, ((x + w / 2) / atlas.cell - 0.5) * plan.span)
      .addScaledVector(up, (0.5 - (y + h / 2) / atlas.cell) * plan.span);
    plane.visible = group.visible;
    plane.userData.robotId = enemy.id;
    plane.userData.pose = plan.poses[poseIndex];
    plane.userData.elevation = plan.elevations[index];
    plane.userData.direction = (facing + atlas.directions) % atlas.directions;
  }
  function update() {
    if (disposed) return;
    G.camera.getWorldPosition(eye);
    for (const record of records.values()) record.seen = false;
    for (const enemy of G.enemies.list) {
      if (!enemy.active || !atlas.types[enemy.type] || !enemy.rig) continue;
      if (!records.has(enemy)) records.set(enemy, register(enemy));
      const record = records.get(enemy);
      record.seen = true;
      draw(record);
    }
    for (const [enemy, record] of records)
      if (!record.seen) {
        restore(record);
        records.delete(enemy);
      }
    diagnostics.active = records.size;
    // The four common and recently used views fit in memory during combat.
    // Expire unused elevations without touching a texture still on screen.
    const now = performance.now();
    if (sheets.size > 4)
      for (const [file, entry] of sheets) {
        if (entry.texture && now - entry.lastUsed > 12000) {
          entry.texture.dispose();
          sheets.delete(file);
        }
      }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const record of records.values()) restore(record);
    records.clear();
    for (const entry of sheets.values()) entry.texture?.dispose();
    sheets.clear();
    root.removeFromParent();
  }
  return { update, dispose, diagnostics, root };
}
