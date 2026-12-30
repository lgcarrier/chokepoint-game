import './simulation/hit-volumes.js';
import { actorCrosshairSpread, isSniper, reticleType, scopeFov, scopeZoomLabel, showAimDot, showHipCrosshair } from './combat/firearms.js';
import { alignSight, configureScope, createHipReticle, defuseAbortTime, objectiveItem, throwProgress } from './sprites/gear-renderer.js';
import { CPEquipmentRules, grenadeIds } from './simulation/equipment.js';
import { VintageAssets } from './sprites/atlas.js';
import { gearViewKey } from './sprites/gear-preload.js';

const t = (en,fr) => globalThis.CPCombatUI?.t(en,fr) ?? en;

// Bots keep their gun selected while pulling a pin. During a network
// throw the animation can also outlast the last grenade in the inventory.
function firstPersonItem(actor, objective) {
  return objectiveItem(actor,objective) ?? actor?.primedGrenade?.type ??
    actor?.networkEquipment?.item ?? actor?.weapon;
}

(function (CZ) {
  'use strict';
  const itemName = id => CPCombatUI.itemName(id,true);
  function playerName(p) {
    if (p.name || p.human) return p.name || t('You','Vous');
    if (p.id === 'human') return t('You (original)','Vous (départ)');
    const suffix = p.id.match(/-(\d+)$/);
    return suffix ? p.team + ' ' + (Number(suffix[1]) + 1) : p.id;
  }
  CZ.spectatorName = playerName;
  function node(tag, cls, value) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  }

  function lowHealth(health, max) {
    const t = Math.min(1,Math.max(0,(.55 - health/max)/.43));
    return t*t*(3-2*t);
  }

  CZ.createSpectatorFeedback = function (dock, camera, post) {
    const layer = node('div','sp-fpv');
    layer.hidden = true;
    layer.setAttribute('aria-hidden','true');
    const reticle = createHipReticle();
    const dot = node('div','cp-aim-dot');
    dot.hidden = true;
    layer.append(reticle.element,dot);
    // The map HUD has four directional arcs. Keep its SVGs independent of
    // the player:hit listener, which still belongs to the local controller.
    const arcs = document.querySelector('.hud .h-arcs')?.cloneNode(true);
    if (arcs) layer.append(arcs);
    dock.prepend(layer);

    // Sample impulses on match time, including across camera changes and
    // paused redraws. Each player owns only their own recent impacts.
    const hits = new Map();
    const pulse = (hit, now) => hit ? Math.max(0,hit.strength - 1.9*(now-hit.time)) : 0;
    const dim = (hit, now, target) => hit ? target + (hit.start-target)*Math.exp(-4*(now-hit.time)) : target;
    function setDamageView(damage, lowHealth) {
      if (post) {
        // The local controller stops updating when eliminated, including ADS.
        post.damage = damage;
        post.lowHealth = lowHealth;
        post.ads = 0;
      } else {
        // Systems Range uses a CSS vignette instead of the map post pass.
        layer.style.setProperty('--damage',damage);
      }
    }
    function damage(m, event) {
      const p = m.getPlayer(event.player);
      if (!p?.position || p.human || p.health <= 0) return;
      const old = hits.get(p), {time,amount} = event;
      const sources = old?.sources || [];
      const attacker = m.getPlayer(event.attacker);
      if (arcs && attacker?.position && attacker !== p) {
        sources.unshift({time, x:attacker.position.x, z:attacker.position.z});
        sources.length = Math.min(sources.length,arcs.children.length);
      }
      hits.set(p, {time, sources, strength:Math.min(1,pulse(old,time)+.35+amount/40),
        start:dim(old,time,lowHealth(p.health+amount,m.config.health))});
    }
    function update(m, p, showCross = true) {
      layer.hidden = !p;
      if (!p) { setDamageView(0,0); return; }
      const now = m.state.elapsed, hit = hits.get(p);
      const item = firstPersonItem(p,m.state.objective);
      const type = showCross ? reticleType(item,p.ballisticShieldCompanion) : 'none';
      // Network views receive only the preview. Solo observers have the actor.
      const spread = type === 'dynamic' ? p.crosshairSpread ?? actorCrosshairSpread(p,now) : null;
      reticle.update(type,spread,camera.fov,innerHeight,p.sprinting);
      dot.hidden = showCross || !showAimDot(item,p.networkWeapon?.aim,p.scopeLevel);
      setDamageView(pulse(hit,now),dim(hit,now,lowHealth(p.health,m.config.health)));
      if (arcs) for (let i=0; i<arcs.children.length; i++) {
        const arc = arcs.children[i], source = hit?.sources[i];
        const life = source ? 1.5 - (now-source.time) : 0;
        arc.hidden = life <= 0;
        if (arc.hidden) continue;
        const angle = Math.atan2(source.x-p.position.x, p.position.z-source.z) + camera.rotation.y;
        arc.style.transform = 'translate(-50%,-50%) rotate('+Math.round(angle*180/Math.PI)+'deg)';
        arc.style.opacity = Math.round(Math.min(1,life/.6)*20)/20;
      }
    }
    return {update, damage, reset:()=>hits.clear()};
  };

  function icon(id,options) {
    const graphic = CPCombatUI.icon(id,'stats',options) || node('span','');
    graphic.classList.add('sp-icon');
    return graphic;
  }
  function rounds(p, id) {
    const ammo = p.ammo[id];
    return ammo ? ammo.ammo + '/' + ammo.reserve : '—';
  }
  const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
  function cash(p) { return dollars.format(Math.floor(p.money)); }
  function health(p) { return Math.max(0, Math.ceil(p.health)); }
  function armor(p) { return Math.max(0, Math.ceil(p.armor)); }
  function gearChip(id, text, owned = true) {
    const chip = node('span', 'sp-chip' + (owned ? '' : ' sp-absent'));
    if (id && id !== 'flare') chip.append(icon(id));
    chip.append(document.createTextNode(text));
    return chip;
  }
  function loadoutSlot(label, id, p) {
    const slot = node('div', 'sp-slot');
    const active = id && id === p.weapon;
    slot.dataset.active = String(!!active);
    slot.append(node('small', '', label + (active ? t(' · ACTIVE',' · EN MAIN') : '')));
    const line = node('div', 'sp-gun');
    if (id) line.append(icon(id,{suppressed:!!p.ammo[id]?.silenced}));
    line.append(node('strong','', itemName(id)));
    slot.append(line, node('span','sp-ammo', id ? rounds(p,id) : '—'));
    return slot;
  }
  function vital(label, value, max) {
    const box = node('div','sp-vital');
    const line = node('div');
    line.append(node('small','',label), node('b','',value));
    const meter = node('span','sp-meter');
    const fill = node('i');
    fill.style.width = Math.min(100, value * 100 / Math.max(1,max)) + '%';
    meter.append(fill);
    box.append(line,meter);
    return box;
  }
  function fillCard(card, m, p, portraitIndex, compact) {
    const {objective} = m.state;
    const main = p.inventory.find(id => m.config.items[id]?.slot === 'primary');
    const pistol = p.inventory.find(id => m.config.items[id]?.slot === 'secondary');
    const top = node('div','sp-identity');
    const person = node('div','sp-person');
    if (portraitIndex >= 0) {
      const portrait = node('span','operator-portrait');
      portrait.style.backgroundPositionX = -40 * portraitIndex + 'px';
      portrait.setAttribute('aria-hidden','true');
      person.append(portrait);
    }
    const identity = node('div');
    identity.append(node('small','',t('FOLLOWING · ','SUIVI · ') + p.team),node('strong','sp-name',playerName(p)));
    person.append(identity);
    card.dataset.team = p.team;
    card.dataset.player = p.id;
    if (compact) {
      const held = node('div','sp-held');
      const ammo = p.reload ? t('Reloading','Recharge') : rounds(p,p.weapon);
      held.append(node('strong','',itemName(p.weapon)),node('span','sp-ammo',ammo));
      const badge = p.isVip ? 'VIP' : objective.carrier === p.id ? 'C4' : p.hasDefusalKit ? 'KIT' : '';
      if (badge) identity.firstChild.append(node('span','sp-team-gear',badge));
      top.append(person,held,vital(t('HP','PV'),health(p),m.config.health),vital('AR',armor(p),m.config.armor));
      card.replaceChildren(top);
      return;
    }
    if (p.skin) identity.append(node('span','sp-model',CPIdentity.unit(p.skin, true)));
    const balance = node('span','sp-cash',cash(p));
    balance.title = t('Available cash','Argent disponible');
    identity.append(balance);
    top.append(person, vital(t('HP','PV'),health(p),m.config.health),vital(t('ARMOR','ARMURE'),armor(p),m.config.armor));
    const slots = node('div','sp-slots');
    slots.append(loadoutSlot(t('PRIMARY','PRINCIPALE'),main,p),loadoutSlot(t('SECONDARY','SECONDAIRE'),pistol,p));
    const utility = node('div','sp-utility');
    const grenades = Object.entries(p.grenades).filter(([,count])=>count > 0);
    if (!grenades.length) utility.append(gearChip(null,t('No grenades','Sans grenade'),false));
    for (const [id,count] of grenades) utility.append(gearChip(id,itemName(id) + ' ×' + count));
    const equipment = node('div','sp-utility');
    for (const id of p.inventory.filter(id=>id!==main && id!==pistol)) {
      equipment.append(gearChip(id,itemName(id) + (p.weapon === id ? t(' · active',' · en main') : '')));
    }
    equipment.append(gearChip('vest_helmet', p.helmet && p.armor > 0 ? t('Helmet','Casque') : t('No helmet','Sans casque'), p.helmet && p.armor > 0));
    if (objective.kind === 'defusal') {
      const carrier = objective.carrier === p.id;
      equipment.append(gearChip('defusal_kit',p.hasDefusalKit ? itemName('defusal_kit') : t('No kit','Sans kit'),p.hasDefusalKit),
        gearChip('c4',carrier ? t('C4 carrier','Porteur du C4') : t('No C4','Sans C4'),carrier));
    }
    if (p.nvg) equipment.append(gearChip('nvg',itemName('nvg') + (p.nvActive ? t(' on',' activées') : '')));
    if (p.flashlight) equipment.append(gearChip(null,t('Light on','Lampe allumée')));
    if (objective.drive?.carrierId === p.id) equipment.append(gearChip(null,t('Data drive','Disque de données')));
    if (p.reload) equipment.append(gearChip(null,t('Reloading','Recharge')));
    card.replaceChildren(top,slots,utility,equipment);
  }
  function cardKey(p,objective) {
    return JSON.stringify([p.id,playerName(p),p.team,p.skin,p.money,health(p),armor(p),p.helmet,p.hasDefusalKit,p.nvg,p.nvActive,
      p.flashlight,p.weapon,p.inventory.map(id=>[id,rounds(p,id),p.ammo[id]?.silenced]),p.grenades,!!p.reload,
      objective.kind,objective.carrier===p.id,objective.drive?.carrierId===p.id]);
  }

  CZ.createSpectatorHUD = function (onFollow, compact = false) {
    const group = node('div','sp-readouts');
    const card = node('section','sp-card');
    card.setAttribute('aria-label',t('Followed player inventory','Inventaire du joueur suivi'));
    const board = node('section','sp-board');
    board.setAttribute('aria-label',t('Live team stats','Statistiques des équipes en direct'));
    board.id = 'spectator-team-stats';
    group.append(card,board);
    const tables = new Map(), rowKeys = new WeakMap();
    let lastCard = '';
    let portraits = [];
    // The operator picker and its portrait atlas use this same roster order.
    VintageAssets.getRoster().then(({OPS:ct,MRC:t,special}) => {
      portraits = [...ct,...t,...special];
      lastCard = '';
    }).catch(() => {});
    function teamTable(team) {
      const wrap = node('div','sp-team');
      wrap.dataset.team = team;
      const heading = node('div','sp-team-title');
      const alive = node('span');
      heading.append(node('b','', team), alive);
      const table = node('table');
      table.setAttribute('aria-label',t(team + ' players','Joueurs ' + team));
      const head = table.createTHead().insertRow();
      for (const [name,hint] of [[t('Player','Joueur'),t('Player','Joueur')],[t('HP','PV'),t('Health','Santé')],['AR',t('Armor','Armure')],
        [t('Weapon','Arme'),t('Active weapon','Arme en main')],[t('Ammo','Mun.'),t('Magazine / reserve','Chargeur / réserve')],
        [t('Cash','Argent'),t('Available cash','Argent disponible')],[t('K/D','É/M'),t('Kills / deaths','Éliminations / morts')],['PTS','Points']]) {
        const th = node('th','',name);
        th.scope = 'col';
        th.title = hint;
        head.append(th);
      }
      const body = table.createTBody();
      wrap.append(heading,table);
      board.append(wrap);
      let bomb;
      if (team === 'MRC') {
        const footer = table.createTFoot();
        footer.hidden = true;
        footer.className = 'sp-planted';
        const row = footer.insertRow();
        const label = row.insertCell();
        label.colSpan = head.cells.length - 2;
        const site = node('strong');
        label.append(icon('c4'),site);
        const clock = row.insertCell();
        clock.colSpan = 2;
        clock.setAttribute('role','timer');
        clock.setAttribute('aria-label',t('Time until explosion','Temps avant explosion'));
        bomb = {footer,site,clock};
      }
      return {wrap,alive,body,bomb,columns:head.cells.length};
    }
    function updateTeam(m,team,selected) {
      const table = tables.get(team);
      const objective = m.state.objective;
      if (table.bomb) {
        const {footer,site,clock} = table.bomb;
        footer.hidden = !(objective.kind === 'defusal' && objective.planted && !objective.resolution);
        if (!footer.hidden) {
          const seconds = Math.max(0, Math.ceil(Math.round(objective.fuse * 1000) / 1000));
          const countdown = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
          const label = t('C4 planted','C4 posé') + (objective.site ? ' · Site ' + objective.site : '');
          if (site.textContent !== label) site.textContent = label;
          if (clock.textContent !== countdown) clock.textContent = countdown;
        }
      }
      const players = m.state.players.filter(p=>p.team===team);
      const summary = players.filter(p=>p.alive).length + '/' + players.length + t(' alive',' en vie');
      if (table.alive.textContent !== summary) table.alive.textContent = summary;
      players.forEach((p,i) => {
        const row = table.body.rows[i] || table.body.insertRow();
        const ammo = p.alive ? rounds(p,p.weapon) : '—';
        const hasTeamGear = p.alive && (team === 'OPS'
          ? p.hasDefusalKit : objective.kind === 'defusal' && objective.carrier === p.id);
        const key = JSON.stringify([p.id,playerName(p),p.money,hasTeamGear,p.alive,health(p),armor(p),p.weapon,p.ammo[p.weapon]?.silenced,ammo,p.kills,p.deaths,p.points,p.id===selected]);
        if (rowKeys.get(row) === key) return;
        rowKeys.set(row,key);
        row.dataset.player = p.id;
        row.dataset.selected = String(p.id===selected);
        row.dataset.alive = String(p.alive);
        let button = row.querySelector('button');
        if (!button) {
          button = node('button');
          button.type = 'button';
          button.onclick = () => onFollow(row.dataset.player);
          const badge = team === 'OPS' ? node('span','sp-team-gear sp-kit','KIT') : node('span','sp-team-gear sp-carrier','C4');
          badge.prepend(icon(team === 'OPS' ? 'defusal_kit' : 'c4',{variant:'mono'}));
          badge.title = team === 'OPS' ? itemName('defusal_kit') : t('C4 carrier','Porteur du C4');
          badge.setAttribute('aria-label',badge.title);
          row.insertCell().append(button,badge);
          while (row.cells.length < table.columns) row.insertCell();
        }
        row.querySelector('.sp-team-gear').hidden = !hasTeamGear;
        button.textContent = playerName(p);
        button.disabled = !p.alive;
        button.title = p.alive ? t('Follow ','Suivre ') + playerName(p) : t('Eliminated','Éliminé');
        const gun = row.cells[3];
        const item = p.alive && p.weapon || '';
        if (gun.dataset.weapon !== item || gun.dataset.silenced !== String(!!p.ammo[item]?.silenced)) {
          gun.dataset.silenced = String(!!p.ammo[item]?.silenced);
          gun.dataset.weapon = item;
          gun.replaceChildren();
          if (item) gun.append(icon(item,{variant:'mono', suppressed:!!p.ammo[item]?.silenced}));
          gun.append(node('span','',p.alive ? itemName(item) : t('Down','Éliminé')));
        } else if (!item) gun.textContent = p.alive ? '—' : t('Down','Éliminé');
        for (const [cell,value] of [[1,health(p)],[2,armor(p)],[4,ammo],[5,cash(p)],[6,p.kills+'/'+p.deaths],[7,p.points]])
          row.cells[cell].textContent = value;
      });
      while (table.body.rows.length > players.length) table.body.deleteRow(-1);
    }
    for (const team of ['OPS','MRC']) tables.set(team,teamTable(team));
    return {group,update(m,p,mode,side,showBoard) {
      card.hidden = mode === 'ghost' || !p;
      board.hidden = !showBoard;
      if (!card.hidden) {
        const key = cardKey(p,m.state.objective);
        if (key !== lastCard) { lastCard = key; fillCard(card,m,p,portraits.indexOf(p.skin),compact); }
      }
      if (showBoard) {
        for (const [team,table] of tables) {
          table.wrap.hidden = side !== 'both' && side !== team;
          if (!table.wrap.hidden) updateTeam(m,team,mode === 'ghost' ? null : p?.id);
        }
      }
    }};
  };
})(globalThis.CZ);

