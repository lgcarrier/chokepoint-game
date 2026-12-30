import { createVintageActors } from './sprites/actors.js';
import { supportsMultiplayerMission } from './simulation/multiplayer-maps.js';
import { actorEyeHeight, createRoundBots } from './simulation/round-bots.js';
import { hitScale } from './simulation/hit-volumes.js';
import { bindNativeOperator, operatorEvent } from './simulation/operator-state.js';
import { resolveRoundDamage, roundConfig, selectHostage } from './simulation/round.js';
import { roundSound } from './simulation/hearing.js';
import { createCPFootsteps, itemLabel } from './audio/scene.js';
import { grenadeIds } from './simulation/equipment.js';
import { createSnapshotCues, createSpectatorWeapon } from './spectator.js';
import { createRoundRadio } from './radio.js';
import { createTacticalRadar } from './radar.js';
import { installMatchRoundUI } from './interface.js';
import { installBotPolicy } from './bots/policy.js';
import { installGameplayRecorder } from './gameplay.js';

/* Connect the native controller and assets to a CZ match. */
async function installMatchRounds(G, config, {
  mode = 'hostage', mapName, createMap, createBotObjective, createObjective,
  createActors = createVintageActors,
  titlePremise, individualHostageMarkers = false, hostageCount,
} = {}) {
  if (G.params?.mode !== mode) return;
  if (!G.inventory?.setRoundLoadout || !G.cpEquipment || !G.cpCombat) {
    throw new Error(mapName + ' rounds require the firearm and equipment library.');
  }

  const { Vector3, Group } = G.THREE;
  const vec = (p, height = 0) => new Vector3(p.x, p.y + height, p.z);
  const map = createMap(G);
  if (mode === 'hostage') {
    const count = map.hostages?.length;
    const valid = hostageCount == null ? count >= 4 && count <= 6 :
      count === hostageCount && count >= 2 && count <= 6;
    if (!valid) throw new Error(mapName + ' needs ' + (hostageCount ?? '4 to 6') + ' hostages for Hostage Rescue.');
  }
  const query = new URLSearchParams(location.search);
  // An explicit roster describes the opening sides. Halftime swaps the squads
  // intact, including the seat chosen by the local player.
  const localMatch = query.has('localMatch');
  const size = key => !localMatch && /^[1-5]$/.test(query.get(key)) ? Number(query.get(key)) : 5;
  let sizes = {OPS:size('ops'), MRC:size('mrc')};
  let takeover = !localMatch && !query.has('playback') && ['manual','auto'].includes(query.get('takeover'))
    ? query.get('takeover') : 'off';
  let autoAt = Infinity;
  mapName = window.__CHOKEPOINT_MAP?.name || mapName;
  const defaultBots = window.__CHOKEPOINT_MAP?.defaultBots ?? 'classic';
  const tactical = (query.get('bots') || defaultBots) === 'tactical';
  const flags = CZ.parseFlags(location.search);
  const requestedSeed = Number(query.get('seed'));
  let seed;
  const rules = CZMatchRules.selected(mode, query.get('rules'));
  const matchConfig = roundConfig(config, {mode, settings:CZMatchRules.settings(mode, rules),
    tactical, firearms:G.cp.firearms, roundTime:flags.mp_roundtime});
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
  const dropModels = new Map();
  const dropRoot = new Group();
  dropRoot.name = mapName + ' round weapon drops';
  G.scene.add(dropRoot);

  // An inspection camera observes the complete roster, including the fifth start.
  const inspectSpawns = query.get('inspect') === '1' && !!G.level.layout?.spawnCameraYaw;
  const teamChoices = (mode === 'vip' ? ['OPS','vip','MRC','spectator'] : ['OPS','MRC','spectator'])
    .filter(choice => !map.missionTeam || choice === 'spectator' || (choice === 'vip' ? 'OPS' : choice) === map.missionTeam);
  const requestedTeam = inspectSpawns || query.get('spectator') === '1' ? 'spectator' :
    query.get('team') === 'vip' ? 'vip' : CPIdentity.side(query.get('team'));
  let selection = teamChoices.includes(requestedTeam) ? requestedTeam : teamChoices[0];
  let match, actors, ai, ui, radio, human, objective, round = 0, loadoutError = null;
  const bots = createRoundBots(G, {map, tactical, createBotObjective, eyeHeight, sampleFootsteps,
    blinded:bot => bot.visionBlockedUntil > match.state.elapsed,
    onRadioContact:(sender, enemy) => radio.contact(sender, enemy)});
  const { nav, tactics, botCombat, hitVolumes, visible, visiblePoint, cpu } = bots;
  const emitFootfall = event => G.audio?.emitGameplaySound?.(event);
  const footfalls = createCPFootsteps(event => map.playFootfall ? map.playFootfall(event, emitFootfall) : emitFootfall(event),
    p => G.audio?.surfaceAt?.(p), p => G.audio?.audioMaterialAt?.(p), map.audibleWalkAt);
  let dropError = null, booted = false, markerKey = '';
  let dropSwitch = null;
  let finalRescue = null;
  const footstepCounts = { running: 0, walking: 0, hostages: 0, ladder: 0 };
  const resetEvent = () => {
    ui?.update();
    G.spectator?.refresh();
  };
  G.events.on('game:state', resetEvent);
  const hostages = () => match.state.objective.hostages || [];
  const activePhase = () => match.state.phase === 'live' || match.state.phase === 'planted';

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
    bots.installBrain(match, seed, objective?.defuseApproaches);
    ai = bots.ai;
  }

  function onEvent(event) {
    if (!booted) return;
    G.botPolicy?.event(event);
    spectator.event(event);
    radio.event(event);
    const who = match.getPlayer(event.player);
    if (event.type === 'shot' || event.type === 'damage') operatorEvent(who, event.type, event.weapon);
    const cue = roundSound(event, who, eyeHeight);
    // Firearms reach the mixer through match:botShot after positioning the tracer.
    if (cue && cue.type !== 'shot') {
      if (cue.type === 'fall' && who?.human && fallContact) {
        Object.assign(cue, fallContact);
        fallContact = null;
      }
      G.audio?.emitGameplaySound?.(cue);
    }
    switch (event.type) {
      case 'matchEnd':
        if (human && window.CPCombatUI && !G.gameplay?.playback)
          match.careerSaved = CPCombatUI.saveMatch(match.matchId, match.state.weaponStats.human || {});
        break;
      case 'live':
        // In attack missions the authored opening assigns C4 to the local
        // attacker. A neutral camera or a defender keeps the rules' MRC draw.
        if (map.missionTeam !== 'MRC' || human?.team === 'MRC') map.onLive?.(match);
        break;
      case 'roundEnd':
        player.vel.x = player.vel.z = 0;
        G.audio?.endRound?.();
        if (human && (!matchConfig.mp_maxrounds || match.state.round < matchConfig.mp_maxrounds) &&
            (!matchConfig.mp_winlimit || Math.max(...Object.values(match.state.score)) < matchConfig.mp_winlimit))
          G.vintageAssets.stageNextRound?.(match.state.players, match.state.round === matchConfig.mp_halftime);
        // End the old round's loops first, then let its final one-shot ring out.
        if (match.state.objective.resolution === 'exploded')
          sound('c4_explode', null, match.state.objective.position);
        if (finalRescue) sound('hostage_rescue', finalRescue);
        finalRescue = null;
        break;
      case 'shot': {
        if (cue?.type !== 'shot') break;
        const origin = cue.position;
        const direction = event.direction ? vec(event.direction).normalize() : new Vector3(Math.sin(who.yaw), 0, Math.cos(who.yaw));
        const end = origin.clone().addScaledVector(direction, Math.min(event.distance ?? matchConfig.botAttackRange, matchConfig.botAttackRange));
        if (spectator.mode === 'fpv' && spectator.target === who) {
          firstPersonTracers.push({ actor:who, weapon:event.weapon, origin, end });
        } else G.fx?.tracer?.(origin, end, {trail:false});
        G.events.emit('match:botShot', { ...event, source:who, origin });
        break;
      }
      case 'damage': {
        // A snapshot hides other players' positions. Only the host runs bot perception.
        if (!api.snapshotCues && who && !who.human && event.attacker && event.attacker !== who.id &&
            match.getPlayer(event.attacker)?.team !== who.team) ai?.observeDamage?.(who.id);
        if (who?.human && player.alive) {
          const attacker = match.getPlayer(event.attacker);
          nativeDamage(event.amount, attacker ? vec(attacker.position, 1.25) : player.pos);
        }
        break;
      }
      case 'death':
        if (who?.human) {
          const auto = takeover === 'auto' && match.alive(human.team).some(p => p !== human);
          autoAt = auto ? match.state.elapsed + .5 : Infinity;
          if (!auto && G.input.locked) G.input.exitLock?.();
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
        G.hud?.message?.(window.CZMapLanguage?.language === 'fr' ? 'Otage secouru' : 'Hostage rescued', 2.5);
        if (hostages().every(h => h.rescued)) finalRescue = actor;
        else sound('hostage_rescue', actor);
        break;
      }
    }
    objective?.onEvent(event);
    G.events.emit('match:roundEvent', event);
  }

  const hooks = { ...bots.hooks, onEvent,
    hostageRoster: mode === 'hostage' ? {
      mapId:window.__CHOKEPOINT_MAP?.id, cast:G.level?.hostageCast,
      placed:(G.level?.vintageNPCs || []).map(npc=>npc.skin),
    } : undefined,
    // A borrowed body keeps its score and gear. Only shots made while
    // controlled by the player should contribute to the local career.
    statsOwner: (actor, {humanThrow}) => (humanThrow ?? actor.human) ? 'human' : actor.id,
    beforeRound(session) {
      if (!human || human.id === 'human') return;
      human.human = false;
      human = session.getPlayer('human');
      human.human = true;
    },
  };

  function createMatch(previewSeed) {
    seed = CZ.matchSeed(previewSeed ?? requestedSeed);
    return CZ.createMatch({ config: matchConfig, map, mode, playerTeam: selection === 'vip' ? 'OPS' : selection,
      teamSizes: sizes.OPS === 5 && sizes.MRC === 5 ? undefined : sizes,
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

  async function equipRoundLoadout(isReset = false, adopt = false) {
    loadoutError = null;
    const owner = human;
    const equipment = human.weapon === 'ballistic_shield' || (adopt && api.canEquip(human.weapon)) ? human.weapon : null;
    const activeMatch = match;
    const activeRound = round;
    const selected = human.inventory.includes(human.weapon) && CZ.weaponProfile(human.weapon)
      ? human.weapon
      : human.inventory.find(id => CZ.weaponProfile(id));
    const equipped = await G.inventory.setRoundLoadout(owner.inventory, selected ?? null, owner.ammo, isReset);
    if (match !== activeMatch || round !== activeRound || human !== owner || !owner.alive) return false;
    if (selected && !equipped) loadoutError = 'Could not equip ' + selected;
    if (equipment) return G.cpEquipment.select(equipment);
    if (!selected) return owner.inventory.includes('combat_knife') ? G.cpEquipment.select('combat_knife') : true;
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
      const placed = G.vintageAssets.groundWeapons?.create(drop, match.state, seed);
      const instance = placed ?? G.vintageAssets.createWorldProp(drop.item, drop.ammo?.silenced);
      if (!placed) instance.root.position.copy(vec(drop.position, .005));
      dropRoot.add(instance.root);
      dropModels.set(drop, { root: instance.root, instance });
      instance.ready.catch(error => { dropError = error.message; });
    }
    // Allocate room for the objective beside the firearm and sidearm.
    objective?.syncLoose?.(seed);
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
    human.hitboxScale = hitScale(player.crouching);
  }

  // Keep each readiness check tied to the exact roster it was started for.
  // A slow response from a previous side or round must not release a new one.
  let preparing, waitingSince, retryAfter = 0, preparationFailed = false;
  function prepareRound(equip) {
    if (localMatch || !human || query.has('playback')) return;
    preparationFailed = false;
    const work = Promise.allSettled([equip, actors.prepareRound?.(), G.vintageAssets.prepareGear?.(),
      window.__ready && !G.matchQA?.manual ? G.vintageAssets.prepareUniform?.() : undefined
    ]).then(results => {
      if (preparing !== work) return;
      preparing = null;
      const failed = results.find(r => r.status === 'rejected' || r.value === false);
      if (failed && match.state.phase === 'freeze') {
        // Recover without advancing the clock or discarding the player's buy.
        preparationFailed = true;
        retryAfter = performance.now() + 3000;
        if (failed.reason) console.warn('Round preparation', failed.reason);
        return false;
      }
      return true;
    });
    preparing = work;
  }

  function resetRound() {
    preparing = waitingSince = null;
    preparationFailed = false;
    G.vintageAssets.endIntermission?.();
    autoAt = Infinity;
    G.botPolicy?.reset();
    radar.reset();
    radio?.reset();
    G.audio?.resetRound?.();
    finalRescue = null;
    round = match.state.round;
    for (const key of Object.keys(footstepCounts)) footstepCounts[key] = 0;
    if (human) G.vintageAssets?.operator?.setMatchSide(human.team, human.isVip);
    markerKey = '';
    footfalls.reset();
    bots.reset();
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
    if (human) bindNativeOperator(human, G);
    if (human?.isVip && G.game.state === 'title') {
      // Choosing VIP moves the player out of the first escort slot. Fill it
      // just for the opening camera, without adding a combatant to the match.
      const escort = {id:'OPS-0', team:'OPS', position:map.spawns.OPS[0], alive:true, weapon:'rh_45_covert'};
      const players = match.state.players.map(p => p === human ? escort : p);
      actors.reset({state:{...match.state, players, objective:{...match.state.objective, hostages:[human]}}});
    } else actors.reset(match);
    syncDrops();
    prepareRound(ready);
    objective?.reset();
    ui?.update();
    return ready;
  }

  function reset(newTeam) {
    G.activeClock.take();
    dropSwitch = null;
    if (teamChoices.includes(newTeam)) selection = newTeam;
    booted = false;
    // The first deployment uses the seed of the lineup shown on the title
    // screen. A retry still rolls a fresh match unless a seed was requested.
    match = createMatch(G.game.state === 'title' && !newTeam && !localMatch ? seed : undefined);
    human = match.getPlayer('human');
    spectator.reset();
    installBrain();
    proxies.clear();
    booted = true;
    resetRound();
    // Play again replaces the roster without leaving the playing state.
    if (G.game.state === 'playing') G.events.emit('match:reset');
  }

  function canTakeOver(id) {
    if (takeover === 'off' || G.gameplay?.playback || G.game.state !== 'playing' ||
        !human || human.alive || !activePhase()) return false;
    const target = match.getPlayer(id);
    return !!target?.alive && !target.human && target.team === human.team;
  }

  function takeOver(id) {
    if (!canTakeOver(id)) return false;
    const target = match.getPlayer(id);
    const motion = nav.velocity(target);
    G.gameplay?.finish?.('death');
    autoAt = Infinity;
    dropSwitch = null;
    if (match.state.objective.actor === id) match.mode.cancelInteraction?.(target);
    human.human = false;
    human = target;
    human.human = true;
    bindNativeOperator(human, G);
    G.events.emit('match:takeover');
    human.botMoving = human.botTriggerHeld = false;
    human.reload = human.action = null;
    nav.handoff(human);
    ai.refreshRoster();
    spectator.updateCamera(0);
    spectator.reset();
    // Adopt this operator in place. Never reset the round, projectiles,
    // bomb, escorts, other bot brains or the match's inventory.
    player.reset({pos:vec(human.position), yaw:(human.yaw || 0) - Math.PI,
      pitch:human.pitch, crouching:human.crouching, ducking:human.ducking, duckTime:human.duckTime});
    if (motion) player.vel.copy(motion);
    player.onGround = human.onGround ?? true;
    G.vintageAssets?.operator?.setMatchSide(human.team, human.isVip);
    G.cpEquipment.adoptOperator(human);
    G.cpEquipment.setRoundCounts(human.grenades);
    G.weapon.setVisible?.(true);
    syncVitals();
    syncHumanPose();
    void equipRoundLoadout(true, true);
    markerKey = '';
    radar.reset();
    radio.reset();
    ui.update();
    if (!G.input.touch && !G.input.locked && G.input.mode === 'lock') G.input.requestLock?.();
    return true;
  }

  function canUseHostage() {
    if (mode !== 'hostage' || !human?.alive || ui?.open) return null;
    return selectHostage(match,human,player.eye,G.camera.getWorldDirection(new Vector3()));
  }

  function closestDrop() {
    return match.state.drops.find(d => match.freeSlot(human,d.item) && CZ.distance(d.position, human.position) <= matchConfig.pickupDistance && visible(human.position, d.position));
  }

  // HUD elements are cached by objective ID. Keep their world anchors live
  // as waiting civilians take small steps, without rebuilding the HUD.
  const hostageMarkers = [];
  function trackHostages(group) {
    const pos = new Vector3();
    const update = () => group.reduce((p,h) => p.add(h.position),pos.set(0,0,0)).divideScalar(group.length);
    hostageMarkers.push(update);
    return update();
  }

  function updateMarkers(human = api.human) {
    const civilians = hostages();
    const waiting = civilians.filter(h => h.position && h.health > 0 && !h.rescued && !h.leader);
    const panic = human?.team === 'OPS' ? waiting.filter(h => h.fear === 'panic') : [];
    const unaided = waiting.filter(h => !panic.includes(h));
    const rescue = civilians.some(h => h.leader === human?.id && !h.rescued);
    // Share one label per room at range. Split it on approach or when a
    // former follower has moved away from the original group.
    const groups = [];
    if (human?.alive && map.hostageGroups) {
      for (const indices of map.hostageGroups) {
        const group = indices.map(i => civilians[i]).filter(h => unaided.includes(h));
        if (group.length > 1 && group.every(h => !h.used && CZ.distance(h.position, human.position) > 35))
          groups.push(group);
      }
    }
    const key = human?.alive ? [match.state.round, human.id, human.team, rescue, ...panic.map(h => h.id), "waiting", ...unaided.map(h => h.id), ...groups.map(g => g[0].id)].join(':') : 'spectator';
    if (key === markerKey) {
      for (const update of hostageMarkers) update();
      return;
    }
    hostageMarkers.length = 0;
    markerKey = key;
    if (!human?.alive) { G.hud?.setMarkers?.([]); return; }
    const show = markers => {
      for (const h of panic) markers.push({id:h.id, short:'H!', pos:trackHostages([h]), kind:'objective'});
      G.hud?.setMarkers?.(markers);
    };
    if (map.exits && (mode === 'vip' || rescue)) {
      show(Object.entries(map.exits).map(([id,exit]) => ({
        id:'extraction-'+id, short:id, pos:exit.goal, kind:'extract',
      })));
      return;
    }
    const zone = rescue ? map.rescueZones[0] : null;
    if (individualHostageMarkers) {
      const markers = [];
      if (zone) markers.push({id:'rescue', short:'RZ', pos:map.rescueGoal || CZ.groundCenter(zone), kind:'extract'});
      // Keep the other room visible while leading the first pair out.
      if (!zone || map.hostageGroups) for (const h of unaided) {
        if (!groups.some(g => g.includes(h))) markers.push({id:h.id, short:'H', pos:trackHostages([h]), kind:'objective'});
      }
      for (const group of groups) {
        const pos = trackHostages(group);
        markers.push({id:group[0].id, short:'H ×'+group.length, pos, kind:'objective'});
      }
      show(markers);
      return;
    }
    show(zone ? [{ id: 'rescue', short: 'RZ', pos: CZ.groundCenter(zone), kind: 'extract' }]
      : unaided.length ? [{ id: 'hostages', short: 'H', pos: trackHostages(unaided), kind: 'objective' }] : []);
  }

  G.renderer.domElement.dataset.spectatorWorld = '';
  const spectatorWeapon = createSpectatorWeapon(G);
  const firstPersonTracers = [];
  const spectator = G.spectator = CZ.createSpectator({
    THREE: G.THREE, camera: G.camera, post: G.render.post, match: () => match, human: () => human,
    canTakeOver:id => takeover === 'manual' && canTakeOver(id), takeOver,
    // A fallen player follows teammates until the final result. Give the
    // mission controls the screen even if the player hid the spectator HUD.
    playing: () => G.game.state === 'playing' && !(window.CPMissions && human && match.state.phase === 'matchEnd'),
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
    return actor.presentationEyeHeight ?? actorEyeHeight(actor);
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
    const seconds = G.time.activeDt;
    syncHumanPose();
    readNativeLoadout();
    const hostage = objective ? null : canUseHostage();
    const action = objective?.interaction();
    if (G.input.pressed?.('interact') && !hostage && !action) api.interact();
    if (G.input.touch || G.input.gamepad && !G.input.locked) {
      const weaponDrop = objective && api.canMove && !action ? closestDrop() : null;
      G.hud?.setPrompt?.(action?.label || (weaponDrop ? 'Pick up ' + (itemLabel(weaponDrop.item) || weaponDrop.item.toUpperCase())
        : hostage?.fear === 'panic' ? (window.CZMapLanguage?.language === 'fr' ? 'Rassurer' : 'Reassure')
        : hostage ? 'Escort hostage' : null), action?.progress ?? (hostage?.progress || 0) / matchConfig.hostageUseTime);
    }
    const input = !human?.alive ? {} : objective ? objective.captureInput(action)
      : { interact: !!hostage && !!G.input.down('interact'), hostageId: hostage?.id };
    if (match.state.drops.length && api.canMove && !dropSwitch && !G.inventory.state().busy && !G.cpEquipment.busy && match.touchPickup(human)) void equipRoundLoadout();
    spectator.tick(dt);
    // Start the full buy period immediately. Once its last tick is due,
    // keep rendering and processing purchases until the latest roster is
    // drawable. Consume elapsed wall time here so it never reaches combat.
    if (human && !localMatch && !query.has('playback') && !G.matchQA?.manual && match.state.phase === 'freeze') {
      if (preparationFailed && performance.now() >= retryAfter)
        prepareRound(loadoutError ? equipRoundLoadout() : undefined);
      if ((preparing || preparationFailed || G.inventory.state().busy || G.cpEquipment.busy) &&
          (waitingSince != null || seconds >= match.state.freezeRemaining)) {
        waitingSince ??= performance.now();
        present(dt);
        ui.update();
        return;
      }
      if (seconds >= match.state.freezeRemaining) G.vintageAssets.cancelGearPreparation?.();
    }
    waitingSince = null;
    match.tick(dt, human ? { [human.id]: input } : {}, seconds);
    if (round !== match.state.round) resetRound();
    if (autoAt !== Infinity && (match.state.elapsed >= autoAt || !activePhase())) {
      autoAt = Infinity;
      const next = match.alive(human.team).find(p => canTakeOver(p.id));
      if (next) takeOver(next.id);
      else if (G.input.locked) G.input.exitLock?.();
    }
    bots.afterTick(dt, objective?.update);
    syncVitals();
    syncDrops();
    if (!objective) updateMarkers();
    G.botPolicy?.end();
    // Directional sprites need the camera that will render this frame.
    present(dt);
    radio.update(dt);
    radar.update(dt);
    ui.update();
  }

  function resolveDamage(target, amount, attacker, options) {
    return resolveRoundDamage(match, target, amount, attacker, options);
  }

  function damageActor(actor, amount, options) {
    if (G.gameplay?.playback) return false;
    if (actor.id.startsWith('hostage-'))
      return resolveDamage(actor, amount, options?.ownerId ?? human?.id, options) && actor.health <= 0;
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
      buyer === human && buyer?.team === side && G.game.state === 'playing' && match.canBuy(human?.id);
    if (!valid()) return Promise.resolve(false);
    const purchase = purchaseQueue.then(async () => {
      while (valid() && (G.inventory.state().busy || G.cpEquipment.busy)) {
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      if (!valid()) return false;
      readNativeLoadout();
      const weapons = human.inventory.slice();
      const quick = id === 'autobuy' || id === 'rebuy';
      const ok = options?.refund ? !G.cpEquipment.grenadePrimed && match.refund(human.id,id) :
        quick ? match.quickBuy(human.id,id) : match.buy(human.id,id,options);
      if (!ok) return false;
      syncVitals();
      G.cpEquipment.setRoundCounts(human.grenades);
      if (!human.nvg) G.cpEquipment.disableNVG();
      syncDrops();
      const held = G.cpEquipment.active;
      let equip;
      if (human.inventory.length !== weapons.length || human.inventory.some(w => !weapons.includes(w)) ||
          held && !api.canEquip(held)) equip = equipRoundLoadout(false, !!options?.refund);
      else for (const w of human.inventory) {
        if (human.ammo[w]) G.inventory.setReserveFor(w,human.ammo[w].reserve);
      }
      if (match.state.phase === 'freeze') prepareRound(equip);
      if (equip) await equip;
      return true;
    });
    purchaseQueue = purchase.catch(() => false);
    return purchase;
  }

  const api = G.matchRounds = {
    mode, rules, mapName, titlePremise, update, reset, damageActor, damageHuman,
    statsOwner:'human', canTakeOver, takeOver,
    get botCpuMs() { return cpu.cognitionMs + cpu.movementMs + cpu.combatMs; },
    get lineup() { return {...sizes, takeover}; },
    get ready() { return preparing; },
    get waitingForGear() { return waitingSince != null; },
    get loadoutProgress() { return actors.loadoutProgress(); },
    get preparationFailed() { return preparationFailed; },
    configure({OPS,MRC,takeover:next}) {
      if (G.game.state !== 'title' || localMatch || query.has('playback') ||
          ![OPS,MRC].every(n=>Number.isInteger(n) && n>=1 && n<=5) ||
          !['off','manual','auto'].includes(next)) return false;
      const changed = sizes.OPS !== OPS || sizes.MRC !== MRC;
      sizes = {OPS,MRC};
      takeover = next;
      if (changed) reset();
      else G.vintageAssets?.refreshGear?.();
      return true;
    },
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
    get canBuy() { return !!human && match.canBuy(human?.id); },
    get modalOpen() { return !!ui?.open || match?.state.phase === 'matchEnd'; },
    get handlesUnlock() { return spectator.active || this.modalOpen || !!ui?.handlesRadioUnlock; },
    get state() { return match.state; },
    get radar() { return radar; },
    visiblePoint,
    get matchId() { return match.matchId; },
    get careerSaved() { return match.careerSaved; },
    get human() { return human; },
    get hostageGunfire() { return !G.gameplay?.playback && this.canFight ? match.hostageGunfire : undefined; },
    get spectatorOnly() { return selection === 'spectator'; },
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
    ammoOffer(id, options) { return match.ammoOffer(human?.id,id,options); },
    items() { return match.buyItems(human?.id,{fillReserve:true}); },
    get grenadePrimed() { return G.cpEquipment.grenadePrimed; },
    buy:buyInOrder,
    refund(id) { return buyInOrder(id,{refund:true}); },
    refundPrice(id) { return G.cpEquipment.grenadePrimed ? 0 : match.refundPrice(human?.id,id); },
    drop() {
      if (!this.canFight || G.inventory.state().busy || G.cpEquipment.busy) return false;
      if (G.cpEquipment.active && G.cpEquipment.active !== 'ballistic_shield') return G.cpEquipment.active === 'c4' && !!objective?.drop();
      readNativeLoadout();
      const dropped = match.drop(human?.id);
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
      if (!match.pickup(human?.id, target)) return false;
      void equipRoundLoadout();
      syncDrops();
      return true;
    },
    interactionHint() {
      const fr = window.CZMapLanguage?.language === 'fr';
      const action = objective?.interaction();
      if (action) return action;
      const hostage = objective ? null : canUseHostage();
      if (hostage?.fear === 'panic') return {text: fr ? 'Maintenir E pour rassurer' : 'Hold E to reassure',
        progress:hostage.progress / matchConfig.hostageUseTime};
      if (hostage) return {text: fr ? 'Maintenir E pour escorter' : 'Hold E to escort', progress:hostage.progress / matchConfig.hostageUseTime};
      const drop = this.canFight && closestDrop();
      return drop ? {text:(fr ? 'E · Ramasser ' : 'E · Pick up ') + (itemLabel(drop.item) || drop.item.toUpperCase()),
        progress:0,grounded:dropModels.get(drop)?.instance.grounded} : null;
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
  radio = createRoundRadio(G, api, undefined, {tactical, map, bots});
  const radar = createTacticalRadar(G, api, map, visiblePoint, eyeHeight);
  ui = installMatchRoundUI(G, api, radar);
  nativeEnemies.clear();
  Object.defineProperty(nativeEnemies, 'list', { configurable: true, get: allTargets });
  nativeEnemies.raycast = (origin, direction, maxDistance, eye) => {
    const hit = hitVolumes.raycast(origin, direction, maxDistance,null,eye);
    return hit ? { ...hit, enemy: actorProxy(hit.actor), hitgroup: hit.part, part: hit.part === 'head' ? 'weak' : 'body' } : null;
  };
  player.damage = (amount, from, type = 'world') => damageHuman(amount, from, { type });
  G.events.on('equipment:detonate', event => {
    if (!api.snapshotCues && event.ownerId) ai?.grenadeDetonated?.(event.ownerId, event.type, event.position);
  });
  G.events.on('weapon:fire', event => operatorEvent(human, 'shot', event.weaponId));
  G.events.on('equipment:combat_knife', () => operatorEvent(human, 'shot', 'combat_knife'));
  G.events.on('equipment:ballisticShieldFire', event => operatorEvent(human, 'shot', event.weapon));
  G.events.on('equipment:throw', event => {
    const sender = event.ownerId ? match.getPlayer(event.ownerId) : human;
    if (sender === human) operatorEvent(sender, 'throw', event.type);
    if (activePhase() && sender?.alive && grenadeIds.has(event.type)) radio.grenade(sender);
  });
  G.events.on('game:state', () => {
    if (G.game.state !== 'playing') radio.reset({pause:G.game.state === 'paused'});
  });
  booted = true;
  await resetRound();
  if (!query.has('playback')) G.botPolicy = installBotPolicy(G, api, {
    nav, getAI:() => ai, getMatch:() => match, eyeHeight, seed:() => seed, bots:matchConfig.botMode,
    blinded:bot => bot.visionBlockedUntil > match.state.elapsed,
  });
  if (G.botPolicy?.ready) await G.botPolicy.ready;
  G.gameplay = installGameplayRecorder(G, api, {
    seed: () => seed, bots: matchConfig.botMode,
    present(dt) {
      syncHumanPose();
      hitVolumes.update(dt);
      actors.update(dt, match);
    },
  });
  // Only the match host injects the private-client marker into its HTML.
  // Query parameters alone must never opt a hosted offline page into play.
  const privateClient = location.protocol === 'https:' && query.has('private') &&
    document.querySelector('meta[name="chokepoint-private"]');
  // The multiplayer client supplies poses to the neutral spectator.
  // Keep the normal render passes and effects, but never advance a second
  // match, step the planter, or drive a native player from remote input.
  if ((privateClient || ['127.0.0.1','localhost'].includes(location.hostname)) &&
      ['coop','versus'].includes(query.get('localMatch')) &&
      query.get('variant') === mode && supportsMultiplayerMission(query.get('map'), mode) &&
      query.get('spectator') === '1' && query.get('manual') === '1' && query.get('dbg') === '1') {
    api.useSnapshotView = () => {
      if (human || !G.matchQA?.manual || !spectator.active) throw Error('Expected a manual spectator');
      G.level.useSnapshotView?.();
      // A legacy host can omit rows. Discard the local preview's poses
      // before the first packet so those clients retain local animation.
      for (const actor of match.state.players) delete actor.operatorRow;
      if (mode === 'hostage') api.snapshotMarkers = updateMarkers;
      api.prepareSnapshotActors = snapshot => actors.prepareRound(snapshot);
      radio.network = true;
      const cues = createSnapshotCues(id => match.getPlayer(id), G.audio);
      api.snapshotCues = (snapshot, fresh) => cues(snapshot, fresh, document.hidden);
      // The lobby can replace the local preview with a different cast in round one.
      let castSeed;
      api.update = dt => {
        const state = match.state;
        if (round !== state.round || castSeed !== state.objective.castSeed) {
          round = state.round;
          castSeed = state.objective.castSeed;
          G.audio?.resetRound?.();
          G.fx?.clear?.();
          footfalls.reset();
          objective?.reset();
          actors.reset(match);
        }
        for (const event of state.events) onEvent(event);
        syncDrops();
        objective?.update(0);
        // Remote seats carry the stance, not the local spectator's hitbox scale.
        // Civilian animation frames already came from the authoritative tick.
        hitVolumes.update(0, false);
        sampleFootsteps(dt);
        present(dt);
        state.events.length = 0;
      };
    };
  }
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
