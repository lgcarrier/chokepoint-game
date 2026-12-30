import { Vector3 } from '../../vendor/three/three.module.min.js';
import '../../match-rules.js';
import '../rules/simulation.js';
import '../rules/buy.js';
import '../rules/demolition.js';
import { MATCH_ROUND_CONFIG } from '../rules/config.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { createDefusalBotObjectives } from '../bots/defusal.js';
import { createRescueBotObjectives } from '../bots/rescue.js';
import { createSimulationPolicy } from '../bots/policy.js';
import { actorEyeHeight, createRoundBots } from './round-bots.js';
import { roundConfig, resolveRoundDamage } from './round.js';
import { createFrimasWorld } from './frimas-world.js';
import { createRoundEquipment } from './equipment.js';
import { createRoundHearing } from './hearing.js';
import { createRadioChannels, dispatchRadio } from './radio.js';
import { createHumanControllers, humanAim, humanSeats } from './human-controllers.js';
import { MAX_REWIND_TICKS } from './hit-volumes.js';
import { operatorEvent } from './operator-state.js';

export const TICK_RATE = 60;
// Increment for incompatible controller, simulation or snapshot contracts.
export const FRIMAS_PROTOCOL = 7;
export { MULTIPLAYER_MAPS, MULTIPLAYER_VARIANTS, MULTIPLAYER_DEFUSAL_MAPS,
  MULTIPLAYER_RESCUE_MAPS, supportsMultiplayerMission } from './multiplayer-maps.js';
export { MAX_REWIND_TICKS };
const dt = 1 / TICK_RATE;

// Only send the chosen image and public objective state. Never retain
// references to mutable poses, pathfinding or the host's reaction timers.
function civilianSnapshot(h) {
  const {id, skin, position, yaw, health, leader, used, rescued, progress, cower, fear, fearLeader, hostagePose} = h;
  const {x,y,z} = position;
  return {id, skin, position:{x,y,z}, yaw, health, leader, used, rescued, progress,
    actor:progress > 0 ? h.actor : null, cower, fear: fear ?? null, fearLeader: fearLeader ?? null,
    hostagePose:hostagePose && {mode:hostagePose.mode, gait:hostagePose.gait, frame:hostagePose.frame}};
}

