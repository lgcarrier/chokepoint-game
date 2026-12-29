import { CPEquipmentRules } from './equipment.js';
import { operatorClips, operatorRow } from './operator-frames.js';
import { advanceOperatorStride, jumpStage, objectivePose, operatorFrame, raisedPoses } from '../sprites/operator-pose.js';

// The simulation owns one clock per player. Only the selected row is public
// and immutable for the duration of a tick, including all pellets in a shot.
const clocks = new WeakMap();

export function isKneeling(actor, objective) {
  if (objective?.actor != null && objective.actor === actor.id) {
    if (objective.stance) return objective.stance === 'kneeling';
    if (objective.action === 'defuse') return true;
  }
  return !!actor.crouching;
}

export function resetOperatorPose(actor, objective) {
  clocks.delete(actor);
  if (actor.isVip || actor.skin === 'vip' || !actor.position ||
      (actor.team !== 'OPS' && actor.team !== 'MRC') ||
      (actor.weapon == null && !Array.isArray(actor.inventory))) {
    delete actor.operatorRow;
    return;
  }
  const {x,z} = actor.position;
  clocks.set(actor, {x, z, age:0, stride:{phase:0, speed:0, stillTime:0, running:false}});
  advanceOperatorPose(actor, objective, 0);
}

// Solo movement and inventory belong to the native first-person controller.
// Keep those references out of the match state, recordings and rewind ring.
export function bindNativeOperator(actor, game) {
  const clock = clocks.get(actor);
  if (clock) clock.local = game;
}

export function markApproachingOperator(actor) {
  const clock = clocks.get(actor);
  if (clock) clock.approaching = true;
}

export function operatorEvent(actor, type, weapon) {
  const clock = clocks.get(actor);
  if (!clock) return;
  if (type === 'throw') {
    clock.grenade = weapon;
    clock.recovery = CPEquipmentRules.throwSeconds;
    clock.released = true;
  } else if (type === 'shot' || type === 'damage') {
    // Resolve the firing hand after the magazine was debited. Hits may
    // interrupt a reaction already in progress, even in the same stance.
    const rounds = clock.local?.weapon?.ammo ?? actor.ammo?.[weapon]?.ammo;
    const left = weapon === 'moretti_twin_40' && rounds % 2;
    clock.impulse = type === 'damage' ? 'hit' : left ? 'fireLeft' : 'fire';
    clock.weapon = weapon;
    clock.impulseAge = 0;
    clock.restart = true;
  }
}

function variantFor(actor, item, local) {
  if (item === 'ballistic_shield') {
    const carrier = local?.cpEquipment ?? actor;
    const companion = carrier.ballisticShieldCompanion;
    const silenced = companion === 'rh_45_covert' &&
      (carrier.ballisticShieldSuppressed ?? carrier.ammo?.[companion]?.silenced);
    if (companion && companion !== 'kron_p28')
      return item + '_' + companion + (silenced ? '_suppressed' : '');
  }
  if ((item === 'rh_45_covert' || item === 'kestrel_m4') &&
      (local ? local.cpModes?.silenced : actor.ammo?.[item]?.silenced)) return item + '_suppressed';
  return item ?? 'unarmed';
}

export function advanceOperatorPose(actor, objective, dt, elapsed = 0) {
  if (!actor.position || actor.isVip || actor.skin === 'vip') {
    clocks.delete(actor);
    delete actor.operatorRow;
    return;
  }
  const clock = clocks.get(actor);
  if (!clock) return resetOperatorPose(actor, objective);
  if (!actor.alive) {
    actor.operatorRow = -1;
    return;
  }
  const local = actor.human && clock.local;
  const equipment = local?.cpEquipment;
  const mover = local?.player ?? actor;
  const {x,y,z} = actor.position;
  const crouched = isKneeling(actor, objective);
  const distance = Math.hypot(x-clock.x, z-clock.z);
  const gait = advanceOperatorStride(clock.stride, distance, dt, mover.onGround !== false, mover.walking, crouched);
  const jump = local?.level?.onLadder ? -1 : jumpStage(clock, mover, y, crouched, dt);
  clock.x = x;
  clock.z = z;

  const working = objective?.actor != null && objective.actor === actor.id ? objective.action : null;
  const planting = working === 'plant', defusing = working === 'defuse';
  const selected = equipment?.active ?? actor.weapon;
  const prime = equipment ? (equipment.grenadePrimed && selected) : actor.primedGrenade?.type;
  // Bots and network seats can stow the grenade on its release tick.
  if (clock.recovery && !clock.released) clock.recovery = Math.max(0,clock.recovery-dt);
  clock.released = false;
  const recovery = equipment ? clock.recovery || 0 : actor.grenadeRecoveryUntil - elapsed;
  if (prime) clock.grenade = prime;
  else if (!(recovery > 0)) clock.grenade = null;
  const item = planting ? null : defusing ? (actor.hasDefusalKit ? 'defusal_kit' : null) : clock.grenade ?? selected;
  const held = variantFor(actor, item, local);
  const variant = operatorClips(held) ? held : 'unarmed';
  const clips = operatorClips(variant);
  const raised = item === 'ballistic_shield' && actor.ballisticShieldRaised;
  const impulse = clock.impulse;
  const reaction = clips[impulse];
  if (impulse && !clock.restart) clock.impulseAge += dt;
  const firingCompanion = item === 'ballistic_shield' && clock.weapon === (equipment ?? actor).ballisticShieldCompanion;
  if (impulse && (!reaction || clock.impulseAge + 1e-9 >= reaction.count / reaction.fps ||
      (impulse !== 'hit' && clock.weapon !== item && !firingCompanion) ||
      (raised && impulse === 'hit'))) clock.impulse = null;

  let mode = raised ? raisedPoses[gait] : gait;
  let progress = null;
  if (planting || defusing) {
    const target = planting ? objective.plantTarget?.position : objective.placement?.position ?? objective.position;
    if (!clock.approaching) mode = objectivePose(working, target ? target.y-y : 0, crouched);
  } else if (prime) mode = 'prime';
  else if (clock.grenade && recovery > 0) {
    mode = 'throw';
    progress = 1 - recovery / CPEquipmentRules.throwSeconds;
  } else if (clock.impulse === 'hit') mode = 'hit';
  else if ((actor.reload && actor.reload.weapon === item) || (local && !equipment?.active && local.weapon?.reloadProgress != null) ||
      (item === 'ballistic_shield' && equipment?.ballisticShieldReloading)) {
    mode = 'reload';
    progress = actor.reload?.duration ? 1 - actor.reload.remaining / actor.reload.duration : local?.weapon?.reloadProgress;
  } else if (clock.impulse) mode = clock.impulse;

  // Consume only the interval since the preceding sample. Repeated
  // zero-time updates must never reveal a later action frame.
  clock.age = clock.mode !== mode || (clock.restart && mode === clock.impulse) ? 0 : clock.age + dt;
  clock.mode = mode;
  clock.approaching = clock.restart = false;
  const pose = operatorFrame(clock, clips, mode, gait, crouched, raised, jump, progress);
  actor.operatorRow = operatorRow(variant, pose.clip, pose.frame);
}
