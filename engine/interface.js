import { ROUND_RADIO } from './radio.js';
import { MATCH_ROUND_CONFIG } from './rules/config.js';
import { CP_WEAPON_DATA } from './combat/arsenal.js';
import { itemLabel } from './audio/scene.js';

function installMatchRoundUI(G, rounds, radar) {
  const make = (tag, className, value) => {
    const element = document.createElement(tag);
    element.className = className;
    if (value) element.textContent = value;
    return element;
  };
  const names = {
    get OPS() { return CPIdentity.name('OPS'); }, get MRC() { return CPIdentity.name('MRC'); }, vip: 'VIP',
    get spectator() { return t('Spectator','Spectateur'); },
  };
  const defusal = rounds.mode === 'defusal';
  const vip = rounds.mode === 'vip';
  const fr = () => window.CZMapLanguage?.language === 'fr';
  const t = (en, french) => fr() ? french : en;
  const symbols = new URL('assets/hud/symbols.svg',document.baseURI);
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    svg.setAttribute('class', 'match-icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', symbols.href + '#' + name);
    svg.append(use);
    return svg;
  }
  const root = make('section', 'cp-round-ui');
  root.setAttribute('aria-label', (window.__CHOKEPOINT_MAP?.name || rounds.mapName) + ' match');
  const score = make('div', 'cp-match-score');
  const opsScore = make('span', 'match-team-score');
  const time = make('strong', 'match-clock');
  const mrcScore = make('span', 'match-team-score');
  score.append(opsScore, time, mrcScore);
  const status = make('p', 'cp-match-status');
  const objective = make('p', 'cp-match-objective');
  const objectiveText = make('span', '');
  objective.append(icon(defusal ? 'charge' : 'escort'), objectiveText);
  const prompt = make('p', 'cp-match-prompt');
  const promptText = make('span', '');
  const progress = make('progress', 'match-action-progress');
  progress.max = 1;
  prompt.append(promptText, progress);
  const promptLive = make('span', 'cp-match-instructions');
  const money = make('button', 'cp-match-money');
  money.type = 'button';
  money.onclick = () => openShop();
  const playerInfo = make('div', 'match-player-info');
  const vitals = make('div', 'match-vitals');
  function vital(symbol) {
    const cell = make('span', 'match-vital');
    const value = make('b', '');
    const label = make('small', '');
    cell.append(icon(symbol), value, label);
    vitals.append(cell);
    return {cell, value, label};
  }
  const hp = vital('medkit'), armor = vital('vest');
  const kit = make('span', 'match-kit');
  vitals.append(kit);
  const ammo = make('div', 'match-ammo');
  const ammoCue = make('small', 'match-ammo-cue');
  const weaponName = make('span', 'match-weapon-name');
  const ammoRow = make('div', 'match-ammo-row');
  const magazine = make('b', ''), reserve = make('span', '');
  ammoRow.append(magazine, reserve);
  const heldLine = make('div','cp-held'), heldIcon = make('span','');
  heldLine.append(heldIcon,weaponName);
  ammo.append(ammoCue, heldLine, ammoRow);
  const corner = make('div', 'cp-match-corner');
  const killFeed = make('div', 'cp-kill-feed');
  const radioMenu = make('section', 'cp-radio-menu');
  // Keep the external SVG mounted so it is ready on the first frame of the menu.
  const radioHeading = make('strong', 'radio-heading');
  const radioTitle = document.createTextNode('');
  radioHeading.append(icon('radio'), radioTitle);
  const radioTabs = make('nav', 'radio-groups');
  const radioCommands = make('section', 'radio-commands');
  const radioClose = make('button', 'radio-close');
  radioClose.type = 'button';
  radioClose.onclick = closeRadio;
  radioMenu.append(radioHeading, radioTabs, radioCommands, radioClose);
  const radioCaption = make('p', 'cp-radio-caption');
  const radioMarker = make('span', 'cp-radio-marker', '!');
  radioCaption.setAttribute('role', 'status');
  radioMenu.setAttribute('aria-label', 'Team radio');
  radioMarker.setAttribute('aria-hidden', 'true');
  radioMenu.hidden = radioCaption.hidden = radioMarker.hidden = true;
  const menuKeys = ['KeyZ', 'KeyX', 'KeyC'];
  const radioOpener = make('button', 'match-radio-opener');
  radioOpener.type = 'button';
  radioOpener.append(icon('radio'), 'Radio');
  radioOpener.onclick = () => showRadio(0);
  const markerPoint = G.camera.position.clone();
  let radioGroup = -1, captionUntil = 0, markerSender = null;
  let menuEscapeAt = -Infinity, radioUnlockAt = -Infinity;
  const left = make('div', 'match-navigation');
  left.append(radar.element, objective, radioOpener, radioMenu);
  playerInfo.append(radioCaption, money, vitals);
  root.append(left, playerInfo, ammo, radioMarker);
  killFeed.setAttribute('role', 'log');
  killFeed.setAttribute('aria-label', 'Eliminations');
  killFeed.setAttribute('aria-live', 'polite');
  corner.append(killFeed);
  const scoreboard = make('section', 'cp-match-scoreboard');
  const shop = make('section', 'cp-match-shop');
  const replay = make('section', 'cp-match-replay');
  const replayTitle = make('h2', '', 'Play again');
  replay.append(replayTitle);
  const shopTitle = make('h2', '', 'Buy equipment');
  const shopFunds = make('p', 'cp-shop-funds');
  const shopList = make('div', 'cp-shop-list');
  const shopHeader = make('header', 'cp-shop-header');
  shopHeader.append(shopTitle, shopFunds);
  shop.setAttribute('aria-labelledby', 'match-shop-title');
  shopTitle.id = 'match-shop-title';
  const shopPreview = make('div', 'cp-shop-preview');
  const previewLabel = make('span', ''), previewValue = make('b', '');
  const previewArt = make('span',''), previewDetail = make('div','cp-preview-detail');
  const previewItem = make('span','');
  previewDetail.append(previewItem,previewLabel,previewValue);
  shopPreview.append(previewArt, previewDetail);
  const shopActions = make('footer', 'cp-shop-actions');
  const shopFeedback = make('p', 'cp-shop-feedback');
  shopFeedback.setAttribute('role', 'status');
  shop.append(shopHeader, shopList, shopPreview, shopFeedback, shopActions);
  root.append(score, status, corner, prompt, promptLive, scoreboard, shop, replay);
  document.body.append(root);

  const title = document.querySelector('.m-title');
  const titleTeam = make('div', 'cp-title-teams');
  titleTeam.setAttribute('role', 'group');
  titleTeam.setAttribute('aria-label', 'Choose a team');
  const sideButtons = [];
  for (const side of rounds.teamChoices) {
    const titleButton = make('button', 'btn', names[side]);
    titleButton.type = 'button';
    titleButton.dataset.team = side;
    titleButton.addEventListener('click', () => rounds.setTeam(side));
    titleTeam.append(titleButton);
    sideButtons.push([side, titleButton]);

    const replayButton = make('button', 'btn', names[side] + (side === 'OPS' ? ' · J' : side === 'MRC' ? ' · K' : ''));
    replayButton.type = 'button';
    replayButton.dataset.team = side;
    replayButton.addEventListener('click', () => replayAs(side));
    replay.append(replayButton);
  }
  const actions = title?.querySelector('.m-actions');
  const operatorPickers = document.querySelectorAll('.menu .operator-picker');
  if (actions) (title.querySelector('.operator-picker') || actions).before(titleTeam);
  if (actions) {
    const practice = make('a', 'btn arsenal-practice', 'Arsenal practice');
    const destination = new URL('chokepoint.html?map=proving-grounds&variant=practice',location.href);
    destination.searchParams.set('weapon', 'apex_338');
    practice.href = destination.href;
    actions.append(practice);
    const controls = title.querySelector('.m-legend > div');
    const aim = controls?.querySelector('span:nth-child(4)');
    if (aim) aim.textContent = 'RMB · Hold to aim';
    controls?.append(make('span', '', 'RMB · Cycle sniper zoom'), make('span', '', 'T · Weapon mode'));
  }
  writeTitle('.m-premise', rounds.titlePremise ?? (defusal
    ? 'Mercs plant the C4 at A or B. Spec-Ops defend both sites and defuse the bomb if it is planted.'
    : 'Rescue the hostages as Spec-Ops or defend the freight depot as Mercs.'));
  writeTitle('.m-note', vip ? t('Offline VIP Escort','Escorte de VIP hors ligne') :
    defusal ? t('Offline Bomb Defusal','Désamorçage hors ligne') : t('Offline Hostage Rescue','Sauvetage d’otages hors ligne'));
  writeTitle('.m-legend > div:nth-child(2) > span:first-child', vip ? t('E · Pick up','E · Ramasser') :
    defusal ? 'E · Plant / defuse / pick up' : 'E · Escort hostage / pick up');
  writeTitle('.m-legend > div:nth-child(2) > span:nth-child(4)', 'Ctrl · Crouch');
  title?.querySelector('.m-legend > div:nth-child(2)')?.append(make('span', '', 'Z / X / C · Team radio'));
  title?.querySelector('.m-legend > div:nth-child(2)')?.append(make('span', '', window.CZMapLanguage?.language === 'fr'
    ? 'M · Radar hybride / rétro · Alt · Vue large · U · Drone Spec-Ops'
    : 'M · Hybrid / retro radar · Alt · Overview · U · Spec-Ops drone'));
  function writeTitle(selector, value) {
    const element = title?.querySelector(selector);
    if (element) element.textContent = value;
  }
  function replayAs(side) {
    if (rounds.state.phase !== 'matchEnd') return;
    if (side) rounds.setTeam(side);
    else rounds.reset();
    if (G.input.mode === 'lock') G.input.requestLock?.();
  }

  let open = false, showScore = false, cursor = 0, buttons = [], category = 0, moneyShown = null;
  let relockShop = false, replayOpened = false;
  let shopUnlockPending = false, shopEscapeHeld = false, relockAfterEscape = false;
  function write(node, value) { if (node.textContent !== value) node.textContent = value; }
  function clock(seconds) {
    const t = Math.ceil(Math.max(0, seconds || 0));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }
  function rallyName(player) {
    if (player.human || player.id === rounds.human?.id) return t('You','Vous');
    if (player.id === 'human') return t('You (original)','Vous (départ)');
    const suffix = String(player.id || '').match(/(\d+)$/);
    const team = player.team || 'Player';
    return player.name || (suffix ? team + ' ' + (Number(suffix[1]) + 1) : player.id || 'Unknown');
  }
  function closeRadio() {
    radioGroup = -1;
    radioMenu.hidden = true;
  }
  function showRadio(index) {
    if (!rounds.human?.alive || open || showScore || !['freeze','live','planted'].includes(rounds.state.phase)) return;
    radioGroup = index;
    radioTitle.data = t('Team radio','Radio d’équipe');
    radioMenu.setAttribute('aria-label', radioTitle.data);
    radioTabs.replaceChildren();
    [t('Team','Équipe'), t('Group','Groupe'), t('Reports','Rapports')].forEach((name, i) => {
      const tab = make('button', '');
      tab.type = 'button';
      tab.append(make('kbd', '', menuKeys[i].slice(-1)), ' ' + name);
      tab.setAttribute('aria-pressed', String(i === index));
      tab.onclick = () => showRadio(i);
      radioTabs.append(tab);
    });
    radioCommands.replaceChildren();
    ROUND_RADIO.menus[index].forEach((id, slot) => {
      const row = make('button', 'radio-command');
      row.type = 'button';
      row.dataset.command = id;
      const line = ROUND_RADIO.lines[id];
      row.append(make('kbd', '', String(slot + 1)), (fr() ? line.fr?.menu : line.menu) || rounds.radio.caption(id, rounds.human.team));
      row.onclick = () => { rounds.radio.command(id); closeRadio(); };
      radioCommands.append(row);
    });
    radioClose.replaceChildren(make('kbd', '', t('0 / Esc','0 / Échap')), ' ' + t('Close','Fermer'));
    radioMenu.hidden = false;
  }
  G.events.on('radio:clear', () => {
    closeRadio();
    markerSender = null;
    radioCaption.hidden = radioMarker.hidden = true;
  });
  G.events.on('radio:message', ({sender, team, text}) => {
    radioCaption.textContent = (sender ? rallyName(sender) : team + ' Radio') + ' · ' + text;
    radioCaption.hidden = false;
    captionUntil = rounds.state.elapsed + Math.max(2, text.length * .08);
    markerSender = sender && !sender.human ? sender : null;
  });
  function updateRadio() {
    if (!rounds.human?.alive || !['freeze','live','planted'].includes(rounds.state.phase) || open || showScore) closeRadio();
    if (rounds.state.elapsed >= captionUntil) radioCaption.hidden = true;
    radioMarker.hidden = true;
    if (radioCaption.hidden || !markerSender?.alive) return;
    const pos = markerSender.position;
    markerPoint.set(pos.x, pos.y + 2.1, pos.z).project(G.camera);
    if (Math.abs(markerPoint.x) > 1 || Math.abs(markerPoint.y) > 1 || Math.abs(markerPoint.z) > 1) return;
    radioMarker.style.left = (markerPoint.x + 1) * 50 + '%';
    radioMarker.style.top = (1 - markerPoint.y) * 50 + '%';
    radioMarker.hidden = false;
  }
  const feed = CPCombatUI.killFeed(killFeed,rallyName);
  G.events.on('match:roundEvent', event => {
    if (event.type === 'roundStart') feed.clear();
    if (event.type === 'death') feed.death(event,rounds.state.players,rounds.human?.id);
  });
  function shopCursor(scroll = true) {
    const selected = buttons[cursor];
    buttons.forEach((button, index) => button.classList.toggle('selected', index === cursor));
    if (scroll) selected?.scrollIntoView({block:'nearest'});
    const item = selected?.item;
    shopPreview.hidden = !item;
    if (!item) return;
    if (item.category) {
      const offers = CZ.buyMenu(rounds.human.team,item.category,rounds.items());
      CPCombatUI.putIcon(previewArt,offers[0]?.id,'buy');
      write(previewItem,buyLabel(item.label));
      write(previewLabel,t('Items in category','Articles dans la catégorie'));
      write(previewValue,String(offers.length));
      return;
    }
    const reason = unavailable(item);
    const balance = rounds.human.money - item.price;
    CPCombatUI.putIcon(previewArt,item.id,'buy');
    write(previewItem,buyLabel(item.id) + ' · $' + item.price);
    write(previewLabel, reason ? t('Availability','Disponibilité') : balance < 0 ? t('Short by','Il manque') : t('After purchase','Solde après achat'));
    write(previewValue, reason || '$' + Math.abs(balance));
  }
  function unavailable(item) {
    return CPCombatUI.unavailable(item,rounds.human,MATCH_ROUND_CONFIG);
  }
  function buyLabel(id) {
    return CPCombatUI.itemName(id);
  }
  function paintShop() {
    if (!open) return;
    const offers = rounds.items();
    const entries = CZ.buyMenu(rounds.human.team, category, offers);
    const heading = category && CZ.buyMenu(rounds.human.team,0,offers).find(e => e.category === category);
    write(shopTitle, heading ? t('Buy / ','Achat / ') + buyLabel(heading.label) : t('Buy menu','Menu d’achat'));
    write(shopFunds, '$' + Math.floor(rounds.human.money));
    buttons = entries.map((entry, index) => {
      const button = make('button','cp-shop-item');
      button.type = 'button';
      button.item = entry;
      button.dataset.key = entry.key;
      button.dataset.slot = entry.slot || 'menu';
      const key = make('kbd','cp-shop-key',String(entry.key));
      const label = make('span','cp-shop-label',buyLabel(entry.category ? entry.label : entry.id));
      button.append(key, label);
      if (entry.slot) {
        const ammo = entry.slot === 'ammo';
        const reason = unavailable(entry);
        const icon = CPCombatUI.icon(entry.id, 'buy', {variant:reason || rounds.human.money < entry.price ? 'dim' : 'base'});
        if (icon) button.append(icon);
        if (ammo && entry.weapon) label.append(make('small','cp-ammo-caliber',entry.ammoType + ' · +' + entry.count));
        const price = make('span','cp-ammo-price',reason || '$' + entry.price);
        button.append(price);
        button.setAttribute('aria-disabled',String(!!reason || rounds.human.money < entry.price));
      }
      const point = () => { if (cursor !== index) { cursor = index; shopCursor(false); } };
      button.onpointerenter = point;
      button.onfocus = point;
      button.onclick = () => { point(); choose(entry, false); };
      return button;
    });
    shopList.replaceChildren(...buttons);
    function action(key, name, activate) {
      const button = make('button', '');
      button.type = 'button';
      button.append(make('kbd', '', key), ' ' + name);
      button.onclick = activate;
      return button;
    }
    const footer = category ? [
      action('←', t('Back','Retour'), backToCategories),
      action(t('Enter','Entrée'), t('Buy','Acheter'), () => choose(buttons[cursor]?.item, false)),
    ] : [
      action('F1', buyLabel('autobuy'), () => choose({id:'autobuy'}, false)),
      action('F2', buyLabel('rebuy'), () => choose({id:'rebuy'}, false)),
    ];
    shopActions.replaceChildren(...footer, action('B', t('Close','Fermer'), closeShop));
    cursor = Math.max(0, Math.min(cursor, buttons.length - 1));
    shopCursor();
    moneyShown = rounds.human.money;
  }
  function purchase(id, fillReserve) {
    const human = rounds.human, number = rounds.state.round;
    void rounds.buy(id,{fillReserve}).then(ok => {
      if (rounds.human !== human || rounds.state.round !== number) return;
      const label = buyLabel(id);
      const offer = !ok && rounds.items().find(i => i.id === id);
      const broke = offer && human.money < offer.price;
      const message = ok ? (fr() ? 'Achat effectué · ' : 'Purchased · ') + label :
        broke ? (fr() ? 'Fonds insuffisants' : 'Insufficient funds') :
        fr() ? 'Achat impossible · ' + label : 'Purchase unavailable · ' + label;
      if (!ok) G.audio?.emitGameplaySound?.({type:'buy_denied',source:human,local:true});
      if (open) { write(shopFeedback,message); paintShop(); } else G.hud?.message?.(message,1.5);
    });
  }
  function choose(entry, keyboard = true) {
    if (!entry) return;
    if (entry.slot && (unavailable(entry) || rounds.human.money < entry.price)) {
      write(shopFeedback, unavailable(entry) || t('Insufficient funds','Fonds insuffisants'));
      G.audio?.emitGameplaySound?.({type:'buy_denied',source:rounds.human,local:true});
      return;
    }
    if (entry.category) {
      shopFeedback.textContent = '';
      category = entry.category; cursor = 0; paintShop(); return;
    }
    if (keyboard) closeShop();
    purchase(entry.id,true);
  }
  function backToCategories() {
    if (!category) return;
    shopFeedback.textContent = '';
    cursor = category - 1;
    category = 0;
    paintShop();
  }
  function openShop(section = 0) {
    if (!rounds.canBuy) {
      G.hud?.message?.(fr() ? 'Achats permis dans votre zone pendant la période d’achat.' :
        'Buy equipment in your team’s buy zone while buy time is open.', 2.5);
      return;
    }
    closeRadio();
    if (!open) relockShop = relockAfterEscape || G.input.mode === 'lock';
    relockAfterEscape = false;
    open = true;
    G.input.setGameplay?.(false);
    releaseShopLock();
    shop.hidden = false;
    category = section; cursor = 0;
    shopFeedback.textContent = '';
    paintShop();
  }
  // Deploy and Resume request pointer lock asynchronously. If B opened the
  // shop before the browser granted that request, release it on arrival.
  function releaseShopLock() {
    if (!open || document.pointerLockElement !== G.renderer.domElement) return;
    relockShop = true;
    shopUnlockPending = true;
    G.input.exitLock?.();
  }
  function restoreShopLock() {
    if (!relockAfterEscape || shopEscapeHeld || shopUnlockPending) return;
    relockAfterEscape = false;
    if (!open && G.game.state === 'playing') G.input.requestLock?.();
  }
  function closeShop() {
    if (open && G.game.state === 'playing') G.input.setGameplay?.(true);
    const relock = relockShop && G.game.state === 'playing' && rounds.state.phase !== 'matchEnd';
    open = false;
    relockShop = false;
    shop.hidden = true;
    if (relock) {
      relockAfterEscape = true;
      restoreShopLock();
    }
  }
  function drawScoreboard() {
    scoreboard.replaceChildren();
    for (const team of ['OPS', 'MRC']) {
      const group = make('div', 'cp-score-team');
      group.append(make('h3', '', team));
      const table = document.createElement('table');
      const header = document.createElement('tr');
      for (const s of [t('Player','Joueur'), t('K','É'), t('D','M'), defusal || vip ? t('Objectives','Objectifs') : t('Rescues','Sauvetages')]) header.append(make('th', '', s));
      table.append(header);
      for (const p of rounds.state.players.filter(p => p.team === team)) {
        const row = make('tr', p.alive ? '' : 'eliminated');
        for (const s of [rallyName(p), p.kills, p.deaths, p.points]) {
          row.append(make('td', '', String(s)));
        }
        if (defusal && rounds.human?.team === 'MRC' && team === 'MRC' && p.alive && rounds.state.objective.carrier === p.id) {
          const badge = make('span', 'cp-score-c4', 'C4');
          badge.prepend(CPCombatUI.icon('c4','stats'));
          row.firstElementChild.append(badge);
        }
        table.append(row);
      }
      group.append(table);
      scoreboard.append(group);
    }
  }
  function objectiveStatus(s, human) {
    const o = s.objective;
    if (vip) {
      if (o.vip.rescued) return t('VIP extracted','VIP évacué')+' · '+o.exit;
      if (!o.vip.alive) return t('VIP intercepted','VIP intercepté');
      const exits=o.exits.join(' / ');
      if (human.team==='MRC') return t('Intercept the VIP','Intercepter le VIP')+' · '+exits;
      if (human.isVip) return t('You are the VIP · Reach extraction','Vous êtes le VIP · Rejoignez l’extraction')+' · '+exits;
      return t('Escort the VIP','Escorter le VIP')+' · '+exits+' · '+Math.ceil(o.vip.health)+' '+t('HP','PV');
    }
    if (!defusal) {
      let escorted = 0, rescued = 0;
      for (const h of o.hostages) {
        if (h.rescued) rescued++;
        else if (h.leader === human.id && h.health > 0) escorted++;
      }
      if (s.phase === 'freeze')
        return human.team === 'OPS' ? t('Rescue hostages','Secourir les otages') : t('Guard hostages','Garder les otages');
      const count = t('Hostages','Otages') + '  ' + rescued + '/' + o.hostages.length;
      return escorted ? count + ' · ' + t('Escorting ','En escorte ') + escorted : count;
    }
    if (o.resolution) return (o.resolution === 'defused' ? t('Defused','Désamorcé') : t('Detonated','Explosé')) + ' · ' + o.site;
    if (o.planted) return (human.team === 'OPS' ? t('Defuse','Désamorcer') : t('Defend','Défendre')) + ' · ' + o.site;
    if (human.team === 'OPS') return t('Defend','Défendre') + ' ' + rounds.siteNames;
    if (o.carrier === human.id) return t('Plant C4','Poser le C4') + ' · ' + rounds.siteNames;
    return o.dropped ? t('Recover C4','Récupérer le C4') : t('Escort carrier','Escorter le porteur');
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function updateVital(reading, amount, label) {
    const next = String(Math.ceil(Math.max(0, amount)));
    if (reading.value.textContent && reading.value.textContent !== next && !reducedMotion.matches)
      reading.value.animate([{color:'#ffbd66'}, {color:'inherit'}], {duration:550});
    write(reading.value, next);
    write(reading.label, label);
  }
  function updatePlayer(human) {
    updateVital(hp, human.health, t('HP','PV'));
    updateVital(armor, human.armor, t('Armor','Armure'));
    hp.cell.classList.toggle('critical', human.health <= 25);
    const eq = G.cpEquipment;
    const badges = [];
    if (human.helmet && human.armor) badges.push(t('Helmet','Casque'));
    if (human.hasDefusalKit) badges.push(t('Kit','Trousse'));
    if (eq.nightVisionOn) badges.push('NV');
    write(kit, badges.join(' · '));
    const shield = eq.active === 'ballistic_shield';
    const held = eq.active || G.inventory.active;
    const gun = shield ? eq.ballisticShieldCompanion : held;
    const firearm = !!CP_WEAPON_DATA.guns[gun];
    const count = firearm ? G.weapon.ammo : human.grenades[held];
    CPCombatUI.putIcon(heldIcon,held,'stats',{suppressed:!shield && !!G.cpModes?.silenced});
    write(weaponName, (itemLabel(held, 'short_name') || t('Unarmed','Sans arme')) +
      (shield ? ' · ' + (itemLabel(gun, 'short_name') || '') : ''));
    write(magazine, count == null ? '' : String(count));
    write(reserve, firearm ? '/ ' + G.weapon.reserve : '');
    const low = firearm && count <= Math.max(1, Math.floor(G.weapon.magSize * .2));
    ammo.classList.toggle('low', low);
    let cue = '';
    if (shield && eq.ballisticShieldRaised) cue = t('Shield raised','Bouclier levé');
    else if (firearm && G.weapon.state === 'reloading') cue = t('Reloading','Recharge');
    else if (low && G.weapon.reserve > 0) cue = t('R · Reload','R · Recharger');
    else if (firearm && !count) cue = t('Empty','Vide');
    else if (firearm && !shield && G.cpModes?.silencerProgress != null) cue = t('Switching suppressor','Réglage du silencieux');
    else if (firearm && !shield && G.cpModes?.burst) cue = t('Burst','Rafale');
    else if (firearm && (shield ? eq.ballisticShieldSuppressed : G.cpModes?.silenced)) cue = t('Suppressed','Silencieux');
    write(ammoCue, cue);
  }
  let scoreFingerprint = '';
  let feedMatchState = rounds.state, feedRound = rounds.state.round;
  function update() {
    const playing = G.game.state === 'playing';
    for (const [side, button] of sideButtons) {
      const pressed = String((rounds.human?.isVip ? 'vip' : rounds.human?.team || 'spectator') === side);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
    }
    for (const picker of operatorPickers) picker.toggleAttribute('hidden', !rounds.human);
    root.hidden = !playing;
    document.body.classList.toggle('cp-observing', !!G.spectator?.active);
    if (!playing || !rounds.canBuy) closeShop();
    if (!playing) { closeRadio(); return; }
    updateRadio();
    const { state: s, human } = rounds;
    if (s !== feedMatchState || s.round !== feedRound) {
      feed.clear();
      feedMatchState = s; feedRound = s.round;
    }
    let headline = t('Round ','Manche ') + s.round + ' · ' + names[human?.team || 'spectator'];
    if (s.phase === 'freeze') headline += t(' · Starts in ',' · Début dans ') + Math.ceil(s.freezeRemaining);
    if (s.phase === 'roundEnd') {
      let reason=s.reason;
      if (vip && fr()) {
        if (s.objective.exit) reason='VIP évacué · '+s.objective.exit;
        else if (reason==='VIP intercepted') reason='VIP intercepté';
        else if (reason==='VIP held until timeout') reason='Délai d’évacuation écoulé';
      }
      headline=(s.winner==='draw' ? t('Draw','Manche nulle') : CPIdentity.victory(s.winner))+' · '+s.round+' · '+reason;
    }
    if (s.phase === 'matchEnd') {
      const winner = s.score.OPS === s.score.MRC ? null : s.score.OPS > s.score.MRC ? 'OPS' : 'MRC';
      headline = winner ? CPIdentity.victory(winner) + ' · Match' : t('Match tied','Match nul');
      if (!replayOpened || replay.dataset.match !== rounds.matchId) {
        replay.querySelector('.cp-breakdown')?.remove();
        replay.dataset.match = rounds.matchId;
        if (human) {
          const recap = CPCombatUI.breakdown(s.weaponStats[rounds.statsOwner ?? human.id],t('Your match','Votre partie'));
          if (rounds.careerSaved === false) recap.append(make('p','',t('Career storage unavailable','Stockage de la carrière inaccessible')));
          replay.append(recap);
        }
        replayOpened = true;
        if (G.input.locked) G.input.exitLock?.();
      }
    } else {
      replayOpened = false;
    }
    write(opsScore, 'OPS ' + s.score.OPS);
    write(time, (s.phase === 'planted' ? 'C4 ' : '') + clock(s.remaining));
    write(mrcScore, s.score.MRC + ' MRC');
    time.classList.toggle('urgent', s.phase === 'planted');
    write(status, (window.__CHOKEPOINT_MAP?.name || rounds.mapName) + ' · ' + headline);
    status.hidden = open || (human?.alive && (s.phase === 'live' || s.phase === 'planted') && !showScore);
    objective.hidden = !human?.alive;
    left.hidden = !human?.alive;
    ammo.hidden = vitals.hidden = !human?.alive;
    radioOpener.hidden = open || radioGroup >= 0 || showScore || !['live','planted','freeze'].includes(s.phase);
    money.hidden = !human?.alive || open || !(rounds.canBuy || showScore);
    if (human?.alive) {
      write(objectiveText, objectiveStatus(s, human));
      updatePlayer(human);
      write(money, '$' + Math.floor(human.money) + (rounds.canBuy ? t(' · B Buy',' · B Acheter') : ''));
    }

    const hint = human?.alive && !open && !showScore && s.phase !== 'matchEnd' ? rounds.interactionHint() : null;
    write(promptText, s.phase === 'matchEnd' ? t('R · New match','R · Nouvelle partie') : hint?.text || '');
    prompt.hidden = !promptText.textContent;
    progress.hidden = !(hint?.progress > 0);
    if (!progress.hidden) {
      progress.value = hint.progress;
      progress.setAttribute('aria-label', hint.text);
    }
    write(promptLive, s.phase === 'matchEnd' ? t('Tab · Scoreboard','Tab · Tableau des scores') : '');
    replay.hidden = s.phase !== 'matchEnd' || showScore;
    scoreboard.hidden = !showScore || open;
    if (showScore && !open) {
      const carrier = defusal && human?.team === 'MRC' ? s.objective.carrier : '';
      const fingerprint = (carrier || '') + '|' + s.players.map(p => [p.id, p.team, p.alive, p.kills, p.deaths, p.points].join(':')).join('|');
      if (fingerprint !== scoreFingerprint) {
        drawScoreboard();
        scoreFingerprint = fingerprint;
      }
    }
    if (open && moneyShown !== human.money) paintShop();
  }

  function keydown(event) {
    if (G.game.state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    const { code } = event;
    if (G.spectator.active && event.target?.closest?.('select,input,button')) return;
    if (G.spectator.active && ['KeyB','Comma','Period'].includes(code)) return;
    if (code === 'Escape' && event.repeat && shopEscapeHeld) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    // Browsers can report Escape and the resulting pointer unlock in either order.
    if (code === 'Escape' && radioGroup < 0 && performance.now() - radioUnlockAt < 250) {
      radioUnlockAt = -Infinity;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const group = menuKeys.indexOf(code);
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
    if (!open && !showScore && rounds.human?.alive && ['freeze','live','planted'].includes(rounds.state.phase)
        && (group >= 0 || radioGroup >= 0 && (digit || code === 'Escape'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (group >= 0) showRadio(group);
      else {
        const id = digit && ROUND_RADIO.menus[radioGroup][Number(digit[1]) - 1];
        if (id) rounds.radio.command(id);
        if (code === 'Escape') menuEscapeAt = performance.now();
        if (id || code === 'Escape' || digit?.[1] === '0') closeRadio();
      }
      return;
    }
    if (open && digit) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (!event.repeat) {
        if (digit[1] === '0') closeShop();
        else {
          const index = buttons.findIndex(button => button.item.key === Number(digit[1]));
          if (index >= 0) { cursor = index; shopCursor(); choose(buttons[index].item); }
        }
      }
      return;
    }
    if (['Comma','Period','KeyO','F1','F2'].includes(code) && radioGroup < 0 && !G.spectator.active) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.repeat) return;
      if (code === 'KeyO') openShop(8);
      else if (code === 'Comma' || code === 'Period') purchase(code === 'Comma' ? 'primammo' : 'secammo',false);
      else { if (open) closeShop(); purchase(code === 'F1' ? 'autobuy' : 'rebuy',true); }
      return;
    }
    const handled = code === 'Tab' || code === 'KeyB'
      || open && ['Escape', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter', 'Space'].includes(code)
      || rounds.state.phase === 'matchEnd' && ['KeyR', 'KeyJ', 'KeyK'].includes(code);
    if (!handled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat && !(open && (code === 'ArrowUp' || code === 'ArrowDown'))) return;
    if (code === 'Tab') { showScore = true; radar.overview('Tab', true); }
    else if (code === 'KeyB') { if (open) closeShop(); else openShop(); }
    else if (open) {
      if (code === 'ArrowLeft' || code === 'Backspace' || (code === 'Escape' && category)) {
        backToCategories();
      } else if (code === 'ArrowRight') {
        const entry = buttons[cursor]?.item;
        if (entry?.category) choose(entry);
      } else if (code === 'Escape') {
        shopEscapeHeld = true;
        menuEscapeAt = performance.now();
        closeShop();
      }
      else if (code === 'ArrowUp' || code === 'ArrowDown') {
        cursor = (cursor + buttons.length + (code === 'ArrowUp' ? -1 : 1)) % buttons.length;
        buttons[cursor]?.focus({preventScroll:true});
        shopCursor();
      } else if (event.target?.closest('.cp-shop-actions button')) event.target.closest('button').click();
      else if (code !== 'Space') choose(buttons[cursor]?.item);
    } else if (code === 'KeyR') replayAs();
    else if (code === 'KeyJ' || code === 'KeyK') replayAs(code === 'KeyJ' ? 'OPS' : 'MRC');
    update();
  }
  function keyup(event) {
    if (event.code === 'Escape' && shopEscapeHeld) {
      shopEscapeHeld = false;
      restoreShopLock();
    }
    if (event.code === 'Tab') { radar.overview('Tab', false); showScore = false; update(); }
  }
  window.addEventListener('keydown', keydown, true);
  window.addEventListener('keyup', keyup, true);
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && shopUnlockPending) {
      shopUnlockPending = false;
      restoreShopLock();
      return;
    }
    releaseShopLock();
    if (!document.pointerLockElement && radioGroup >= 0) {
      radioUnlockAt = performance.now();
      closeRadio();
    }
  });
  window.addEventListener('blur', () => { showScore = false; closeShop(); shopEscapeHeld = relockAfterEscape = false; closeRadio(); });
  document.body.setAttribute('data-cp-rounds', rounds.mode);
  closeShop();
  update();
  return { get open() { return open; }, get radioMenuOpen() { return radioGroup >= 0; },
    get handlesRadioUnlock() { return shopUnlockPending || shopEscapeHeld || radioGroup >= 0 || performance.now() - menuEscapeAt < 250; }, update };
}

export { installMatchRoundUI };
