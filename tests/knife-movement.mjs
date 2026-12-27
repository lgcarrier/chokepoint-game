import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { cpPlayerSpeed } from '../engine/combat/firearms.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createMovementPrediction } from '../engine/simulation/prediction.js';
import { createRoundBots } from '../engine/simulation/round-bots.js';

const knife = 'combat_knife', pistol = 'rh_45_covert', seat = 'OPS-0';
const {map, physics} = createFrimasWorld();
const near = (speed, expected) => assert.ok(Math.abs(speed - expected) < 1e-8, `${speed} ≠ ${expected}`);

test('Solo knife speed follows the active item, walk and duck, even with a scoped gun holstered', () => {
  const cpEquipment = {active:knife};
  const host = {cpEquipment, weapon:{profile:{id:'apex_338'}}, cpModes:{scoped:true}};
  near(cpPlayerSpeed(host, {}), 6.86);
  near(cpPlayerSpeed(host, {walking:true}), 6.86 * .52);
  near(cpPlayerSpeed(host, {ducking:true}), 6.86 * .333);
  near(cpPlayerSpeed(host, {walking:true, crouching:true}), 6.86 * .52 * .333);
  cpEquipment.active = 'smoke_grenade';
  near(cpPlayerSpeed(host, {}), 6.35);
  cpEquipment.active = 'ballistic_shield';
  cpEquipment.ballisticShieldCompanion = knife;
  near(cpPlayerSpeed(host, {}), 6.35);
  cpEquipment.ballisticShieldRaised = true;
  near(cpPlayerSpeed(host, {}), 4.572);
  cpEquipment.active = null;
  near(cpPlayerSpeed(host, {}), 3.81);
});

test('Frimas predicts knife movement exactly through stance changes, re-equipping and priming a grenade', () => {
  const game = createFrimasSimulation({humans:[seat,'MRC-0'], teamSizes:{OPS:1,MRC:1}});
  const player = game.state.players.find(p => p.id === seat);
  const prediction = createMovementPrediction(physics);
  const step = input => game.step({[seat]:input});
  step({buy:'smoke_grenade'});
  while (game.state.phase === 'freeze') game.step();

  // Item changes are authoritative. Restore prediction from a wire snapshot
  // after each switch and compare every subsequent movement tick.
  function reconcile() {
    const {id, human, alive, position, yaw, pitch, speed, walking, crouching, crouchBlend, onGround, weapon, scoped} = player;
    prediction.reset(JSON.parse(JSON.stringify({id, human, alive, position, yaw, pitch, speed,
      walking, crouching, crouchBlend, onGround, weapon, scoped, movement:game.movementState(seat)})));
  }
  function run(count, input, expected) {
    for (let i = 0; i < count; i++) {
      const predicted = prediction.step(input);
      step(input);
      assert.deepEqual(predicted.position, player.position);
      assert.equal(predicted.speed, player.speed);
    }
    near(player.speed, expected);
  }
  step({weapon:knife, yaw:0});
  reconcile();
  run(21, {forward:1}, 6.86);
  run(10, {forward:1, walk:true}, 6.86 * .52);
  run(27, {forward:1, crouch:true}, 6.86 * .333);
  assert.ok(player.crouching);
  step({weapon:pistol});
  reconcile();
  run(12, {forward:1}, 6.35);
  step({weapon:knife});
  reconcile();
  run(21, {forward:1}, 6.86);
  step({forward:1, grenade:'smoke_grenade'});
  assert.equal(player.weapon, knife);
  assert.equal(player.primedGrenade?.type, 'smoke_grenade');
  reconcile();
  run(5, {forward:1, grenade:'smoke_grenade'}, 6.35);
});

for (const tactical of [false, true]) {
  const mode = tactical ? 'tactical' : 'classic';
  test(`The ${mode} bot reaches knife speed on Frimas and slows for a grenade or pistol`, () => {
    // Supply a fixed destination. Use the real round clock, nav path,
    // acceleration and capsule sweep shared by solo and network bots.
    const {nav, hooks} = createRoundBots({THREE:{Vector3}, physics}, {map, tactical});
    const target = {position:{x:43,y:6,z:19}};
    let walking = false;
    const match = CZ.createMatch({
      map, mode:'defusal', seed:3, playerTeam:'spectator', teamSizes:{OPS:1,MRC:1},
      humanSeats:new Set(['MRC-0']), config:{...MATCH_ROUND_CONFIG, botMode:mode, botBuy:false},
      hooks:{movePlayer:hooks.movePlayer, settlePlayer:hooks.settlePlayer, botControl:() => ({target, walking})},
    });
    const actor = match.getPlayer(seat), dt = 1/60;
    match.state.phase = 'live';
    nav.reset(match.state);
    function run(ticks, expected) {
      for (let i=0; i<ticks; i++) {
        nav.beginFrame(match.state.players, {dt});
        match.tick(dt);
      }
      near(actor.speed, expected);
    }
    assert.ok(match.selectWeapon(seat, knife));
    run(21, 6.86);
    walking = true;
    run(10, 6.86 * .52);
    walking = false;
    actor.primedGrenade = {type:'smoke_grenade'};
    run(8, 6.35);
    actor.primedGrenade = null;
    run(3, 6.86);
    assert.ok(match.selectWeapon(seat, pistol));
    run(5, 6.35);
  });
}
