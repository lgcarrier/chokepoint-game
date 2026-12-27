import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { dm } from '../engine/sprites/controller.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { installCPFireModes } from '../engine/combat/firearms.js';
import { FlashbangExposure } from '../engine/simulation/flashbang.js';

// The picker reads the user's key bindings at module load.
const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {value:{getItem:() => null}, configurable:true});
const { installCPInventory } = await import('../engine/combat/inventory.js');
const { installCPEquipment } = await import('../engine/combat/equipment.js');
if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
else delete globalThis.localStorage;

globalThis.window = {
  addEventListener(){}, FlashbangExposure,
  createFlashbangWorld:() => ({prewarm(){}, reset(){}, update(){}}),
};
const element = () => ({
  setAttribute(){}, append(){}, addEventListener(){}, dataset:{}, style:{}, classList:{toggle(){}},
});
globalThis.document = {body:element(), createElement:element};
after(() => { delete globalThis.window; delete globalThis.document; });

const guns = CP_WEAPON_DATA.guns;
const apex = 'apex_338', pistol = 'rh_45_covert';

// Use the solo inventory and firing modes with a preloaded sprite and no target.
async function fixture(id, hz = 60, shield = false) {
  const shots = [];
  let frame = 0, pressed = false;
  const host = {
    THREE, camera:new THREE.PerspectiveCamera(70, 16/9, .01, 1000),
    input:{fire:false, pressed:action => action === 'fire' && pressed},
    game:{state:'playing'}, matchRounds:{canFight:true, canReload:true, canEquip:() => true},
    player:{alive:true, eye:new THREE.Vector3(0,1.68,0), onGround:true, speed:0},
    events:{on(){}, emit(type, event) {
      if (type === 'weapon:fire') shots.push([event.weaponId, frame]);
      if (type === 'equipment:ballisticShieldFire') shots.push([event.weapon, frame, 'shield']);
    }},
    combat:{playerShot(){}}, weaponRandom:() => .52,
    cp:{
      diagnostics:{}, firearms:[...new Set([id, apex, pistol])], weapon:{entry:{name:id, clips:[]}},
      async equipWeapon(name) { this.weapon.entry.name = name; return this.weapon; },
      async equipEquipment(name) { return this.equipWeapon(name); },
      holsterWeapon(){}, dispose(){},
    },
  };
  const weapon = host.weapon = await dm(host);
  const profile = guns[id];
  Object.assign(weapon, {profile, magSize:profile.magSize, ammo:profile.magSize, reserve:profile.reserveMax});
  const modes = installCPFireModes(host);
  const inventory = installCPInventory(host);
  if (shield) {
    host.scene = new THREE.Scene();
    host.enemies = {list:[]};
    installCPEquipment(host);
  }
  function step(held = false, edge = false, substep = 0) {
    host.input.fire = held;
    pressed = edge;
    modes.update(1/hz, substep);
    host.cpEquipment?.update(1/hz, substep);
    weapon.update(1/hz, substep);
    frame++;
  }
  function advance(count, held = false) {
    for (let i = 0; i < count; ++i) step(held);
  }
  return {weapon, input:host.input, inventory, equipment:host.cpEquipment, shots, step, advance};
}

test('Switching away from an Apex leaves its bolt cycle running and the pistol ready', async () => {
  const {inventory, shots, step, advance} = await fixture(apex);
  step(true);
  await inventory.select(pistol);
  step(true);
  advance(16);
  await inventory.select(apex);
  advance(69, true); // Held from +0.30 s through the tick before +1.45 s.
  assert.deepEqual(shots, [[apex, 0], [pistol, 1]]);
  step(true);
  assert.deepEqual(shots.at(-1), [apex, 87]);
  assert.equal(inventory.ammoFor(apex).ammo, guns[apex].magSize - 2);
});

