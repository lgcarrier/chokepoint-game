import assert from 'node:assert/strict';
import test from 'node:test';
import { soloEquipmentFixture as fixture } from './fixtures/solo-equipment.js';

test('solo grenade recovery follows the operator across instant slot changes', async t => {
  const {equipment, step, press, log} = fixture(t);
  await equipment.select('frag_grenade');
  press('fire', false);
  step(113, .01);
  assert.equal(log('throw').length, 1);
  assert.equal(equipment.state().projectiles[0].remaining, 1.5);
  equipment.deactivate();
  assert.equal(equipment.canFirearms, false);
  await equipment.select('smoke_grenade');
  step(20, .01);
  assert.equal(equipment.primary(), false);
  assert.equal(equipment.secondary(), false);
  assert.equal(log('pin').length, 1);
  equipment.deactivate();
  step(56, .01);
  assert.equal(equipment.canFirearms, false);
  step(1, .01);
  assert.equal(equipment.canFirearms, true);
});

test('solo takeover cancels a pending pin but preserves recovery for a released grenade', t => {
  const {G, equipment, step} = fixture(t, {match:true});
  G.matchRounds.state = {elapsed:5};
  const actor = {primedGrenade:{type:'smoke_grenade',remaining:.4},grenades:{smoke_grenade:1}};
  equipment.adoptOperator(actor);
  assert.equal(actor.primedGrenade, null);
  assert.equal(actor.grenades.smoke_grenade, 1);
  assert.ok(equipment.canFirearms);
  equipment.adoptOperator({grenadeRecoveryUntil:5.2});
  step(19, .01);
  assert.equal(equipment.canFirearms, false);
  step(1, .01);
  assert.ok(equipment.canFirearms);
});

for (const button of ['fire','ads']) {
  test(`solo grenade holds during draw wait for the pin and release once (${button})`, async t => {
    const {G, equipment, step, press, log} = fixture(t);
    await equipment.select('frag_grenade');
    step(3);
    press(button);
    step(5);
    assert.equal(equipment.grenadePrimed, false);
    assert.equal(log('pin').length, 0);
    step();
    assert.equal(log('pin').length, 1);
    assert.equal(equipment.grenadePrimed, true);
    step(58);
    assert.equal(equipment.grenadeHolding, false);
    step(10);
    assert.equal(equipment.grenadeHolding, true);
    assert.equal(log('throw').length, 0);
    assert.equal(equipment.counts.frag_grenade, 1);
    G.input[button] = false;
    step(3);
    assert.equal(log('throw').length, 1);
    assert.equal(equipment.counts.frag_grenade, 0);
    assert.equal(equipment.state().projectiles.length, 1);
  });

  test(`solo grenade taps during draw still pull the pin for 0.98 s (${button})`, async t => {
    const {equipment, step, press, log, consumed} = fixture(t, {match:true});
    await equipment.select('stun_grenade');
    press(button, false);
    step(14, .01);
    assert.equal(log('pin').length, 0);
    step(1, .01);
    assert.equal(log('pin').length, 1);
    step(97, .01);
    assert.equal(log('throw').length, 0);
    assert.deepEqual(consumed, []);
    step(1, .01);
    assert.equal(log('throw').length, 1);
    assert.deepEqual(consumed, ['stun_grenade']);
    assert.equal(equipment.counts.stun_grenade, 1);
    assert.ok(Math.abs(log('throw')[0].time - log('pin')[0].time - .98) < 1e-8);
    press(button, false);
    step(78, .01);
    assert.equal(log('pin').length, 1, 'throw recovery must not queue another grenade');
    press(button, false);
    step();
    assert.equal(log('pin').length, 2, 'a new tap after recovery still works');
  });
}

test('solo draw ignores a trigger carried from the previous item', async t => {
  const {G, equipment, step, press, log} = fixture(t);
  press('fire');
  press('ads', false);
  await equipment.select('smoke_grenade');
  step(30, .05, 3);
  assert.equal(log('pin').length, 0);
  G.input.fire = false;
  step();
  press('ads');
  step();
  assert.equal(log('pin').length, 1);
});

test('slow frames preserve a short tap, with one pin and one throw', async t => {
  const {equipment, step, press, log} = fixture(t);
  await equipment.select('smoke_grenade');
  press('fire', false);
  step(3, .05, 3);
  assert.ok(Math.abs(log('pin')[0].time - .15) < 1e-8);
  step(19, .05, 3);
  assert.equal(log('throw').length, 0);
  step(1, .05, 3);
  assert.equal(log('pin').length, 1);
  assert.equal(log('throw').length, 1);
});

test('solo equipment samples press edges once per frame and held inputs each substep', async t => {
  const {G, equipment, step, log} = fixture(t);
  G.inventory.state = () => ({active:'combat_knife', owned:[]});
  await equipment.select('ballistic_shield');
  const reads = [];
  G.input.pressed = key => { reads.push(key); return false; };
  step(1, .05, 3);
  assert.deepEqual(reads, ['fire','ads','reload']);
  G.input.ads = true;
  equipment.update(1/60, 1);
  assert.equal(log('ballisticShieldToggle').length, 1);
  assert.equal(reads.length, 3);
});

test('solo grenade draw buffers only one throw and waits for both buttons to be released', async t => {
  const {G, equipment, step, press, log} = fixture(t);
  await equipment.select('stun_grenade');
  press('fire');
  step();
  press('ads');
  step(80);
  G.input.fire = false;
  step();
  assert.equal(log('throw').length, 0);
  assert.ok(equipment.grenadeHolding);
  G.input.ads = false;
  step(60);
  assert.equal(log('pin').length, 1);
  assert.equal(log('throw').length, 1);
});

for (const cancel of ['switch', 'holster', 'death', 'pause', 'blur', 'freeze', 'reset', 'takeover']) {
  test(`solo pending grenade is cancelled on ${cancel}`, async t => {
    const {G, equipment, step, press, log} = fixture(t, {match:cancel === 'freeze'});
    await equipment.select('frag_grenade');
    press('fire', false);
    step(3);
    if (cancel === 'switch') await equipment.select('smoke_grenade');
    if (cancel === 'holster') { equipment.deactivate(); await equipment.select('frag_grenade'); }
    if (cancel === 'death') { G.player.alive = false; step(); G.player.alive = true; }
    if (cancel === 'pause') { G.game.state = 'paused'; G.events.emit('game:state'); G.game.state = 'playing'; }
    if (cancel === 'blur') window.dispatchEvent(new Event('blur'));
    if (cancel === 'freeze') { G.matchRounds.canFight = false; step(); G.matchRounds.canFight = true; }
    if (cancel === 'reset') { equipment.reset(); await equipment.select('frag_grenade'); }
    if (cancel === 'takeover') { equipment.adoptOperator({id:'OPS-1'}); await equipment.select('frag_grenade'); }
    step(80);
    assert.equal(log('pin').length, 0);
    assert.equal(log('throw').length, 0);
    assert.equal(equipment.counts.frag_grenade, 1);
    press('ads', false);
    step();
    assert.equal(log('pin').length, 1);
  });
}
