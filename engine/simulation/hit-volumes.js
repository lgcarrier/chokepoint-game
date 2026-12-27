import '../rules/simulation.js';

export const MAX_REWIND_TICKS = 15;

// Metres above the feet. The movement hull controls passage under obstacles.
// Operators bend their legs when kneeling but their head stays full size.
const standing = {top:CZ.movement.standHeight, head:1.48, chest:1.02, stomach:.72, leg:.04};
const crouched = {top:1.26, head:.91, chest:.64, stomach:.43, leg:.04};
const crouchScale = crouched.top / standing.top;
export const hitScale = kneeling => kneeling ? crouchScale : 1;
export function isKneeling(actor, objective) {
  if (objective?.actor != null && objective.actor === actor.id) {
    if (objective.stance) return objective.stance === 'kneeling';
    if (objective.action === 'defuse') return true;
  }
  return !!actor.crouching;
}
const scaleOf = actor => actor.hitboxScale ?? hitScale(actor.crouching);
export function hitBounds(actor) {
  return actor.rewoundBounds ?? (scaleOf(actor) < 1 ? crouched : standing);
}

const standingSight = {head:1.62, shoulder:1.36, chest:1.22, leg:.52};
export const crouchedSight = {head:1.10, shoulder:.86, chest:.78, leg:.32, crown:crouched.top-.02};
// Non-player probes (e.g. dropped items) can supply their own scale.
export const chestAimHeight = actor => scaleOf(actor) === crouchScale
  ? crouchedSight.chest : standingSight.chest * scaleOf(actor);

(function (root) {
  const CZ = root.CZ = root.CZ || {};
  CZ.standingHitHeight = standing.top;
  CZ.crouchingHitHeight = crouched.top;
  const groups = [
    ['head', 'top', .18],
    ['chest', 'head', .29],
    ['stomach', 'chest', .25],
    ['leg', 'stomach', .23],
  ];
  // Intersect the same stance volumes for projectiles, sight and occupied posts.
  CZ.firstBodyOnRay = function (origin, direction, limit, actors, ignoreId, ignoreHuman = false) {
    const {x, y, z} = direction;
    let closest = null;
    for (const actor of actors) {
      if (!actor.position || actor.rescued || !(actor.alive ?? actor.health > 0) ||
          (ignoreId != null && actor.id === ignoreId) || (ignoreHuman && actor.human)) continue;
      const p = actor.position;
      const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
      const lateral = dx*z - dz*x;
      if (lateral*lateral > .17*(x*x+z*z)) continue;
      const bounds = hitBounds(actor);
      for (const [part, above, radius] of groups) {
        const low = dy + bounds[part], high = dy + bounds[above];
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
        const kneeling = isKneeling(actor, objective);
        const progress = actor.crouchBlend || 0;
        actor.crouchBlend = actor.alive && kneeling ? Math.min(1, progress + delta) : Math.max(0, progress - delta);
        // The view eases independently of the discrete sprite and hit zones.
        actor.hitboxScale = hitScale(kneeling);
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
        pose.bounds = hitBounds(actor);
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
        // Interpolate each landmark once per shot, including for buckshot.
        const lo = a.bounds, hi = b.bounds;
        const rewoundBounds = lo === hi ? lo : {
          top:lerp(lo.top,hi.top), head:lerp(lo.head,hi.head), chest:lerp(lo.chest,hi.chest),
          stomach:lerp(lo.stomach,hi.stomach), leg:lerp(lo.leg,hi.leg),
        };
        bodies.push({
          id:actor.id, source:actor,
          position:{x:lerp(a.x,b.x),y:lerp(a.y,b.y),z:lerp(a.z,b.z)},
          rewoundBounds,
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
      const a=observer.position, b=target.position;
      const marks=hitBounds(target)===crouched ? crouchedSight : standingSight;
      const from=new T.Vector3(a.x,a.y+eyeHeight(observer),a.z);
      const dx=b.x-a.x, dz=b.z-a.z, flat=Math.hypot(dx,dz) || 1;
      const sample=new T.Vector3(), dir=new T.Vector3();
      function exposed(height, side=0) {
        sample.set(b.x+side*dz/flat,b.y+height,b.z-side*dx/flat);
        return (!inView || inView(sample)) && sampleClear(observer,target,from,sample,dir,clearSegment);
      }
      return exposed(marks.chest) || exposed(marks.head) ||
        exposed(marks.shoulder,-.23) || exposed(marks.shoulder,.23) || exposed(marks.leg) ||
        (marks.crown && exposed(marks.crown)) ? sample : null;
    }
    return {reset, update, raycast, visiblePoint, seesSample, record, setShotTicks, rewindShot};
  };
})(globalThis);
