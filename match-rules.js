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

// The launcher and Next mission must use the same order and per-map settings.
globalThis.CPMapLinks = (() => {
  const weatherKey = 'chokepoint.map-weather.v1';
  const timeKey = 'chokepoint.map-time.v1';
  const moments = [
    {id:'default', names:['Éclairage de la carte','Map default']},
    {id:'dawn', names:['Aube','Dawn'], hour:6},
    {id:'midday', names:['Midi','Midday'], hour:12},
    {id:'dusk', names:['Crépuscule','Dusk'], hour:18},
    {id:'night', names:['Clair de lune','Moonlit night'], hour:22},
    {id:'custom', names:['Heure au choix','Custom hour']}
  ];
  const visitSettings = new Map();
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || visitSettings.get(key) || {}; } catch { return visitSettings.get(key) || {}; }
  }
  function write(key, value) {
    visitSettings.set(key,value);
    try { localStorage.setItem(key,JSON.stringify(value)); } catch {}
  }
  function urlFor(path, params = {}) {
    const url = new URL(path,document.baseURI);
    if (url.origin !== location.origin || !['http:','https:'].includes(url.protocol)) throw Error('Invalid map URL');
    for (const [key,value] of Object.entries(params)) url.searchParams.set(key,value);
    return url;
  }
  function weatherLayers(map) {
    return ['rainstorm','coastal-rain','heat-wave','winter','snowstorm','autumn','summer','sandstorm'].filter(id => map?.[id]);
  }
  function weatherFor(map) {
    const saved = read(weatherKey)[map?.id];
    const base = map?.coastalWind ? 'coastal-wind' : 'clear';
    const layers = weatherLayers(map);
    if (saved === base || layers.includes(saved)) return saved;
    return layers.includes(map?.defaultWeather) ? map.defaultWeather : base;
  }
  function validHour(hour) {
    return Number.isInteger(hour) && hour >= 0 && hour < 24;
  }
  function mapTime(id) {
    const saved = read(timeKey)[id];
    const moment = moments.find(item => item.id === saved?.moment) || moments[0];
    const customHour = validHour(saved?.customHour) ? saved.customHour : 12;
    return {moment, customHour, hour:moment.id === 'custom' ? customHour : moment.hour};
  }
  function mapURL(map, variant, rules, layer=weatherFor(map), hour=mapTime(map.id).hour) {
    const url = urlFor('chokepoint.html',{map:map.id,variant:variant.id});
    const profile = CZMatchRules.selected(variant.objective || variant.id, rules);
    if (profile) url.searchParams.set('rules', profile);
    if (weatherLayers(map).includes(layer) || (map.coastalWind && layer === 'coastal-wind')) url.searchParams.set('layer',layer);
    if (map.timeOfDay && validHour(hour)) url.searchParams.set('hour',hour);
    return url;
  }

  function isMission(map, variant) {
    return !map.mod && variant.group === 'solo' && !!variant.side && !!variant.briefing;
  }
  function missions(catalog, locale) {
    const order = new Intl.Collator(locale);
    return catalog.flatMap(map => map.variants.filter(v => isMission(map,v)).map(variant => ({map,variant})))
      .sort((a,b) => order.compare(a.map.names[locale], b.map.names[locale]));
  }
  function nextMissionURL(catalog, current, locale) {
    const list = missions(catalog,locale);
    const index = list.findIndex(({map,variant}) => map.id === current.id && variant.id === current.variant);
    if (index < 0 || list.length < 2) return null;
    const {map,variant} = list[(index+1) % list.length];
    return mapURL(map,variant);
  }
  return {moments, weatherKey, timeKey, read, write, urlFor, weatherLayers, weatherFor,
    validHour, mapTime, mapURL, isMission, missions, nextMissionURL};
})();
