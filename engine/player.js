import { Vector3 as W, Euler as In } from '../vendor/three/three.module.min.js';
import { hasRoundRadio } from './rules/config.js';
import { createMouseLook } from './mouse-look.js';
import { Fo, Pi, Zn, bi, kn, oi, sl } from './world.js';
import { aimFov, aimSensitivity, cpPlayerSpeed, cpPlayerStance } from './combat/firearms.js';

var pi = (i, e, t) => Math.min(t, Math.max(e, i)),
  Pv = (i, e, t) => {
    let n = pi((t - i) / (e - i), 0, 1);
    return n * n * (3 - 2 * n);
  };
var h_ = {
    KeyW: 'forward',
    KeyS: 'back',
    KeyA: 'left',
    KeyD: 'right',
    Space: 'jump',
    ShiftLeft: 'walk',
    ShiftRight: 'walk',
    KeyC: 'crouch',
    ControlLeft: 'crouch',
    ControlRight: 'crouch',
    KeyR: 'reload',
    KeyE: 'interact',
    KeyF: 'melee',
    KeyV: 'melee',
    Enter: 'fire',
    NumpadEnter: 'fire',
    ArrowLeft: 'turnL',
    ArrowRight: 'turnR',
    ArrowUp: 'turnU',
    ArrowDown: 'turnD',
    KeyJ: 'turnL',
    KeyL: 'turnR',
    KeyI: 'turnU',
    KeyK: 'turnD',
  },
  f_ = 0.0021,
  d_ = 0.0052,
  p_ = 2.1,
  m_ = 3,
  If = 58,
  g_ = { pause: 1 };
