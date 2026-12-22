// Solo uplink missions share the Vintage player, equipment, HUD and controls.
import { Vector3 as W } from '../vendor/three/three.module.min.js';
import { Zn, sl, Fo, kn } from './world.js';
export { createMissionRobots } from './robots.js';
export { installVintageRobots } from './sprites/robots.js';
var mission = {
    introSeconds: 3.5,
    retryIntroSeconds: 1.3,
    interactRange: 2.2,
    interactFacing: 0.45,
    cutSeconds: 2.4,
    patrol: { gull: 2, hound: 1 },
    waves: [
      { gull: 3, hound: 1 },
      { gull: 3, hound: 2 },
      { gull: 4, hound: 3 },
    ],
    maxAlive: 9,
    spawnStagger: 0.85,
    spawnFar: 18,
    pursuitEvery: 7,
    pursuitMinAlive: 4,
    pursuitExtra: 5,
    titleSpeed: 1.15,
    titleFov: 50,
  },
  compass = ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST'],
  defaultRadio = {
    intro: 'Breacher, this is Control. Cut the three security uplinks, then return to the rescue perimeter.',
    contact: 'It has seen you. Gulls fly, Hounds walk. Put them down.',
    cut: [
      'One relay dark. It felt that \u2014 machines inbound.',
      'Two dark. It is throwing everything it has left at you.',
    ],
    all: 'All three dark. Return to the marked rescue perimeter at the approach. Move.',
    low: 'You are hit hard. Get behind steel and breathe.',
    done: 'Breacher extracted. The relays are offline. Good work.',
  };