/* Match observer. Only the host advances the match or draws the world. */
(function (root) {
  'use strict';
  const defaultMode = 'fpv';
  const modes = [defaultMode, 'third', 'ghost'];
  const sides = ['both', 'OPS', 'MRC'];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyE', 'KeyQ'];
  const blocked = new Set([...movement, 'Space', 'KeyV', 'KeyH', 'KeyI', 'Tab', 'KeyB', 'KeyG', 'KeyR', 'KeyT', 'KeyF', 'KeyZ', 'KeyX', 'KeyC',
    'KeyY', 'Comma', 'Period', ...Array.from({length: 10}, (_, i) => 'Digit' + i)]);

  function control(key, label, title = label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.spec = key;
    button.textContent = label;
    button.title = title;
    return button;
  }

  function makePanel(touch) {
    const dock = document.createElement('div');
    dock.className = 'sp-dock sp-solo' + (touch ? ' sp-touch' : '');
    dock.hidden = true;
    const bar = document.createElement('section');
    bar.dataset.spectatorPanel = '';
    bar.setAttribute('aria-label', t('Spectator controls','Commandes de spectateur'));
    bar.hidden = true;
    const status = document.createElement('output');
    const stats = control('stats',touch ? 'Scores' : t('Team stats (I)','Tableau des scores (I)'),
      t('Toggle live team stats, or hold Tab for a quick look','Afficher les statistiques ou maintenir Tab pour un aperçu'));
    stats.setAttribute('aria-controls', 'spectator-team-stats');
    bar.append(status);
    function select(key, label) {
      const el = document.createElement('select');
      el.dataset.spec = key;
      el.setAttribute('aria-label', label);
      bar.append(el);
      return el;
    }
    const side = select('side', t('Teams to observe','Équipes à suivre'));
    const mode = select('mode', t('Camera','Caméra'));
    const prev = control('prev','‹',t('Previous player · Shift + Space','Joueur précédent · Maj + Espace'));
    const next = control('next','›',t('Next player · Space','Joueur suivant · Espace'));
    for (const button of [prev,next]) button.setAttribute('aria-label',button.title);
    bar.append(prev);
    const target = select('target', t('Follow player','Suivre un joueur'));
    target.title = t('Space for next player · Shift + Space for previous player',
      'Espace pour le joueur suivant · Maj + Espace pour le précédent');
    const takeover = control('takeover',t('Take control','Prendre le contrôle') + (touch ? '' : ' (Y)'));
    takeover.hidden = true;
    function options(el, entries) {
      el.replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
    }
    options(side, [['both',t('Both teams',touch ? '2 équipes' : 'Les deux équipes')],['OPS','OPS'],['MRC','MRC']]);
    const hide = control('hud',touch ? t('Hide','Masquer') : t('Hide HUD (H)','Masquer l’interface (H)'),
      touch ? t('Tap the view to restore controls','Touchez la vue pour rétablir les commandes') : t('Toggle HUD','Afficher ou masquer l’interface'));
    bar.append(next,takeover,stats,hide);
    dock.append(bar);
    document.body.append(dock);
    return {dock,bar,status,stats,side,mode,prev,target,next,takeover,hide,options};
  }

  // Keep each thumb independent. The stick and altitude buttons feed the
  // same camera axes as the keyboard, never the native player controller.
  function makeFlight(dock) {
    const flight = document.createElement('section');
    flight.className = 'sp-flight';
    flight.hidden = true;
    flight.setAttribute('aria-label',t('Ghost flight','Vol libre'));
    const stick = control('move','',t('Drag to move','Glisser pour se déplacer'));
    stick.setAttribute('aria-label',stick.title);
    const nub = document.createElement('i');
    stick.append(nub);
    const up = control('up',t('▲ Up','▲ Monter')), down = control('down',t('▼ Down','▼ Descendre'));
    const hint = document.createElement('span');
    hint.textContent = t('Drag to look around','Glissez pour regarder autour de vous');
    flight.append(stick,hint,up,down);
    dock.prepend(flight);
    const held = new Map();
    const axes = {right:0,forward:0,up:0};
    function point(e) {
      if (held.get(stick) !== e.pointerId) return;
      const rect = stick.getBoundingClientRect(), radius = rect.width/2;
      const x = e.clientX - rect.left - radius, y = e.clientY - rect.top - radius;
      const scale = Math.max(1, radius*.7, Math.hypot(x,y));
      axes.right = x/scale;
      axes.forward = -y/scale;
      nub.style.transform = 'translate(' + (axes.right*radius*.6) + 'px,' + (-axes.forward*radius*.6) + 'px)';
    }
    function release(button) {
      if (!held.delete(button)) return;
      button.classList.remove('held');
      axes.up = Number(held.has(up)) - Number(held.has(down));
      if (button === stick) {
        axes.forward = axes.right = 0;
        nub.style.transform = '';
      }
    }
    for (const button of [stick,up,down]) {
      button.oncontextmenu = () => false;
      button.onpointerdown = e => {
        if (e.button !== 0 || held.has(button)) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        held.set(button,e.pointerId);
        button.classList.add('held');
        axes.up = Number(held.has(up)) - Number(held.has(down));
        point(e);
      };
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
        if (held.get(button) === e.pointerId) release(button);
      };
    }
    stick.onpointermove = point;
    function clear() { for (const button of held.keys()) release(button); }
    return {axes,clear,show(on) {
      if (flight.hidden === !on) return;
      flight.hidden = !on;
      if (!on) clear();
    }};
  }

  function makeWatchOverlay(panel,params) {
    const button=document.createElement('button'), canvas=document.createElement('canvas');
    button.type='button';
    button.textContent=t('Watch angles','Angles de vue');
    button.dataset.spec='watch';
    panel.bar.append(button);
    canvas.width=254; canvas.height=176;
    canvas.style.cssText='position:fixed;right:12px;top:18%;width:min(254px,43vw);height:auto;pointer-events:none;background:#101b22ed;border:1px solid #82949a';
    panel.dock.append(canvas);
    const ctx=canvas.getContext('2d');
    let enabled=params.get('watch')==='1', lastTick=-100, lastActor;
    function set(on) {
      enabled=!!on;
      button.setAttribute('aria-pressed',String(enabled));
      canvas.hidden=!enabled;
      lastTick=-100;
    }
    set(enabled);
    button.onclick=()=>set(!enabled);
    function draw(data) {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if (!data?.ray) return;
      const {post,ray}=data, base=ray.origin;
      const span=Math.max(6,...[post?.position,post?.aimPoint,ray.kind!=='miss' && ray.end]
        .filter(Boolean).map(p=>Math.max(Math.abs(p.x-base.x),Math.abs(p.z-base.z))));
      const project=p=>[127+(p.x-base.x)*52/span,65+(p.z-base.z)*52/span];
      function line(a,b,color,dashed=false) {
        ctx.strokeStyle=color; ctx.lineWidth=1.6; ctx.setLineDash(dashed?[4,3]:[]);
        ctx.beginPath(); ctx.moveTo(...project(a)); ctx.lineTo(...project(b)); ctx.stroke(); ctx.setLineDash([]);
      }
      function dot(p,color,size) {
        ctx.fillStyle=color; ctx.beginPath(); ctx.arc(...project(p),size,0,Math.PI*2); ctx.fill();
      }
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,254,119); ctx.clip();
      if (post) {line(post.position,post.aimPoint,'#7ce1f5',true); dot(post.position,'#92ecaa',5);}
      line(base,ray.end,'#ffe1a1'); dot(base,'#ffffff',2);
      if (ray.kind!=='miss') dot(ray.end,'#ff997d',4.5);
      if (post) {
        ctx.strokeStyle='#7ce1f5'; ctx.lineWidth=2; ctx.beginPath();
        ctx.arc(...project(post.aimPoint),6,0,Math.PI*2); ctx.stroke();
      }
      ctx.restore();
      ctx.font='12px system-ui';
      const label=(msg,x,y,color)=>{ctx.fillStyle=color;ctx.fillText(msg,x,y);};
      label(t('Post','Poste'),10,135,'#92ecaa');
      label(t('Opening','Ouverture')+(post?' Δy '+(post.aimPoint.y-base.y).toFixed(1)+' m':' —'),64,135,'#7ce1f5');
      const kinds={world:t('Scenery','Décor'),friendly:t('Ally or hostage','Allié ou otage'),
        hit:t('Opponent','Adversaire'),ballistic_shield:t('Shield','Bouclier'),miss:t('Clear','Dégagé')};
      const info=t('Barrel','Canon')+' · '+kinds[ray.kind]+' · '+ray.distance.toFixed(1)+' m';
      label(info,10,158,'#ffb59d'); canvas.setAttribute('aria-label',info);
    }
    return {set,update(p,tick,read) {
      canvas.hidden=!enabled || !p;
      if (canvas.hidden || (lastActor===p && tick>=lastTick && tick-lastTick<6)) return;
      lastTick=tick; lastActor=p; draw(read(p));
    }};
  }

  root.CZ.createSpectator = function (host) {
    const {THREE, camera} = host;
    const params = new URLSearchParams(location.search);
    const initialMode = modes.includes(params.get('cam')) ? params.get('cam') : defaultMode;
    // The network renderer owns its spectator controls and keeps this dock hidden.
    const touch = !params.has('localMatch') && (navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches);
    const panel = makePanel(touch);
    const flight = touch && makeFlight(panel.dock);
    const modeNames = {
      third: touch ? t('3rd person','3ᵉ personne') : t('Third person','Troisième personne'),
      fpv: touch ? t('1st person','1ʳᵉ personne') : t('First person','Première personne'),
      ghost: t('Ghost','Vol libre'),
    };
    const feedback = CZ.createSpectatorFeedback(panel.dock,camera,host.post);
    // Offline bots signal a single scoped state. Frimas owns its projection
    // and reticle, including the two steps available to human players.
    let botScope;
    function observerFov(p) {
      const scoped = !params.has('localMatch') && hud && mode === 'fpv' &&
        p?.scoped && isSniper(firstPersonItem(p,match().state.objective)) && !p.reload;
      if (!scoped) {
        if (botScope) botScope.hidden = true;
        return fov;
      }
      if (!botScope) {
        botScope = document.createElement('div');
        botScope.className = 'cp-scope';
        botScope.dataset.kind = 'sniper';
        botScope.dataset.level = '1';
        botScope.setAttribute('aria-hidden','true');
        botScope.append(document.createElement('span'));
        document.body.append(botScope);
      }
      const angle = scopeFov(p.weapon,1);
      const label = scopeZoomLabel(fov,angle);
      if (botScope.textContent !== label) botScope.firstChild.textContent = label;
      configureScope(botScope,p.weapon,true);
      botScope.hidden = false;
      return angle;
    }
    const watchOverlay = params.get('dbg')==='1' && host.watchDebug && makeWatchOverlay(panel,params);
    const readouts = CZ.createSpectatorHUD(id => {
      if (touch) statsOpen = false;
      watchPlayer(id);
    },touch);
    panel.dock.prepend(readouts.group);
    let statsOpen = false, statsHeld = false;
    const pressed = new Set();
    const focus = new THREE.Vector3(), direction = new THREE.Vector3();
    const position = new THREE.Vector3(), rotation = new THREE.Euler(0, 0, 0, 'YXZ');
    let mode, side, selected, hud, distance, orbitYaw, orbitPitch, speed, fov;
    let hasPose, tick, time, look, previousActive = false, listKey = '', modeKey = '';
    const journal = [];
    const match = () => host.match();
    const neutral = () => !!match() && !host.human();
    const active = () => !!match() && !!host.playing() && !host.human()?.alive;
    const allowedSide = () => neutral() ? side : host.human()?.team;
    const canFly = () => neutral() && side === 'both';
    const roster = () => match()?.state.players || [];
    const allowed = p => p.alive && (allowedSide() === 'both' || p.team === allowedSide());
    const targets = () => roster().filter(allowed);
    function target() {
      const players = roster();
      const index = players.findIndex(p => p.id === selected);
      if (index >= 0 && allowed(players[index])) return players[index];
      for (let offset = 1; offset <= players.length; offset++) {
        const p = players[(index + offset) % players.length];
        if (allowed(p)) { selected = p.id; return p; }
      }
      return null;
    }
    function reset() {
      if (botScope) botScope.hidden = true;
      side = sides.includes(params.get('side')) ? params.get('side') : 'both';
      mode = initialMode;
      selected = null;
      hud = true;
      distance = 2.7;
      orbitYaw = 0;
      orbitPitch = .24;
      speed = 7;
      fov = originalFov;
      hasPose = false;
      tick = time = 0;
      previousActive = false;
      listKey = modeKey = '';
      journal.length = 0;
      feedback.reset();
      clearInput();
      document.documentElement.classList.remove('cz-capture-clean');
      statsOpen = statsHeld = false;
      panel.dock.hidden = panel.bar.hidden = true;
    }
    function effectiveMode() { return mode === 'ghost' && !canFly() ? defaultMode : mode; }
    function followPose(p, firstPerson) {
      const eye = host.eyeHeight?.(p) ?? (p.crouching ? .80 : 1.55);
      focus.set(p.position.x, p.position.y + eye, p.position.z);
      const aim = host.aimPoint?.(p);
      const heading = aim ? Math.atan2(aim.x - focus.x, aim.z - focus.z) : p.yaw || 0;
      if (firstPerson) {
        position.copy(focus);
        const pitch = aim ? Math.atan2(aim.y - focus.y, Math.hypot(aim.x-focus.x, aim.z-focus.z)) : p.pitch || 0;
        rotation.set(pitch, heading + Math.PI, 0, 'YXZ');
      } else {
        const az = heading + orbitYaw, cp = Math.cos(orbitPitch);
        direction.set(-Math.sin(az)*cp, Math.sin(orbitPitch), -Math.cos(az)*cp);
        const hit = host.collide?.(focus, direction, distance);
        const radius = Number.isFinite(hit) ? clamp(hit - .10, .02, distance) : distance;
        position.copy(focus).addScaledVector(direction, radius);
        rotation.set(-orbitPitch, az + Math.PI, 0, 'YXZ');
      }
      hasPose = true;
    }
    function moveGhost(dt) {
      const axis = (positive, negative) => Number(positive.some(k=>pressed.has(k))) - Number(negative.some(k=>pressed.has(k)));
      const forward = axis(['KeyW','ArrowUp'],['KeyS','ArrowDown']) + (flight ? flight.axes.forward : 0);
      const right = axis(['KeyD','ArrowRight'],['KeyA','ArrowLeft']) + (flight ? flight.axes.right : 0);
      const up = axis(['KeyE'],['KeyQ']) + (flight ? flight.axes.up : 0);
      if (!(forward || right || up)) return;
      const yaw = rotation.y, pitch = rotation.x;
      direction.set(right*Math.cos(yaw)-forward*Math.sin(yaw)*Math.cos(pitch),
        up+forward*Math.sin(pitch), -right*Math.sin(yaw)-forward*Math.cos(yaw)*Math.cos(pitch));
      position.addScaledVector(direction.normalize(), dt * speed * Math.min(1, Math.hypot(forward,right,up)));
    }
    function updateCamera(dt = 0) {
      if (!active()) {
        if (botScope) botScope.hidden = true;
        if (previousActive) {
          if (host.human()?.alive) {
            camera.fov = originalFov;
            camera.updateProjectionMatrix();
            hud = true;
            mode = initialMode;
            selected = null;
            hasPose = false;
          }
          clearInput();
          refresh();
        }
        previousActive = false;
        return false;
      }
      previousActive = true;
      mode = effectiveMode();
      const p = target();
      if (p && (mode !== 'ghost' || !hasPose)) followPose(p, mode === 'fpv');
      if (!hasPose) {
        position.copy(camera.position);
        rotation.setFromQuaternion(camera.quaternion, 'YXZ');
        hasPose = true;
      }
      if (mode === 'ghost' && dt > 0) moveGhost(dt);
      camera.position.copy(position);
      camera.rotation.copy(rotation);
      const angle = observerFov(p);
      if (camera.fov !== angle) { camera.fov = angle; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld(true);
      refresh();
      return true;
    }
    function refresh() {
      const observing = active();
      document.documentElement.classList.toggle('cz-capture-clean', observing && !hud);
      if (!observing) { statsHeld = false; clearInput(); }
      panel.dock.hidden = panel.bar.hidden = !observing || !hud;
      const showStats = statsOpen || statsHeld;
      if (flight) flight.show(!panel.bar.hidden && !showStats && effectiveMode() === 'ghost');
      if (observing) feedback.update(match(),hud && effectiveMode() === 'fpv' ? target() : null,!botScope || botScope.hidden);
      if (panel.bar.hidden) return;
      const p = target(), options = targets();
      watchOverlay?.update?.(p,tick,watchData);
      const label = t('Round ','Manche ') + match().state.round;
      if (panel.status.textContent !== label) panel.status.textContent = label;
      const signature = options.map(p=>p.id + p.team).join('|');
      if (signature !== listKey || !panel.target.options.length) {
        listKey = signature;
        const entries = options.map(p => [p.id, CZ.spectatorName(p)]);
        panel.options(panel.target, entries.length ? entries : [['',t('Waiting for next spawn','En attente de la prochaine manche')]]);
        panel.prev.disabled = panel.next.disabled = options.length < 2;
      }
      const key = canFly() ? 'all' : 'team';
      if (key !== modeKey) {
        modeKey = key;
        panel.options(panel.mode, modes.filter(m=>m !== 'ghost' || canFly()).map(m=>[m,modeNames[m]]));
      }
      panel.target.value = p?.id || '';
      panel.target.disabled = !options.length;
      panel.mode.value = effectiveMode();
      const hint = mode === 'ghost'
        ? t('Fly with WASD, ascend with E, descend with Q. Drag to look and scroll to change speed.',
            'WASD pour voler, E pour monter, Q pour descendre. Faites glisser pour regarder et utilisez la molette pour régler la vitesse.')
        : mode === 'third' ? t('Drag to orbit and scroll to change distance.','Glissez pour pivoter et utilisez la molette pour régler la distance.')
        : t('Look through the eyes of the selected player.','Voir à travers les yeux du joueur sélectionné.');
      if (panel.mode.title !== hint) panel.mode.title = hint;
      panel.side.value = allowedSide();
      panel.side.disabled = !neutral();
      panel.takeover.hidden = !canTakeOver(p);
      panel.side.hidden = touch && !panel.takeover.hidden;
      panel.stats.setAttribute('aria-expanded', String(showStats));
      readouts.update(match(),p,mode,allowedSide(),showStats);
    }
    const originalFov = camera.fov;
    function watchData(actor) {
      if (!active() || !actor || !host.watchDebug) return null;
      const aim=host.aimPoint(actor), origin=actor.position;
      return host.watchDebug(actor,{x:aim.x-origin.x,y:aim.y-origin.y-host.eyeHeight(actor),z:aim.z-origin.z});
    }
    reset();
    function setSide(value) {
      if (!active() || !neutral() || !sides.includes(value)) return false;
      side = value;
      mode = effectiveMode();
      updateCamera();
      return true;
    }
    function setMode(value) {
      if (!active() || !modes.includes(value) || (value === 'ghost' && !canFly())) return false;
      mode = value;
      updateCamera();
      return true;
    }
    function follow(id) {
      if (!active() || !targets().some(p=>p.id === id)) return false;
      selected = id;
      updateCamera();
      return true;
    }
    function watchPlayer(id) {
      if (follow(id) && mode === 'ghost') setMode(defaultMode);
    }
    function canTakeOver(p) {
      return active() && !neutral() && !!p && allowed(p) && host.canTakeOver?.(p.id);
    }
    function takeOver(id = panel.target.value) {
      // The camera may have moved to another player during the gesture.
      if (id !== panel.target.value) return;
      const p = roster().find(actor => actor.id === id);
      if (canTakeOver(p)) host.takeOver(p.id);
    }
    function next(delta = 1) {
      const players = targets();
      if (!active() || !players.length || !Number.isInteger(delta)) return false;
      const index = players.indexOf(target());
      return follow(players[((index + delta) % players.length + players.length) % players.length].id);
    }
    function setHUD(visible) {
      if (!active()) return false;
      hud = !!visible;
      refresh();
      return true;
    }
    function setPose(values) {
      if (!active() || !values || typeof values !== 'object') return false;
      const fields = Object.keys(values);
      const allowed = ['fov', ...(mode === 'ghost' ? ['x','y','z','yaw','pitch'] : mode === 'third' ? ['distance','orbitYaw','orbitPitch'] : [])];
      if (!fields.every(k=>allowed.includes(k) && Number.isFinite(values[k]))) return false;
      updateCamera();
      if ('fov' in values) fov = clamp(values.fov, 20, 120);
      if ('distance' in values) distance = clamp(values.distance, .35, 16);
      if ('orbitYaw' in values) orbitYaw = values.orbitYaw;
      if ('orbitPitch' in values) orbitPitch = clamp(values.orbitPitch, -1.45, 1.45);
      for (const k of ['x','y','z']) if (k in values) position[k] = values[k];
      if ('yaw' in values) rotation.y = values.yaw;
      if ('pitch' in values) rotation.x = clamp(values.pitch, -1.55, 1.55);
      updateCamera();
      return true;
    }
    panel.side.onchange = () => setSide(panel.side.value);
    panel.mode.onchange = () => setMode(panel.mode.value);
    panel.target.onchange = () => watchPlayer(panel.target.value);
    panel.prev.onclick = () => { if (next(-1) && mode === 'ghost') setMode(defaultMode); };
    panel.next.onclick = () => { if (next(1) && mode === 'ghost') setMode(defaultMode); };
    let requestedOperator;
    panel.takeover.onpointerdown = () => { requestedOperator = panel.target.value; };
    panel.takeover.onclick = e => takeOver(e.detail ? requestedOperator : undefined);
    function toggleStats() {
      statsOpen = !statsOpen;
      refresh();
    }
    panel.stats.onclick = toggleStats;
    panel.hide.onclick = () => setHUD(false);
    window.addEventListener('keydown', e => {
      if (!active() || e.ctrlKey || e.metaKey || e.altKey || !blocked.has(e.code)) return;
      if (e.code === 'KeyR' && match().state.phase === 'matchEnd') return;
      if (e.code === 'Tab' && panel.dock.contains(e.target)) {
        // Let the browser move focus between panel controls, without opening the player's scoreboard.
        e.stopImmediatePropagation();
        return;
      }
      if (panel.bar.contains(e.target) && ['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (movement.includes(e.code)) pressed.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Tab') { statsHeld = true; refresh(); }
      if (e.code === 'KeyI') toggleStats();
      if (e.code === 'KeyY' && hud) takeOver();
      if (e.code === 'Space') next(e.shiftKey ? -1 : 1);
      if (e.code === 'KeyH') setHUD(!hud);
      if (e.code === 'KeyV') {
        const available = canFly() ? modes : modes.slice(0, 2);
        setMode(available[(available.indexOf(effectiveMode())+1) % available.length]);
      }
    }, true);
    window.addEventListener('keyup', e => {
      pressed.delete(e.code);
      if (e.code === 'Tab' && statsHeld) { statsHeld = false; refresh(); }
    }, true);
    function clearInput() {
      pressed.clear();
      look = null;
      if (flight) flight.clear();
    }
    window.addEventListener('blur', () => {
      clearInput();
      if (statsHeld) { statsHeld = false; refresh(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
    if (touch) {
      // Do not let a camera drag arm the player's native touch joystick.
      for (const name of ['touchstart','touchmove']) window.addEventListener(name, e => {
        if (active() && e.target.matches?.('[data-spectator-world]')) e.stopPropagation();
      },{capture:true,passive:true});
    }
    const insideControls = e => panel.dock.contains(e.target) || e.target.closest?.('button,select,input,a,[role="dialog"]');
    window.addEventListener('pointerdown', e => {
      if (!active() || insideControls(e) || e.button !== 0 || look) return;
      look = {id:e.pointerId, x:e.clientX, y:e.clientY, travel:0};
    }, true);
    window.addEventListener('pointerup', e => {
      if (look?.id !== e.pointerId) return;
      if (touch && !hud && look.travel < 9) setHUD(true);
      look = null;
    }, true);
    window.addEventListener('pointercancel', e => { if (look?.id === e.pointerId) look = null; }, true);
    window.addEventListener('pointermove', e => {
      if (!active() || !(look?.id === e.pointerId || document.pointerLockElement)) return;
      let dx = e.movementX, dy = e.movementY;
      if (look && e.pointerType === 'touch') {
        dx = e.clientX - look.x;
        dy = e.clientY - look.y;
        look.x = e.clientX;
        look.y = e.clientY;
      }
      if (look) look.travel += Math.hypot(dx,dy);
      if (mode === 'third') {
        orbitYaw -= dx * .004;
        orbitPitch = clamp(orbitPitch + dy * .004, -1.45, 1.45);
      } else if (mode === 'ghost') {
        rotation.y -= dx * .003;
        rotation.x = clamp(rotation.x - dy * .003, -1.55, 1.55);
      }
    }, true);
    window.addEventListener('wheel', e => {
      if (!active() || insideControls(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const scale = Math.exp(clamp(e.deltaY, -200, 200)*.002);
      if (mode === 'third') distance = clamp(distance*scale, .35, 16);
      if (mode === 'ghost') speed = clamp(speed/scale, .4, 80);
    }, {passive:false,capture:true});

    const api = {get active(){return active();}, get neutral(){return neutral();}, get mode(){return effectiveMode();},
      get scoped(){return !!botScope && !botScope.hidden;},
      get side(){return allowedSide();}, get target(){return active() ? target() : null;},
      updateCamera, reset, refresh, next, clearInput,
      tick(dt) { tick++; time += dt; },
      event(event) {
        if (event.type === 'roundStart') feedback.reset();
        if (event.type === 'damage') feedback.damage(match(),event);
        if (params.get('dbg') !== '1') return;
        journal.push({...event,tick});
        if (journal.length > 256) journal.shift();
      },
    };
    if (params.get('dbg') === '1') {
      const playerInfo = p => ({id:p.id, team:p.team, name:p.name, human:p.human, alive:p.alive, weapon:p.weapon, position:{...p.position}});
      root.__spectator = {
        state() {
          const info = host.info();
          return {...info, gameMode:info.mode, mode:effectiveMode(), active:active(), neutral:neutral(), side:allowedSide(),
            target:active() ? target()?.id ?? null : null, hud, round:match()?.state.round,phase:match()?.state.phase,
            tick,time,pose:{x:position.x,y:position.y,z:position.z,yaw:rotation.y,pitch:rotation.x,fov,
              ...(mode === 'third' ? {distance,orbitYaw,orbitPitch} : {})},roster:roster().map(playerInfo)};
        },
        targets:()=>active() ? targets().map(playerInfo) : [], follow, setSide, setMode, setPose, setHUD, next,
        watchDebug:()=>watchData(active() && target()),
        setWatchDebug(on) { watchOverlay?.set?.(on); refresh(); },
        manual:on=>host.manual(!!on),
        step(count=1) {
          if (!Number.isInteger(count) || count < 0 || count > 36000) throw Error('Expected 0–36000 simulation steps');
          for (let i=0;i<count;i++) host.step(1/60);
          return tick;
        },
        draw:()=>host.draw(), ready:()=>host.ready?.() ?? Promise.resolve(),
        events:()=>journal.map(e=>({...e})),
      };
    }
    return api;
  };
})(globalThis);

// Consume confirmed transitions once per packet, before prediction moves the
// local camera. Only use the data the server granted to this recipient.
export function createSnapshotCues(getPlayer, audio) {
  const tracks = new Map();
  return (snapshot, fresh, hidden = false) => {
    const {phase, elapsed} = snapshot;
    if (fresh || hidden || phase !== 'live' && phase !== 'planted') {
      for (const track of tracks.values()) track.actor.networkEquipment = null;
      tracks.clear();
      if (hidden || phase !== 'live' && phase !== 'planted') return;
    }
    for (const p of snapshot.players) {
      const actor = getPlayer(p.id);
      if (!actor || !p.position || !p.alive || !p.human) {
        if (actor) actor.networkEquipment = null;
        tracks.delete(p.id);
        continue;
      }
      const track = tracks.get(p.id) || {actor};
      tracks.set(p.id,track);
      const before = track.previous;
      const kit = p.observation ?? p;
      const gun = kit.ammo?.[p.weapon];
      const emit = (type, data) => audio?.emitGameplaySound?.({
        type, source:actor, position:p.position, local:!!p.movement, hearing:null, ...data,
      });
      const y = p.position.y - (!p.onGround && p.crouching ? CZ.movement.tuck : 0);
      if (before?.onGround && !p.onGround && y > before.position.y + .03) emit('jump');
      if (!p.onGround) track.peak = Math.max(track.peak ?? y,y);
      else if (track.peak != null) {
        const landingSpeed = Math.sqrt(2 * CZ.movement.gravity * Math.max(0,track.peak-y));
        // Damaging falls already have an authoritative damage event.
        if (landingSpeed > 2.5 && landingSpeed <= 13)
          emit('land',{landingSpeed, audioMaterial:audio?.audioMaterialAt?.(p.position)});
        track.peak = null;
      }
      if (before?.weapon === p.weapon && gun) {
        const oldKit = before.observation ?? before;
        const oldGun = oldKit.ammo?.[p.weapon];
        if (oldGun && kit.silencerUntil > elapsed && !oldKit.silencerUntil)
          emit('silencer',{weapon:p.weapon,enabled:!gun.silenced});
        if (oldGun && !!gun.burst !== !!oldGun.burst) emit('selector',{weapon:p.weapon});
        const bolt = p.weapon === 'apex_338' || p.weapon === 'bauer_recon';
        if (before.scopeLevel !== p.scopeLevel && !p.reload && !(bolt && (p.cooldown || before.cooldown)))
          emit('scope',{weapon:p.weapon});
      }
      track.previous = p;
      // Rejoining a primed throw restores the owner's hold without replaying
      // the pin sound. The existing equipment event stream owns the audio.
      let action = actor.networkEquipment;
      if (action && elapsed >= action.until) action = null;
      if (!action && p.movement?.heldGrenade)
        action = {item:p.movement.heldGrenade,clip:'hold',start:elapsed};
      for (const e of snapshot.equipment) {
        if (e.ownerId !== p.id || !grenadeIds.has(e.type)) continue;
        if (e.name === 'pin') action = {item:e.type,clip:'pullpin',start:elapsed};
        if (e.name === 'throw') action = {item:e.type,clip:'throw',start:p.drawUntil-CPEquipmentRules.throwSeconds,until:p.drawUntil};
      }
      if (action?.clip === 'pullpin' && elapsed-action.start >= CPEquipmentRules.pullPinSeconds)
        action = {item:action.item,clip:'hold',start:elapsed};
      if (action?.item === 'combat_knife' && p.weapon !== action.item) action = null;
      for (const e of snapshot.events) {
        if (e.type !== 'shot' || e.player !== p.id || e.weapon !== 'combat_knife' || p.weapon !== e.weapon) continue;
        if (!e.secondaryKnife) track.left = !track.left;
        const move = e.secondaryKnife ? 'stab' : track.left ? 'slash1' : 'slash2';
        action = {item:e.weapon,clip:move+(e.contact === 'hit' ? '_hit' : ''),start:e.time,until:elapsed+p.cooldown};
      }
      actor.networkEquipment = action;
    }
  };
}

// A read-only first-person view. Sampling the bot must never equip or fire a local gun.
function createSpectatorWeapon(game) {
  const { THREE, renderer, visual } = game;
  const lighting=visual?.equipment;
  let previousLight;
  const canvas = document.createElement('canvas');
  canvas.className = 'spectator-weapon';
  canvas.hidden = true;
  canvas.dataset.spectatorWorld = '';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  renderer.domElement.after(canvas);
  const ctx = canvas.getContext('2d');
  const poseCanvas = document.createElement('canvas');
  // Like the Solo view, crop CPU-side so a switch never uploads an entire
  // high-resolution sleeve or weapon atlas to draw a single pose.
  const poseCtx = poseCanvas.getContext('2d', {willReadFrequently:true});
  let request = null, current = null, key = null, subject = null, matchState = null, printedError = null;

  let previousAtlas, previousFrame, muzzleNDC, shotImpact;
  let defuse = null;
  let network, previousAim = 0;
  // Only network FPV actors supply these presentation clocks. The offline
  // observer continues to sample the simulated bot's draw/reload/cooldown.
  function networkAction(actor, atlas, suppressed, elapsed) {
    const {weapon, networkWeapon:motion} = actor;
    const {frames:clips, frameEnds:ends} = atlas;
    const suffix = suppressed ? 'Suppressed' : '';
    if (!motion || !clips['aim'+suffix]) return;
    if (network?.actor !== actor || network.atlas !== atlas) {
      network = {actor, atlas, age:Infinity, shots:0};
    }
    const {aim, lowering, silencerProgress:change, shotAge:age} = motion;
    const reload = actor.reload?.weapon === weapon;
    const delivered = !suppressed && !!clips.lower;
    const moving = aim > 0 && (aim < 1 || change != null || reload) && clips['raise'+suffix];
    let shot, duration, firing = false;
    // Match the native Vintage strips, including their final resting cel.
    // A short aimed shot cannot restart a longer hip strip when lowering.
    if (Number.isFinite(age)) {
      const fresh = age < network.age || !!shotImpact;
      if (fresh) {
        network.shots++;
        network.transition = aim > 0 && aim < 1;
      }
      const prefix = delivered ? ['fire','halfFire','almostFire','aimFire'][Math.round(aim*3)] :
        aim >= .5 ? 'aimFire' : 'fire';
      const rounds = actor.ammo?.[weapon]?.ammo;
      const side = weapon === 'moretti_twin_40' ? (rounds%2 ? 'Left' : 'Right') : '';
      const empty = rounds === 0 || (side === 'Left' && rounds === 1) ? 'Empty' : '';
      const variation = (network.shots-1) % (clips[prefix+'3'+suffix] ? 3 : 2);
      shot = [prefix+side+empty+suffix, prefix+side+suffix, prefix+suffix].find(name=>clips[name]);
      if (variation && shot === prefix+suffix && clips[prefix+(variation+1)+suffix]) shot = prefix+(variation+1)+suffix;
      duration = ends[shot]?.at(-1) ?? ends['fire'+suffix]?.at(-1) ?? CZ.weaponProfile(weapon)?.cycleTime;
      if (fresh) network.duration = duration;
      firing = !!shot && !reload && change == null && age < duration && age < network.duration;
    }
    network.age = age;
    if (moving) {
      if (!delivered) {
        const flash = firing && clips['raiseFire'+suffix];
        return {clip:(flash ? 'raiseFire' : 'raise')+suffix, progress:aim, aim, raising:true};
      }
      if (!firing || !network.transition || age >= (ends[shot]?.at(-2) ?? duration)) {
        return {clip:lowering ? 'lower' : 'raise', progress:lowering ? 1-aim : aim, aim, raising:true};
      }
    }
    if (change != null && clips.attach && clips.detach)
      return {clip:suppressed ? 'detach' : 'attach', progress:change, aim:0};
    if (reload) return;
    if (firing) return {clip:shot, progress:age/duration, aim};
    if (aim > 0) {
      const clip = 'aim'+suffix, duration = ends[clip]?.at(-1);
      return {clip, aim, progress:duration ? (elapsed % duration)/duration : 0};
    }
  }

  function paint() {
    if (!subject || !current || game.spectator?.scoped) {
      if (network) canvas.removeAttribute('data-aimed');
      network = null;
      previousAim = 0;
      canvas.hidden = true;
      return;
    }
    const actor = subject, atlas = current, state = matchState;
    const {reload, networkEquipment:equipment} = actor;
    const weapon = defuse ? 'defuse' : firstPersonItem(actor,state.objective);
    const objective = defuse ? 'defuse' : state.objective?.actor === actor.id && state.objective.action;
    const suppressed = actor.ammo?.[weapon]?.silenced;
    const action = !objective && !equipment && !actor.primedGrenade && !(actor.drawUntil > state.elapsed) &&
      networkAction(actor,atlas,suppressed,state.elapsed);
    const aim = action?.aim || 0;
    if (network && showHipCrosshair(aim) !== showHipCrosshair(previousAim))
      canvas.toggleAttribute('data-aimed',!showHipCrosshair(aim));
    let clip = suppressed && atlas.frames.idleSuppressed ? 'idleSuppressed' : 'idle';
    let progress = 0;
    if (defuse) {
      ({clip,progress} = defuse);
    } else if (objective === 'plant') {
      clip = 'plant';
      progress = state.objective.progress / state.objective.required;
    } else if (equipment) {
      clip = equipment.clip;
      const duration = atlas.frameEnds[clip]?.at(-1) || 1;
      progress = (state.elapsed-equipment.start)/duration;
      if (clip === 'throw') progress = throwProgress(atlas,progress);
      if (clip === 'hold') progress %= 1;
    } else if (actor.primedGrenade) {
      const remaining = actor.primedGrenade.remaining;
      clip = remaining > 0 ? 'pullpin' : 'hold';
      if (remaining > 0) progress = 1 - remaining / CPEquipmentRules.pullPinSeconds;
    } else if (actor.drawUntil > state.elapsed) {
      clip = suppressed && atlas.frames.drawSuppressed ? 'drawSuppressed' : 'draw';
      progress = 1 - (actor.drawUntil - state.elapsed) / CZ.botDrawSeconds;
    } else if (action) {
      ({clip,progress} = action);
    } else if (reload?.weapon === weapon) {
      clip = suppressed && atlas.frames.reloadSuppressed ? 'reloadSuppressed' :
        atlas.frames.reload ? 'reload' : (atlas.frames.reloadInsert ? 'reloadInsert' : 'reload');
      progress = 1 - reload.remaining / reload.duration;
      if (actor.networkWeapon) {
        const gun = CZ.weaponProfile(weapon);
        if (gun?.reloadShell && atlas.frames.reloadStart && atlas.frames.reloadInsert) {
          const age = reload.duration-reload.remaining;
          const start = age < gun.reloadStart;
          clip = start ? 'reloadStart' : 'reloadInsert';
          progress = start ? age/gun.reloadStart : ((age-gun.reloadStart)/gun.reloadShell)%1;
        } else if (atlas.paintedPistol) {
          const empty = reload.empty ? 'Empty' :
            weapon === 'moretti_twin_40' && actor.ammo[weapon].ammo === 1 ? 'LeftEmpty' : '';
          const variant = 'reload'+empty+(suppressed ? 'Suppressed' : '');
          if (atlas.frames[variant]) clip = variant;
        }
      }
    } else if (state.elapsed <= actor.muzzleUntil && actor.cooldown > 0) {
      clip = suppressed && atlas.frames.fireSuppressed ? 'fireSuppressed' :
        weapon === 'combat_knife' && atlas.frames.attack ? 'attack' : 'fire';
      if (weapon === 'moretti_twin_40') {
        const side = actor.ammo[weapon].ammo % 2 ? 'fireLeft' : 'fireRight';
        if (atlas.frames[side]) clip = side;
      }
      const cycle = CZ.weaponProfile(weapon)?.cycleTime || .4;
      progress = 1 - actor.cooldown / cycle;
    }
    if (!atlas.frames[clip]?.length) clip = atlas.frames.idle ? 'idle' : Object.keys(atlas.frames)[0];
    const frames = atlas.frames[clip], ends = atlas.frameEnds[clip];
    const fraction = Math.max(0, Math.min(1, progress || 0));
    const index = action?.raising ? Math.round(fraction * (frames.length - 1)) :
      Math.min(frames.length - 1, ends ? ends.filter(t => t <= ends.at(-1) * fraction).length : Math.floor(fraction * frames.length));
    const f = frames[index], [width,height] = atlas.hudSize || [f.w,f.h];
    const view = renderer.domElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(view.clientWidth*dpr)), ch = Math.max(1, Math.round(view.clientHeight*dpr));
    const isC4Plant = objective === 'plant' && !!atlas.objectiveOverlay && !!f.c4;
    if (!shotImpact && !network?.kick && aim === previousAim && !isC4Plant && !canvas.hidden && current === previousAtlas && f === previousFrame &&
        canvas.width === cw && canvas.height === ch && previousLight===lighting?.revision) return;
    previousAim = aim;
    previousLight=lighting?.revision;
    previousAtlas = current;
    previousFrame = f;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.clearRect(0,0,cw,ch);
    const nonFirearm = objective || ['combat_knife','c4','defuse','ballistic_shield','frag_grenade','stun_grenade','smoke_grenade'].includes(weapon);
    let scale = Math.min(cw/width, ch/height) * (nonFirearm ? 1 : .8);
    // The suppressor strips span both edges. Keep the off-hand sleeve on
    // the left edge throughout the gesture, including trimmed Vintage cels.
    const adjusting = action && (clip === 'attach' || clip === 'detach');
    if (adjusting) scale = cw/(width-4);
    // Start from the observer's existing hip placement. At full aim the
    // authored sight pivot is centered even on a narrow or ultrawide canvas.
    if (aim) scale += (ch/height - scale) * aim;
    const w = width*scale, h = height*scale;
    const centered = adjusting || objective || weapon === 'moretti_twin_40' || weapon === 'c4' || weapon === 'ballistic_shield';
    const base = {x:centered ? (cw-w)/2 : (cw-w)*(1-.5*aim),y:ch-h,w,h,margin:0};
    if (aim) alignSight(base,weapon,aim,suppressed);
    const referenceClip = shotImpact && !action ? clip : VintageAssets.restingBarrelClip(atlas.frames,suppressed);
    const tip = shotImpact && !action ? f.muzzle : atlas.frames[referenceClip]?.[0]?.muzzle;
    const target = shotImpact && !action ? shotImpact : [cw/2,ch/2];
    const pose = nonFirearm || adjusting ? base : VintageAssets.alignBarrel(base,[cw,ch],[width,height],weapon,tip,referenceClip,target,1-aim);
    if (action && shotImpact) {
      const stage = /^raise/.test(clip) ? (aim >= .8 ? 'aim' : aim >= .25 ? 'half' : 'fire') : clip;
      const fired = VintageAssets.alignBarrel(base,[cw,ch],[width,height],weapon,f.muzzle,stage,shotImpact);
      network.kick = {clip, start:network.age, x:fired.x-pose.x, y:fired.y-pose.y, w:fired.w-pose.w, h:fired.h-pose.h};
    }
    if (network?.kick) {
      const kick = network.kick, age = network.age-kick.start;
      if (action && kick.clip === clip && age >= 0 && age < .1) {
        const weight = 1-age/.1;
        pose.x += kick.x*weight; pose.y += kick.y*weight;
        pose.w += kick.w*weight; pose.h += kick.h*weight;
      } else network.kick = null;
    }
    shotImpact = null;
    scale = pose.w/width;
    const x = pose.x + (f.ox || 0)*scale, y = pose.y + (f.oy || 0)*scale;
    const cellKey = [f.x,f.y,f.w,f.h].join(',');
    const hd = atlas.vintageCells?.[cellKey];
    const gunCell = clip === 'throw' ? null : atlas.vintageGunCells?.[cellKey];
    if (atlas.vintageCells) {
      if (hd || (gunCell && atlas.gunImage)) {
        const density = atlas.vintageDensity || (hd ? hd[0][2] / (hd[3]-hd[1]) : (gunCell[0][2] / (gunCell[3]-gunCell[1])));
        const pw = Math.max(1, Math.round(density * f.w)), ph = Math.max(1, Math.round(density * f.h));
        if (poseCanvas.width !== pw || poseCanvas.height !== ph) {
          poseCanvas.width = pw; poseCanvas.height = ph;
        } else poseCtx.clearRect(0,0,pw,ph);
        if (gunCell && atlas.gunImage) {
          const [gs,gx,gy,gr,gb] = gunCell;
          poseCtx.drawImage(atlas.gunImage,...gs,gx*density,gy*density,(gr-gx)*density,(gb-gy)*density);
        }
        if (hd) {
          const [source,left,top,right,bottom] = hd;
          poseCtx.drawImage(atlas.image,...source,left*density,top*density,(right-left)*density,(bottom-top)*density);
        }
        const painted=lighting ? lighting.paint(poseCanvas,atlas,f,hd,gunCell,density,objective||weapon) : poseCanvas;
        ctx.drawImage(painted,0,0,pw,ph,x,y,f.w*scale,f.h*scale);
      }
    } else ctx.drawImage(atlas.image,f.x,f.y,f.w,f.h,x,y,f.w*scale,f.h*scale);
    if (isC4Plant) {
      const digits = atlas.codeEntry?.findLast(([at]) => fraction >= at);
      const text = digits?.[1] || '';
      const light = digits && digits === atlas.codeEntry.at(-1) ? 'red_100' : null;
      if (text || light) {
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.scale(pose.w / width, pose.h / height);
        VintageAssets.drawC4Overlay(ctx, atlas.objectiveOverlay, f.c4, text, light);
        ctx.restore();
      }
    }
    // Anchors are in the full HUD frame, including the trimmed cell's offset.
    muzzleNDC = f.muzzle && (hd || (gunCell && atlas.gunImage) || !atlas.vintageCells) ? [
      2 * (x + (f.muzzle[0] - (f.ox || 0)) * scale) / cw - 1,
      1 - 2 * (y + (f.muzzle[1] - (f.oy || 0)) * scale) / ch,
    ] : null;
    canvas.dataset.frame = clip + '/' + index;
    canvas.dataset.weapon = weapon;
    canvas.hidden = false;
  }

  function update(actor, state, camera, end) {
    // The objective releases its actor immediately. Finish the gesture on
    // the same actor's clock, including when several packets are identical.
    const {objective,elapsed,round} = state;
    if (objectiveItem(actor,objective) === 'defuse') {
      const prefix = (actor.observation ?? actor).hasDefusalKit ? 'kit' : 'nokit';
      defuse = {prefix, clip:prefix+'_full', progress:objective.progress/objective.required,
        round, time:elapsed, weapon:actor.weapon};
    } else if (defuse) {
      if (!current || !actor || actor !== subject || actor.alive === false || defuse.round !== round ||
          elapsed < defuse.time || !objective?.planted || objective.resolution === 'exploded' ||
          actor.weapon !== defuse.weapon || actor.reload || actor.primedGrenade || actor.networkEquipment ||
          actor.scoped || actor.networkWeapon?.aim || end || actor.muzzleUntil > elapsed) {
        defuse = null;
      } else {
        if (defuse.offset == null) {
          const done = objective.resolution === 'defused';
          defuse.clip = defuse.prefix + (done ? '_done' : '_abort');
          defuse.offset = done ? 0 : defuseAbortTime(current,defuse.prefix,defuse.progress);
          defuse.time = elapsed;
        }
        const duration = current.frameEnds[defuse.clip].at(-1);
        const age = elapsed - defuse.time + defuse.offset;
        if (age + 1e-9 >= duration) defuse = null;
        else defuse.progress = age/duration;
      }
    }
    subject = actor;
    matchState = state;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    shotImpact = end && VintageAssets.screenImpact(camera,end,
      Math.round(renderer.domElement.clientWidth*dpr),Math.round(renderer.domElement.clientHeight*dpr));
    const item = defuse ? 'defuse' : firstPersonItem(actor,state.objective);
    const skin = actor?.skin || (actor?.team === 'OPS' ? 'gi_7' : 'jackal_crew');
    const view = item && gearViewKey(VintageAssets,{skin,team:actor.team},actor,item);
    const next = view || item || null;
    if (next !== key) {
      key = next;
      current = request = printedError = null;
      if (!next) previousAtlas = previousFrame = null;
      // Draw the very first frame from the round's retained HD atlas. The
      // general atlas LRU may have rotated past this teammate long ago.
      if (view) current = (game.networkGear ?? game.vintageAssets)?.preparedView?.(view);
      if (next && !current) {
        const pending = !view ? VintageAssets.loadItem(THREE,item) :
          game.networkGear?.acquire(item,view) ?? VintageAssets.loadView(THREE,item,view);
        request = pending.then(atlas => {
          if (key === next) { current = atlas; paint(); }
        }).catch(error => {
          if (key === next) { printedError = error; console.error('Spectator weapon',error); }
        });
      }
    }
    paint();
  }
  function muzzleWorld(camera, end) {
    if (canvas.hidden || !muzzleNDC) return null;
    // Place the painted muzzle in front of the lens, short of a close impact.
    const point = end.clone().applyMatrix4(camera.matrixWorldInverse);
    const depth = Math.max(camera.near * 1.05, Math.min(.5, -point.z * .8));
    point.set(muzzleNDC[0], muzzleNDC[1], .5).applyMatrix4(camera.projectionMatrixInverse);
    return point.multiplyScalar(-depth / point.z).applyMatrix4(camera.matrixWorld);
  }
  return { update, muzzleWorld, async ready() { await request; if (printedError) throw printedError; } };
}

export { createSpectatorWeapon };
