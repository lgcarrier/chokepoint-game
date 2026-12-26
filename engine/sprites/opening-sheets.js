// The optimized build fills this module with the starter roster's JSON.
// Other builds use the same loader and individual files.
export const openingSheets = {};
export const imageVersions = {};

export function openingRoster(roster) {
  const entries = [];
  for (const team of ['OPS', 'MRC']) {
    const pistol = team === 'OPS' ? 'rh_45_covert' : 'volk_9x19';
    for (const skin of roster[team]) {
      entries.push([skin, roster.aliases[skin] || 'roster/' + skin]);
      // Both the fallback pose and starting sidearm must be ready when
      // movement starts. Other held items follow the actual round loadout.
      for (const item of ['unarmed', pistol]) {
        if (roster.heldItems?.[skin]?.includes(item)) {
          const key = skin + '-' + item;
          entries.push([key, 'roster/' + key]);
        }
      }
    }
  }
  return entries;
}
