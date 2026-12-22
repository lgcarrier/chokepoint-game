// Shared by the launcher and team missions.
globalThis.CZMatchRules = (() => {
  const profiles = {
    defusal: {chokepoint: {mp_roundtime: 1.75, mp_c4timer: 35}, legacy: {mp_roundtime: 5, mp_c4timer: 45}},
    vip: {chokepoint: {mp_roundtime: 3}, legacy: {mp_roundtime: 5}},
    hostage: {chokepoint: {mp_roundtime: 3}, legacy: {mp_roundtime: 5}},
  };
  const preferences = new Map();
  const supported = mode => Object.hasOwn(profiles, mode);
  const valid = name => name === 'legacy' || name === 'chokepoint';
  const key = mode => 'chokepoint.match-rules.v1.' + mode;

  function selected(mode, explicit) {
    if (!supported(mode)) return undefined;
    if (valid(explicit)) return explicit;
    let saved;
    try { saved = globalThis.localStorage?.getItem(key(mode)); } catch {}
    return valid(saved) ? saved : preferences.get(mode) || 'chokepoint';
  }
  function choose(mode, name) {
    if (!supported(mode) || !valid(name)) return;
    preferences.set(mode, name);
    try { globalThis.localStorage?.setItem(key(mode), name); } catch {}
  }
  function settings(mode, name) {
    return supported(mode) ? profiles[mode][selected(mode, name)] : {};
  }
  return {supported, selected, choose, settings};
})();
