/* Connect the game menu, match lifecycle and launcher. */
(() => {
  'use strict';
  if (window.__CHOKEPOINT_BRIDGE) return;
  window.__CHOKEPOINT_BRIDGE = true;
  document.documentElement.classList.add('chokepoint-game');
  const map = window.__CHOKEPOINT_MAP;
  const missions = window.CPMissions;
  const practice = map.variant === 'practice' && !map.scrimmage;
  const query = new URLSearchParams(location.search);
  const fromHome = map.variant === 'practice' && query.get('from') === 'home';
  const mode = map.objective || map.variant;
  const language = window.CZMapLanguage;
  const t = (fr,en) => language.language === 'fr' ? fr : en;
  const match = ['defusal','hostage','vip'].includes(mode);
  const network = query.has('localMatch') && !!document.querySelector('meta[name="chokepoint-network"]');
  const inviteOnly = network && ['guest','viewer'].includes(query.get('private'));
  const destination = () => {
    if (network) return new URL('./', location.href).href;
    const url = new URL('index.html', location.href);
    if (fromHome) url.hash = 'home';
    else {
      url.searchParams.set('map',map.id);
      url.searchParams.set('variant',map.variant);
      if (missions) url.hash = 'solo';
    }
    return url.href;
  };
  const backLabel = () => network ? t('Retour au salon','Back to lobby') :
    fromHome ? t('Menu principal','Main menu') : missions ? t('Retour aux missions','Back to missions') : t('Retour aux cartes','Back to maps');
  let menu, dialog, returnFocus, stopped = false;
  const safe = (object, method, ...args) => {
    try { const result = object?.[method]?.(...args); result?.catch?.(() => {}); } catch (_) { /* Navigation must still complete. */ }
  };
  function stop() {
    if (stopped) return;
    stopped = true;
    const g = window.__G;
    safe(g?.game, 'pause');
    safe(g?.soloAnalytics, 'finish');
    safe(g?.input, 'setGameplay', false);
    safe(g?.input, 'exitLock');
    safe(document, 'exitPointerLock');
    safe(g?.audio, 'setPaused', true);
    safe(g?.audio, 'dispose');
    safe(g?.provingDrills, 'dispose');
    safe(g?.practiceContacts, 'dispose');
    safe(g?.renderer, 'setAnimationLoop', null);
  }
  async function navigate(url) {
    if (stopped) return;
    stop();
    const game = window.__G;
    await Promise.allSettled([game?.gameplay?.finish?.('exit'), game?.botPolicy?.finish?.('exit')]);
    location.assign(url);
  }
  const leave = () => navigate(destination());
  function confirmExit(button) {
    const screen = button.closest('[data-s]')?.dataset.s;
    if (!['title', 'paused', 'dead', 'complete'].includes(screen) || menu.dataset.screen !== screen || window.__G?.game?.state !== screen || !button.getClientRects().length) return;
    if (screen !== 'paused') { leave(); return; }
    returnFocus = button;
    dialog.showModal();
    dialog.querySelector('[data-cz-stay]').focus();
  }
  function installPolicyButton(session) {
    const policy = session?.botPolicy;
    const resume = menu.querySelector('[data-s="paused"] [data-act="resume"]');
    if (!match || practice || query.has('playback') || !policy?.setMode || !resume) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.dataset.czPolicy = '';
    button.setAttribute('aria-live','polite');
    resume.after(button);
    let pending = false, failed = false, timer;
    function refresh() {
      clearTimeout(timer);
      const ml = policy.mode === 'ml';
      const busy = pending || policy.loading;
      const status = busy ? t('Chargement…','Loading…') : ml ? 'ML (V3-B)'
        : failed ? t('ML indisponible','ML unavailable')
        : policy.mode === 'scripted' ? t('Par scripts','Scripted') : t('Personnalisés','Custom');
      button.textContent = 'Bots · ' + status;
      button.title = ml ? t('Utiliser les scripts pour cette partie','Use scripted bots for this match')
        : t('Activer les bots ML pour cette partie','Enable ML bots for this match');
      button.setAttribute('aria-pressed', String(ml));
      button.setAttribute('aria-disabled', String(!!busy));
      if (!pending && policy.loading && session.game.state === 'paused') timer = setTimeout(refresh, 150);
    }
    button.onclick = async () => {
      if (pending || policy.loading || session.game.state !== 'paused') return;
      const next = policy.mode === 'ml' ? 'scripted' : 'ml';
      pending = true;
      refresh();
      try { await policy.setMode(next); }
      catch (error) { console.warn('[bot policy]', error); }
      pending = false;
      failed = policy.mode !== next;
      refresh();
    };
    session.events.on('game:state', event => { if (event.state === 'paused') refresh(); });
    window.addEventListener('maplanguagechange', refresh);
    refresh();
  }
  // Match settings belong to the selected map. Replaying a match restores
  // its lineup without changing the defaults for the next map.
  function installCustomMatch(session) {
    const rounds = session?.matchRounds;
    const title = menu.querySelector('.m-title-main');
    if (practice && title && map.id === 'proving-grounds') {
      const link = document.createElement('a');
      link.className = 'cz-lineup';
      const label = () => { link.textContent = t('Partie personnalisée · Désamorçage','Custom match · Bomb defusal'); };
      window.addEventListener('maplanguagechange',label);
      label();
      const url = new URL(location.href);
      url.searchParams.set('scrimmage','1');
      url.searchParams.delete('weapon');
      link.href = url.href;
      title.querySelector('.cz-brand').append(link);
      return;
    }
    if (!rounds || !title || query.has('playback') || query.has('localMatch')) return;
    const trigger = document.createElement('button');
    trigger.className = 'cz-lineup';
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup','dialog');
    const dialog = document.createElement('dialog');
    dialog.className = 'cz-custom';
    dialog.addEventListener('keydown', event=>event.stopPropagation());
    dialog.setAttribute('aria-labelledby','cz-custom-heading');
    const form = document.createElement('form');
    dialog.append(form);
    // Let the browser submit the form with Enter without deploying too.
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    document.body.append(dialog);
    const sides = ['OPS','MRC'];
    const options = () => [
      ['off',t('Observer','Spectate')],
      ['manual',t('Choisir un allié','Choose teammate')],
      ['auto',t('Automatique','Automatic')]
    ];
    function refresh() {
      const {OPS,MRC,takeover} = rounds.lineup;
      trigger.replaceChildren();
      const badge = document.createElement('b');
      badge.textContent = OPS + t(' c. ','v') + MRC;
      trigger.append(badge, t('Partie personnalisée','Custom match'));
      if (takeover !== 'off' && rounds.human)
        trigger.append(' · ' + options().find(([value])=>value===takeover)[1]);
      trigger.setAttribute('aria-label',trigger.textContent.replace(badge.textContent,badge.textContent+' · '));
    }
    function open() {
      const values = rounds.lineup;
      const player = rounds.human;
      form.replaceChildren();
      const append = (tag,content,parent=form) => {
        const el = document.createElement(tag);
        el.textContent = content;
        parent.append(el);
        return el;
      };
      append('small',map.name);
      append('h2',t('Partie personnalisée','Custom match')).id = 'cz-custom-heading';
      const summary = append('output','');
      summary.setAttribute('aria-live','polite');
      const choice = (name,label,items) => {
        const group = append('fieldset','');
        group.dataset.group = name;
        append('legend',label,group);
        const row = append('div','',group);
        for (const [value,caption] of items) {
          const item = append('label','',row);
          const input = append('input','',item);
          input.type = 'radio';
          input.name = name;
          input.value = value;
          input.checked = values[name] === value;
          append('span',caption,item);
        }
        return group;
      };
      for (const team of sides) {
        const side = CPIdentity.name(team) + (player?.team === team ? t(' · Vous',' · You') : '');
        choice(team,side,[1,2,3,4,5].map(n=>[n,n]));
      }
      const after = choice('takeover', t('Après élimination','After elimination'), options());
      after.hidden = !player;
      const help = append('p','');
      help.hidden = !player;
      const actions = append('footer','');
      const standard = append('button',t('Réinitialiser','Reset'),actions);
      standard.type = 'button';
      const cancel = append('button',t('Annuler','Cancel'),actions);
      cancel.type = 'button';
      cancel.onclick = () => dialog.close();
      const save = append('button',t('Appliquer','Apply'),actions);
      save.type = 'submit';
      const read = name => form.elements.namedItem(name).value;
      function preview() {
        const bots = Number(read('OPS')) + Number(read('MRC')) - Number(!!player);
        const label = player ? t('Vous et ','You and ') : '';
        summary.textContent = read('OPS') + t(' contre ',' vs ') + read('MRC') + '  ·  ' +
          label + bots + (bots===1?' bot':' bots');
        if (!player) return;
        const solo = read(player.team) === '1';
        help.textContent = solo ? t('Vous jouez sans coéquipier.','You have no teammates with this lineup.') :
          read('takeover') === 'manual' ? t('Après votre élimination, suivez un allié et appuyez sur Y pour prendre sa place.',
            'After elimination, follow a teammate and press Y to take control.') :
          read('takeover') === 'auto' ? t('Prenez automatiquement le contrôle d’un allié en vie pour le reste de la manche.',
            'Automatically take control of a surviving teammate for the rest of the round.') :
          t('Une vie par manche. Observez vos alliés après votre élimination.',
            'One life per round. Watch surviving teammates after elimination.');
      }
      standard.onclick = () => {
        for (const name of sides) form.elements.namedItem(name).value = '5';
        form.elements.namedItem('takeover').value = 'off';
        preview();
      };
      form.onchange = preview;
      form.onsubmit = event => {
        event.preventDefault();
        const lineup = {OPS:Number(read('OPS')),MRC:Number(read('MRC')),takeover:read('takeover')};
        if (!rounds.configure(lineup)) return;
        const url = new URL(location.href);
        for (const name of ['ops','mrc','takeover']) url.searchParams.delete(name);
        for (const name of sides) if (lineup[name] !== 5) url.searchParams.set(name.toLowerCase(),lineup[name]);
        if (lineup.takeover !== 'off') url.searchParams.set('takeover',lineup.takeover);
        history.replaceState(history.state,'',url);
        refresh();
        dialog.close();
      };
      preview();
      dialog.showModal();
    }
    trigger.onclick = open;
    title.querySelector('.cz-brand').append(trigger);
    title.addEventListener('click',event=>{if(event.target.closest('[data-team]'))refresh()});
    window.addEventListener('maplanguagechange',refresh);
    refresh();
  }
  function mount() {
    const root = document.querySelector('.menu');
    if (!root || menu) return;
    menu = root;
    menu.querySelectorAll('.map-select').forEach(node => node.remove());
    const title = menu.querySelector('[data-s="title"]');
    if (title) {
      const heading = title.querySelector('.m-word');
      heading.classList.add('cz-map-name');
      const intro = document.createElement('div');
      intro.className = 'cz-intro';
      heading.before(intro);
      intro.append(title.querySelector('.m-eyebrow'),heading,title.querySelector('.m-premise'));
      const brand = document.createElement('div');
      brand.className = 'cz-brand'; brand.textContent = 'CHOKEPOINT';
      title.querySelector('.m-title-main').prepend(brand);
      const locale = document.createElement('select');
      for (const [id,label] of [['fr','Français'],['en','English']]) locale.add(new Option(label,id));
      locale.value = language.language; locale.className = 'cz-language';
      locale.setAttribute('aria-label','Langue / Language');
      locale.onchange = () => language.choose(locale.value);
      brand.append(locale);
      title.addEventListener('click',event => { if (event.target.closest('button[data-team]')) refreshCopy(); });
    }
    for (const screen of menu.querySelectorAll('[data-s="paused"], [data-s="dead"], [data-s="complete"]')) {
      const brand = document.createElement('div');
      brand.className = 'cz-brand'; brand.textContent = 'CHOKEPOINT · ' + window.__CHOKEPOINT_MAP.name; screen.prepend(brand);
    }
    for (const screen of menu.querySelectorAll('[data-s="title"], [data-s="paused"], [data-s="dead"], [data-s="complete"]')) {
      const actions = screen.querySelector('.m-actions');
      if (!actions) continue;
      const button = document.createElement('button');
      button.className = 'btn cz-return'; button.type = 'button'; button.textContent = 'Map selection';
      button.addEventListener('click', () => confirmExit(button)); actions.append(button);
    }
    dialog = document.createElement('dialog');
    dialog.className = 'cz-exit-dialog';
    dialog.setAttribute('aria-labelledby', 'cz-exit-title');
    dialog.setAttribute('aria-describedby', 'cz-exit-copy');
    dialog.innerHTML = '<h2 id="cz-exit-title">Leave this mission?</h2><p id="cz-exit-copy">Your progress in this mission will be lost.</p><div class="cz-dialog-actions"><button type="button" class="btn primary" data-cz-stay>Keep playing</button><button type="button" class="btn" data-cz-leave>Leave mission</button></div>';

    document.body.append(dialog);
    dialog.querySelector('[data-cz-stay]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-cz-leave]').addEventListener('click', leave);
    dialog.addEventListener('close', () => returnFocus?.focus());
    // Do not allow Escape or Enter in this dialog to reach the engine's global handlers.
    dialog.addEventListener('keydown', event => event.stopPropagation());
  }
  function rescuePremise(side) {
    if (map.id === 'aurora') return side === 'OPS'
      ? t('Ramenez les deux chercheurs des chenillettes au bunker nord.', 'Escort both researchers from the snowcats to the north bunker.')
      : t('Gardez les deux chercheurs près des chenillettes.', 'Guard both researchers by the snowcats.');
    if (map.id === 'monsoon') return side === 'OPS'
      ? t('Ramenez les deux otages des bungalows du spa jusqu’au quai de la plage.',
          'Escort both hostages from the spa bungalows to the beach pier.')
      : t('Gardez les deux otages dans les bungalows du spa.',
          'Guard both hostages in the spa bungalows.');
    if (map.id === 'medina') return side === 'OPS'
      ? t('Ramenez les deux otages du riad à la porte sud.',
          'Escort both hostages from the riad to the south gate.')
      : t('Gardez les deux otages dans le riad.',
          'Guard both hostages in the riad.');
    if (map.id === 'caldera') return side === 'OPS'
      ? t('Ramenez les deux otages de la place du village au quai du port.',
          'Escort both hostages from the village square to the harbor landing.')
      : t('Gardez les deux otages sur la place du village.',
          'Guard both hostages in the village square.');
    if (map.id === 'abyss') return side === 'OPS'
      ? t('Ramenez les otages du laboratoire et du restaurant à la billetterie.',
          'Escort the lab and restaurant staff to the ticket atrium.')
      : t('Gardez un otage au laboratoire et un autre au restaurant.',
          'Guard one hostage in the lab and one in the restaurant.');
    if (map.id === 'yokocho') return side === 'OPS'
      ? t('Ramenez les deux otages de la salle d’arcade et les deux du karaoké à la station de taxis au sud.',
          'Escort two hostages from the arcade and two from the karaoke hall to the south taxi stand.')
      : t('Gardez les deux otages de la salle d’arcade et les deux du karaoké.',
          'Guard the two hostages in the arcade and the two in the karaoke hall.');
    if (map.id === 'frontenac') return side === 'OPS'
      ? t('Ramenez les deux otages du bastion et les deux de la salle de bal aux fourgons du P’tit Grelot.',
          'Escort two hostages from the Bastion and two from the ballroom to the vans in Le P’tit Grelot.')
      : t('Gardez les otages. Il y en a deux au bastion et deux dans la salle de bal.',
          'Guard the hostages. Two are at the Bastion and two are in the ballroom.');
    if (map.id === 'sugar-shack') return side === 'OPS'
      ? t('Ramenez les quatre otages de la salle à manger aux fourgonnettes à l’entrée de l’érablière.',
          'Escort four hostages from the dining hall to the vans at the grove entrance.')
      : t('Gardez les quatre otages dans la salle à manger.', 'Guard the four hostages in the dining hall.');
    return side === 'OPS' ? t('Escortez les otages jusqu’à la zone de sauvetage.','Escort the hostages to the rescue zone.')
      : t('Empêchez l’équipe adverse de libérer les otages.','Prevent the other team from rescuing the hostages.');
  }

  function refreshCopy() {
    if (!menu) return;
    document.documentElement.lang = language.language === 'fr' ? 'fr-CA' : 'en';
    map.name = language.name(map.id);
    document.title = 'Chokepoint · ' + map.name;
    const title = menu.querySelector('.m-title');
    const put = (node, value) => { if (node && node.textContent !== value) node.textContent = value; };
    const teams = {OPS:CPIdentity.name('OPS'), MRC:CPIdentity.name('MRC'), vip:t('Jouer le VIP','Play as VIP'), spectator:t('Observer','Spectate')};
    const human = window.__G?.matchRounds?.human;
    const side = human?.team || (title.querySelector('button[data-team][aria-pressed="true"]')?.dataset.team) || 'OPS';
    const observing = window.__G?.matchRounds && !window.__G.matchRounds.human;
    const name = map.briefing ? map.names[language.language] : practice ? t('Terrain d’entraînement','Training grounds') : mode === 'defusal' ? t('Désamorçage','Bomb defusal') : mode === 'vip' ? t('Escorte de VIP','VIP Escort') : mode === 'hostage' ? t('Sauvetage d’otages','Hostage rescue') : t('Mission solo','Solo mission');
    put(title.querySelector('.m-word'),map.name);
    put(title.querySelector('.m-eyebrow'),name);
    title.setAttribute('aria-label',map.name + ' · ' + name);
    const boulevard = mode === 'vip' && map.id === 'basilique';
    const frimasVip = mode === 'vip' && map.id === 'frontenac';
    const objective = frimasVip && !observing
      ? human?.isVip ? t('Vous êtes le VIP. Rejoignez les fourgons du P’tit Grelot avec votre escorte.','You are the VIP. Reach the vans in Le P’tit Grelot with your escort.')
        : side === 'OPS' ? t('Escortez le VIP de la cour d’honneur jusqu’aux fourgons du P’tit Grelot.','Escort the VIP from the courtyard to the vans in Le P’tit Grelot.')
        : t('Interceptez le VIP avant qu’il atteigne les fourgons du P’tit Grelot.','Intercept the VIP before the escort reaches the vans in Le P’tit Grelot.')
      : boulevard && !observing
      ? human?.isVip ? t('Vous êtes le VIP. Descendez avec votre escorte jusqu’aux fourgons du boulevard.','You are the VIP. Descend with your escort to the vans on the boulevard.')
        : side === 'OPS' ? t('Escortez le VIP du sanctuaire jusqu’aux fourgons du boulevard.','Escort the VIP from the sanctuary to the vans on the boulevard.')
        : t('Interceptez le VIP avant qu’il atteigne le boulevard.','Intercept the VIP before the escort reaches the boulevard.')
      : human?.isVip ? (map.briefing
      ? t('Vous êtes le VIP. Rejoignez les fourgons au point B avec votre escorte.','You are the VIP. Reach the vans at B with your escort.')
      : t('Vous êtes le VIP. Rejoignez la limousine au point A ou les fourgons au point B avec votre escorte.','You are the VIP. Reach the limousine at A or the vans at B with your escort.'))
      : map.briefing ? map.briefing[language.language] : practice ? t('Essayez les cinq postes du centre.','Explore the five training stations.')
      : observing ? t('Observez les deux équipes pendant la partie.','Watch both teams play the match.')
      : mode === 'defusal' ? (side === 'OPS' ? t('Défendez les sites A et B. Si la bombe est posée, désamorcez-la.','Defend sites A and B. If the bomb is planted, defuse it.') : t('Posez la bombe sur le site A ou B et protégez-la.','Plant at site A or B and defend the bomb.'))
      : mode === 'vip' ? (side === 'OPS' ? t('Escortez le VIP jusqu’à la limousine au point A ou aux fourgons au point B.','Escort the VIP to the limousine at A or the vans at B.') : t('Interceptez le VIP avant qu’il atteigne un véhicule.','Intercept the VIP before the escort reaches a vehicle.'))
      : mode === 'hostage' ? rescuePremise(side)
      : t('Accomplissez votre mission.','Complete your mission.');
    put(title.querySelector('.m-premise'),objective);
    for (const button of title.querySelectorAll('button[data-team]')) put(button,teams[button.dataset.team]);
    const group = title.querySelector('button[data-team]')?.parentElement;
    if (group && map.briefing && map.side) group.hidden = group.childElementCount < 2;
    group?.setAttribute('aria-label',t('Choisir son camp','Choose your side'));
    put(title.querySelector('[data-act="deploy"]'), practice ? t('Entrer au centre','Enter training grounds') : observing ? t('Observer la partie','Watch match') : missions ? t('Commencer la mission','Start mission') : match ? t('Entrer en partie','Enter match') : t('Entrer en mission','Enter mission'));
    const change = missions ? t('Changer de mission','Change mission') : t('Changer de carte','Change map');
    const retry = t('Rejouer la mission','Retry mission');
    for (const button of menu.querySelectorAll('.cz-return')) put(button,fromHome ? backLabel() : change);
    for (const [action,fr,en] of [['resume','Reprendre','Resume'],['retry','Rejouer','Play again'],['redeploy','Rejouer','Play again'],['restart','Recommencer','Restart'],['settings','Options','Options'],['controls','Commandes','Controls']]) {
      const label = missions && !observing && ['restart','retry','redeploy'].includes(action) ? retry : t(fr,en);
      for (const button of menu.querySelectorAll('[data-act="'+action+'"]')) put(button,label);
    }
    for (const screen of menu.querySelectorAll('[data-s="paused"],[data-s="dead"],[data-s="complete"]')) {
      put(screen.querySelector('.cz-brand'),'CHOKEPOINT · '+map.name);
      const labels = {paused:['En pause','Paused'],dead:['Signal perdu','Signal lost'],complete:['Mission terminée','Mission complete']};
      put(screen.querySelector('.m-h'),t(...labels[screen.dataset.s]));
    }
    if (dialog) {
      put(dialog.querySelector('h2'),missions ? t('Quitter la mission?','Leave this mission?') : t('Quitter la partie?','Leave the game?'));
      put(dialog.querySelector('p'),missions ? t('Votre progression dans cette mission sera perdue.','Your progress in this mission will be lost.') : t('Votre progression dans cette partie sera perdue.','Your progress in this game will be lost.'));
      put(dialog.querySelector('[data-cz-stay]'),t('Continuer de jouer','Keep playing'));
      put(dialog.querySelector('[data-cz-leave]'),missions ? t('Quitter la mission','Leave mission') : t('Quitter','Leave game'));
    }
    const replay = document.querySelector('.cp-match-replay');
    if (replay) {
      if (!missions || observing) put(replay.querySelector('h2'),t('Rejouer','Play again'));
      for (const button of replay.querySelectorAll('button[data-team]')) put(button,teams[button.dataset.team]);
      if (!replay.querySelector('.cz-return')) {
        const back = document.createElement('button'); back.className = 'btn cz-return';
        back.onclick = leave; replay.append(back);
      }
      const back = replay.querySelector('.cz-return');
      put(back,change);
      if (missions) {
        put(replay.querySelector('.cz-mission-name'),map.name+' · '+name);
        put(replay.querySelector('[data-cz-retry]'),retry);
        const url = missions.nextMissionURL();
        let next = replay.querySelector('[data-cz-next]');
        if (url) {
          if (!next) {
            next = document.createElement('button');
            next.type = 'button';
            next.className = 'btn';
            next.dataset.czNext = '';
            back.before(next);
          }
          put(next,t('Mission suivante','Next mission'));
          next.onclick = () => navigate(url);
        } else next?.remove();
      }
    }
  }
  window.addEventListener('maplanguagechange',refreshCopy);
  function update() {
    mount();
    document.querySelectorAll('.map-select').forEach(node => node.remove());
    const boot = document.getElementById('boot');
    const message = document.getElementById('boot-msg');
    if (message && !message.hasAttribute('role')) { message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite'); }
    const crossing = boot?.classList.contains('cp-traversing');
    if (boot && !crossing && !boot.querySelector('.cz-brand')) {
      const brand = document.createElement('div'); brand.className = 'cz-brand'; brand.textContent = 'CHOKEPOINT'; boot.prepend(brand);
      brand.setAttribute('role','status');
      const objective = document.createElement('p');
      objective.className = 'cz-loading-objective';
      objective.textContent = practice ? t('Terrain d’entraînement','Training grounds') : mode === 'hostage' ? t('Sauvetage d’otages','Hostage rescue')
        : mode === 'vip' ? t('Escorte de VIP','VIP Escort')
        : mode === 'defusal' ? t('Désamorçage','Bomb defusal') : t('Mission solo','Solo mission');
      if (!practice && !query.has('localMatch') && ['defusal','hostage','vip'].includes(mode)) {
        const count = key => /^[1-5]$/.test(query.get(key)) ? query.get(key) : '5';
        objective.textContent += ' · ' + count('ops') + t(' contre ','v') + count('mrc');
      }
      brand.after(objective);
      if (match && !map.mod) boot.style.setProperty('--cz-map-image','url("assets/launcher/vintage-maps/'+map.id+'.jpg")');
      const mark = boot.querySelector('.boot-mark');
      if (mark) mark.textContent = window.__CHOKEPOINT_MAP.name;
    }
    if (boot && !inviteOnly && !boot.querySelector('.cz-loading-back')) {
      const back = document.createElement('a'); back.className = 'cz-loading-back'; back.href = destination(); back.textContent = backLabel(); back.addEventListener('click', event => { if (window.__ready || window.__G?.game?.state && window.__G.game.state !== 'title') { event.preventDefault(); return; } stop(); }); boot.append(back);
    }
    const ready = !!window.__ready && !window.__fatal;
    document.documentElement.classList.toggle('cz-ready', ready);
    if (crossing && (ready || window.__fatal)) {
      window.CPCrossing.finish(ready, window.__G?.game?.state !== 'title');
    }
    const deploy = menu?.querySelector('[data-act="deploy"]');
    if (deploy) deploy.disabled = !ready;
    if (window.__fatal && !document.querySelector('.cz-error-actions')) {
      const actions = document.createElement('div'); actions.className = 'cz-error-actions';
      const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'btn'; retry.textContent = t('Réessayer','Retry loading'); retry.onclick = () => location.reload();
      const back = document.createElement('a'); back.className = 'btn'; back.href = destination(); back.textContent = backLabel(); back.onclick = stop;
      const error = document.createElement('p');
      error.textContent = t('Le chargement de la carte a échoué.','The map could not start.');
      actions.append(error,retry, back); (document.getElementById('fatal') || document.body).append(actions);
    }
    if (boot && !crossing && message && !ready && !window.__fatal) {
      const hint = boot.querySelector('.cz-brand');
      const width = parseFloat(document.getElementById('boot-fill')?.style.width);
      const progress = Number.isFinite(width) ? ' ' + Math.min(98, width) + t(' %','%') : '';
      if (hint) hint.textContent = map.name + ' · ' + t('Chargement','Loading') + progress;
    }
    if (ready && menu) {
      refreshCopy();
      if (document.activeElement === document.body && window.__G?.game?.state === 'title') deploy?.focus({preventScroll:true});
      const session = window.__G;
      if (!stopped && deploy) safe(session?.soloAnalytics, 'menuReady');
      installPolicyButton(session);
      installCustomMatch(session);
      if (!session?.matchRounds && session?.cpCombat && window.CPCombatUI) {
        const showSession = state => {
          if (!['dead','complete','paused'].includes(state)) return;
          const screen = menu.querySelector('[data-s="' + state + '"]');
          if (!screen) return;
          screen.querySelector('.cp-breakdown')?.remove();
          const report = CPCombatUI.breakdown(session.cpCombat.practiceStats, t('Cette séance','This session'));
          screen.querySelector('.m-actions')?.before(report);
        };
        session.events.on('game:state', event => showSession(event.state));
        showSession(session.game.state);
      }
      if (!query.has('playback')) {
        const game = window.__G;
        const rememberMatch = () => {
          const last = {map:map.id, variant:map.variant, mapHash:map.hash, rules:game?.matchRounds?.rules,
            lineup:game?.matchRounds?.lineup, scrimmage:map.scrimmage};
          const params = new URLSearchParams(location.search);
          const climate = window.CZAuroraClimate ?? window.CZMedinaClimate ?? window.CZMonsoonClimate ?? window.CZCalderaClimate ?? window.CZTarmacClimate ?? window.CZRig09Climate ?? window.CZKowloonClimate ?? window.CZYokochoClimate ?? window.CZBayouClimate ?? window.CZCanopyClimate ?? window.CZCloisterClimate ?? window.CZBastionClimate ?? window.CZFrontenacClimate ?? window.CZBasiliqueClimate;
          const layer = climate?.weather ?? params.get('layer');
          if (['sandstorm','winter','snowstorm','rainstorm','coastal-wind','coastal-rain','heat-wave','autumn','summer'].includes(layer)) last.layer = layer;
          const hour = climate ? climate.hour : window.__whiteout ? window.__whiteout.hour : window.CZDesertDaylight?.hour;
          const authoredMidday = window.CZCanopyClimate && !params.has('hour') && !params.has('timeOfDay');
          if (Number.isInteger(hour) && !authoredMidday) last.hour = hour;
          try { localStorage.setItem('chokepoint.last-match.v1',JSON.stringify(last)); } catch {}
        };
        game?.events?.on('game:state', event => {
          if (event.state === 'playing') rememberMatch();
        });
        if (game?.game?.state === 'playing') rememberMatch();
      }
    }
    if ((ready && menu) || window.__fatal) clearInterval(timer);
  }
  // Readiness is the engine's second rendered frame, never an elapsed-time estimate.
  const timer = setInterval(update, 100);
  update();
  // A visible crossing can yield to the title on the first ready frame.
  // Keep the regular poll for menu mounting, errors and background tabs.
  const crossingBoot = document.querySelector('#boot.cp-traversing');
  if (crossingBoot) requestAnimationFrame(function checkReady() {
    if (stopped || crossingBoot.inert) return;
    if (window.__ready || window.__fatal) update();
    else requestAnimationFrame(checkReady);
  });
  addEventListener('pagehide', stop);
  addEventListener('pageshow', event => {
    if (event.persisted) {
      stop();
      // A restored renderer has no supported restart API. Reload into a fresh ready gate.
      const url = new URL(location.href);
      for (const key of ['autostart', 'bench', 'shot']) url.searchParams.delete(key);
      if (url.hash === '#bench') url.hash = '';
      location.replace(url.href);
    }
  });
  addEventListener('keydown', event => {
    if (!window.__ready && (event.code === 'Enter' || event.code === 'NumpadEnter')) {
      if (event.target.closest?.('.cz-loading-back, .cz-error-actions')) {
        event.stopImmediatePropagation();
        return;
      }
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
})();