function v_(i) {
  if (hasRoundRadio) delete h_.KeyC;
  else h_.KeyZ = 'ads';
  let e = (i.renderer && i.renderer.domElement) || document.getElementById('view'),
    t = document.getElementById('ui'),
    n = new Set(),
    s = new Set(),
    o = { key: new Set(), mouse: new Set(), touch: new Set(), pad: new Set() },
    r = !1,
    u = 0,
    h = [],
    f = {
      move: { x: 0, y: 0 },
      look: { dx: 0, dy: 0 },
      fire: !1,
      ads: !1,
      // Proving Grounds reserves Z for comparing weapon sounds.
      get zAims() { return !hasRoundRadio && !(i.provingDrills && i.audio?.weaponBank); },
      sprint: !1,
      crouch: !1,
      locked: !1,
      touch: !1,
      gamepad: !1,
      sensitivity: 1,
      invertY: !1,
      mode: 'lock',
      down(P) {
        return n.has(P) && (r || g_[P] === 1);
      },
      pressed(P) {
        return s.has(P) && (r || g_[P] === 1);
      },
      update: ee,
      endFrame: B,
      requestLock: A,
      exitLock: _,
      setGameplay(P) {
        r = !!P;
        if (!r) {
          resetMouse();
          if (!f.touch) f.mode = 'lock';
          v();
        }
        updateCursor();
        M?.root.classList.toggle('on', r && f.touch);
      },
      setPrompt(P) {
        M && M.btn.interact.classList.toggle('on', !!P);
      },
      onModeChange(P) {
        h.push(P);
      },
      pauseHint() {
        return window.CZMapLanguage?.language === 'fr'
          ? 'Échap ou P pour reprendre'
          : 'Esc or P to resume';
      },
      describeMode() {
        if (f.mode !== 'lock' || document.pointerLockElement === e) return '';
        return window.CZMapLanguage?.language === 'fr' ? 'Cliquer pour viser' : 'Click to aim';
      },
      showLookHint() {
        if (!r || f.touch || mouse.pending || i.params.shot || i.params.autostart ||
            i.gameplay?.playback || i.spectator?.active || i.spectator?.neutral) return;
        const message = f.describeMode();
        i.hud?.message?.(message, message ? 4 : 0);
      },
    };
  let exiting = false, resumeAfterUnlock = false;
  const mouse = createMouseLook(e, aim => {
    if (!r || f.locked || f.touch) return;
    if (aim) p('drag');
    else f.showLookHint();
  });
  function updateCursor() {
    e.classList.toggle('cp-mouse-look', r && !f.touch && (document.pointerLockElement === e || f.mode === 'drag'));
  }
  function resetMouse() {
    resumeAfterUnlock = false;
    mouse.reset();
    f.look.dx = f.look.dy = 0;
  }
  function p(P) {
    if (f.mode !== P) {
      f.mode = P;
      updateCursor();
      f.showLookHint();
      for (let V of h)
        try {
          V(P);
        } catch (Y) {
          console.error(Y);
        }
    }
  }
  function d(P, V, Y) {
    if (!V) return;
    let L = o[P];
    if (Y) {
      if (L.has(V)) return;
      (L.add(V), n.has(V) || (n.add(V), s.add(V)));
    } else {
      if (!L.delete(V)) return;
      !o.key.has(V) && !o.mouse.has(V) && !o.touch.has(V) && !o.pad.has(V) && n.delete(V);
    }
  }
  function v() {
    const heldPause = o.pad.has('pause');
    for (let P in o) o[P].clear();
    // The pad is polled every frame. Require release before the next pause.
    if (heldPause) o.pad.add('pause');
    s.clear();
    (n.clear(), (u = 0), (j = !1), M && (M.btn.ads.classList.remove('active'), ie(), (q = -1), (D = -1)));
  }
  (addEventListener('keydown', (P) => {
    // Bubble after the shop, radio, settings and native dialogs have handled
    // Escape. A new key press is a transition, independent of the frame rate.
    if (P.code === 'Escape' || P.code === 'KeyP') {
      if (P.repeat || P.defaultPrevented || P.ctrlKey || P.metaKey || P.altKey ||
          P.target?.closest?.('input,select,textarea,[contenteditable="true"]')) return;
      const game = i.game;
      if (game?.state === 'playing') game.pause();
      else if (game?.state === 'paused') game.menus.closePanel() || game.resume(true);
      else return;
      P.preventDefault();
      return;
    }
    if (!r) return;
    if (P.code === 'KeyZ' && !f.zAims) return;
    if ((!i.matchRounds || i.matchRounds.human?.alive) && !i.spectator?.active) mouse.retryCapture(P);
    let V = h_[P.code];
    if (!V) return;
    let Y = P.target;
    (Y && (Y.tagName === 'INPUT' || Y.tagName === 'SELECT' || Y.tagName === 'TEXTAREA')) ||
      (Y && Y.tagName === 'BUTTON' && (P.code === 'Space' || P.code === 'Enter' || P.code === 'NumpadEnter')) ||
      (r && (P.code === 'Space' || P.code.startsWith('Arrow') || P.code === 'ControlLeft') && P.preventDefault(),
      !P.repeat && d('key', V, !0));
  }),
    addEventListener('keyup', (P) => {
      d('key', h_[P.code], !1);
    }),
    addEventListener('blur', () => {
      resetMouse();
      if (f.mode === 'drag') p('lock');
      v();
    }));
  let g = (P) => (P === 0 ? 'fire' : P === 2 ? 'ads' : P === 1 ? 'melee' : null);
  function releaseMouseButtons() {
    for (const action of o.mouse) d('mouse', action, false);
    u = 0;
  }
  document.addEventListener('mouseleave', () => {
    if (document.pointerLockElement !== e) releaseMouseButtons();
  });
  (e.addEventListener('mousedown', (P) => {
    if (!(f.touch && performance.now() - E < 800) && r) {
      if (f.mode === 'lock' && (!f.locked || document.pointerLockElement !== e || exiting)) {
        if (P.button === 0) A({fromViewClick:true});
        P.preventDefault();
        return;
      }
      if (f.mode === 'drag') mouse.retryCapture(P);
      ((u |= 1 << P.button), d('mouse', g(P.button), !0), P.preventDefault());
    }
  }),
    addEventListener('mouseup', (P) => {
      ((u &= ~(1 << P.button)), d('mouse', g(P.button), !1));
    }),
    addEventListener('contextmenu', (P) => {
      (P.target === e || r) && P.preventDefault();
    }),
    addEventListener('mousemove', (P) => {
      if (!r || (f.mode !== 'drag' && (!f.locked || document.pointerLockElement !== e || exiting))) return;
      const delta = mouse.move(P);
      if (!delta) return;
      f.look.dx += delta.dx * f_ * f.sensitivity;
      f.look.dy += delta.dy * f_ * f.sensitivity * (f.invertY ? -1 : 1);
    }),
    document.addEventListener('pointerlockchange', () => {
      const owned = f.locked;
      const expected = exiting;
      f.locked = document.pointerLockElement === e;
      if (!f.locked) exiting = false;
      if (f.locked === owned) return;
      const requested = mouse.pending;
      const resume = resumeAfterUnlock;
      // Keep real movement accumulated between menu close and lock grant.
      if (f.locked && requested && f.mode === 'drag') mouse.reset();
      else resetMouse();
      updateCursor();
      if (f.locked) {
        // A request from before pause/blur may resolve after keyboard resume.
        if (!requested || i.game?.state === 'paused' || document.hidden) return _();
        if (!f.touch) p('lock');
        f.showLookHint();
      } else {
        releaseMouseButtons();
        if (resume && r) A({fromMenu:true});
        else if (!expected && r && !i.matchRounds?.handlesUnlock) i.game?.pause();
      }
      i.events.emit('input:lock', { locked: f.locked });
    }));
  function A(options) {
    if (i.gameplay?.playback || i.spectator?.neutral || i.spectator?.active) return;
    if (options?.fromMenu && exiting && f.locked) {
      resumeAfterUnlock = true;
      return;
    }
    if (!(f.touch || f.locked)) {
      mouse.request(options);
      try {
        e.focus({ preventScroll: !0 });
      } catch {}
    }
  }
  function _() {
    try {
      exiting = f.locked || document.pointerLockElement === e;
      if (document.pointerLockElement === e) document.exitPointerLock();
    } catch {}
  }
  let M = null,
    E = 0,
    w = -1,
    S = 0,
    z = 0,
    H = 0,
    O = 0,
    q = -1,
    U = 0,
    T = 0,
    D = -1,
    C = 0,
    G = 0,
    j = !1;
  // Only ordinary sights latch. Scopes and shields consume one press per
  // step, while a grenade must receive both the press and the release.
  const toggleAim = () => !i.cpEquipment?.active && !i.cpModes?.hasSecondary;
  function N() {
    let P = document.createElement('div');
    ((P.className = 'touch'),
      (P.innerHTML =
        '<div class="t-stick"><i class="t-ring"></i><i class="t-nub"></i></div><button class="t-btn t-fire" data-a="fire" aria-label="Fire"><span>FIRE</span></button><button class="t-btn t-ads" data-a="ads" aria-label="Aim"><span>AIM</span></button><button class="t-btn t-reload" data-a="reload" aria-label="Reload"><span>RLD</span></button><button class="t-btn t-jump" data-a="jump" aria-label="Jump"><span>JUMP</span></button><button class="t-btn t-interact" data-a="interact" aria-label="Interact"><span>USE</span></button><button class="t-btn t-pause" data-a="pause" aria-label="Pause"><span>II</span></button>'),
      t.appendChild(P));
    let V = (L) => P.querySelector(L),
      Y = {
        root: P,
        stick: V('.t-stick'),
        nub: V('.t-nub'),
        btn: {
          fire: V('.t-fire'),
          ads: V('.t-ads'),
          reload: V('.t-reload'),
          jump: V('.t-jump'),
          interact: V('.t-interact'),
          pause: V('.t-pause'),
        },
      };
    for (let L in Y.btn) {
      let Z = Y.btn[L];
      Z.addEventListener(
        'touchstart',
        (oe) => {
          (oe.preventDefault(), oe.stopPropagation(), (E = performance.now()));
          let fe = oe.changedTouches[0];
          if (L === 'ads' && toggleAim()) {
            ((j = !j), Z.classList.toggle('active', j));
            return;
          }
          (L === 'fire' && ((D = fe.identifier), (C = fe.clientX), (G = fe.clientY)),
            Z.classList.add('active'),
            d('touch', L, !0));
        },
        { passive: !1 },
      );
      let J = (oe) => {
        if ((oe.preventDefault(), oe.stopPropagation(), L !== 'ads' || o.touch.has(L))) {
          if (L === 'fire') {
            let fe = !1;
            for (let le of oe.changedTouches) le.identifier === D && (fe = !0);
            if (!fe) return;
            D = -1;
          }
          (Z.classList.remove('active'), d('touch', L, !1));
        }
      };
      (Z.addEventListener('touchend', J, { passive: !1 }),
        Z.addEventListener('touchcancel', J, { passive: !1 }),
        Z.addEventListener(
          'touchmove',
          (oe) => {
            if ((oe.preventDefault(), L === 'fire'))
              for (let fe of oe.changedTouches)
                fe.identifier === D && (Q(fe.clientX - C, fe.clientY - G), (C = fe.clientX), (G = fe.clientY));
          },
          { passive: !1 },
        ),
        Z.addEventListener('contextmenu', (oe) => oe.preventDefault()));
    }
    return Y;
  }
  function Q(P, V) {
    ((f.look.dx += P * d_ * f.sensitivity), (f.look.dy += V * d_ * f.sensitivity * (f.invertY ? -1 : 1)));
  }
  function K() {
    f.touch ||
      ((f.touch = !0),
      _(),
      M || (M = N()),
      M.root.classList.toggle('on', r),
      document.documentElement.classList.add('is-touch'),
      p('touch'));
  }
  function ie() {
    ((w = -1), (H = O = 0), M && M.stick.classList.remove('on'));
  }
  (addEventListener(
    'touchstart',
    () => {
      ((E = performance.now()), K());
    },
    { passive: !0, capture: !0 },
  ),
    e.addEventListener(
      'touchstart',
      (P) => {
        if ((P.preventDefault(), !!r))
          for (let V of P.changedTouches)
            V.clientX < innerWidth * 0.45 && w < 0
              ? ((w = V.identifier),
                (S = V.clientX),
                (z = V.clientY),
                (H = O = 0),
                M &&
                  ((M.stick.style.transform = `translate3d(${S}px,${z}px,0)`),
                  (M.nub.style.transform = 'translate3d(0,0,0)'),
                  M.stick.classList.add('on')))
              : q < 0 && ((q = V.identifier), (U = V.clientX), (T = V.clientY));
      },
      { passive: !1 },
    ),
    e.addEventListener(
      'touchmove',
      (P) => {
        if ((P.preventDefault(), !!r))
          for (let V of P.changedTouches)
            if (V.identifier === w) {
              let Y = V.clientX - S,
                L = V.clientY - z,
                Z = Math.hypot(Y, L);
              (Z > If && ((Y *= If / Z), (L *= If / Z)),
                (H = Y / If),
                (O = -L / If),
                M && (M.nub.style.transform = `translate3d(${Y.toFixed(1)}px,${L.toFixed(1)}px,0)`));
            } else V.identifier === q && (Q(V.clientX - U, V.clientY - T), (U = V.clientX), (T = V.clientY));
      },
      { passive: !1 },
    ));
  let F = (P) => {
    for (let V of P.changedTouches) V.identifier === w ? ie() : V.identifier === q && (q = -1);
  };
  (e.addEventListener('touchend', F, { passive: !1 }), e.addEventListener('touchcancel', F, { passive: !1 }));
  let X = {
      0: 'jump',
      1: 'crouch',
      2: 'reload',
      3: 'interact',
      5: 'melee',
      6: 'ads',
      7: 'fire',
      9: 'pause',
      10: 'walk',
      11: 'melee',
    },
    ne = typeof navigator < 'u' && !!navigator.getGamepads,
    re = 0,
    $ = 0,
    ue = (P) => {
      let V = Math.abs(P);
      return V < 0.16 ? 0 : (Math.sign(P) * (V - 0.16)) / 0.84;
    };
  function me(P) {
    if (((re = $ = 0), !ne)) return;
    let V;
    try {
      V = navigator.getGamepads();
    } catch (error) {
      // Retry transient read failures, but respect a browser permissions block.
      if (error?.name === 'SecurityError') ne = false;
    }
    let Y = null;
    for (let J = 0; V && J < V.length; J++)
      if (V[J] && V[J].connected && V[J].mapping === 'standard') {
        Y = V[J];
        break;
      }
    if (!Y) {
      // Release only the pad's contribution to shared actions such as fire.
      if (f.gamepad) {
        f.gamepad = false;
        for (const action of o.pad) d('pad', action, false);
      }
      return;
    }
    ((f.gamepad = !0), (re = ue(Y.axes[0] || 0)), ($ = -ue(Y.axes[1] || 0)));
    let L = ue(Y.axes[2] || 0),
      Z = ue(Y.axes[3] || 0);
    r &&
      ((f.look.dx += L * Math.abs(L) * m_ * P * f.sensitivity),
      (f.look.dy += Z * Math.abs(Z) * m_ * 0.7 * P * f.sensitivity * (f.invertY ? -1 : 1)));
    for (let J in X) {
      let oe = Y.buttons[J];
      d('pad', X[J], !!oe && (oe.pressed || oe.value > 0.4));
    }
  }
  function ee(P) {
    me(P);
    if (j && (!toggleAim() || i.inventory?.canAim === false)) {
      j = false;
      M.btn.ads.classList.remove('active');
    }
    let V = 0,
      Y = 0,
      L = !1;
    if (r) {
      ((V = (n.has('right') ? 1 : 0) - (n.has('left') ? 1 : 0)),
        (Y = (n.has('forward') ? 1 : 0) - (n.has('back') ? 1 : 0)),
        (L = n.has('sprint')),
        w >= 0 && ((V += H), (Y += O)),
        (V += re),
        (Y += $));
      let Z = Math.hypot(V, Y);
      Z > 1 && ((V /= Z), (Y /= Z));
      let J = (n.has('turnR') ? 1 : 0) - (n.has('turnL') ? 1 : 0),
        oe = (n.has('turnD') ? 1 : 0) - (n.has('turnU') ? 1 : 0);
      (J && (f.look.dx += J * p_ * P), oe && (f.look.dy += oe * p_ * 0.6 * P));
    }
    ((f.move.x = V),
      (f.move.y = Y),
      (f.fire = r && n.has('fire')),
      (f.ads = r && (n.has('ads') || j)),
      (f.sprint = r && L),
      (f.crouch = r && n.has('crouch')));
  }
  function B() {
    (s.clear(), (f.look.dx = 0), (f.look.dy = 0));
  }
  return f;
}
var Mt = {
    walk: 3.8,
    sprint: 6.4,
    crouch: 1.9,
    ads: 2.4,
    accelGround: CZ.movement.groundAcceleration,
    decelGround: 26,
    accelAir: CZ.movement.airAcceleration,
    gravity: CZ.movement.gravity,
    jumpApex: CZ.movement.jumpHeight,
    standHeight: CZ.movement.standHeight,
    crouchHeight: CZ.movement.crouchHeight,
    eyeRate: 11,
    stride: { walk: 1.55, sprint: 2.1, crouch: 1.05 },
    bobY: 0.024,
    bobX: 0.013,
    bobSprint: 1.9,
    bobAds: 0.22,
    rollStrafe: 0.02,
    landDip: 0.36,
    landDipMax: 0.2,
    fovSprint: 6,
    fovAds: aimFov,
    adsLook: aimSensitivity,
    regenDelay: 4,
    regenRate: 25,
    recoilKeep: 0.35,
    recoilApply: 34,
    recoilRecover: 6.5,
    recoilHold: 0.09,
    shakeDecay: 1.7,
    shakePitch: 0.03,
    shakeYaw: 0.03,
    shakeRoll: 0.045,
    pitchLimit: 1.5,
  },
  rC = Math.sqrt(2 * Mt.gravity * Mt.jumpApex);
