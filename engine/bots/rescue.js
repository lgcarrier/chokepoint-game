// A separated captive can need help even when every bot is already escorting
// someone. Keep the dispatch stable through corners and interrupted holds.
export function createHostageRecovery(match, nav) {
  const claims = new Map();
  const waiting = h => h.fear === 'panic' && !h.leader && !h.rescued && h.health > 0;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const inReach = (p,h) => match.inRange ? match.inRange(p,h.position) :
    distance(p.position,h.position) <= (match.config?.interactionDistance ?? 2.5) &&
    (nav?.lineOfSight?.(p.position,h.position) ?? true);

  function nearest(available,h) {
    let best, closest, cost = Infinity, gap = Infinity;
    for (const p of available) {
      const direct = distance(p.position,h.position);
      if (direct < gap) { closest = p; gap = direct; }
      if (direct >= cost) continue;
      // The closest bot in the next room might face a long walk to a door.
      const route = !inReach(p,h) && nav?.estimate?.(p.position,h.position,{profile:'fast'});
      const length = route ? route.distance : direct;
      if (length < cost) { best = p; cost = length; }
    }
    // An off-grid cover position can still be reached from a nearby cell.
    return best ?? closest;
  }

  return function recover(bot, roster, busy = new Set()) {
    const {hostages} = match.state.objective;
    if (!hostages?.some(waiting)) { claims.clear(); return null; }
    const responders = roster.filter(p => p.team === 'OPS' && p.alive && !p.human &&
      !hostages.some(h => h.actor === p.id && h.progress > 0 && !waiting(h)));
    const pending = hostages.filter(waiting).sort((a,b) => b.progress-a.progress);
    for (const h of claims.keys()) if (!pending.includes(h)) claims.delete(h);
    const holds = [];
    let target;
    for (const h of pending) {
      const holder = h.progress > 0 && match.state.players.find(p => p.id === h.actor && p.alive);
      // One hold already covers visible members of the same former group.
      if (h.fearLeader && holds.some(([id,p]) => id === h.fearLeader && inReach(p,h))) continue;
      if (holder) holds.push([h.fearLeader,holder]);
      if (holder?.human) continue;
      const available = responders.filter(p => !busy.has(p.id));
      if (!available.length) break;
      let helper = holder || available.find(p => p.id === claims.get(h));
      if (helper && !holder && available.length > 1) {
        const route = nav?.status?.(helper);
        if (route?.state === 'failed' && route.target && distance(route.target,h.position) < .65)
          helper = nearest(available.filter(p => p !== helper),h);
      }
      helper ||= nearest(available,h);
      claims.set(h,helper.id);
      busy.add(helper.id);
      if (helper === bot) target = h;
    }
    if (!target) return null;
    // The movement controller stops short of an interaction target. Keep
    // navigating around a wall until the usual hold can actually start.
    return {role:'recover-hostage', position:{...target.position}, hostageId:target.id,
      interact:inReach(bot,target), mustAdvance:true};
  };
}

