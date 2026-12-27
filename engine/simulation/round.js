import { CPCombatRules, typedArmor } from '../combat/firearms.js';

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

export function resolveRoundDamage(match, target, amount, attacker, { armorRatio = .5, hitgroup = 'chest', type, weapon, shot, wallbang, blind, backstab, humanThrow } = {}) {
  if (!target?.alive || !(amount > 0)) return false;
  const group = hitgroup === 'leg' ? 'legs' : hitgroup;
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