// One isolated match. The host assigns controllers and
// advances time. The returned state is privileged and for local use only.
export function createFrimasSimulation({ mapId = 'frontenac', variant = 'defusal', seed = 18, hostageSeed, model = null, humans = [], teamSizes, onEquipment, maxRewindTicks = 0 } = {}) {
  if (!Number.isSafeInteger(seed) || seed < 1 || seed > 0xffffffff) {
    throw RangeError('Expected a seed between 1 and 4294967295');
  }
  if (!Number.isInteger(maxRewindTicks) || maxRewindTicks < 0 || maxRewindTicks > MAX_REWIND_TICKS)
    throw RangeError('Invalid hit history window');
  const seats = humanSeats(humans,MATCH_ROUND_CONFIG.teamSize);
  if (teamSizes !== undefined) {
    if (!teamSizes || typeof teamSizes !== 'object' || Array.isArray(teamSizes) ||
        Object.keys(teamSizes).length !== 2 || !['OPS','MRC'].every(team =>
          Object.hasOwn(teamSizes,team) && Number.isInteger(teamSizes[team]) &&
          teamSizes[team] >= 1 && teamSizes[team] <= MATCH_ROUND_CONFIG.teamSize))
      throw RangeError('Expected one to five operators on each team');
    for (const id of seats) if (Number(id.slice(4)) >= teamSizes[id.slice(0,3)])
      throw RangeError('Human seat outside the match roster');
  }
  if (seats.size && model) throw Error('Human seats require scripted bots');
  let controllers;
  const eyeHeight = actor => actor.human ? controllers.eyeHeight(actor) : actorEyeHeight(actor);
  const { physics, map, surfaces, rescueBots } = createFrimasWorld({
    player:actor => ({eye:controllers.eye(actor),crouching:actor.crouching,tuning:CZ.movement}),
    direction:(out,actor) => humanAim(actor,out),
  }, mapId, variant);
  const rescue = variant === 'hostage';
  const host = { THREE: { Vector3 }, physics };
  const config = roundConfig(MATCH_ROUND_CONFIG, {
    mode:variant, settings:CZMatchRules.settings(variant,'chokepoint'),
    tactical:true, firearms:Object.keys(CP_WEAPON_DATA.guns),
  });
  if (rescue) config.hostageSpeed = 4.9;
  let tick = 0, round = 0, clock = 0, hearing;
  const channels = createRadioChannels((command,sender) => {
    if (!seats.size) return;
    const {x,y,z} = sender.position;
    match.emit('radio',{player:sender.id,team:sender.team,command,auto:true,origin:{x,y,z}});
  });
  const blinded = bot => bot.visionBlockedUntil > state.elapsed;
  const bots = createRoundBots(host, {
    map, tactical:true, createBotObjective:rescue ? rescueBots ?? createRescueBotObjectives : createDefusalBotObjectives, eyeHeight,
    sampleFootsteps:seconds => hearing.sampleFootsteps(seconds),
    blinded,
    onRadioContact:sender => channels.admit(clock, 'enemyspot', sender),
    onGrenade:sender => channels.admit(clock, 'grenade', sender),
  });
  const castSeed = map.hostageCast?.pool ? hostageSeed : undefined;
  const objectiveHooks = rescue ? {hostageRoster:{mapId,castSeed}} : {
    stationaryDefuse:true,
    defuseView:actor => ({eye:controllers.eye(actor),direction:humanAim(actor)}),
    bombPosition:surfaces.groundPosition,
    lineOfSightToBomb:surfaces.lineOfSightToBomb,
    plantTarget:(actor, site, input) => surfaces.select(actor, site, input.stance),
    canMaintainPlant:surfaces.canMaintainPlant,
    canUsePlantedBomb:surfaces.canUsePlantedBomb,
  };
  const hooks = {...bots.hooks, ...objectiveHooks};
  const match = CZ.createMatch({ config, map, mode:variant, playerTeam:'spectator', humanSeats:seats, teamSizes, seed, hooks });
  const { state } = match;
  const getAI = () => bots.ai;
  hearing = createRoundHearing({ match, map, physics, getAI, aimHeight:eyeHeight });
  host.events = { emit(type, event) { if (type === 'impact') hearing.impact(event); } };
  host.cpEquipment = createRoundEquipment({ match, physics, getAI, eyeHeight, humanAim, hearing,
    onEquipment: onEquipment && ((name, event) => onEquipment(tick + 1, name, event)),
    resolveDamage:(...args) => resolveRoundDamage(match, ...args) });
  controllers = createHumanControllers({ match, seats, physics, bots, equipment:host.cpEquipment, hearing,
    onRadio:(sender,id) => dispatchRadio({match,bots,channels,clock,sender,id,
      eye:controllers.eye(sender),direction:humanAim(sender)}),
    onGrenade:sender => channels.admit(clock,'grenade',sender) });
  hooks.onEvent = event => {
    const { type } = event;
    if (type === 'shot' || type === 'damage') operatorEvent(match.getPlayer(event.player), type, event.weapon);
    if (type === 'planted' || type === 'bombDropped') {
      const actor = match.getPlayer(event.player);
      if (actor?.human && actor.weapon === 'c4') controllers.stow(actor);
    }
    if (type === 'roundEnd' || type === 'planted' || type === 'defused') channels.hold(clock);
    if (type === 'roundEnd') {
      for (const actor of state.players) if (actor.human) controllers.cancelActions(actor);
    }
    if (type === 'death' || type === 'damage') {
      const actor = match.getPlayer(event.player);
      const attacker = match.getPlayer(event.attacker);
      if (type==='death' && actor?.human) controllers.cancelActions(actor);
      if (actor && event.attacker && actor.team !== attacker?.team) {
        if (type === 'death') channels.admit(clock, 'enemydown', attacker);
        else bots.ai.observeDamage(actor.id);
      }
    }
    hearing.onEvent(event);
  };
  bots.installBrain(match, seed, rescue ? undefined : (target, origin) =>
    surfaces.approachFeet(target, origin, 1.8, 1.68, config.defuseDistance));
  if (model) {
    host.botPolicy = createSimulationPolicy(host, {
      nav:bots.nav, getAI, getMatch:() => match, eyeHeight:actorEyeHeight, blinded,
    }, model);
  }

  function resetRound() {
    round = state.round;
    host.botPolicy?.reset();
    channels.clear();
    hearing.reset();
    bots.reset();
    host.cpEquipment.reset();
    bots.hitVolumes.reset();
    surfaces?.reset();
    controllers.reset();
  }
  resetRound();

  const stepObjective = surfaces && (seconds => surfaces.stepPlanter(match, seconds));
  function step(commands, viewTicks, readyForCombat) {
    if (state.phase === 'matchEnd') return state;
    controllers.validate(commands);
    // Only the authoritative host supplies bounded shot times. Player input
    // objects cannot request a rewind or change the simulation clock.
    if (maxRewindTicks) bots.hitVolumes.setShotTicks(viewTicks);
    host.cpEquipment.update(dt);
    // Match the manual spectator clock. An interaction discovered at the
    // end of this frame starts accumulating progress on the next frame.
    const inputs = controllers.update(commands,dt);
    // The room can hold the last freeze step until clients have drawn their
    // gear. Check *after* purchases so a last-tick buy invalidates readiness.
    // Network ticks and input acknowledgements continue without accumulating
    // any match time. The room has no such hook during live play.
    if (state.phase === 'freeze' && state.freezeRemaining <= dt && readyForCombat && !readyForCombat()) {
      tick++;
      return state;
    }
    match.tick(dt, inputs, dt);
    if (state.round !== round) resetRound();
    bots.afterTick(dt, stepObjective);
    clock += dt;
    tick++;
    if (maxRewindTicks && (state.phase==='live' || state.phase==='planted'))
      bots.hitVolumes.record(tick,maxRewindTicks);
    return state;
  }

  return { step, state, seed, mapId, variant, get tick() { return tick; },
    hostageTarget(id) { return controllers.hostageTarget(match.getPlayer(id)); },
    // A projectile can enter sight without its thrower. Never publish the
    // thrower's identity or keep references to moving simulation vectors.
    projectileSnapshot() {
      return host.cpEquipment.projectiles.map(({id,type,position,velocity,bounces}) => ({
        id,type,position:position.clone(),velocity:velocity.clone(),bounces,
      }));
    },
    objectiveSnapshot() {
      return rescue ? {kind:variant,...(castSeed!==undefined && {castSeed}),
        hostages:state.objective.hostages.map(civilianSnapshot)} : state.objective;
    },
    canBuy(id) { return !!match.canBuy(id); },
    refunds(id) {
      const refundable = match.refundable(id);
      const refundPrices = Object.fromEntries(refundable.map(item => [item,match.refundPrice(id,item)]));
      return {refundable,refundPrices};
    },
    economy(id) {
      const p = match.getPlayer(id);
      return {money:p.money,primary:p.inventory.find(item => config.items[item]?.slot === 'primary') ?? null};
    },
    eyeHeight(id) { return eyeHeight(match.getPlayer(id)); },
    // Network interest uses the same sight samples, walls and smoke as the
    // match. Never trust a browser's list of visible opponents.
    canSee(observerId,targetId) {
      const observer=match.getPlayer(observerId), target=match.getPlayer(targetId) ??
        state.objective.hostages?.find(h=>h.id===targetId && h.health>0 && !h.rescued);
      return !!(observer?.alive && target?.position && bots.visiblePoint(observer,target));
    },
    canSeePoint(observerId,point) {
      const observer=match.getPlayer(observerId);
      if (!observer?.alive || !point || ![point.x,point.y,point.z].every(Number.isFinite)) return false;
      const eye=new Vector3().copy(observer.position);
      eye.y+=eyeHeight(observer);
      return bots.opticalSegment(eye,new Vector3(point.x,point.y+.1,point.z));
    },
    movementState(id) { return controllers.movementState(match.getPlayer(id)); },
    // A network host can discard one invalid sender before assembling a
    // frame. step() still checks ownership and the final commands atomically.
    validateInput(id,input) {
      controllers.validate({[id]:input});
    },
    setController(id,kind) {
      if (model) throw Error('Controller changes require scripted bots');
      return controllers.setController(id,kind);
    },
    diagnostics() {
      return { cpu:{...bots.cpu}, ai:bots.ai.diagnostics(), combat:bots.botCombat.diagnostics(),
        nav:bots.nav.diagnostics(), policy:host.botPolicy?.diagnostics() ?? null };
    },
  };
}
