(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const terms = [...document.querySelectorAll('[data-fr]')].map(el => [el,el.textContent]);
  const labels = [...document.querySelectorAll('[data-label-fr]')].map(el => [el,el.getAttribute('aria-label')]);
  let fr = navigator.language.startsWith('fr'), days = 7, view = 'maps';
  let report, filtered, request, liveRequest, liveTimer, status = 'loading', sortKey, ascending;
  const audienceFields = ['uniqueVisitors','returningVisitors','visits','uniquePlayers'];
  const roles = ['livePlayers','liveSpectators','liveInMenu'];
  const liveFields = ['liveGames',...roles];
  const entryLabels = {
    entered:['Menus loaded','Menus chargés'], played:['Played','Ont joué'], spectated:['Spectated','Ont regardé'],
    pending:['Pending','En attente'], left:['Left before start','Départs avant le début'], timedOut:['Signal lost','Signal perdu']
  };
  const entryFields = Object.keys(entryLabels);
  const buckets = {outcomes:'mode',bots:'policy'};
  const t = (en,french) => fr ? french : en;
  const node = (tag,value,cls) => {
    const el = document.createElement(tag);
    if (value != null) el.textContent = value;
    if (cls) el.className = cls;
    return el;
  };
  function svg(tag,attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  }
  const graphics = () => svg('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'});
  const locale = () => t('en-CA','fr-CA');
  const number = n => n.toLocaleString(locale(),{maximumFractionDigits:1});
  const date = (value,format={day:'numeric',month:'short'}) =>
    new Intl.DateTimeFormat(locale(),{timeZone:'UTC',...format}).format(new Date(value));
  function time(seconds) {
    if (seconds < 60) return number(seconds)+' s';
    if (seconds < 3600) return number(Math.floor(seconds/60))+' min';
    return number(Math.floor(seconds/3600))+' h '+String(Math.floor(seconds/60)%60).padStart(2,'0');
  }
  const dayMs = 86400000, minReports = 5, minShots = 20;
  const modes = {
    defusal:['Bomb defusal','Désamorçage'], hostage:['Hostage rescue','Sauvetage'],
    vip:['VIP escort','Escorte VIP'], practice:['Practice','Entraînement']
  };
  const teams = {OPS:['Spec-Ops','Forces spéciales'], MRC:['Mercs','Mercenaires'], practice:modes.practice};
  const policies = {scripted:['Scripted','Par scripts'],ml:['V3-B','V3-B'],mixed:['Mixed','Mixtes'],none:['No bots','Sans bots']};
  const handoffs = {off:['Off','Désactivée'],manual:['Manual','Manuelle'],auto:['Automatic','Automatique']};
  const fields = ['reports','first','completed','won','seconds','deaths','takeovers','plants','defuses','rescues',
    'vipEscapes','drills','stalledMs','routeFailures','fps','fpsSamples','stalls'];
  const gearFields = ['shots','hits','kills','headshots','damage','buys'];
  const inventory = {...globalThis.CPItemAtlas?.labels,c4:['C4','C4'],flare:['Flare','Fusée'],
    primammo:['Primary ammo','Munitions principales'],secammo:['Secondary ammo','Munitions secondaires']};
  const maps = new Map();
  const name = (field,id) => {
    if (field === 'map') return maps.get(id)?.names[fr ? 'fr' : 'en'] || id;
    if (field === 'squad') return id;
    if (field === 'variant') {
      const [map,variant] = id.split('/');
      const item = maps.get(map)?.variants.find(v=>v.id===variant);
      const title = variant === 'scrimmage' ? t('Retake Pit','Fosse de reprise') :
        item?.names?.[fr ? 'fr' : 'en'] || modes[variant]?.[+fr] || item?.label || variant;
      return name('map',map)+' · '+title;
    }
    const values = {mode:modes,team:teams,policy:policies,takeover:handoffs,weapon:inventory}[field];
    return values[id]?.[+fr] || t('Other','Autre');
  };

  // Keep the same allowlist for rendering and JSON downloads. Never pass
  // through response metadata, unrecognized fields or raw error messages.
  function counts(row,keys,required=false) {
    const result = {};
    for (const key of keys) {
      const n = required ? row[key] : row[key] ?? 0;
      if (!Number.isSafeInteger(n) || n < 0) throw Error('counts');
      result[key] = n;
    }
    return result;
  }
  function safeLive(data,asOf) {
    const totals = counts(data,liveFields,true), seen = new Set();
    const sums = Object.fromEntries(liveFields.map(key=>[key,0]));
    if (!Array.isArray(data.liveMaps) || data.liveMaps.length>maps.size+1) throw Error('maps');
    const liveMaps = data.liveMaps.map(row=>{
      const {map} = row, values = counts(row,liveFields,true);
      // Each page has one role. A browser can have several pages in the same role.
      const browsers = values.livePlayers+values.liveSpectators+values.liveInMenu;
      if ((map!==null && !maps.has(map)) || seen.has(map) || !browsers ||
          browsers>values.liveGames || roles.some(key=>values[key]>totals[key])) throw Error('map');
      seen.add(map);
      for (const key of liveFields) sums[key] += values[key];
      return {map,...values};
    });
    if (sums.liveGames!==totals.liveGames || roles.some(key=>totals[key]>sums[key]))
      throw Error('games');
    return {asOf,...totals,liveMaps};
  }
  function safeEntries(rows) {
    if (!Array.isArray(rows) || rows.length>maps.size) throw Error('entries');
    const seen = new Set();
    return rows.map(row=>{
      const {map} = row, values = counts(row,entryFields,true);
      const {entered,played,spectated,pending,left,timedOut} = values;
      if (!maps.has(map) || seen.has(map) || !entered ||
          entered!==played+spectated+pending+left+timedOut) throw Error('entry');
      seen.add(map);
      return {map,...values};
    });
  }
  function safeRow(row,calendar) {
    const {day,map,variant,mode,team,policy,takeover,ops,mrc} = row;
    const practice = mode === 'practice', size = n => Number.isInteger(n) && (practice ? n===0 : n>=1 && n<=5);
    if (!calendar.includes(day) || !maps.has(map) ||
        !(maps.get(map).variants.some(v=>v.id===variant) || map==='proving-grounds' && variant==='scrimmage') ||
        ![mode,team,policy,takeover].every(v=>typeof v==='string') ||
        !Object.hasOwn(modes,mode) || !Object.hasOwn(teams,team) || !Object.hasOwn(policies,policy) ||
        !Object.hasOwn(handoffs,takeover) || !size(ops) || !size(mrc)) throw Error('dimensions');
    const weapons = (row.weapons || []).map(w=>({
      id:typeof w.id==='string' && Object.hasOwn(inventory,w.id) ? w.id : 'other', ...counts(w,gearFields)
    }));
    return {day,map,variant,mode,team,policy,takeover,ops,mrc,...counts(row,fields),weapons};
  }
  async function json(path,signal) {
    const response = await fetch(path,{signal,cache:'no-store',credentials:'same-origin',mode:'same-origin',redirect:'error'});
    if (response.status===401 || response.status===403) throw Error('restricted');
    if (!response.ok) throw Error('unavailable');
    return response.json();
  }
  let lastMapList, lastEntries;
  function displayEntries() {
    const rows = report?.mapEntries;
    const signature = JSON.stringify([fr,days,rows]);
    if (signature===lastEntries) return;
    lastEntries = signature;
    const list = $('#map-entry-list'), totals = $('#map-entry-totals');
    list.replaceChildren();
    totals.replaceChildren();
    $('#map-entries').hidden = !rows;
    if (!rows) return;
    $('#map-entry-period').textContent = $('.periods [aria-pressed=true]').textContent;
    $('#map-entry-breakdown').hidden = !rows.length;
    const metrics = row => entryFields.map(key=>{
      const pair = node('div');
      pair.append(node('dt',t(...entryLabels[key])),node('dd',number(row[key])));
      return pair;
    });
    const sums = Object.fromEntries(entryFields.map(key=>[key,0]));
    for (const row of rows) {
      for (const key of entryFields) sums[key] += row[key];
      const item = node('li'), stats = node('dl');
      stats.append(...metrics(row));
      item.append(node('h3',name('map',row.map)),stats);
      list.append(item);
    }
    totals.append(...metrics(sums));
  }
  function displayLive(waiting=false) {
    displayEntries();
    const live = report?.live;
    $('#live').classList.toggle('current',!!live);
    $('#live-time').textContent = live ? live.asOf.slice(11,19)+' UTC' :
      waiting ? t('Updating…','Actualisation…') : t('Update unavailable','Données indisponibles');
    for (const field of liveFields) $('#'+field).textContent = live ? number(live[field]) : '—';
    const list = $('#live-map-list');
    $('#live-maps').hidden = !live;
    const signature = JSON.stringify([fr,live?.liveMaps]);
    if (signature===lastMapList) return;
    lastMapList = signature;
    list.replaceChildren();
    $('#live-maps-status').textContent = !live ? '' : live.liveGames
      ? t('Refreshes every 15 seconds','Actualisation toutes les 15 secondes')
      : t('No games in progress','Aucune partie en cours');
    for (const {map,liveGames,livePlayers,liveSpectators,liveInMenu} of live?.liveMaps || []) {
      const item = node('li'), info = node('div'), line = node('p');
      appendThumbnail(item,map);
      info.append(node('strong',map ? name('map',map) : t('Unknown map','Carte inconnue')));
      const players = livePlayers===1 ? t('player','joueur') : t('players','joueurs');
      const spectators = liveSpectators===1 ? t('spectator','spectateur') : t('spectators','spectateurs');
      const games = liveGames===1 ? t('game','partie') : t('games','parties');
      if (livePlayers) line.append(node('b',number(livePlayers)+' '+players),' · ');
      if (liveSpectators) line.append(node('b',number(liveSpectators)+' '+spectators),' · ');
      if (liveInMenu) line.append(node('b',number(liveInMenu)+t(' in menu',' au menu')),' · ');
      line.append(node('span',number(liveGames)+' '+games));
      info.append(line);
      item.append(info);
      list.append(item);
    }
  }
  function stopLive() {
    clearTimeout(liveTimer);
    liveRequest?.abort();
  }
  function scheduleLive() {
    if (report && !document.hidden) liveTimer = setTimeout(refreshLive,15000);
  }
  async function refreshLive() {
    const {signal} = liveRequest = new AbortController();
    try {
      const data = await json('/api/admin/analytics/live?days='+days,AbortSignal.any([signal,AbortSignal.timeout(10000)]));
      if (signal.aborted) return;
      if (typeof data.asOf!=='string') throw Error('date');
      report.live = safeLive(data,new Date(data.asOf).toISOString());
      report.mapEntries = safeEntries(data.mapEntries);
    } catch (error) {
      if (signal.aborted) return;
      if (error.message==='restricted') {
        report = filtered = null;
        status = 'restricted';
        render();
        return;
      }
      report.live = report.mapEntries = null;
    }
    displayLive();
    scheduleLive();
  }
  document.addEventListener('visibilitychange',()=>{
    stopLive();
    if (!report) return;
    report.live = report.mapEntries = null;
    displayLive(true);
    if (!document.hidden) refreshLive();
  });
  async function load() {
    request?.abort();
    stopLive();
    const {signal} = request = new AbortController();
    report = filtered = null;
    status = 'loading';
    render();
    try {
      const seen = new Set(), rows = [];
      let calendar,asOf,after,audience,live,mapEntries;
      do {
        if (seen.size >= 50) throw Error('large');
        const page = await json('/api/admin/analytics?days='+days+(after ? '&after='+after : ''),signal);
        if (page.days!==days || !Array.isArray(page.rows) || typeof page.asOf!=='string') throw Error('format');
        // Live games can appear on a later poll even without round reports.
        if (!maps.size) {
          const registry = await json('/registry.json',signal);
          // Reports and menu entries can outlive a map for 30 days. Keep
          // its name and valid variants here only, outside the game catalog.
          maps.set('furnace',{names:{en:'Furnace',fr:'Fournaise'},variants:[{id:'defusal'}]});
          for (const map of registry) maps.set(map.id,map);
        }
        const stamp = new Date(page.asOf).toISOString();
        if (!asOf) {
          asOf = stamp;
          audience = counts(page.audience,audienceFields,true);
          live = safeLive(page.audience,asOf);
          mapEntries = safeEntries(page.mapEntries);
          const last = Date.parse(stamp.slice(0,10));
          calendar = Array.from({length:days},(_,i)=>new Date(last-(days-1-i)*dayMs).toISOString().slice(0,10));
        }
        if (stamp.slice(0,10)!==calendar.at(-1)) throw Error('date');
        for (const row of page.rows) rows.push(safeRow(row,calendar));
        after = page.next;
        if (after!=null) {
          if (!Number.isSafeInteger(after) || after<=0 || seen.has(after)) throw Error('cursor');
          seen.add(after);
        }
      } while (after!=null);
      if (signal.aborted) return;
      report = {asOf,calendar,rows,audience,live,mapEntries};
      status = rows.length ? '' : 'empty';
      scheduleLive();
    } catch (error) {
      if (signal.aborted) return;
      status = ['restricted','large'].includes(error.message) ? error.message : 'unavailable';
    }
    render();
  }
  function download() {
    if (!report || $('#export').disabled) return;
    const {asOf,audience,live,mapEntries} = report;
    const data = JSON.stringify({days,asOf,audience,live,mapEntries,rows:filtered || []});
    const url = URL.createObjectURL(new Blob([data],{type:'application/json'}));
    const link = node('a');
    link.download = 'chokepoint-solo-'+report.calendar.at(-1)+'-'+days+'d.json';
    link.href = url;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function totals(rows,gear=false) {
    const result = {rounds:0};
    for (const row of rows) {
      for (const key of gear ? gearFields : fields) result[key] = (result[key] || 0)+row[key];
      if (!gear && row.mode!=='practice') result.rounds += row.completed;
    }
    const rate = (n,d,min=minReports) => d>=min ? n*100/d : null;
    result.win = rate(result.won,result.rounds);
    result.finish = rate(result.completed,result.reports);
    result.accuracy = rate(result.hits,result.shots,minShots);
    result.mean = result.fpsSamples>=minReports ? result.fps/result.fpsSamples : null;
    result.gaps = result.fpsSamples>=minReports && result.seconds>0 ? result.stalls*60/result.seconds : null;
    return result;
  }
  function groups(rows,key) {
    const result = new Map();
    for (const row of rows) {
      const id = key==='variant' ? row.map+'/'+row.variant : key==='squad' ? row.ops+' v '+row.mrc :
        key==='weapon' ? row.id : row[key];
      if (!result.has(id)) result.set(id,[]);
      result.get(id).push(row);
    }
    return result;
  }
  function summary() {
    const sums = totals(filtered);
    const list = $('#summary');
    list.replaceChildren();
    for (const [label,key,n] of [[t('Starts','Parties lancées'),'first'],[t('Play time','Temps de jeu'),'seconds'],
      [t('Round win rate','Manches gagnées'),'win',sums.rounds],[t('Mean FPS','IPS moyens'),'mean',sums.fpsSamples]]) {
      const line = node('div'), value = node('dd',formatted(key,sums[key]));
      if (n && n<minReports) value.append(node('small',t('Small sample','Échantillon réduit')));
      line.append(node('dt',label),value);
      list.append(line);
    }
  }
  function trend() {
    const key = $('#metric').value, daily = days>1;
    const by = groups(filtered,daily ? 'day' : 'mode');
    const series = (daily ? report.calendar : Object.keys(modes)).map(id => {
      const rows = by.get(id);
      return {id,value:rows ? totals(rows)[key] : 0,reported:!!rows};
    });
    $('#trend-title').textContent = daily ? t('Daily activity','Activité quotidienne') : t('Activity by mode','Activité par mode');
    const peak = Math.max(...series.map(d=>d.value)), max = Math.max(2,Math.ceil(peak/2)*2);
    const scale = node('div',null,'scale'), bars = node('div',null,'bars');
    bars.append(node('div',null,'guide'));
    for (const n of [max,max/2,0]) scale.append(node('span',formatted(key,n)));
    const metric = $('#metric').selectedOptions[0].textContent;
    let current;
    series.forEach(({id,value,reported},i)=>{
      const label = daily ? date(id) : name('mode',id);
      const description = label+' · '+(reported ? metric+' · '+formatted(key,value) : t('No reports','Aucun rapport'))+
        (daily && i===days-1 ? t(' · Today so far',' · Journée en cours') : '');
      const bar = node('button',null,'bar');
      bar.type = 'button';
      bar.setAttribute('aria-label',description);
      bar.setAttribute('aria-pressed','false');
      const chart = graphics(), height = 100*value/max;
      chart.append(svg('rect',{x:0,y:100-height,width:100,height}));
      const short = daily ? days===7 || i%5===2 ? id.slice(-2) : '' :
        {defusal:'C4',hostage:t('Hostages','Otages'),vip:'VIP',practice:t('Practice','Entraîn.')}[id];
      bar.append(chart,node('span',short));
      const show = () => {
        current?.setAttribute('aria-pressed','false');
        current = bar;
        current.setAttribute('aria-pressed','true');
        $('#readout').textContent = description;
      };
      bar.onfocus = bar.onclick = bar.onpointerenter = show;
      bars.append(bar);
      if (reported && (daily || !current)) show();
    });
    $('#plot').replaceChildren(scale,bars);
    if (!peak) $('#readout').textContent = t('No activity for this metric.','Aucune activité pour cette mesure.');
  }

  const titles = {
    maps:['Maps','Cartes'],outcomes:['Outcomes','Résultats'],arsenal:['Arsenal','Arsenal'],
    bots:['Bots','Bots'],practice:modes.practice,performance:['Performance','Performance']
  };
  const headers = {
    map:['Map','Carte'], mode:['Mode','Mode'], variant:['Mission','Mission'],team:['Side','Camp'],
    squad:['Squads','Effectifs'],policy:['Bot policy','Type de bots'],takeover:['Takeover','Relève'],
    weapon:['Weapon or item','Arme ou objet'],first:['Starts','Lancements'],reports:['Reports','Rapports'],
    seconds:['Play time','Temps de jeu'],rounds:['Rounds finished','Manches finies'],won:['Wins','Victoires'],
    win:['Win rate','Victoires (%)'],deaths:['Deaths','Morts'],finish:['Completion','Achèvement'],
    plants:['Plants','Poses'],defuses:['Defuses','Désamorçages'],rescues:['Rescues','Sauvetages'],
    vipEscapes:['VIP escapes','Évasions du VIP'],buys:['Purchases','Achats'],shots:['Shots','Tirs'],
    hits:['Hits','Touches'],accuracy:['Accuracy','Précision'],kills:['Kills','Éliminations'],
    headshots:['Headshots','Tirs à la tête'],damage:['Damage','Dégâts'],takeovers:['Takeovers','Relèves'],
    routeFailures:['Route failures','Trajets échoués'],stalledMs:['Bot time stalled','Temps bloqué des bots'],
    completed:['Sessions with drills','Séances avec exercices'],drills:['Drills finished','Exercices terminés'],
    mean:['Mean FPS','IPS moyens'],fpsSamples:['FPS samples','Mesures IPS'],stalls:['Gaps ≥100 ms','Pauses ≥100 ms'],
    gaps:['Gaps / min','Pauses / min']
  };
  const comparisons = {
    maps:{by:['map'],keys:['seconds','first','reports','rounds','won','win','mean'],
      heading:['Map comparison','Comparaison des cartes'],
      note:['Choose a map to see its missions. Win rates use finished rounds only.',
        'Choisissez une carte pour voir ses missions. Le taux de victoire repose sur les manches terminées.']},
    outcomes:{by:['mode','team','squad','variant'],keys:['rounds','won','win','finish','deaths','plants','defuses','rescues','vipEscapes'],
      heading:['Round outcomes','Résultats des manches'],
      note:['Squads list Spec-Ops first. Objectives count human actions. Completion is the share of reported rounds that ended.',
        'Les effectifs indiquent les forces spéciales en premier. Les objectifs comptent les actions humaines. L’achèvement mesure la part des manches signalées qui ont pris fin.']},
    arsenal:{by:['weapon'],keys:['buys','shots','hits','accuracy','kills','headshots','damage'],
      heading:['Weapons and purchases','Armes et achats'],
      note:['Accuracy counts shots that hit at least once. Equipment purchases appear alongside weapons.',
        'La précision mesure la part des tirs qui ont touché au moins une fois. Les achats incluent l’équipement.']},
    bots:{by:['policy','takeover'],keys:['rounds','won','win','deaths','takeovers','routeFailures','stalledMs'],
      heading:['Bots and takeovers','Bots et relève'],
      note:['Mixed rounds used both scripted bots and V3-B. Win rates describe the player’s side. Stalled time is summed across all bots.',
        'Les manches mixtes combinent scripts et V3-B. Le taux de victoire concerne le camp du joueur. Le temps de blocage est cumulé pour tous les bots.']},
    practice:{by:['map'],keys:['seconds','first','completed','finish','drills','mean'],
      heading:['Practice sessions','Séances d’entraînement'],
      note:['Completion counts sessions with at least one finished drill out of all reported practice sessions.',
        'L’achèvement mesure la part des séances signalées où au moins un exercice a été terminé.']},
    performance:{by:['map'],keys:['fpsSamples','mean','stalls','gaps','seconds','routeFailures','stalledMs'],
      heading:['Game performance','Performance du jeu'],
      note:['FPS gives each report mean equal weight. Gaps count frames at least 100 ms apart. Bot time is cumulative.',
        'Chaque moyenne d’IPS compte autant. Les pauses correspondent aux intervalles d’au moins 100 ms entre deux images. Le temps de blocage des bots est cumulatif.']}
  };
  const percentages = ['win','accuracy','finish'];
  function formatted(key,value) {
    if (value==null) return '—';
    if (key==='seconds') return time(value);
    if (key==='stalledMs') return value<1000 ? number(value)+' ms' : time(value/1000);
    return number(value)+(percentages.includes(key) ? t('%',' %') : '');
  }
  function appendThumbnail(item,id) {
    if (!maps.get(id)?.image) return;
    const image = node('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = '/assets/launcher/vintage-maps/'+encodeURIComponent(id)+'.jpg';
    item.append(image);
  }
  function identity(by,id) {
    const drill = view==='maps', label = name(by,id);
    const item = node(drill ? 'button' : 'span',null,'identity');
    if (by==='map') appendThumbnail(item,id);
    item.append(node('span',label));
    if (drill) {
      item.type = 'button';
      item.onclick = () => {
        $('#map').value = id;
        view = filtered.some(row=>row.map===id && row.mode!=='practice') ? 'outcomes' : 'practice';
        buckets.outcomes = 'variant';
        sortKey = null;
        applyFilters();
        $('#views [aria-pressed=true]').focus();
      };
    }
    return item;
  }
  function table() {
    const {by,keys,heading,note} = comparisons[view];
    const dimension = buckets[view] || by[0];
    $('#table-title').textContent = t(...heading);
    $('#explain').textContent = t(...note);
    const group = $('#group');
    group.hidden = by.length<2;
    group.replaceChildren(...by.map(key=>new Option(t(...headers[key]),key)));
    group.value = dimension;
    let rows = filtered;
    if (view==='outcomes' || view==='bots') rows = rows.filter(row=>row.mode!=='practice');
    if (view==='practice') rows = rows.filter(row=>row.mode==='practice');
    if (view==='arsenal') rows = rows.flatMap(row=>row.weapons);
    const records = [...groups(rows,dimension)].map(([id,batch])=>
      ({id,[dimension]:name(dimension,id),...totals(batch,dimension==='weapon')}));
    const empty = records.length===0;
    $('.scroll').hidden = empty;
    $('#none').hidden = !empty;
    $('#none').textContent = t('No matching reports in this view. Try another period or reset the filters.',
      'Aucun rapport pour cette vue. Changez la période ou réinitialisez les filtres.');
    if (!sortKey || ![dimension,...keys].includes(sortKey)) { sortKey = keys[0]; ascending = false; }
    const headingRow = node('tr');
    for (const key of [dimension,...keys]) {
      const th = node('th'), button = node('button',t(...headers[key]));
      th.scope = 'col';
      th.setAttribute('aria-sort',key!==sortKey ? 'none' : ascending ? 'ascending' : 'descending');
      button.type = 'button';
      button.dataset.sort = key;
      button.onclick = () => {
        ascending = key===sortKey ? !ascending : key===dimension;
        sortKey = key;
        table();
        $('th[aria-sort]:not([aria-sort=none]) button').focus({preventScroll:true});
      };
      th.append(button);
      headingRow.append(th);
    }
    $('thead').replaceChildren(headingRow);
    const compareNames = (a,b) => a[dimension].localeCompare(b[dimension],locale(),{numeric:true});
    records.sort((a,b)=>{
      const x=a[sortKey],y=b[sortKey];
      if (x==null || y==null) return Number(x==null)-Number(y==null) || compareNames(a,b);
      const delta = sortKey===dimension ? compareNames(a,b) : x-y;
      return (ascending ? delta : -delta) || compareNames(a,b);
    });
    const body = $('tbody');
    body.replaceChildren();
    for (const record of records) {
      const tr = body.insertRow();
      tr.insertCell().append(identity(dimension,record.id));
      for (const key of keys) {
        const cell = tr.insertCell(), value = record[key];
        if (value!=null && percentages.includes(key)) {
          const span = node('span',null,'rate'), bar = graphics();
          bar.append(svg('rect',{width:Math.min(100,value),height:100}));
          span.append(bar,node('span',formatted(key,value)));
          cell.append(span);
        } else cell.textContent = formatted(key,value);
      }
    }
  }
  function notice(key) {
    const messages = {
      loading:[t('Loading reports…','Chargement des rapports…'),''],
      empty:[t('No gameplay reports for this period','Aucun rapport de partie pour cette période'),
        t('Only signed-in players with sharing enabled send round and practice reports. Visitors can play without signing in.',
          'Seuls les joueurs connectés qui partagent leurs statistiques envoient des rapports de manches et d’entraînement. On peut jouer sans se connecter.')],
      filtered:[t('No matching reports','Aucun rapport correspondant'),t('Reset the filters or change the period.',
        'Réinitialisez les filtres ou changez la période.')],
      restricted:[t('Owner access required','Accès réservé au propriétaire'),t('Sign in with the site owner account, then refresh.',
        'Connectez-vous avec le compte propriétaire du site, puis actualisez.')],
      unavailable:[t('Reports unavailable','Rapports indisponibles'),t('The complete report could not be loaded. Refresh to try again.',
        'Impossible de charger le rapport complet. Actualisez pour réessayer.')],
      large:[t('Too many results','Trop de résultats'),t('Choose a shorter period to load a complete report.',
        'Choisissez une période plus courte pour charger le rapport complet.')]
    };
    $('#notice').replaceChildren();
    if (key) $('#notice').append(node('strong',messages[key][0]),node('p',messages[key][1]));
    $('#report').hidden = !!key;
    $('#export').disabled = !report;
    if (key) {
      for (const selector of ['#plot','#summary','#readout','thead','tbody']) $(selector).replaceChildren();
      if (key==='restricted') for (const field of filters) $('#'+field).replaceChildren();
    }
  }
  const filters = ['map','mode','team','policy'];
  function applyFilters() {
    const active = filters.map(key=>[key,$('#'+key).value]).filter(([,id])=>id);
    $('#clear').disabled = !active.length;
    filtered = report.rows.filter(row=>active.every(([key,value])=>row[key]===value));
    if (!filtered.length) { notice('filtered'); return; }
    notice('');
    summary();
    trend();
    $('#views').replaceChildren(...Object.entries(titles).map(([key,label])=>{
      const button = node('button',t(...label));
      button.type = 'button';
      button.dataset.view = key;
      button.setAttribute('aria-pressed',String(view===key));
      button.onclick = () => {
        view = key;
        sortKey = null;
        for (const tab of $('#views').children) tab.setAttribute('aria-pressed',String(tab===button));
        $('.scroll').scrollLeft = 0;
        table();
      };
      return button;
    }));
    table();
  }
  function render() {
    document.documentElement.lang = fr ? 'fr' : 'en';
    for (const [el,en] of terms) el.textContent = t(en,el.dataset.fr);
    for (const [el,en] of labels) el.setAttribute('aria-label',t(en,el.dataset.labelFr));
    document.title = 'Chokepoint · '+$('h1').textContent;
    $('#language').textContent = t('Français','English');
    $('#language').lang = t('fr','en');
    $('#refresh').disabled = status==='loading';
    $('#export').setAttribute('aria-label',t('Export audience, live counts, map menus and filtered reports as JSON',
      'Exporter l’audience, les données en direct, les menus des cartes et les rapports filtrés en JSON'));
    for (const button of $('.periods').children) button.setAttribute('aria-pressed',String(+button.dataset.days===days));
    $('#period').textContent = report ? (days>1 ? date(report.calendar[0])+' – ' : '')+
      date(report.asOf,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' UTC' : '';
    $('#audience').hidden = !report;
    for (const field of audienceFields) $('#'+field).textContent = report ? number(report.audience[field]) : '';
    displayLive();
    $('#filters').hidden = !!status;
    if (status) { notice(status); return; }
    const all = [t('All maps','Toutes les cartes'),t('All modes','Tous les modes'),t('Both sides','Tous les camps'),t('All policies','Tous les types')];
    filters.forEach((field,index)=>{
      const select = $('#'+field), was = select.value;
      const ids = [...new Set(report.rows.map(row=>row[field]))].sort((a,b)=>name(field,a).localeCompare(name(field,b),locale()));
      select.replaceChildren(new Option(all[index],''),...ids.map(id=>new Option(name(field,id),id)));
      if (ids.includes(was)) select.value = was;
    });
    $('#limits').textContent = t(
      'A dash indicates missing data or fewer than '+minReports+' finished rounds, reports or FPS samples. Accuracy requires '+minShots+' shots.',
      'Un tiret indique une donnée absente ou moins de '+minReports+' manches terminées, rapports ou mesures IPS. La précision exige '+minShots+' tirs.');
    applyFilters();
  }
  $('#language').onclick = () => { fr = !fr; render(); };
  $('#definitions').onclick = () => {
    $('#counting').hidden = !$('#counting').hidden;
    $('#definitions').setAttribute('aria-expanded',String(!$('#counting').hidden));
  };
  $('#export').onclick = download;
  $('#refresh').onclick = load;
  $('#filters').onchange = applyFilters;
  $('#clear').onclick = () => { for (const key of filters) $('#'+key).value = ''; applyFilters(); };
  $('#group').onchange = event => { buckets[view] = event.target.value; sortKey = null; table(); };
  $('#metric').onchange = trend;
  for (const button of $('.periods').children) button.onclick = () => { days = +button.dataset.days; load(); };
  load();
})();
