import { CPCombatRules, typedArmor } from '../combat/firearms.js';

// The client supplies a view and a held interaction, never an objective ID.
// Resolve the nearest visible civilian under the same cone in both runtimes.
export function selectHostage(match, actor, eye, facing) {
  const {objective, phase} = match.state;
  if (objective.kind !== 'hostage' || phase !== 'live' || !actor?.alive || actor.team !== 'OPS') return;
  let nearest, distance = Infinity;
  for (const h of objective.hostages) {
    if (h.health <= 0 || h.rescued || h.leader || !h.position || !match.inRange(actor,h.position)) continue;
    const x=h.position.x-eye.x, y=h.position.y+.97-eye.y, z=h.position.z-eye.z;
    const d = Math.hypot(x,y,z);
    if (d >= distance || x*facing.x+y*facing.y+z*facing.z < d*.52) continue;
    nearest = h;
    distance = d;
  }
  return nearest;
}

export function roundConfig(config, {mode, settings, tactical, firearms, roundTime}) {
  const matchConfig = { ...config, ...settings, items: { ...config.items },
    botMode: tactical ? 'tactical' : 'classic', pilotEconomy: false };
  if (roundTime) matchConfig.mp_roundtime = roundTime;
  delete matchConfig.items.flare;
  if (mode !== 'defusal') delete matchConfig.items.defusal_kit;
  for (const id of Object.keys(matchConfig.items)) {
    const { slot } = matchConfig.items[id];
    if (['primary', 'secondary'].includes(slot) && !firearms.includes(id)) delete matchConfig.items[id];
  }

  matchConfig.items.ballistic_shield = {team:'OPS',slot:'primary',price:2200};
  return matchConfig;
}

export function resolveRoundDamage(match, target, amount, attacker, { armorRatio = .5, hitgroup = 'chest', type, weapon, shot, wallbang, blind, backstab, humanThrow, blastOrigin } = {}) {
  if (!target || !(amount > 0)) return false;
  const group = hitgroup === 'leg' ? 'legs' : hitgroup;
  // Rescue targets have health instead of the player alive/armor fields.
  // Solo and authoritative shots must both use the objective's penalties.
  if (target.id?.startsWith('hostage-'))
    return match.damageHostage(target.id, amount * CPCombatRules.hitgroupScale(group), attacker, blastOrigin);
  if (!target.alive) return false;
  const result = type === 'fall' || type === 'world'
    ? { healthDamage: amount, armorLeft: target.armor }
    : typedArmor(amount * CPCombatRules.hitgroupScale(group), target.armor, armorRatio, group, target.helmet, type);
  const source = weapon ?? (['combat_knife', 'frag_grenade', 'c4'].includes(type) ? type : null);
  return match.damage(target.id, result.healthDamage, attacker, {
    armorResolved: true,
    armorLeft: result.armorLeft,
    weapon: source, shot, wallbang, blind, backstab, humanThrow,
    hitgroup: group,
    headshot: type === 'bullet' && group === 'head',
    cause: type === 'fall' || type === 'world' ? type : undefined,
    explosion: type === 'explosion' || type === 'c4',
    c4Bomb: type === 'c4',
  });
}
