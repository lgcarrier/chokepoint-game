import { mountSwitchSettings } from './combat/slots.js';
import { lowAmmoLimit, reticleType, showAimDot, showHipCrosshair } from './combat/firearms.js';
import { createHipReticle, objectiveItem } from './sprites/gear-renderer.js';
import * as lt from '../vendor/three/three.module.min.js';
import { Vector3 as W, PlaneGeometry as rn, Vector2 as Ae } from '../vendor/three/three.module.min.js';
import {
  Dy,
  Ef,
  Fo,
  Gg,
  Hg,
  Ka,
  Lr,
  Mn,
  Pi,
  Pr,
  Qa,
  Qi,
  Sf,
  Yg,
  Zn,
  av,
  d3,
  dr,
  e0,
  en,
  il,
  kn,
  lv,
  ob,
  skySource,
  sl,
  zy,
} from './world.js';
import { MATCH_ROUND_CONFIG, hasRoundRadio } from './rules/config.js';
import { sAP } from './physics.js';
import { v_, x_, zv } from './player.js';
import { Cf } from './effects.js';
import { createCPHostAudio } from './audio/scene.js';
import { dm } from './sprites/controller.js';
import { installVintageGear } from './sprites/gear.js';
import { VintageAssets } from './sprites/atlas.js';
import { installMatchPreload } from './sprites/match-preload.js';
import { installCPInventory } from './combat/inventory.js';
import { installCPCombat, installCPFireModes, installCPWeaponAudio } from './combat/firearms.js';
import { installCPEquipment } from './combat/equipment.js';
import { combatInterval, installActiveClock, runCombatFrame } from './combat/timing.js';
import { installMatchRoundShadows } from './shadows.js';
import { installVintageWhiskers } from './sprites/visitor.js';
import { installPerformanceMeter, matchPerformance, matchPrewarm } from './performance.js';
import { installSoloAnalytics } from './analytics.js';
import { createDefusalLocations, installDefusalRounds } from './defusal.js';
import { installMatchRounds } from './match.js';
import { createRescueBotObjectives } from './bots/rescue.js';
import './identity.js';
import './rules/simulation.js';
import './rules/buy.js';
import './rules/vip.js';
import './rules/demolition.js';
import './audio/banks.js';
import './audio/sound.js';
import './audio/emitters.js';
import './bots/policy.js';

var tx = 4,
  nx = -90,
  WC = 450,
  GC = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' },
  ix = 2 * Math.PI * 19;
