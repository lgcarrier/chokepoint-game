import { createHostageRecovery } from './rescue.js';

/* Offline Chokepoint bots. Enemy coordinates cross into the brain only through
 * visual observations or copied, deliberately imprecise sound reports. */
function matchSightFrustum(actor, eyeHeight, yaw, pitch, halfWidth = 58, halfHeight = 37) {
  const position = actor.position;
  yaw += (actor.punch?.y || 0) * Math.PI / 180;
  pitch -= (actor.punch?.x || 0) * Math.PI / 180;
  const sx = Math.sin(yaw), cx = Math.cos(yaw), sy = Math.sin(pitch), cy = Math.cos(pitch);
  const width = Math.tan(halfWidth * Math.PI / 180), height = Math.tan(halfHeight * Math.PI / 180);
  const eyeY = position.y + eyeHeight;
  return (point, margin = 0) => {
    const dx = point.x - position.x, dy = point.y - eyeY, dz = point.z - position.z;
    const along = dx * sx + dz * cx, forward = along * cy + dy * sy;
    return forward > -margin && Math.abs(dx * cx - dz * sx) <= forward * width + margin &&
      Math.abs(dy * cy - along * sy) <= forward * height + margin;
  };
}

function createMatchBotAI({ match, map, nav, tactics, visible, visiblePoint, soundClear = visible, canSense,
  aimHeight = () => 0, eyeHeight = aimHeight, seed = 713, objectiveStrategy = null, onRadioContact }) {
  const SENSE_PERIOD = .125;
  const PLAN_PERIOD = .2;
  const SIGHT_RANGE = 31;
  const engagementRange = {Sniper:SIGHT_RANGE,Shotgun:7,SMG:11,Pistol:12,Rifle:17,'Machine gun':20};
  const CONTACT_TIME = 4.3;
  const KNIFE_APPROACH_DISTANCE = 1.25;
  const TAU = Math.PI * 2;
  const tactical = match.config?.botMode === 'tactical';
  const positioning = map.createBotPositioning?.({match, map, nav, seed});
  // Places can outlive an individual round. Live contacts and firing rights cannot.
  const histories = new Map();
  let roundMetrics;
  const controls = new Map();
  const leases = new Map();
  const calls = [];
  const teamSightings = new Map();
  const nextTeamReport = new Map();
  const lastReportedArea = new Map();
  const sounds = [];
  const metrics = { senses: 0, plans: 0, visualContacts: 0, heard: 0, broadcasts: 0, shared: 0,
    searches: 0, tactics: 0, tacticsAccepted: 0, stalled: 0, shots: 0, coverShots: 0,
    coverReached: 0, flankReached: 0, peeks: 0, coverReturns:0, shotLeases: 0, pressureDeferred: 0,
    roleSeconds: {}, shotsByRole: {} };
  if (tactical) metrics.combat = {peeks:{},retreats:{},scopedShots:0,brakedShots:0,reacquisitions:0};
  const ranges = { shot: 34, step: 11, impact: 15, grenade: 25 };
  let phaseTime, round, time = 0, roster = [], nextTactic = 0, listenCursor = 0, soundId = 0;
  let wasPlanted = false;

  const point = p => ({ x: p.x, y: p.y, z: p.z });
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const finitePoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z);
  const groundCenter = b => ({ x: (b.min.x + b.max.x) / 2, y: b.min.y, z: (b.min.z + b.max.z) / 2 });
  const rescue = map.rescueZones?.[0] ? groundCenter(map.rescueZones[0]) : null;
  const recover = rescue && !objectiveStrategy && createHostageRecovery(match,nav);
  const guard = map.guardPositions || map.hostages || [];

  const passageKey = p => nav?.passageKey?.(p) ??
    [Math.floor(p.x / 4), Math.floor(p.y / 2.5), Math.floor(p.z / 4)].join('/');
  const uncertainty = c => c.uncertainty + Math.max(0,time-c.at)*.65;
  function localPassage(places,position,key) {
    if (places.has(key) || !nav?.directWalk) return key;
    for (const [candidate,place] of places) {
      if (Math.abs(place.position.y-position.y)<.65 && horizontal(place.position,position)<3.2 &&
          nav.directWalk(position,place.position)) return candidate;
    }
    return key;
  }
  function rememberPassage(brain, position, key) {
    const places = histories.get(brain.bot.id);
    key=localPassage(places,position,key);
    let place = places.get(key);
    if (!place) {
      if (places.size >= 24) places.delete(places.keys().next().value);
      place = { position: point(position), rounds: [], quiet: [], last: round, learned: false };
      places.set(key, place);
    }
    // Sight updates, damage and relayed reports from one round count only once.
    if (!place.rounds.includes(round)) {
      place.rounds = place.rounds.filter(r => round - r < 4);
      place.rounds.push(round);
    }
    place.last = round;
    place.quiet = [];
    if (place.rounds.length >= 2 && !place.learned) {
      place.learned = true;
      brain.knowledgeRevision++;
    }
  }

  function enterPassage(brain, moved) {
    const places = histories.get(brain.bot.id);
    const key = localPassage(places,brain.bot.position,passageKey(brain.bot.position));
    if (!brain.crossing) brain.crossing = { key, distance: 0 };
    if (key === brain.crossing.key) {
      brain.crossing.distance += moved;
      return;
    }
    const old = places.get(brain.crossing.key);
    if (old?.learned && old.last !== round && brain.crossing.distance >= 1 && !old.quiet.includes(round)) {
      old.quiet.push(round);
      if (old.quiet.length >= 2) {
        places.delete(brain.crossing.key);
        brain.knowledgeRevision++;
      }
    }
    brain.crossing = { key, distance: 0 };
  }

  function remember(brain, contact, key, incident = true) {
    const previous = brain.contacts.get(key);
    if (previous && previous.at > contact.at) return;
    const cell = passageKey(contact.position);
    if (!previous || previous.cell !== cell) brain.knowledgeRevision++;
    if (!previous && brain.contacts.size >= 6) {
      let oldest;
      for (const entry of brain.contacts) if (!oldest || entry[1].at < oldest[1].at) oldest = entry;
      brain.contacts.delete(oldest[0]);
    }
    brain.contacts.set(key, { ...contact, position: point(contact.position), cell, key });
    if (incident) rememberPassage(brain, contact.position,cell);
  }

  function observeDamage(id) {
    if (phaseTime !== match.state || round !== match.state.round) reset();
    const brain = controls.get(id);
    if (!brain) return;
    // The victim knows where it was hit, even with no information on the shooter.
    if (tactical) remember(brain, {kind:'damage', position:brain.bot.position, at:time, expires:time + 3, uncertainty:2}, 'damage');
    brain.damagedAt = time;
    if (tactical && brain.route?.via === 'peek') brain.nextPlan = time;
  }

  function buildKnowledge(brain) {
    const contacts = [];
    for (const [key,c] of brain.contacts) {
      if (time >= c.expires) { brain.contacts.delete(key); brain.knowledgeRevision++; continue; }
      const weight = c.kind === 'sight' ? 1 : c.kind === 'sound' ? .5 : .7;
      contacts.push({position: point(c.position), weight:weight * Math.max(.15, (c.expires-time)/(c.expires-c.at))});
    }
    for (const place of histories.get(brain.bot.id).values()) {
      if (place.learned) contacts.push({position:point(place.position), weight:1});
    }
    return {id:brain.bot.id, revision:brain.knowledgeRevision, contacts};
  }

  function viewOf(brain) {
    return matchSightFrustum(brain.bot, eyeHeight(brain.bot), brain.yaw, brain.pitch);
  }
  function seenBodyPoint(bot, target, inView) {
    const center = {...target.position, y:target.position.y + aimHeight(target)};
    // A shoulder or head may cross a frustum edge while the centre is outside.
    if (!inView(center, 2.4)) return null;
    if (visiblePoint) {
      const sample = visiblePoint(bot, target, inView);
      return sample && inView(sample) ? sample : null;
    }
    return inView(center) && visible(bot.position, target.position, bot, target) ? center : null;
  }
  function canSeePoint(brain, position, target) {
    const bot = brain.bot;
    if (canSense?.(bot) === false || range(bot.position, position) > SIGHT_RANGE) return false;
    const inView = viewOf(brain);
    if (target?.position && target.id) return !!seenBodyPoint(bot, target, inView);
    return inView({...position, y:position.y + aimHeight(target || bot)}) && visible(bot.position, position, bot, target);
  }

  function random(brain) {
    brain.seed = (Math.imul(brain.seed, 1664525) + 1013904223) >>> 0;
    return brain.seed / 4294967296;
  }
  function between(brain, min, max) { return min + (max - min) * random(brain); }
  function imprecise(brain, p, min, max) {
    const heading = random(brain) * TAU;
    const distance = between(brain, min, max);
    return { x: p.x + Math.sin(heading) * distance, y: p.y, z: p.z + Math.cos(heading) * distance };
  }

  function reset() {
    if (phaseTime && (phaseTime !== match.state || match.state.round < round)) histories.clear();
    positioning?.reset();
    controls.clear();
    leases.clear();
    sounds.length = 0;
    calls.length = 0;
    teamSightings.clear();
    nextTeamReport.clear();
    lastReportedArea.clear();
    time = 0;
    nextTactic = 0;
    listenCursor = 0;
    soundId = 0;
    round = match.state.round;
    roundMetrics = { requestedMovementSeconds:0, stalledSeconds:0, rawRequestedMovementSeconds:0, rawStalledSeconds:0,
      walkingSeconds:0,sidewaysMetres:0,movingMetres:0,shortReversals:0,gaitChanges:0,
      gaitSeconds:{run:0,walk:0,crouch:0,air:0},intentionChanges:0, routeFailures:0, stallsByRole:{},stallsByState:{},stallSamples:[] };
    phaseTime = match.state;
    wasPlanted = false;
    refreshRoster();
  }

  // A handoff must not restart perception, tactical memory or radio timing
  // for the other players. Only create or retire the affected brain.
  function refreshRoster() {
    for (const [id, brain] of controls) {
      if (!brain.bot.human) continue;
      positioning?.cancel(brain.bot);
      for (const holders of leases.values()) holders.delete(brain);
      controls.delete(id);
    }
    roster = match.state.players.filter(p => !p.human);
    const counts = { OPS: 0, MRC: 0 };
    for (let i = 0; i < roster.length; i++) {
      const bot = roster[i];
      const ordinal = counts[bot.team]++;
      const active = controls.get(bot.id);
      if (active) {
        active.ordinal = ordinal;
        continue;
      }
      const rally = bot.team === 'OPS' ? map.hostages?.[ordinal % (map.hostages?.length || 1)] : map.spawns?.OPS?.[0];
      // Authored spawn yaw uses camera forward (-Z), while actors look along +Z.
      const yaw = Number.isFinite(bot.position.yaw) ? bot.position.yaw + Math.PI : rally ? yawTo(bot.position, rally) : 0;
      if (Number.isFinite(bot.position.yaw)) bot.yaw = yaw;
      const brain = {
        bot, ordinal, yaw, pitch: 0, seed: (Number(seed) ^ (round * 104729 + (i + 1) * 2750159)) >>> 0,
        visual: null, contact: null, heardId: 0, radioAt: 0, nextPlan: 0,
        target: null, role: 'deploy', objective: null, route: null, reservation: null,
        priorPosition: point(bot.position), walkYaw: null, blockedFor: 0, reserveUntil: 0,
        burstLeft: 0, nextShot: 0, targetJitter: 0, biasYaw: 0, biasPitch: 0, settle: 0,
        lastShotAt: -Infinity, waitKey: null, queuedAt: 0, leaseUntil: 0,
        result: { target: null, yaw, aimDirection: null, enemyId: null, fire: false, role: 'deploy' },
        contacts:new Map(), knowledgeRevision:0, intention:null, nextUtility:0, nextAllySense:0,
        nextScavenge:0, navContext:null, damagedAt:-Infinity, stalledTime:0, rawStalledTime:0, checked:new Set(),
        motionSeed:(Number(seed)^(i+1)*3812015801^round*58393)>>>0, recentMoves:[],
      };
      const styleSeed=Math.imul(Number(seed)^(i+1)*2654435761,2246822507)>>>0;
      brain.movementBias=(styleSeed>>>16)/65536;
      if (tactical) {
        brain.personality=match.botEconomy?.preference?.(bot)??{family:'Rifle',boldness:.5,patience:.5};
        // Stable across deaths and side swaps. Don't draw from the combat RNG.
        const {boldness=.5,patience=.5}=brain.personality;
        const aggression=clamp(.7*boldness+.3*(1-patience),0,1);
        brain.combatStyle={aggression, name:aggression<.35?'defensive':aggression>.65?'aggressive':'balanced'};
        if (!histories.has(bot.id)) histories.set(bot.id,new Map());
        const places = histories.get(bot.id);
        for (const [key,place] of places) if (round-place.last > 4) places.delete(key);
      }
      brain.nextSense = between(brain, 0, SENSE_PERIOD);
      controls.set(bot.id, brain);
    }
  }

  function observeSound(event) {
    if (!event || !Object.hasOwn(ranges, event.type) || !finitePoint(event.position)) return;
    // The planted device is already a known objective. Its timer cannot report an enemy.
    if (tactical && event.cue==='c4_tick') return;
    if (phaseTime !== match.state || round !== match.state.round) reset();
    const strength = Number.isFinite(event.loudness) ? clamp(event.loudness, 0, 1.5) : 1;
    const radius = Number.isFinite(event.radius) ? event.radius : ranges[event.type] * strength;
    if (radius <= 0) return;
    const sound = { sequence: ++soundId, time, type: event.type, team: event.team,
      sourceId: event.sourceId, position: point(event.position), radius };
    let hearingScale;
    if (event.type === 'shot') hearingScale = map.gunshotHearingScale;
    if (event.type === 'step' && (event.cue ?? 'step') === 'step') hearingScale = map.footstepHearingScale;
    if (hearingScale) {
      // Sample at emission. A later lull cannot reveal an old sound still
      // waiting in a listener's perception queue.
      sound.listenerRadii = new Map();
      for (const bot of roster) {
        if (!bot.alive || bot.team === event.team || bot.id === event.sourceId) continue;
        const distance = range(bot.position, sound.position);
        if (distance > radius) continue;
        const localRadius = radius * hearingScale(bot, sound.position, distance);
        if (distance <= localRadius) sound.listenerRadii.set(bot.id, localRadius);
      }
      if (!sound.listenerRadii.size) return;
    }
    sounds.push(sound);
    if (sounds.length > 40) sounds.shift();
  }

  function observeVisual(brain, enemy, sample) {
    const p = point(enemy.position);
    const prior = brain.visual;
    const acquired = prior?.id !== enemy.id;
    if (acquired) {
      metrics.visualContacts++;
      brain.settle = 0;
      brain.burstLeft = 0;
    }
    brain.visual = {
      id: enemy.id, position: p, aimHeight: aimHeight(enemy), seenAt: time,
      aimPoint: sample ? point(sample) : { ...p, y:p.y+aimHeight(enemy) },
      readyAt: acquired ? time + between(brain, .32, .57) : prior.readyAt,
    };
    brain.contact = { kind: 'sight', position: p, at: time, expires: time + CONTACT_TIME };
    let report;
    if (tactical) {
      const last = brain.lastVisual;
      if (last?.id === enemy.id) {
        const age=time-last.seenAt, delta=horizontal(p,last.position);
        if (!acquired && age>0 && age<=.25 && delta<=age*7) {
          // Extrapolate only between consecutive visual samples, never across
          // an occlusion. Retain the exact sample for memory and cover fire.
          brain.visual.velocity={x:(p.x-last.position.x)/age,z:(p.z-last.position.z)/age};
        } else if (acquired && age<1 && delta<2.5 && last.readyAt<=last.seenAt) {
          brain.visual.readyAt=time+between(brain,.19,.31);
          metrics.combat.reacquisitions++;
        }
      }
      brain.lastVisual = brain.visual;
      brain.coverShots = 0;
      remember(brain,{...brain.contact, uncertainty:0}, 'seen:'+enemy.id);
      const key = brain.bot.team + ':' + enemy.id;
      report = teamSightings.get(key);
      if (!report) {
        report = {};
        teamSightings.set(key, report);
      }
      if (time - report.seenAt > CONTACT_TIME) report.lastPosition = null;
      report.seenAt = time;
      if (report.pending || time < (nextTeamReport.get(brain.bot.team) || 0) ||
          report.lastPosition && range(p, report.lastPosition) < 7) return;
    }
    if (time < brain.radioAt) return;
    brain.radioAt = time + between(brain, 1, 1.65);
    if (report) report.pending = true;
    calls.push({ sender: brain.bot.id, team: brain.bot.team, enemy: enemy.id, report, observed:p, at: time, deliver: time + between(brain, .38, .68),
      position: imprecise(brain, p, 1.2, 2.6) });
    if (calls.length > 32) {
      const dropped = calls.shift();
      if (dropped.report) dropped.report.pending = false;
    }
    if (!tactical) metrics.broadcasts++;
  }

  function perceive(brain) {
    metrics.senses++;
    const bot = brain.bot;
    if (tactical && match.botEconomy?.observeAlly && time >= brain.nextAllySense && canSense?.(bot) !== false) {
      // One friendly sample per interval keeps this cost independent of team size per tick.
      const players = match.state.players;
      for (let i = 0; i < players.length; i++) {
        brain.allyCursor = ((brain.allyCursor ?? brain.ordinal) + 1) % players.length;
        const ally = players[brain.allyCursor];
        if (ally === bot || ally.team !== bot.team || !ally.alive) continue;
        if (canSeePoint(brain,ally.position,ally)) {
          const observed = match.botEconomy.observeAlly(bot,ally);
          if (observed && !['Pistol','combat_knife'].includes(observed.category)) {
            brain.support = {id:ally.id,position:point(ally.position),at:time};
          }
        }
        break;
      }
      brain.nextAllySense = time + .5;
    }
    if (canSense?.(bot) !== false) {
      if (tactical) brain.hasObserved=true;
      const inView = viewOf(brain);
      let nearest = null, seenPoint = null, closest = SIGHT_RANGE;
      for (const enemy of match.mode?.combatants || match.state.players) {
        if (!enemy.alive || enemy.team === bot.team) continue;
        const d = range(bot.position, enemy.position);
        if (d >= closest) continue;
        const sample = seenBodyPoint(bot, enemy, inView);
        if (!sample) continue;
        nearest = enemy;
        seenPoint = sample;
        closest = d;
      }
      if (nearest) { observeVisual(brain, nearest, seenPoint); return; }
    }
    brain.visual = null;
    if (brain.contact?.kind === 'sight' && time - brain.contact.at < .45) return;

    let heard = null;
    for (let i = sounds.length - 1; i >= 0 && i >= sounds.length - 14; i--) {
      const sound = sounds[i];
      if (time - sound.time > 1.2 || sound.sequence <= brain.heardId) break;
      if (sound.team === bot.team || sound.sourceId === bot.id) continue;
      const distance = range(bot.position, sound.position);
      const radius = sound.listenerRadii ? sound.listenerRadii.get(bot.id) : sound.radius;
      if (radius === undefined || distance > radius) continue;
      const unobstructed = soundClear(bot.position, sound.position);
      if (!unobstructed && distance > radius * .5) continue;
      heard = { sound, distance, unobstructed };
      break;
    }
    if (!heard) return;
    const { sound, distance, unobstructed } = heard;
    brain.heardId = sound.sequence;
    const error = clamp(.9 + distance * .12 + (unobstructed ? 0 : 1.2), 1.1, 5);
    brain.contact = { kind: 'sound', position: imprecise(brain, sound.position, error * .6, error),
      at: sound.time, expires: sound.time + 3.6 };
    brain.lastHeard = brain.contact;
    if (tactical) remember(brain,{...brain.contact, uncertainty:error}, 'sound:'+sound.sequence);
    metrics.heard++;
  }

  function deliverCalls() {
    for (let i = calls.length - 1; i >= 0; i--) {
      const call = calls[i];
      if (call.deliver > time) continue;
      calls.splice(i, 1);
      const sender = controls.get(call.sender)?.bot;
      // The radio may be inaudible to the human's team, but there must still
      // be a living sender at the scheduled transmission for allies to receive it.
      let responder;
      if (tactical) {
        call.report.pending = false;
        if (!sender?.alive || time < (nextTeamReport.get(call.team) || 0)) continue;
        const area = lastReportedArea.get(call.team);
        if (area && area.enemy !== call.enemy && time - area.at < 12 && range(area.position,call.observed) < 6) {
          call.report.lastPosition = call.observed;
          continue;
        }
        if (onRadioContact?.(sender, call.enemy) === false) continue;
        call.report.lastPosition = call.observed;
        lastReportedArea.set(call.team, {enemy:call.enemy, position:call.observed, at:time});
        nextTeamReport.set(call.team, time + 5);
        metrics.broadcasts++;
        let best = Infinity;
        for (const ally of controls.values()) {
          if (!ally.bot.alive || ally.bot.team !== call.team || ally.bot === sender || ally.visual ||
              ally.order || onObjective(ally.bot, ally.objective) || ally.contact &&
              (ally.contact.at >= call.at || ally.contact.kind === 'sight' && time-ally.contact.at < 1.1)) continue;
          const distance = range(ally.bot.position,call.position);
          if (distance < best && distance < 25) { best = distance; responder = ally; }
        }
      } else if (sender?.alive) onRadioContact?.(sender, call.enemy);
      for (const brain of controls.values()) {
        if (!brain.bot.alive || brain.bot.team !== call.team || call.sender === brain.bot.id) continue;
        if (tactical) {
          const informational = brain !== responder;
          remember(brain,{kind:'radio', position:call.position, at:call.at, expires:call.at+CONTACT_TIME, uncertainty:2.6, informational},
            'report:'+call.enemy);
          if (informational) {
            if (range(brain.bot.position, call.position) < 16) brain.radioLook = {position:point(call.position), until:time + .9};
            continue;
          }
        }
        if (brain.visual) continue;
        if (brain.contact && (brain.contact.at >= call.at || brain.contact.kind === 'sight' && time - brain.contact.at < 1.1)) continue;
        brain.contact = { kind: 'radio', position: point(call.position), at: call.at, expires: call.at + CONTACT_TIME };
        metrics.shared++;
      }
    }
  }

  function objective(brain) {
    const { bot, ordinal } = brain;
    if (objectiveStrategy) return objectiveStrategy.objective(bot, ordinal, roster, tactical
      ? {knowledge:brain.knowledge,navStatus:brain.navStatus,personality:brain.personality,
         visualThreat:brain.visual && time-brain.visual.seenAt<=.24 ? brain.visual.position : null} : undefined);
    const h = (match.state.objective.hostages || []).filter(p => p.health > 0 && !p.rescued);
    if (bot.team === 'OPS') {
      const busy = new Set();
      const help = recover && recover(bot,roster,busy);
      if (help) return help;
      if (rescue && h.some(p => p.leader === bot.id)) {
        const wait = h.some(p => p.leader === bot.id && p.fear === 'cover');
        return { role: 'escort', position: wait ? point(bot.position) : rescue };
      }
      const human = match.state.players.find(a => a.human && a.team === 'OPS' && a.alive);
      const eligible = roster.filter(a => a.team === 'OPS' && a.alive && !busy.has(a.id) && !h.some(p => p.leader === a.id));
      const helper = human && h.some(p => p.leader === human.id) ? eligible[0] : null;
      if (helper === bot) {
        const destination = rescue || human.position;
        const heading = yawTo(human.position, destination);
        return { role: 'escort-support', position: {
          x: human.position.x - Math.sin(heading) * 1.7,
          y: human.position.y,
          z: human.position.z - Math.cos(heading) * 1.7,
        } };
      }
      const waiting = h.filter(p => !p.leader && p.fear !== 'panic');
      if (waiting.length) {
        const target = waiting[ordinal % waiting.length];
        return { role: 'rescue', position: point(target.position), interact: true, hostageId: target.id,
          mustAdvance: eligible.find(a => a !== helper) === bot };
      }
      return rescue ? { role: 'regroup', position: rescue } : null;
    }
    if (h.some(p => !p.leader) && guard.length) return { role: 'guard', position: guard[ordinal % guard.length] };
    if (rescue) return { role: 'intercept', position: rescue };
    return null;
  }

  function onObjective(bot, goal) {
    const o = match.state.objective;
    return goal?.mustAdvance || goal?.role === 'escort' || o.carrier === bot.id || o.actor === bot.id ||
      o.hostages?.some(h => !h.rescued && h.health > 0 && (h.leader === bot.id || h.actor === bot.id && h.progress > 0));
  }

  function issueOrder(id, sender) {
    if (!['followme', 'holdpos', 'needbackup', 'regroup'].includes(id) || !sender?.alive) return;
    if (phaseTime !== match.state || round !== match.state.round) reset();
    const eligible = [...controls.values()].filter(b => b.bot.alive && b.bot.team === sender.team &&
      !onObjective(b.bot, objective(b))).sort((a, b) =>
      range(a.bot.position, sender.position) - range(b.bot.position, sender.position));
    for (const b of id === 'regroup' ? eligible : eligible.slice(0, 1)) {
      b.order = { id, sender, position: point(id === 'holdpos' ? b.bot.position : sender.position) };
      b.nextPlan = 0;
      release(b);
    }
  }

  function release(brain, delay = 0) {
    if (brain.route) rememberMove(brain,brain.route.position);
    brain.route = null;
    brain.reservation = null;
    brain.reserveUntil = time + delay;
  }

  function selectTactic(brain, contact) {
    if (!tactics || time < nextTactic || time < brain.reserveUntil || time - contact.at > 2) return;
    const distance = horizontal(brain.bot.position, contact.position);
    if (distance < 3 || distance > 28) return;
    nextTactic = time + PLAN_PERIOD;
    const exclude = [];
    for (const other of controls.values()) {
      if (other !== brain && other.bot.team === brain.bot.team && other.bot.alive && other.reservation) exclude.push(point(other.reservation));
    }
    for(const move of brain.recentMoves)if(move.until>time)exclude.push(move.position);
    const covering = [...controls.values()].find(other => other !== brain && other.bot.team === brain.bot.team
      && other.bot.alive && other.visual && time - other.visual.seenAt < .24
      && horizontal(other.visual.position, contact.position) < 4
      && (!tactical || !other.order && !other.route && !other.overwatch && !onObjective(other.bot,other.objective)
        && range(other.bot.position,brain.bot.position)<12 && visible(other.bot.position,brain.bot.position,other.bot,brain.bot))
      && (time - other.lastShotAt <= 1.05 || other.role === 'engage' && other.settle >= .09));
    const boldness=brain.personality?.boldness??brain.movementBias;
    const flankChance=.2+.55*boldness-(brain.lastFlank? .18:0);
    const wantsFlank = distance>7 && covering && motionRoll(brain)<flankChance;
    const side = motionRoll(brain)>.5 ? 1 : -1;
    metrics.tactics++;
    let option = wantsFlank
      ? tactics.findFlank?.(point(brain.bot.position), point(contact.position), { exclude, side })
      : null;
    const flanking=!!option;
    if (!flanking) {
      if (tactical && tactics.findPost) option = tactics.findPost(point(brain.bot.position), {
        centers:[brain.objective?.position,brain.bot.position].filter(finitePoint), threat:point(contact.position),
        exclude,allowLow:true,knowledge:brain.knowledge});
      else option = tactics.findCover?.(point(brain.bot.position), point(contact.position), { exclude, allowLow:true,maxDistance: 8 });
    }
    const position = flanking ? option?.position : option?.cover;
    if (!finitePoint(position) || !flanking && !finitePoint(option.peek) ||
      exclude.some(p => horizontal(p, position) < 2 && (!tactical || Math.abs(p.y-position.y) < 1.4))) {
      brain.reserveUntil = time + between(brain, .8, 1.25);
      return;
    }
    metrics.tacticsAccepted++;
    brain.lastFlank=flanking;
    const length = Number.isFinite(option.pathLength) ? option.pathLength : horizontal(brain.bot.position, position);
    const commitment = clamp(length / 4.6 + (flanking ? 1.25 : 2.3), 2.6, flanking ? 8.8 : 5.3);
    brain.route = { position: point(position), peek: option.peek ? point(option.peek) : null,
      via: 'approach', until: time + commitment, seen: point(contact.position),
      watch: tactical && option.path ? option.watchPoints ?? tactics.watchPoints?.(option.path,brain.knowledge) ?? [] : [], watchIndex:0,
      crouching:!!option.crouching,lookAt:point(option.lookAt||contact.position) };
    brain.reservation = point(position);
    if(tactical && covering && length>2 && range(brain.bot.position,position)>1.6) {
      covering.overwatch={partner:brain,route:brain.route,until:Math.min(time+3.5,brain.route.until)};
      covering.nextPlan=0;
    }
  }

  // Use the existing reachable cover/exit pair. Vary the exposure only where
  // the capsule can travel directly and the new endpoint still sees the lane.
  function beginPeek(brain, r) {
    const {bot, weaponFamily, combatStyle:{aggression}}=brain;
    const cautious=bot.health<40 || time-brain.damagedAt<1.2;
    const close=horizontal(bot.position,r.seen)<10;
    const roll=motionRoll(brain);
    const probe=!brain.visual && (cautious || roll < .30-.22*aggression);
    const wide=!probe && close && !cautious && weaponFamily!=='Sniper' && roll>1-.55*aggression;
    r.kind=r.crouching?'crouch':probe ? (roll<.12?'shoulder':'jiggle') : wide?'wide':'combat';
    r.keepLow=r.crouching && nav?.lineOfSight?.(r.peek,r.seen,.61,1.22);
    r.exit=r.peek;
    if (!r.crouching && (wide || probe)) {
      const scale=wide ? 1.4 : r.kind==='shoulder' ? .62 : .82;
      const exit={x:r.position.x+(r.peek.x-r.position.x)*scale,y:r.peek.y,
        z:r.position.z+(r.peek.z-r.position.z)*scale};
      if (nav?.directWalk?.(r.position,exit) && nav.lineOfSight?.(exit,r.seen,1.22,1.22) &&
          !match.state.players.some(a=>a!==bot && a.team===bot.team && a.alive && range(a.position,exit)<.85))
        r.exit=exit;
      else r.kind='combat';
    }
    r.via='peek';
    r.leftAt=time;
    r.peekUntil=null;
    r.arrivedAt=null;
    r.retreatReason=null;
    r.burstComplete=false;
    r.engaged=false;
    r.until=Math.max(r.until,time+3);
  }

  function updatePeek(brain,r,shifted) {
    const {bot,visual,combatStyle:{aggression}}=brain;
    const ammo=bot.ammo?.[bot.weapon];
    const unavailable=bot.reload || bot.drawUntil>match.state.elapsed || ammo?.ammo===0 ||
      canSense?.(bot)===false || brain.pendingGrenade;
    if (r.via==='hold') {
      // The reload clock can outlast the original maneuver. Preserve the
      // reservation through the actual reload, but never extend a failed path.
      if (bot.reload && horizontal(bot.position,r.position)<.65)
        r.until=Math.max(r.until,time+Math.min(8,bot.reload.remaining||0)+1);
      if (unavailable || time<r.holdUntil || bot.cooldown>.12 || time<brain.nextShot-.12) return;
      if (time<r.holdUntil+.45 && Math.abs(angle(yawTo(bot.position,r.seen)-brain.yaw))>.32) return;
      beginPeek(brain,r);
    }
    if (r.via!=='peek') return;
    const probe=r.kind==='shoulder'||r.kind==='jiggle';
    const reached=range(bot.position,r.exit)<.46;
    // Smoke or an obstructed line must not postpone the exposure limit.
    if (reached) r.arrivedAt??=time;
    if (!r.peekUntil && reached && canSeePoint(brain,r.seen)) {
      metrics.peeks++;
      const counts=metrics.combat.peeks;
      counts[r.kind]=(counts[r.kind]||0)+1;
      r.peekUntil=time+(probe ? (r.kind==='shoulder'?.13:.23) : .76+.36*aggression+(r.kind==='wide'?.22:0));
    }
    if (visual && visual.seenAt>=r.leftAt) r.engaged=true;
    const blocked=reached && visual && tactics?.barrelBlocker?.(bot.position,visual.aimPoint,
      {muzzleHeight:eyeHeight(bot),allies:match.state.players.filter(a=>a!==bot && a.alive && a.team===bot.team)});
    const obscured=!r.peekUntil && r.arrivedAt!=null && time-r.arrivedAt>=(probe?.14:.24);
    const reason=brain.damagedAt>=r.leftAt?'damage':unavailable?'unready':shifted?'shifted':r.burstComplete?'burst':
      blocked?'blocked':obscured?'obscured':r.engaged&&!visual?'lost':
      time>=(r.peekUntil??Infinity)||time>=r.until-.85?'timeout':null;
    if (reason) {
      r.via='retreat';
      r.retreatReason=reason;
      r.until=Math.max(r.until,time+1.2);
      const counts=metrics.combat.retreats;
      counts[reason]=(counts[reason]||0)+1;
    }
  }

  function tacticalGoal(brain, contact) {
    const r = brain.route;
    if (!r) return null;
    const shifted=horizontal(r.seen,contact.position)>6;
    const committed=tactical && (r.via==='peek'||r.via==='retreat'||(r.via==='hold' && brain.bot.reload));
    if (time > r.until || (shifted && !committed)) {
      release(brain, 1.1);
      return null;
    }
    if (r.via === 'approach' && horizontal(brain.bot.position, r.position) < .65) {
      if (!r.peek) { metrics.flankReached++; release(brain, .8); return null; }
      metrics.coverReached++;
      r.via = 'hold';
      r.holdUntil = time + (r.crouching?.48:.16) + motionRoll(brain)*.42;
      r.until = Math.max(r.until,time+3.2);
    }
    if (tactical && r.peek) {
      updatePeek(brain,r,shifted);
    } else {
      if(r.via==='hold'&&time>=r.holdUntil)r.via='peek';
      if(r.via==='peek'&&!r.peekUntil&&range(brain.bot.position,r.peek)<.46&&
          canSeePoint(brain,r.seen)){
        metrics.peeks++;
        r.peekUntil=time+.25+motionRoll(brain)*.6;
      }
      if (r.via === 'peek' && (time >= (r.peekUntil??Infinity)||time>=r.until-.75)) r.via = 'retreat';
    }
    if (r.via === 'retreat' && range(brain.bot.position,r.position)<.45) {
      if(r.peekUntil)metrics.coverReturns++;
      if (tactical && !shifted && (r.retreatReason==='lost'||r.retreatReason==='timeout') &&
          r.peekUntil && !r.repeated && !r.crouching && !r.burstComplete &&
          r.engaged && brain.damagedAt<r.leftAt && brain.bot.health>45 &&
          time-contact.at<1.5 && motionRoll(brain)<brain.combatStyle.aggression*.6) {
        r.via='hold';
        r.repeated=true;
        r.holdUntil=time+.38+motionRoll(brain)*.45;
        r.until=time+3.5;
      } else {
        release(brain, .85);
        return null;
      }
    }
    return { role: !r.peek ? 'flank' : r.via === 'peek' ? 'peek' : 'cover',
      ...(tactical && r.peek ? {peekKind:r.kind,walking:r.via==='peek' && r.kind!=='wide' && r.kind!=='jiggle'} : {}),
      crouching:!!(r.crouching && (r.via==='peek' ? tactical && r.keepLow : horizontal(brain.bot.position,r.position)<1.1)),
      phase:r.via, lookAt:r.lookAt, position: r.via === 'peek' ? r.exit || r.peek : r.position };
  }

  function investigationPoint(brain, contact) {
    if (!tactical || !nav?.estimate) return contact.position;
    const from=brain.bot.position, clue=contact.position, previous=brain.investigation;
    const failed=brain.navStatus?.state==='failed' ? brain.navStatus.target : null;
    const revision=nav.mapRevision?.();
    if (previous && previous.revision===revision && range(previous.clue,clue)<1 &&
        range(previous.origin,from)<4 && time<previous.until &&
        !(failed && previous.position && range(failed,previous.position)<.7)) return previous.position;
    const accessible=p=>(!failed || range(failed,p)>=.7) && nav.estimate(from,p,{profile:'fast'}).reachable;
    let position=null;
    if (accessible(clue)) position=clue;
    else {
      // A sound or delayed radio estimate can land inside a wall, above a
      // walkway or outside the map. Investigate from nearby supported feet.
      const nearby=nav.interactionPoints?.(clue,2.5) || [];
      const ordered=nearby.filter(p=>Math.abs(p.y-clue.y)<1.1 && range(p,clue)>.1)
        .sort((a,b)=>range(a,clue)-range(b,clue));
      position=ordered.slice(0,4).find(accessible) || null;
    }
    brain.investigation={clue:point(clue),origin:point(from),revision,
      position:position && point(position),until:time+2.65};
    return brain.investigation.position;
  }

  function propose(brain) {
    metrics.plans++;
    const bot = brain.bot;
    const goal = objective(brain);
    brain.objective = goal;
    const local = positioning?.choose(bot, goal, {
      sight: brain.visual && time - brain.visual.seenAt <= .24 && canSense?.(bot) !== false ? brain.visual : null,
      contact: brain.contact?.expires > time ? brain.contact : null, now: time, previousTarget:brain.target,
      random: () => random(brain), navStatus: brain.navStatus ?? nav?.status?.(bot),
      priority: !!(onObjective(bot, goal) || brain.order || brain.utilityFollow || brain.overwatch),
    });
    if (brain.order) {
      const { id, sender, position } = brain.order;
      if (!sender.alive || onObjective(bot, goal)) brain.order = null;
      else {
        const destination = id === 'holdpos' ? position : sender.position;
        const arrived = range(bot.position, destination) < (id === 'holdpos' ? .35 : 1.8);
        brain.role = 'radio-' + id;
        brain.target = { role: brain.role, position: point(arrived ? bot.position : destination) };
        brain.search = null;
        if (arrived && id === 'needbackup') brain.order = null;
        return;
      }
    }
    const contact = brain.contact;
    if(tactical && brain.overwatch) {
      const {partner,route,until}=brain.overwatch;
      if(time<until && partner.bot.alive && partner.route===route && route.via==='approach' &&
        !onObjective(bot,goal) && !brain.order && time-brain.damagedAt>.35) {
        brain.target={role:'crossing-support',coverPartnerId:partner.bot.id,position:point(bot.position),lookAt:point(route.seen)};
        brain.role=brain.target.role;
        return;
      }
      brain.overwatch=null;
    }
    if(tactical && goal?.role==='contest-site') {
      if(brain.reservation)release(brain);
      brain.target=goal;
      brain.role=goal.role;
      return;
    }
    if (tactical && (goal?.mustAdvance || goal?.role === 'escort' || match.state.objective.actor === bot.id)) {
      if (brain.reservation) release(brain);
      brain.search = null;
      brain.utilityFollow = null;
      brain.target = goal;
      brain.role = goal?.role || 'hold';
      return;
    }
    if (tactical && brain.utilityFollow) {
      const follow=brain.utilityFollow;
      if (time >= follow.until || brain.visual && range(bot.position,brain.visual.position) < 8 || brain.damagedAt >= follow.at) {
        brain.utilityFollow=null;
      } else if (!follow.ready) {
        brain.role='utility-wait';
        brain.target=null;
        return;
      } else if (range(bot.position,follow.position) > 1) {
        brain.role=follow.item==='stun_grenade' ? 'flash-entry' : 'smoke-cross';
        brain.target={role:brain.role,position:follow.position,navigation:{profile:'fast'}};
        return;
      } else brain.utilityFollow=null;
    }
    if (local) {
      if (brain.reservation) release(brain);
      brain.search = null;
      brain.role = local.role;
      brain.target = local;
      return;
    }
    if (!contact || time >= contact.expires) {
      if (contact) {
        brain.search = { position: point(contact.position), until: time + between(brain, .55, 1.15) };
        brain.contact = null;
        metrics.searches++;
      }
      if (brain.route && goal?.role !== 'escort' && !goal?.mustAdvance) {
        const committed = tacticalGoal(brain, { position: brain.route.seen });
        if (committed) { brain.target = committed; brain.role = committed.role; return; }
      }
      if (brain.reservation) release(brain);
      if (tactical && brain.search && canSeePoint(brain,brain.search.position) &&
        Math.abs(angle(yawTo(bot.position,brain.search.position)-brain.yaw)) < .18) {
        brain.checked.add(passageKey(brain.search.position));
        if (brain.checked.size > 16) brain.checked.delete(brain.checked.values().next().value);
        brain.search = null;
      }
      if (brain.search && time < brain.search.until && goal?.role !== 'escort' &&
          !(goal?.role === 'defuse' && goal.interact)) {
        brain.target = null;
        brain.role = 'search';
      } else {
        brain.search = null;
        brain.target = goal;
        brain.role = goal?.role || 'hold';
        if (goal && !onObjective(bot,goal)) considerEquipment(brain);
      }
      return;
    }
    brain.search = null;
    if (goal?.role === 'escort' || goal?.mustAdvance ||
        goal?.role === 'escort-support' && !brain.visual) {
      if (brain.reservation) release(brain);
      brain.target = goal;
      brain.role = goal.role;
      return;
    }

    const distance = range(bot.position, contact.position);
    if (bot.weapon === 'combat_knife' && !loadedGun(bot,brain.travelGun) && brain.visual && distance > KNIFE_APPROACH_DISTANCE) {
      if (brain.reservation) release(brain);
      brain.target = { position: point(contact.position) };
      brain.role = 'close-range';
      return;
    }
    const sniperInPosition=tactical && brain.weaponFamily==='Sniper' && distance>15 &&
      time-brain.damagedAt>1.2 && brain.visual;
    if (!brain.route && !sniperInPosition && (brain.visual || contact.kind === 'sight'))
      selectTactic(brain, contact);
    const maneuver = tacticalGoal(brain, contact);
    if (maneuver) {
      brain.target = maneuver;
      brain.role = maneuver.role;
      return;
    }
    // Fight from a settled position when the opponent is comfortably in range.
    // Otherwise move to a recorded observation or continue the map objective.
    const engagement=tactical?(engagementRange[brain.weaponFamily]??14)+(brain.personality.patience-.5)*3:14;
    if (brain.visual && (distance<engagement || tactical && brain.role==='engage' && distance<=engagement+2) && canSense?.(bot) !== false) {
      brain.target = null;
      brain.role = 'engage';
    } else {
      if (distance > 2 && time - contact.at < (brain.visual ? 1 : 2.65)) {
        const approach=investigationPoint(brain,contact);
        if (approach && range(bot.position,approach)>.3) {
          brain.target={position:approach};
          brain.role='investigate';
          return;
        }
      }
      brain.target = goal;
      brain.role = goal?.role || 'search';
    }
  }

  function recoveryUnsafe(brain) {
    return !!brain.visual || brain.contact?.expires > time || time - brain.damagedAt < 3;
  }

  function canRecoverWeapon(bot) {
    const brain = controls.get(bot.id);
    if (!brain) return false;
    // Movement can bring the bot into sight after its last scheduled perception.
    if (!recoveryUnsafe(brain)) perceive(brain);
    if (!recoveryUnsafe(brain)) return true;
    if (brain.role === 'recover-weapon') {
      brain.loot = null;
      brain.nextPlan = 0;
    }
    return false;
  }

  function considerEquipment(brain) {
    const {bot} = brain, economy = match.botRecovery || match.botEconomy;
    if (!economy || brain.order || recoveryUnsafe(brain)) return;
    if (brain.failedDrop && time >= brain.failedDrop.retry &&
      (range(brain.failedDrop.origin,bot.position)>1 || nav?.mapRevision?.() !== brain.failedDrop.revision))
      brain.failedDrop=null;
    const canSeeDrop = (from,to) => to !== brain.failedDrop?.drop?.position && canSeePoint(brain,to,{hitboxScale:.1});
    if (brain.loot && (!match.state.drops?.includes(brain.loot) || !canSeeDrop(brain.bot.position,brain.loot.position))) brain.loot = null;
    if (time >= brain.nextScavenge && nav?.estimate && match.state.drops?.length) {
      brain.nextScavenge = time + .8;
      brain.loot = economy.findRecovery?.(bot,{visible:canSeeDrop,
        pathLength:(from,to)=>nav.estimate(from,to,{profile:'fast'})?.distance ?? Infinity, maxDistance:9});
    }
    if (brain.loot) {
      brain.role = 'recover-weapon';
      brain.target = {role:brain.role, position:point(brain.loot.position), drop:brain.loot};
      return;
    }
    if (!tactical) return;
    const current = globalThis.CZ?.weaponProfile?.(bot.weapon);
    const ally = brain.support;
    if (!(current?.category === 'Pistol' || bot.weapon === 'combat_knife') || !ally || time-ally.at > 1.5 ||
      range(bot.position,ally.position) > 10) return;
    const spacing = horizontal(bot.position,ally.position);
    // Stay behind the observed ally. Do not follow their live position through geometry.
    const step = spacing > 2.7 ? (spacing-2.4)/spacing : 0;
    brain.role = 'armed-support';
    brain.target = {role:brain.role, allyId:ally.id, position:{x:bot.position.x+(ally.position.x-bot.position.x)*step,
      y:step ? ally.position.y : bot.position.y,z:bot.position.z+(ally.position.z-bot.position.z)*step}};
    // A marked guard post allows the pistol carrier to cover a visible partner
    // in place when the final approach is occupied.
    const holdDistance = brain.objective?.supportHoldDistance;
    if (step && holdDistance > 0 && brain.objective.role === 'guard' && brain.navStatus?.state === 'failed') {
      const partner = match.getPlayer(ally.id);
      if (partner?.alive && Math.abs(bot.position.y - partner.position.y) < .4 &&
          range(bot.position, partner.position) <= holdDistance && canSeePoint(brain, partner.position, partner)) {
        brain.target.position = point(bot.position);
        brain.target.lookAt = point(partner.position);
      }
    }
  }

  function plan(brain) {
    if (!tactical) return propose(brain);
    brain.weaponFamily=globalThis.CZ?.weaponProfile?.(brain.travelGun || brain.bot.weapon)?.category??'Other';
    brain.knowledge = buildKnowledge(brain);
    brain.navStatus = nav?.status?.(brain.bot);
    const previous = brain.intention, oldTarget = brain.target, oldRole = brain.role, oldRoute = brain.route;
    if (brain.navStatus?.state === 'failed' && !brain.handledFailure) {
      if (oldTarget?.drop) {
        brain.failedDrop={drop:oldTarget.drop,origin:point(brain.bot.position),revision:nav?.mapRevision?.(),retry:time+3};
        brain.loot=null;
      }
      release(brain,3);
      brain.handledFailure = true;
      roundMetrics.routeFailures++;
    } else if (brain.navStatus?.state !== 'failed') brain.handledFailure = false;
    if (!brain.visual && (!brain.contact || brain.contact.expires <= time)) {
      let best;
      for (const c of brain.contacts.values()) if (c.kind !== 'damage' && !c.informational && (!best || c.at > best.at)) best = c;
      if (best) brain.contact = {...best,position:point(best.position)};
    }
    propose(brain);
    const goal = brain.target, name = brain.role;
    const identity = goal?.drop ?? goal?.allyId ?? goal?.hostageId ?? goal?.logicalId ??
      goal?.site ?? (['engage','investigate','close-range'].includes(name) ? brain.visual?.id ?? previous?.subject : null);
    const changed = !previous || previous.name !== name || previous.subject !== identity;
    const urgent = onObjective(brain.bot,brain.objective);
    const phaseTransition = (!!oldRoute && (oldRoute !== brain.route || oldTarget?.phase !== goal?.phase)) ||
      ((oldTarget?.localPosition || goal?.localPosition) && oldTarget?.logicalId !== goal?.logicalId);
    const invalid = oldRole === 'recover-weapon' && (!oldTarget?.drop || !brain.loot || !match.state.drops?.includes(oldTarget.drop)) ||
      oldRole === 'engage' && !brain.visual || oldRole.startsWith('radio-') && !brain.order ||
      oldRole === 'armed-support' && (!brain.support || time-brain.support.at > 1.5) ||
      oldRole === 'utility-wait' && (!brain.utilityFollow || brain.utilityFollow.ready);
    const danger = !!brain.visual && !['engage','close-range','cover','peek','flank','investigate'].includes(oldRole);
    const reason = urgent ? 'objective' : brain.navStatus?.state === 'failed' ? 'route-failed' : invalid ? 'invalid' :
      phaseTransition ? 'maneuver' : danger ? 'contact' : brain.order ? 'radio-order' : brain.utilityFollow ? 'utility' : 'plan';
    brain.proposed = name;
    if (changed && previous && time-previous.since < .6 && reason === 'plan') {
      brain.role = oldRole;
      brain.target = oldTarget;
      // Proposals may allocate a new maneuver. Keep the accepted reservation coherent.
      if (oldRoute !== brain.route) {
        brain.route = oldRoute;
        brain.reservation = oldRoute?.position || null;
      }
    } else if (changed) {
      brain.intention = {name,subject:identity,since:time,reason};
      if (previous) roundMetrics.intentionChanges++;
    }
    const navigation = brain.target?.navigation || {};
    const escort = brain.role === 'escort';
    const profile = navigation.profile || (urgent || !brain.knowledge.contacts.length ? 'fast' : 'safe');
    brain.navContext = {...navigation,profile,knowledge:brain.knowledge,urgent: navigation.urgent ?? urgent, escort,
      intention:brain.intention?.name};
    brain.cautious = false;
    const places = histories.get(brain.bot.id);
    if (places.size && brain.target?.position && !brain.navContext.urgent && !brain.visual) {
      const from = brain.bot.position, waypoint=brain.navStatus?.waypoint;
      const to = waypoint && horizontal(from,waypoint) > .5 ? waypoint : brain.target.position;
      const length = horizontal(from,to);
      if (length > .25) {
        const advance = Math.min(length,4)/length;
        const ahead = {x:from.x+(to.x-from.x)*advance,y:from.y+(to.y-from.y)*advance,z:from.z+(to.z-from.z)*advance};
        const approaching = places.get(localPassage(places,from,passageKey(from)))?.learned ||
          places.get(localPassage(places,ahead,passageKey(ahead)))?.learned;
        // A first waypoint can turn sideways around a dangerous lane. Keep the
        // slower gait long enough to take a full stride as the bot turns.
        if (approaching) brain.cautionUntil = time+1.2;
        brain.cautious = time < (brain.cautionUntil || 0);
      }
    }
    if (time >= brain.nextUtility && !urgent && !brain.order && !brain.bot.reload && !brain.utilityFollow) proposeGrenade(brain);
  }

  function planTravel(brain) {
    const traveling=brain.target?.position && !brain.navContext.urgent && !brain.visual && !brain.route &&
      (!brain.order||brain.order.id==='followme') && !brain.target.coverPartnerId && horizontal(brain.bot.position,brain.target.position)>1.5;
    if (traveling) {
      const family=brain.weaponFamily,patience=brain.personality?.patience??(.30+.40*brain.movementBias);
      const key=[round,brain.bot.id,brain.role,family].join('/');
      if(brain.travelStyle?.key!==key) {
        // Separate route draws from the stream used by perception and aim.
        let hash=Number(seed)>>>0;
        for(let i=0;i<key.length;i++)hash=Math.imul(hash^key.charCodeAt(i),16777619);
        hash=Math.imul(hash^(hash>>>16),2246822507)>>>0;
        brain.travelStyle={key,round,family,patience,choice:(hash>>>16)/65536,pivot:(hash&65535)/65536};
      }
      brain.navContext.routeStyle=brain.travelStyle;
      const path=tactical && nav?.upcomingPath?.(brain.bot);
      if(tactical && path?.length && brain.bot.onGround!==false) {
        // Follow the local floor on stairs and ramps. The objective can be
        // several storeys away, so its elevation is a poor travel sightline.
        const from=brain.bot.position,ahead=path.find(p=>horizontal(from,p)>=3);
        if(ahead && Math.abs(ahead.y-from.y)<1.5 && horizontal(from,ahead)<5)
          brain.navContext.travelPitch=Math.atan2(ahead.y+1.35-from.y-eyeHeight(brain.bot),horizontal(from,ahead));
      }
      // A bot assigned to use an objective still checks visible openings.
      // Predicted corners can otherwise slow or divert a rescue approach.
      if(brain.target.interact && brain.scan?.corner)brain.scan=null;
      if(tactical && !brain.target.interact && tactics?.travelCorner && !brain.contact && !brain.search && !brain.target.scanLookAt) {
        const bot=brain.bot, revision=nav?.mapRevision?.()??0;
        const heights={eyeHeight:eyeHeight(bot),muzzleHeight:eyeHeight(bot)};
        if(brain.scan?.corner && (brain.scan.revision!==revision || brain.scan.role!==brain.role))brain.scan=null;
        if(!brain.scan && bot.onGround!==false && time>=(brain.nextCorner??0)) {
          const corner=tactics.travelCorner(bot.position,path,brain.travelStyle,brain.checked,heights);
          if(corner) {
            brain.scan={corner,position:point(corner.position),observed:0,until:time+1.65,revision,role:brain.role};
            brain.nextCorner=time+2;
            roundMetrics.anticipatedCorners=(roundMetrics.anticipatedCorners??0)+1;
          }
        }
        const scan=brain.scan;
        if(scan?.corner) {
          const edge=tactics.cornerAim(bot.position,scan.corner,heights);
          if(!edge)brain.scan=null;
          else {
            scan.aimPoint=edge.aimPoint;
            scan.open=edge.open;
            // A predicted opening alone must never trigger an entry jump.
            if(edge.open && !scan.entered && canSeePoint(brain,scan.position)) {
              scan.entered=true;
              brain.newOpening=scan;
              brain.nextTravelScan=time+1;
            }
          }
        }
      }
      if (!brain.contact&&!brain.search&&!brain.scan&&time>=(brain.nextTravelScan??0)) {
        brain.nextTravelScan=time+.65+(1-patience)*.65+brain.travelStyle.pivot*.35;
        const scan=tactics?.travelWatch?.(brain.bot.position,tactical?path:nav?.upcomingPath?.(brain.bot),brain.travelStyle,brain.checked);
        if(scan) {
          brain.scan={position:point(scan),until:time+1.15,observed:0};
          brain.newOpening=brain.scan;
          brain.nextTravelScan=brain.scan.until+.5;
        }
      }
    } else brain.scan=null;
  }

  function motionRoll(brain) {
    brain.motionSeed=(Math.imul(brain.motionSeed,1664525)+1013904223)>>>0;
    return brain.motionSeed/4294967296;
  }
  function rememberMove(brain,position) {
    brain.recentMoves=brain.recentMoves.filter(m=>m.until>time&&horizontal(m.position,position)>.7).slice(-3);
    brain.recentMoves.push({position:point(position),until:time+3});
  }
  function allyScreensSector(bot,from,to) {
    const distance=horizontal(from,to);
    if(distance<.5)return false;
    const dx=(to.x-from.x)/distance,dz=(to.z-from.z)/distance;
    return match.state.players.some(ally=>{
      if(ally===bot||!ally.alive||ally.team!==bot.team)return false;
      const p=ally.position,x=p.x-from.x,z=p.z-from.z,along=x*dx+z*dz;
      return along>.2&&along<Math.min(distance,6)&&Math.abs(x*dz-z*dx)<.45&&
        Math.abs(p.y-from.y-(to.y-from.y)*along/distance)<.8&&
        (nav?.lineOfSight?.(from,p)??true);
    });
  }

  // These are local adjustments to the accepted order. Urgent interactions,
  // special geometry and map-authored positions retain their own movement.
  function holdOpening(brain) {
    if (!tactics?.chooseWatchPost) return false;
    const {bot, target, role, navContext} = brain, from = bot.position;
    const objective = match.state.objective;
    const waitingEscort = role === 'escort' && target && range(from,target.position) < .18;
    const waitingInPlace = target && range(from,target.position) < .04 &&
      ['regroup','retake-regroup','escort-support','armed-support'].includes(role);
    const pinned = waitingEscort || waitingInPlace || role==='payload-support' ||
      !!(target?.localPosition || target?.coverPartnerId || brain.order);
    const previous = brain.watchPost;
    const anchor = target?.watchAnchor || target?.position || previous?.anchor || from;
    // An escort slot or cart that is still advancing is a moving objective.
    // Diverting to a new local post at every step makes followers double back.
    const mobile = ['payload-support','bomb-escort','escort-support','radio-followme','armed-support'].includes(role);
    if (mobile && (!brain.holdArrival || brain.holdArrival.role!==role || range(brain.holdArrival.position,anchor)>.12))
      brain.holdArrival={role,position:point(anchor),since:time};
    if (!mobile) brain.holdArrival=null;
    const revision = nav?.mapRevision?.() ?? 0;
    const same = previous && previous.role === role && previous.revision === revision &&
      range(previous.anchor,anchor) < .55 && previous.logicalId === target?.logicalId;
    const grounded = Math.abs(from.y-anchor.y) < .75;
    const arrived = horizontal(from,anchor) <= (same ? 3.2 : pinned ? .42 : target?.lookAt ? 1.85 : .65);
    if (!grounded || !arrived || (mobile && time-brain.holdArrival.since<.65) ||
        brain.route || brain.utilityFollow || brain.navStatus?.state === 'special' ||
        brain.visual || (brain.contact?.expires > time || brain.search) && !target?.watchOpening ||
        target?.interact || target?.drop ||
        objective?.actor === bot.id || objective?.action?.playerId === bot.id ||
        ((navContext.urgent || target?.mustAdvance) && !waitingEscort) ||
        (target?.localPosition && !target.watchOpening) || (!target && role !== 'hold')) {
      brain.watchPost = null;
      brain.watchRetry = 0;
      return false;
    }
    const allies = match.state.players.filter(a => a !== bot && a.alive && a.team === bot.team &&
      horizontal(a.position,from) < 23 && Math.abs(a.position.y-from.y) < 10);
    const options = {eyeHeight:eyeHeight(bot), muzzleHeight:eyeHeight(bot), allies,
      crouching:!!bot.crouching, hint:target?.lookAt, authored:!!target?.watchOpening, frame:target?.frame,
      approach:map.spawns?.[bot.team === 'OPS' ? 'MRC' : 'OPS']?.[0],
      radius:pinned ? 0 : 2.4, bias:brain.movementBias};
    let post = same ? previous : null;
    if (post) {
      // A step can put the last nav cell a few centimetres out of reach of
      // the preferred post. Hold the actual floor only if both rays are clear.
      const distance=range(from,post.position);
      const settled=tactical && !pinned && bot.onGround && distance<1 && brain.stalledTime>=.5;
      const origin = distance < .35 || settled ? from : post.position;
      const obstruction = tactics.watchBlocker(origin,post.aimPoint,options);
      if (settled && !obstruction) post.position=point(from);
      post.blocker = obstruction;
      if (!obstruction) post.blockedSince = null;
      else if (post.blockedSince == null) post.blockedSince = time;
      // A passing teammate keeps their right of way. Recheck the current bodies
      // before giving up a good post, even when the map cache hasn't changed.
      if (obstruction && (obstruction.kind !== 'ally' || time-post.blockedSince >= .6-1e-8) &&
          time >= (brain.watchRetry || 0)) post = null;
    }
    if (!post && time >= (brain.watchRetry || 0)) {
      options.claims = allies.map(ally => controls.get(ally.id)?.watchPost).filter(Boolean);
      const choice = tactics.chooseWatchPost(from,pinned ? from : anchor,options);
      post = choice && {...choice, anchor:point(anchor), role, revision, logicalId:target?.logicalId, blockedSince:null};
      // Retain the assigned position if there is currently no clear alternative.
      if (!choice && same) post = previous;
      brain.watchRetry = choice ? 0 : time+.7;
    }
    brain.watchPost = post;
    brain.scan = brain.newOpening = brain.motion = null;
    if (post) brain.target = {...target, role, watchAnchor:post.anchor, position:post.position,
      walking:true};
    return !!post || !target?.localPosition;
  }

  // Keep local footwork separate from the order, route and remembered enemy.
  // Only a fresh visual sample can start or extend a duel.
  function combatMotion(brain,previous) {
    const {bot,visual,role,weaponFamily:family}=brain;
    if(!visual || time-visual.seenAt>.24 || canSense?.(bot)===false || !bot.onGround ||
        brain.order || brain.pendingGrenade || brain.target?.interact || brain.target?.mustAdvance ||
        bot.weapon==='combat_knife' || !['engage','investigate'].includes(role))return null;
    const from=bot.position, distance=horizontal(from,visual.position);
    const precision=['Sniper','Rifle','Machine gun'].includes(family);
    const {aggression}=brain.combatStyle;
    const same=previous?.duel===visual.id && previous.role===role;
    if(role==='investigate') {
      // At long range alternate a firing pause with a short advance. A new
      // objective or lost contact immediately hands movement back to the route.
      if(!precision || distance<10 || !brain.target?.position)return null;
      if(same && time<previous.until)return previous;
      const halt=!same || !previous.halt;
      return {duel:visual.id,role,halt,until:time+(halt?1.35-.5*aggression:.45+.4*aggression)};
    }
    const m=same ? previous : {duel:visual.id,role,origin:point(from),next:time,
      side:motionRoll(brain)<.5?-1:1,decided:time};
    const hurt=brain.damagedAt>m.decided;
    const screened=allyScreensSector(bot,from,visual.position);
    const lowLane=()=>nav?.lineOfSight?.(from,visual.aimPoint,.61,0);
    if(m.position && time<m.until && brain.navStatus?.state!=='failed' &&
        m.revision===(nav?.mapRevision?.()??0))return m;
    if(m.crouch && time<m.until && !hurt && !screened && lowLane())return m;
    m.position=null;
    m.crouch=false;
    // First brake and shoot. Move between bursts, or sooner if taking fire
    // or a teammate screens the shot. Never shuffle on every perception tick.
    const pause=!brain.burstLeft && brain.lastShotAt>m.decided;
    if(time<m.next || !(pause||hurt||screened))return m;
    m.decided=time;
    m.next=time+1.6-.6*aggression+motionRoll(brain)*.4;
    if(!hurt && !screened && precision && distance>7 && (bot.speed||0)<.5 &&
        motionRoll(brain)<.7-.4*aggression && lowLane()) {
      // Hold through the .4 s hull transition and at least one firing window.
      m.crouch=true;
      m.until=time+.85+motionRoll(brain)*.35;
    } else if(tactics?.stepOut && distance>1.5 &&
        (hurt || screened || family!=='Sniper' && motionRoll(brain)<.42+.52*aggression)) {
      const occupied=[];
      for(const ally of match.state.players) {
        if(ally===bot || ally.team!==bot.team || !ally.alive)continue;
        occupied.push(ally.position);
        const claim=controls.get(ally.id)?.motion;
        if(claim?.position && claim.until>time)occupied.push(claim.position);
      }
      const step=tactics.stepOut(from,visual.position,m.side,occupied);
      if(step && Math.abs(step.y-from.y)<.4 && horizontal(m.origin,step)<2.6 &&
          !allyScreensSector(bot,step,visual.position)) {
        m.position=point(step);
        m.from=point(from);
        m.side=-m.side;
        m.until=time+.85;
        m.revision=nav?.mapRevision?.()??0;
      }
    }
    return m;
  }

  function planMotion(brain) {
    const bot=brain.bot, target=brain.target, from=bot.position, role=brain.role;
    if(!tactical) {
      brain.weaponFamily=globalThis.CZ?.weaponProfile?.(bot.weapon)?.category??'Other';
      brain.navStatus=nav?.status?.(bot);
      brain.navContext={...target?.navigation,urgent:!!(target?.navigation?.urgent||onObjective(bot,brain.objective))};
    }
    if (holdOpening(brain)) return;
    const context=brain.navContext;
    const locked=context.urgent||target?.localPosition||target?.interact&&range(from,target.position)<3.5||
      bot.reload||brain.utilityFollow||brain.overwatch||target?.watchOpening||brain.navStatus?.state==='special';
    const prev=brain.motion;
    const enemy=brain.visual?.id??null;
    const anchor=target?.position;
    const key=role+'/'+(enemy??'')+'/'+(brain.order?.id??'');
    const stationaryOrder=prev?.guardPost&&prev.key===key&&!enemy&&!(brain.contact?.expires>time)&&
      !brain.route&&anchor&&range(prev.anchor,anchor)<.45&&
      prev.revision===(nav?.mapRevision?.()??0)&&prev.damagedAt>=brain.damagedAt&&
      (!target.lookAt||range(target.lookAt,prev.lookAt)<1)&&brain.navStatus?.state!=='failed'&&
      !allyScreensSector(bot,prev.position,prev.lookAt);
    brain.newOpening=null;
    if(!locked&&!stationaryOrder)planTravel(brain);
    else brain.scan=null;
    brain.motion=null;
    if(locked||brain.route)return;
    if(tactical) {
      brain.motion=combatMotion(brain,prev);
      if(brain.motion)return;
    }
    // Revisit the scenery when the assignment or its cover changes. Expiring
    // a timer at a good post must not send the sentry back to the order anchor.
    if(stationaryOrder&&prev.until<=time&&
        !match.state.players.some(a=>a!==bot&&a.alive&&a.team===bot.team&&range(a.position,prev.position)<1))
      prev.until=time+4;
    const keep=prev&&(!prev.guardPost||stationaryOrder)&&!brain.newOpening&&prev.key===key&&prev.until>time&&brain.navStatus?.state!=='failed'&&
      (prev.damagedAt??-Infinity)>=brain.damagedAt&&(!prev.anchor||anchor&&range(prev.anchor,anchor)<1.25);
    if(keep&&(prev.hold||!prev.position||horizontal(from,prev.position)>.35||prev.entryJump&&bot.onGround===false)) {
      brain.motion=prev;
    } else {
      if(prev?.position&&horizontal(from,prev.from)>.55)rememberMove(brain,prev.from);
      if(time<(brain.nextMotion??0)&&!brain.newOpening&&prev?.key===key&&!prev.guardPost)return;
      const side=brain.travelStyle?.pivot<.5?-1:1;
      const allies=match.state.players.filter(a=>a!==bot&&a.alive&&a.team===bot.team&&
        Math.abs(a.position.y-from.y)<1.3&&horizontal(a.position,from)<8);
      const occupied=allies.map(a=>a.position);
      for(const ally of allies) {
        const claim=controls.get(ally.id)?.motion;
        if(claim?.position&&claim.until>time)occupied.push(claim.position);
      }
      const avoid=brain.recentMoves.filter(m=>m.until>time).at(-1)?.position;
      const route=nav?.upcomingPath?.(bot);
      const gap=anchor?horizontal(from,anchor):0;
      const remembered=brain.contact?.kind==='sight'&&brain.contact.expires>time?brain.contact.position:null;
      const focus=brain.visual?.position||remembered||target?.lookAt||(role==='guard'?map.spawns?.OPS?.[0]:null);
      let motion=null;
      if(brain.newOpening&&route?.length && bot.onGround && bot.weapon!=='combat_knife') {
        const sector=passageKey(brain.newOpening.position);
        const chance=.10+.14*(brain.personality?.boldness??brain.movementBias);
        if(time>=(brain.nextEntry??0)&&brain.lastJumpSector!==sector&&motionRoll(brain)<chance) {
          const landing=route.find(p=>horizontal(from,p)>=2&&horizontal(from,p)<=4.5);
          if(landing&&nav?.validateEntryJump?.(bot,landing)){
            motion={position:point(landing),entryJump:true,lookAt:brain.newOpening.position,gait:'run',duration:1.15};
            brain.nextEntry=time+7+motionRoll(brain)*5;
            brain.lastJumpSector=sector;
          }
        } else if(brain.lastJumpSector===sector)brain.lastJumpSector=null;
      }
      if(!motion&&anchor&&gap>3&&!brain.visual&&!brain.contact&&route?.length){
        const lane=tactics?.travelLane?.(from,route,side,occupied,avoid);
        if(lane)motion={...lane,lane:true,gait:brain.scan?'walk':null,duration:1.5};
        else if(!brain.scan&&time>=(brain.yieldAgain??0)&&allies.some(a=>{
          const dx=(anchor.x-from.x)/gap,dz=(anchor.z-from.z)/gap;
          const x=a.position.x-from.x,z=a.position.z-from.z,along=x*dx+z*dz;
          return (a.botMoving||a.speed>.2)&&along>.15&&along<2.3&&Math.abs(x*dz-z*dx)<.9;
        })){
          motion={wait:true,duration:.35+motionRoll(brain)*.25};
          brain.yieldAgain=time+1.4;
        }
      }
      const holding=focus&&((!target&&role==='engage')||(anchor&&gap<2.6&&
        ['guard','site-defense','postplant','defuse-cover','radio-holdpos'].includes(role))||
        (remembered&&!brain.visual&&role==='investigate'));
      if(!motion&&holding) {
        // An occluded sector or a teammate directly ahead merits a short side
        // step. A good existing view is allowed to stay still.
        const screened=allyScreensSector(bot,from,focus);
        const covered=anchor&&gap<2.6&&role!=='radio-holdpos'&&tactics?.protectedPost?.(anchor,focus,occupied);
        if(covered&&Math.abs(covered.y-from.y)<.5&&(!avoid||horizontal(covered,avoid)>.8)&&
            !allyScreensSector(bot,covered,focus)){
          motion={position:covered,hold:true,guardPost:!remembered&&!enemy,revision:nav?.mapRevision?.()??0,
            lookAt:focus,gait:'walk',duration:4+motionRoll(brain)*3};
        } else if(tactics?.stepOut&&role!=='radio-holdpos'&&
            (screened||brain.damagedAt>time-.7||!canSeePoint(brain,focus))) {
          const step=tactics?.stepOut?.(from,focus,side,occupied,avoid);
          if(step)motion={position:step,lookAt:focus,hold:true,gait:'walk',duration:1.3+motionRoll(brain)};
        }
      }
      brain.nextMotion=time+.65+motionRoll(brain)*.5;
      // Remember an uneventful decision too. A seed is consumed at a choice,
      // never once per render frame while waiting on an unchanged situation.
      brain.motion={...(motion??{}),key,anchor:anchor&&point(anchor),from:point(from),damagedAt:brain.damagedAt,
        until:time+(motion?.duration??(holding?2.5:.8))};
    }
    const m=brain.motion;
    if(m.entryJump)context.entryJump=m.position;
    else if(m.lane)context.laneGoal=m.position;
    if(m.wait)context.waitForAlly=true;
    if(m.hold)brain.target={...target,role,position:m.position,lookAt:m.lookAt,walking:true};
  }

  function proposeGrenade(brain) {
    const contact = brain.contact, bot = brain.bot;
    if (!contact || time-contact.at > 1.5 || canSense?.(bot) === false) return;
    const distance = range(bot.position,contact.position);
    if (distance < 6 || distance > 18) return;
    const items = bot.grenades || {};
    let item;
    if (items.frag_grenade && contact.kind === 'sight' && distance >= 10) item = 'frag_grenade';
    else if (items.stun_grenade && !brain.visual && (contact.kind === 'sight' || contact.kind === 'radio')) item = 'stun_grenade';
    else if (items.smoke_grenade && brain.target && !brain.visual) item = 'smoke_grenade';
    if (!item) return;
    const target = point(contact.position);
    if (item === 'smoke_grenade') {
      target.x = (bot.position.x + target.x)/2;
      target.y = (bot.position.y + target.y)/2;
      target.z = (bot.position.z + target.z)/2;
    }
    if (item !== 'smoke_grenade' && match.state.players.some(p => p.team === bot.team && p.alive && range(p.position,target) < 8)) return;
    brain.pendingGrenade = {item,position:target};
    brain.nextUtility = time+3;
  }

  function noteGrenade(id, request) {
    const owner=controls.get(id);
    if (!tactical || !owner || !['stun_grenade','smoke_grenade'].includes(request.item)) return;
    for (const brain of controls.values()) {
      const bot=brain.bot, goal=brain.objective;
      if (!bot.alive || bot.team !== owner.bot.team || !goal || onObjective(bot,goal) || brain.order) continue;
      if (brain !== owner && (range(bot.position,owner.bot.position)>8 ||
          !canSeePoint(brain,owner.bot.position,owner.bot))) continue;
      const target=brain === owner && request.item === 'stun_grenade' ? request.position : goal.position;
      if (!finitePoint(target) || range(bot.position,target)<1) continue;
      brain.utilityFollow={ownerId:id,item:request.item,position:point(target),at:time,until:time+3,ready:false};
      brain.nextPlan=0;
    }
  }

  function grenadeDetonated(ownerId,type,position) {
    if (!tactical) return;
    const item = type === 'stun_grenade' ? 'stun_grenade' : type === 'smoke_grenade' ? 'smoke_grenade' : null;
    if (!item) return;
    for (const brain of controls.values()) {
      const follow=brain.utilityFollow;
      if (!follow || follow.ownerId !== ownerId || follow.item !== item || time >= follow.until) continue;
      if (position && range(brain.bot.position,position)>ranges.grenade) continue;
      follow.ready=true;
      follow.until=time+2;
      brain.nextPlan=0;
    }
  }

  function loadedGun(bot, preferred) {
    const usable = id => id && bot.inventory?.includes(id) && globalThis.CZ?.weaponProfile?.(id) &&
      (bot.ammo?.[id]?.ammo ?? globalThis.CZ.weaponProfile(id).magSize) > 0 &&
      match.mode?.canEquip?.(bot,id) !== false;
    return usable(preferred) ? preferred : bot.inventory?.find(usable);
  }

  // Commit only to the visible, directly walkable section of the actual trip.
  // Re-evaluate threats immediately; geometry probes run on the simulation clock.
  function rotationWeapon(brain, result) {
    const {bot, target} = brain;
    const holdingKnife = bot.weapon === 'combat_knife';
    if (brain.travelGun && !holdingKnife && bot.weapon !== brain.travelGun) brain.travelGun = null;
    const saved = brain.travelGun;
    if (!saved && holdingKnife) return loadedGun(bot);
    const gun = saved || bot.weapon;
    const gait = globalThis.CZ?.movement;
    if (!gait || !globalThis.CZ.weaponProfile?.(gun)) return;
    const knifeSpeed = gait.speed('combat_knife',false,false,false,false);
    const gunSpeed = gait.speed(gun,false,false,false,false);
    if (!saved && (gunSpeed >= knifeSpeed || !bot.inventory?.includes('combat_knife') ||
        loadedGun(bot,gun) !== gun)) return;
    const busy = brain.visual || brain.contact?.expires > time || brain.radioLook?.until > time ||
      time-brain.damagedAt < 3 || brain.search || brain.route || brain.cautious || brain.scan ||
      bot.reload || result.reload || result.grenade || result.walking || result.crouching ||
      bot.onGround === false || target?.scanLookAt || result.navContext?.entryJump ||
      target?.localPosition || brain.navContext?.urgent || match.state.objective.actor === bot.id;
    const destination = target?.position;
    const distance = destination && horizontal(bot.position,destination);
    let calm = !busy && distance > 4 && !onObjective(bot,brain.objective) &&
      (brain.knifeRetryAt ?? 0) <= time;
    if (calm && time >= (brain.nextKnifeProbe ?? 0)) {
      brain.nextKnifeProbe = time + .32;
      brain.knifeClear = 0;
      const ahead = Math.min(distance,24);
      const end = {x:bot.position.x+(destination.x-bot.position.x)*ahead/distance,
        y:bot.position.y+(destination.y-bot.position.y)*ahead/distance,
        z:bot.position.z+(destination.z-bot.position.z)*ahead/distance};
      if (nav?.directWalk?.(bot.position,end) && nav.lineOfSight?.(bot.position,end)) {
        const opening = tactics?.travelWatch?.(bot.position,nav.upcomingPath?.(bot),
          brain.travelStyle || {family:'',pivot:0},brain.checked);
        if (!opening) brain.knifeClear = ahead;
      }
    }
    const gain = Math.min(distance || 0,brain.knifeClear || 0) * (1/gunSpeed-1/knifeSpeed);
    calm &&= gain > (saved ? .035 : .20);
    if (saved && !calm) {
      brain.travelGun = null;
      brain.knifeRetryAt = time + 2;
      brain.nextKnifeProbe = 0;
      return loadedGun(bot,saved);
    }
    if (calm && bot.inventory?.includes('combat_knife') && match.mode?.canEquip?.(bot,'combat_knife') !== false &&
        loadedGun(bot,gun) === gun) {
      brain.travelGun = gun;
      return 'combat_knife';
    }
  }

  function loadedBackup(bot) {
    return bot.inventory?.find(id => id !== bot.weapon && bot.ammo?.[id]?.ammo > 0 &&
      globalThis.CZ.weaponProfile?.(id) && match.mode?.canEquip?.(bot,id) !== false);
  }

  function tacticalReadiness(brain, profile, ammo, sight, aiming) {
    const {bot, result, target, route, contact} = brain;
    const distance = sight ? range(bot.position, brain.visual.position) : undefined;
    const threatened = aiming || time - brain.damagedAt < 1.25 || time - brain.lastShotAt < 1 ||
      (contact?.expires > time && time - contact.at < 1.6);
    const peeking = brain.role === 'peek' || target?.peeking || route?.via === 'peek';
    const drawing = bot.drawUntil > match.state.elapsed;
    if (drawing) result.fire = false;
    if (bot.reload) {
      if (!sight) return;
      if (bot.reload.nextShell != null && ammo?.ammo > 0) {
        result.interruptReload = true;
        return;
      }
      // Finish a nearly seated magazine or shell instead of drawing a slower backup.
      const untilLoaded = bot.reload.nextShell != null
        ? bot.reload.nextShell - (bot.reload.duration - bot.reload.remaining) : bot.reload.remaining;
      if (distance > 13 || untilLoaded <= globalThis.CZ.botDrawSeconds + .15) return;
      result.switchTo = loadedBackup(bot) ?? null;
    } else if (ammo?.ammo === 0 && (threatened || peeking || !ammo.reserve)) {
      result.switchTo = loadedBackup(bot) ?? null;
    }
    if (result.switchTo) {
      brain.backupWeapon = result.switchTo;
      brain.nextEquip = time + 1.25;
      return;
    }
    if (bot.reload || drawing) return;
    if (ammo?.ammo === 0) {
      if (ammo.reserve > 0) result.reload = true;
      else result.switchTo = bot.inventory?.find(id => bot.ammo[id]?.reserve > 0 &&
        match.mode?.canEquip?.(bot,id) !== false) || (bot.inventory?.includes('combat_knife') ? 'combat_knife' : null);
      return;
    }
    if (!threatened || distance > 13 || brain.backupWeapon !== bot.weapon) brain.backupWeapon = null;
    if (!brain.backupWeapon && time >= (brain.nextEquip || 0)) {
      const preferred = match.botEconomy?.chooseWeapon?.(bot,distance);
      // Don't put a loaded sidearm away for an empty primary at a contested corner.
      if (preferred && preferred !== bot.weapon &&
          (!(threatened || peeking) || bot.ammo?.[preferred]?.ammo !== 0)) {
        result.switchTo = preferred;
        brain.nextEquip = time + .6;
        return;
      }
    }
    // Sensing is staggered at spawn. A partially loaded gun can wait for the
    // first observation before the bot commits to a discretionary reload.
    if (!brain.hasObserved || !profile || !ammo?.reserve || aiming || peeking || brain.navContext?.urgent ||
        target?.interact || brain.scan || brain.overwatch || target?.coverPartnerId || bot.onGround === false) return;
    // The route controller waits for a reload begun at the back of cover. Don't
    // begin one while approaching the post, flanking or about to expose a shoulder.
    const sheltered = route?.via === 'hold' && route.holdUntil > time + .12 &&
      horizontal(bot.position,route.position) < .65 && time - brain.damagedAt > .5;
    if (!sheltered && (route || threatened || brain.cautious)) return;
    const resting = sheltered || brain.role === 'guard' || brain.watchPost;
    const fraction = (resting ? .42 : .24) - .12 * (brain.combatStyle?.aggression ?? .5);
    result.reload = ammo.ammo <= Math.max(1, Math.floor(profile.magSize * fraction));
  }

  function sniperScope(brain, profile, sight) {
    const {bot, result, lastVisual} = brain;
    if (profile?.category !== 'Sniper' || !lastVisual || bot.onGround === false ||
        result.switchTo || result.reload || bot.reload || result.grenade || result.target?.interact ||
        bot.drawUntil > match.state.elapsed || canSense?.(bot) === false) return false;
    // Keep zoom over a brief loss of contact. A close rush cancels it immediately.
    const holding = bot.scoped || bot.resumeScope;
    if (!sight && (!holding || time - lastVisual.seenAt > .5)) return false;
    return range(bot.position,lastVisual.position) >= (holding ? 8 : 11);
  }

  function turnAndAim(brain, dt) {
    const bot = brain.bot;
    const result = brain.result;
    let visual = brain.visual;
    const sight = visual && time - visual.seenAt <= .24 && canSense?.(bot) !== false;
    if (tactical && !sight) brain.brakingForShot=false;
    if (tactical && sight && visual.velocity) {
      const {x,z}=visual.velocity, sample=visual.aimPoint;
      const lead=Math.min(time-visual.seenAt,.11);
      if (lead>0 && (x || z)) visual={...visual,aimPoint:{x:sample.x+x*lead,y:sample.y,z:sample.z+z*lead}};
    }
    const target = brain.target;
    const contact = brain.contact;
    const previous = brain.lastVisual;
    const partner = tactical && target?.coverPartnerId ? match.getPlayer(target.coverPartnerId) : null;
    const activeAmmo = bot.ammo?.[bot.weapon];
    const profile = globalThis.CZ?.weaponProfile?.(bot.weapon);
    const support = !sight && partner?.alive && partner.team === bot.team && previous && time - previous.seenAt <= .75 &&
      time >= previous.readyAt && canSense?.(bot) !== false && brain.coverShots < 2 && activeAmmo?.ammo > 2 &&
      ['Rifle','SMG','Machine gun'].includes(profile?.category) ? previous : null;
    const aimObservation = sight ? visual : support;
    const stationed = target?.lookAt && horizontal(bot.position, target.position) < 1;
    let cue = contact?.expires > time ? contact : brain.radioLook?.until > time ? brain.radioLook : null;
    if (cue && !aimObservation && (brain.watchPost || stationed && target.watchOpening)) {
      // A sentry turns towards a new sound. Repeated noise from behind the same
      // wall must not keep the gun trained on the wall for the contact's lifetime.
      const previousCue=brain.watchCue;
      if (previousCue?.cue!==cue) {
        const heading=yawTo(bot.position,cue.position);
        const repeated=previousCue && time-previousCue.at<2.5 && Math.abs(angle(heading-previousCue.heading))<.55;
        const open=nav?.lineOfSight?.(bot.position,cue.position,eyeHeight(bot),1.35) ?? true;
        brain.watchCue={cue,heading,at:repeated ? previousCue.at : time,
          until:open ? (cue.expires ?? cue.until) : repeated ? Math.min(previousCue.until,previousCue.at+.85) : time+.85};
      }
      if (time>=brain.watchCue.until) cue=null;
    } else if (!cue) brain.watchCue=null;
    const sightPoint = aimObservation?.aimPoint || cue?.position || brain.search?.position;
    const r = brain.route;
    if (brain.scan && (time>=brain.scan.until||sightPoint||target?.scanLookAt||brain.navContext?.urgent))
      brain.scan=null;
    const scan=brain.scan;
    const watch = tactical && !sightPoint && r?.via === 'approach' ? r.watch?.[r.watchIndex] : null;
    if (watch && Math.abs(angle(yawTo(bot.position,watch)-brain.yaw)) < .15) r.watchIndex++;
    if (scan && (!scan.corner || scan.open) && Math.abs(angle(yawTo(bot.position,scan.position)-brain.yaw)) < .2) {
      scan.observed+=dt;
      if (scan.observed>=.15) {
        if(canSeePoint(brain,scan.position)) {
          brain.checked.add(passageKey(scan.position));
          if(brain.checked.size>16)brain.checked.delete(brain.checked.values().next().value);
          roundMetrics.scannedOpenings=(roundMetrics.scannedOpenings??0)+1;
        }
        brain.scan=null;
      }
    } else if(scan)scan.observed=0;
    const defusePoint = target?.role === 'defuse' && target.interact && target.lookAt;
    const heldOpening = brain.watchPost?.aimPoint;
    const attention=defusePoint || sightPoint || heldOpening || (stationed && target.watchOpening && target.lookAt) ||
      target?.scanLookAt || brain.scan?.aimPoint || brain.scan?.position || brain.motion?.lookAt || watch ||
      (r?.peek&&r.via!=='approach'?r.lookAt:null);
    const look = attention || (stationed ? target.lookAt : target?.position);
    const walk = !attention && target && brain.walkYaw !== null && horizontal(bot.position, target.position) > 2;
    // Guard sees the entries, not the back wall beside a stationary sentry.
    const watching = bot.team === 'MRC' && brain.role === 'guard' && (!look || look === target?.position)
      && (!target || horizontal(bot.position, target.position) < 1);
    const heading = watching && map.spawns?.OPS?.[0] ? yawTo(bot.position, map.spawns.OPS[0]) :
      look&&horizontal(bot.position,look)>.08 ? yawTo(bot.position, look) : brain.yaw;
    // When the brick is directly beneath the operator, only pitch has meaning.
    const desiredYaw = defusePoint && horizontal(bot.position,defusePoint) < .12 ? brain.yaw :
      (walk ? brain.walkYaw : heading);
    const sightLine = look && (attention || stationed) && !watching;
    const lift = defusePoint ? .12 : look === heldOpening || look === aimObservation?.aimPoint ||
      look === brain.scan?.aimPoint ? 0 : tactical && look === brain.scan?.position ? 1.35 : aimHeight(bot);
    const desiredPitch = sightLine
      ? Math.atan2(look.y + lift - bot.position.y - eyeHeight(bot), Math.max(.01, horizontal(bot.position, look)))
      : tactical && !watching ? brain.navContext?.travelPitch??0 : 0;
    if (time >= brain.targetJitter) {
      let error = bot.botMoving ? .044 : .025;
      if (tactical && sight) {
        const steady = (bot.scoped ? .56 : bot.crouching ? .83 : 1);
        error = steady*(.020+.005*brain.combatStyle.aggression+.021*clamp((bot.speed||0)/4,0,1));
      }
      brain.biasYaw = between(brain, -error, error);
      brain.biasPitch = between(brain, -error * .7, error * .7);
      brain.targetJitter = time + between(brain, .12, .22);
    }
    // React to accumulated punch instead of cancelling the actual shot spread.
    const compensation=tactical && sight && bot.punch && brain.lastShotAt>-Infinity ?
      (bot.crouching?.67:.52)*Math.PI/180 : 0;
    const deltaYaw = angle(desiredYaw + (aimObservation ? brain.biasYaw : 0) - brain.yaw -
      (compensation ? bot.punch.y*compensation : 0));
    const deltaPitch = desiredPitch + (aimObservation ? brain.biasPitch : 0) - brain.pitch +
      (compensation ? bot.punch.x*compensation : 0);
    const lag = 1 - Math.exp(-dt * (sight ? 7 : 9));
    brain.yaw = angle(brain.yaw + clamp(deltaYaw * lag, -3.9 * dt, 3.9 * dt));
    brain.pitch = clamp(brain.pitch + clamp(deltaPitch * lag, -2.5 * dt, 2.5 * dt), -1.45, 1.45);

    const yawError = Math.abs(angle(desiredYaw - brain.yaw));
    const pitchError = Math.abs(desiredPitch - brain.pitch);
    brain.settle = aimObservation && yawError < .13 && pitchError < .11 ? Math.min(.35, brain.settle + dt) : 0;
    const yaw = brain.yaw, pitch = brain.pitch;
    result.target = defusePoint && yawError > .35 ? {...target, interact:false} : target;
    result.walking = brain.motion?.gait ? brain.motion.gait==='walk' :
      target?.walking ?? ['escort', 'peek', 'escort-support'].includes(brain.role);
    if(!brain.motion?.entryJump&&!sight&&!brain.navContext?.urgent &&
        !(tactical && target?.peekKind && target.walking===false))
      result.walking ||= !!brain.cautious || !!brain.scan && (brain.travelStyle?.patience??.5)>.3;
    result.crouching = !!target?.crouching || !!nav?.landingCrouch?.(bot);
    if(tactical) {
      const motion=brain.motion;
      const duel=sight && motion?.duel===visual.id && !bot.reload && !brain.navContext.urgent;
      if(duel) {
        if(motion.halt)result.target=null;
        else if(motion.position)result.target={role:brain.role,position:motion.position};
        if(motion.crouch)result.crouching=true;
      } else if(!sight && brain.role==='investigate' && contact?.expires>time &&
          !brain.navContext.urgent && !target?.mustAdvance && !brain.motion?.entryJump &&
          horizontal(bot.position,contact.position)<7-3*brain.combatStyle.aggression) {
        result.walking=true;
      }
      // Brake on the final stretch of a sidestep or peek. The walk out of
      // cover is still mobile combat, not a stationary firing position.
      const stop=!!(bot.onGround && !brain.navContext.urgent &&
        (duel && (motion.halt || brain.role==='engage') || brain.role==='peek'));
      brain.navContext.combatStop=stop;
      const speed=bot.speed||0;
      result.counterBrake=stop && speed>.12 && (!result.target?.position ||
        horizontal(bot.position,result.target.position)<=speed*speed/(2*CZ.movement.groundAcceleration)+speed*dt);
    }
    if (result.crouching) result.walking = false;
    result.yaw = brain.yaw;
    result.pitch = brain.pitch;
    result.aimPoint = sight ? visual.aimPoint : null;
    result.aimDirection = aimObservation ? { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) } : null;
    result.enemyId = sight ? visual.id : null;
    result.coverPoint = support ? point(support.aimPoint) : null;
    // The swing ray measures reach to the first body surface, not the
    // centre-to-centre distance used to decide when to stop approaching.
    result.fire = !!aimObservation && time >= aimObservation.readyAt && time >= brain.nextShot && brain.settle >= .065;
    if (tactical && result.fire && sight && profile) {
      const distance=range(bot.position,visual.position);
      const precision=profile.category==='Sniper' || profile.category==='Rifle' || profile.category==='Machine gun';
      const repositioning=precision && brain.motion?.duel===visual.id && !brain.navContext.urgent &&
        result.target?.position && (brain.role==='investigate' || brain.motion.position) &&
        horizontal(bot.position,result.target.position)>.12;
      const stopping=result.counterBrake || (brain.role==='engage' && !result.target);
      const speedLimit=profile.category==='Sniper' ? .24 : precision ? 1.1 : .5;
      if (repositioning && distance>4) result.fire=false;
      else if (stopping && (bot.speed||0)>speedLimit && distance>4 && profile.category!=='SMG') {
        result.fire=false;
        brain.brakingForShot=true;
      }
      // Use the current sight and recoil only. Hit testing still uses the
      // physical shot, weapon spread, occluders and the first body on the ray.
      const tolerance=clamp(.64/Math.max(1,distance)+.015,.038,.13);
      const kick=Math.PI/180;
      if (precision && (Math.abs(angle(desiredYaw-yaw-(bot.punch?.y||0)*kick))>tolerance ||
          Math.abs(desiredPitch-pitch+(bot.punch?.x||0)*kick)>tolerance)) result.fire=false;
    }
    result.role = brain.role;
    result.reload = false;
    result.switchTo = null;
    result.navContext = brain.navContext;
    if (tactical) {
      result.pickupDrop = brain.role === 'recover-weapon' && target?.drop && match.state.drops?.includes(target.drop) ? target.drop : null;
      result.grenade = brain.pendingGrenade ?? null;
      brain.pendingGrenade = null;
    }
    const blocked = objectiveStrategy?.blocksCombat?.(bot, target);
    if (tactical) {
      result.interruptReload = false;
      if (!blocked && !result.grenade) tacticalReadiness(brain, profile, activeAmmo, sight, aimObservation);
    } else if (!bot.reload && profile && activeAmmo) {
      if (activeAmmo.ammo <= 0 && activeAmmo.reserve <= 0) {
        result.switchTo = bot.inventory?.find(id => {
          if (id === bot.weapon || !globalThis.CZ?.weaponProfile?.(id)) return false;
          const candidate = bot.ammo[id];
          return !candidate || candidate.ammo + candidate.reserve > 0;
        }) || (bot.inventory?.includes('combat_knife') ? 'combat_knife' : null);
      } else {
        const calm = !aimObservation && (brain.role === 'cover' || brain.role === 'guard');
        result.reload = activeAmmo.reserve > 0 && (activeAmmo.ammo <= 0 || calm && activeAmmo.ammo <= profile.magSize * .28);
      }
    }
    const travelChoice = tactical && blocked ? null : rotationWeapon(brain,result);
    if (travelChoice) {
      result.switchTo = travelChoice === bot.weapon ? null : travelChoice;
      result.reload = false;
    }
    if (blocked) {
      result.fire = false;
      result.reload = false;
      result.switchTo = null;
      if (tactical) { result.grenade = null; result.pickupDrop = null; result.walking = false; }
      if (bot.reload) result.target = { ...target, interact: false };
    }
    if (tactical) {
      result.scoped = !blocked && sniperScope(brain, profile, sight);
      if (result.scoped && (!bot.scoped || bot.scopeReadyAt > match.state.elapsed)) result.fire = false;
    }
    if (result.reload || result.switchTo || bot.reload || result.grenade) result.fire = false;
    brain.aimError = { yaw: yawError, pitch: pitchError, biasYaw: brain.biasYaw, biasPitch: brain.biasPitch };
  }

  function tacticalCadence(brain) {
    const {bot,visual,combatStyle:{aggression}}=brain;
    const profile=globalThis.CZ?.weaponProfile?.(bot.weapon);
    const family=profile?.category, distance=visual ? range(bot.position,visual.position) : 12;
    const period=profile?.cycleTime || .12;
    let count=1, pause=.24;
    switch (family) {
      case 'Pistol': pause=distance>13?.31:.19; break;
      case 'Shotgun': case 'Sniper': pause=period+.055; break;
      // Accuracy starts recovering .4 s after releasing the trigger.
      case 'Rifle': count=distance>21?1:distance>12?2:3; pause=distance>21?.57:distance>12?.54:.42; break;
      case 'SMG': count=distance<10?5:3; pause=.29; break;
      case 'Machine gun': count=distance<16?6:4; pause=.46; break;
      default: pause=period;
    }
    if (brain.burstWeapon!==bot.weapon || !brain.burstLeft) {
      brain.burstWeapon=bot.weapon;
      brain.burstLeft=count+Number(count>1 && random(brain)<aggression);
    }
    if (bot.ammo?.[bot.weapon]?.ammo===0) brain.burstLeft=1;
    brain.burstLeft--;
    const wait=brain.burstLeft ? period+between(brain,0,.032) :
      Math.max(period,pause*(1.13-.28*aggression))+between(brain,.01,.09);
    brain.nextShot=time+wait;
    if (brain.brakingForShot) {metrics.combat.brakedShots++;brain.brakingForShot=false;}
    if (brain.result.scoped)metrics.combat.scopedShots++;
    if (brain.route?.via==='peek' && !brain.burstLeft) {
      brain.route.burstComplete=true;
      brain.nextPlan=time;
    }
  }

  function noteShot(id) {
    const brain = controls.get(id);
    if (!brain) return;
    if (brain.target?.peeking) {
      positioning?.noteShot?.(id);
      brain.nextPlan=time;
    }
    metrics.shots++;
    metrics.shotsByRole[brain.role] = (metrics.shotsByRole[brain.role] || 0) + 1;
    brain.lastShotAt = time;
    if (brain.result.coverPoint) {
      brain.coverShots++;
      metrics.coverShots++;
    }
    if (tactical) tacticalCadence(brain);
    else {
      if (!brain.burstLeft) brain.burstLeft = 2 + Math.floor(random(brain) * 3);
      brain.burstLeft--;
      brain.nextShot = time + (brain.burstLeft ? between(brain, .085, .18) : between(brain, .32, .7));
    }
    brain.result.fire = false;
  }

  function allocateFire() {
    const keyFor = brain => {
      const id = brain.result.enemyId || (brain.result.coverPoint && brain.lastVisual?.id);
      return id ? brain.bot.team + ':' + id : null;
    };
    for (const [key, holders] of leases) {
      for (const brain of holders) {
        if (brain.bot.alive && keyFor(brain) === key && time < brain.leaseUntil
            && !brain.bot.reload && !brain.result.reload && !brain.result.switchTo) continue;
        holders.delete(brain);
        brain.leaseUntil = 0;
        brain.queuedAt = time;
      }
      if (!holders.size) leases.delete(key);
    }
    const queues = new Map();
    for (const brain of controls.values()) {
      const key = brain.bot.alive ? keyFor(brain) : null;
      if (key !== brain.waitKey) {
        brain.waitKey = key;
        brain.queuedAt = time;
      }
      if (!key || !brain.result.fire || brain.leaseUntil > time) continue;
      let queue = queues.get(key);
      if (!queue) queues.set(key, queue = []);
      queue.push(brain);
    }
    for (const [key, queue] of queues) {
      let holders = leases.get(key);
      if (!holders) leases.set(key, holders = new Set());
      queue.sort((a, b) => a.queuedAt - b.queuedAt || a.lastShotAt - b.lastShotAt || a.ordinal - b.ordinal);
      for (const brain of queue) {
        if (holders.size >= 2) { brain.result.fire = false; metrics.pressureDeferred++; continue; }
        holders.add(brain);
        brain.leaseUntil = time + between(brain, .74, 1.05);
        metrics.shotLeases++;
      }
    }
  }

  function update(dt) {
    if (phaseTime !== match.state || round !== match.state.round) reset();
    if (!['live', 'planted'].includes(match.state.phase) || !(dt > 0)) return;
    const planted = match.state.phase === 'planted';
    const justPlanted = planted && !wasPlanted;
    wasPlanted = planted;
    dt = Math.min(dt, .1);
    time += dt;
    while (sounds.length && time - sounds[0].time > 1.4) sounds.shift();
    deliverCalls();
    // Stagger expensive LOS queries and spatial search across actors.
    let queries = 0;
    for (let i = 0; i < roster.length && queries < 3; i++) {
      const index = (listenCursor + i) % roster.length;
      const brain = controls.get(roster[index].id);
      if (!brain.bot.alive || time < brain.nextSense) continue;
      brain.nextSense = time + SENSE_PERIOD;
      perceive(brain);
      queries++;
    }
    if (roster.length) listenCursor = (listenCursor + 1) % roster.length;
    for (const brain of controls.values()) {
      const { bot } = brain;
      if (!bot.alive) {
        if (brain.reservation) release(brain);
        if (brain.target?.localPosition) {
          positioning.cancel(bot);
          brain.target = null;
        }
        continue;
      }
      const moved = horizontal(brain.priorPosition, bot.position);
      if (moved > dt*.12) {
        const heading=yawTo(brain.priorPosition,bot.position);
        const lateral=Math.abs(Math.sin(heading-brain.yaw))*moved;
        roundMetrics.movingMetres+=moved;
        roundMetrics.sidewaysMetres+=lateral;
        const gait=bot.onGround===false?'air':bot.crouching?'crouch':bot.walking?'walk':'run';
        roundMetrics.gaitSeconds[gait]+=dt;
        if(brain.lastGait&&brain.lastGait!==gait)roundMetrics.gaitChanges++;
        brain.lastGait=gait;
        if(!brain.route&&brain.walkYaw!==null&&Math.cos(heading-brain.walkYaw)<-.65&&
            brain.lastTurn&&horizontal(bot.position,brain.lastTurn)<1.2)roundMetrics.shortReversals++;
        if(brain.walkYaw===null||Math.cos(heading-brain.walkYaw)<.3)brain.lastTurn=point(bot.position);
        brain.walkYaw=heading;
      }
      const status = nav?.status?.(bot)?.state;
      const last = brain.result.target;
      const tolerance = last?.interact ? (match.config?.interactionDistance ?? 2.5)*.6 : (match.config?.plantMoveTolerance ?? .05);
      const raw = last?.position && range(brain.priorPosition,last.position) > tolerance &&
        status !== 'waiting' && status !== 'special' && match.state.objective?.actor !== bot.id;
      // Keep the original command-level metric alongside the physical destination check.
      if (raw) roundMetrics.rawRequestedMovementSeconds += dt;
      if (raw && moved < dt*.16) {
        const before = brain.rawStalledTime;
        brain.rawStalledTime += dt;
        roundMetrics.rawStalledSeconds += Math.max(0,brain.rawStalledTime-.8)-Math.max(0,before-.8);
      } else brain.rawStalledTime = 0;
      const gap=last?.position ? horizontal(brain.priorPosition,last.position) : 0;
      const rise=last?.position ? Math.abs(brain.priorPosition.y-last.position.y) : 0;
      const requested = raw && (last.interact || gap >= .07 || rise >= .52);
      if (requested) {
        roundMetrics.requestedMovementSeconds += dt;
        if (moved < dt*.16) {
          const before = brain.stalledTime;
          brain.stalledTime += dt;
          const extra=Math.max(0,brain.stalledTime-.8)-Math.max(0,before-.8);
          roundMetrics.stalledSeconds += extra;
          if(extra>0) {
            const byRole=roundMetrics.stallsByRole,byState=roundMetrics.stallsByState;
            byRole[brain.role]=(byRole[brain.role]||0)+extra;
            byState[status||'moving']=(byState[status||'moving']||0)+extra;
            if(before<=.8 && roundMetrics.stallSamples.length<24) roundMetrics.stallSamples.push({
              id:bot.id,role:brain.role,state:status,position:point(bot.position),goal:point(last.position),
              at:time,horizontal:gap,vertical:rise});
          }
        } else brain.stalledTime = 0;
        if (brain.result.walking) roundMetrics.walkingSeconds += dt;
      } else brain.stalledTime = 0;
      if (tactical && moved > 0 && histories.get(bot.id).size) {
        brain.passageTravel = (brain.passageTravel || 0) + moved;
        if (brain.passageTravel >= .25) {
          enterPassage(brain,brain.passageTravel);
          brain.passageTravel = 0;
        }
      }
      brain.priorPosition = point(bot.position);
      const trying = brain.target && horizontal(bot.position, brain.target.position) > 1;
      brain.blockedFor = trying && moved < dt * .16 ? brain.blockedFor + dt : 0;
      if (!tactical && brain.route && brain.blockedFor > .9) {
        release(brain, 1.2);
        brain.blockedFor = 0;
        brain.nextPlan = 0;
        metrics.stalled++;
      }
      if (brain.role === 'recover-weapon' && recoveryUnsafe(brain)) {
        brain.loot = null;
        brain.nextPlan = 0;
      }
      if (justPlanted || time >= brain.nextPlan) {
        brain.nextPlan = time + PLAN_PERIOD;
        plan(brain);
        planMotion(brain);
      }
      // Actor angles can still describe the previous life before the first
      // command. Use the view that actually produced this perception pass.
      brain.viewYaw = brain.yaw;
      brain.viewPitch = brain.pitch;
      turnAndAim(brain, dt);
      metrics.roleSeconds[brain.role] = (metrics.roleSeconds[brain.role] || 0) + dt;
    }
    allocateFire();
  }

  function control(bot) { return controls.get(bot.id)?.result; }
  // Copy only samples this listener acquired. Never refresh a contact from
  // the world, include a radio estimate as sight, or expose extrapolated aim.
  function observation(bot) {
    const brain = controls.get(bot.id);
    const sight = brain?.visual, cue = brain?.lastHeard;
    return {
      yaw:brain?.viewYaw ?? brain?.yaw ?? 0, pitch:brain?.viewPitch ?? brain?.pitch ?? 0,
      visible: sight && time - sight.seenAt <= .24 && canSense?.(bot) !== false
        ? {id:sight.id, point:point(sight.aimPoint), age:time-sight.seenAt} : null,
      sound: cue && time < cue.expires ? {position:point(cue.position), age:time-cue.at} : null,
    };
  }
  // Perception and the next native turn must start from the accepted view,
  // including on the first tick after a controller hands a seat back.
  function syncView(bot, yaw, pitch) {
    const brain = controls.get(bot.id);
    if (!brain) return;
    brain.yaw = brain.result.yaw = yaw;
    brain.pitch = brain.result.pitch = pitch;
    if (brain.result.aimDirection) {
      const c = Math.cos(pitch);
      brain.result.aimDirection = {x:Math.sin(yaw)*c, y:Math.sin(pitch), z:Math.cos(yaw)*c};
    }
  }
  function watchPost(bot) {
    const w=controls.get(bot.id)?.watchPost;
    return bot.alive && w ? {position:point(w.position),aimPoint:point(w.aimPoint),openingId:w.openingId,
      blockedBy:w.blocker?.kind ?? null,blockedSeconds:w.blockedSince == null ? 0 : time-w.blockedSince} : null;
  }
  function diagnostics() {
    return {
      ...(positioning && {positioning: positioning.diagnostics()}),
      time, round, mode:tactical ? 'tactical' : 'classic', roundMetrics:{...roundMetrics,
        stallsByRole:{...roundMetrics.stallsByRole},stallsByState:{...roundMetrics.stallsByState},
        stallSamples:roundMetrics.stallSamples.map(s=>({...s,position:point(s.position),goal:point(s.goal)}))},
      metrics: { ...metrics, roleSeconds: { ...metrics.roleSeconds }, shotsByRole: { ...metrics.shotsByRole },
        ...(tactical && {combat:{...metrics.combat,peeks:{...metrics.combat.peeks},retreats:{...metrics.combat.retreats}}}) },
      pendingSounds: sounds.length, pendingCalls: calls.length,
      bots: [...controls.values()].map(b => ({
        id: b.bot.id, team: b.bot.team, alive: b.bot.alive, yaw: b.yaw, pitch: b.pitch,
        role: b.role, watchPost:watchPost(b.bot), target: b.target && { ...b.target, position: point(b.target.position) },
        contact: b.contact && { ...b.contact, position: point(b.contact.position) },
        visual: b.visual && { ...b.visual, position: point(b.visual.position) },
        aimError: b.aimError && { ...b.aimError }, fire: b.result.fire,
        aimDirection: b.result.aimDirection && point(b.result.aimDirection),
        reservation: b.reservation && point(b.reservation), nextShot: b.nextShot,
        movement:b.motion?.entryJump?'jump-entry':b.motion?.wait?'yield':b.motion?.lane?'offset':
          b.motion?.hold?'post':b.role, walking:!!b.result.walking,crouching:!!b.result.crouching,
        ...(tactical && {personality:{...b.personality},combatStyle:{...b.combatStyle},weaponFamily:b.weaponFamily,
          movementTarget:b.result.target?.position ? point(b.result.target.position) : null,
          counterBrake:!!b.result.counterBrake,
          intention:b.intention && {name:b.intention.name,age:time-b.intention.since,reason:b.intention.reason,
          proposed:b.proposed}, walking:!!b.result.walking,profile:b.navContext?.profile,
          contacts:[...b.contacts.values()].map(c=>({...c,position:point(c.position),uncertainty:uncertainty(c)})),checkedSectors:[...b.checked],
          passages:[...histories.get(b.bot.id).values()].map(v=>({...v,position:point(v.position),rounds:[...v.rounds],quiet:[...v.quiet]}))}),
        leaseUntil: b.leaseUntil,
      })),
    };
  }

  reset();
  return { update, control, observation, syncView, watchPost, canRecoverWeapon, observeSound, observeDamage, noteGrenade, grenadeDetonated, noteShot, issueOrder, reset, refreshRoster, diagnostics };
}

// Resolve bot fire from the brain's aim vector against native world and actor
// collision. The match RNG supplies spread; no target position is used to aim.

export { createMatchBotAI, matchSightFrustum };
