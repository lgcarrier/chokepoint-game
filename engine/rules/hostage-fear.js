import { hostageBlocker, hostageSpacing } from '../bots/rescue.js';

// A discharge can contain pellets and several segments after penetration.
// Test only the unobstructed portions, including the exposed side of impacts.
function nearMiss(h, {from, to}, clear) {
  const p = h.position, dx = to.x-from.x, dz = to.z-from.z, dy = to.y-from.y;
  const length2 = dx*dx+dz*dz+dy*dy;
  const t = ((p.x-from.x)*dx+(p.z-from.z)*dz+(p.y+1-from.y)*dy)/length2;
  if (!(t > 0)) return false; // Includes a muzzle pointing away from a follower.
  const k = Math.min(1,t);
  const q = {x:from.x+k*dx, y:from.y+k*dy, z:from.z+k*dz};
  const height = q.y-p.y;
  if (height < 0 || height > 2.1 || Math.hypot(q.x-p.x,q.z-p.z)>1) return false;
  // Start just inside the resolved segment so a ray ending on a thin wall
  // cannot frighten a civilian behind that wall.
  const back = Math.min(k,.04/Math.sqrt(length2));
  return clear({x:q.x-dx*back,y:q.y-dy*back,z:q.z-dz*back},p,0,Math.min(1.5,Math.max(.45,height)));
}

export function createHostageFear(match, hostages, motion) {
  const {hooks = {}, state} = match;
  const clear = hooks.hostageSight ?? hooks.lineOfSight ?? (() => true);
  const memory = new Map(hostages.map(h=>[h,{}]));

  function findCover(h, from, to) {
    const p = h.position;
    if (!hooks.hostageWalk || !clear(from,p,0,1)) return;
    const dx = to.x-from.x, dz = to.z-from.z;
    const side = a => (a.x-from.x)*dz-(a.z-from.z)*dx;
    // Search only on entering cover. Prefer the closest sheltered spot,
    // testing both shoulders first. Never send two people to the same spot.
    const heading = Math.atan2(dx,dz);
    for (const distance of [.75,1.35,2]) {
      for (const offset of [4,-4,3,-3,5,-5,2,-2,6,-6,1,-1,0,7,-7,8]) {
        const angle = heading+offset*Math.PI/8;
        const q = {x:p.x+distance*Math.sin(angle),y:p.y,z:p.z+distance*Math.cos(angle)};
        if (side(p)*side(q)<0 || clear(from,q,0,1.05) || !hooks.hostageWalk(p,q) ||
            hostageBlocker(hostages,h,p,q)) continue;
        if (hostages.some(other => {
          const target = memory.get(other).target;
          return target && CZ.distance(target,q)<hostageSpacing;
        }) || state.players.some(a => a.alive && CZ.distance(a.position,q)<.75)) continue;
        return q;
      }
    }
  }

  function frighten(h, from, to, hit) {
    const m = memory.get(h);
    if (h.rescued || h.health <= 0 || h.fear === 'panic' || m.grace > 1e-8) return;
    const sustained = hit || m.recent > 1e-8;
    m.recent = 2;
    if (h.fear === 'cover') return;
    if (!h.leader || !sustained) {
      h.fear = 'flinch';
      m.flinch = .45;
      return;
    }
    h.fear = 'cover';
    m.separated = 0;
    m.target = from && findCover(h,from,to ?? h.position);
    if (m.target) h.cower = 0;
  }

  function gunfire(_shooter, segments) {
    if (state.phase !== 'live') return;
    for (const h of hostages) {
      if (h.rescued || h.health <= 0 || h.fear === 'panic') continue;
      const shot = segments.find(s => nearMiss(h,s,clear));
      if (shot) frighten(h,shot.from,shot.to,false);
    }
  }

  function hit(h, attacker, origin) {
    const p = match.getPlayer(attacker)?.position;
    frighten(h,origin ?? (p && {...p,y:p.y+1.4}),null,true);
  }

  function reset(h, grace = 0) {
    memory.set(h,{grace});
    h.fear = h.fearLeader = null;
    h.cower = 0;
    h.actor = null;
    h.progress = 0;
  }

  function update(h, leader, dt) {
    const m = memory.get(h);
    if (m.grace > 0) m.grace -= dt;
    if (m.recent > 0) m.recent -= dt;
    if (h.fear === 'flinch' && (m.flinch -= dt)<=1e-8) {
      h.fear = null;
      h.cower = 0;
    }
    if (h.fear === 'cover' && leader) {
      const apart = CZ.distance(leader.position,h.position)>6 &&
        hooks.lineOfSight && !hooks.lineOfSight(leader.position,h.position);
      m.separated = apart ? m.separated+dt : 0;
      if (m.separated >= 3-1e-8) {
        h.fear = 'panic';
        h.fearLeader = h.leader;
        h.leader = null;
        h.actor = null;
        h.progress = 0;
        m.target = null;
      } else if (!apart && m.recent <= 1e-8) {
        reset(h);
        return;
      } else if (m.target) {
        const {x,z} = m.target;
        if (CZ.distance(m.target,h.position)>.05 && motion.step(h,x,z,dt,3.6)) return;
        m.target = null;
      }
    }
    if (h.fear === 'cover' && !leader) reset(h);
    if (h.fear === 'cover' || h.fear === 'panic') h.cower = Math.min(1,h.cower+dt/.25);
  }
  // Dip, then rise through the hands-up pose without halting the escort.
  function flinch(h) {
    const left = memory.get(h).flinch;
    h.cower = Math.min(1, (.45-left)/.12, left/.15);
  }
  return {gunfire, hit, reset, update, flinch};
}