function li(i, e, t) {
  let n = document.createElement(i);
  return (e && (n.className = e), t != null && (n.innerHTML = t), n);
}
function hM(i) {
  let e = document.getElementById('ui'),
    t = li('div', 'hud');
  t.setAttribute('aria-hidden', 'true');
  let n = li('div', 'h-compass'),
    s = li('div', 'h-tape'),
    o = '';
  for (let k = nx; k <= WC; k += 5) {
    let ce = (k - nx) * tx,
      ve = ((k % 360) + 360) % 360,
      _e = ve % 45 === 0,
      Te = ve % 15 === 0;
    ((o += `<i class="${_e ? 'mj' : Te ? 'md' : 'mn'}" style="left:${ce}px"></i>`),
      _e
        ? (o += `<b class="${ve % 90 === 0 ? 'card' : 'ic'}" style="left:${ce}px">${GC[ve]}</b>`)
        : ve % 15 === 0 && (o += `<b class="num" style="left:${ce}px">${String(ve).padStart(3, '0')}</b>`));
  }
  s.innerHTML = o;
  let r = li('div', 'h-tape-wrap');
  r.appendChild(s);
  let a = li('div', 'h-cmarks'),
    l = li('div', 'h-heading', '000');
  n.append(r, li('i', 'h-needle'), a, l);
  let c = li(
      'div',
      'h-obj',
      '<div class="h-k">Objective</div><div class="h-obj-t"></div>' +
        (i.level.solo ? '<div class="h-relays"><span>Relays</span><i></i><i></i><i></i><b>0/3</b></div>' : ''),
    ),
    u = c.querySelector('.h-obj-t'),
    d = li('div', 'h-warn'),
    reticle = createHipReticle(),
    aimDot = li('div', 'cp-aim-dot'),
    x = li('div', 'h-hit', '<i></i><i></i><i></i><i></i>'),
    y = li('div', 'h-arcs'),
    b = [];
  for (let k = 0; k < 4; k++) {
    let ce = li(
      'div',
      'h-arc',
      '<svg viewBox="-100 -100 200 200"><path d="M -38 -84 A 92 92 0 0 1 38 -84" /><path class="tip" d="M -7 -97 L 0 -106 L 7 -97" /></svg>',
    );
    (y.appendChild(ce), b.push({ el: ce, life: 0, src: new W(), op: -1, rot: 1e9 }));
  }
  let m = li(
      'div',
      'h-prompt',
      `<svg viewBox="-24 -24 48 48"><circle class="bg" r="19"/><circle class="fg" r="19" stroke-dasharray="${ix.toFixed(2)}" stroke-dashoffset="${ix.toFixed(2)}" transform="rotate(-90)"/></svg><span class="h-key">E</span><span class="h-plabel"></span>`,
    ),
    A = m.querySelector('.fg'),
    _ = m.querySelector('.h-key'),
    M = m.querySelector('.h-plabel'),
    E = li('div', 'h-feed'),
    w = li('div', 'h-msg'),
    S = li(
      'div',
      'h-health',
      '<div class="h-k">Vitals</div><div class="h-hp-row"><b class="h-hp-n">100</b><div class="h-hp-bar">' +
        '<i></i>'.repeat(10) +
        '</div></div>',
    ),
    z = S.querySelector('.h-hp-n'),
    H = [...S.querySelectorAll('.h-hp-bar i')],
    O = li(
      'div',
      'h-ammo',
      '<div class="h-cue"></div><div class="h-ammo-row"><b class="h-ammo-n">30</b><span class="h-ammo-r">120</span></div><div class="h-pips"></div><div class="h-wname"></div>',
    ),
    q = O.querySelector('.h-ammo-n'),
    U = O.querySelector('.h-ammo-r'),
    T = O.querySelector('.h-pips'),
    D = O.querySelector('.h-wname'),
    C = O.querySelector('.h-cue'),
    G = li('div', 'h-marks');
  aimDot.hidden = true;
  (t.append(G, n, c, d, y, reticle.element, aimDot, x, m, E, w, S, O), e.appendChild(t));
  let j = li('div', 'comms', '<span class="comms-who">Control</span><span class="comms-t"></span>');
  (j.setAttribute('role', 'status'), j.setAttribute('aria-live', 'polite'));
  let N = j.querySelector('.comms-t');
  e.appendChild(j);
  let Q = !1,
    K = 420,
    ie = innerWidth,
    F = innerHeight,
    X = {
      ammo: -1,
      mag: -1,
      reserve: -1,
      name: null,
      cue: null,
      low: null,
      hp: -1,
      hpSeg: -1,
      hurt: null,
      head: -1,
      tapeX: 1e9,
      promptOn: null,
      promptText: null,
      promptT: -1,
      promptKey: null,
      marksOn: null,
      done: -1,
      total: -1,
    },
    ne = [],
    re = '',
    $ = 0,
    ue = 0,
    me = [],
    ee = null,
    B = 0,
    P = 0,
    V = 0,
    Y = 0,
    L = 0,
    Z = [],
    J = [],
    oe = new W(),
    fe = null,
    le = -1;
  function R() {
    ((ie = innerWidth),
      (F = innerHeight),
      (K = n.clientWidth || Math.min(420, ie * 0.6)),
      (X.tapeX = 1e9));
    for (let k of J) ((k.lastC = 1e9), (k.lastW = ''));
  }
  (addEventListener('resize', R),
    i.events.on('player:hitEnemy', (k) => {
      (I.hitmarker(k && k.killed ? 'kill' : k && (k.weak || k.part === 'weak') ? 'weak' : 'hit'),
        k &&
          k.killed &&
          k.weak &&
          fe &&
          le === i.time.frame &&
          !fe.weak &&
          ((fe.weak = !0), (fe.el.innerHTML += '<em>Weak point</em>')));
    }),
    i.events.on('enemy:killed', (k) => {
      let ce = String((k && (k.type || (k.enemy && k.enemy.type))) || 'machine').toUpperCase();
      ((fe = I.feed(`<b>${ce}</b> destroyed`)), (le = i.time.frame));
    }),
    i.events.on('player:hit', (k) => {
      if (!k || !k.fromPos) return;
      let ce = b[0];
      for (let ve of b) {
        if (ve.life <= 0) {
          ce = ve;
          break;
        }
        ve.life < ce.life && (ce = ve);
      }
      (ce.src.copy(k.fromPos), (ce.life = 1.5), (ce.max = 1.5));
    }));
  let I = {
    root: t,
    show(k) {
      ((k = !!k), k !== Q && ((Q = k), t.classList.toggle('on', k), k && R()));
    },
    setObjective(k) {
      ((k = k || ''),
        k !== re &&
          ((re = k),
          ($ = 0),
          (ue = 0),
          (u.textContent = ''),
          c.classList.toggle('has', !!k),
          c.classList.remove('flash'),
          c.offsetWidth,
          c.classList.add('flash')));
    },
    setRelays(done,total) {
      const relays = c.querySelector('.h-relays');
      if (!relays) return;
      relays.querySelectorAll('i').forEach((dot,n) => dot.classList.toggle('cut',n<done));
      relays.querySelector('b').textContent = `${done}/${total}`;
      relays.classList.toggle('all',done>=total && total>0);
    },
    setMarkers(k) {
      for (let ce of J) (ce.cEl.remove(), ce.wEl.remove());
      J = (k || []).map((ce) => {
        let ve = li('div', 'h-cm ' + (ce.kind || 'objective'), `<i></i><b>${ce.short || ''}</b><span></span>`),
          _e = li('div', 'h-wm ' + (ce.kind || 'objective'), `<i></i><b>${ce.short || ''}</b><span></span>`);
        return (
          a.appendChild(ve),
          G.appendChild(_e),
          {
            ...ce,
            cEl: ve,
            wEl: _e,
            cDist: ve.querySelector('span'),
            wDist: _e.querySelector('span'),
            lastD: -1,
            lastC: 1e9,
            lastW: '',
            vis: null,
          }
        );
      });
    },
    setPrompt(k, ce = 0) {
      let ve = !!k;
      if (
        (ve !== X.promptOn &&
          ((X.promptOn = ve), m.classList.toggle('on', ve), i.input.setPrompt && i.input.setPrompt(ve)),
        !ve)
      )
        return;
      let _e = i.input.touch ? 'USE' : i.input.gamepad && !i.input.locked ? 'Y' : 'E';
      _e !== X.promptKey && ((X.promptKey = _e), (_.textContent = _e), _.classList.toggle('wide', _e.length > 1));
      let Te = `Hold ${_e} \u2014 ${k}`;
      Te !== X.promptText && ((X.promptText = Te), (M.textContent = Te));
      let Pe = Math.round(ce * 200) / 200;
      Pe !== X.promptT &&
        ((X.promptT = Pe),
        A.setAttribute('stroke-dashoffset', (ix * (1 - Pe)).toFixed(2)),
        m.classList.toggle('busy', Pe > 0));
    },
    radio(k, ce = 4.5) {
      k && me.push({ text: k, secs: ce });
    },
    clearRadio() {
      ((me.length = 0), (ee = null), j.classList.remove('on'));
    },
    warn(k, ce = 3) {
      ((d.textContent = k), (Y = ce), d.classList.remove('on'), d.offsetWidth, d.classList.add('on'));
    },
    message(k, ce = 3) {
      ((w.textContent = k || ''), (L = k ? ce : 0), w.classList.toggle('on', !!k));
    },
    feed(k) {
      let ce = li('div', 'h-fl', k);
      E.appendChild(ce);
      let ve = { el: ce, life: 4.2, weak: !1 };
      for (Z.push(ve); Z.length > 4; ) Z.shift().el.remove();
      return ve;
    },
    hitmarker(k = 'hit') {
      x.className = 'h-hit ' + k;
      let ce = k === 'weak' || k === 'kill' ? 1.5 : 1.15;
      try {
        x.animate(
          [
            { opacity: 1, transform: `translate(-50%,-50%) scale(${ce})` },
            { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.35 },
            { opacity: 0, transform: 'translate(-50%,-50%) scale(0.92)' },
          ],
          { duration: k === 'kill' ? 420 : 240, easing: 'ease-out' },
        );
      } catch {}
    },
    reset() {
      ((me.length = 0), (ee = null), j.classList.remove('on'));
      for (let k of Z) k.el.remove();
      Z.length = 0;
      for (let k of b) k.life = 0;
      ((Y = 0), d.classList.remove('on'), I.message(''), I.setPrompt(null), I.setObjective(''), (X.hp = -1));
    },
    update: se,
  };
  function se(k) {
    if ((ae(k), !Q)) return;
    let ce = i.player,
      ve = i.weapon || {},
      _e = i.camera,
      Te = ce.ads || 0,
      Pe = ((-ce.yaw * 180) / Math.PI) % 360;
    Pe < 0 && (Pe += 360);
    let Re = Math.round((K / 2 - (Pe - nx) * tx) * 2) / 2;
    Re !== X.tapeX && ((X.tapeX = Re), (s.style.transform = `translate3d(${Re}px,0,0)`));
    let Fe = Math.round(Pe) % 360;
    Fe !== X.head && ((X.head = Fe), (l.textContent = String(Fe).padStart(3, '0')));
    let ze = Te < 0.5;
    if ((ze !== X.marksOn && ((X.marksOn = ze), G.classList.toggle('off', !ze)), J.length)) {
      (_e.updateMatrixWorld(), _e.matrixWorldInverse.copy(_e.matrixWorld).invert());
      let we = K / 2 - 14;
      for (let be of J) {
        let Oe = be.pos.x - ce.pos.x,
          pt = be.pos.z - ce.pos.z,
          ut = Math.round(Math.hypot(Oe, pt));
        if (ut !== be.lastD) {
          be.lastD = ut;
          let Un = ut + 'm';
          ((be.cDist.textContent = Un), (be.wDist.textContent = Un));
        }
        let nn = (Math.atan2(Oe, -pt) * 180) / Math.PI - Pe;
        nn = ((nn + 540) % 360) - 180;
        let bt = Math.round(Math.max(-we, Math.min(we, nn * tx)));
        (bt !== be.lastC &&
          ((be.lastC = bt),
          (be.cEl.style.transform = `translate3d(${bt}px,0,0)`),
          be.cEl.classList.toggle('edge', Math.abs(bt) >= we)),
          oe.set(be.pos.x, be.pos.y + (be.kind === 'extract' ? 1.2 : 1.9), be.pos.z).project(_e));
        let Os,
          pn,
          Ti = !1;
        if (
          (oe.z > 1 && ((Ti = !0), (oe.x = -oe.x), (oe.y = -oe.y)), Ti || Math.abs(oe.x) > 0.9 || Math.abs(oe.y) > 0.82)
        ) {
          Ti = !0;
          let Un = Math.max(Math.abs(oe.x) / 0.9, Math.abs(oe.y) / 0.82, 0.001);
          if (((oe.x /= Un), (oe.y /= Un), oe.z > 1)) {
            let zo = Math.max(Math.abs(oe.x) / 0.9, Math.abs(oe.y) / 0.82);
            zo < 0.999 && ((oe.x /= zo), (oe.y /= zo));
          }
        }
        ((Os = Math.round((oe.x * 0.5 + 0.5) * ie)), (pn = Math.round((-oe.y * 0.5 + 0.5) * F)));
        let ho = !Ti && Math.hypot(oe.x, oe.y * 0.6) < 0.16,
          Rs = Os + ',' + pn + (Ti ? 'o' : '') + (ut < 3 ? 'n' : '') + (ho ? 'd' : '');
        Rs !== be.lastW &&
          ((be.lastW = Rs),
          (be.wEl.style.transform = `translate3d(${Os}px,${pn}px,0)`),
          be.wEl.classList.toggle('offscreen', Ti),
          be.wEl.classList.toggle('near', ut < 3),
          be.wEl.classList.toggle('dim', ho));
      }
    }
    const equipment = i.cpEquipment, rounds = i.matchRounds;
    const held = objectiveItem(rounds?.human, rounds?.state.objective) ??
      (equipment?.practiceDefuseElapsed > 0 ? 'defuse' : equipment?.active);
    const showSight = ce.alive && !rounds?.modalOpen && !equipment?.menuOpen &&
      ve.state !== 'reloading_hidden';
    const type = showSight && (held || showHipCrosshair(ve.ads ?? Te, i.cpModes?.scoped))
      ? reticleType(held ?? ve.profile?.id, equipment?.ballisticShieldCompanion) : 'none';
    const spread = held === 'ballistic_shield' ? equipment.crosshairSpread : ve.spread;
    reticle.update(type, spread, _e.fov, F, ce.sprinting);
    const dot = showSight && !held && showAimDot(ve.profile?.id, ve.ads ?? Te, i.cpModes?.scoped);
    if (aimDot.hidden === dot) aimDot.hidden = !dot;
    const shield = equipment?.active === 'ballistic_shield' ? equipment : null;
    const name = shield ? shield.ballisticShieldName : ve.name;
    const reloading = shield ? shield.ballisticShieldReloading : ve.state === 'reloading';
    const capacity = Math.max(1, ve.magSize | 0 || 30);
    const loaded = Math.max(0, ve.ammo | 0);
    const reserve = i.provingDrills?.infiniteReserve ? Infinity : Math.max(0, ve.reserve | 0);
    if (capacity !== X.mag) {
      X.mag = capacity;
      // Keep one marker per round, including the full 100-round SAW belt.
      T.style.maxWidth = capacity > 60 ? 'min(300px, 65vw)' : '';
      T.style.gap = capacity > 60 ? '1px' : '';
      T.innerHTML = '<i></i>'.repeat(capacity);
      ne = [...T.children];
      X.ammo = -1;
    }
    if (loaded !== X.ammo) {
      X.ammo = loaded;
      q.textContent = String(loaded).padStart(2, '0');
      for (let index = 0; index < ne.length; index++) ne[index].className = index < loaded ? '' : 'off';
    }
    if (reserve !== X.reserve) {
      X.reserve = reserve;
      U.textContent = reserve === Infinity ? '∞' : String(reserve).padStart(3, '0');
    }
    if (name !== X.name) {
      X.name = name;
      D.textContent = name || '';
    }
    const low = loaded <= lowAmmoLimit(capacity);
    let cue = '';
    if (shield?.ballisticShieldRaised) cue = 'Shield raised';
    else if (reloading) cue = 'Reloading';
    else if (!loaded) cue = !reserve ? 'Empty' : i.input.touch ? 'RLD · Reload' : 'R — Reload';
    else if (low) cue = 'Low ammo';
    if (cue !== X.cue) {
      X.cue = cue;
      C.textContent = cue;
      C.classList.toggle('on', !!cue);
      C.classList.toggle('urgent', !loaded && !reloading && !shield?.ballisticShieldRaised);
    }
    if (low !== X.low) {
      X.low = low;
      O.classList.toggle('low', low);
    }
    let Xe = Math.max(0, Math.ceil(ce.health)),
      Me = ce.health < ce.maxHealth - 0.5;
    if (Xe !== X.hp) {
      ((X.hp = Xe), (z.textContent = String(Xe)));
      let we = Math.ceil((Xe / ce.maxHealth) * H.length);
      if (we !== X.hpSeg) {
        X.hpSeg = we;
        for (let be = 0; be < H.length; be++) H[be].className = be < we ? '' : 'off';
        S.classList.toggle('crit', we <= 3);
      }
    }
    Me !== X.hurt && ((X.hurt = Me), S.classList.toggle('on', Me));
    for (let we of b) {
      if (we.life <= 0) {
        we.op !== 0 && ((we.op = 0), (we.el.style.opacity = '0'));
        continue;
      }
      we.life -= k;
      let be = Math.atan2(we.src.x - ce.pos.x, -(we.src.z - ce.pos.z)) + ce.yaw,
        Oe = Math.round((be * 180) / Math.PI);
      Oe !== we.rot && ((we.rot = Oe), (we.el.style.transform = `translate(-50%,-50%) rotate(${Oe}deg)`));
      let pt = Math.round(Math.min(1, Math.max(0, we.life / 0.6)) * 20) / 20;
      pt !== we.op && ((we.op = pt), (we.el.style.opacity = String(pt)));
    }
    if ($ < re.length) {
      ue += k * 46;
      let we = Math.min(re.length, Math.floor(ue));
      we !== $ && (($ = we), (u.textContent = re.slice(0, we)));
    }
    (Y > 0 && ((Y -= k), Y <= 0 && d.classList.remove('on')), L > 0 && ((L -= k), L <= 0 && w.classList.remove('on')));
    for (let we = Z.length - 1; we >= 0; we--) {
      let be = Z[we];
      ((be.life -= k),
        be.life <= 0
          ? (be.el.remove(), Z.splice(we, 1))
          : be.life < 0.6 && !be.out && ((be.out = !0), be.el.classList.add('out')));
    }
  }
  function ae(k) {
    if (!ee) {
      if (!me.length) return;
      ((ee = me.shift()),
        (B = 0),
        (P = 0),
        (V = ee.secs),
        (N.textContent = ''),
        j.classList.add('on'),
        i.events.emit('radio:line', { text: ee.text }));
    }
    let ce = ee.text;
    if (B < ce.length) {
      P += k * 58;
      let ve = Math.min(ce.length, Math.floor(P));
      ve !== B && ((B = ve), (N.textContent = ce.slice(0, ve)));
    } else ((V -= k), V <= 0 && ((ee = null), me.length || j.classList.remove('on')));
  }
  return (R(), I);
}
var fM = 'chokepoint.settings.v1',
  XC = { quality: 'auto', sens: 1, invertY: !1, volume: 0.8, fov: Pi.fov },
  dM = ['low', 'medium', 'high', 'ultra'];
