import { VintageAssets } from './atlas.js';

// A visual visitor. Mr Whiskers reads the map's floors but never enters the
// match roster, collision world, enemy list, damage system or rescue logic.
function createWhiskersWalk(G, seed) {
  const {physics, THREE: T} = G;
  const position = new T.Vector3(), probe = new T.Vector3(), goal = new T.Vector3();
  const speed = .84, step = .18;
  const deck = G.practiceLayout?.bounds;
  let yaw = 0, remaining = 0, wait = 0, distance = 0, placed = false;
  // Choosing a route must not consume the match's random stream.
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function free(p) {
    if (!Number.isFinite(p.y)) return false;
    // The elevated practice dock extends beyond the harbour's ground-level
    // navigation grid. Its physical boxes still describe the entire deck.
    if (deck) {
      if (p.x < deck.min[0]+.3 || p.x > deck.max[0]-.3 ||
          p.z < deck.min[2]+.3 || p.z > deck.max[2]-.3 || p.y < deck.min[1]) return false;
    } else if (!physics.nav.isWalkable(p.x, p.z, p.y)) return false;
    if (physics.canStand) return physics.canStand(p, .64, .27);
    return !physics.boxes.some(({min, max, bulletOnly}) => !bulletOnly &&
      p.y + .01 < max.y && p.y + .64 > min.y && p.x + .27 > min.x &&
      p.x - .27 < max.x && p.z + .27 > min.z && p.z - .27 < max.z);
  }
  function advance(from, angle, length, to) {
    to.x = from.x + Math.sin(angle) * length;
    to.z = from.z + Math.cos(angle) * length;
    to.y = physics.groundHeight(to.x, to.z, from.y + .16);
    return Math.abs(to.y - from.y) <= .16 && free(to);
  }
  // Probe short straight walks on the current floor. Keep the longest usable
  // prefix in a tight corner and recheck each step as doors move.
  function choose(origin, heading, spawning) {
    let best = 0;
    const limit = spawning ? 9 : 2.8 + 3.2 * random();
    for (let i = 0; i < 12; ++i) {
      const angle = heading + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6;
      goal.copy(origin);
      let length = 0;
      while (length + step <= limit && advance(goal, angle, step, probe)) {
        goal.copy(probe);
        length += step;
      }
      if (length <= best || (!deck && !physics.nav.clearLine(origin, goal))) continue;
      best = length;
      yaw = angle;
      if (spawning) position.copy(goal);
      if (best >= limit * .72) break;
    }
    return best;
  }
  function reset() {
    placed = false;
    remaining = distance = wait = 0;
    const players = G.matchRounds?.state.players || [];
    const start = Math.floor(random() * players.length);
    const origins = players.map((_, i) => players[(start + i) % players.length].position);
    origins.push(G.level.playerStart?.pos);
    if (!players.length) for (const spawn of G.level.enemySpawns || []) {
      if (spawn.type !== 'air') origins.push(spawn.pos);
    }
    for (const p of origins) {
      if (!p) continue;
      const origin = new T.Vector3().copy(p);
      origin.y = physics.groundHeight(p.x, p.z, p.y + .35);
      if (!free(origin) || choose(origin, random() * 2 * Math.PI, true) < 1.5) continue;
      if (players.some(a => a.position && position.distanceToSquared(a.position) < 2.25)) continue;
      placed = true;
      yaw += Math.PI;
      wait = .6 + random() * 1.4;
      break;
    }
  }
  function tick(dt) {
    if (!placed || !(dt > 0)) return;
    wait -= dt;
    if (wait > 0) return;
    if (!remaining) {
      remaining = choose(position, yaw + (random() - .5) * 2.4, false);
      if (remaining < .5) { remaining = 0; wait = 1; return; }
    }
    const travel = Math.min(remaining, speed * dt);
    if (advance(position, yaw, travel, probe)) {
      position.copy(probe);
      distance += travel;
      remaining -= travel;
    } else {
      // A small lip between two route probes can stop the paws. Start the
      // next search facing back along the path we know was passable.
      yaw += Math.PI;
      remaining = 0;
    }
    if (!remaining) wait = 1.6 + 3.2 * random();
  }
  return {position, reset, tick, speed, get placed() { return placed; }, get yaw() { return yaw; },
    get distance() { return distance; }, get action() { return remaining ? 'walk' : wait < .5 ? 'follow' : 'idle'; }};
}