// The defenders know their posts and the approaches. Only CTs direct the
// escort using friendly positions and the state of the hostages.
function createRescueBotObjectives({ match, map, nav, tactical = false }) {
  const recover = createHostageRecovery(match,nav);
  const claims = new Map();
  const partners = new Map();
  const followPoints = new Map();
  const extraPickups = new Map();
  const guardFallbacks = new Map();
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const floorDistance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 3, a.z - b.z);
  let previousObjective;
  let guardRound;
  let guardLayout,guardLayoutRevision,guardAssignment;

  function guardOptions() {
    const revision=nav.mapRevision?.();
    if(guardLayout&&revision===guardLayoutRevision)return guardLayout;
    guardLayoutRevision=revision;
    guardLayout=map.guardPositions.map(post=>{
      const captives=map.hostages??[];
      const sector=[...captives].sort((a,b)=>floorDistance(post,a)-floorDistance(post,b))[0];
      // Measure view depth only toward standing positions and authored map
      // landmarks. Guards never query the locations of live enemy actors.
      const samples=[...captives,...map.guardPositions,...(nav.interactionPoints?.(post,18)??[])];
      const views=samples.filter(p=>Math.abs(p.y-post.y)<2&&distance(post,p)>1&&nav.lineOfSight(post,p));
      return {post,sector,views,depth:views.reduce((best,p)=>Math.max(best,distance(post,p)),0)};
    });
    return guardLayout;
  }

  function guardOrder(bot,ordinal,roster) {
    const original=map.guardPositions[ordinal%map.guardPositions.length];
    if(!tactical||!nav?.estimate||!nav.lineOfSight)return {post:original};
    const family=p=>globalThis.CZ?.weaponProfile?.(p.weapon)?.category??'Pistol';
    const friends=roster.filter(p=>p.team==='MRC'&&p.alive!==false&&!p.human);
    const revision=nav.mapRevision?.(),round=match.state.objective;
    const key=friends.map(p=>p.id+'/'+family(p)).join(',');
    const now=match.state.elapsed??0;
    if(guardAssignment?.round===round&&guardAssignment.key===key&&now<guardAssignment.until&&
       (guardAssignment.revision===revision||now<guardAssignment.refreshAt))
      return guardAssignment.orders.get(bot.id)??{post:original};
    const prior=guardAssignment?.round===round?guardAssignment.orders:null;
    const orders=new Map(),occupied=new Set(),sectors=[];
    const specialist=p=>['Sniper','Shotgun'].includes(family(p));
    friends.sort((a,b)=>Number(specialist(b))-Number(specialist(a))||String(a.id).localeCompare(String(b.id)));
    let until=Infinity;
    for(const p of friends) {
      const weapon=family(p),taste=match.botEconomy?.preference?.(p),patience=taste?.patience??.5;
      const ideal=weapon==='Sniper'?21:weapon==='Shotgun'?4:7+patience*7;
      const candidates=guardOptions().filter(option=>!occupied.has(option.post)).map(option=>{
        const {post,sector,views,depth}=option;
        const lookAt=views.reduce((best,q)=>!best||Math.abs(distance(post,q)-ideal)<Math.abs(distance(post,best)-ideal)?q:best,null);
        const crowded=sector&&sectors.some(q=>floorDistance(q,sector)<5);
        const stable=prior?.get(p.id)?.post===post;
        const score=Math.abs(depth-ideal)*(.65+patience*.3)+distance(p.position,post)*.15+
          (crowded?6:0)+(lookAt?0:5)-(stable?2:0);
        return {post,sector,lookAt,score};
      }).sort((a,b)=>a.score-b.score);
      const chosen=candidates.find(candidate=>nav.estimate(p.position,candidate.post,{profile:'fast'}).reachable);
      if(!chosen){
        until=now+3;
        const index=friends.indexOf(p)%map.guardPositions.length;
        orders.set(p.id,{post:map.guardPositions[index],hold:{...p.position}});
        continue;
      }
      occupied.add(chosen.post);
      if(chosen.sector)sectors.push(chosen.sector);
      orders.set(p.id,{post:chosen.post,lookAt:chosen.lookAt});
    }
    guardAssignment={round,revision,key,orders,until,refreshAt:now+1};
    return orders.get(bot.id)??{post:original};
  }

  function guardPosition(bot, post, status) {
    if (!tactical || !nav) return post;
    if (guardRound !== match.state.objective) {
      guardRound = match.state.objective;
      guardFallbacks.clear();
    }
    const revision = nav.mapRevision?.();
    const cached=guardFallbacks.get(bot.id);
    if (cached&&(cached.revision!==revision||cached.post!==post)) guardFallbacks.delete(bot.id);
    const prior = guardFallbacks.get(bot.id);
    const watches = p => nav.directWalk(p,post) && (!nav.lineOfSight || nav.lineOfSight(p,post));
    if (prior?.position) {
      // The guard can reach the same side of its alternate post while a captive
      // still occupies its final graph edge. Hold this verified sightline.
      if (!prior.held && status?.state === 'failed' && status.target && distance(status.target,prior.position) < .1 &&
          distance(bot.position,prior.position) < 2 && distance(bot.position,post) < 4 &&
          Math.abs(bot.position.y - post.y) < .4 && watches(bot.position)) {
        prior.position = { ...bot.position };
        prior.held = true;
      }
      return prior.position;
    }
    if (status?.state !== 'failed' || !status.target || distance(status.target, post) > .1 ||
        Math.abs(bot.position.y - post.y) > .4) return post;
    const gap = distance(bot.position, post);
    if (gap > 4 || prior && match.state.elapsed < prior.retry) return post;
    // Keep the same guard assignment when its final approach is obstructed.
    // The replacement must watch the original post from the same walkable area.
    let position = gap < 2 && watches(bot.position) ? { ...bot.position } : null;
    const held = !!position;
    if (!position && gap >= 2) {
      position = (nav.interactionPoints?.(post, 2) || []).filter(p =>
        Math.abs(p.y-post.y) < .4 && distance(p,post) > .7 && distance(bot.position,p) < gap - .35 &&
        nav.directWalk(bot.position,p) && watches(p) &&
        ![...guardFallbacks.values()].some(other => other.position && distance(other.position,p) < .85)
      ).sort((a,b) => distance(bot.position,a) - distance(bot.position,b))[0];
    }
    guardFallbacks.set(bot.id, { post, position, held, retry: match.state.elapsed + 3, revision });
    return position || post;
  }

  function nearest(players, position) {
    let best = null, bestDistance = Infinity;
    for (const player of players) {
      const d = floorDistance(player.position, position);
      if (d < bestDistance) { best = player; bestDistance = d; }
    }
    return best;
  }

  function assignHostages(waiting, eligible, capacity) {
    // Preserve active assignments, with priority for hostages left without
    // an escort after a casualty.
    const assigned = waiting.sort((a, b) => Number(b.used) - Number(a.used) ||
      Number(claims.has(b.id)) - Number(claims.has(a.id))).slice(0, capacity);
    for (const [id, claim] of claims) {
      // Pickup and release can happen between planning ticks. A first-use
      // assignment no longer owns a hostage that now needs recovery.
      if (!assigned.some(h => h.id === id && Boolean(h.used) === claim.recovery) ||
          !eligible.some(p => p.id === claim.bot)) claims.delete(id);
    }
    const assignedBots = new Map([...claims].map(([hostage, claim]) => [claim.bot, hostage]));
    const recoveryIds = new Set(assigned.filter(h => h.used).map(h => h.id));
    for (const h of assigned) {
      if (claims.has(h.id)) continue;
      // Dispatch the nearest eligible CT to a newly released hostage, even
      // if another CT has to take over that bot's ordinary assignment.
      const available = eligible.filter(p => !assignedBots.has(p.id) ||
        (h.used && !recoveryIds.has(assignedBots.get(p.id))));
      const rescuer = nearest(available, h.position);
      const previous = assignedBots.get(rescuer.id);
      if (previous) claims.delete(previous);
      claims.set(h.id, { bot: rescuer.id, recovery: Boolean(h.used) });
      assignedBots.set(rescuer.id, h.id);
    }
    return { assigned, assignedBots };
  }

  function assignExtraPickups(leaders, escorted, waiting, time) {
    const assigned = new Map();
    const reserved = new Set();
    for (const [id] of extraPickups) if (!escorted.has(id)) extraPickups.delete(id);
    for (const bot of leaders.filter(p => !p.human)) {
      if (escorted.get(bot.id).length > 1 || escorted.get(bot.id)[0].fear === 'cover') continue;
      if (!extraPickups.has(bot.id)) {
        const nearby = waiting.filter(h => !h.used && !claims.has(h.id) && !reserved.has(h.id) &&
          Math.abs(h.position.y - bot.position.y) < .65 && distance(h.position, bot.position) < 4.5);
        const hostage = nearest(nearby, bot.position);
        extraPickups.set(bot.id, { id: hostage?.id, until: time + 4 });
      }
      const pickup = extraPickups.get(bot.id);
      const hostage = waiting.find(h => h.id === pickup.id && !reserved.has(h.id));
      if (hostage && time < pickup.until) {
        assigned.set(bot.id, hostage);
        reserved.add(hostage.id);
      }
    }
    return { assigned, reserved };
  }

  function assignPartners(jobs, spare) {
    const paired = jobs.slice(0, spare.length);
    for (const [job, helper] of partners) {
      if (!paired.some(p => p.id === job) || !spare.some(p => p.id === helper)) partners.delete(job);
    }
    const committed = new Set(partners.values());
    for (const lead of paired) {
      if (partners.has(lead.id)) continue;
      const helper = nearest(spare.filter(p => !committed.has(p.id)), lead.position);
      partners.set(lead.id, helper.id);
      committed.add(helper.id);
    }
  }

  function objective(bot, ordinal, roster, context) {
    if (bot.team === 'MRC') {
      const {post,lookAt,hold}=guardOrder(bot,ordinal,roster);
      return {role:'guard',position:hold??guardPosition(bot,post,context?.navStatus),
        ...(tactical&&{guardPost:post,...(lookAt&&{lookAt})})};
    }

    const { state } = match, o = state.objective;
    if (o !== previousObjective) {
      previousObjective = o;
      claims.clear();
      partners.clear();
      followPoints.clear();
      extraPickups.clear();
    }
    const unresolved = o.hostages.filter(h => h.health > 0 && !h.rescued);
    const escortedBy = new Map();
    for (const hostage of unresolved) {
      if (!hostage.leader) continue;
      if (!escortedBy.has(hostage.leader)) escortedBy.set(hostage.leader, []);
      escortedBy.get(hostage.leader).push(hostage);
    }
    const busy = new Set();
    const help = recover(bot,roster,busy);
    if (help) return help;
    const waiting = unresolved.filter(h => !h.leader && h.fear !== 'panic');
    const leaders = state.players.filter(p => p.team === 'OPS' && p.alive && escortedBy.has(p.id));
    const { assigned: pickups, reserved } = assignExtraPickups(leaders.filter(p => !busy.has(p.id)), escortedBy, waiting, state.elapsed);
    const extra = pickups.get(bot.id);
    if (extra) {
      return { role: 'rescue', position: { ...extra.position }, interact: true, hostageId: extra.id, mustAdvance: true };
    }

    const escorted = escortedBy.get(bot.id);
    if (escorted) {
      const lag = Math.max(...escorted.map(h => distance(bot.position, h.position)));
      // Pause for a lagging captive, then resume at the normal walking speed.
      const wait = lag > 6 || escorted.some(h => h.fear === 'cover');
      return { role: 'escort', position: wait ? { ...bot.position } : map.rescueGoal, walking: true };
    }

    const eligible = roster.filter(p => p.team === 'OPS' && p.alive && !escortedBy.has(p.id) && !busy.has(p.id));
    const assignedWaiting = waiting.filter(h => !reserved.has(h.id));
    const minimum = waiting.some(h => h.used) || !leaders.length ? 1 : 0;
    const capacity = Math.min(eligible.length, Math.max(minimum, Math.ceil((eligible.length - leaders.length) / 2)));
    const { assigned, assignedBots } = assignHostages(assignedWaiting, eligible, capacity);
    const target = assigned.find(h => claims.get(h.id)?.bot === bot.id);
    if (target) {
      return { role: target.used ? 'recover-hostage' : 'rescue', position: { ...target.position },
        interact: true, hostageId: target.id, mustAdvance: target === assigned[0] };
    }

    const spare = eligible.filter(p => !assignedBots.has(p.id));
    const jobs = [...leaders, ...roster.filter(p => busy.has(p.id) && !escortedBy.has(p.id)),
      ...eligible.filter(p => assignedBots.has(p.id))];
    assignPartners(jobs, spare);
    const teammate = jobs.find(p => partners.get(p.id) === bot.id) || nearest(jobs, bot.position);
    if (teammate) {
      const gap = distance(bot.position, teammate.position);
      let destination = gap > 2 ? teammate.position : bot.position;
      if (tactical && nav && gap > 2) {
        // Follow the partner around a corner in stages. Updating a distant
        // destination on every step would continually restart obstacle recovery.
        const prior = followPoints.get(bot.id);
        const canContinue = prior?.leader === teammate.id && distance(bot.position, prior.position) > 1.4 &&
          nav.status(bot).state !== 'failed' && !nav.directWalk(bot.position, teammate.position);
        if (canContinue) destination = prior.position;
        else followPoints.set(bot.id, { leader: teammate.id, position: { ...destination } });
      } else followPoints.delete(bot.id);
      return { role: 'escort-support', position: { ...destination },
        lookAt: map.rescueGoal, walking: gap <= 5, teammateId: teammate.id };
    }
    // Idle rescuers can spread out inside the extraction zone. Its center
    // may already be occupied by another CT or a delivered hostage.
    const regrouped = match.config?.botMode === 'tactical' &&
      map.rescueZones?.some(zone => CZ.contains(zone, bot.position));
    return { role: 'regroup', position: regrouped ? { ...bot.position } : map.rescueGoal };
  }

  return { objective };
}