function x_(i) {
  let e = i.camera,
    t = () => (i.render && i.render.post) || n,
    n = {},
    s = Pi.eye,
    o = Mt.standHeight,
    r = 0,
    a = 0,
    l = !0,
    c = 0,
    u = 0,
    h = 0,
    f = 0,
    p = 0,
    d = 0,
    v = 0,
    g = { x: 0, v: 0 },
    x = 0,
    y = 0,
    b = 0,
    m = 0,
    A = 0,
    _ = 0,
    M = 0,
    E = 99,
    w = 0,
    S = 0,
    z = 0,
    H = Pi.fov,
    O = 0,
    q = 'concrete',
    U = new W(),
    T = new In(0, 0, 0, 'YXZ'),
    D = new W(),
    C = {
      pos: new W(),
      eye: new W(),
      vel: new W(),
      forward: new W(0, 0, -1),
      yaw: 0,
      pitch: 0,
      health: 100,
      maxHealth: 100,
      alive: !0,
      onGround: !0,
      sprinting: !1,
      crouching: !1,
      ads: 0,
      speed: 0,
      enabled: !0,
      invulnerable: !1,
      baseFov: Pi.fov,
      hurtPulse: 0,
      lookScale: 1,
      lastSafe: D,
      tuning: Mt,
      reset(F) {
        let X = F || (i.level && i.level.playerStart) || { pos: new W(), yaw: 0 };
        (C.pos.copy(X.pos),
          (C.yaw = X.yaw || 0),
          (C.pitch = X.pitch || 0),
          C.vel.set(0, 0, 0),
          (C.health = C.maxHealth),
          (C.alive = !0),
          (C.onGround = !0),
          (C.sprinting = !1),
          (C.ducking = !!X.ducking),
          (C.duckTime = X.duckTime || 0),
          (C.crouching = !!X.crouching),
          (C.invulnerable = !1),
          (C.speed = 0),
          (s = Pi.eye),
          (o = C.crouching ? Mt.crouchHeight : Mt.standHeight),
          (r = 0),
          (a = 0),
          (l = !0),
          (c = 0),
          (u = 0),
          (h = 0),
          (f = 0),
          (p = d = 0),
          (v = 0),
          (g.x = g.v = 0),
          (x = y = b = m = 0),
          (A = 0),
          (_ = 0),
          (E = 99),
          (w = 0),
          (S = 0),
          (z = 0),
          (C.hurtPulse = 0),
          D.copy(C.pos));
        let ne = t();
        ((ne.damage = 0), (ne.lowHealth = 0), (ne.ads = 0), K(0));
      },
      damage(F, X) {
        !C.alive ||
          C.invulnerable ||
          !(F > 0) ||
          ((C.health = Math.max(0, C.health - F)),
          (E = 0),
          (w = Math.min(1, w + 0.35 + F / 40)),
          C.addShake(0.22 + F / 70),
          i.events.emit('player:hit', { amount: F, fromPos: X }),
          C.health <= 0 && ((C.alive = !1), (z = 0), (C.sprinting = !1), i.events.emit('player:dead', {})));
      },
      heal(F) {
        C.alive && (C.health = Math.min(C.maxHealth, C.health + F));
      },
      addRecoil(F = 0, X = 0) {
        let ne = Mt.recoilKeep;
        ((C.pitch = Zn(C.pitch + F * ne, -Mt.pitchLimit, Mt.pitchLimit)),
          (C.yaw += X * ne),
          (x += F * (1 - ne)),
          (y += X * (1 - ne)),
          (x = Zn(x, -0.3, 0.3)),
          (y = Zn(y, -0.2, 0.2)),
          (A = Mt.recoilHold));
      },
      addShake(F = 0.3) {
        _ = Math.min(1, _ + F);
      },
      setFov(F) {
        C.baseFov = Zn(+F || Pi.fov, 55, 100);
      },
      update: N,
    };
  i.events.on('explosion', (F) => {
    if (!F || !F.pos) return;
    let X = C.eye.distanceTo(F.pos),
      ne = F.size || 1,
      re = Fo(1 - X / (14 + ne * 10)) * (0.35 + 0.35 * ne);
    re > 0.01 && C.addShake(re);
  });
  function j() {
    let F = C.pos.x,
      X = C.pos.z;
    try {
      if (i.ground && i.ground.isPuddle && C.pos.y < 0.05 && i.ground.isPuddle(F, X)) return 'water';
    } catch {}
    if (q && q !== 'concrete') return q;
    try {
      return (i.level && i.level.groundSurfaceAt && i.level.groundSurfaceAt(F, X)) || q || 'concrete';
    } catch {
      return q || 'concrete';
    }
  }
  function N(F) {
    let X = i.input,
      ne = i.weapon || {};
    if (
      (ne.stub || typeof ne.ads != 'number'
        ? ((O = kn(O, C.enabled && X.ads ? 1 : 0, 14, F)), (C.ads = O))
        : (C.ads = Fo(ne.ads)),
      !C.alive)
    ) {
      ((z += F), Q(F), K(F), ie(F));
      return;
    }
    const stepStartX = C.pos.x,
      stepStartZ = C.pos.z;
    C.walking = C.enabled && X.down('walk');
    let re = C.enabled && (!i.matchRounds || i.matchRounds.canMove);
    ((C.lookScale = i.cpModes?.lookScale(bi(1, Mt.adsLook, C.ads)) ?? bi(1, Mt.adsLook, C.ads)),
      C.enabled &&
        !i.matchRounds?.modalOpen &&
        ((C.yaw -= X.look.dx * C.lookScale),
        (C.pitch = Zn(C.pitch - X.look.dy * C.lookScale, -Mt.pitchLimit, Mt.pitchLimit)),
        (C.yaw > Math.PI * 4 || C.yaw < -Math.PI * 4) && (C.yaw = C.yaw % (Math.PI * 2))),
      (s -= cpPlayerStance(i, C, !!(re && X.crouch), F)));
    o = C.crouching ? Mt.crouchHeight : Mt.standHeight;
    let ue = re ? X.move.x : 0,
      me = re ? X.move.y : 0,
      ee = ue * ue + me * me > 0.01;
    let P = cpPlayerSpeed(i, C);
    if (!C.onGround && C.crouching) P = Math.max(P, Math.hypot(C.vel.x, C.vel.z));
    let V = Math.sin(C.yaw),
      Y = Math.cos(C.yaw);
    U.set(ue * Y - me * V, 0, -ue * V - me * Y).multiplyScalar(P);
    CZ.movement.approach(
      C.vel,
      U.x,
      U.z,
      F * (C.onGround ? (ee ? Mt.accelGround : Mt.decelGround) : ee ? Mt.accelAir : 0.6),
    );
    (re &&
      C.onGround &&
      X.pressed('jump') &&
      ((C.vel.y = rC), (C.onGround = !1), i.events.emit('player:jump', { pos: C.pos })),
      (C.vel.y -= Mt.gravity * F * 0.5),
      C.vel.y < -40 && (C.vel.y = -40));
    let le = C.vel.y,
      R = i.physics.moveCapsule(C.pos, C.vel, F, Pi.radius, o, l) || {};
    R.onGround || (C.vel.y -= Mt.gravity * F * 0.5);
    let I = i.physics.bounds;
    if (
      (I &&
        ((C.pos.x = Zn(C.pos.x, I.min.x + 0.4, I.max.x - 0.4)), (C.pos.z = Zn(C.pos.z, I.min.z + 0.4, I.max.z - 0.4))),
      (C.onGround = !!R.onGround),
      R.surface && (q = R.surface),
      C.onGround)
    ) {
      if (!l && c > 0.12) {
        let ce = Math.max(0, -le, u);
        ((g.v -= Math.min(ce * Mt.landDip, 3.2)),
          ce > 7.5 && C.addShake(Math.min(0.5, (ce - 7.5) * 0.06)),
          i.events.emit('player:land', { speed: ce, surface: j(), pos: C.pos }),
          ce > 13 && C.damage((ce - 13) * 7, null, 'fall'),
          (h = 0.35));
      }
      c = 0;
      u = 0;
      // Keep the last dry footing when walking off a quay.
      if (i.level?.harbor ? C.pos.x <= oi.quayX - 1.2 && C.pos.y > -0.5 : C.pos.y > (i.level?.safeGroundY ?? -20)) D.copy(C.pos);
    } else ((c += F), (u = Math.max(u, -C.vel.y)));
    ((l = C.onGround),
      C.pos.y < (i.level?.harbor ? oi.seaY - 2.2 : (i.level?.rescueY ?? -12)) &&
        (C.pos.copy(D),
        C.vel.set(0, 0, 0),
        (C.onGround = !0),
        (l = !0),
        (_ = 0.6),
        (C.yaw += Math.PI),
        C.damage(12, null),
        i.events.emit('player:rescued', {})),
      (C.speed = Math.hypot(C.vel.x, C.vel.z)));
    const footTravel = Math.hypot(C.pos.x - stepStartX, C.pos.z - stepStartZ);
    if (
      !i.matchRounds &&
      C.onGround &&
      !i.level?.onLadder &&
      !C.walking &&
      !C.ducking &&
      !C.crouching &&
      footTravel > F * 3.4 &&
      footTravel < 8 * F + 0.1
    ) {
      const footIndex = Math.floor(h);
      h += footTravel / 1.8;
      if (Math.floor(h) > footIndex)
        i.events.emit('player:step', {
          pos: C.pos,
          surface: j(),
          side: footIndex % 2 ? 'right' : 'left',
          sprint: C.sprinting,
        });
    } else h = Math.floor(h);
    let ae = C.onGround
      ? Fo(C.speed / Mt.walk) * (C.sprinting ? Mt.bobSprint : 1) * bi(1, Mt.bobAds, C.ads) * (C.crouching ? 0.7 : 1)
      : 0;
    ((f = kn(f, ae, 9, F)), (d = -Math.cos(h * Math.PI * 2) * Mt.bobY * f), (p = Math.sin(h * Math.PI) * Mt.bobX * f));
    let k = C.vel.x * Y - C.vel.z * V;
    ((v = kn(v, (-k / Mt.sprint) * Mt.rollStrafe * bi(1, 0.4, C.ads), 8, F)),
      (E += F),
      E > Mt.regenDelay && C.health < C.maxHealth && (C.health = Math.min(C.maxHealth, C.health + Mt.regenRate * F)),
      K(F),
      ie(F));
  }
  function Q(F) {
    ((C.vel.x = kn(C.vel.x, 0, 5, F)), (C.vel.z = kn(C.vel.z, 0, 5, F)), (C.vel.y -= Mt.gravity * F));
    try {
      let X = i.physics.moveCapsule(C.pos, C.vel, F, Pi.radius, 0.6, l);
      l = !!(X && X.onGround);
    } catch {}
    (C.pos.y < oi.seaY - 1 && ((C.pos.y = oi.seaY - 1), (C.vel.y = 0)),
      (C.speed = 0),
      (C.sprinting = !1),
      (f = kn(f, 0, 10, F)),
      (p *= 0.9),
      (d *= 0.9));
  }
  function K(F) {
    let X = C.ducking || C.crouching ? Pi.crouchEye : Pi.eye,
      ne = 0,
      re = 0;
    if (C.alive) F > 0 ? (s = kn(s, X, Mt.eyeRate, F)) : (s = X);
    else {
      let Z = sl(0, 0.85, z),
        J = Z * Z;
      ((X = bi(Pi.eye, 0.22, J)),
        (s = kn(s, X, 18, F)),
        (ne = 1.15 * J),
        (re = -0.25 * Z + 0.12 * Math.sin(Z * Math.PI)));
    }
    if (F > 0) {
      let Z = -g.x * 150 - g.v * 17;
      ((g.v += Z * F),
        (g.x += g.v * F),
        (g.x = Zn(g.x, -Mt.landDipMax, 0.05)),
        (A -= F),
        A <= 0 && ((x = kn(x, 0, Mt.recoilRecover, F)), (y = kn(y, 0, Mt.recoilRecover, F))),
        (b = kn(b, x, Mt.recoilApply, F)),
        (m = kn(m, y, Mt.recoilApply, F)),
        (_ = Math.max(0, _ - Mt.shakeDecay * F)),
        (M += F));
    }
    let $ = Math.sin(C.yaw),
      ue = Math.cos(C.yaw);
    C.eye.set(C.pos.x + p * ue, C.pos.y + s + d + g.x, C.pos.z - p * $);
    let me = Zn(C.pitch + b, -1.55, 1.55),
      ee = C.yaw + m;
    (T.set(me, ee, 0, 'YXZ'), C.forward.set(0, 0, -1).applyEuler(T));
    let B = _ * _,
      P = M,
      V = B * Mt.shakePitch * (Math.sin(P * 43.1) + 0.6 * Math.sin(P * 71.7 + 1.3)),
      Y = B * Mt.shakeYaw * (Math.sin(P * 37.3 + 2.1) + 0.6 * Math.sin(P * 83.9)),
      L = B * Mt.shakeRoll * (Math.sin(P * 29.7 + 0.7) + 0.5 * Math.sin(P * 61.3 + 4));
    e.position.copy(C.eye);
    e.rotation.set(me + V + re + g.x * 0.12, ee + Y, v + L + ne + p * 0.35, 'YXZ');
    // Capture cameras can pin their FOV. Still give the scope its return angle.
    const fixedFov = Number(i.params?.fov);
    const target = fixedFov || bi(C.baseFov + (C.sprinting ? Mt.fovSprint : 0), Mt.fovAds, C.ads);
    H = i.cpModes?.viewFov(target) ?? (fixedFov || (F > 0 ? kn(H, target, C.ads > 0.02 && C.ads < 0.98 ? 30 : 7, F) : target));
    if (Math.abs(e.fov - H) > 0.01) {
      e.fov = H;
      e.updateProjectionMatrix();
    }
    i.cpModes?.camera();
  }
  function ie(F) {
    ((w = Math.max(0, w - F * 1.9)), (C.hurtPulse = w));
    let X = C.alive ? sl(0.55, 0.12, C.health / C.maxHealth) : 1;
    S = kn(S, X, 4, F);
    let ne = t();
    ((ne.damage = w), (ne.lowHealth = S), (ne.ads = C.ads));
  }
  return C;
}
function zv(i) {
  let e = { shots: 0, hits: 0, kills: 0 };
  return (
    i.events.on('enemy:killed', () => {
      e.kills++;
    }),
    {
      stats: e,
      reset() {
        e.shots = e.hits = e.kills = 0;
      },
      playerShot(
        n,
        s,
        { damage: o = 28, range: r = 300, impulse: a = 1, damageAtDistance: cpDamageAtDistance = null } = {},
      ) {
        e.shots++;
        let l = i.physics.raycast(n, s, r),
          c = i.enemies.raycast(n, s, l ? l.dist : r);
        if (c) {
          e.hits++;
          let u = c.part === 'weak' ? 2.2 : 1,
            h = c.enemy.damage((cpDamageAtDistance ? cpDamageAtDistance(c.dist) : o) * u, c.point, s, c.part) === !0,
            f = {
              point: c.point,
              normal: c.normal || s.clone().negate(),
              dist: c.dist,
              surface: 'enemy',
              enemy: c.enemy,
              part: c.part,
              dir: s,
              from: 'player',
              killed: h,
            };
          return (
            i.events.emit('impact', f),
            i.events.emit('player:hitEnemy', { enemy: c.enemy, part: c.part, killed: h, weak: c.part === 'weak' }),
            f
          );
        }
        if (l) {
          let u = {
            point: l.point,
            normal: l.normal,
            dist: l.dist,
            surface: l.surface,
            enemy: null,
            dir: s,
            from: 'player',
          };
          return (i.events.emit('impact', u), u);
        }
        return null;
      },
      enemyShot(n, s, { damage: o = 6, range: r = 200 } = {}) {
        let a = i.physics.raycast(n, s, r),
          l = a ? a.dist : r,
          c = i.player;
        if (c && c.alive) {
          let u = nm.copy(c.pos);
          u.y += 1;
          let h = u.sub(n).dot(s);
          if (h > 0 && h < l) {
            zf.copy(n).addScaledVector(s, h);
            let f = Math.abs(zf.y - (c.pos.y + 0.95));
            if (Math.hypot(zf.x - c.pos.x, zf.z - c.pos.z) < 0.38 && f < 0.95) return (c.damage(o, n), !0);
          }
        }
        return (
          a &&
            i.events.emit('impact', {
              point: a.point,
              normal: a.normal,
              dist: a.dist,
              surface: a.surface,
              enemy: null,
              dir: s,
              from: 'enemy',
            }),
          !1
        );
      },
      explode(n, s = 5, o = 80, r = 'player') {
        for (let l of i.enemies.list) {
          if (!l.alive) continue;
          let c = l.pos.distanceTo(n);
          c < s &&
            i.physics.lineOfSight(n, nm.copy(l.pos).setY(l.pos.y + 0.5)) &&
            l.damage(o * (1 - c / s), l.pos, zf.copy(l.pos).sub(n).normalize(), 'body');
        }
        let a = i.player;
        if (a && a.alive) {
          let l = nm
            .copy(a.pos)
            .setY(a.pos.y + 1)
            .distanceTo(n);
          l < s && i.physics.lineOfSight(n, nm.copy(a.pos).setY(a.pos.y + 1)) && a.damage(o * 0.5 * (1 - l / s), n);
        }
      },
    }
  );
}
var nm = new W(),
  zf = new W();

export { v_, x_, zv };
