import { CPEquipmentRules } from '../simulation/equipment.js';

export const knifeArmorRatio = .85;
export const knifeRange = stab => stab ? CPEquipmentRules.stabRange : CPEquipmentRules.slashRange;

// Only a head contact differs from a body contact for a knife. First-person
// proxies call the head "weak", while the match volumes call it "head".
export const knifeHitgroup = part => part === 'head' || part === 'weak' ? 'head' : 'chest';

function fromBehind(direction, target) {
  const yaw = target.yaw || 0;
  const x = target.forward?.x ?? Math.sin(yaw), z = target.forward?.z ?? Math.cos(yaw);
  const length = Math.hypot(x, z) * Math.hypot(direction.x, direction.z);
  return length > 0 && x * direction.x + z * direction.z > .8 * length;
}

export function knifeSwing(stab, now, lastSlash, direction, target) {
  const opening = now - (lastSlash ?? -Infinity) > .8 + 1e-9;
  const backstab = stab && !!target && fromBehind(direction, target);
  return {
    opening, backstab,
    damage: stab ? (backstab ? 195 : 65) : (opening ? 20 : 15),
    cooldown: stab ? (target ? 1.1 : 1) : (target ? .4 : .35),
  };
}
