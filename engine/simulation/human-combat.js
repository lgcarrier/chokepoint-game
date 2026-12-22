import { Euler, Quaternion, Vector3 } from '../../vendor/three/three.module.min.js';
import { CPWeaponRules, scopeLevels, tracePlayerPellet, weaponModeProfile,
  aimWeight, isSniper, requiresAimedScope, stepAim, suppressorDuration } from '../combat/firearms.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { CPEquipmentRules } from './equipment.js';
import { resolveRoundDamage } from './round.js';

const radians = Math.PI / 180;
const knife = 'combat_knife';
const gun = id => Object.hasOwn(CP_WEAPON_DATA.guns, id) && CP_WEAPON_DATA.guns[id];
const ready = (now, at) => now + 1e-9 >= at;

function scope(actor, level = 0) {
  actor.scopeLevel = level;
  actor.scoped = level > 0;
  actor.resumeScope = false;
  actor.scopeReadyAt = 0;
}

// Called once per fixed tick, after movement and before the match clock.
// The match owns ammunition, cooldowns, reload stages, recoil and health.
// Only held inputs and pending commands are discarded on controller changes.
export function createHumanCombat({ match, physics, bots, eyeHeight, equipment, onImpact }) {
  const controls = new WeakMap();
  const { state } = match;
  const blind = actor => actor.blindedUntil > state.elapsed || equipment.enemyBlinded(actor);
  function eye(actor) {
    const {x, y, z} = actor.position;
    return new Vector3(x, y + eyeHeight(actor), z);
  }
  const ray = (actor, origin, direction, limit) =>
    bots.hitVolumes.raycast(origin, direction, limit, actor.id);

  function reset(actor) {
    controls.delete(actor);
    actor.aiming = false;
    actor.silencerUntil = 0;
    scope(actor);
  }

  function swing(actor, slot, stab) {
    const origin = eye(actor), pitch = actor.pitch || 0, yaw = actor.yaw || 0;
    const direction = new Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
    const range = stab ? CPEquipmentRules.stabRange : CPEquipmentRules.slashRange;
    const wall = physics.raycast(origin, direction, range);
    const hit = ray(actor, origin, direction, wall?.dist ?? range);
    const target = hit?.actor;
    const backstab = !!target && stab && Math.cos((target.yaw || 0) - yaw) > .8;
    const damage = stab ? 65 * (backstab ? 3 : 1) : state.elapsed - slot.lastSlash > .8 ? 20 : 15;
    if (!stab) slot.lastSlash = state.elapsed;
    actor.cooldown = stab ? (hit ? 1.1 : 1) : (hit ? .4 : .35);
    match.emit('shot', { player:actor.id, weapon:knife, target:target?.id ?? null, secondaryKnife:stab,
      origin, direction, distance:hit?.dist ?? wall?.dist ?? range, contact:hit ? 'hit' : wall ? 'world' : 'miss' });
    if (hit) resolveRoundDamage(match, target, damage, actor.id, { weapon:knife, type:knife,
      hitgroup:hit.part === 'head' ? 'head' : 'chest', armorRatio:.85, backstab, blind:blind(actor) });
    return true;
  }

  function discharge(actor, slot, base, magazine, dt, following) {
    const now = state.elapsed;
    const mode = { burst:!!magazine.burst, silenced:!!magazine.silenced, scope:actor.scopeLevel || 0 };
    const profile = weaponModeProfile(base, mode, following);
    actor.accuracy ||= {};
    const accuracy = actor.accuracy[base.id] ||= CPWeaponRules.createAccuracy(base);
    const punch = actor.punch ||= { x:0, y:0 };
    if (!following) slot.spread = CPWeaponRules.prepareAccuracy(base, actor, accuracy, now, mode);
    const spread = following && base.id === 'volk_9x19' ? .05 : slot.spread;
    // Browser view space looks down -Z. The shared round uses +Z at yaw 0.
    const rotation = new Quaternion().setFromEuler(new Euler(
      (actor.pitch || 0) - punch.x*radians, (actor.yaw || 0) + Math.PI + punch.y*radians, 0, 'YXZ'));
    magazine.ammo--;
    actor.muzzleUntil = now + match.config.muzzleRevealTime;
    const impaired = blind(actor);
    // Sample target geometry once per discharge. The authoritative eye, aim,
    // wall penetration, ammunition, cooldown and damage all stay on this tick.
    const historical = bots.hitVolumes.rewindShot?.(actor.id);
    let first = true;
    CPWeaponRules.firePellets({profile, spread}, eye(actor), rotation, Vector3, match.random, {
      beginWeaponShot: () => CZ.beginWeaponShot(state.weaponStats[actor.id] ||= {}, profile,
        mode.scope, mode.silenced, impaired),
      playerShot(origin, direction, options) {
        const hit = tracePlayerPellet(physics, origin, direction, profile, options, {
          raycastActors:historical?.raycast ?? ((from, dir, limit) => ray(actor, from, dir, limit)),
          worldHit:contact => onImpact?.({...contact, source:actor}),
          actorHit:(body, amount, dist, wallbang) => ({...body, amount, dist, wallbang}),
        });
        if (first) {
          first = false;
          match.emit('shot', { player:actor.id, weapon:base.id, target:hit?.actor?.id ?? null,
            ...(historical && {rewindTick:historical.tick}),
            silenced:mode.silenced, origin, direction, distance:hit?.dist ?? profile.maxDistance,
            contact:hit?.actor ? 'hit' : hit ? 'world' : 'miss' });
        }
        if (hit?.actor) resolveRoundDamage(match, hit.actor, hit.amount, actor.id, {
          weapon:base.id, type:'bullet', armorRatio:profile.armorRatio, hitgroup:hit.part,
          shot:options.shot, wallbang:hit.wallbang, blind:impaired,
        });
        return hit;
      },
    }, new Vector3());
    if (!following) {
      CPWeaponRules.recoil(base, actor, accuracy, punch, match.random);
      // Retain the sub-tick fraction for held automatic fire only.
      const carry = slot.held && slot.nextShot > now-dt ? slot.nextShot-now : 0;
      actor.cooldown = profile.cycleTime + Math.min(0, carry);
      slot.nextShot = now + actor.cooldown;
      if (mode.burst) slot.queue = base.id === 'volk_9x19' ? [now+.1, now+.2] : [now+.05, now+.15];
      if (mode.scope && (base.id === 'apex_338' || base.id === 'bauer_recon')) {
        slot.resume = mode.scope;
        scope(actor);
      }
    }
    return true;
  }

  function changeMode(actor, slot, magazine) {
    const id = actor.weapon;
    const duration = suppressorDuration(id);
    if (id === 'volk_9x19' || id === 'rafale_556') magazine.burst = !magazine.burst;
    else if (duration) {
      actor.silencerUntil = state.elapsed + duration;
    } else if (scopeLevels[id]) {
      scope(actor, ((slot.resume || actor.scopeLevel || 0) + 1) % (scopeLevels[id].length + 1));
      slot.resume = 0;
    }
    slot.modeReadyAt = state.elapsed + .3;
  }

  function update(actor, input, dt) {
    if (!actor.human || !actor.alive || (state.phase !== 'live' && state.phase !== 'planted')) return false;
    const now = state.elapsed;
    let slot = controls.get(actor);
    const requested = input.weapon;
    const switched = requested && requested !== actor.weapon && (requested === knife || gun(requested)) &&
      match.selectWeapon(actor.id, requested);
    const id = actor.weapon, magazine = actor.ammo[id];
    const changed = switched || (slot && (slot.id !== id || slot.magazine !== magazine));
    if (changed) {
      actor.drawUntil = Math.max(actor.drawUntil || 0, now + CZ.botDrawSeconds);
      scope(actor);
    }
    if (!slot || changed) {
      actor.silencerUntil = 0;
      slot = { id, magazine, lastSlash:-Infinity, queue:[], modeReadyAt:0, nextShot:0 };
      controls.set(actor, slot);
    }
    actor.aiming = false;
    const busy = input.interact || input.grenade || !ready(now, actor.drawUntil || 0);
    const held = !busy && !!input.fire;
    const edge = held && !slot.held;
    const secondary = !busy && !!input.secondary;
    const toggle = secondary && !slot.secondary;
    const reload = !busy && !!input.reload && !slot.reload;
    slot.reload = !!input.reload;
    slot.secondary = secondary;
    slot.held = held;
    if (!held || edge) slot.nextShot = 0;
    match.updateBotAccuracy(actor, dt, held || slot.queue.length > 0);
    if (busy) {
      slot.queue.length = 0;
      slot.autoReloadAt = actor.silencerUntil = slot.resume = 0;
      if (slot.aim !== undefined) slot.aim = 0;
      scope(actor);
      return false;
    }
    if (!actor.inventory.includes(id)) return false;
    if (id === knife) return (held || secondary) && !(actor.cooldown > 1e-9) && swing(actor, slot, secondary);
    const base = gun(id);
    if (!base || !magazine) return false;
    if (actor.silencerUntil && ready(now, actor.silencerUntil)) {
      magazine.silenced = !magazine.silenced;
      actor.silencerUntil = 0;
    }
    actor.aiming = !!input.ads && !isSniper(id) && !actor.reload && !actor.silencerUntil;
    // Ordinary sights are visual only. For the two rifle optics, match the
    // offline aim ramp and require the button to remain held. Legacy clients
    // never send ads and keep their existing secondary-only scope toggle.
    let canToggle = true;
    if (requiresAimedScope(id) && (input.ads !== undefined || slot.aim !== undefined)) {
      slot.aim = stepAim(slot.aim ?? 0, actor.aiming, dt);
      canToggle = actor.aiming && aimWeight(slot.aim) >= .95;
      if (!canToggle && actor.scoped) scope(actor);
    }
    if (slot.resume && actor.cooldown <= 1e-9) {
      scope(actor, slot.resume);
      slot.resume = 0;
    }
    if (slot.queue.length) {
      if (actor.reload || magazine.ammo <= 0) slot.queue.length = 0;
      else {
        if (!ready(now, slot.queue[0])) return false;
        slot.queue.shift();
        return discharge(actor, slot, base, magazine, dt, true);
      }
    }
    if (toggle && canToggle && !actor.silencerUntil && !actor.reload && ready(now, slot.modeReadyAt)) changeMode(actor, slot, magazine);
    if (actor.silencerUntil) {
      actor.aiming = false;
      slot.held = false;
      return false;
    }
    if (reload || (slot.autoReloadAt && ready(now, slot.autoReloadAt))) {
      slot.autoReloadAt = 0;
      if (match.reload(actor.id)) {
        actor.aiming = false;
        if (slot.aim !== undefined) slot.aim = 0;
        scope(actor);
        slot.resume = 0;
      }
    }
    if (!held || (base.trigger === 'semi' && !magazine.burst && !edge)) return false;
    if (actor.reload?.nextShell != null && magazine.ammo > 0) actor.reload = null;
    if (actor.reload || actor.cooldown > 1e-9) return false;
    if (magazine.ammo <= 0) {
      if (magazine.reserve > 0 && !slot.autoReloadAt) slot.autoReloadAt = now+.32;
      return false;
    }
    return discharge(actor, slot, base, magazine, dt, false);
  }

  return {reset, update};
}