test('Refreshing the same loadout keeps cooldowns, a new round and a respawn clear them', async () => {
  const {weapon, inventory, shots, step} = await fixture(apex);
  const refresh = newRound => inventory.setRoundLoadout([apex], apex, {[apex]:inventory.ammoFor(apex)}, newRound);
  step(true);
  await refresh(false);
  step(true);
  assert.equal(shots.length, 1);
  await refresh(true);
  step(true);
  assert.equal(shots.length, 2);
  weapon.reset();
  step(true);
  assert.equal(shots.length, 3);
});

test('The Falcon keeps its 225 ms cycle across both directions of a shield switch', async () => {
  const id = 'falcon_50';
  const {inventory, equipment, shots, step, advance} = await fixture(id, 120, true);
  step(false, true);
  assert.ok(await equipment.select('ballistic_shield'));
  assert.equal(equipment.ballisticShieldCompanion, id);
  advance(18); // Shield draw is over. The first pistol shot is still cycling.
  step(false, true);
  advance(7);
  step(false, true);
  assert.deepEqual(shots, [[id, 0], [id, 27, 'shield']]);
  assert.ok(await inventory.select(id));
  step(false, true);
  advance(25);
  step(false, true);
  assert.deepEqual(shots, [[id, 0], [id, 27, 'shield'], [id, 54]]);
  assert.equal(inventory.ammoFor(id).ammo, guns[id].magSize - 3);
});

for (const hz of [60, 120]) {
  test(`A lowered shield allows one Covert tap every 150 ms at ${hz} Hz`, async () => {
    const {equipment, step, advance, shots} = await fixture(pistol, hz, true);
    assert.ok(await equipment.select('ballistic_shield'));
    const cycle = hz * .15;
    for (let i = 0; i < 6; ++i) {
      advance(cycle - 1);
      step(false, true);
    }
    assert.deepEqual(shots, Array.from({length:6}, (_, i) => [pistol, (i+1)*cycle - 1, 'shield']));
  });

  test(`Semi-auto taps exactly 150 ms apart all fire at ${hz} Hz`, async () => {
    const cycle = hz * .15;
    for (const id of ['volk_9x19', pistol, 'kron_p28', 'arden_57']) {
      const {step, advance, shots} = await fixture(id, hz);
      for (let i = 0; i < 6; ++i) {
        step(true);
        advance(cycle - 1);
      }
      assert.deepEqual(shots, Array.from({length:6}, (_, i) => [id, i * cycle]), id);
    }
  });
}

test('Quick clicks between samples and release/repress during a hold count once each', async () => {
  const {step, advance, shots} = await fixture(pistol);
  step(false, true); // Down and up in the same frame.
  advance(7);
  step(false, true); // One frame early. No buffered shot.
  step(true, true);
  advance(8, true);
  step(true, true); // Release and press again between held samples.
  advance(18, true);
  assert.deepEqual(shots, [[pistol, 0], [pistol, 9], [pistol, 18]]);
});

test('A long frame applies the fire edge, reload edge and mouse impulse only once', async () => {
  const frame = await fixture(pistol, 20), reference = await fixture(pistol, 20);
  frame.input.look = reference.input.look = {dx:.1, dy:.1};
  // Reload on the first step does nothing with a full magazine. It must
  // not start on the second step just because the first fired a shot.
  frame.input.pressed = key => key === 'fire' || key === 'reload';
  for (let s = 0; s < 6; ++s) {
    frame.step(false, true, s);
    reference.step(false, s === 0);
    reference.input.look = {dx:0, dy:0};
  }
  assert.deepEqual(frame.shots, [[pistol, 0]]);
  assert.equal(frame.weapon.reloadProgress, null);
  assert.deepEqual(frame.weapon.root.rotation.toArray(), reference.weapon.root.rotation.toArray());
});

test('Holding fire carries the fractional cycle for automatic rifles', async () => {
  const {advance, shots} = await fixture('kestrel_m4');
  advance(60, true);
  assert.deepEqual(shots.map(([, frame]) => frame), [0,6,11,16,21,27,32,37,42,48,53,58]);
});