async function installVintageWhiskers(G) {
  const T = G.THREE;
  const atlas = await VintageAssets.loadVintageNPC(T, 'mr_whiskers', AbortSignal.timeout?.(15000));
  const grid = atlas.frames, surface = VintageAssets.createActorSurface(T);
  const plane = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: surface.texture, alphaTest: .46, toneMapped: false
  }));
  plane.scale.set(grid.worldWidth, grid.worldHeight, 1);
  plane.position.y = (grid.footY - .5) * grid.worldHeight;
  // Soft contact shadow beneath the paws, independent of the billboard yaw.
  const pixels = new Uint8Array(24 * 24 * 4);
  for (let i = 0; i < 24 * 24; ++i) {
    const radius = Math.hypot(i % 24 - 11.5, Math.floor(i / 24) - 11.5) / 12;
    pixels[i * 4 + 3] = 172 * Math.max(0, 1 - radius);
  }
  const shadowMap = new T.DataTexture(pixels, 24, 24);
  shadowMap.magFilter = T.LinearFilter;
  shadowMap.needsUpdate = true;
  const shadow = new T.Mesh(new T.PlaneGeometry(.42, .64), new T.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false, toneMapped: false
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .012;
  const root = new T.Group();
  root.name = 'Mr Whiskers';
  root.visible = false;
  root.add(plane, shadow);
  G.scene.add(root);
  let seed = Number(new URLSearchParams(location.search).get('seed')) || Date.now();
  const salt = G.level?.visitorSalt ?? Array.from(location.pathname, c=>c.charCodeAt(0));
  for (const c of salt) seed = Math.imul(seed ^ c, 16777619);
  const walk = createWhiskersWalk(G, seed);
  const eye = new T.Vector3(), light = new T.Vector3(), sun = new T.Vector3(.48, .73, .49).normalize();
  let state, round, row = -1, column = -1, age = 0, lastLight = -1;
  function update(dt) {
    if (G.game.state !== 'playing' || document.hidden) {
      if (G.game.state === 'title') { root.visible = false; round = undefined; }
      return;
    }
    const current = G.matchRounds?.state;
    if (state !== current || round !== (current?.round ?? 0)) {
      state = current;
      round = current?.round ?? 0;
      walk.reset();
      age = 0;
      lastLight = -1;
    }
    const seconds = Math.min(.1, Math.max(0, dt));
    walk.tick(seconds);
    root.visible = walk.placed;
    if (!root.visible) return;
    age += seconds;
    root.position.copy(walk.position);
    G.camera.getWorldPosition(eye);
    const facing = Math.atan2(eye.x - root.position.x, eye.z - root.position.z);
    root.rotation.y = walk.yaw;
    plane.rotation.y = facing - walk.yaw;
    const direction = T.MathUtils.euclideanModulo(Math.round(plane.rotation.y * grid.directions / (2 * Math.PI)), grid.directions);
    const clip = grid.actions[walk.action];
    const time = walk.action === 'walk' ? walk.distance / walk.speed : age;
    const next = clip.row + Math.floor(time * clip.fps) % clip.count;
    if (next !== row || direction !== column) {
      VintageAssets.applyActorFrame(plane, atlas, next, direction, surface);
      row = next;
      column = direction;
    }
    if (walk.distance - lastLight >= .5) {
      light.copy(root.position);
      light.y += .34;
      const shaded = G.physics.raycast(light, G.render?.sunDir || sun, 35);
      plane.material.color.setScalar((shaded ? .68 : 1) * (G.level.spriteDaylightAt?.(light) ?? 1));
      lastLight = walk.distance;
    }
  }
  return {root, walk, update};
}

export { installVintageWhiskers };
