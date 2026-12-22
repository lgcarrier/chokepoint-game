import './hit-volumes.js';
import { createMatchRoundNav } from '../bots/navigation.js';
import { createMatchBotTactics } from '../bots/tactics.js';
import { createMatchBotCombat } from '../bots/combat.js';
import { createMatchBotAI } from '../bots/decisions.js';
import { resolveRoundDamage } from './round.js';
import { CPEquipmentRules, grenadeIds } from './equipment.js';

export function actorEyeHeight(actor) {
  return 1.62 - (1.62-.762) * (actor.crouchBlend ?? Number(!!actor.crouching));
}

// Shared runtime for a single match world. UI, playback, audio and camera
// state stay with the host. A browser can replace its match on redeployment.
export function createRoundBots(G, {
  map, tactical, createBotObjective, eyeHeight = actorEyeHeight,
  sampleFootsteps, blinded, onRadioContact, onGrenade,
}) {
  const { Vector3 } = G.THREE;
  const vec = (p, height = 0) => new Vector3(p.x, p.y + height, p.z);
  let match, ai;
  const nav = createMatchRoundNav(G, map, { tactical });
  G.level?.connector?.navigation(nav,tactical);
  const tactics = createMatchBotTactics(G, map, nav);
  const hitVolumes = CZ.createRoundHitVolumes(G.THREE, () => match);
  const botCombat = createMatchBotCombat(G, { getMatch: () => match, raycastActors: hitVolumes.raycast });
  const cpu = { cognitionMs: 0, movementMs: 0, combatMs: 0 };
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

  function installBrain(current, seed, defuseApproaches) {
    match = current;
    const objectiveStrategy = createBotObjective?.({ match, map, nav, tactical, visible:sensorSight, seed,
      defuseApproaches });
    G.level?.connector?.orders(objectiveStrategy,tactical);
    ai = createMatchBotAI({ match, map, nav, tactics, visible:sensorSight, visiblePoint,
      soundClear: (listener, emitter) => nav.lineOfSight(listener, emitter, 1.2, .06), eyeHeight, aimHeight: botCombat.aimHeight,
      canSense: bot => !blinded(bot), seed, objectiveStrategy,
      onRadioContact });
  }

  function attemptGrenade(bot, request) {
    const type = grenadeIds.has(request.item) && request.item;
    if (!type || !bot.alive || !activePhase() || !bot.grenades[request.item] ||
        !request.position || match.state.objective.actor === bot.id) return;
    const point = vec(request.position, .65);
    if (!G.physics.lineOfSight(vec(bot.position, 1.35), point)) return;
    if (request.item !== 'smoke_grenade' && match.state.players.some(p => p.alive && p.team === bot.team &&
        CZ.distance(p.position, request.position) < CPEquipmentRules.heRadius)) return;
    if (G.cpEquipment.throwRoundGrenade(type, bot, point)) {
      onGrenade?.(bot);
      ai?.noteGrenade?.(bot.id, request);
    }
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
    canTarget: (bot) => !blinded(bot),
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
      return resolveRoundDamage(match, target, amount, attacker.id, {
        armorRatio: profile?.armorRatio ?? .5,
        hitgroup: hitgroup || (headshot ? 'head' : 'chest'),
        type: profile ? 'bullet' : 'combat_knife', shot, blind, backstab,
        weapon,
      });
    },
  };

  function reset() {
    cpu.cognitionMs = cpu.movementMs = cpu.combatMs = 0;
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
  }

  function afterTick(dt) {
    hitVolumes.update(dt);
    if (activePhase()) {
      const o = match.state.objective;
      const anchoredDefusalKit = match.hooks.stationaryDefuse && o.action === 'defuse' ? o.actor : null;
      const began = performance.now();
      nav.separateActors([...match.state.players, ...hostages()], dt, anchoredDefusalKit);
      cpu.movementMs += performance.now() - began;
    }
  }

  return { installBrain, reset, afterTick, hooks, nav, tactics, botCombat,
    cpu, hitVolumes, visible, visiblePoint, opticalSegment, get ai() { return ai; } };
}
