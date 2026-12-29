import './hit-volumes.js';
import { markApproachingOperator } from './operator-state.js';
import { createMatchRoundNav } from '../bots/navigation.js';
import { createMatchBotTactics } from '../bots/tactics.js';
import { createMatchBotCombat } from '../bots/combat.js';
import { createMatchBotAI } from '../bots/decisions.js';
import { resolveRoundDamage } from './round.js';
import { CPEquipmentRules, grenadeIds, startGrenadeRecovery } from './equipment.js';
import { knifeArmorRatio } from '../combat/knife.js';

export function actorEyeHeight(actor) {
  const { standingEye, crouchedEye } = CZ.movement;
  return standingEye - (standingEye-crouchedEye) * (actor.crouchBlend ?? Number(!!actor.crouching));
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
  const botCombat = createMatchBotCombat(G, { getMatch: () => match, raycastActors: hitVolumes.raycast, eyeHeight });
  const cpu = { cognitionMs: 0, movementMs: 0, combatMs: 0 };
  const hostages = () => match.state.objective.hostages || [];
  const activePhase = () => match.state.phase === 'live' || match.state.phase === 'planted';

  function visible(a, b, observer, target) {
    // Keep interaction probes (e.g. pickups) independent of the sprite height.
    const fromHeight = observer?.hitboxScale < 1 ? .6 : 1.2;
    const toHeight = target?.hitboxScale < 1 ? .6 : 1.2;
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
    if (tactical && map.prepareSiteRoutes && match.state.phase === 'freeze' &&
        match.state.round === 1 && objectiveStrategy?.prepareSiteRoutes) {
      // Only share revision-checked physics paths with the active controllers.
      // Discard approximate watch zones, navigation counters and actor state.
      const paths = createMatchRoundNav(G, map, { tactical });
      objectiveStrategy.prepareSiteRoutes(paths, createMatchBotTactics(G, map, paths));
    }
    G.level?.connector?.orders(objectiveStrategy,tactical);
    ai = createMatchBotAI({ match, map, nav, tactics, visible:sensorSight, visiblePoint,
      soundClear: (listener, emitter) => nav.lineOfSight(listener, emitter, 1.2, .06), eyeHeight, aimHeight: botCombat.aimHeight,
      canSense: bot => !blinded(bot), seed, objectiveStrategy,
      onRadioContact });
  }

  function safeThrow(bot, type, position, origin) {
    if (!position || !bot.grenades[type] || match.state.objective.actor === bot.id ||
        !G.physics.lineOfSight(origin, vec(position,.65))) return false;
    return type === 'smoke_grenade' || !match.state.players.some(p => p.alive && p.team === bot.team &&
      CZ.distance(p.position, position) < CPEquipmentRules.heRadius);
  }

  function grenadeControl(bot, control, dt) {
    const now = match.state.elapsed;
    let pin = bot.primedGrenade;
    if (pin) {
      pin.remaining = Math.max(0, pin.remaining - dt);
      if (pin.remaining <= 1e-9) {
        bot.primedGrenade = null;
        // Keep the observed target, but re-check cover and nearby allies at
        // release. Movement changes both the launch point and the trajectory.
        const eye = vec(bot.position, eyeHeight(bot));
        const aim = vec(pin.position,.65).sub(eye);
        if (aim.lengthSq() < .01 || !safeThrow(bot, pin.type, pin.position, eye) ||
            !G.cpEquipment.release(bot, pin.type, eye, aim, nav.velocity(bot))) return control;
        startGrenadeRecovery(bot, now);
        onGrenade?.(bot);
        ai?.noteGrenade?.(bot.id, {item:pin.type, position:pin.position});
      }
    } else if (!(bot.grenadeRecoveryUntil > now)) {
      const request = control?.grenade;
      if (!request || !grenadeIds.has(request.item) || bot.reload || bot.cooldown > 0 ||
          bot.drawUntil > now || !bot.alive || !activePhase()) return control;
      const eye = vec(bot.position, eyeHeight(bot));
      if (!safeThrow(bot, request.item, request.position, eye) ||
          !G.cpEquipment.pin(bot, request.item, eye)) return control;
      pin = bot.primedGrenade = {type:request.item, position:{...request.position}, remaining:CPEquipmentRules.pullPinSeconds};
    }

    // Preserve locomotion and the AI's next decision. Only this tick's hands
    // are occupied, including the recovery after the canister leaves them.
    const target = control?.target;
    const result = {...control, grenade:null, fire:false, scoped:false, reload:false,
      switchTo:null, pickupDrop:null, target:target && {...target, interact:false, drop:null}};
    if (pin) {
      const aim = vec(pin.position,.65).sub(vec(bot.position,eyeHeight(bot)));
      result.yaw = Math.atan2(aim.x,aim.z);
      result.pitch = Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
    }
    return result;
  }
  const hooks = {
    lineOfSight: visible,
    hostageSight: nav.lineOfSight,
    hostageWalk: nav.directWalk,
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
    botControl(bot, dt, combatSeconds = dt) {
      const native = ai?.control(bot);
      const control = G.botPolicy?.control(bot,native,dt) ?? native;
      if (bot.onGround) {
        bot.crouching = CZ.movement.crouchInput(bot, !!control?.crouching, dt) ||
          (bot.crouching && !G.physics.canStand(vec(bot.position), CZ.movement.standHeight, .32));
      }
      return grenadeControl(bot, control, combatSeconds);
    },
    canRecoverWeapon: bot => ai?.canRecoverWeapon(bot) ?? false,
    canTarget: (bot) => !blinded(bot),
    botFire(bot, enemy, control, carry) {
      const began = performance.now();
      try {
        if (!control.aimDirection) return false;
        let stab = control.secondaryKnife;
        if (enemy) {
          if (!hitVolumes.seesSample(bot,enemy,eyeHeight,opticalSegment,control.aimPoint)) return false;
          // Choose a stab at close range. The actual swing still follows the
          // bot's view direction, which can miss the visible sample.
          if (bot.weapon === 'combat_knife' && stab == null) {
            stab = botCombat.canFire(bot, enemy, control.aimPoint, true);
            if (!stab && !botCombat.canFire(bot, enemy, control.aimPoint)) return false;
          } else if (!botCombat.canFire(bot, enemy, control.aimPoint, stab)) return false;
        } else if (!tactical || !botCombat.canFireAt(bot, control.coverPoint, control.aimDirection, CZ.weaponProfile(bot.weapon))) return false;
        const fired = match.fire(bot.id, enemy?.id ?? null, { bot: true, direction: control.aimDirection, carry,
          secondaryKnife:stab });
        if (fired) ai.noteShot(bot.id);
        return fired;
      } finally { cpu.combatMs += performance.now() - began; }
    },
    resolveBotShot: (bot, shot) => botCombat.resolveShot(bot, shot),
    weaponDamage(target, amount, attacker, { weapon, profile, headshot, hitgroup, shot, blind, wallbang, backstab }) {
      return resolveRoundDamage(match, target, amount, attacker.id, {
        armorRatio: weapon === 'combat_knife' ? knifeArmorRatio : profile?.armorRatio ?? .5,
        hitgroup: hitgroup || (headshot ? 'head' : 'chest'),
        type: profile ? 'bullet' : 'combat_knife', shot, blind, wallbang, backstab,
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

  function afterTick(dt, stepObjective) {
    for (const p of match.state.players) {
      if (p.primedGrenade && (!p.alive || !activePhase())) p.primedGrenade = null;
    }
    if (activePhase()) {
      const o = match.state.objective;
      const anchoredDefusalKit = match.hooks.stationaryDefuse && o.action === 'defuse' ? o.actor : null;
      const began = performance.now();
      nav.separateActors([...match.state.players, ...hostages()], dt, anchoredDefusalKit);
      cpu.movementMs += performance.now() - began;
    }
    // Planting can still move a worker after crowd separation. Capture the
    // completed step before sampling stride and recording the rewind pose.
    if (stepObjective) markApproachingOperator(stepObjective(dt));
    hitVolumes.update(dt);
  }

  return { installBrain, reset, afterTick, hooks, nav, tactics, botCombat,
    cpu, hitVolumes, visible, visiblePoint, opticalSegment, get ai() { return ai; } };
}
