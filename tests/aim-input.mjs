import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/simulation.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { installCPFireModes } from '../engine/combat/firearms.js';
import { dm } from '../engine/sprites/controller.js';

// Exercise the browser's input handlers and the solo weapon controller together.
async function fixture(t, id = 'kestrel_m4') {
  const buttons = {};
  const element = () => Object.assign(new EventTarget(), {
    classList:{add(){}, remove(){}, toggle(){}}, appendChild(){},
    querySelector:selector => buttons[selector] ??= element(),
  });
  const window = Object.assign(new EventTarget(), {
    __CHOKEPOINT_MAP:{worldBox:{min:[-10,-10,-10], max:[10,10,10]}},
  });
  const document = Object.assign(new EventTarget(), {
    createElement:element, getElementById:element, documentElement:element(),
  });
  const navigator = {getGamepads:() => []};
  const addEventListener = window.addEventListener.bind(window);
  for (const [key, value] of Object.entries({window, document, navigator, addEventListener})) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true});
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const {v_:createInput} = await import('../engine/player.js');
  const host = {
    THREE, camera:new THREE.PerspectiveCamera(), game:{state:'playing'}, params:{},
    player:{alive:true, onGround:true, speed:0}, events:{on(){}, emit(){}},
    combat:{playerShot(){}}, weaponRandom:() => .5,
  };
  const input = host.input = createInput(host);
  const weapon = host.weapon = await dm(host);
  const profile = CP_WEAPON_DATA.guns[id];
  Object.assign(weapon, {profile, ammo:profile.magSize, magSize:profile.magSize, reserve:profile.reserveMax});
  const modes = installCPFireModes(host);
  input.setGameplay(true);
  function advance(frames = 1) {
    for (let i = 0; i < frames; ++i) {
      input.update(1/60);
      modes.update(1/60);
      weapon.update(1/60);
      input.endFrame();
    }
  }
  const key = type => window.dispatchEvent(Object.assign(new Event(type), {code:'Enter'}));
  function aim(type) {
    if (!input.touch) window.dispatchEvent(new Event('touchstart'));
    buttons['.t-ads'].dispatchEvent(Object.assign(new Event(type), {changedTouches:[{identifier:1}]}));
  }
  return {input, weapon, modes, advance, navigator, key, aim};
}

const pad = {connected:true, mapping:'standard', axes:[1,0,0,0], buttons:{
  1:{pressed:true}, 6:{value:.8}, 7:{pressed:true},
}};

test('Holding L3 engages quiet walking until release', async t => {
  const {input, advance, navigator} = await fixture(t);
  navigator.getGamepads = () => [{...pad, buttons:{10:{pressed:true}}}];
  advance();
  assert.equal(input.down('walk'), true);
  assert.equal(input.sprint, false);
  navigator.getGamepads = () => [{...pad, buttons:{}}];
  advance();
  assert.equal(input.down('walk'), false);
});

for (const reason of ['disconnect', 'poll failure']) {
  test(`Gamepad ${reason} stops held fire, aim and movement, then permits reconnection`, async t => {
    const {input, weapon, advance, navigator} = await fixture(t);
    navigator.getGamepads = () => [pad];
    advance();
    assert.ok(input.gamepad && input.ads && input.fire && input.crouch && input.move.x > 0);
    assert.equal(weapon.ammo, weapon.magSize - 1);
    navigator.getGamepads = () => {
      if (reason === 'poll failure') throw new Error('Transient read failure');
      return [null];
    };
    advance(60);
    assert.equal(input.gamepad, false);
    assert.equal(input.ads || input.fire || input.crouch, false);
    assert.equal(input.move.x, 0);
    assert.equal(weapon.ammo, weapon.magSize - 1);
    navigator.getGamepads = () => [pad];
    advance();
    assert.ok(input.gamepad && input.ads && input.fire);
    assert.equal(weapon.ammo, weapon.magSize - 2);
  });
}

test('Gamepad loss preserves a simultaneous keyboard trigger until keyup', async t => {
  const {input, advance, navigator, key} = await fixture(t);
  navigator.getGamepads = () => [pad];
  advance();
  key('keydown');
  navigator.getGamepads = () => [];
  advance();
  assert.equal(input.ads, false);
  assert.equal(input.fire, true);
  key('keyup');
  advance();
  assert.equal(input.fire, false);
});

test('A browser permissions block releases the gamepad and stops polling', async t => {
  const {input, advance, navigator} = await fixture(t);
  navigator.getGamepads = () => [pad];
  advance();
  let attempts = 0;
  navigator.getGamepads = () => {
    attempts++;
    throw new DOMException('Gamepad access denied', 'SecurityError');
  };
  advance(10);
  assert.equal(attempts, 1);
  assert.equal(input.gamepad || input.fire || input.ads, false);
});

test('Each touch AIM tap cycles the sniper once, including taps between frames', async t => {
  const {input, modes, advance, aim} = await fixture(t, 'apex_338');
  for (const level of [1,2,0]) {
    aim('touchstart');
    aim('touchend');
    advance(18);
    assert.equal(modes.state().scope, level);
    assert.equal(input.ads, false);
  }
  aim('touchstart');
  advance(45);
  assert.equal(modes.state().scope, 1);
  aim('touchend');
  advance();
  assert.equal(input.ads, false);
});

test('Touch AIM still toggles ordinary sights and clears the latch when switching to a sniper', async t => {
  const {input, weapon, modes, advance, aim} = await fixture(t);
  for (const held of [true, false, true]) {
    aim('touchstart');
    aim('touchend');
    advance(12);
    assert.equal(input.ads, held);
    assert.equal(weapon.ads, Number(held));
  }
  weapon.cancelAction();
  weapon.profile = CP_WEAPON_DATA.guns.bauer_recon;
  advance();
  assert.equal(input.ads, false);
  assert.equal(modes.scoped, false);
});
