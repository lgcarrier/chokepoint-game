'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const language = window.CZMapLanguage;
  const text = (fr, en) => language.language === 'fr' ? fr : en;
  const audio = createCPAudioEngine({}, {menuOnly:true, bind:false});
  const defaults = {quality:'auto', sens:1, volume:.8, fov:74, invertY:false};
  const settingsKey = 'chokepoint.settings.v1';
  const botPolicyKey = 'chokepoint.bot.policy.v1';
  const recordingKeys = {'record-gameplay':'chokepoint.record.v1', 'record-bots':'chokepoint.record.bots.v1'};
  const lastKey = 'chokepoint.last-match.v1';
  const {moments, weatherKey, timeKey, read, write, urlFor, weatherLayers, weatherFor,
    validHour, mapTime, mapURL, isMission, missions} = CPMapLinks;
  const pages = ['home','modes','all','defusal','hostage','vip','options','mods','solo','career','recordings'];
  const descriptions = {
    defusal:['Posez la bombe ou protégez les sites et désamorcez-la.','Plant the bomb or defend the sites and defuse it.'],
    hostage:['Libérez les otages ou empêchez leur évacuation.','Rescue the hostages or prevent their escape.'],
    vip:['Escortez le VIP jusqu’à un véhicule ou interceptez son équipe.','Escort the VIP to a vehicle or intercept the escort team.']
  };
  const titles = {
    all:['Toutes les cartes','All maps'],
    recordings:['Enregistrements','Recordings'],
    career:['Statistiques de jeu','Game Statistics'], modes:['Choisir un mode','Choose a mode'], defusal:['Désamorçage','Bomb Defusal'],
    vip:['Escorte de VIP','VIP Escort'], hostage:['Sauvetage d’otages','Hostage Rescue'], solo:['Missions en une manche','Single-round missions'],
    mods:['Cartes additionnelles','Additional maps'], options:['Options','Options']
  };
  let official = [], registry = [], failed = false;
  const library = createMapLibrary(text, map => showMap(map,thumbnail(map)), (maps, focus) => {
    for (const map of maps) ChokepointMods.applyPresentation(map,official);
    registry = [...official, ...maps.filter(map => map.enabled)];
    for (const map of registry) language.register(map.id, map.names);
    render(focus);
  });
  function loadPoster() {
    const scenes = ['kowloon','frimas','canopy','marquee','sandstone','bayou','whiteout','tarmac'];
    const key = 'chokepoint.menu-art.v1';
    const navigation = performance.getEntriesByType('navigation')[0]?.type;
    const query = new URLSearchParams(location.search);
    // A map hands control back to this tab via the directory or the training shortcut.
    const returning = query.has('map') || location.hash === '#home';
    let current;
    try { current = sessionStorage.getItem(key); } catch {}
    if (!scenes.includes(current) || navigation === 'reload' || (!returning && navigation !== 'back_forward')) {
      const previous = read(key).scene || current;
      const choices = scenes.filter(scene => scene !== previous);
      current = choices[Math.floor(Math.random() * choices.length)];
      write(key,{scene:current});
      try { sessionStorage.setItem(key,current); } catch {}
    }
    const image = document.querySelector('.poster img');
    image.addEventListener('error',() => { image.src = 'assets/launcher/vintage-squad.jpg'; },{once:true});
    image.src = 'assets/launcher/backgrounds/'+current+'.webp';
  }
  loadPoster();
  function choiceLabel(map, name, select) {
    const label = document.createElement('label');
    label.className = 'weather-choice';
    const caption = document.createElement('span');
    caption.textContent = name;
    select.setAttribute('aria-label', name + ' · ' + language.name(map.id));
    const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');
    icon.setAttribute('aria-hidden','true');
    const path = document.createElementNS(icon.namespaceURI,'path');
    icon.append(path);
    function describe() {
      const value = select.value;
      label.title = name + ' · ' + select.selectedOptions[0].text;
      label.dataset.value = select.value;
      if (select.dataset.timeFor) {
        path.setAttribute('d','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2');
        label.dataset.hour = select.selectedOptions[0].text.split(' · ').pop();
      } else if (value === 'autumn') {
        path.setAttribute('d','M3 21 16 8M6 18C0 7 10 5 21 3 19 14 17 24 6 18ZM10 14V9m0 5h5');
      } else if (value === 'clear' || value === 'summer' || value === 'heat-wave') {
        path.setAttribute('d','M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2');
      } else if (value === 'rainstorm' || value === 'coastal-rain') {
        path.setAttribute('d','M6 15a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8H6m2 3-1 3m6-3-1 4m6-4-1 3');
      } else if (value === 'winter') {
        path.setAttribute('d','M5 13a4 4 0 0 1 0-8 6 6 0 0 1 12 1 4 4 0 0 1 1 8H5M6 17v1m6 2v1m6-4v1');
      } else if (value === 'snowstorm') {
        path.setAttribute('d','M12 1v22M3 7l18 10M3 17 21 7M9 3l3 3 3-3M9 21l3-3 3 3');
      } else {
        path.setAttribute('d','M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3');
      }
    }
    describe();
    select.addEventListener('change',describe);
    label.append(caption);
    if (!select.dataset.hourFor) label.append(icon);
    label.append(select);
    return label;
  }
  function weatherControl(map, updateLink) {
    const select = document.createElement('select');
    select.dataset.weatherFor = map.id;
    const caldera = map.id === 'caldera';
    select.add(map.coastalWind
      ? new Option(caldera ? text('Vent marin','Maritime wind') : text('Vent côtier','Coastal wind'), 'coastal-wind')
      : new Option(text('Temps clair','Clear skies'), 'clear'));
    const names = {summer:['Été','Summer'],autumn:['Automne','Autumn'],
      'coastal-rain':['Pluie côtière','Coastal rain'], 'heat-wave':['Vague de chaleur','Heat wave'],
      winter:['Hiver · Neige légère','Winter · Light snow'],
      snowstorm:['Tempête de neige','Snowstorm'], sandstorm:['Tempête de sable','Sandstorm'],
      rainstorm:map.coastalWind || ['spillway','line42','beton','ruelle','sugar-shack'].includes(map.id) ? ['Pluie d’orage','Rainstorm'] : ['Orage tropical','Tropical rainstorm']};
    if (caldera) {
      names.summer = ['Vague de chaleur','Heat wave'];
      names.rainstorm = ['Pluie côtière','Coastal rain'];
    }
    if (map.id === 'aurora' || map.id === 'monsoon' || map.id === 'medina') names.rainstorm = ['Tempête tropicale','Tropical storm'];
    for (const layer of weatherLayers(map)) select.add(new Option(text(...names[layer]), layer));
    select.value = weatherFor(map);
    select.onchange = () => {
      write(weatherKey,{...read(weatherKey),[map.id]:select.value});
      updateLink();
    };
    return choiceLabel(map,text('Météo','Weather'),select);
  }
  function timeControls(map, updateLink) {
    const time = mapTime(map.id);
    const select = document.createElement('select');
    const hour = document.createElement('select');
    select.dataset.timeFor = hour.dataset.hourFor = map.id;
    const clock = h => String(h).padStart(2,'0') + ':00';
    for (const moment of moments) {
      const name = text(...moment.names);
      select.add(new Option(moment.hour === undefined ? name : name+' · '+clock(moment.hour), moment.id));
    }
    for (let h=0; h<24; h++) hour.add(new Option(clock(h), String(h)));
    select.value = time.moment.id;
    hour.value = String(time.customHour);
    const hourLabel = choiceLabel(map,text('Heure','Hour'),hour);
    hourLabel.hidden = select.value !== 'custom';
    select.onchange = hour.onchange = () => {
      hourLabel.hidden = select.value !== 'custom';
      write(timeKey,{...read(timeKey),[map.id]:{moment:select.value,customHour:Number(hour.value)}});
      updateLink();
    };
    return [choiceLabel(map,text('Moment de la journée','Time of day'),select),hourLabel];
  }
  function mapControls(map, updateLink) {
    const controls = [];
    if (weatherLayers(map).length) controls.push(weatherControl(map,updateLink));
    if (map.timeOfDay) controls.push(...timeControls(map,updateLink));
    return controls;
  }
  function choices(group) {
    if (group === 'solo') return missions(registry,language.language);
    return registry.flatMap(map => {
      if (group === 'all') return [{map}];
      return map.variants.filter(v => v.group === group && v.id !== 'practice').map(variant => ({map,variant}));
    });
  }
  function route() {
    if (location.hash === '#extras') history.replaceState(history.state,'','#solo');
    const hash = location.hash.slice(1);
    if (pages.includes(hash)) return hash;
    const query = new URLSearchParams(location.search);
    const map = registry.find(item => item.id === query.get('map'));
    const variant = map?.variants.find(item => item.id === query.get('variant')) || map?.variants[0];
    return variant?.group === 'solo' && !isMission(map,variant) ? 'all' : variant?.group || 'home';
  }
  const translated = [...document.querySelectorAll('[data-fr]')].map(node => [node,node.textContent]);
  function localize() {
    document.documentElement.lang = language.language === 'fr' ? 'fr-CA' : 'en';
    for (const [node,en] of translated) node.textContent = text(node.dataset.fr,en);
    $('map-language').value = language.language;
    $('multiplayer').search = '?lang=' + language.language;
    const search = route() === 'solo' ? text('Rechercher une mission','Search missions') : text('Rechercher une carte','Search maps');
    $('map-search').placeholder = search;
    $('map-search').setAttribute('aria-label',search);
    $('close-map').setAttribute('aria-label',text('Fermer','Close'));
    for (const link of document.querySelectorAll('[data-weather-map]')) {
      const url = urlFor(link.href);
      if (link.dataset.weatherMap) {
        const layer = weatherFor(registry.find(map => map.id === link.dataset.weatherMap));
        if (layer !== 'clear') url.searchParams.set('layer',layer);
        else url.searchParams.delete('layer');
        const hour = mapTime(link.dataset.weatherMap).hour;
        if (validHour(hour)) url.searchParams.set('hour',hour);
        else url.searchParams.delete('hour');
      }
      link.href = url;
    }
  }
  function card(url, image, name) {
    const link = document.createElement(url ? 'a' : 'button');
    link.className = 'card';
    if (url) link.href = url;
    const img = document.createElement('img'); img.src = image; img.alt = '';
    const label = document.createElement('strong'); label.textContent = name;
    link.append(img,label);
    return link;
  }
  function drawModes() {
    const quick = choices('solo');
    const maps = new Set(quick.map(({map}) => map.id)).size;
    $('mission-count').textContent = quick.length+' missions · '+maps+text(' cartes · 1 manche',' maps · 1 round');
    $('full-modes').replaceChildren();
    for (const group of Object.keys(descriptions)) {
      const members = choices(group);
      if (!members.length) continue;
      const image = 'assets/launcher/vintage-'+group+'.jpg';
      const link = card('#'+group,image,text(...titles[group]));
      const summary = document.createElement('p'); summary.textContent = text(...descriptions[group]);
      const count = new Set(members.map(({map}) => map.id)).size;
      const meta = document.createElement('small');
      meta.textContent = text('1 à 5 par équipe · '+count+(count === 1 ? ' carte' : ' cartes'),'1–5 per team · '+count+(count === 1 ? ' map' : ' maps'));
      link.append(summary,meta); $('full-modes').append(link);
    }
  }
  function thumbnail(map,variant) {
    return variant?.vintageImage || (variant?.group === 'solo' && variant.image) || map.vintageImage || map.image;
  }
  function activityName(variant) {
    if (variant.group !== 'solo') {
      const label=text(...titles[variant.group]);
      return variant.names?.[language.language] ? label+' · '+variant.names[language.language] : label;
    }
    return variant.names?.[language.language] || text('Mission solo','Solo mission');
  }
  function showMap(map,cover) {
    $('map-name').textContent = language.name(map.id);
    $('map-photo').src = cover;
    const variants = map.variants;
    const links = variants.map(variant => {
      const link = document.createElement('a');
      link.dataset.map = map.id;
      link.dataset.variant = variant.id;
      const name = activityName(variant);
      link.textContent = isMission(map,variant)
        ? name+' · '+CPIdentity.name(variant.side)+text(' · 1 manche',' · 1 round') : name;
      return link;
    });
    const refresh = () => links.forEach((link,i) => { link.href = mapURL(map,variants[i]); });
    refresh();
    $('map-settings').replaceChildren(...mapControls(map,refresh));
    $('map-activities').replaceChildren(...links);
    $('map-dialog').showModal();
    $('map-dialog').scrollTop = 0;
  }
  function searchKey(value) {
    return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  }
  function filterMaps() {
    const query = searchKey($('map-search').value);
    let count = 0;
    for (const tile of $('maps').children) {
      tile.hidden = !tile.dataset.search.includes(query);
      if (!tile.hidden) count++;
    }
    const solo = route() === 'solo';
    $('random-mission').disabled = !count;
    const unit = solo ? 'mission' : text('carte','map');
    $('map-count').value = count+' '+unit+(count===1 ? '' : 's');
    $('no-maps').hidden = !registry.length || count > 0;
  }
  function drawMaps(group) {
    $('maps').replaceChildren();
    const cardsByMap = new Map();
    const all = group === 'all';
    const quick = group === 'solo';
    const items = choices(group);
    if (!quick) {
      const collator = new Intl.Collator(language.language);
      items.sort((a,b) => collator.compare(language.name(a.map.id),language.name(b.map.id)));
    }
    for (const {map,variant} of items) {
      const name = language.name(map.id);
      const mission = variant?.names?.[language.language];
      const cover = thumbnail(map,variant);
      const link = card(all ? null : mapURL(map,variant),cover,quick ? mission : name);
      const terms = [map.names.en,map.names.fr];
      if (mission) terms.push(variant.names.en,variant.names.fr);
      link.dataset.map = map.id;
      if (all) {
        link.setAttribute('aria-haspopup','dialog');
        link.onclick = () => showMap(map,cover);
      } else link.dataset.variant = variant.id;
      if (quick) {
        const place = document.createElement('span');
        place.className = 'mission-map';
        place.textContent = name;
        link.querySelector('strong').before(place);
        const role = document.createElement('span');
        role.className = 'mission-role';
        role.textContent = CPIdentity.name(variant.side)+' · '+text(...titles[variant.objective]);
        const assignment = document.createElement('p');
        assignment.textContent = variant.summary[language.language];
        link.append(role,assignment);
        terms.push(CPIdentity.name(variant.side),...titles[variant.objective]);
      } else if (mission) {
        const subtitle = document.createElement('span');
        subtitle.className = 'mission';
        const marker = document.createElement('i');
        marker.textContent = ' · ';
        subtitle.append(marker,mission);
        link.querySelector('strong').append(subtitle);
      }
      const tile = document.createElement('div');
      tile.className = 'map-tile';
      if (map.mod) {
        const origin = document.createElement('span');
        origin.className = 'map-origin';
        origin.textContent = text('Locale', 'Local');
        link.append(origin);
      }
      tile.dataset.search = terms.map(searchKey).join(' ');
      tile.append(link);
      if (!all && (weatherLayers(map).length || map.timeOfDay)) {
        const settings = document.createElement('div');
        settings.className = 'conditions';
        tile.append(settings);
        if (!cardsByMap.has(map.id)) cardsByMap.set(map.id, []);
        const siblings = cardsByMap.get(map.id);
        function refresh() {
          link.href = mapURL(map,variant);
          settings.replaceChildren(...mapControls(map, () => {
            link.href = mapURL(map,variant);
            // Missions on the same map share environmental preferences.
            for (const other of siblings) if (other !== refresh) other();
          }));
        }
        siblings.push(refresh);
        refresh();
      }
      $('maps').append(tile);
    }
    filterMaps();
  }
  function withLineup(url,lineup,scrimmage) {
    if (scrimmage && url.searchParams.get('map')==='proving-grounds') url.searchParams.set('scrimmage','1');
    if (!lineup) return url;
    for (const team of ['OPS','MRC']) {
      const n = lineup[team];
      if (Number.isInteger(n) && n>=1 && n<5) url.searchParams.set(team.toLowerCase(),n);
    }
    if (['auto','manual'].includes(lineup.takeover)) url.searchParams.set('takeover',lineup.takeover);
    return url;
  }
  function recordingRow(meta) {
    // Imported data can select a registered round, never supply a link or image.
    const candidate = registry.find(m => CPGameplayFormat.sameMap(m,meta));
    const scrimmage = candidate?.id==='proving-grounds' && meta.variant==='practice' && meta.mode==='defusal';
    const variant = candidate?.variants.find(v => CZMatchRules.supported(meta.mode) &&
      v.id === meta.variant && (scrimmage || (v.objective || v.id) === meta.mode));
    const map = variant && candidate;
    const row = document.createElement('li');
    const botData = meta.kind === 'bots';
    row.dataset.recordingId = meta.id;
    row.dataset.kind = botData ? 'bots' : 'human';
    if (map) {
      const img = document.createElement('img');
      img.src = thumbnail(map,variant);
      img.alt = '';
      img.loading = 'lazy';
      row.append(img);
    }
    const info = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = map ? language.name(map.id) : text('Carte indisponible','Map unavailable');
    const mode = variant?.group === 'solo' && !scrimmage ? activityName(variant) : map ? text(...titles[meta.mode]) : meta.map;
    const side = meta.vip ? 'VIP' : meta.team === 'OPS' ? 'Spec-Ops' : 'Mercs';
    const round = text('Manche','Round')+'\u00a0'+meta.round;
    const details = document.createElement('p');
    if (botData) {
      const count = meta.botCount + (meta.botCount === 1 ? ' bot' : ' bots');
      const controller = meta.bots === 'tactical' ? text('Tactique','Tactical') : text('Standard','Standard');
      details.textContent = [mode,count,controller,round].join(' · ');
    } else {
      const lineup = meta.teamSizes ? meta.teamSizes.OPS+'v'+meta.teamSizes.MRC : null;
      const seat = meta.takeover ? text('Relève','Takeover') : null;
      details.textContent = [mode,side,lineup,round,seat].filter(Boolean).join(' · ');
    }
    const when = document.createElement('small');
    const date = new Date(meta.createdAt).toLocaleString(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short'});
    const seconds = Math.round(meta.duration);
    const duration = meta.duration < 1 ? '< 1 s' : Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    when.textContent = date+' · '+duration;
    if (!meta.complete) {
      const partial = document.createElement('em');
      partial.textContent = text(' · Incomplet',' · Partial');
      when.append(partial);
    }
    info.append(name,details,when);
    const actions = document.createElement('div');
    actions.className = 'recording-actions';
    if (map && !botData && meta.style === 'vintage') {
      const watch = document.createElement('a');
      const url = mapURL(map,variant,meta.rules,meta.layer || 'clear',meta.hour ?? null);
      withLineup(url,meta.teamSizes,scrimmage);
      if (['classic','tactical'].includes(meta.bots)) url.searchParams.set('bots',meta.bots);
      watch.href = urlFor(url,{playback:meta.id,seed:meta.seed,team:meta.vip ? 'vip' : meta.team,mode:meta.mode});
      watch.dataset.action = 'watch';
      watch.textContent = text('Visionner','Watch');
      actions.append(watch);
    }
    const save = document.createElement('button');
    save.dataset.action = 'export';
    save.textContent = text('Exporter','Export');
    save.onclick = async () => {
      save.disabled = true;
      $('recording-status').textContent = '';
      try {
        const file = await CPGameplayStore.exportFile(meta.id);
        const download = document.createElement('a');
        download.href = URL.createObjectURL(file);
        const prefix = botData ? 'chokepoint-bots-' : 'chokepoint-';
        download.download = prefix+meta.map+'-'+meta.id+'.json'+(file.type === 'application/gzip' ? '.gz' : '');
        download.click();
        setTimeout(() => URL.revokeObjectURL(download.href),30000);
      } catch {
        $('recording-status').textContent = text('Impossible d’exporter cette manche.','Could not export this round.');
      } finally { save.disabled = false; }
    };
    const remove = document.createElement('button');
    remove.dataset.action = 'delete';
    remove.textContent = text('Supprimer','Delete');
    remove.onclick = async () => {
      if (!confirm(text('Supprimer cet enregistrement?','Delete this recording?')+'\n'+name.textContent+' · '+details.textContent+' · '+date)) return;
      remove.disabled = true;
      try {
        await CPGameplayStore.remove(meta.id);
        await drawRecordings();
      } catch {
        $('recording-status').textContent = text('Impossible de supprimer cette manche.','Could not delete this round.');
        remove.disabled = false;
      }
    };
    actions.append(save,remove);
    row.append(info,actions);
    return row;
  }
  async function drawRecordings(imported) {
    const status = $('recording-status');
    const list = $('recording-list');
    status.textContent = text('Chargement…','Loading…');
    list.replaceChildren();
    try {
      const rounds = await CPGameplayStore.list();
      list.replaceChildren(...rounds.map(recordingRow));
      status.textContent = rounds.length ? '' : text('Aucune manche enregistrée.','No rounds saved yet.');
      if (imported) {
        status.textContent = text('Manche importée.','Round imported.');
        const row = [...list.children].find(node => node.dataset.recordingId === imported.id);
        row?.querySelector('[data-action]')?.focus();
      }
    } catch {
      status.textContent = text('Impossible d’ouvrir les enregistrements dans ce navigateur.','Could not open recordings in this browser.');
    }
  }
  function readBotPolicy() {
    let saved;
    try { saved = localStorage.getItem(botPolicyKey); } catch { /* Use the default. */ }
    $('bot-policy').value = saved === 'scripted' ? 'scripted' : 'ml';
  }
  function readRecordingPreferences() {
    for (const [id,key] of Object.entries(recordingKeys)) {
      try { $(id).checked = localStorage.getItem(key) === '1'; }
      catch { $(id).checked = false; }
    }
  }
  function readAnalyticsPreference() {
    const analytics = window.CPSoloAnalytics;
    if (!analytics) return;
    $('analytics-options').hidden = false;
    $('analytics-unavailable').hidden = analytics.available;
    $('analytics-help').hidden = $('analytics-privacy').hidden = !analytics.available;
    $('share-analytics').setAttribute('aria-describedby',analytics.available
      ? 'analytics-help analytics-privacy' : 'analytics-unavailable');
    $('share-analytics').disabled = !analytics.available;
    $('share-analytics').checked = analytics.consent;
  }
  function readSettings() {
    const saved = read(settingsKey);
    readBotPolicy();
    readRecordingPreferences();
    readAnalyticsPreference();
    for (const [key, fallback] of Object.entries(defaults)) {
      const node = $(key);
      if (key === 'invertY') node.checked = saved[key] === true;
      else if (key === 'quality') node.value = [...node.options].some(o => o.value === saved[key]) ? saved[key] : fallback;
      else {
        node.value = Number.isFinite(saved[key]) ? saved[key] : fallback;
        const value = Number(node.value);
        node.nextElementSibling.value = key === 'volume' ? Math.round(value*100)+'%' : key === 'sens' ? value.toFixed(2)+'×' : value+'°';
      }
    }
    audio.setVolume(Number($('volume').value));
  }
  const missionKey = 'chokepoint.mission-browser.v1';
  function rememberMissions(link) {
    const state = {map:link?.dataset.map,variant:link?.dataset.variant,search:$('map-search').value,
      scroll:window.scrollY,width:innerWidth,height:innerHeight};
    history.replaceState({...history.state,missions:state},'',location.href);
    try { sessionStorage.setItem(missionKey,JSON.stringify(state)); } catch {}
    return state;
  }
  function previousMissions(map,variant) {
    if (history.state?.missions) return history.state.missions;
    if (map && variant) {
      try {
        const state = JSON.parse(sessionStorage.getItem(missionKey));
        if (state?.map === map && state.variant === variant) return state;
      } catch {}
    }
  }
  function render(focus=true) {
    localize(); readSettings();
    const page = route();
    const query = new URLSearchParams(location.search);
    const map = history.state?.map || query.get('map');
    const variant = history.state?.variant || query.get('variant');
    const previous = focus && page === 'solo' && previousMissions(map,variant);
    if ($('map-dialog').open) $('map-dialog').close();
    if (document.body.dataset.page !== page) $('map-search').value = '';
    if (previous) $('map-search').value = previous.search;
    document.body.dataset.page = page;
    if (page === 'options') import('./engine/combat/slots.js').then(({mountSwitchSettings}) => {
      const host = $('switch-options');
      host.replaceChildren();
      mountSwitchSettings(host);
    });
    const home = page === 'home';
    document.body.classList.toggle('inner',!home);
    $('home').hidden = !home; $('interior').hidden = home;
    const group = ['all','defusal','hostage','vip','solo'].includes(page);
    document.body.classList.toggle('gallery',group);
    $('mode-actions').hidden = page !== 'modes';
    $('all-link').hidden = page === 'all';
    $('random-mission').hidden = page !== 'solo';
    $('map-bar').hidden = $('map-filters').hidden = !group || !registry.length;
    $('no-maps').hidden = true;
    for (const id of ['modes','maps','mods','options','career','recordings']) $(id).hidden = id !== (group ? 'maps' : page);
    $('status').replaceChildren();
    const last = read(lastKey);
    const replayMap = registry.find(item => item.id === last.map && (item.hash === last.mapHash ||
      (!item.mod && item.legacyBuild && !last.mapHash)));
    const replayVariant = replayMap?.variants.find(item => item.id === last.variant);
    const replay = replayMap && replayVariant ? {map:replayMap,variant:replayVariant} : null;
    $('replay').hidden = !replay;
    if (replay) {
      $('replay').href = withLineup(mapURL(replay.map,replay.variant,last.rules,last.layer || 'clear',last.hour ?? null),last.lineup,last.scrimmage);
      $('replay').textContent = isMission(replay.map,replay.variant)
        ? text('Rejouer · ','Replay · ')+activityName(replay.variant)
        : text('Rejouer sur ','Replay on ')+language.name(last.map);
    }
    if (!home) {
      $('heading').textContent = text(...titles[page]);
      $('back').href = '#'+({all:history.state?.from,defusal:'modes',hostage:'modes',vip:'modes',solo:'modes',recordings:'options'}[page] || 'home');
    }
    const supportsRules = CZMatchRules.supported(page);
    $('match-rules').hidden = !supportsRules;
    if (supportsRules) {
      const name = CZMatchRules.selected(page);
      const rules = CZMatchRules.settings(page, name);
      $('rules').value = name;
      const seconds = Math.round(rules.mp_roundtime * 60);
      const duration = Math.floor(seconds / 60) + ' min' + (seconds % 60 ? ' ' + seconds % 60 + ' s' : '');
      $('rules-summary').textContent = text('Manche de ', 'Round length · ') + duration
        + (page === 'defusal' ? ' · C4 ' + rules.mp_c4timer + ' s' : '');
    }
    const needsRegistry = group || page === 'mods' || page === 'modes' || page === 'recordings';
    if (needsRegistry && !registry.length) {
      $(group ? 'maps' : page).hidden = true;
      $('status').textContent = failed ? '' : text('Chargement des cartes…','Loading maps…');
    }
    if (page === 'modes' && registry.length) drawModes();
    if (group) drawMaps(page);
    if (page === 'mods') library.render();
    if (page === 'career') CPCombatUI.showCareer($('career'));
    if (page === 'recordings' && registry.length) drawRecordings();
    if (failed) {
      const retry = document.createElement('button');
      retry.textContent = text('Réessayer','Retry'); retry.onclick = load;
      $('status').append(text('Cartes indisponibles. ','Maps unavailable. '),retry);
    }
    if (focus) {
      const target = previous || {map,variant};
      const selected = group && [...$('maps').querySelectorAll('[data-map]')]
        .find(link => link.dataset.map === target.map &&
          (page==='all' || !target.variant || link.dataset.variant === target.variant));
      if (selected && selected.parentElement.hidden) {
        $('map-search').value = '';
        filterMaps();
      }
      (selected || (home ? $('play') : $('heading'))).focus({preventScroll:true});
      const sameSize = previous && previous.width === innerWidth && previous.height === innerHeight;
      window.scrollTo(0,sameSize ? previous.scroll : 0);
      if (selected) selected.scrollIntoView({block:'nearest'});
    }
  }
  $('map-search').oninput = filterMaps;
  $('random-mission').onclick = () => {
    const visible = [...$('maps').querySelectorAll('.map-tile:not([hidden]) a[data-variant]')];
    const last = read(lastKey);
    const choices = visible.length > 1 ? visible.filter(a => a.dataset.variant !== last.variant || a.dataset.map !== last.map) : visible;
    choices[Math.floor(Math.random()*choices.length)]?.click();
  };
  $('clear-filters').onclick = () => {
    $('map-search').value = '';
    filterMaps();
    $('map-search').focus();
  };
  $('map-dialog').onclick = event => {
    if (event.target === $('map-dialog')) $('map-dialog').close();
  };
  $('map-dialog').onclose = () => {
    if ($('map-dialog').open) return;
    $('map-settings').replaceChildren();
    $('map-activities').replaceChildren();
  };
  function finishIntro() { document.body.classList.remove('intro'); }
  if (!location.hash && !location.search && !read('chokepoint.intro.v1').seen && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.body.classList.add('intro');
    setTimeout(finishIntro,2700);
    addEventListener('pointerdown',finishIntro,{once:true});
    addEventListener('keydown',finishIntro,{once:true});
  }
  write('chokepoint.intro.v1',{seen:true});
  $('bot-policy').onchange = () => {
    try {
      localStorage.setItem(botPolicyKey,$('bot-policy').value);
      $('status').textContent = '';
    } catch {
      readBotPolicy();
      $('status').textContent = text('Impossible de sauvegarder le mode de contrôle des bots dans ce navigateur.','Could not save the bot control setting in this browser.');
    }
  };
  for (const [id,key] of Object.entries(recordingKeys)) $(id).onchange = () => {
    try {
      localStorage.setItem(key,$(id).checked ? '1' : '0');
      $('status').textContent = '';
    } catch {
      readRecordingPreferences();
      $('status').textContent = text('Impossible de sauvegarder votre choix dans ce navigateur.','Could not save your recording preference in this browser.');
    }
  };
  $('share-analytics').onchange = event => {
    const saved = window.CPSoloAnalytics.setConsent(event.target.checked);
    readAnalyticsPreference();
    $('analytics-status').textContent = saved ? '' : text(
      'Impossible de sauvegarder votre choix. Vérifiez les paramètres de stockage de ce site.',
      'Could not save this preference. Check your browser’s storage settings for this site.');
  };
  addEventListener('cp:analytics-consent', readAnalyticsPreference);
  addEventListener('pageshow', readAnalyticsPreference);
  $('import-recording').onclick = () => $('recording-import').click();
  $('recording-import').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    $('import-recording').disabled = true;
    $('recording-status').textContent = text('Importation…','Importing…');
    try {
      const meta = await CPGameplayStore.importFile(file);
      if (route() === 'recordings') await drawRecordings(meta);
    } catch (error) {
      $('recording-status').textContent = error instanceof RangeError
        ? text('L’enregistrement décompressé dépasse la limite de 192 Mio.','This recording exceeds the 192 MiB uncompressed limit.')
        : text('Importation impossible. Vérifiez le fichier et l’espace libre dans votre navigateur.','Could not import this recording. Check the file and available browser storage.');
    } finally { $('import-recording').disabled = false; }
  };
  $('rules').onchange = () => {
    CZMatchRules.choose(route(), $('rules').value);
    render(false);
  };
  for (const key of Object.keys(defaults)) $(key).oninput = () => {
    const node = $(key);
    const value = key === 'invertY' ? node.checked : key === 'quality' ? node.value : Number(node.value);
    write(settingsKey,{...read(settingsKey),[key]:value}); readSettings();
  };
  $('map-language').onchange = () => language.choose($('map-language').value);
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.hash && link.pathname === location.pathname && pages.includes(link.hash.slice(1))) {
      event.preventDefault();
      if (location.href !== link.href) {
        let state = null;
        if (link.hash === '#all') {
          state = {from:route()};
          if (state.from === 'solo') state.missions = rememberMissions();
        } else if (link.hash === '#solo' && route() === 'all') {
          state = {missions:history.state?.missions};
        }
        history.pushState(state,'',link.href);
      }
      render();
      return;
    }
    if (link.dataset.map) {
      if (route() === 'solo') rememberMissions(link);
      else history.replaceState({...history.state,map:link.dataset.map,variant:link.dataset.variant},'',location.href);
    }
    const url = new URL(link.href);
    if (url.pathname !== location.pathname && url.origin === location.origin) {
      event.preventDefault();
      // With no menu music the redirect is immediate. Don't load the art twice.
      if (audio.audible) {
        const selected = registry.find(map => map.id === url.searchParams.get('map'));
        const variant = selected?.variants.find(v => v.id === url.searchParams.get('variant'));
        try { if (variant) window.CPCrossing?.depart(selected.id, variant, url.searchParams); }
        catch (error) { console.warn('Map preview unavailable', error); }
      }
      audio.leaveMenu(() => location.assign(url));
    }
  });
  $('maps').onkeydown = event => {
    const links = [...$('maps').querySelectorAll('.map-tile:not([hidden]) [data-map]')], i = links.indexOf(document.activeElement);
    const columns = getComputedStyle($('maps')).gridTemplateColumns.split(' ').length;
    const offset = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
    if (i >= 0 && offset !== undefined) {
      event.preventDefault(); links[((i+offset)%links.length+links.length)%links.length].focus();
    }
  };
  addEventListener('storage', event => {
    if (!event.key || event.key === botPolicyKey) readBotPolicy();
    if (!event.key || Object.values(recordingKeys).includes(event.key)) readRecordingPreferences();
    if (route() === 'career' && (!event.key || event.key.startsWith(CPCombatUI.careerPrefix))) CPCombatUI.showCareer($('career'));
  });
  addEventListener('maplanguagechange',() => render(false));
  addEventListener('popstate',() => render());
  addEventListener('hashchange',() => { if (document.body.dataset.page !== route()) render(); });
  addEventListener('pageshow',event => { if (event.persisted) library.refresh(); });
  addEventListener('keydown',event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]') && route() !== 'home' && !['SELECT','INPUT'].includes(event.target.tagName)) $('back').click();
  });
  async function load() {
    try {
      const response = await fetch('registry.json');
      if (!response.ok) throw Error('Registry unavailable');
      const entries = await response.json();
      for (const map of entries) {
        urlFor(map.image);
        for (const variant of map.variants) {
          if (variant.vintageImage) urlFor(variant.vintageImage);
        }
      }
      official = entries; failed = false;
      await library.refresh(true);
      return;
    } catch { failed = true; }
    render();
  }
  render(); load();
})();
