import { crouchedSight } from '../../../engine/simulation/hit-volumes.js';

// The caller supplies one bot's copied visual observation. Each accepted
// destination still goes through the normal round mover and stance controller.
function createNocturneCoverBots(G, nav) {
  const physics = G.physics, Vector = G.THREE.Vector3;
  const positions = G.level.layout.props.filter(p =>
    p.kind === 'stall' || p.kind === 'street-cover' && p.size[1] >= .85
  ).map(p => {
    const cart = p.asset === 'village-produce-cart';
    const [px,y,pz] = p.position, cosine = Math.cos(p.yaw), sine = Math.sin(p.yaw);
    // The handcart's long handles offset its bounding-box pivot. Approach
    // the cargo and axle, where the fitted physical parts can actually help.
    const offset = cart ? -.19 * p.size[2] : 0;
    const halfWidth = p.size[0] / 2, halfDepth = p.size[2] * (cart ? .30 : .50);
    return {id:p.id, x:px+sine*offset, y, z:pz+cosine*offset, sine, cosine,
      halfWidth, halfDepth, cart, peekable:cart || p.kind==='stall'};
  });
  const decisions = new Map(), retry = new Map();
  let nextQuery = 0;
  const flat = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
  const copy = p => ({x:p.x, y:p.y, z:p.z});
  const vector = p => new Vector(p.x,p.y,p.z);
  const observedEye = sight => ({x:sight.position.x,y:sight.position.y+(sight.aimHeight ?? 1.22),z:sight.position.z});
  function cancel(bot) { decisions.delete(bot.id); }
  function reset() { decisions.clear(); retry.clear(); nextQuery = 0; }

  function sheltered(p, cover, eye) {
    const dx = eye.x-p.x, dz = eye.z-p.z, distance = Math.hypot(dx,dz);
    if (distance < 2) return false;
    // A single spoke can block one ray. Check the crouched head and both sides of the chest.
    for (const [height,side] of [[crouchedSight.crown,0],[crouchedSight.chest,-.13],[crouchedSight.chest,.13]]) {
      const origin = new Vector(p.x-side*dz/distance,p.y+height,p.z+side*dx/distance);
      const direction = vector(eye).sub(origin), length = direction.length();
      const hit = physics.raycast(origin,direction.multiplyScalar(1/length),Math.min(length,4));
      if (!hit) return false;
      if (hit.box) {
        if (!hit.box.tag?.startsWith(cover.id+'-')) return false;
      } else {
        // Iron rims and spokes use the native triangle solver, which has no
        // box tag. Accept only faces inside the model around its load bed.
        const x=hit.point.x-cover.x, z=hit.point.z-cover.z;
        if (!cover.cart || Math.abs(cover.cosine*x-cover.sine*z)>cover.halfWidth+.08 ||
            Math.abs(cover.sine*x+cover.cosine*z)>cover.halfDepth+.08 ||
            Math.abs(hit.point.y-cover.y-.5)>.57) return false;
      }
    }
    return true;
  }

  function find(bot, eye, nearby, random, now) {
    const side = random()<.5 ? -1 : 1;
    let pathQueries = 0;
    for (const {cover} of nearby.slice(0,3)) {
      const dx=cover.x-eye.x, dz=cover.z-eye.z, distance=Math.hypot(dx,dz);
      if (distance<2) continue;
      const nx=dx/distance, nz=dz/distance;
      const localX=nx*cover.cosine-nz*cover.sine, localZ=nx*cover.sine+nz*cover.cosine;
      const edge=Math.min(cover.halfWidth/Math.abs(localX),cover.halfDepth/Math.abs(localZ));
      for (const tangent of [0,.34*side,-.34*side]) {
        const x=cover.x+nx*(edge+.60)-nz*tangent, z=cover.z+nz*(edge+.60)+nx*tangent;
        const y=physics.groundHeight(x,z,cover.y+.35);
        const p={x,y,z};
        if (Math.abs(y-cover.y)>.44 || !physics.canStand(vector(p),1.83,.37)) continue;
        if ([...decisions.values()].some(d=>d.team===bot.team && now<d.until &&
            Math.abs(d.position.y-y)<.75 && flat(d.position,p)<1.15)) continue;
        if (!sheltered(p,cover,eye)) continue;
        const direct=flat(bot.position,p);
        if (direct>8.5) continue;
        let length=direct;
        if (!nav.directWalk(bot.position,p)) {
          if (pathQueries++>=2) continue;
          const route=nav.estimate(bot.position,p,{profile:'fast'});
          if (!route.reachable || route.distance>Math.min(11,direct*1.9+1)) continue;
          length=route.distance;
        }
        return {cover,position:p,length};
      }
    }
    return null;
  }

  function decide({bot,sight,goal,priority,now,random,navStatus}) {
    if (priority || bot.alive===false || bot.weapon==='combat_knife' || goal?.mustAdvance ||
        goal?.navigation?.urgent || goal?.role==='escort' || goal?.role==='contest-site' ||
        goal?.interact && goal.position && flat(bot.position,goal.position)<3) {
      cancel(bot);
      return null;
    }
    const fresh=sight?.position && now-sight.seenAt<=.30 && now>=sight.seenAt;
    let action=decisions.get(bot.id);
    if (action) {
      const failed=navStatus?.state==='failed' && navStatus.target && flat(navStatus.target,action.position)<.55;
      const moved=fresh && flat(sight.position,action.lookAt);
      if (now>=action.until || failed || fresh && (sight.id!==action.enemyId || moved>2.8)) {
        cancel(bot);
        return null;
      }
      if (fresh && now>=action.recheckAt && (moved>.65 || Math.abs(sight.position.y-action.lookAt.y)>.55)) {
        const eye=observedEye(sight);
        if (!sheltered(action.position,action.cover,eye)) {
          cancel(bot);
          return null;
        }
        action.lookAt=copy(sight.position);
        action.eye=eye;
        action.recheckAt=now+.6;
      }
      const remaining=flat(bot.position,action.position);
      if (action.holding && remaining>.55) {
        cancel(bot);
        return null;
      }
      if (!action.holding && remaining<.33 && Math.abs(bot.position.y-action.position.y)<.32 &&
          (!action.lastArrival || flat(bot.position,action.lastArrival)>.055)) {
        action.lastArrival=copy(bot.position);
        if (sheltered(bot.position,action.cover,action.eye)) {
          action.holding=true;
          action.position=copy(bot.position);
          action.until=Math.min(action.until, now+action.duration);
          if (action.cover.peekable && random()<.4) action.peekAt=now+.65;
        } else if (remaining<=.055) {
          cancel(bot);
          return null;
        }
      }
    } else {
      if (!fresh || now<nextQuery || now<(retry.get(bot.id) ?? 0)) return null;
      const distance=flat(bot.position,sight.position);
      if (distance<3 || distance>31) return null;
      retry.set(bot.id,now+1.5+random()*1.45);
      const nearby=positions.filter(p=>Math.abs(p.y-bot.position.y)<.78 && flat(bot.position,p)<7.5)
        .map(cover=>({cover,rank:flat(bot.position,cover)+(cover.cart?-.55:0)+random()*.6}));
      if (!nearby.length || random()>.85) return null;
      nextQuery=now+.38;
      nearby.sort((a,b)=>a.rank-b.rank);
      const lookAt=copy(sight.position), eye=observedEye(sight);
      const found=find(bot,eye,nearby,random,now);
      if (!found) return null;
      const duration=.85+random()*.95, travel=Math.min(3.8,.85+found.length/2.6);
      action={...found,team:bot.team,enemyId:sight.id,lookAt,eye,duration,until:now+travel+duration,
        recheckAt:now+.6,holding:false};
      decisions.set(bot.id,action);
      retry.set(bot.id,action.until+1.8+random()*1.7);
    }
    if (action.peekAt && now>=action.peekAt) {
      delete action.peekAt;
      if (bot.crouching && !bot.reload && nav.lineOfSight(bot.position,action.lookAt,1.22,action.eye.y-action.lookAt.y)) {
        action.peeking=true;
        action.duckAt=now+1.45;
        action.until=action.duckAt+1;
      }
    }
    if (action.peeking && (action.fired || now>=action.duckAt)) {
      action.peeking=false;
      action.until=now+1;
      retry.set(bot.id,action.until+2);
    }
    return {role:'street-cover',coverId:action.cover.id,peeking:!!action.peeking,position:copy(action.position),
      lookAt:copy(action.lookAt),crouching:action.holding && !action.peeking};
  }
  function noteShot(id) {
    const action=decisions.get(id);
    if (action?.peeking) action.fired=true;
  }
  return {decide,cancel,reset,noteShot};
}

export { createNocturneCoverBots };
