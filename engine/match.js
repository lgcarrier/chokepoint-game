import { createVintageActors } from './sprites/actors.js';
import { createMatchRoundNav } from './bots/navigation.js';
import { createMatchBotTactics } from './bots/tactics.js';
import { createMatchBotCombat } from './bots/combat.js';
import { createCPFootsteps, itemLabel } from './audio/scene.js';
import { createMatchBotAI } from './bots/decisions.js';
import { CPEquipmentRules } from './combat/equipment.js';
import { createSpectatorWeapon } from './spectator.js';
import { CPCombatRules } from './combat/firearms.js';
import { createRoundRadio } from './radio.js';
import { createTacticalRadar } from './radar.js';
import { installMatchRoundUI } from './interface.js';
import { installBotPolicy } from './bots/policy.js';
import { installGameplayRecorder } from './gameplay.js';

/* Connect the native controller and assets to a CZ match. */
async function installMatchRounds(G, config, {
  mode = 'hostage', mapName, createMap, createBotObjective, createObjective,
  createActors = createVintageActors,
  titlePremise, individualHostageMarkers = false,
} = {}) {
  if (G.params?.mode !== mode) return;
  if (!G.inventory?.setRoundLoadout || !G.cpEquipment || !G.cpCombat) {
    throw new Error(mapName + ' rounds require the firearm and equipment library.');
  }

  const { Vector3, Group } = G.THREE;
  const vec = (p, height = 0) => new Vector3(p.x, p.y + height, p.z);
  const map = createMap(G);
  if (mode === 'hostage' && !(map.hostages?.length >= 4 && map.hostages.length <= 6)) {
    throw new Error(mapName + ' needs 4 to 6 hostages for Hostage Rescue.');
  }
  const query = new URLSearchParams(location.search);
  const activeClock = CZ.createActiveClock();
  const syncClock = () => activeClock.setRunning(G.game.state === 'playing' && !document.hidden && !G.matchQA?.manual);
  mapName = window.__CHOKEPOINT_MAP?.name || mapName;
  const defaultBots = window.__CHOKEPOINT_MAP?.defaultBots ?? 'classic';
  const tactical = (query.get('bots') || defaultBots) === 'tactical';
  const nav = createMatchRoundNav(G, map, { tactical });
  G.level?.connector?.navigation(nav,tactical);
  const tactics = createMatchBotTactics(G, map, nav);
  const flags = CZ.parseFlags(location.search);
  const requestedSeed = Number(query.get('seed'));
  let seed;
  const rules = CZMatchRules.selected(mode, query.get('rules'));
  const matchConfig = { ...config, ...CZMatchRules.settings(mode, rules), items: { ...config.items },
    botMode: tactical ? 'tactical' : 'classic', pilotEconomy: false };
  if (flags.mp_roundtime) matchConfig.mp_roundtime = flags.mp_roundtime;
  delete matchConfig.items.flare;
  if (mode !== 'defusal') delete matchConfig.items.defusal_kit;
  for (const id of Object.keys(matchConfig.items)) {
    const { slot } = matchConfig.items[id];
    if (['primary', 'secondary'].includes(slot) && !G.cp.firearms.includes(id)) delete matchConfig.items[id];
  }

  matchConfig.items.ballistic_shield = {team:'OPS',slot:'primary',price:2200};
  const player = G.player;
  const nativeDamage = player.damage.bind(player);
  let fallContact = null;
  G.events.on('player:land', event => {
    // The native controller reports contact before it synchronously applies fall damage.
    if (!(event.speed > 13) || player.invulnerable) return;
    const foot = event.pos || player.pos;
    const contact = {landingSpeed:event.speed,audioMaterial:G.audio?.audioMaterialAt?.(foot)};
    fallContact=contact;
    queueMicrotask(()=>{if(fallContact===contact)fallContact=null;});
  });
  const nativeEnemies = G.enemies;
  const proxies = new Map();
  const grenadeIds = new Set(['frag_grenade','stun_grenade','smoke_grenade']);
  const dropModels = new Map();
  const dropRoot = new Group();
  dropRoot.name = mapName + ' round weapon drops';
  G.scene.add(dropRoot);

  // An inspection camera observes the complete roster, including the fifth start.
  const inspectSpawns = query.get('inspect') === '1' && !!G.level.layout?.spawnCameraYaw;
  const teamChoices = (mode === 'vip' ? ['OPS','vip','MRC','spectator'] : ['OPS','MRC','spectator'])
    .filter(choice => !map.missionTeam || (choice === 'vip' ? 'OPS' : choice) === map.missionTeam);
  const requestedTeam = inspectSpawns || query.get('spectator') === '1' ? 'spectator' :
    query.get('team') === 'vip' ? 'vip' : CPIdentity.side(query.get('team'));
  let selection = teamChoices.includes(requestedTeam) ? requestedTeam : teamChoices[0];
  let match, actors, ai, ui, radio, human, objective, round = 0, loadoutError = null;
  const hitVolumes = CZ.createRoundHitVolumes(G.THREE, () => match);
  const botCombat = createMatchBotCombat(G, { getMatch: () => match, raycastActors: hitVolumes.raycast });
  const emitFootfall = event => G.audio?.emitGameplaySound?.(event);
  const footfalls = createCPFootsteps(event => map.playFootfall ? map.playFootfall(event, emitFootfall) : emitFootfall(event),
    p => G.audio?.surfaceAt?.(p), p => G.audio?.audioMaterialAt?.(p), map.audibleWalkAt);
  let dropError = null, booted = false, markerKey = '';
  let dropSwitch = null;
  let finalRescue = null;
  const cpu = { cognitionMs: 0, movementMs: 0, combatMs: 0 };
  const footstepCounts = { running: 0, walking: 0, hostages: 0, ladder: 0 };
  const resetEvent = () => {
    ui?.update();
    G.spectator?.refresh();
  };
  G.events.on('game:state', resetEvent);
  const hostages = () => match.state.objective.hostages || [];
  const activePhase = () => match.state.phase === 'live' || match.state.phase === 'planted';

  function visible(a, b, observer, target) {
    const fromHeight = 1.2 * (observer?.hitboxScale ?? 1);
    const toHeight = 1.2 * (target?.hitboxScale ?? 1);
    if (!nav.lineOfSight(a, b, fromHeight, toHeight)) return false;
    const fromEye = vec(a, fromHeight), toEye = vec(b, toHeight);
    return !G.cpEquipment.occludes(fromEye, toEye) && !G.level?.obscuresSight?.(fromEye, toEye);
  }
  function opticalSegment(a,b) {
    return nav.lineOfSight(a,b,0,0) && !G.cpEquipment.occludes(a,b) &&
      !G.level?.obscuresSight?.(a,b) && !map.obscuresVision?.(a,b);
  }
  function visiblePoint(observer,target,inView) {
    return hitVolumes.visiblePoint(observer,target,eyeHeight,opticalSegment,inView);
  }
  function sensorSight(from,to,observer,target) {
    if (observer && target?.position && target.id) return !!visiblePoint(observer,target);
    const sampleHeight = target || observer ? botCombat.aimHeight(target || observer) : 1.2;
    return opticalSegment(vec(from,observer ? eyeHeight(observer) : 1.2),vec(to,sampleHeight));
  }

  function actorProxy(actor) {
    let proxy = proxies.get(actor.id);
    if (!proxy || proxy.roundActor !== actor) {
      proxy = {
        roundActor: actor,
        get alive() { return actor.alive ?? (!actor.rescued && actor.health > 0); },
        get pos() { return vec(actor.position); },
        get headPos() { return vec(actor.position, 1.5); },
        get flashEye() { return vec(actor.position, eyeHeight(actor)); },
        get yaw() { return actor.yaw || 0; },
        damage(amount, point, direction, part) {
          return damageActor(actor, amount, { hitgroup: part === 'weak' ? 'head' : 'chest' });
        },
      };
      proxies.set(actor.id, proxy);
    }
    return proxy;
  }

  function allTargets() {
    return [...match.state.players.filter((p) => !p.human), ...hostages()].map(actorProxy);
  }

  function moveActor(actor, target, dt, speed) {
    const began = performance.now();
    const { x, z } = actor.position;
    const navigation = !actor.human && actor.team ? ai?.control(actor)?.navContext : undefined;
    const next = nav.movePlayer(actor, target, dt, speed, navigation) || actor.position;
    cpu.movementMs += performance.now() - began;
    if (!actor.team && Math.hypot(next.x - x, next.z - z) > 0.005) {
      actor.yaw = Math.atan2(next.x - x, next.z - z);
    }
    return next;
  }

  function sound(type, source, position = source?.position, options = {}) {
    G.audio?.emitGameplaySound?.({type, source, position, ...options});
  }

  function sampleFootsteps(dt) {
    for (const p of [...match.state.players, ...hostages()]) {
      const kind = footfalls.sample(p, dt, p.human ? {
        onGround:player.onGround, ladder:!!G.level.onLadder,
        silent:!!(player.ducking || player.crouching || player.walking || G.input.down?.('walk')),
      } : undefined);
      if (kind) footstepCounts[kind]++;
    }
  }

  function installBrain() {
    const objectiveStrategy = createBotObjective?.({ match, map, nav, tactical, visible:sensorSight, seed,
      defuseApproaches: objective?.defuseApproaches });
    G.level?.connector?.orders(objectiveStrategy,tactical);
    ai = createMatchBotAI({ match, map, nav, tactics, visible:sensorSight, visiblePoint,
      soundClear: (listener, emitter) => nav.lineOfSight(listener, emitter, 1.2, .06), eyeHeight, aimHeight: botCombat.aimHeight,
      canSense: bot => !G.cpEquipment.enemyBlinded(actorProxy(bot)), seed, objectiveStrategy,
      onRadioContact: (sender, enemy) => radio.contact(sender, enemy) });
  }

  function attemptGrenade(bot, request) {
    const type = grenadeIds.has(request.item) && request.item;
    if (!type || !bot.alive || !activePhase() || !bot.grenades[request.item] ||
        !request.position || match.state.objective.actor === bot.id) return;
    const point = vec(request.position, .65);
    if (!G.physics.lineOfSight(vec(bot.position, 1.35), point)) return;
    if (request.item !== 'smoke_grenade' && match.state.players.some(p => p.alive && p.team === bot.team &&
        CZ.distance(p.position, request.position) < CPEquipmentRules.heRadius)) return;
    if (G.cpEquipment.throwRoundGrenade(type, bot, point)) ai?.noteGrenade?.(bot.id, request);
  }

  function onEvent(event) {
    if (!booted) return;
    G.botPolicy?.event(event);
    spectator.event(event);
    radio.event(event);
    const who = match.getPlayer(event.player);
    switch (event.type) {
      case 'matchEnd':
        if (human && window.CPCombatUI && !G.gameplay?.playback)
          match.careerSaved = CPCombatUI.saveMatch(match.matchId, match.state.weaponStats[human.id] || {});
        break;
      case 'live':
        map.onLive?.(match);
        break;
      case 'roundEnd':
        player.vel.x = player.vel.z = 0;
        G.audio?.endRound?.();
        // End the old round's loops first, then let its final one-shot ring out.
        if (match.state.objective.resolution === 'exploded')
          sound('c4_explode', null, match.state.objective.position);
        if (finalRescue) sound('hostage_rescue', finalRescue);
        finalRescue = null;
        break;
      case 'shot': {
        if (!who || who.human) break;
        if (event.weapon === 'combat_knife') {
          const cue = event.contact === 'hit' ? 'combat_knife_flesh' : event.contact === 'world' ? 'combat_knife_wall' : 'combat_knife_air';
          sound(cue, who);
          break;
        }
        const origin = vec(who.position, botCombat.aimHeight(who));
        const direction = event.direction ? vec(event.direction).normalize() : new Vector3(Math.sin(who.yaw), 0, Math.cos(who.yaw));
        const end = origin.clone().addScaledVector(direction, Math.min(event.distance ?? matchConfig.botAttackRange, matchConfig.botAttackRange));
        if (spectator.mode === 'fpv' && spectator.target === who) {
          firstPersonTracers.push({ actor:who, weapon:event.weapon, origin, end });
        } else G.fx?.tracer?.(origin, end, {trail:false});
        G.events.emit('match:botShot', { ...event, source:who, origin });
        break;
      }
      case 'reloadStage':
        sound(event.cue, who, who?.position, {weapon:event.weapon,phase:event.phase,empty:event.empty});
        break;
      case 'damage': {
        const cue = event.cause === 'fall' ? 'fall' : event.helmetHit ? 'hit_helmet' :
          event.hitgroup === 'head' ? 'hit_head' : event.armorHit ? 'hit_armor' : 'hit_flesh';
        const contact=event.cause === 'fall' && who?.human ? fallContact : null;
        if (contact) fallContact=null;
        sound(cue, who, event.position, contact || {impactGroup:event.impactGroup});
        if (who && !who.human && event.attacker && event.attacker !== who.id &&
            match.getPlayer(event.attacker)?.team !== who.team) ai?.observeDamage?.(who.id);
        if (who?.human && player.alive) {
          const attacker = match.getPlayer(event.attacker);
          nativeDamage(event.amount, attacker ? vec(attacker.position, 1.25) : player.pos);
        }
        break;
      }
      case 'death':
        sound('death', who);
        if (who?.human) {
          if (G.input.locked) G.input.exitLock?.();
          G.cp.holsterWeapon();
          G.cpEquipment.deactivate();
        }
        break;
      case 'vipDamage': {
        const vip=match.state.objective.vip;
        sound(vip.alive ? 'hostage_pain' : 'hostage_death',vip);
        break;
      }
      case 'hostageFollow': case 'hostageDamage': case 'hostageKilled': case 'hostageRescued': {
        const actor = hostages().find(h => h.id === event.id);
        if (!actor) break;
        if (event.type === 'hostageFollow') sound('hostage_follow', actor);
        if (event.type === 'hostageDamage' && actor.health > 0) sound('hostage_pain', actor);
        if (event.type === 'hostageKilled') sound('hostage_death', actor);
        if (event.type !== 'hostageRescued') break;
        G.hud?.message?.('Hostage rescued', 2.5);
        if (hostages().every(h => h.rescued)) finalRescue = actor;
        else sound('hostage_rescue', actor);
        break;
      }
      case 'plantStarted': case 'defuseStarted':
        sound(event.type === 'plantStarted' ? 'c4_plant' : 'c4_defuse', who, event.position);
        break;
      case 'defused':
        sound('c4_defused', null, event.position);
        break;
      case 'bombDropped': case 'weaponDropped':
        sound('drop', who, event.position, {local:false});
        break;
      case 'bombPickedUp': case 'weaponPickedUp': case 'defuseKitPickedUp':
        sound('pickup', who);
        break;
      case 'buy': case 'spawnGear':
        if (who && !event.atSpawn) G.audio?.emitGameplaySound?.(CPAudioSFX.gearEvent(who, event.item));
        break;
    }
    objective?.onEvent(event);
    G.events.emit('match:roundEvent', event);
  }

  const hooks = {
    lineOfSight: visible,
    movePlayer: moveActor,
    settlePlayer: nav.settle,
    beforeBots(dt) {
      const began = performance.now();
      sampleFootsteps(dt);
      nav.beginFrame([...match.state.players, ...hostages()], {
        dt,
        anchoredId: match.state.objective.action === 'defuse' ? match.state.objective.actor : null,
      });
      ai?.update(dt);
      G.botPolicy?.begin(dt);
      cpu.cognitionMs += performance.now() - began;
    },
    botControl(bot, dt) {
      const native = ai?.control(bot);
      const control = G.botPolicy?.control(bot,native,dt) ?? native;
      if (bot.onGround) {
        bot.crouching = CZ.movement.crouchInput(bot, !!control?.crouching, dt) ||
          (bot.crouching && !G.physics.canStand(vec(bot.position), CZ.movement.standHeight, .32));
      }
      if (control?.grenade) attemptGrenade(bot, control.grenade);
      return control;
    },
    canRecoverWeapon: bot => ai?.canRecoverWeapon(bot) ?? false,
    canTarget: (bot) => !G.cpEquipment.enemyBlinded(actorProxy(bot)),
    botFire(bot, enemy, control) {
      const began = performance.now();
      try {
        if (!control.aimDirection) return false;
        const clear = enemy ? hitVolumes.seesSample(bot,enemy,eyeHeight,opticalSegment,control.aimPoint) &&
          botCombat.canFire(bot, enemy, control.aimPoint) :
          tactical && botCombat.canFireAt(bot, control.coverPoint, control.aimDirection, CZ.weaponProfile(bot.weapon));
        if (!clear) return false;
        const fired = match.fire(bot.id, enemy?.id ?? null, { bot: true, direction: control.aimDirection });
        if (fired) ai.noteShot(bot.id);
        return fired;
      } finally { cpu.combatMs += performance.now() - began; }
    },
    resolveBotShot: (bot, shot) => botCombat.resolveShot(bot, shot),
    weaponDamage(target, amount, attacker, { weapon, profile, headshot, hitgroup, shot, blind, backstab }) {
      return resolveDamage(target, amount, attacker.id, {
        armorRatio: profile?.armorRatio ?? .5,
        hitgroup: hitgroup || (headshot ? 'head' : 'chest'),
        type: profile ? 'bullet' : 'combat_knife', shot, blind, backstab,
        weapon,
      });
    },
    onEvent,
  };

  function createMatch() {
    seed = CZ.matchSeed(requestedSeed);
    return CZ.createMatch({ config: matchConfig, map, mode, playerTeam: selection === 'vip' ? 'OPS' : selection,
      playerRole: selection === 'vip' ? 'vip' : undefined, seed, hooks });
  }

  function readNativeLoadout() {
    if (!human?.alive || round !== match.state.round || G.inventory.state().busy) return;
    for (const id of human.inventory) {
      const ammo = G.inventory.ammoFor(id);
      if (ammo) human.ammo[id] = ammo;
    }
    const selected = G.cpEquipment.active || G.inventory.state().active;
    if (selected && human.inventory.includes(selected)) human.weapon = selected;
  }

  async function equipRoundLoadout(isReset = false) {
    loadoutError = null;
    const ballistic_shield = human.weapon === 'ballistic_shield';
    const activeMatch = match;
    const activeRound = round;
    const selected = human.inventory.includes(human.weapon) && CZ.weaponProfile(human.weapon)
      ? human.weapon
      : human.inventory.find(id => CZ.weaponProfile(id));
    if (!selected) {
      await G.inventory.setRoundLoadout(human.inventory, null, human.ammo, isReset);
      return ballistic_shield ? G.cpEquipment.select('ballistic_shield') : human.inventory.includes('combat_knife') ? G.cpEquipment.select('combat_knife') : true;
    }
    const equipped = await G.inventory.setRoundLoadout(human.inventory, selected, human.ammo, isReset);
    if (!equipped && match === activeMatch && round === activeRound) loadoutError = 'Could not equip ' + selected;
    if (ballistic_shield && match === activeMatch && round === activeRound) return G.cpEquipment.select('ballistic_shield');
    return equipped;
  }

  function removeDropModel(drop, model) {
    dropModels.delete(drop);
    model.root.removeFromParent();
    model.instance?.dispose();
  }

  function syncDrops() {
    const drops = match.state.drops;
    for (const [drop, model] of dropModels) if (!drops.includes(drop)) removeDropModel(drop, model);
    for (const drop of drops) {
      if (dropModels.has(drop)) continue;
      const instance = G.vintageAssets.createWorldProp(drop.item, drop.ammo?.silenced);
      instance.root.position.copy(vec(drop.position, .005));
      dropRoot.add(instance.root);
      dropModels.set(drop, { root: instance.root, instance });
      instance.ready.catch(error => { dropError = error.message; });
    }
  }

  function syncVitals() {
    if (!human) { player.health = 0; player.alive = false; return; }
    player.health = human.health;
    player.alive = human.alive;
    player.armor = human.armor;
    player.helmet = human.helmet && human.armor > 0;
    if (mode === 'defusal') player.hasDefusalKit = human.hasDefusalKit;
  }

  function syncHumanPose() {
    if (!human?.alive) return;
    human.position = { x: player.pos.x, y: player.pos.y, z: player.pos.z };
    human.yaw = player.yaw + Math.PI;
    human.pitch = player.pitch;
    human.crouching = player.crouching;
    human.ducking = player.ducking;
    human.walking = player.walking;
    human.scoped = !G.cpEquipment.active && G.cpModes?.scoped;
    human.ballisticShieldRaised = G.cpEquipment.ballisticShieldRaised;
    const { crouchHeight, standHeight } = player.tuning;
    human.hitboxScale = (player.crouching ? crouchHeight : standHeight) / CZ.standingHitHeight;
  }

  function resetRound() {
    G.botPolicy?.reset();
    radar.reset();
    radio?.reset();
    G.audio?.resetRound?.();
    finalRescue = null;
    round = match.state.round;
    cpu.cognitionMs = cpu.movementMs = cpu.combatMs = 0;
    for (const key of Object.keys(footstepCounts)) footstepCounts[key] = 0;
    if (human) G.vintageAssets?.operator?.setMatchSide(human.team, human.isVip);
    markerKey = '';
    footfalls.reset();
    nav.reset(match.state);
    ai?.reset();
    botCombat.reset();
    for (const p of match.state.players) {
      p.reload = null;
      p.botMoving = false;
      p.botTriggerHeld = false;
      p.walking = p.ducking = p.crouching = false;
      p.duckTime = 0;
      p.onGround = false;
      p.groundSurface = null;
      p.accuracy = null;
      p.punch = null;
      p.aimTarget = null;
      p.aimReadyAt = 0;
    }
    G.level.reset?.();
    firstPersonTracers.length = 0;
    G.fx?.clear?.();
    for (const objective of G.level.objectives || []) {
      if (objective.object) objective.object.visible = false;
    }
    G.combat.reset();
    G.cpEquipment.reset();
    let ready;
    if (human) {
      const opposing = map.spawns[human.team === 'OPS' ? 'MRC' : 'OPS'][0];
      const spawn = human.position;
      const yaw = spawn.yaw ?? Math.atan2(spawn.x - opposing.x, spawn.z - opposing.z);
      player.reset({ pos: vec(spawn), yaw });
      G.weapon.setVisible?.(true);
      syncHumanPose();
      G.cpEquipment.setRoundCounts(human.grenades);
      ready = equipRoundLoadout(true);
    } else {
      G.cp.holsterWeapon();
      G.weapon.setVisible?.(false);
    }
    syncVitals();
    hitVolumes.reset();
    if (human?.isVip && G.game.state === 'title') {
      // Choosing VIP moves the player out of the first escort slot. Fill it
      // just for the opening camera, without adding a combatant to the match.
      const escort = {id:'OPS-0', team:'OPS', position:map.spawns.OPS[0], alive:true, weapon:'rh_45_covert'};
      const players = match.state.players.map(p => p === human ? escort : p);
      actors.reset({state:{...match.state, players, objective:{...match.state.objective, hostages:[human]}}});
    } else actors.reset(match);
    syncDrops();
    objective?.reset();
    ui?.update();
    return ready;
  }

  function reset(newTeam) {
    activeClock.take();
    dropSwitch = null;
    if (teamChoices.includes(newTeam)) selection = newTeam;
    booted = false;
    match = createMatch();
    human = match.getPlayer('human');
    spectator.reset();
    installBrain();
    proxies.clear();
    booted = true;
    resetRound();
  }

  function canUseHostage() {
    if (mode === 'vip' || !human?.alive || human.team !== 'OPS' || match.state.phase !== 'live' || ui?.open) return null;
    const eye = player.eye;
    const facing = new Vector3();
    G.camera.getWorldDirection(facing);
    let selected = null, distance = Infinity;
    for (const h of hostages()) {
      if (h.health <= 0 || h.rescued || h.leader || CZ.distance(human.position, h.position) > matchConfig.interactionDistance) continue;
      const body = vec(h.position, .97);
      const offset = body.clone().sub(eye);
      if (offset.dot(facing) < offset.length() * .52 || !visible(human.position, h.position)) continue;
      if (offset.lengthSq() < distance) { selected = h; distance = offset.lengthSq(); }
    }
    return selected;
  }

  function closestDrop() {
    return match.state.drops.find(d => match.freeSlot(human,d.item) && CZ.distance(d.position, human.position) <= matchConfig.pickupDistance && visible(human.position, d.position));
  }

  function updateMarkers() {
    const unaided = hostages().filter(h => h.health > 0 && !h.rescued && !h.leader);
    const rescue = hostages().some(h => h.leader === human?.id && !h.rescued);
    const key = human?.alive ? [human.team, rescue, ...unaided.map(h => h.id)].join(':') : 'spectator';
    if (key === markerKey) return;
    markerKey = key;
    if (!human?.alive) { G.hud?.setMarkers?.([]); return; }
    if (map.exits && (mode === 'vip' || rescue)) {
      G.hud?.setMarkers?.(Object.entries(map.exits).map(([id,exit]) => ({
        id:'extraction-'+id, short:id, pos:exit.goal, kind:'extract',
      })));
      return;
    }
    const zone = rescue ? map.rescueZones[0] : null;
    if (individualHostageMarkers) {
      const markers = zone ? [{ id: 'rescue', short: 'RZ', pos: map.rescueGoal || CZ.groundCenter(zone), kind: 'extract' }]
        : unaided.map(h => ({ id: h.id, short: 'H', pos: h.position, kind: 'objective' }));
      G.hud?.setMarkers?.(markers);
      return;
    }
    const average = unaided.reduce((p, h) => p.add(vec(h.position)), new Vector3()).divideScalar(unaided.length || 1);
    G.hud?.setMarkers?.(zone ? [{ id: 'rescue', short: 'RZ', pos: CZ.groundCenter(zone), kind: 'extract' }]
      : unaided.length ? [{ id: 'hostages', short: 'H', pos: average, kind: 'objective' }] : []);
  }

  G.renderer.domElement.dataset.spectatorWorld = '';
  const spectatorWeapon = createSpectatorWeapon(G);
  const firstPersonTracers = [];
  const spectator = G.spectator = CZ.createSpectator({
    THREE: G.THREE, camera: G.camera, post: G.render.post, match: () => match, human: () => human,
    playing: () => G.game.state === 'playing',
    collide: (origin, dir, max) => G.physics.raycast(origin, dir, max)?.dist,
    watchDebug:(actor,dir)=>({post:ai.watchPost(actor),ray:botCombat.inspectRay(actor,dir)}),
    aimPoint(actor) {
      const control=ai?.control(actor);
      const pitch=actor.pitch || 0, yaw=actor.yaw || 0;
      const aim=control?.aimDirection ?? {x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)};
      return vec(actor.position, eyeHeight(actor)).add(botCombat.aimWithRecoil(aim,actor.punch));
    },
    eyeHeight,
    manual: on => { G.matchQA.manual = on; },
    step(dt) {
      const clock = G.matchQA, old = clock.skipRender;
      clock.skipRender = true;
      try { clock.step(dt); } finally { clock.skipRender = old; }
    },
    draw() {
      present(0);
      G.render.frame(0);
    },
    ready: () => spectatorWeapon.ready(),
    info: () => ({ map: mapName, mode, seed }),
  });
  function eyeHeight(actor) {
    if (actor.human && player.eye && player.pos) return player.eye.y-player.pos.y;
    return 1.62 - (1.62-.762) * (actor.crouchBlend ?? Number(!!actor.crouching));
  }
  function present(dt) {
    spectator.updateCamera(dt);
    const fpv = spectator.active && spectator.mode === 'fpv' ? spectator.target : null;
    actors.update(dt, match, fpv?.id);
    const firing = fpv && firstPersonTracers.find(shot => shot.actor === fpv && shot.weapon === fpv.weapon);
    spectatorWeapon.update(fpv, match.state, G.camera, firing?.end);
    // A shot arrives during the simulation tick, before the camera and weapon are posed.
    for (const shot of firstPersonTracers) {
      const muzzle = fpv === shot.actor && fpv.weapon === shot.weapon && spectatorWeapon.muzzleWorld(G.camera, shot.end);
      G.fx?.tracer?.(muzzle || shot.origin, shot.end, {includeStart:!!muzzle,trail:false});
    }
    firstPersonTracers.length = 0;
  }

  function update(dt) {
    if (G.game.state !== 'playing' || document.hidden) return;
    const measured = activeClock.take();
    const seconds = G.matchQA?.manual ? dt : measured;
    syncHumanPose();
    readNativeLoadout();
    const hostage = objective ? null : canUseHostage();
    const action = objective?.interaction();
    if (G.input.pressed?.('interact') && !hostage && !action) api.interact();
    if (G.input.touch || G.input.gamepad && !G.input.locked) {
      const weaponDrop = objective && api.canMove && !action ? closestDrop() : null;
      G.hud?.setPrompt?.(action?.label || (weaponDrop ? 'Pick up ' + (itemLabel(weaponDrop.item) || weaponDrop.item.toUpperCase())
        : hostage ? 'Escort hostage' : null), action?.progress ?? (hostage?.progress || 0) / matchConfig.hostageUseTime);
    }
    const input = !human?.alive ? {} : objective ? objective.captureInput(action)
      : { interact: !!hostage && !!G.input.down('interact'), hostageId: hostage?.id };
    if (match.state.drops.length && api.canMove && !dropSwitch && !G.inventory.state().busy && !G.cpEquipment.busy && match.touchPickup(human)) void equipRoundLoadout();
    spectator.tick(dt);
    match.tick(dt, human ? { human: input } : {}, seconds);
    if (round !== match.state.round) resetRound();
    hitVolumes.update(dt);
    if (activePhase()) {
      const o = match.state.objective;
      const anchoredDefusalKit = objective?.stationaryDefuse && o.action === 'defuse' ? o.actor : null;
      const began = performance.now();
      nav.separateActors([...match.state.players, ...hostages()], dt, anchoredDefusalKit);
      cpu.movementMs += performance.now() - began;
    }
    syncVitals();
    syncDrops();
    if (objective) objective.update(dt);
    else updateMarkers();
    G.botPolicy?.end();
    // Directional sprites need the camera that will render this frame.
    present(dt);
    radio.update(dt);
    radar.update(dt);
    ui.update();
  }

  function resolveDamage(target, amount, attacker, { armorRatio = .5, hitgroup = 'chest', type, weapon, shot, wallbang, blind, backstab } = {}) {
    if (!target?.alive || !(amount > 0)) return false;
    const group = hitgroup === 'leg' ? 'legs' : hitgroup;
    const result = type === 'fall' || type === 'world'
      ? { healthDamage: amount, armorLeft: target.armor }
      : G.cpCombat.typedArmor(amount * CPCombatRules.hitgroupScale(group), target.armor, armorRatio, group, target.helmet, type);
    const source = weapon ?? (['combat_knife', 'frag_grenade', 'c4'].includes(type) ? type : null);
    return match.damage(target.id, result.healthDamage, attacker, {
      armorResolved: true,
      armorLeft: result.armorLeft,
      weapon: source, shot, wallbang, blind, backstab,
      hitgroup: group,
      headshot: type === 'bullet' && group === 'head',
      cause: type === 'fall' || type === 'world' ? type : undefined,
      explosion: type === 'explosion',
    });
  }

  function damageActor(actor, amount, options) {
    if (G.gameplay?.playback) return false;
    if (actor.id.startsWith('hostage-')) {
      const group = options?.hitgroup === 'leg' ? 'legs' : options?.hitgroup;
      const accepted = match.damageHostage(actor.id, amount * CPCombatRules.hitgroupScale(group), options?.ownerId ?? human?.id);
      return accepted && actor.health <= 0;
    }
    return resolveDamage(actor, amount, options?.type === 'c4' ? null : options?.ownerId ?? human?.id, options) && !actor.alive;
  }

  function damageHuman(amount, from, options) {
    if (G.gameplay?.playback || !human?.alive || player.invulnerable) return false;
    syncHumanPose();
    readNativeLoadout();
    const attacker = options?.type === 'frag_grenade' ? options.ownerId ?? human?.id : null;
    const accepted = resolveDamage(human, amount, attacker, options);
    syncVitals();
    return accepted;
  }

  let purchaseQueue = Promise.resolve();
  function buyInOrder(id, options) {
    const buyer = human, session = match, number = round, side = buyer?.team;
    const valid = () => session === match && round === number && match.state.round === number &&
      buyer === human && buyer?.team === side && G.game.state === 'playing' && match.canBuy('human');
    if (!valid()) return Promise.resolve(false);
    const purchase = purchaseQueue.then(async () => {
      while (valid() && (G.inventory.state().busy || G.cpEquipment.busy)) {
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      if (!valid()) return false;
      readNativeLoadout();
      const weapons = human.inventory.slice();
      const quick = id === 'autobuy' || id === 'rebuy';
      const ok = quick ? match.quickBuy('human',id) : match.buy('human',id,options);
      if (!ok) return false;
      syncVitals();
      G.cpEquipment.setRoundCounts(human.grenades);
      if (human.inventory.some(w => !weapons.includes(w))) await equipRoundLoadout();
      else for (const w of human.inventory) {
        if (human.ammo[w]) G.inventory.setReserveFor(w,human.ammo[w].reserve);
      }
      return true;
    });
    purchaseQueue = purchase.catch(() => false);
    return purchase;
  }

  const api = G.matchRounds = {
    mode, rules, mapName, titlePremise, update, reset, damageActor, damageHuman,
    damageEnvironment(id, amount) {
      if (id === human?.id && player.invulnerable) return false;
      const accepted = match.damage(id, amount, null);
      if (accepted && id === human?.id) syncVitals();
      return accepted;
    },
    teamChoices,
    siteNames: Object.keys(map.sites || {}).sort().join(' + '),
    tacticalFirearms: tactical
      ? Object.keys(matchConfig.items).filter(id => G.cp.firearms.includes(id)) : null,
    get canMove() { return activePhase() && !!human?.alive && !ui?.open; },
    get canFight() { return this.canMove && !objective?.blocksCombat(); },
    get canReload() { return this.canFight || (match.state.phase === 'roundEnd' && !!human?.alive && !ui?.open); },
    get canBuy() { return !!human && match.canBuy('human'); },
    get modalOpen() { return !!ui?.open || match?.state.phase === 'matchEnd'; },
    get handlesUnlock() { return spectator.active || this.modalOpen || !!ui?.handlesRadioUnlock; },
    get state() { return match.state; },
    get radar() { return radar; },
    visiblePoint,
    get matchId() { return match.matchId; },
    get careerSaved() { return match.careerSaved; },
    get human() { return human; },
    onDeploy() {
      if (!human && G.input.locked) G.input.exitLock?.();
      if (query.get('manual') === '1' && G.matchQA) G.matchQA.manual = true;
      if (human?.isVip) actors.reset(match);
      else actors.update(0, match);
      spectator.refresh();
    },
    get radio() { return radio; },
    get radioMenuOpen() { return !!ui?.radioMenuOpen; },
    get ai() { return ai; },
    tactics,
    botCombat,
    isFriendly(actor) { return actor.team === human?.team && !matchConfig.mp_friendlyfire; },
    get watched() { return spectator.target; },
    setTeam(next) {
      if (!teamChoices.includes(next)) return false;
      if (G.game.state === 'playing' && match.state.phase !== 'matchEnd') return false;
      reset(next);
      return true;
    },
    ammoOffer(id, options) { return match.ammoOffer('human',id,options); },
    items() { return match.buyItems('human',{fillReserve:true}); },
    buy:buyInOrder,
    drop() {
      if (!this.canFight || G.inventory.state().busy || G.cpEquipment.busy) return false;
      if (G.cpEquipment.active && G.cpEquipment.active !== 'ballistic_shield') return G.cpEquipment.active === 'c4' && !!objective?.drop();
      readNativeLoadout();
      const dropped = match.drop('human');
      if (dropped) {
        const change = dropSwitch = { pickup: null };
        void equipRoundLoadout().finally(() => {
          if (dropSwitch !== change) return;
          dropSwitch = null;
          if (change.pickup && G.game.state === 'playing' && closestDrop() === change.pickup) api.interact();
        });
      }
      syncDrops();
      return dropped;
    },
    interact() {
      if (!this.canFight || (objective ? objective.interaction() : canUseHostage())) return false;
      const target = closestDrop();
      if (!target) return false;
      // E is edge-triggered. Preserve a tap during the automatic equipment
      // switch and check the same ground item again before transferring it.
      if (dropSwitch) { dropSwitch.pickup = target; return true; }
      if (!human?.alive || G.inventory.state().busy || G.cpEquipment.busy) return false;
      readNativeLoadout();
      if (!match.pickup('human', target)) return false;
      void equipRoundLoadout();
      syncDrops();
      return true;
    },
    interactionHint() {
      const fr = window.CZMapLanguage?.language === 'fr';
      const action = objective?.interaction();
      if (action) return action;
      const hostage = objective ? null : canUseHostage();
      if (hostage) return {text: fr ? 'Maintenir E pour escorter' : 'Hold E to escort', progress:hostage.progress / matchConfig.hostageUseTime};
      const drop = this.canFight && closestDrop();
      return drop ? {text:(fr ? 'E · Ramasser ' : 'E · Pick up ') + (itemLabel(drop.item) || drop.item.toUpperCase()), progress:0} : null;
    },
    prompt() {
      const hint = this.interactionHint();
      return hint ? hint.text + (hint.progress > 0 ? ' · ' + Math.min(100, Math.round(hint.progress * 100)) + '%' : '') : '';
    },
    canEquip(id) {
      return !!human?.alive && (id === 'combat_knife' && human.inventory.includes(id) || id === 'nvg' && human.nvg || human.grenades[id] > 0
        || id === 'ballistic_shield' && human.inventory.includes('ballistic_shield') || id === 'c4' && !!objective?.canEquipC4());
    },
    consumeEquipment(id) {
      const item = grenadeIds.has(id) && id;
      if (item && human?.grenades[item] > 0) human.grenades[item]--;
    },
    nextSpectator() { spectator.next(1); },
    diagnostics() {
      return { ...match.snapshot(), seed, human: human?.id ?? null, loadoutError, dropError,
        botMode: matchConfig.botMode, pilotEconomy: matchConfig.pilotEconomy, cpu: { ...cpu },
        footsteps: { ...footstepCounts }, economy: match.botEconomy?.diagnostics(),
        ...(map.rescueGoal ? { rescueGoal: { ...map.rescueGoal }, rescueZones: map.rescueZones.map(zone => ({
          min: { ...zone.min }, max: { ...zone.max },
        })) } : {}),
        ...(objective ? { objectivePresentation: objective.diagnostics() } : {}),
        ai: ai.diagnostics(), botCombat: botCombat.diagnostics(), tactics: tactics.diagnostics(),
        nav: nav.diagnostics?.(), actors: typeof actors.diagnostics === 'function' ? actors.diagnostics() : actors.diagnostics };
    },
  };
  match = createMatch();
  human = match.getPlayer('human');
  objective = await createObjective?.(G, { map, getMatch: () => match, getHuman: () => human });
  if (objective) {
    hooks.canDropBomb = () => G.cpEquipment.active === 'c4';
    hooks.bombPosition = objective.groundPosition;
    hooks.lineOfSightToBomb = objective.lineOfSightToBomb;
    hooks.plantTarget = objective.plantTarget;
    hooks.canMaintainPlant = objective.canMaintainPlant;
    hooks.canUsePlantedBomb = objective.canUsePlantedBomb;
    hooks.defuseView = objective.defuseView;
    hooks.stationaryDefuse = objective.stationaryDefuse;
  }
  installBrain();
  actors = await createActors(G, { match });
  // The title camera moves independently of the paused match simulation.
  G.render.addPrePass(() => {
    if (G.game.state === 'title') actors.update(0);
  });
  radio = createRoundRadio(G, api, undefined, {tactical});
  const radar = createTacticalRadar(G, api, map, visiblePoint, eyeHeight);
  ui = installMatchRoundUI(G, api, radar);
  nativeEnemies.clear();
  Object.defineProperty(nativeEnemies, 'list', { configurable: true, get: allTargets });
  nativeEnemies.raycast = (origin, direction, maxDistance) => {
    const hit = hitVolumes.raycast(origin, direction, maxDistance);
    return hit ? { ...hit, enemy: actorProxy(hit.actor), hitgroup: hit.part, part: hit.part === 'head' ? 'weak' : 'body' } : null;
  };
  player.damage = (amount, from, type = 'world') => damageHuman(amount, from, { type });
  G.events.on('equipment:detonate', event => {
    if (event.ownerId) ai?.grenadeDetonated?.(event.ownerId, event.type, event.position);
  });
  G.events.on('equipment:throw', event => {
    const sender = event.ownerId ? match.getPlayer(event.ownerId) : human;
    if (activePhase() && sender?.alive && grenadeIds.has(event.type)) radio.grenade(sender);
  });
  G.events.on('game:state', () => {
    syncClock();
    if (G.game.state !== 'playing') radio.reset();
  });
  G.events.on('round:clockMode', () => { syncClock(); activeClock.take(); });
  document.addEventListener('visibilitychange', syncClock);
  syncClock();
  booted = true;
  await resetRound();
  if (!query.has('playback')) G.botPolicy = installBotPolicy(G, api, {
    nav, getAI:() => ai, getMatch:() => match, eyeHeight, seed:() => seed, bots:matchConfig.botMode,
    blinded:bot => G.cpEquipment.enemyBlinded(actorProxy(bot)),
  });
  if (G.botPolicy?.ready) await G.botPolicy.ready;
  G.gameplay = installGameplayRecorder(G, api, {
    seed: () => seed, bots: matchConfig.botMode,
    present(dt) {
      syncHumanPose();
      actors.update(dt, match);
      hitVolumes.update(dt);
    },
  });
  if (query.get('spectator') === '1') {
    const deploy = () => {
      if (!window.__ready) { requestAnimationFrame(deploy); return; }
      if (G.game.state !== 'playing') G.game.start({ skipIntro: true });
      else api.onDeploy();
    };
    requestAnimationFrame(deploy);
  }
  return api;
}

export { installMatchRounds };