function YC() {
  let i = { ...XC };
  try {
    let e = JSON.parse(localStorage.getItem(fM) || 'null');
    e &&
      typeof e == 'object' &&
      ((e.quality === 'auto' || dM.includes(e.quality)) && (i.quality = e.quality),
      Number.isFinite(e.sens) && (i.sens = Math.min(3, Math.max(0.2, e.sens))),
      (i.invertY = !!e.invertY),
      Number.isFinite(e.volume) && (i.volume = Math.min(1, Math.max(0, e.volume))),
      Number.isFinite(e.fov) && (i.fov = Math.min(95, Math.max(60, e.fov))));
  } catch {}
  return i;
}
function Wf(i) {
  try {
    localStorage.setItem(fM, JSON.stringify(i));
  } catch {}
}
var $C = `
  <dl class="keys">
    <div><dt>Move</dt><dd><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dd></div>
    <div><dt>Look</dt><dd>Mouse</dd></div>
    <div><dt>Fire</dt><dd>Left button</dd></div>
    <div><dt>Aim / cycle sniper zoom</dt><dd>Right button</dd></div>
    <div><dt>Zoom / burst / suppressor</dt><dd><kbd>T</kbd></dd></div>
    <div><dt>Reload</dt><dd><kbd>R</kbd></dd></div>
    <div><dt>Interact</dt><dd>Hold <kbd>E</kbd></dd></div>
    <div><dt>Jump</dt><dd><kbd>Space</kbd></dd></div>
    <div><dt>Silent walk</dt><dd><kbd>Shift</kbd></dd></div>
    ${hasRoundRadio ? '<div><dt>Crouch</dt><dd><kbd>Ctrl</kbd></dd></div><div><dt>Team radio</dt><dd><kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd></dd></div><div><dt>Radar</dt><dd><kbd>M</kbd> Hybrid / Retro \u00b7 <kbd>Alt</kbd> Zoom \u00b7 <kbd>U</kbd> Drone (Spec-Ops)</dd></div>' : '<div><dt>Crouch</dt><dd><kbd>C</kbd> or <kbd>Ctrl</kbd></dd></div>'}
    <div><dt>Primary / pistol / knife</dt><dd><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd></dd></div>
    <div><dt>Grenades / C4</dt><dd><kbd>4</kbd><kbd>5</kbd></dd></div>
    <div><dt>Cycle / last item</dt><dd>Wheel · <kbd>Q</kbd></dd></div>
    ${hasRoundRadio ? '<div><dt>Mute team radio</dt><dd><kbd>Tab</kbd> + <kbd>R</kbd></dd></div>' : ''}
    <div><dt>Pause</dt><dd><kbd>Esc</kbd> or <kbd>P</kbd></dd></div>
  </dl>`,
  ZC = `
  <dl class="keys">
    <div><dt>Move</dt><dd>Left thumb, anywhere</dd></div>
    <div><dt>Look</dt><dd>Drag the right side</dd></div>
    <div><dt>Fire</dt><dd>Hold FIRE, drag to track</dd></div>
    <div><dt>Aim / cycle sniper zoom</dt><dd>Tap AIM</dd></div>
    <div><dt>Reload</dt><dd>RLD</dd></div>
    <div><dt>Jump</dt><dd>JUMP</dd></div>
    <div><dt>Interact</dt><dd>Hold USE</dd></div>
    
  </dl>`;
