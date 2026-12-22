// Loaded beside the atlas on the launcher and in the game.
globalThis.CPCombatUI = (() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const ns = 'http://www.w3.org/2000/svg';
  const {sheets, labels} = CPItemAtlas;
  const careerPrefix = 'chokepoint.career.v1.match.';
  function french() {
    if (window.CZMapLanguage) return window.CZMapLanguage.language === 'fr';
    try { return (localStorage.getItem('chokepoint.map-language.v1') || navigator.language).startsWith('fr'); }
    catch { return document.documentElement.lang.startsWith('fr'); }
  }
  const t = (en, fr) => french() ? fr : en;
  const shopLabels = {Pistols:['Pistols','Pistolets'], Shotguns:['Shotguns','Fusils à pompe'],
    SMGs:['SMGs','Mitraillettes'], Rifles:['Rifles','Fusils'], 'Machine guns':['Machine guns','Mitrailleuses'],
    Equipment:['Equipment','Équipement'], autobuy:['Auto-buy','Achat automatique'], rebuy:['Re-buy','Racheter l’équipement'],
    back:['Back','Retour'],exit:['Close','Fermer']};
  function el(tag, value, cls) {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  }
  function itemName(id, short = false) {
    const known = typeof csItemLabel === 'function' && csItemLabel(id, short ? 'short_name' : 'display_name',french() ? 'fr' : 'en');
    const extras = {primammo:t('Primary ammo','Munitions principales'), secammo:t('Secondary ammo','Munitions secondaires'),
      flare:t('Flare','Fusée éclairante'), c4:'C4'};
    return known || labels[id]?.[Number(french()) + (short ? 2 : 0)] || extras[id] ||
      (shopLabels[id] && t(...shopLabels[id])) || id || '—';
  }
  function unavailable(item, player, config) {
    if (item.slot === 'ammo' && !item.count)
      return item.weapon ? t('Reserve full','Réserve pleine') : t('No weapon','Aucune arme');
    if (player.inventory.includes(item.id) || (item.id === 'nvg' && player.nvg) ||
        (item.id === 'defusal_kit' && player.hasDefusalKit) ||
        (item.id === 'ballistic_vest' && player.armor >= config.armor) ||
        (item.id === 'vest_helmet' && player.armor >= config.armor && player.helmet)) return t('✓ Owned','✓ Acquis');
    if (player.grenades[item.id] >= config.grenadeLimits[item.id]) return t('Full','Maximum');
    if (item.id === 'ballistic_shield' && player.inventory.includes('moretti_twin_40')) return t('Incompatible','Incompatible');
    return '';
  }
  function icon(id, surface, {variant = 'base', suppressed = false} = {}) {
    const high = devicePixelRatio > 1 && sheets[surface + '@2x'];
    const sheet = high || sheets[surface];
    if (suppressed && sheet?.frames[id + '_suppressed']) id += '_suppressed';
    const rect = sheet?.frames[id];
    if (!rect) return null;
    const [x, y, w, h] = rect;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class','cp-item-icon cp-' + surface);
    svg.dataset.item = id;
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('width', w / (high ? 2 : 1));
    svg.setAttribute('height', h / (high ? 2 : 1));
    svg.setAttribute('viewBox', [0,0,w,h].join(' '));
    // The inner viewport clips adjacent cells even in a letterboxed outer slot.
    const clip = document.createElementNS(ns, 'svg');
    clip.setAttribute('width', w);
    clip.setAttribute('height', h);
    clip.setAttribute('overflow', 'hidden');
    const image = document.createElementNS(ns, 'image');
    for (const [key,value] of Object.entries({x:-x,y:-y,width:sheet.size[0],height:sheet.size[1]})) image.setAttribute(key,value);
    image.setAttribute('href',new URL(sheet.images[variant] || sheet.images.base, base).href);
    image.addEventListener('error', () => svg.setAttribute('visibility','hidden'), {once:true});
    clip.append(image);
    svg.append(clip);
    return svg;
  }
  function putIcon(host, id, surface, options = {}) {
    const key = [id,surface,options.variant,options.suppressed].join('/');
    if (host.dataset.iconKey === key) return;
    host.dataset.iconKey = key;
    const next = icon(id,surface,options);
    host.replaceChildren(...(next ? [next] : []));
  }
  const badgeNames = {
    headshot:['headshot','tir à la tête'], wallbang:['through cover','à travers un obstacle'],
    noscope:['unscoped','sans lunette'], blind:['blinded attacker','attaquant aveuglé'], backstab:['backstab','coup dans le dos'],
  };
  function killFeed(host, nameOf) {
    const timers = new Map();
    host.classList.add('cp-feed');
    host.setAttribute('role','log');
    host.setAttribute('aria-label',t('Eliminations','Éliminations'));
    host.setAttribute('aria-live','polite');
    function remove(row) {
      for (const timer of timers.get(row) || []) clearTimeout(timer);
      timers.delete(row);
      row.remove();
    }
    function clear() { for (const row of [...timers.keys()]) remove(row); }
    function death(e, players, localId) {
      const attacker = players.find(p => p.id === e.attacker), victim = players.find(p => p.id === e.player);
      const self = attacker && attacker === victim;
      const cause = e.weapon === 'c4' ? 'C4' : self ? t('Self','Soi-même') :
        e.cause === 'fall' ? t('Fall','Chute') : t('World','Environnement');
      const playerName = player => player.id === localId ? t('You','Vous') : nameOf(player);
      const source = attacker ? playerName(attacker) : cause, target = victim ? playerName(victim) : t('Unknown','Inconnu');
      const row = el('div',null,'cp-kill-row');
      row.setAttribute('role','img');
      row.append(el('span',source,'cp-kill-name team-' + (attacker?.team || 'world')));
      const style = {variant:attacker && attacker.id === localId && !self ? 'hl' : 'outline', suppressed:e.silenced};
      const graphic = e.weapon === 'c4' ? 'special_c4_explosion' : self || !e.weapon ? 'special_skull' : e.weapon;
      const weapon = icon(graphic,'killfeed',style);
      if (weapon) row.append(weapon);
      else row.classList.add('cp-text-feed');
      let label = e.weapon ? itemName(e.weapon,true) : '';
      if (e.silenced) label += t(' (suppressed)',' (silencieux)');
      if (label && e.weapon !== 'c4') row.append(el('span',label,'cp-kill-weapon-label'));
      const spoken = [];
      for (const [badge, names] of Object.entries(badgeNames)) {
        if (!e[badge]) continue;
        spoken.push(t(...names));
        row.append(icon('special_' + badge,'killfeed',style));
      }
      row.append(el('span',target,'cp-kill-name team-' + (victim?.team || 'world')));
      const description = !french() ? source + ' eliminated ' + target :
        source === 'Vous' ? (self ? 'Vous vous êtes éliminé' : 'Vous avez éliminé ' + target) :
        target === 'Vous' ? source + ' vous a éliminé' : source + ' a éliminé ' + target;
      row.setAttribute('aria-label',description + (label ? t(' with ',' avec ') + label : '') +
        (spoken.length ? ', ' + spoken.join(', ') : ''));
      row.title = row.getAttribute('aria-label');
      host.append(row);
      timers.set(row,[setTimeout(() => row.classList.add('expiring'),5000),setTimeout(() => remove(row),5500)]);
      while (host.children.length > 5) remove(host.firstElementChild);
    }
    return {clear,death};
  }
  function breakdown(weapons, heading) {
    const section = el('section',null,'cp-breakdown');
    section.append(el('h3',heading));
    const entries = Object.entries(weapons || {}).sort(([a,x],[b,y]) => y.kills-x.kills || y.damage-x.damage || a.localeCompare(b));
    if (!entries.length) {
      section.append(el('p',t('No weapon activity recorded.','Aucune activité enregistrée avec une arme.')));
      return section;
    }
    const table = el('table');
    const header = table.createTHead().insertRow();
    for (const title of [t('Weapon','Arme'),t('Kills','Élim.'),t('Headshot kills','Élim. à la tête'),t('Damage','Dégâts'),t('Accuracy','Précision')]) {
      const th = el('th',title); th.scope = 'col'; header.append(th);
    }
    const body = table.createTBody();
    for (const [id, stats] of entries) {
      const row = body.insertRow(), name = el('th');
      name.scope = 'row';
      const graphic = icon(id,'stats');
      if (graphic) name.append(graphic);
      name.append(itemName(id));
      row.append(name);
      for (const value of [stats.kills,stats.headshots,Math.round(stats.damage),
        stats.shots ? Math.round(stats.hits * 100 / stats.shots) + ' %' : '—']) row.insertCell().textContent = value;
    }
    section.append(table);
    return section;
  }
  function saveMatch(id, weapons) {
    try {
      const key = careerPrefix + id;
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(weapons));
      return true;
    } catch { return false; }
  }
  function showCareer(host) {
    const totals = Object.create(null);
    let matches = 0, kills = 0;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(careerPrefix)) continue;
        let record;
        try { record = JSON.parse(localStorage.getItem(key)); } catch { continue; }
        if (!record || typeof record !== 'object' || Array.isArray(record)) continue;
        matches++;
        for (const [id, stats] of Object.entries(record)) {
          const sum = totals[id] ||= {kills:0,headshots:0,damage:0,hits:0,shots:0};
          for (const field of Object.keys(sum)) if (Number.isFinite(stats?.[field])) sum[field] += stats[field];
          kills += Number.isFinite(stats?.kills) ? stats.kills : 0;
        }
      }
    } catch {
      host.replaceChildren(el('p',t('Game statistics are unavailable in this browser.','Les statistiques de jeu sont inaccessibles dans ce navigateur.')));
      return;
    }
    const matchLabel = matches === 1 ? t('completed match','partie terminée') : t('completed matches','parties terminées');
    const killLabel = kills === 1 ? t('elimination','élimination') : t('eliminations','éliminations');
    host.replaceChildren(el('p',matches + ' ' + matchLabel + ' · ' + kills + ' ' + killLabel),
      breakdown(totals,t('Weapon totals','Totaux par arme')));
  }
  return {icon,putIcon,itemName,unavailable,t,killFeed,breakdown,saveMatch,showCareer,careerPrefix};
})();
