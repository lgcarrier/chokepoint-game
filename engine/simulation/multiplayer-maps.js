// Keep the browser snapshot adapter and the authoritative host on the same
// set of official maps. Older invitations default to Frimas Bomb Defusal.
export const MULTIPLAYER_MAPS = Object.freeze([
  'frontenac', 'gorge', 'line42', 'spillway', 'ruelle', 'ferry', 'beton', 'sugar-shack',
  'abyss', 'yokocho', 'caldera', 'aurora', 'monsoon', 'medina',
  'basilique', 'bastion', 'bayou', 'canopy', 'chasm', 'cloister', 'dry-dock', 'isotope',
  'kowloon', 'marquee', 'nightshift', 'nocturne', 'rig09', 'sandstone', 'switchback',
  'tarmac', 'whiteout',
]);
export const MULTIPLAYER_VARIANTS = Object.freeze(['defusal', 'hostage']);

// Only offer the objectives with an authored layout. Keep this module small
// enough to import in the spectator without loading the host's world builders.
const defusalOnly = ['basilique', 'chasm', 'dry-dock', 'isotope', 'sandstone', 'whiteout'];
export const MULTIPLAYER_DEFUSAL_MAPS = Object.freeze(MULTIPLAYER_MAPS.filter(id => id !== 'marquee'));
export const MULTIPLAYER_RESCUE_MAPS = Object.freeze(MULTIPLAYER_MAPS.filter(id => !defusalOnly.includes(id)));

export function supportsMultiplayerMission(mapId, variant = 'defusal') {
  return variant === 'defusal' ? MULTIPLAYER_DEFUSAL_MAPS.includes(mapId) :
    variant === 'hostage' && MULTIPLAYER_RESCUE_MAPS.includes(mapId);
}
