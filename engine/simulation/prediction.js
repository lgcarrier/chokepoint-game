import { createHumanMovement } from './human-movement.js';

// Replay only the owner's motion. Keep the last observed human blockers fixed
// until the next snapshot. Bot separation, combat, equipment changes, economy
// and objective interactions all remain authoritative.
export function createMovementPrediction(physics) {
  const blockers = [];
  const movement = createHumanMovement({physics,players:blockers});
  let actor = null;

  function reset(owner, players = []) {
    blockers.length = 0;
    actor = null;
    if (!owner?.human || !owner.alive || !owner.movement) return null;
    for (const other of players) {
      if (other.id !== owner.id && other.human && other.alive && other.position) blockers.push(other);
    }
    const {id, position, yaw, pitch, speed, walking, crouching, crouchBlend, onGround, weapon, scoped} = owner;
    actor = {id, position:{...position}, yaw, pitch, speed, walking, crouching, crouchBlend, onGround, weapon, scoped};
    movement.restore(actor,owner.movement);
    actor.presentationEyeHeight = movement.eyeHeight(actor);
    return actor;
  }

  function step(input = {}) {
    if (!actor) return null;
    actor.yaw = input.yaw ?? actor.yaw;
    actor.pitch = input.pitch ?? actor.pitch;
    const {forward=0, right=0, walk=false, crouch=false, jump=false} = input;
    movement.move(actor,{forward,right,walk,crouch,jump},1/60);
    actor.presentationEyeHeight = movement.eyeHeight(actor);
    return actor;
  }

  return {reset,step,get actor() { return actor; }};
}
