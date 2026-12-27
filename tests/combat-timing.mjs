import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/simulation.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { installCPFireModes } from '../engine/combat/firearms.js';
import { combatInterval, installActiveClock, runCombatFrame } from '../engine/combat/timing.js';
import { dm } from '../engine/sprites/controller.js';

test('The shared action clock excludes pauses, hidden tabs and manual time', () => {
  let now = 0;
  const listeners = {};
  const on = (key, handler) => { listeners[key] = handler; };
  const host = {game:{state:'title'}, events:{on}, matchQA:{manual:false}};
  const visibility = {hidden:false, addEventListener:on};
  const clock = installActiveClock(host, visibility, CZ.createActiveClock(() => now));
  now = 2000;
  host.game.state = 'playing';
  listeners['game:state']();
  now += 80;
  visibility.hidden = true;
  listeners.visibilitychange();
  now += 4000;
  visibility.hidden = false;
  listeners.visibilitychange();
  now += 20;
  assert.equal(clock.take(), .1);
  host.game.state = 'paused';
  listeners['game:state']();
  now += 9000;
  host.game.state = 'playing';
  listeners['game:state']();
  now += 25;
  assert.equal(clock.take(), .025);
  host.matchQA.manual = true;
  listeners['round:clockMode']();
  now += 1000;
  host.matchQA.manual = false;
  listeners['round:clockMode']();
  now += 10;
  assert.equal(clock.take(), .01);
});

async function combat(id) {
  const host = {
    THREE, camera:new THREE.PerspectiveCamera(), input:{}, game:{state:'playing'},
    player:{alive:true, onGround:true, speed:0}, events:{on(){}, emit(){}},
    combat:{playerShot(){}}, weaponRandom:() => .5,
  };
  const weapon = host.weapon = await dm(host);
  const profile = CP_WEAPON_DATA.guns[id];
  Object.assign(weapon, {profile, ammo:profile.magSize, magSize:profile.magSize, reserve:profile.reserveMax});
  const modes = installCPFireModes(host);
  function advance(frames, dt) {
    const update = (name, step, index) => host[name]?.update(step, index);
    for (let i = 0; i < frames; i++) runCombatFrame(combatInterval(dt), update, () => {});
  }
  return {weapon, modes, input:host.input, advance};
}

for (const fps of [10, 15, 20, 60, 120, 144]) {
  test('Solo suppressors, reloads and automatic fire keep game time at '+fps+' FPS', async () => {
    for (const [id, seconds] of [['kestrel_m4',2], ['rh_45_covert',3]]) {
      const {weapon, modes, input, advance} = await combat(id);
      const dt = 1/fps;
      for (const attach of [true,false]) {
        assert.equal(modes.extra(), true);
        advance(seconds*fps-1, dt);
        assert.equal(modes.canFire, false);
        assert.equal(modes.silenced, !attach);
        advance(1, dt);
        assert.equal(modes.canFire, true);
        assert.equal(modes.silenced, attach);
      }
      weapon.ammo--;
      assert.ok(weapon.reloadNow());
      advance(Math.ceil(weapon.profile.reloadTime*fps)-1, dt);
      assert.equal(weapon.ammo, weapon.magSize-1);
      advance(1, dt);
      assert.equal(weapon.ammo, weapon.magSize);
      if (id === 'kestrel_m4') {
        input.fire = true;
        advance(1, 1/60); // Start the measured second at the first discharge.
        assert.equal(weapon.magSize-weapon.ammo, 1);
        advance(fps, dt);
        assert.equal(weapon.magSize-weapon.ammo, 12);
      }
    }
  });
}

test('Scope taps exactly 300 ms apart cycle every time, but early taps are ignored', async () => {
  const {modes, advance} = await combat('apex_338');
  for (let i = 1; i <= 9; i++) {
    assert.equal(modes.extra(), true);
    assert.equal(modes.state().scope, i % 3);
    advance(17, 1/60);
    assert.equal(modes.extra(), false);
    advance(1, 1/60);
  }
});

test('A long frame updates movement once and catches up at most five combat steps', () => {
  const calls = [];
  runCombatFrame(combatInterval(6), (name, dt, index) => calls.push([name, dt, index]),
    () => calls.push(['movement']));
  assert.deepEqual(calls.slice(0,4), [
    ['cpModes',.05,0], ['movement'], ['cpEquipment',.05,0], ['weapon',.05,0],
  ]);
  assert.equal(calls.length, 16);
  assert.deepEqual(calls.at(-1), ['weapon',.05,4]);
});