export { createRescueBotObjectives };

// Two .32 m capsules plus clearance for the shoulders and moving arms.
export const hostageSpacing = .84;

// Sweep the whole step, including a slide along a wall. Allow captives placed
// too close together by a map to move out, but never further into each other.
export function hostageBlocker(people, actor, from, to) {
  const dx = to.x-from.x, dz = to.z-from.z, length2 = dx*dx+dz*dz;
  for (const other of people) {
    if (other === actor || other.team || other.rescued || other.health <= 0) continue;
    const p = other.position, x = p.x-from.x, z = p.z-from.z;
    const approach = x*dx+z*dz;
    if (approach <= 0) continue;
    const t = Math.min(1, approach/length2);
    if (Math.abs(from.y+(to.y-from.y)*t-p.y) <= 1 &&
        Math.hypot(x-t*dx,z-t*dz) < hostageSpacing-1e-8) return other;
  }
}

// Round-local movement for civilians under either a human or a bot escort.
// Timers and destinations stay out of the objective snapshot and combat RNG.
export function createHostageMotion(match, hostages) {
  const {config, environment, map} = match;
  const goals = [map.rescueGoal,...Object.values(map.exits ?? {}).map(exit => exit.goal)];
  const waitingActions = ['kneel','look','pace'];
  const memories = new Map(hostages.map((h,i) => {
    let seed = match.initialSeed ^ Math.imul(match.state.round, 0x9e3779b9) ^ Math.imul(i+1, 0x85ebca6b);
    const random = () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed / 4294967296;
    };
    return [h,{random, home:{...h.position}, yaw:h.yaw, time:1+random()*2,
      action:Math.floor(random()*waitingActions.length), blocked:0}];
  }));

  function turn(h, yaw, dt) {
    const angle = yaw-h.yaw;
    h.yaw += Math.max(-3*dt, Math.min(3*dt, Math.atan2(Math.sin(angle),Math.cos(angle))));
  }

  // A short step is resolved on the current floor, never by routing back to
  // a distant graph node. Use the same occupancy check for shuffles and yields.
  function step(h, x, z, dt, speed) {
    const from = h.position;
    const to = {x, y:from.y, z, localStep:true};
    if (hostageBlocker(hostages,h,from,to)) return false;
    const yaw = h.yaw;
    match.move(h,to,dt,speed);
    const dx = h.position.x-from.x, dz = h.position.z-from.z;
    if (hostageBlocker(hostages,h,from,h.position) || Math.hypot(dx,dz) < 1e-6) {
      h.position = from;
      h.yaw = yaw;
      return false;
    }
    h.yaw = Math.atan2(dx,dz);
    return true;
  }

  function wait(h, dt, rescuer) {
    const state = memories.get(h), {random} = state;
    if (!state.home) {
      // The escort died. Wait near the point where the group split up.
      state.home = {...h.position};
      state.yaw = h.yaw;
      state.time = .4;
      state.action = 0;
    }
    if (rescuer) {
      state.time = .8;
      state.target = null;
      state.low = false;
      state.yaw = Math.atan2(rescuer.position.x-h.position.x,rescuer.position.z-h.position.z);
    } else if ((state.time -= dt) <= 0) {
      const action = waitingActions[state.action];
      state.low = action === 'kneel';
      state.time = state.low ? 1.6+random()*2 : 2.1+random()*2.5;
      state.target = null;
      if (action === 'look') state.yaw = h.yaw+(random()<.5 ? -1 : 1)*(.9+random()*2);
      if (action === 'pace') {
        const angle = random()*Math.PI*2, radius = .28+random()*.16;
        state.target = {x:state.home.x+Math.sin(angle)*radius, z:state.home.z+Math.cos(angle)*radius};
      }
      state.action = (state.action+1)%waitingActions.length;
    }
    h.cower = Math.max(0,Math.min(1,h.cower+(state.low ? dt : -dt)/.35));
    if (h.cower > 0) return;
    if (state.target) {
      // Never walk out of an approaching operator's use radius.
      const near = match.alive('OPS').some(p => CZ.distance(p.position,h.position) < config.interactionDistance+.5);
      const {x,z} = state.target;
      if (near || Math.hypot(x-h.position.x,z-h.position.z)<.02 || !step(h,x,z,dt,.57))
        state.target = null;
      state.yaw = h.yaw;
    } else turn(h,state.yaw,dt);
  }

  function follow(h, leader, dt) {
    const state = memories.get(h);
    state.home = state.target = null;
    state.low = false;
    h.cower = 0;
    const zone = map.rescueZones?.find(v => CZ.contains(v,leader.position));
    const target = (zone && goals.find(goal => goal && CZ.contains(zone,goal))) ?? leader.position;
    const gap = CZ.distance(h.position,target);
    // If the operator stops just inside extraction, every follower must still
    // cross the boundary on their own feet.
    const remaining = gap-(zone ? 0 : config.hostageFollowDistance);
    if (!(remaining > .001 && dt > 0)) {
      state.blocked = 0;
      return;
    }
    const pace = CZ.movement.speed(leader.primedGrenade?.type ?? leader.weapon, leader.walking,
      leader.ducking || leader.crouching, leader.scoped, leader.ballisticShieldRaised);
    // Match a near escort's walk or crouch. A full run gets a 10% boost,
    // then ramps toward the operator's weapon speed across a 2–4 m gap.
    const run = config.hostageSpeed*1.10;
    const normal = Math.min(run,pace);
    const catchUp = Math.min(1,Math.max(0,(gap-2)/2));
    const speed = (normal+(Math.max(run,pace)-normal)*catchUp) *
      (environment?.speedMultiplier?.(h.position) ?? 1) *
      (environment?.hostageSpeedMultiplier?.(h.position) ?? 1);
    const from = h.position, yaw = h.yaw;
    match.move(h,target,dt,Math.min(speed,remaining/dt));
    const blocker = hostageBlocker(hostages,h,from,h.position);
    const dx = h.position.x-from.x, dz = h.position.z-from.z;
    if (!blocker) {
      state.blocked = 0;
      if (Math.hypot(dx,dz) > .001) h.yaw = Math.atan2(dx,dz);
      return;
    }
    h.position = from;
    h.yaw = yaw;
    state.blocked += dt;
    const x = blocker.position.x-from.x, z = blocker.position.z-from.z;
    const d = Math.hypot(x,z);
    if (!d || !(speed > 0)) return;
    const length = Math.hypot(dx,dz);
    const cross = (x*dz-z*dx)/(d*length);
    if (blocker.leader === leader.id && Math.abs(cross)<.9) {
      // Shorten the stride to the available space instead of alternating
      // full-speed steps and stops behind a slower walker.
      const room = d-hostageSpacing;
      if (room > .003 && step(h,from.x+dx*room/length,from.z+dz*room/length,dt,speed)) {
        state.blocked = 0;
        return;
      }
      if (!zone && CZ.distance(blocker.position,target)<=config.hostageFollowDistance+.01) return;
      if (state.blocked < .35 && (Math.abs(cross)<.65 || h.id>blocker.id)) return;
    }
    // At a merge, let one shoulder past the other. Also walk around
    // stationary bystanders and escorts travelling the opposite way.
    const side = cross<0 ? -1 : 1;
    const stride = Math.min(speed*.7*dt,.20)/d;
    if (!step(h,from.x-side*z*stride,from.z+side*x*stride,dt,speed))
      step(h,from.x+side*z*stride,from.z-side*x*stride,dt,speed);
  }
  return {wait,follow,step};
}
