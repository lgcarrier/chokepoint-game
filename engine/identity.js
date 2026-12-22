
// The match engine uses side slots for economy, objectives and halftime swaps.
globalThis.CPIdentity = (() => {
  const teams = {
    OPS: { en: 'Spec-Ops', fr: 'Forces spéciales' },
    MRC: { en: 'Mercs', fr: 'Mercenaires' },
  };
  const units = {
    "gi_7": ["GI-7"], "sonder_9": ["Sonder-9"], "c_squadron": ["C-Squadron", "C-Squad"], "navtac": ["NAVTAC"],
    "jackal_crew": ["Jackal Crew", "Jackal"], "red_cell": ["Red Cell"], "free_rifles": ["Free Rifles"], "cold_front": ["Cold Front"],
    "vip": ["VIP"]
  };
  function french() { return globalThis.CZMapLanguage?.language === 'fr'; }
  function side(input) {
    const key = input?.toUpperCase();
    return Object.hasOwn(teams, key) ? key : undefined;
  }
  function name(key) { return teams[key]?.[french() ? 'fr' : 'en'] || key; }
  function unit(key, short = false) { return (short && units[key]?.[1]) || units[key]?.[0] || key; }
  function victory(key) {
    if (!teams[key]) return french() ? 'Manche nulle' : 'Round draw';
    return french() ? 'Victoire des ' + name(key) : name(key) + ' win';
  }
  return { side, name, unit, victory };
})();