export function createSoloGame(game, createMenus) {
  let post = (game.render && game.render.post) || {},
    saturation = typeof post.saturation == 'number' ? post.saturation : 1,
    player = game.player,
    level = game.level,
    radio = level.instructions ? {
      ...defaultRadio,
      intro: window.CZMapLanguage.labelInMessage(level.instructions.intro),
      all: level.instructions.all,
      done: window.CZMapLanguage.labelInMessage(level.instructions.done),
    } : defaultRadio,
    hud = game.hud,
    input = game.input,
    invoke = (P, V, ...Y) => {
      try {
        if (P && typeof P[V] == 'function') return P[V](...Y);
      } catch (L) {
        console.error(`[game] ${V} threw`, L);
      }
    },
    menus = createMenus(game, {
      deploy() {
        (invoke(game.audio, 'resume'), input.requestLock(), deploy({}));
      },
      resume() {
        resume(!0);
      },
      restart() {
        (invoke(game.audio, 'resume'), input.requestLock(), run.retries++, deploy({ quick: !0, keepRetries: !0 }));
      },
      retry() {
        (invoke(game.audio, 'resume'), input.requestLock(), run.retries++, deploy({ quick: !0, keepRetries: !0 }));
      },
      redeploy() {
        (invoke(game.audio, 'resume'), input.requestLock(), deploy({ quick: !0 }));
      },
    });
  menus.applySettings();
  let run = {
      time: 0,
      retries: 0,
      relays: [],
      cut: 0,
      allCut: !1,
      queue: [],
      pursuitT: 0,
      pursuitLeft: 0,
      contactSaid: !1,
      lowSaid: !1,
      extractHint: 0,
      used: new Map(),
    },
    elapsed = 0,
    introTime = mission.introSeconds,
    introCard = !1,
    introVoice = !1,
    pauseDebounce = 0,
    captured = !1,
    lookMode = '',
    reminder = 0.8,
    position = new W(),
    lookAt = new W(),
    objectives = () => (level && level.objectives) || [],
    flow = {
      state: 'title',
      flow: mission,
      run,
      menus,
      start(P = {}) {
        deploy({ skipIntro: !!P.skipIntro, quick: !!P.quick });
      },
      pause() {
        pause();
      },
      resume() {
        resume(!1);
      },
      update,
      debugCut() {
        let P = run.relays.find((V) => !V.cut);
        P && cutRelay(P);
      },
    };
  function setState(P) {
    let V = flow.state;
    P !== V && ((flow.state = P), (elapsed = 0), game.events.emit('game:state', { state: P, prev: V }));
  }
  let tour = { pos: [], look: [], len: 1, t: 0 };
  function buildTour() {
    let P = (level && level.cinematicPath) || [];
    if (
      ((tour.pos = P.map((Y) => new W(...Y.pos))), (tour.look = P.map((Y) => new W(...Y.look))), tour.pos.length < 2)
    ) {
      let Y = (level && level.playerStart && level.playerStart.pos) || new W();
      ((tour.pos = [new W(Y.x, 2.2, Y.z), new W(Y.x + 8, 2, Y.z)]),
        (tour.look = [new W(Y.x + 30, 2.5, Y.z - 2), new W(Y.x + 40, 3, Y.z - 2)]));
    }
    let V = 0;
    for (let Y = 1; Y < tour.pos.length; Y++) V += tour.pos[Y].distanceTo(tour.pos[Y - 1]);
    tour.len = Math.max(V, 4);
  }
  function sampleTour(P, V, Y) {
    let L = P.length - 1,
      Z = Zn(V, 0, 1) * L,
      J = Math.min(L - 1, Math.floor(Z)),
      oe = Z - J,
      fe = P[Math.max(0, J - 1)],
      le = P[J],
      R = P[J + 1],
      I = P[Math.min(L, J + 2)],
      se = oe * oe,
      ae = se * oe,
      k = (ce, ve, _e, Te) =>
        0.5 * (2 * ve + (-ce + _e) * oe + (2 * ce - 5 * ve + 4 * _e - Te) * se + (-ce + 3 * ve - 3 * _e + Te) * ae);
    return Y.set(k(fe.x, le.x, R.x, I.x), k(fe.y, le.y, R.y, I.y), k(fe.z, le.z, R.z, I.z));
  }
  function updateTour(P) {
    let V = Math.max(26, tour.len / mission.titleSpeed);
    ((tour.t += P), tour.t >= V && (tour.t = 0));
    let Y = tour.t / V,
      L = Y * Y * (3 - 2 * Y) * 0.25 + Y * 0.75,
      Z = game.camera,
      J = game.time.t;
    (sampleTour(tour.pos, L, position),
      sampleTour(tour.look, L, lookAt),
      (position.x += Math.sin(J * 0.31) * 0.05),
      (position.y += Math.sin(J * 0.43 + 1.7) * 0.035),
      (position.z += Math.sin(J * 0.27 + 0.6) * 0.05),
      (lookAt.y += Math.sin(J * 0.19) * 0.12),
      (lookAt.x += Math.sin(J * 0.13 + 2) * 0.2),
      Z.position.copy(position),
      Z.lookAt(lookAt),
      (Z.rotation.z += Math.sin(J * 0.21) * 0.006),
      !game.params.fov &&
        Math.abs(Z.fov - mission.titleFov) > 0.01 &&
        ((Z.fov = mission.titleFov), Z.updateProjectionMatrix()),
      (post.fade = Math.max(1 - sl(0, 1.8, tour.t), sl(V - 1.6, V, tour.t))));
  }
  function reset() {
    level.reset && level.reset();
    (invoke(game.enemies, 'clear'),
      invoke(game.fx, 'clear'),
      invoke(game.combat, 'reset'),
      invoke(game.weapon, 'reset'),
      invoke(game.inventory, 'reset'),
      invoke(game.cpModes, 'reset'),
      invoke(game.cpEquipment, 'reset'),
      invoke(game.cpCombat, 'reset'),
      (run.time = 0),
      (run.cut = 0),
      (run.allCut = !1),
      (run.queue.length = 0),
      (run.pursuitT = 0),
      (run.pursuitLeft = 0),
      (run.contactSaid = !1),
      (run.lowSaid = !1),
      (run.extractHint = 0),
      run.used.clear(),
      (run.relays = objectives().map((P, V) => {
        let Y = (/([a-z0-9])$/i.exec(String(P.id || '')) || [0, String.fromCharCode(65 + V)])[1].toUpperCase();
        return (setRelay(P, 'live'), { o: P, id: P.id || 'relay_' + V, short: Y, t: 0, cut: !1, cutting: !1 });
      })),
      player.reset(level.playerStart),
      hud.reset && hud.reset(),
      (post.saturation = saturation),
      (post.flash = 0),
      markObjectives(),
      hud.setRelays && hud.setRelays(0, run.relays.length),
      spawnPatrol());
  }
  function setRelay(P, V) {
    try {
      let Y = P && P.object && P.object.userData;
      Y && typeof Y.setState == 'function' && Y.setState(V);
    } catch (Y) {
      console.error('[game] relay setState threw', Y);
    }
  }
  function markObjectives() {
    if (!hud.setMarkers) return;
    let P = run.relays
      .filter((V) => !V.cut)
      .map((V) => ({ id: V.id, short: V.short, label: V.o.label || 'Relay ' + V.short, pos: V.o.pos, kind: 'relay' }));
    (run.allCut &&
      level.extraction &&
      P.push({ id: 'extract', short: 'EX', label: level.harbor ? 'Boat' : 'Rescue', pos: level.extraction.pos, kind: 'extract' }),
      hud.setMarkers(P));
  }
  function deploy(options) {
    game.audio.leaveMenu(() => beginAudioDeploy(options));
  }
  function beginAudioDeploy({ skipIntro: P = !1, quick: V = !1, keepRetries: Y = !1 } = {}) {
    game.audio.resetRound();
    if (
      (Y || (run.retries = 0),
      menus.show('none'),
      menus.locationCard(!1),
      invoke(game.audio, 'setPaused', !1),
      reset(),
      invoke(game.weapon, 'setVisible', !0),
      (captured = !1),
      P)
    ) {
      ((post.fade = 0), play());
      return;
    }
    ((introTime = V ? mission.retryIntroSeconds : mission.introSeconds),
      (introCard = V),
      (introVoice = V),
      (player.enabled = !1),
      input.setGameplay && input.setGameplay(!1),
      hud.show(!1),
      (post.fade = 1),
      setState('intro'));
  }
  function play() {
    ((player.enabled = !0),
      hud.show(!0),
      input.setGameplay && input.setGameplay(!0),
      hud.setObjective(objectiveText()),
      setState('playing'),
      updateLookMode(!0));
  }
  function objectiveText() {
    if (run.allCut) return level.harbor ? 'Get to the boat' : 'Return to the rescue perimeter';
    let P = run.relays.length - run.cut;
    return run.cut === 0
      ? 'Cut the three uplink relays'
      : P === 1
        ? 'Cut the last relay'
        : `Cut the remaining ${P} relays`;
  }
  function updateLookMode(P) {
    let V = input.describeMode ? input.describeMode() : '';
    (menus.setLookMode(V),
      !(!P && V === lookMode) &&
        ((lookMode = V),
        flow.state === 'playing' &&
        (input.mode === 'drag' ||
          (input.mode === 'lock' && !input.locked && !game.params.shot && !game.params.autostart))
          ? hud.message(V, input.mode === 'drag' ? 7 : 4)
          : flow.state === 'playing' && input.locked && hud.message('', 0)));
  }
  (input.onModeChange && input.onModeChange(() => updateLookMode(!1)),
    game.events.on('input:lock', (P) => {
      if (P.locked) {
        ((captured = !0), updateLookMode(!1));
        return;
      }
      (flow.state === 'playing' && captured && pause(), (captured = !1));
    }),
    document.addEventListener('visibilitychange', () => {
      document.hidden && flow.state === 'playing' && pause();
    }),
    addEventListener('keydown', (P) => {
      flow.state !== 'title' ||
        menus.panelOpen ||
        (P.code !== 'Enter' && P.code !== 'NumpadEnter') ||
        (P.target && P.target.tagName === 'BUTTON') ||
        (invoke(game.audio, 'resume'), input.requestLock(), deploy({}));
    }));
  function pause() {
    flow.state === 'playing' &&
      (input.setGameplay && input.setGameplay(!1),
      input.exitLock(),
      invoke(game.audio, 'setPaused', !0),
      menus.setLookMode(
        input.mode === 'drag' ? input.describeMode() : input.touch ? '' : 'Resume recaptures the mouse.',
      ),
      hud.show(!1),
      menus.show('paused'),
      (pauseDebounce = 0.35),
      setState('paused'));
  }
  function resume(P) {
    flow.state === 'paused' &&
      (menus.show('none'),
      invoke(game.audio, 'setPaused', !1),
      hud.show(!0),
      input.setGameplay && input.setGameplay(!0),
      (captured = !1),
      input.requestLock(),
      setState('playing'),
      setTimeout(() => updateLookMode(!0), 700));
  }
  function spawnLocations(P) {
    let V = P === 'gull' ? 'air' : 'ground',
      Y = (level && level.enemySpawns) || [],
      L = Y.filter((Z) => Z.type === V);
    return L.length ? L : Y;
  }
  // Keep patrols hidden where possible and avoid recently used locations.
  function selectSpawn(P, { minDist: V = mission.spawnFar, from: Y = player.pos, preferHidden: L = !0 } = {}) {
    let Z = spawnLocations(P),
      J = null,
      oe = -1e9;
    for (let le of Z) {
      let R = Math.hypot(le.pos.x - Y.x, le.pos.z - Y.z),
        I = game.rng() * 1.5;
      if (((I += R >= V ? 2 + Math.min(1, (R - V) / 30) * 0.5 : -(V - R) / 4), L)) {
        (position.copy(le.pos), (position.y += P === 'gull' ? 0 : 1));
        let ae = !0;
        try {
          ae = game.physics.lineOfSight(position, player.eye);
        } catch {}
        ae || (I += 2.5);
      }
      let se = run.used.get(le);
      (se !== void 0 && run.time - se < 6 && (I -= 3), I > oe && ((oe = I), (J = le)));
    }
    let fe = new W();
    if (J) {
      (run.used.set(J, run.time), fe.copy(J.pos));
      let le = (game.rng() - 0.5) * 2.4,
        R = (game.rng() - 0.5) * 2.4,
        I = P === 'gull';
      try {
        I || (I = game.physics.nav.isWalkable(fe.x + le, fe.z + R, fe.y));
      } catch {
        I = !1;
      }
      I && ((fe.x += le), (fe.z += R));
    } else {
      let le = game.rng() * Math.PI * 2;
      fe.set(Zn(Y.x + Math.cos(le) * 26, -34, 26), 0, Zn(Y.z + Math.sin(le) * 26, -26, 24));
    }
    return (P === 'gull' && fe.y < 2.5 && (fe.y = 6 + game.rng() * 3), fe);
  }
  function spawnEnemy(P, V, Y) {
    let L = null;
    try {
      L = game.enemies.spawn(P, V, Y);
    } catch (Z) {
      console.error('[game] enemies.spawn threw', Z);
    }
    return L;
  }
  function spawnPatrol() {
    let P = (level.playerStart && level.playerStart.pos) || player.pos;
    for (let V of ['gull', 'hound'])
      for (let Y = 0; Y < mission.patrol[V]; Y++)
        spawnEnemy(V, selectSpawn(V, { minDist: 32, from: P, preferHidden: !0 }), { state: 'patrol' });
  }
  function queueWave(P) {
    let V = mission.waves[Math.min(P, mission.waves.length - 1)],
      Y = [];
    for (let oe = 0; oe < V.gull; oe++) Y.push('gull');
    for (let oe = 0; oe < V.hound; oe++) Y.splice(Math.min(Y.length, 1 + oe * 2), 0, 'hound');
    let L = 0,
      Z = 0;
    Y.forEach((oe, fe) => {
      let le = selectSpawn(oe);
      ((L += le.x - player.pos.x),
        (Z += le.z - player.pos.z),
        run.queue.push({ type: oe, pos: le, at: run.time + 1.6 + fe * mission.spawnStagger }));
    });
    let J = ((Math.atan2(L, -Z) * 180) / Math.PI + 360) % 360;
    hud.warn && hud.warn('Contact \u2014 ' + compass[Math.round(J / 45) % 8], 3.4);
  }
  function updateWaves(P) {
    let V = aliveCount();
    for (let Y = 0; Y < run.queue.length; Y++) {
      let L = run.queue[Y];
      if (run.time < L.at) continue;
      if (V >= mission.maxAlive) {
        L.at = run.time + 1;
        continue;
      }
      if (
        !spawnEnemy(L.type, L.pos, { state: 'alert', target: player.pos }) &&
        !game.enemies.stub &&
        (L.tries = (L.tries || 0) + 1) < 6
      ) {
        L.at = run.time + 1.5;
        continue;
      }
      (run.queue.splice(Y, 1), invoke(game.enemies, 'alert', player.pos, 60));
      break;
    }
    if (run.allCut) {
      if (
        ((run.pursuitT -= P),
        run.pursuitT <= 0 && run.pursuitLeft > 0 && !run.queue.length && V < mission.pursuitMinAlive)
      ) {
        ((run.pursuitT = mission.pursuitEvery), run.pursuitLeft--);
        let Y = game.rng() < 0.6 ? 'gull' : 'hound';
        run.queue.push({ type: Y, pos: selectSpawn(Y), at: run.time + 0.5 });
      }
      run.pursuitT <= 0 && ((run.pursuitT = 4), invoke(game.enemies, 'alert', player.pos, 90));
    }
  }
  function aliveCount() {
    try {
      return game.enemies.aliveCount ? game.enemies.aliveCount() : game.enemies.list.filter((P) => P.alive).length;
    } catch {
      return 0;
    }
  }
  (game.events.on('enemy:alert', () => {
    flow.state === 'playing' &&
      !run.contactSaid &&
      ((run.contactSaid = !0), hud.radio && hud.radio(radio.contact, 3.2));
  }),
    game.events.on('player:rescued', () => {
      flow.state === 'playing' && hud.message(level.harbor ? 'Hauled out of the water' : 'Returned to safe ground', 2.5);
    }));
  function nearestRelay() {
    let P = null,
      V = mission.interactRange;
    for (let Y of run.relays) {
      if (Y.cut) continue;
      let L = Y.o.pos.x - player.pos.x,
        Z = Y.o.pos.z - player.pos.z,
        J = Math.hypot(L, Z);
      J > V ||
        Math.abs((Y.o.pos.y || 0) - player.pos.y) > 2.5 ||
        // A harbor relay has a solid cabinet. Its center is behind its own
        // collider, so these relays use proximity and facing only.
        (!level.harbor && !game.physics.lineOfSight(player.eye, new W(Y.o.pos.x, Y.o.pos.y + 1.25, Y.o.pos.z))) ||
        (J > 0.9 &&
          (L * player.forward.x + Z * player.forward.z) /
            (J * Math.max(0.2, Math.hypot(player.forward.x, player.forward.z))) <
            mission.interactFacing) ||
        ((P = Y), (V = J));
    }
    return P;
  }
  // An interrupted cut decays. The final cut activates extraction and pursuit.
  function updateObjectives(P) {
    let V = player.alive ? nearestRelay() : null;
    for (let L of run.relays)
      L.cut ||
        (L === V && input.down('interact') && !(game.inventory && game.inventory.blocksInteract)
          ? (L.cutting || ((L.cutting = !0), setRelay(L.o, 'cutting')),
            (L.t += P / mission.cutSeconds),
            game.events.emit('objective:progress', { id: L.id, t: Math.min(1, L.t) }),
            L.t >= 1 && cutRelay(L))
          : L.t > 0 &&
            ((L.t = Math.max(0, L.t - P * 1.6)),
            L.cutting &&
              ((L.cutting = !1), setRelay(L.o, 'live'), game.events.emit('objective:progress', { id: L.id, t: 0 }))));
    V && !V.cut
      ? hud.setPrompt && hud.setPrompt('Cut relay ' + V.short, Fo(V.t))
      : hud.setPrompt && hud.setPrompt(null);
    let Y = level.extraction;
    if (Y && Y.pos) {
      let L = Math.hypot(Y.pos.x - player.pos.x, Y.pos.z - player.pos.z),
        Z = L < (Y.radius || 2.5) && Math.abs(Y.pos.y - player.pos.y) < 3.5;
      (Z && run.allCut && player.alive
        ? extract()
        : Z &&
          !run.allCut &&
          run.extractHint <= 0 &&
          ((run.extractHint = 8),
          hud.message(level.harbor
            ? 'Relays still live — the boat will not wait under fire'
            : 'Relays still live — disable all three uplinks before extraction', 3.5)),
        (run.extractHint = Math.max(0, run.extractHint - P)));
    }
  }
  function cutRelay(P) {
    ((P.cut = !0), (P.cutting = !1), (P.t = 1), run.cut++, setRelay(P.o, 'cut'));
    let V = run.relays.length;
    (game.events.emit('objective:done', { id: P.id, index: run.cut, total: V }),
      hud.setRelays && hud.setRelays(run.cut, V),
      hud.setPrompt && hud.setPrompt(null),
      player.addShake(0.18),
      queueWave(run.cut - 1),
      run.cut >= V
        ? ((run.allCut = !0),
          (run.pursuitLeft = mission.pursuitExtra),
          (run.pursuitT = 12),
          game.events.emit('objective:all', {}),
          hud.radio && hud.radio(radio.all, 4.5))
        : hud.radio && hud.radio(radio.cut[Math.min(run.cut - 1, radio.cut.length - 1)], 3.6),
      hud.setObjective(objectiveText()),
      markObjectives());
  }
  game.events.on('player:dead', () => {
    (flow.state !== 'playing' && flow.state !== 'paused') ||
      (input.setGameplay && input.setGameplay(!1),
      input.exitLock(),
      hud.setPrompt && hud.setPrompt(null),
      hud.show(!1),
      hud.clearRadio && hud.clearRadio(),
      menus.setDead({ time: run.time, relays: run.cut, total: run.relays.length }),
      setState('dead'));
  });
  function extract() {
    ((player.invulnerable = !0),
      (player.enabled = !1),
      input.setGameplay && input.setGameplay(!1),
      input.exitLock(),
      hud.setPrompt && hud.setPrompt(null),
      hud.show(!1),
      game.events.emit('extraction:reached', {}),
      hud.clearRadio && hud.clearRadio(),
      hud.radio && hud.radio(radio.done, 2.2));
    let P = (game.combat && game.combat.stats) || { shots: 0, hits: 0, kills: 0 },
      V = P.shots > 0 ? Zn(P.hits / P.shots, 0, 1) : null,
      Y =
        (run.time < 270 ? 2 : run.time < 400 ? 1 : 0) + (V >= 0.5 ? 2 : V >= 0.3 ? 1 : 0) + (run.retries === 0 ? 1 : 0),
      L = ['Messy', 'Loud', 'Steady', 'Clean', 'Sharp', 'Surgical'][Y];
    (menus.setDebrief({ time: run.time, accuracy: V, kills: P.kills || 0, retries: run.retries, rating: L }),
      setState('complete'));
  }
  function update(P) {
    switch (((elapsed += P), flow.state)) {
      case 'title':
        return (updateTour(P), !1);
      case 'intro':
        return (
          (post.fade = 1 - sl(0.25, Math.min(introTime, 2.6), elapsed)),
          !introCard && elapsed > 0.5 && ((introCard = !0), menus.locationCard(!0)),
          !introVoice && elapsed > 1.3 && ((introVoice = !0), hud.radio && hud.radio(radio.intro, 4.2)),
          elapsed > introTime - 0.6 &&
            !hud.root?.classList.contains('on') &&
            (hud.show(!0), hud.setObjective(objectiveText())),
          elapsed >= introTime && (menus.locationCard(!1), (post.fade = 0), play()),
          !0
        );
      case 'playing': {
        if (
          ((run.time += P),
          (post.fade = kn(post.fade || 0, 0, 6, P)),
          pauseDebounce > 0 && (pauseDebounce -= P),
          input.pressed('pause'))
        )
          return (pause(), !1);
        if ((updateObjectives(P), flow.state !== 'playing')) return !0;
        updateWaves(P);
        return (
          input.mode === 'lock' && !input.locked && !input.touch && !game.params.shot && !game.params.autostart
            ? ((reminder -= P), reminder <= 0 && ((reminder = 2), hud.message(input.describeMode(), 2.6)))
            : (reminder = 0.8),
          !run.lowSaid &&
            player.alive &&
            player.health < 30 &&
            ((run.lowSaid = !0), hud.radio && hud.radio(radio.low, 3)),
          !0
        );
      }
      case 'paused':
        return (
          pauseDebounce > 0 ? (pauseDebounce -= P) : input.pressed('pause') && (menus.closePanel() || resume(!1)),
          !1
        );
      case 'dead':
        return (
          (post.saturation = kn(post.saturation ?? 1, 0.12, 2.2, P)),
          (post.fade = kn(post.fade || 0, 0.55, 1.4, P)),
          elapsed > 1.5 && menus.screen !== 'dead' && menus.show('dead'),
          !0
        );
      case 'complete':
        return (
          (post.fade = kn(post.fade || 0, 0.72, 0.9, P)),
          (post.saturation = kn(post.saturation ?? 1, saturation * 0.7, 1, P)),
          elapsed > 3.3 && menus.screen !== 'complete' && menus.show('complete'),
          !0
        );
    }
    return !1;
  }
  return (
    buildTour(),
    (player.enabled = !1),
    hud.show(!1),
    invoke(game.weapon, 'setVisible', !1),
    input.setGameplay && input.setGameplay(!1),
    game.params.shot || game.params.autostart || menus.show('title'),
    flow
  );
}
