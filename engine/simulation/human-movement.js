import { Vector3 } from '../../vendor/three/three.module.min.js';
import { cpPlayerStance } from '../combat/firearms.js';
import { resolveRoundDamage } from './round.js';
import { hitScale } from './hit-volumes.js';

// Native player.js tuning, in metres. Match yaw faces +Z at zero.
const radius = .32, clearance = .58;
const { standingEye, crouchedEye } = CZ.movement;
const rules = CZ.movement;
const height = actor => actor.crouching ? rules.crouchHeight : rules.standHeight;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const overlaps = (actor, pos, other) => other !== actor && other.human && other.alive &&
  pos.y + height(actor) > other.position.y && other.position.y + height(other) > pos.y;

export function createHumanMovement({ physics, match, players = match.state.players, onSound }) {
  const host = { physics };
  const states = new WeakMap();

  function adopt(actor, velocity) {
    const pos = new Vector3().copy(actor.position);
    const vel = velocity ? new Vector3().copy(velocity) : new Vector3();
    actor.vel = vel;
    actor.speed = Math.hypot(vel.x, vel.z);
    actor.crouchBlend = Number(!!actor.crouching);
    actor.hitboxScale = hitScale(actor.crouching);
    // Retain enough of an in-progress fall to resolve damage on a handoff
    // immediately before impact, even when the bot only tracked velocity.
    const fallSpeed = actor.onGround ? 0 : Math.max(0, -vel.y);
    states.set(actor, {
      pos, lastSafe:pos.clone(), jumpHeld:false, airTime:fallSpeed / rules.gravity, fallSpeed,
      eye:actor.crouching ? crouchedEye : standingEye, dip:0, dipVelocity:0,
    });
  }

  function reset(actor) {
    actor.walking = actor.ducking = actor.crouching = false;
    actor.duckTime = 0;
    actor.onGround = true;
    actor.groundSurface = null;
    adopt(actor, null);
  }

  function eyeHeight(actor) {
    const state = states.get(actor);
    return state ? state.eye + state.dip : actor.crouching ? crouchedEye : standingEye;
  }

  // The public pose already carries position, view, weapon and grounded state.
  // Keep the rest private to the controlling seat. In particular, a mid-jump
  // restore must not turn a held jump into another press on landing.
  function capture(actor) {
    if (!actor?.human || !actor.alive) return null;
    const { lastSafe, jumpHeld, airTime, fallSpeed, eye, dip, dipVelocity } = states.get(actor);
    return {
      vel:{...actor.vel}, lastSafe:{...lastSafe}, jumpHeld, airTime, fallSpeed, eye, dip, dipVelocity,
      duckTime:actor.duckTime, ducking:actor.ducking, heldGrenade:actor.primedGrenade?.type,
      ballisticShieldRaised:actor.ballisticShieldRaised,
    };
  }

  function restore(actor, saved) {
    const { vel, lastSafe, jumpHeld, airTime, fallSpeed, eye, dip, dipVelocity } = saved;
    actor.vel = new Vector3().copy(vel);
    actor.duckTime = saved.duckTime;
    actor.ducking = saved.ducking;
    actor.hitboxScale = hitScale(actor.crouching);
    actor.primedGrenade = saved.heldGrenade ? {type:saved.heldGrenade} : null;
    actor.ballisticShieldRaised = saved.ballisticShieldRaised;
    states.set(actor, {
      pos:new Vector3().copy(actor.position), lastSafe:new Vector3().copy(lastSafe),
      jumpHeld, airTime, fallSpeed, eye, dip, dipVelocity,
    });
  }

  // Navigation moves bots out of the way of humans, but anchors both humans.
  // Clip the requested horizontal velocity at the other human's tangent so
  // the same world sweep still resolves stairs, walls and sliding contact.
  function clipHumans(actor, pos, dt) {
    const vel = actor.vel;
    for (const other of players) {
      if (!overlaps(actor, pos, other)) continue;
      const p = other.position;
      const dx = pos.x - p.x, dz = pos.z - p.z;
      if (Math.hypot(dx + vel.x * dt, dz + vel.z * dt) >= clearance) continue;
      const distance = Math.hypot(dx, dz);
      // A bot handoff can start inside the clearance radius. Use navigation's
      // bounded separation speed, keeping the other seat stationary.
      const nx = distance ? dx / distance : (actor.id < other.id ? -1 : 1);
      const nz = distance ? dz / distance : 0;
      const closing = -(vel.x * nx + vel.z * nz);
      const excess = closing - Math.max(-1.2, (distance - clearance) / dt);
      if (excess > 0) {
        vel.x += nx * excess;
        vel.z += nz * excess;
      }
    }
  }

  function sweep(actor, pos, dt) {
    const { position, vel, onGround } = actor;
    const startY = pos.y, startVelocityY = vel.y;
    const contact = physics.moveCapsule(pos, vel, dt, radius, height(actor), onGround);
    if (!contact.hitWall) return contact;
    // A wall can remove the outward part of a slide along another player.
    // If it did, retain only the vertical sweep, never push through the wall.
    for (const other of players) {
      if (!overlaps(actor, pos, other)) continue;
      const p = other.position;
      const before = Math.hypot(position.x - p.x, position.z - p.z);
      if (Math.hypot(pos.x - p.x, pos.z - p.z) < Math.min(clearance, before) - 1e-8) {
        pos.set(position.x, startY, position.z);
        vel.set(0, startVelocityY, 0);
        return physics.moveCapsule(pos, vel, dt, radius, height(actor), onGround);
      }
    }
    return contact;
  }

  function move(actor, input, dt) {
    const state = states.get(actor);
    const { pos } = state;
    const { position, vel, yaw, onGround } = actor;
    // The round owns plain XYZ positions. The native stance helper works on
    // a Vector3 and may shift the feet when tucking or expanding in midair.
    pos.copy(position);
    state.onGround = onGround;
    state.crouching = actor.crouching;
    state.duckTime = actor.duckTime;
    state.eye -= cpPlayerStance(host, state, input.crouch, dt);
    actor.ducking = state.ducking;
    actor.duckTime = state.duckTime;
    actor.crouching = state.crouching;
    actor.hitboxScale = hitScale(actor.crouching);
    actor.walking = input.walk;

    const { forward, right } = input;
    const magnitude = Math.hypot(forward, right);
    const active = magnitude > .1;
    const acceleration = onGround ? (active ? rules.groundAcceleration : 26) : (active ? rules.airAcceleration : .6);
    const heldItem = actor.primedGrenade?.type;
    // Frimas has no environmental or mode-specific speed multipliers. Replay
    // can use the same weapon speed function without owning a live match.
    let speed = heldItem ? rules.speed(heldItem, actor.walking, actor.ducking || actor.crouching) :
      match?.speed(actor) ?? rules.speed(actor.weapon, actor.walking, actor.ducking || actor.crouching,
        actor.scoped, actor.ballisticShieldRaised);
    if (!onGround && actor.crouching) speed = Math.max(speed, Math.hypot(vel.x, vel.z));
    const scale = speed / Math.max(1, magnitude);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    rules.approach(vel, (sin * forward - cos * right) * scale, (cos * forward + sin * right) * scale,
      dt * acceleration);
    clipHumans(actor, pos, dt);
    if (onGround && input.jump && !state.jumpHeld) {
      vel.y = rules.jumpImpulse;
      onSound?.({ type:'jump', source:actor, position:{ ...position }, surface:actor.groundSurface });
    }
    state.jumpHeld = input.jump;
    const halfGravity = rules.gravity * dt * .5;
    vel.y = Math.max(-40, vel.y - halfGravity);
    const impactSpeed = -vel.y;
    const contact = sweep(actor, pos, dt);
    actor.onGround = contact.onGround;
    if (!actor.onGround) vel.y -= halfGravity;
    const { min, max } = physics.bounds;
    pos.x = clamp(pos.x, min.x + .4, max.x - .4);
    pos.z = clamp(pos.z, min.z + .4, max.z - .4);

    let damage = 0, cause = 'fall';
    if (actor.onGround) {
      actor.groundSurface = contact.surface;
      if (!onGround && state.airTime > .12) {
        const landingSpeed = Math.max(0, impactSpeed, state.fallSpeed);
        state.dipVelocity -= Math.min(landingSpeed * .36, 3.2);
        onSound?.({ type:'land', source:actor, position:{ x:pos.x, y:pos.y, z:pos.z },
          surface:contact.surface, landingSpeed });
        damage = Math.max(0, landingSpeed - 13) * 7;
      }
      state.airTime = state.fallSpeed = 0;
      if (pos.y > -20 && (!physics.waterRecovery || physics.waterRecovery.safeAt(pos))) state.lastSafe.copy(pos);
    } else {
      state.airTime += dt;
      state.fallSpeed = Math.max(state.fallSpeed, -vel.y);
    }
    const water = physics.waterRecovery;
    if (pos.y < (water?.threshold ?? -12)) {
      pos.copy(state.lastSafe);
      vel.set(0, 0, 0);
      actor.onGround = true;
      if (!water) actor.yaw += Math.PI;
      state.airTime = state.fallSpeed = 0;
      damage = water ? 0 : 12;
      cause = 'world';
    }
    actor.position = { x:pos.x, y:pos.y, z:pos.z };
    actor.speed = Math.hypot(vel.x, vel.z);
    if (damage && match) resolveRoundDamage(match, actor, damage, null, { type:cause });

    const target = actor.ducking || actor.crouching ? crouchedEye : standingEye;
    state.eye = target + (state.eye - target) * Math.exp(-11 * dt);
    state.dipVelocity -= (150 * state.dip + 17 * state.dipVelocity) * dt;
    state.dip = clamp(state.dip + state.dipVelocity * dt, -.2, .05);
    actor.crouchBlend = clamp((standingEye - state.eye) / (standingEye - crouchedEye), 0, 1);
    return !actor.onGround || actor.speed > .2 || magnitude > .12;
  }

  return { reset, adopt, move, eyeHeight, capture, restore };
}
