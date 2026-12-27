import '../rules/simulation.js';

export const MAX_REWIND_TICKS = 15;

// Metres from the actor's feet. Both player and bot traces use the same
// stance and expose the same hit group regardless of presentation.
(function (root) {
  const CZ = root.CZ = root.CZ || {};
  CZ.standingHitHeight = CZ.movement.standHeight;
  CZ.crouchingHitHeight = CZ.movement.crouchHeight;
  const groups = [
    ['head', 1.48, CZ.standingHitHeight, .18],
    ['chest', 1.02, 1.48, .29],
    ['stomach', .72, 1.02, .25],
    ['leg', .04, .72, .23],
  ];
  const scaleOf = actor => actor.hitboxScale ?? (actor.crouching ? CZ.crouchingHitHeight / CZ.standingHitHeight : 1);
  // Intersect the same stance volumes for projectiles, sight and occupied posts.
  CZ.firstBodyOnRay = function (origin, direction, limit, actors, ignoreId, ignoreHuman = false) {
    const {x, y, z} = direction;
    let closest = null;
    for (const actor of actors) {
      if (!actor.position || actor.rescued || !(actor.alive ?? actor.health > 0) ||
          (ignoreId != null && actor.id === ignoreId) || (ignoreHuman && actor.human)) continue;
      const p = actor.position, scale = scaleOf(actor);
      const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
      const lateral = dx*z - dz*x;
      if (lateral*lateral > .17*(x*x+z*z)) continue;
      for (const [part, lo, hi, radius] of groups) {
        const low = dy + lo*scale, high = dy + hi*scale;
        if ((!x && Math.abs(dx)>radius) || (!z && Math.abs(dz)>radius) || (!y && (low>0 || high<0))) continue;
        const ax = x ? (dx-radius)/x : -Infinity, bx = x ? (dx+radius)/x : Infinity;
        const az = z ? (dz-radius)/z : -Infinity, bz = z ? (dz+radius)/z : Infinity;
        const ay = y ? low/y : -Infinity, by = y ? high/y : Infinity;
        const enter = Math.max(Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz));
        const leave = Math.min(Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz));
        const dist = enter>=0 ? enter : leave;
        if (leave>=enter && dist>=0 && dist<=limit && (!closest || dist<closest.dist)) closest={actor,part,dist};
      }
    }
    return closest;
  };
  CZ.createRoundHitVolumes = function (T, getMatch) {
    let targets = [];
    let history, latest, windowTicks, shotTicks;
    function reset() {
      history = latest = shotTicks = undefined;
      const {players, objective} = getMatch().state;
      targets = players.concat(objective.hostages || []);
      for (const actor of players) {
        if (actor.human) continue;
        actor.crouchBlend = 0;
        actor.hitboxScale = 1;
      }
    }
    function update(dt) {
      const {players, objective} = getMatch().state;
      const delta = Math.min(1, Math.max(0, dt) / .1);
      for (const actor of players) {
        if (actor.human) continue;
        const working = objective.actor === actor.id;
        const kneeling = working && objective.stance ? objective.stance === 'kneeling' :
          actor.crouching || (working && objective.action === 'defuse');
        const progress = actor.crouchBlend || 0;
        actor.crouchBlend = actor.alive && kneeling ? Math.min(1, progress + delta) : Math.max(0, progress - delta);
        // The hull changes with the stance. Only the view and sprite ease.
        actor.hitboxScale = kneeling ? CZ.crouchingHitHeight / CZ.standingHitHeight : 1;
      }
    }
    function raycast(origin, direction, maxDistance = Infinity, ignoreId = null, bodies = targets) {
      const hit = CZ.firstBodyOnRay(origin, direction, maxDistance, bodies, ignoreId, ignoreId == null);
      if (hit) hit.point = new T.Vector3(origin.x+direction.x*hit.dist, origin.y+direction.y*hit.dist, origin.z+direction.z*hit.dist);
      return hit;
    }

    // The network host records only finished ticks, after stance updates and
    // separation. Reuse the ring's storage and never store mutable positions.
    function record(tick, maxTicks) {
      if (!Number.isSafeInteger(tick) || tick < 0 || !Number.isInteger(maxTicks) ||
          maxTicks < 1 || maxTicks > MAX_REWIND_TICKS) throw RangeError('Invalid hit history window');
      shotTicks = undefined;
      if (!history || maxTicks !== windowTicks || tick !== latest+1) history = new Array(maxTicks+1);
      windowTicks = maxTicks;
      latest = tick;
      const frame = history[tick % history.length] ??= [];
      for (let i=0; i<targets.length; i++) {
        const actor = targets[i], pose = frame[i] ??= {};
        pose.alive = !actor.rescued && (actor.alive ?? actor.health > 0);
        if (!pose.alive) continue;
        const {x,y,z} = actor.position;
        pose.x = x;
        pose.y = y;
        pose.z = z;
        pose.scale = scaleOf(actor);
      }
    }

    // The host supplies the render tick for each shooter independently. This
    // metadata never comes from the movement or weapon input object.
    function setShotTicks(ticks) { shotTicks = ticks; }
    function rewindShot(id) {
      const tick = shotTicks?.[id];
      if (!history || !Number.isFinite(tick) || tick < 0 || tick < latest-windowTicks || tick > latest) return;
      const from = history[Math.floor(tick) % history.length];
      const to = history[Math.ceil(tick) % history.length];
      if (!from || !to) return;
      const fraction = tick - Math.floor(tick);
      const lerp = (a,b) => a + (b-a)*fraction;
      const bodies = [];
      for (let i=0; i<targets.length; i++) {
        const actor = targets[i], a = from[i], b = to[i];
        if (actor.id === id || !a.alive || !b.alive) continue;
        bodies.push({
          id:actor.id, source:actor,
          position:{x:lerp(a.x,b.x),y:lerp(a.y,b.y),z:lerp(a.z,b.z)},
          hitboxScale:lerp(a.scale,b.scale),
          // A previous shooter or pellet may already have killed this actor.
          get alive() { return !actor.rescued && (actor.alive ?? actor.health > 0); },
        });
      }
      return {tick, raycast(origin,direction,limit) {
        const hit = raycast(origin,direction,limit,id,bodies);
        if (hit) hit.actor = hit.actor.source;
        return hit;
      }};
    }
    function sampleClear(observer,target,from,sample,direction,clearSegment) {
      const distance=sample.distanceTo(from);
      if (distance<1e-5) return false;
      direction.set((sample.x-from.x)/distance,(sample.y-from.y)/distance,(sample.z-from.z)/distance);
      const first=raycast(from,direction,distance+.005,observer.id);
      return first?.actor===target && clearSegment(from,sample);
    }
    function seesSample(observer,target,eyeHeight,clearSegment,point) {
      if (!point) return false;
      const a=observer.position, from=new T.Vector3(a.x,a.y+eyeHeight(observer),a.z);
      return sampleClear(observer,target,from,new T.Vector3(point.x,point.y,point.z),new T.Vector3(),clearSegment);
    }
    // Optical sight starts at the eyes. Return a point actually seen, which
    // may differ from both the actor's centre and what the muzzle can reach.
    function visiblePoint(observer, target, eyeHeight, clearSegment, inView) {
      if (!observer?.position || !target?.position || target.rescued ||
          !(target.alive ?? target.health > 0) || observer === target) return null;
      const a=observer.position, b=target.position, scale=target.hitboxScale ?? 1;
      const from=new T.Vector3(a.x,a.y+eyeHeight(observer),a.z);
      const dx=b.x-a.x, dz=b.z-a.z, flat=Math.hypot(dx,dz) || 1;
      const sample=new T.Vector3(), dir=new T.Vector3();
      function exposed(height, side=0) {
        sample.set(b.x+side*dz/flat,b.y+height*scale,b.z-side*dx/flat);
        return (!inView || inView(sample)) && sampleClear(observer,target,from,sample,dir,clearSegment);
      }
      return exposed(1.22) || exposed(1.62) || exposed(1.36,-.23) || exposed(1.36,.23) ||
        exposed(.52) ? sample : null;
    }
    return {reset, update, raycast, visiblePoint, seesSample, record, setShotTicks, rewindShot};
  };
})(globalThis);
