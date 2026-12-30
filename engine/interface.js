import { createRadioMenu, createRadioMute, radioCaptionText } from './radio-ui.js';
import { createBuyMenu } from './buy-menu.js';
import { CP_WEAPON_DATA } from './combat/arsenal.js';
import { lowAmmoLimit } from './combat/firearms.js';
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
  money.onclick = () => buyMenu.show();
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
  const radioMenu = createRadioMenu({
    icon:icon('radio'),
    canUse:() => G.game.state === 'playing' && !buyMenu.open && !showScore && rounds.human?.alive &&
      ['freeze','live','planted'].includes(rounds.state.phase),
    send:id => rounds.radio.command(id),
  });
  const closeRadio = radioMenu.close;
  const radioMute = createRadioMute(rounds.radio);
  const radioCaption = make('p', 'cp-radio-caption');
  const radioMarker = make('span', 'cp-radio-marker', '!');
  radioCaption.setAttribute('role', 'status');
  radioMarker.setAttribute('aria-hidden', 'true');
  radioCaption.hidden = radioMarker.hidden = true;
  const radioOpener = make('button', 'match-radio-opener');
  radioOpener.type = 'button';
  radioOpener.append(icon('radio'), 'Radio');
  radioOpener.onclick = () => radioMenu.show(0);
  const markerPoint = G.camera.position.clone();
  let captionUntil = 0, markerSender = null;
  let menuEscapeAt = -Infinity, radioUnlockAt = -Infinity;
  const left = make('div', 'match-navigation');
  left.append(radar.element, objective, radioOpener, radioMenu.element);
  playerInfo.append(radioCaption, money, vitals);
  root.append(left, playerInfo, ammo, radioMarker);
  killFeed.setAttribute('role', 'log');
  killFeed.setAttribute('aria-label', 'Eliminations');
  killFeed.setAttribute('aria-live', 'polite');
  corner.append(killFeed);
  const scoreboard = make('section', 'cp-match-scoreboard');
  const replay = make('section', 'cp-match-replay');
  const replayTitle = make('h2', '', 'Play again');
  replay.append(replayTitle);
  const buyMenu = createBuyMenu({
    rounds, nameOf:rallyName,
    notify:(message,seconds) => G.hud?.message?.(message,seconds),
    denied:() => G.audio?.emitGameplaySound?.({type:'buy_denied',source:rounds.human,local:true}),
    onOpen() {
      closeRadio();
      G.inventory.hidePicker();
      relockShop = !G.input.touch;
      G.input.setGameplay?.(false);
      releaseShopLock();
    },
    onClose() {
      if (G.game.state === 'playing') G.input.setGameplay?.(true);
      restoreShopLock();
    },
  });
  root.append(score, status, corner, prompt, promptLive, scoreboard, buyMenu.element, replay);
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
  if (window.CPMissions) {
    replay.prepend(make('p','cz-mission-name'));
    const retry = make('button','btn primary');
    retry.type = 'button';
    retry.dataset.czRetry = '';
    retry.setAttribute('aria-keyshortcuts','R');
    retry.addEventListener('click', () => replayAs());
    replay.append(retry);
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
    defusal ? 'E · Plant / defuse / pick up' : t('E · Escort hostage / pick up','E · Escorter un otage / ramasser'));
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

  let showScore = false;
  let relockShop = false, replayOpened = false;
  let shopUnlockPending = false;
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
  G.events.on('radio:clear', () => {
    closeRadio();
    markerSender = null;
    radioCaption.hidden = radioMarker.hidden = true;
  });
  G.events.on('radio:message', call => {
    const {sender, text} = call;
    radioCaption.textContent = radioCaptionText(call, rallyName);
    radioCaption.hidden = false;
    captionUntil = rounds.state.elapsed + Math.max(2, text.length * .08);
    markerSender = sender && !sender.human ? sender : null;
  });
  function updateRadio() {
    if (!rounds.human?.alive || !['freeze','live','planted'].includes(rounds.state.phase) || buyMenu.open || showScore) closeRadio();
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
  // Deploy and Resume request pointer lock asynchronously. If B opened the
  // shop before the browser granted that request, release it on arrival.
  function releaseShopLock() {
    if (!buyMenu.open || document.pointerLockElement !== G.renderer.domElement) return;
    relockShop = true;
    shopUnlockPending = true;
    G.input.exitLock?.();
  }
  function restoreShopLock() {
    // Do not let the shop's outstanding unlock cancel the next capture.
    if (!relockShop || buyMenu.open || shopUnlockPending) return;
    relockShop = false;
    if (G.game.state === 'playing' && rounds.human?.alive && rounds.state.phase !== 'matchEnd' && !document.hidden)
      G.input.requestLock?.({fromMenu:true});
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
    scoreboard.append(radioMute);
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
      if (s.phase === 'freeze')
        return human.team === 'OPS' ? t('Rescue hostages','Secourir les otages') : t('Guard hostages','Garder les otages');
      return hostageStatus(o,human,t);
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
    CPCombatUI.putIcon(heldIcon,held,'stats',{suppressed:!eq.active && !!G.cpModes?.silenced});
    write(weaponName, (itemLabel(held, 'short_name') || t('Unarmed','Sans arme')) +
      (shield ? ' · ' + (itemLabel(gun, 'short_name') || '') : ''));
    write(magazine, count == null ? '' : String(count));
    write(reserve, firearm ? '/ ' + G.weapon.reserve : '');
    const low = firearm && count <= lowAmmoLimit(G.weapon.magSize);
    ammo.classList.toggle('low', low);
    let cue = '';
    if (shield && eq.ballisticShieldRaised) cue = t('Shield raised','Bouclier levé');
    else if (firearm && (shield ? eq.ballisticShieldReloading : G.weapon.state === 'reloading')) cue = t('Reloading','Recharge');
    else if (firearm && !shield && G.cpModes?.silencerProgress != null) cue = t('Switching suppressor','Réglage du silencieux');
    else if (low && G.weapon.reserve > 0) cue = G.input.touch ? t('RLD · Reload','RLD · Recharger') : t('R · Reload','R · Recharger');
    else if (firearm && !count) cue = t('Empty','Vide');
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
    if (!playing) buyMenu.close();
    if (!playing) { closeRadio(); return; }
    updateRadio();
    const { state: s, human } = rounds;
    const mission = !!(window.CPMissions && human);
    if (s !== feedMatchState || s.round !== feedRound) {
      feed.clear();
      feedMatchState = s; feedRound = s.round;
    }
    let headline = t('Round ','Manche ') + s.round + ' · ' + names[human?.team || 'spectator'];
    if (s.phase === 'freeze') {
      if (rounds.preparationFailed) headline += t(' · Retrying equipment load…', ' · Nouvel essai de chargement…');
      else if (rounds.waitingForGear) {
        const {done,total} = rounds.loadoutProgress;
        headline += done < total ? t(' · Operators ', ' · Opérateurs ') + done + ' / ' + total
          : t(' · Preparing equipment',' · Préparation de l’équipement');
      } else headline += t(' · Starts in ',' · Début dans ') + Math.ceil(s.freezeRemaining);
    }
    if (s.phase === 'roundEnd') {
      let reason=s.reason;
      if (reason==='hostages rescued' && fr()) reason='Otages secourus';
      if (vip && fr()) {
        if (s.objective.exit) reason='VIP évacué · '+s.objective.exit;
        else if (reason==='VIP intercepted') reason='VIP intercepté';
        else if (reason==='VIP held until timeout') reason='Délai d’évacuation écoulé';
      }
      headline=(s.winner==='draw' ? t('Draw','Manche nulle') : CPIdentity.victory(s.winner))+' · '+s.round+' · '+reason;
    }
    if (s.phase === 'matchEnd') {
      const winner = s.score.OPS === s.score.MRC ? null : s.score.OPS > s.score.MRC ? 'OPS' : 'MRC';
      headline = winner ? CPIdentity.victory(winner) + (mission ? '' : ' · Match') : t('Match tied','Match nul');
      if (window.CPMissions) {
        const outcome = !winner ? t('Draw','Manche nulle') : winner === human?.team
          ? t('Mission complete','Mission réussie') : t('Mission failed','Échec de la mission');
        write(replayTitle,mission ? outcome : t('Play again','Rejouer'));
      }
      if (!replayOpened || replay.dataset.match !== rounds.matchId) {
        replay.classList.toggle('cz-mission-end',mission);
        replay.querySelector('.cp-breakdown')?.remove();
        replay.dataset.match = rounds.matchId;
        if (human) {
          const recap = CPCombatUI.breakdown(s.weaponStats[rounds.statsOwner ?? human.id],
            mission ? t('Weapon stats','Statistiques des armes') : t('Your match','Votre partie'));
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
    status.hidden = buyMenu.open || (human?.alive && (s.phase === 'live' || s.phase === 'planted') && !showScore);
    objective.hidden = !human?.alive;
    left.hidden = !human?.alive;
    ammo.hidden = vitals.hidden = !human?.alive;
    radioOpener.hidden = buyMenu.open || radioMenu.open || showScore || !['live','planted','freeze'].includes(s.phase);
    money.hidden = !human?.alive || buyMenu.open || !(rounds.canBuy || showScore);
    if (human?.alive) {
      write(objectiveText, objectiveStatus(s, human));
      updatePlayer(human);
      write(money, '$' + Math.floor(human.money) + (rounds.canBuy ? t(' · B Buy',' · B Acheter') : ''));
    }

    const hint = human?.alive && !buyMenu.open && !showScore && s.phase !== 'matchEnd' ? rounds.interactionHint() : null;
    write(promptText, s.phase === 'matchEnd' && !mission ? t('R · New match','R · Nouvelle partie') : hint?.text || '');
    prompt.hidden = !promptText.textContent;
    prompt.classList.toggle('ground-pickup',!!hint?.grounded);
    progress.hidden = !(hint?.progress > 0);
    if (!progress.hidden) {
      progress.value = hint.progress;
      progress.setAttribute('aria-label', hint.text);
    }
    write(promptLive, s.phase === 'matchEnd' && !mission ? t('Tab · Scoreboard','Tab · Tableau des scores') : '');
    const focusRetry = mission && replay.hidden && s.phase === 'matchEnd' && !showScore;
    replay.hidden = s.phase !== 'matchEnd' || showScore;
    if (focusRetry) replay.querySelector('[data-cz-retry]').focus({preventScroll:true});
    scoreboard.hidden = !showScore || buyMenu.open;
    if (showScore && !buyMenu.open) {
      const carrier = defusal && human?.team === 'MRC' ? s.objective.carrier : '';
      const fingerprint = (carrier || '') + '|' + s.players.map(p => [p.id, p.team, p.alive, p.kills, p.deaths, p.points].join(':')).join('|');
      if (fingerprint !== scoreFingerprint) {
        drawScoreboard();
        scoreFingerprint = fingerprint;
      }
    }
    buyMenu.update();
  }

  function keydown(event) {
    if (G.game.state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    const { code } = event;
    if (replay.classList.contains('cz-mission-end') && replay.contains(event.target) &&
        ['Tab','Space','Enter','NumpadEnter'].includes(code)) {
      event.stopImmediatePropagation();
      return;
    }
    if (G.spectator.active && event.target?.closest?.('select,input,button')) return;
    if (G.spectator.active && ['KeyB','Comma','Period'].includes(code)) return;
    // Browsers can report Escape and the resulting pointer unlock in either order.
    if (code === 'Escape' && !radioMenu.open && performance.now() - radioUnlockAt < 250) {
      radioUnlockAt = -Infinity;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (showScore && !buyMenu.open && code === 'KeyR') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) radioMute.click();
      return;
    }
    if (radioMenu.keydown(event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (code === 'Escape') menuEscapeAt = performance.now();
      return;
    }
    if (!G.spectator.active && (!radioMenu.open || code === 'KeyB') && buyMenu.keydown(event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      update();
      return;
    }
    if (code !== 'Tab' && !(rounds.state.phase === 'matchEnd' && ['KeyR', 'KeyJ', 'KeyK'].includes(code))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (code === 'Tab') {
      showScore = true;
      radar.overview('Tab', true);
    } else if (code === 'KeyR') replayAs();
    else if (code === 'KeyJ' || code === 'KeyK') replayAs(code === 'KeyJ' ? 'OPS' : 'MRC');
    update();
  }
  function keyup(event) {
    if (event.code === 'Tab') { radar.overview('Tab', false); showScore = false; update(); }
  }
  window.addEventListener('mousedown', event => {
    if (!radioMenu.mousedown(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener('keydown', keydown, true);
  window.addEventListener('keyup', keyup, true);
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && shopUnlockPending) {
      shopUnlockPending = false;
      restoreShopLock();
      return;
    }
    releaseShopLock();
    if (!document.pointerLockElement && radioMenu.open) {
      radioUnlockAt = performance.now();
      closeRadio();
    }
  });
  window.addEventListener('blur', () => { showScore = relockShop = false; buyMenu.close(); closeRadio(); });
  document.body.setAttribute('data-cp-rounds', rounds.mode);
  update();
  return { get open() { return buyMenu.open; }, get radioMenuOpen() { return radioMenu.open; },
    get handlesRadioUnlock() { return shopUnlockPending || radioMenu.open || performance.now() - menuEscapeAt < 250; }, update };
}

export { installMatchRoundUI };

// Used by the offline HUD and the multiplayer snapshot client.
export function hostageStatus(objective, human, t) {
  let following = 0, rescued = 0, cover = 0, panic = 0;
  for (const h of objective.hostages) {
    if (h.rescued) rescued++;
    else if (h.health > 0 && human?.team === 'OPS') {
      if (h.fear === 'panic') panic++;
      else if (h.fear === 'cover') cover++;
      else if (h.leader === human.id) following++;
    }
  }
  const parts = [t('Hostages','Otages')+'  '+rescued+'/'+objective.hostages.length];
  if (following) parts.push(t('Escorting ','En escorte ')+following);
  if (cover) parts.push(cover+t(' in cover',' à couvert'));
  if (panic) parts.push('H! '+panic+t(' to reassure',' à rassurer'));
  return parts.join(' · ');
}
