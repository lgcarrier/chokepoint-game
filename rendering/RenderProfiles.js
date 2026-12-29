// Profile keys select colour, sky, bounce and foliage only. They must never
// select a level's mirrors, lanterns, cameras, weather or gameplay systems.
const groups = {
  terminal: ['terminal'],
  monsoon: ['monsoon'],
  tarmac: ['tarmac'],
  kowloon: ['kowloon','yokocho'],
  canopy: ['canopy','gorge'],
  harbour: ['ferry','rig09','dry-dock','bastion'],
  sandstone: ['sandstone','medina'],
  limestone: ['limestone','clay','cloister','basilique','beton','ruelle','caldera'],
  alpine: ['alpine','sugar-shack','spillway','switchback','proving-grounds','frontenac'],
  frost: ['aurora','loft','whiteout','chasm'],
  marsh: ['bayou'],
  dusk: ['abyss','line42','isotope','nocturne','nightshift','marquee']
};
const profiles=new Map();
for(const [profile,ids] of Object.entries(groups)){
  for(const id of ids){
    if(profiles.has(id)) throw Error('Duplicate render profile for '+id);
    profiles.set(id,profile);
  }
}
export function profileFor(map){
  // External maps use one built-in lighting profile across all their variants.
  if (map.startsWith('mod-')) return 'harbour';
  const profile=profiles.get(map);
  if(!profile) throw Error('Missing render profile for '+map);
  return profile;
}