function pM(i, e) {
  const {t:uiText} = CPCombatUI;
  let t = document.getElementById('ui'),
    n = YC(),
    s = document.createElement('div');
  ((s.className = 'menu'),
    (s.dataset.screen = 'none'),
    (s.innerHTML = `
    <div class="m-veil"></div>
    <div class="m-bars"><i></i><i></i></div>

    <section class="m-screen m-title" data-s="title" aria-label="Chokepoint">
      <div class="m-title-main">
        <div class="m-eyebrow"></div>
        <h1 class="m-word">CHOKEPOINT</h1>


        <p class="m-premise">Choose your equipment and prepare for the mission.</p>
        <div class="m-actions">
          <button class="btn primary" data-act="deploy">Deploy</button>
          <button class="btn" data-act="settings">Settings</button>
          <button class="btn m-only-narrow" data-act="controls">Controls</button>
        </div>
        <p class="m-note">Offline training</p>
      </div>
      <aside class="m-legend" aria-label="Controls at a glance">
        <div><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span><span><kbd>Mouse</kbd> Look</span><span><kbd>LMB</kbd> Fire</span><span><kbd>RMB</kbd> Aim</span><span><kbd>R</kbd> Reload</span></div>
        <div><span><kbd>E</kbd> Interact</span><span><kbd>Space</kbd> Jump</span><span><kbd>Shift</kbd> Silent walk</span><span><kbd>Ctrl</kbd> Crouch</span><span><kbd>Esc</kbd> Pause</span></div>
        <div class="lg-touch"><em>Touch</em><span>Left thumb moves</span><span>Right thumb looks</span><span>Fire \xB7 Aim \xB7 Reload \xB7 Jump on screen</span></div>
      </aside>
    </section>

    <section class="m-screen m-card" data-s="paused" aria-label="Paused">
      <div class="m-k">Operation on hold</div>
      <h2 class="m-h">Paused</h2>
      <p class="m-line" data-f="lookmode"></p>
      <div class="m-actions col">
        <button class="btn primary" data-act="resume">Resume</button>
        <button class="btn" data-act="settings">Settings</button>
        <button class="btn" data-act="controls">Controls</button>
        <button class="btn" data-act="restart">Restart mission</button>
      </div>
    </section>

    <section class="m-screen m-card m-dead" data-s="dead" aria-label="Signal lost">
      <div class="m-k">Breacher down</div>
      <h2 class="m-h">Signal lost</h2>
      <dl class="m-stats"><div><dt>Time survived</dt><dd data-f="dead-time">00:00</dd></div>
        ${i.level.solo ? '<div><dt>Relays cut</dt><dd data-f="dead-relays">0/3</dd></div>' : ''}
      </dl>
      <div class="m-actions col"><button class="btn primary" data-act="retry">Retry</button></div>
    </section>

    ${i.level.solo ? `<section class="m-screen m-card m-debrief" data-s="complete" aria-label="Debrief">
      <div class="m-k">Mission complete</div>
      <h2 class="m-h">Extracted</h2>
      <div class="m-rating"><span>Rating</span><b data-f="rating"></b></div>
      <dl class="m-stats">
        <div><dt>Time</dt><dd data-f="time"></dd></div>
        <div><dt>Accuracy</dt><dd data-f="accuracy"></dd></div>
        <div><dt>Machines destroyed</dt><dd data-f="kills"></dd></div>
        <div><dt>Retries</dt><dd data-f="retries"></dd></div>
      </dl>
      <div class="m-actions col"><button class="btn primary" data-act="redeploy">Redeploy</button></div>
    </section>` : ''}

    <div class="panel" role="dialog" aria-modal="true" aria-label="Settings and controls" tabindex="-1" hidden>
      <header class="panel-h">
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" data-tab="settings" aria-selected="true">Settings</button>
          <button class="tab" role="tab" data-tab="controls" aria-selected="false">Controls</button>
        </div>
        <button class="btn small" data-act="close-panel">Close</button>
      </header>
      <div class="panel-b" data-pane="settings">
        <div class="row"><label id="l-q">Graphics quality</label>
          <div class="seg" role="group" aria-labelledby="l-q">${dM.map((U) => `<button data-q="${U}" aria-pressed="false">${U}</button>`).join('')}</div></div>
        <div class="row">
          <label id="l-performance" for="s-performance"></label>
          <button class="toggle" id="s-performance" aria-labelledby="l-performance" aria-pressed="false"><i></i><span></span></button>
          <div class="panel-note" id="s-performance-note" hidden></div>
          <button class="btn small" id="s-performance-save" hidden></button>
        </div>
        <div class="row"><label for="s-sens">Mouse sensitivity</label><div class="slider"><input id="s-sens" type="range" min="0.2" max="3" step="0.05"><output data-o="sens"></output></div></div>
        <div class="row"><label id="l-inv">Invert Y</label><button class="toggle" data-act="invert" aria-labelledby="l-inv" aria-pressed="false"><i></i><span>Off</span></button></div>
        <div class="row"><label for="s-vol">Master volume</label><div class="slider"><input id="s-vol" type="range" min="0" max="100" step="1"><output data-o="vol"></output></div></div>
        <div class="row"><label for="s-fov">Field of view</label><div class="slider"><input id="s-fov" type="range" min="60" max="95" step="1"><output data-o="fov"></output></div></div>
        <div class="row" data-row="fs"><label id="l-fs">Display</label><button class="btn small" data-act="fullscreen" aria-labelledby="l-fs fs-t"><span id="fs-t">Enter fullscreen</span></button></div>
        <p class="panel-note" data-f="qnote"></p>
      </div>
      <div class="panel-b" data-pane="controls" hidden>
        <h3>Keyboard \xB7 Mouse</h3>${$C}
        <p class="panel-note" data-f="mouse-help"></p>
        <h3>Touch</h3>${ZC}
        <h3>Gamepad</h3>
        <p class="panel-note" data-f="gamepad-help"></p>
      </div>
    </div>

    <div class="loc-card" aria-hidden="true"><i></i><b>Chokepoint \xB7 Vintage</b><span>Chokepoint</span></div>
  `),
    t.appendChild(s));
  installPerformanceMeter(i, s);
  const switchPane = s.querySelector('[data-pane=settings]');
  let switchSettings = mountSwitchSettings(switchPane);
  window.addEventListener('maplanguagechange', () => {
    switchSettings.remove();
    switchSettings = mountSwitchSettings(switchPane);
    controlHelp();
    g();
  });
  let o = (U) => s.querySelector(U),
    r = (U) => [...s.querySelectorAll(U)],
    a = o('.panel'),
    l = o('.loc-card'),
    c = (U) => s.querySelector(`[data-f="${U}"]`),
    u = o('#s-sens'),
    h = o('#s-vol'),
    f = o('#s-fov'),
    p = 'none',
    d = null;
  function v(U) {
    if (
      ((!U || U === 'sens') && (i.input.sensitivity = n.sens),
      (!U || U === 'invertY') && (i.input.invertY = n.invertY),
      !U || U === 'volume')
    )
      try {
        i.audio && i.audio.setVolume && i.audio.setVolume(n.volume);
      } catch (T) {
        console.error(T);
      }
    if (
      ((!U || U === 'fov') && i.player && i.player.setFov && i.player.setFov(n.fov),
      U === 'quality' ||
        (!U && n.quality !== 'auto' && !i.params.shot && !i.params.q && n.quality !== (i.quality && i.quality.name)))
    ) {
      let T = Pr[n.quality];
      if (T)
        try {
          i.render && i.render.setQuality ? i.render.setQuality({ ...T }) : (i.quality = { ...T });
        } catch (D) {
          console.error('[game] setQuality failed', D);
        }
    }
  }
  function controlHelp() {
    c('mouse-help').textContent = uiText(
      'If mouse capture fails, move the pointer inside the game window to look around. You can also turn with the arrow keys or I, J, K and L. Press Enter to fire.',
      'Si la capture de la souris échoue, déplacez le pointeur dans la fenêtre du jeu pour regarder autour de vous. Vous pouvez aussi tourner avec les flèches ou les touches I, J, K et L. Appuyez sur Entrée pour tirer.');
    c('gamepad-help').textContent = uiText(
      'Move with the left stick and look with the right. Hold L3 to walk quietly. LT aims and RT fires. Use A to jump, B to crouch, X to reload, Y to interact and Start to pause.',
      'Déplacez-vous avec le levier gauche et regardez autour de vous avec le droit. Maintenez L3 pour marcher sans bruit. Visez avec LT et tirez avec RT. Appuyez sur A pour sauter, B pour vous accroupir, X pour recharger, Y pour interagir et Start pour faire une pause.');
  }
  controlHelp();
  function g() {
    let U = n.quality === 'auto' ? i.quality && i.quality.name : n.quality;
    for (let D of r('.seg button')) D.setAttribute('aria-pressed', String(D.dataset.q === U));
    ((u.value = n.sens),
      (h.value = Math.round(n.volume * 100)),
      (f.value = n.fov),
      (o('[data-o="sens"]').textContent = n.sens.toFixed(2) + '\xD7'),
      (o('[data-o="vol"]').textContent = Math.round(n.volume * 100) + '%'),
      (o('[data-o="fov"]').textContent = Math.round(n.fov) + '\xB0'));
    let T = o('[data-act="invert"]');
    (T.setAttribute('aria-pressed', String(n.invertY)),
      (T.querySelector('span').textContent = n.invertY ? 'On' : 'Off'),
      (c('qnote').textContent =
        n.quality === 'auto'
          ? uiText(`Automatic quality (${U || 'default'}). Choose a lower setting for smoother play.`,
              `Qualité automatique (${U || 'par défaut'}). Choisissez une qualité inférieure pour un jeu plus fluide.`)
          : uiText('Graphics update immediately. Shadows and reflections may take a few seconds.',
              'Les changements s’appliquent immédiatement. Les ombres et les reflets peuvent prendre quelques secondes à s’afficher.')));
  }
  (u.addEventListener('input', () => {
    ((n.sens = +u.value), v('sens'), g(), Wf(n));
  }),
    h.addEventListener('input', () => {
      ((n.volume = +h.value / 100), v('volume'), g(), Wf(n));
    }),
    f.addEventListener('input', () => {
      ((n.fov = +f.value), v('fov'), g(), Wf(n));
    }));
  let x = o('[data-row="fs"]'),
    y = o('#fs-t'),
    b = () => document.fullscreenElement || document.webkitFullscreenElement || null,
    m = document.getElementById('app') || document.documentElement;
  (m &&
    (m.requestFullscreen || m.webkitRequestFullscreen) &&
    document.fullscreenEnabled !== !1 &&
    document.webkitFullscreenEnabled !== !1) ||
    (x.hidden = !0);
  function _() {
    y.textContent = 'Fullscreen is not available here';
  }
  function M() {
    try {
      if (b()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      let U = (m.requestFullscreen || m.webkitRequestFullscreen).call(m);
      U && U.catch && U.catch(_);
    } catch {
      _();
    }
  }
  let E = () => {
    y.textContent = b() ? 'Exit fullscreen' : 'Enter fullscreen';
  };
  (document.addEventListener('fullscreenchange', E), document.addEventListener('webkitfullscreenchange', E));
  function w(U) {
    ((d = document.activeElement), (a.hidden = !1), s.classList.add('panel-open'), z(U || 'settings'));
    try {
      a.focus({ preventScroll: !0 });
    } catch {}
  }
  function S() {
    return a.hidden
      ? !1
      : ((a.hidden = !0), s.classList.remove('panel-open'), d && d.focus && s.contains(d) ? d.focus() : H(), !0);
  }
  function z(U) {
    for (let T of r('.tab')) T.setAttribute('aria-selected', String(T.dataset.tab === U));
    for (let T of r('.panel-b')) T.hidden = T.dataset.pane !== U;
  }
  function H() {
    let U = s.querySelector(`.m-screen[data-s="${p}"] .btn.primary`);
    if (U)
      try {
        U.focus({ preventScroll: !0 });
      } catch {}
  }
  (s.addEventListener('click', (U) => {
    let T = U.target.closest('button');
    if (!T || !s.contains(T)) return;
    if ((i.events.emit('ui:click', {}), T.dataset.q)) {
      ((n.quality = T.dataset.q), v('quality'), g(), Wf(n));
      return;
    }
    if (T.dataset.tab) {
      z(T.dataset.tab);
      return;
    }
    let D = T.dataset.act;
    D === 'settings'
      ? w('settings')
      : D === 'controls'
        ? w('controls')
        : D === 'close-panel'
          ? S()
          : D === 'invert'
            ? ((n.invertY = !n.invertY), v('invertY'), g(), Wf(n))
            : D === 'fullscreen'
              ? M()
              : D && e[D] && e[D](U);
  }),
    s.addEventListener('mouseover', (U) => {
      let T = U.target.closest('button');
      T && U.relatedTarget && !T.contains(U.relatedTarget) && i.events.emit('ui:hover', {});
    }),
    s.addEventListener('keydown', (U) => {
      if (
        (U.code === 'Escape' && !a.hidden && (S(), U.stopPropagation(), U.preventDefault()),
        U.code === 'Tab' && !a.hidden)
      ) {
        let T = [...a.querySelectorAll('button, input, select')].filter((G) => G.offsetParent !== null);
        if (!T.length) return;
        let D = T[0],
          C = T[T.length - 1];
        U.shiftKey && document.activeElement === D
          ? (C.focus(), U.preventDefault())
          : !U.shiftKey && document.activeElement === C && (D.focus(), U.preventDefault());
      }
    }));
  let O = (U) => (
      (U = Math.max(0, Math.floor(U))),
      String(Math.floor(U / 60)).padStart(2, '0') + ':' + String(U % 60).padStart(2, '0')
    ),
    q = {
      root: s,
      settings: n,
      fmtTime: O,
      get screen() {
        return p;
      },
      get panelOpen() {
        return !a.hidden;
      },
      closePanel: S,
      show(U) {
        U !== p &&
          ((p = U),
          (s.dataset.screen = U),
          S(),
          s.classList.toggle('open', U !== 'none'),
          U !== 'none'
            ? (g(), setTimeout(H, 30))
            : document.activeElement && s.contains(document.activeElement) && document.activeElement.blur());
      },
      locationCard(U) {
        l.classList.toggle('on', !!U);
      },
      setLookMode(U) {
        c('lookmode').textContent = U || '';
      },
      setDebrief({time,accuracy,kills,retries,rating}) {
        c('time').textContent = O(time);
        c('accuracy').textContent = accuracy == null ? '—' : Math.round(accuracy * 100) + '%';
        c('kills').textContent = kills;
        c('retries').textContent = retries;
        c('rating').textContent = rating;
      },
      setDead({time,relays,total}) {
        c('dead-time').textContent = O(time);
        if (i.level.solo) c('dead-relays').textContent = `${relays}/${total}`;
      },
      applySettings: v,
    };
  return (g(), q);
}
const Yi = {titleSpeed:1.15,titleFov:50};
function mM(i) {
  let e = (i.render && i.render.post) || {},
    t = typeof e.saturation == 'number' ? e.saturation : 1,
    n = i.player,
    s = i.level,
    o = i.hud,
    r = i.input,
    a = (P, V, ...Y) => {
      try {
        if (P && typeof P[V] == 'function') return P[V](...Y);
      } catch (L) {
        console.error(`[game] ${V} threw`, L);
      }
    },
    l = pM(i, {
      deploy() {
        (a(i.audio, 'resume'), r.requestLock(), U({}));
      },
      resume() {
        j(!0);
      },
      restart() {
        (a(i.audio, 'resume'), r.requestLock(), c.retries++, U({ quick: !0, keepRetries: !0 }));
      },
      retry() {
        (a(i.audio, 'resume'), r.requestLock(), c.retries++, U({ quick: !0, keepRetries: !0 }));
      },
      redeploy() {
        (a(i.audio, 'resume'), r.requestLock(), U({ quick: !0 }));
      },
    });
  l.applySettings();
  let c = {time:0, retries:0}, u=0, b=new W(), m=new W(),
    _ = {
      state: 'title',
      flow: Yi,
      run: c,
      menus: l,
      start(P = {}) {
        U({ skipIntro: !!P.skipIntro, quick: !!P.quick });
      },
      pause() {
        G();
      },
      resume(fromMenu = false) {
        j(fromMenu);
      },
      update: B,
    };
  function M(P) {
    let V = _.state;
    P !== V && ((_.state = P), (u = 0), i.events.emit('game:state', { state: P, prev: V }));
  }
  let E = { pos: [], look: [], len: 1, t: 0 };
  function w() {
    let P = (s && s.cinematicPath) || [];
    if (((E.pos = P.map((Y) => new W(...Y.pos))), (E.look = P.map((Y) => new W(...Y.look))), E.pos.length < 2)) {
      let Y = (s && s.playerStart && s.playerStart.pos) || new W();
      ((E.pos = [new W(Y.x, 2.2, Y.z), new W(Y.x + 8, 2, Y.z)]),
        (E.look = [new W(Y.x + 30, 2.5, Y.z - 2), new W(Y.x + 40, 3, Y.z - 2)]));
    }
    let V = 0;
    for (let Y = 1; Y < E.pos.length; Y++) V += E.pos[Y].distanceTo(E.pos[Y - 1]);
    E.len = Math.max(V, 4);
  }
  function S(P, V, Y) {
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
  function z(P) {
    let V = Math.max(26, E.len / Yi.titleSpeed);
    ((E.t += P), E.t >= V && (E.t = 0));
    let Y = E.t / V,
      L = Y * Y * (3 - 2 * Y) * 0.25 + Y * 0.75,
      Z = i.camera,
      J = i.time.t;
    (S(E.pos, L, b),
      S(E.look, L, m),
      (b.x += Math.sin(J * 0.31) * 0.05),
      (b.y += Math.sin(J * 0.43 + 1.7) * 0.035),
      (b.z += Math.sin(J * 0.27 + 0.6) * 0.05),
      (m.y += Math.sin(J * 0.19) * 0.12),
      (m.x += Math.sin(J * 0.13 + 2) * 0.2),
      Z.position.copy(b),
      Z.lookAt(m),
      (Z.rotation.z += Math.sin(J * 0.21) * 0.006),
      !i.params.fov && Math.abs(Z.fov - Yi.titleFov) > 0.01 && ((Z.fov = Yi.titleFov), Z.updateProjectionMatrix()),
      (e.fade = Math.max(1 - sl(0, 1.8, E.t), sl(V - 1.6, V, E.t))));
  }
  function H() {
    s.reset && s.reset();
    (a(i.enemies, 'clear'),
      a(i.fx, 'clear'),
      a(i.combat, 'reset'),
      a(i.weapon, 'reset'),
      a(i.inventory, 'reset'),
      a(i.cpModes, 'reset'),
      a(i.cpEquipment, 'reset'),
      a(i.cpCombat, 'reset'),
      (c.time = 0),
      n.reset(s.playerStart),
      a(i.provingDrills, 'reset'),
      o.reset && o.reset(),
      (e.saturation = t),
      (e.flash = 0),
      o.setMarkers?.([]));
  }
  function U(options) {
    i.audio.leaveMenu(() => beginAudioDeploy({ ...options, skipIntro: true }));
  }
  function beginAudioDeploy({ skipIntro: P = !1, quick: V = !1, keepRetries: Y = !1 } = {}) {
    i.soloAnalytics?.beforeDeploy();
    if (i.matchRounds) {
      l.show('none');
      l.locationCard(false);
      a(i.audio, 'setPaused', false);
      s.reset?.();
      a(i.fx, 'clear');
      o.reset?.();
      o.setMarkers?.([]);
      for (const objective of s.objectives || []) if (objective.object) objective.object.visible = false;
      e.saturation = t;
      e.flash = 0;
      e.fade = 0;
      i.matchRounds.reset();
      n.enabled = true;
      r.setGameplay?.(true);
      o.show(true);
      o.setObjective('');
      a(i.weapon, 'setVisible', !!i.matchRounds.human);
      M('playing');
      i.matchRounds.onDeploy();
      r.showLookHint();
      return;
    }
    i.audio.resetRound();
    if (!Y) c.retries = 0;
    l.show('none');
    l.locationCard(false);
    a(i.audio,'setPaused',false);
    H();
    a(i.weapon,'setVisible',true);
    e.fade=0;
    n.enabled=true;
    o.show(true);
    r.setGameplay?.(true);
    o.setObjective('');
    M('playing');
    r.showLookHint();
  }
  (document.addEventListener('visibilitychange', () => {
      document.hidden && _.state === 'playing' && G();
    }),
    addEventListener('keydown', (P) => {
      _.state !== 'title' ||
        l.panelOpen ||
        (P.code !== 'Enter' && P.code !== 'NumpadEnter') ||
        (P.target && P.target.tagName === 'BUTTON') ||
        (a(i.audio, 'resume'), r.requestLock(), U({}));
    }));
  function G() {
    _.state === 'playing' &&
      (r.setGameplay && r.setGameplay(!1),
      r.exitLock(),
      a(i.audio, 'setPaused', !0),
      l.setLookMode(r.touch ? '' : r.pauseHint()),
      o.show(!1),
      l.show('paused'),
      M('paused'));
  }
  function j(fromMenu) {
    if (_.state !== 'paused') return;
    l.show('none');
    a(i.audio, 'setPaused', false);
    o.show(true);
    r.setGameplay(true);
    M('playing');
    if (fromMenu) r.requestLock({fromMenu:true});
    else r.showLookHint();
  }
  i.events.on('player:rescued', () => {
    if (_.state === 'playing') o.message(i.level.harbor ? 'Hauled out of the water' : 'Returned to safe ground', 2.5);
  });
  i.events.on('player:dead', () => {
    if (i.matchRounds || !['playing','paused'].includes(_.state)) return;
    r.setGameplay?.(false);
    r.exitLock();
    o.setPrompt?.(null);
    o.show(false);
    o.clearRadio?.();
    l.setDead({time:c.time});
    M('dead');
  });
  function B(P) {
    switch (((u += P), _.state)) {
      case 'title':
        return (z(P), !1);
      case 'playing': {
        if (((c.time += P), (e.fade = kn(e.fade || 0, 0, 6, P)), r.pressed('pause')))
          return (G(), !1);
        return !0;
      }
      case 'paused':
        return (r.pressed('pause') && (l.closePanel() || j(!1)), !1);
      case 'dead':
        return (
          (e.saturation = kn(e.saturation ?? 1, 0.12, 2.2, P)),
          (e.fade = kn(e.fade || 0, 0.55, 1.4, P)),
          u > 1.5 && l.screen !== 'dead' && l.show('dead'),
          !0
        );
    }
    return !1;
  }
  return (
    w(),
    (n.enabled = !1),
    o.show(!1),
    a(i.weapon, 'setVisible', !1),
    r.setGameplay && r.setGameplay(!1),
    i.params.shot || i.params.autostart || l.show('title'),
    _
  );
}
window.__frames = 0;
window.__ready = !1;
window.__fatal = null;
window.__errors = [];
var vM = document.getElementById('boot'),
  xM = document.getElementById('boot-msg'),
  yM = document.getElementById('boot-fill');
function bM(i) {
  ((window.__fatal = String(i)), console.error('[fatal] ' + i));
  let e = document.getElementById('fatal');
  (e || ((e = document.createElement('div')), (e.id = 'fatal'), document.getElementById('app').appendChild(e)),
    (e.textContent = window.CZMapLanguage.labelInMessage('Chokepoint could not start: ') + i));
}
window.addEventListener('error', (i) => {
  window.__errors.push(String(i.message));
});
{
  let i = console.error.bind(console);
  console.error = (...e) => {
    try {
      window.__errors.push(
        e
          .map((t) => (t && t.stack) || String(t))
          .join(' ')
          .slice(0, 400),
      );
    } catch {}
    i(...e);
  };
}
var KC = () => new Promise((i) => setTimeout(i, 0));
let matchLoading = false;
async function Nr(i, e) {
  // Leave the last stretch for the actual set completions and warm draw.
  const percent = matchLoading && e < 1 ? Math.round(e * 36) : Math.round(e * 100);
  (xM && (xM.textContent = i), yM && (yM.style.width = percent + '%'), await KC());
}
async function QC() {
  const {t:uiText} = CPCombatUI;
  let i = Object.fromEntries(new URLSearchParams(location.search)),
    e = !!i.bench || location.hash === '#bench';
  e && ((i.noaudio = '1'), (i.autostart = '1'));
  let t = {
    THREE: lt,
    params: i,
    events: Dy(),
    rng: il(+(i.seed || 4207)),
    weaponRandom: il(+(i.seed || 4207) ^ 0x435a),
    time: { t: 0, dt: 0, frame: 0, real: 0 },
    quality: zy(i.q || (i.shot ? 'test' : '')),
  };
  if (new URLSearchParams(location.search).get('inspect') === '1' || window.__CHOKEPOINT_MAP?.id === 'dry-dock')
    window.portFixtures = {
      context: ob,
      Ka,
      Qa,
      Ef,
      e0,
      Sf,
      av,
      lv,
      Lr,
      sliding_gate(i) {
        const c = 0,
          u = 0,
          r = -3.3;
        i.box('chainlink', 0.012, 2.1, 6, u, 1.25, c);
        for (let h of [c - 3, c, c + 3]) i.box('steel_galv', 0.06, 2.2, 0.06, u, 1.25, h);
        for (let h of [0.18, 2.32, 1.25]) i.box('steel_galv', 0.06, 0.06, 6.06, u, h, c);
        (i.rod('steel_galv', [u, 0.2, c - 3], [u, 2.3, c], 0.018),
          i.rod('steel_galv', [u, 0.2, c + 3], [u, 2.3, c], 0.018),
          i.slab('steel_dark', u - 0.05, 0, r - 0.3, u + 0.05, 0.03, c + 3.2, { cast: !1 }));
        for (let h of [c - 2.4, c + 2.4]) i.cyl('rubber', 0.09, 0.05, u, 0.1, h, { axis: 'x', seg: 10 });
      },
    };
  window.__G = t;
  // Start fetching the shared operator sheets while terrain and lighting
  // are built. The normal actor installer joins these promises and still
  // performs the required readiness check, including map-specific guests.
  const mission = window.__CHOKEPOINT_MAP;
  matchLoading = !mission.mod && ['defusal','hostage','vip'].includes(mission.mode) &&
    !navigator.connection?.saveData &&
    !['localMatch','private','spectator','bench','playback','inspect','shot','pilot'].some(k => k in i);
  if (matchLoading) window.CPCrossing?.preload?.(0,40);
  if (!mission.mod && ['defusal','vip','hostage'].includes(mission.mode))
    VintageAssets.loadRoster(lt,mission.mode === 'hostage',true).catch(() => {});
  if (i.renderPhase !== '0') {
    const { createPipeline } = await import('../rendering/RenderPipeline.js');
    t.visual = await createPipeline(t, activeScene.climate ?? window.__CHOKEPOINT_MAP.id);
  }
  i.mode = window.__CHOKEPOINT_MAP.mode;
  i.style = 'vintage';
  delete i.lab;
  delete i.show;
  let n = null;
  t.showcase = n;
  let s = null;
  function o(h) {
    if (h.cam) {
      let f = String(h.cam).split(',').map(Number);
      s = f.every(Number.isFinite)
        ? { pos: new W(f[0], f[1], f[2]), look: new W(f[3] ?? 0, f[4] ?? 1, f[5] ?? 0) }
        : null;
    }
    (h.cam === '' && (s = null),
      h.fov && ((t.camera.fov = +h.fov), t.camera.updateProjectionMatrix()),
      h.exposure && (t.render.exposure = +h.exposure));
  }
  window.__setShot = o;
  async function r(h, f, p, d = !1) {
    let v = performance.now();
    try {
      t[h] = await p();
    } catch (x) {
      if ((console.error(`[boot] module "${h}" failed: ${(x && x.stack) || x}`), d || !dr[h])) throw x;
      t[h] = dr[h]();
    }
    let g = performance.now() - v;
    g > 150 && console.log(`[boot] ${h} ${g.toFixed(0)}ms`);
  }
  (await Nr(uiText('Starting graphics', 'Initialisation de l’affichage'), 0.04),
    await r('render', 'render', () => Hg(t), !0),
    (t.renderer = t.render.renderer),
    (t.scene = t.render.scene),
    (t.camera = t.render.camera),
    (t.viewCamera = t.render.viewCamera),
    await Nr(uiText('Preparing materials', 'Préparation des matériaux'), 0.12),
    await r('mats', 'materials', () => Gg(t)),
    (t.physics = activeScene.boxPhysics ? d3(t) : sAP(d3(t), t, activeScene.navHeight ?? 1.8, activeScene.splitClimb)),
    (t.props = Yg(t)),
    (t.input = v_(t)));
  {
    if (
      (await Nr(uiText('Building the map', 'Assemblage de la carte'), 0.34),
      await r('level', 'level', () => activeScene.level(t), !0),
      await Nr(uiText('Loading the surroundings', 'Chargement du décor'), 0.5),
      await r('backdrop', 'backdrop', () => activeScene.backdrop(t)),
      await Nr(uiText('Checking the terrain', 'Vérification du terrain'), 0.58),
      await r('ground', 'ground', () => activeScene.ground(t)),
      t.ground.stub)
    ) {
      let h = Qi(new rn(400, 400).rotateX(-Math.PI / 2), t.mats.get('asphalt'), { cast: !1 });
      t.scene.add(h);
    }
    const practice = t.level.training ? await import('./practice/index.js') : null;
    if (practice) practice.addPracticeLayout(t, t.level.training);
    const solo = t.level.solo ? await import('./solo.js') : null;
    (t.physics.build(),
      await Nr(uiText('Loading combat effects', 'Chargement des effets de combat'), 0.66),
      await r('fx', 'fx', () => Cf(t)),
      await r('audio', 'audio', () => createCPHostAudio(t)),
      (t.player = x_(t)),
      (t.combat = zv(t)),
      await Nr(uiText('Preparing weapons', 'Préparation des armes'), 0.74),
      await r('weapon', 'weapon', () => dm(t)),
      await Nr(uiText('Preparing equipment', 'Préparation de l’équipement'), 0.82),
      (t.enemies = solo ? await solo.createMissionRobots(t) : dr.enemies()),
      await installVintageGear(t),
      installMatchPreload(t,VintageAssets),
      installCPInventory(t),
      installCPCombat(t),
      installCPFireModes(t),
      installCPWeaponAudio(t),
      installCPEquipment(t),
      await r('hud', 'hud', () => hM(t)),
      (t.game = solo ? solo.createSoloGame(t, pM) : mM(t)));
    t.activeClock = installActiveClock(t);
    if (practice) {
      t.practice = practice.installPractice(t, t.practiceLayout);
      t.practiceContacts = practice.installContacts(t, t.practiceLayout);
    }
    await activeScene.installRounds(t, MATCH_ROUND_CONFIG);
    if (solo) t.vintageRobots = await solo.installVintageRobots(t);
    if (t.matchRounds) {
      t.matchRoundShadows = installMatchRoundShadows(t);
      t.render.addPrePass(() => t.matchRoundShadows.update());
    }
  }
  t.soloAnalytics = installSoloAnalytics(t);
  await Nr(uiText('Preparing the first frame', 'Préparation de la première image'), 0.92);

  const visitor = !t.level.vintageNPCs?.some(n => n.skin === 'mr_whiskers') &&
    installVintageWhiskers(t)
      .then((cat) => {
        t.whiskers = cat;
      })
      .catch((error) => console.warn('Mr Whiskers', error));
  t.visual?.install();
  try {
    await t.render.onLevelReady();
  } catch (h) {
    console.error('[boot] render.onLevelReady failed: ' + ((h && h.stack) || h));
  }
  if (!('localMatch' in i || 'private' in i)) {
    // The mixer, operator sheets and equipment start alongside scene setup.
    // Join them before the warm draw, title controls and any auto-deployment.
    const art = matchLoading && t.matchRounds?.human
      ? t.vintageAssets.prepareUniform(({done,total}) => {
          if (yM && total) yM.style.width = Math.round(34 + 60 * done / total) + '%';
          window.CPCrossing?.preload?.(done,total);
        }) : undefined;
    const [, , , equipment, preloaded] = await Promise.all([visitor, t.audio?.ready, t.matchRounds?.radio?.ready,
      t.matchRounds ? t.matchRounds.ready : t.vintageAssets.prepareGear(), art]);
    if (preloaded === false || equipment === false || t.matchRounds?.preparationFailed)
      throw Error(window.CZMapLanguage?.language === 'fr' ? 'Équipement indisponible' : 'Equipment unavailable');
    if (matchLoading && yM) yM.style.width = '96%';
  }
  // The harbor reflection pass compiles its own unmodified lighting programs.
  if (!t.level.harbor) await matchPrewarm(t);
  let a = 0;
  if (
    ((window.__stats = () => ({
      ...(t.render.stats ? t.render.stats() : {}),
      fps: a ? +(1 / a).toFixed(1) : 0,
      state: t.game && t.game.state,
    })),
    i.cam && o(i),
    i.fov && o({ fov: i.fov }),
    !n && (i.shot || i.autostart))
  )
    try {
      t.game.start({ skipIntro: !0 });
    } catch (h) {
      console.error('[boot] game.start failed', h);
    }
  (i.noweapon && t.weapon.setVisible && t.weapon.setVisible(!1),
    e && eP(t),
    await Nr(uiText('Ready', 'Prêt'), 1),
    vM.classList.add('done'),
    setTimeout(() => {
      vM.hidden = !0;
    }, 700));
  let l = performance.now(),
    c = 1,
    u = (h, f, substep) => {
      let p = t[h];
      if (p && p.update)
        try {
          p.update(f, substep);
        } catch (d) {
          u.err[h] || ((u.err[h] = 1), console.error(`[loop] ${h}.update threw: ${(d && d.stack) || d}`));
        }
    };
  u.err = {};
  const matchFramePacing = (t.framePacing = {
    targetFPS: String(i.fps ?? '0') === '60' ? 60 : 0,
    timestamp: null,
    renderedFrames: 0,
    skippedCallbacks: 0,
    refreshPeriodMs: 0,
    refreshTicks: 0,
  });
  let matchFrameDeadline = null,
    matchLastRaf = null,
    matchSkippedCallbacks = 0;
  const matchRafGaps = new Float64Array(32),
    matchRafScratch = new Float64Array(32);
  let matchRafGapCount = 0,
    matchRafGapCursor = 0,
    matchRefreshPeriod = 0,
    matchRefreshTicks = 0;
  t.renderFrameStamp = null;
  function matchAcceptFrame(rafTimestamp) {
    const stamp = Number.isFinite(rafTimestamp) ? rafTimestamp : performance.now();
    const callbackGap = matchLastRaf === null ? 0 : stamp - matchLastRaf;
    const reset = matchLastRaf !== null && (stamp < matchLastRaf || stamp - matchLastRaf > 1500);
    matchLastRaf = stamp;
    if (matchFramePacing.targetFPS) {
      const period = 1000 / 60,
        epsilon = 0.2,
        deadlineTolerance = 2;
      if (reset) {
        matchRafGapCount = 0;
        matchRafGapCursor = 0;
        matchRefreshPeriod = 0;
        matchRefreshTicks = 0;
      }
      if (!reset && callbackGap > 0) {
        matchRafGaps[matchRafGapCursor] = callbackGap;
        matchRafGapCursor = (matchRafGapCursor + 1) & 31;
        matchRafGapCount = Math.min(32, matchRafGapCount + 1);
        if (!matchRefreshPeriod) matchRefreshPeriod = callbackGap;
        if ((matchRafGapCursor & 7) === 0) {
          // Estimate the display cadence from its lower cluster, not one noisy
          // callback. Reuse 512 bytes; missed double/triple intervals stay out.
          for (let a = 0; a < matchRafGapCount; a++) matchRafScratch[a] = matchRafGaps[a];
          for (let a = 1; a < matchRafGapCount; a++) {
            const value = matchRafScratch[a];
            let b = a - 1;
            while (b >= 0 && matchRafScratch[b] > value) {
              matchRafScratch[b + 1] = matchRafScratch[b];
              b--;
            }
            matchRafScratch[b + 1] = value;
          }
          const lower = matchRafScratch[Math.ceil(matchRafGapCount * 0.2) - 1];
          let total = 0,
            count = 0;
          for (let a = 0; a < matchRafGapCount; a++) {
            const value = matchRafScratch[a];
            if (value >= lower * 0.75 && value <= lower * 1.5) {
              total += value;
              count++;
            }
          }
          if (count) matchRefreshPeriod = total / count;
        }
      }
      if (matchFrameDeadline === null || reset) matchFrameDeadline = stamp;
      // Do not fill a missed deadline with an adjacent high-refresh callback.
      // Allow the shorter integer-tick interval needed by non-divisor displays
      // (for example 90/144/165 Hz). Tolerance covers clock noise, not a new cap.
      if (matchRefreshPeriod > 0) {
        const ratio = period / matchRefreshPeriod,
          proposed = Math.max(1, Math.floor(ratio + 0.015));
        // Once an integer cadence is established, measurement jitter around its
        // boundary must not permit adjacent catch-up ticks. A real rate change
        // (for example 120 to90 Hz) crosses this small downward hysteresis.
        if (!matchRefreshTicks || proposed >= matchRefreshTicks || ratio < matchRefreshTicks - 0.05)
          matchRefreshTicks = proposed;
      }
      const displayTicks = matchRefreshTicks || 1;
      const minimumGap = Math.min(period * 0.8, Math.max(0, displayTicks * matchRefreshPeriod - epsilon));
      // Recorded mission callbacks can reach a valid two-tick interval up to
      // 1.7 ms before the phase deadline. Keep the independent minimum-gap guard
      // and debt-advance epsilon strict while allowing this measured phase noise.
      if (
        stamp + deadlineTolerance < matchFrameDeadline ||
        (!reset && matchFramePacing.timestamp !== null && stamp - matchFramePacing.timestamp + epsilon < minimumGap)
      ) {
        matchSkippedCallbacks++;
        return false;
      }
      // Keep the deadline phase through ordinary jitter. After missed deadlines,
      // advance directly to the next one; never run catch-up simulation ticks.
      matchFrameDeadline += Math.max(1, Math.floor((stamp - matchFrameDeadline + epsilon) / period) + 1) * period;
    }
    matchFramePacing.timestamp = stamp;
    matchFramePacing.renderedFrames++;
    matchFramePacing.skippedCallbacks = matchSkippedCallbacks;
    matchFramePacing.refreshPeriodMs = matchRefreshPeriod;
    matchFramePacing.refreshTicks = matchRefreshTicks;
    t.renderFrameStamp = stamp;
    return true;
  }
  const matchFrame = (rafTimestamp, manualDt) => {
    if (manualDt === undefined && !matchAcceptFrame(rafTimestamp)) return;
    let h = performance.now(),
      f = manualDt ?? (h - l) / 1e3;
    ((l = h), (a = a ? a * 0.95 + f * 0.05 : f));
    const active = manualDt ?? (t.game.state === 'playing' ? t.activeClock.take() : f);
    const combatDt = combatInterval(i.dt ? +i.dt : active);
    const p = Math.min(combatDt, .05);
    ((t.time.dt = p),
      (t.time.activeDt = active),
      (t.time.t += p),
      (t.time.real = h / 1e3),
      t.time.frame++,
      u('input', p),
      t.gameplay?.begin?.(p, combatDt),
      u('inventory', p));
    let d = !1;
    try {
      d = t.game.update(p) !== !1 && t.game.state !== 'title' && t.game.state !== 'paused';
    } catch (v) {
      u.err.game || ((u.err.game = 1), console.error('[loop] game.update threw: ' + ((v && v.stack) || v)));
    }
    const meter = t.frameMeter && t.game.state === 'playing' && !document.hidden && manualDt === undefined
      ? t.frameMeter : null;
    let botMs;
    if (n) {
      if (t.showcaseInfo.update)
        try {
          t.showcaseInfo.update(p);
        } catch (v) {
          u.err.sc || ((u.err.sc = 1), console.error('[loop] showcase update threw: ' + ((v && v.stack) || v)));
        }
    } else if (d) {
      runCombatFrame(combatDt, u, () => {
        if (!t.spectator?.active) u('player', p);
        u('practice', p);
        u('practiceContacts', p);
        u('provingDrills', p);
      });
      // The tactical bot counters reset each round. Non-round solo missions
      // run a separate robot update, while practice has no bot controller.
      const before = meter && (t.matchRounds?.botCpuMs ?? (t.level.solo ? performance.now() : null));
      u(t.matchRounds ? 'matchRounds' : 'enemies', p);
      if (before != null) botMs = (t.matchRounds?.botCpuMs ?? performance.now()) - before;
    }
    if (t.weapon && t.weapon.setWetness && t.level && t.level.interiorBoxes && t.level.interiorBoxes[0]) {
      let v = t.level.interiorBoxes[0],
        g = t.camera.position,
        x = g.x > v.min.x && g.x < v.max.x && g.z > v.min.z && g.z < v.max.z && g.y < v.max.y;
      c += ((x ? 0.3 : 1) - c) * Math.min(1, p * (x ? 0.25 : 0.6));
      try {
        t.weapon.setWetness(t.level.weather?.wetnessAt?.(t.camera.position) ?? 0);
      } catch {}
    }
    (t.game.state !== 'paused' &&
      (t.vintageAssets || u('fx', p), u('ground', p), u('level', p), u('backdrop', p), u('mats', p)),
      u('audio', p),
      u('hud', p),
      t.gameplay?.end?.(),
      s && (t.camera.position.copy(s.pos), t.camera.lookAt(s.look)),
      t.bench && t.bench.frame(f));
    const renderStart = meter && performance.now();
    try {
      t.vintageRobots?.update();
      t.whiskers?.update(p);
      if (t.vintageAssets) {
        t.vintageAssets.draw(combatDt);
        t.vintageAssets.flushTracers();
        if (t.game.state !== 'paused') u('fx', p);
      }
      if (!t.matchQA?.skipRender) t.render.frame(p);
    } catch (v) {
      u.err.render || ((u.err.render = 1), console.error('[loop] render.frame threw: ' + ((v && v.stack) || v)));
    }
    if (meter && t.game.state === 'playing') meter.sample(h, renderStart - h, performance.now() - renderStart, botMs);
    t.soloAnalytics?.frame(h);
    t.input.endFrame?.();
    if (++window.__frames === 2) {
      activeScene.finish?.(t);
      window.__ready=true;
    }
  };
  let manualClock = false;
  if (i.dbg === '1')
    t.matchQA = {
      get manual() {
        return manualClock;
      },
      set manual(value) {
        manualClock = !!value;
        t.events.emit('round:clockMode', manualClock);
      },
      skipRender: false,
      step(dt = 1 / 60) {
        if (!this.manual || !Number.isFinite(dt) || dt <= 0 || dt > 0.25)
          throw Error('QA step requires manual clock and 0<dt<=0.25');
        matchFrame(performance.now(), dt);
      },
      errors: u.err,
    };
  t.renderer.setAnimationLoop((stamp) => {
    if (window.__ready && t.gameplay?.playback) t.gameplay.advance(stamp);
    else if (!t.matchQA?.manual) matchFrame(stamp);
  });
}
function eP(i) {
  let e = document.createElement('pre');
  ((e.id = 'bench'),
    (e.style.cssText =
      'position:absolute;left:12px;top:12px;z-index:90;margin:0;padding:10px 12px;font:12px/1.45 "IBM Plex Mono",ui-monospace,monospace;color:#d8f0d0;background:rgba(0,0,0,.72);white-space:pre-wrap;max-width:min(560px,90vw);pointer-events:none'),
    document.getElementById('app').appendChild(e));
  let t = 'unknown';
  try {
    let f = i.renderer.getContext(),
      p = f.getExtension('WEBGL_debug_renderer_info');
    t = p ? f.getParameter(p.UNMASKED_RENDERER_WEBGL) : f.getParameter(f.RENDERER);
  } catch {}
  let n =
      i.level.cinematicPath && i.level.cinematicPath.length >= 2
        ? i.level.cinematicPath
        : [
            { pos: [-32, 1.7, 6], look: [0, 2, 5] },
            { pos: [10, 1.7, 6], look: [30, 6, 0] },
          ],
    s = [],
    o = 0,
    r = 0,
    a = 30,
    l = new W(),
    c = new W(),
    u = new W(),
    h = new W();
  (i.player && (i.player.enabled = !1),
    (i.bench = {
      frame(f) {
        o += f;
        let p = ((o / a) % 1) * (n.length - 1),
          d = Math.min(n.length - 2, Math.floor(p)),
          v = p - d,
          g = v * v * (3 - 2 * v);
        if (
          (l.fromArray(n[d].pos),
          c.fromArray(n[d + 1].pos),
          u.fromArray(n[d].look),
          h.fromArray(n[d + 1].look),
          i.camera.position.lerpVectors(l, c, g),
          i.camera.lookAt(u.lerp(h, g)),
          o > 2 && s.push(f * 1e3),
          s.length > 3e3 && s.shift(),
          o - r > 1 && s.length > 10)
        ) {
          r = o;
          let x = s.slice().sort((M, E) => M - E),
            y = x.reduce((M, E) => M + E, 0) / x.length,
            b = x[Math.floor(x.length * 0.99)],
            m = x[x.length >> 1],
            A = i.render.stats ? i.render.stats() : {},
            _ = i.renderer.getDrawingBufferSize(new Ae());
          e.textContent = `CHOKEPOINT BENCH  t=${o.toFixed(0)}s
GPU: ${t}
buffer ${_.x}x${_.y}  quality ${i.quality.name}  dpr ${window.devicePixelRatio}
frame ms avg ${y.toFixed(1)}  median ${m.toFixed(1)}  p99 ${b.toFixed(1)}  => ${(1e3 / y).toFixed(0)} fps
stats ${JSON.stringify(A)}
errors ${window.__errors.length}${
            window.__errors.length
              ? `
 - ` +
                window.__errors.slice(0, 6).join(`
 - `)
              : ''
          }`;
        }
      },
    }));
}
export async function startGame(scene) {
  activeScene = scene;
  scene.configure();
  await QC();
}
let activeScene;
export function communityServices() {
  return {
    Mn,
    en,
    Pr,
    matchPerformance,
    createDefusalLocations,
    installDefusalRounds,
    installMatchRounds,
    createRescueBotObjectives,
    get H6() {
      return skySource.fragment;
    },
    set H6(fragment) {
      skySource.fragment = fragment;
    },
  };
}
