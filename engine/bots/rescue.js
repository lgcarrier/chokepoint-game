
// The defenders know their posts and the approaches. Only CTs direct the
// escort using friendly positions and the state of the hostages.
function createRescueBotObjectives({ match, map, nav, tactical = false }) {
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
      if (escorted.get(bot.id).length > 1) continue;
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
    const waiting = unresolved.filter(h => !h.leader);
    const leaders = state.players.filter(p => p.team === 'OPS' && p.alive && escortedBy.has(p.id));
    const { assigned: pickups, reserved } = assignExtraPickups(leaders, escortedBy, waiting, state.elapsed);
    const extra = pickups.get(bot.id);
    if (extra) {
      return { role: 'rescue', position: { ...extra.position }, interact: true, hostageId: extra.id, mustAdvance: true };
    }

    const escorted = escortedBy.get(bot.id);
    if (escorted) {
      const lag = Math.max(...escorted.map(h => distance(bot.position, h.position)));
      // Pause for a lagging captive, then resume at the normal walking speed.
      return { role: 'escort', position: lag > 6 ? { ...bot.position } : map.rescueGoal, walking: true };
    }

    const eligible = roster.filter(p => p.team === 'OPS' && p.alive && !escortedBy.has(p.id));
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
    const jobs = [...leaders, ...eligible.filter(p => assignedBots.has(p.id))];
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
