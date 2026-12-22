// The launcher and game share the names from the selected map record.
(() => {
  const names = Object.create(null);
  function register(id, labels) {
    if (labels?.en && labels?.fr) names[id] = labels;
  }
  const key = 'chokepoint.map-language.v1';
  function language() {
    try {
      const saved = localStorage.getItem(key);
      if (saved === 'en' || saved === 'fr') return saved;
    } catch {}
    return /^fr(?:-|$)/i.test(navigator.language) ? 'fr' : 'en';
  }
  let current = language();
  function name(id) { return names[id]?.[current] ?? ''; }
  function choose(locale) {
    if (!['fr', 'en'].includes(locale)) return;
    current = locale;
    try { localStorage.setItem(key, locale); } catch {}
    window.dispatchEvent(new Event('maplanguagechange'));
  }
  function labelInMessage(message) {
    const map = window.__CHOKEPOINT_MAP;
    const english = names[map?.id]?.en;
    return english ? message.replaceAll(english, name(map.id)) : message;
  }
  function openMap(map) {
    register(map.id, map.mapNames);
    map.name = name(map.id) || map.id;
    document.title = 'Chokepoint · ' + map.name;
    document.querySelector('.boot-mark')?.replaceChildren(map.name);
    document.getElementById('boot-msg')?.replaceChildren(map.name);
  }
  window.CZMapLanguage = {register, name, choose, labelInMessage, openMap, get language() { return current; }};
  window.addEventListener('pageshow', event => {
    if (event.persisted && current !== language()) choose(language());
  });
})();
