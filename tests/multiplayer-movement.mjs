import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createMovementPrediction } from '../engine/simulation/prediction.js';

test('Bayou returns a swimmer to the same firm footing on the host and after prediction replay', () => {
  const game = createFrimasSimulation({
    mapId:'bayou', variant:'hostage', teamSizes:{OPS:1,MRC:1}, humans:['OPS-0','MRC-0'],
  });
  const { physics } = createFrimasWorld(undefined, 'bayou', 'hostage');
  const prediction = createMovementPrediction(physics);
  while (game.state.phase === 'freeze') game.step();
  const player = game.state.players.find(p => p.id === 'OPS-0');
  const snapshot = () => JSON.parse(JSON.stringify({...player, movement:game.movementState(player.id)}));
  prediction.reset(snapshot());

  // Run from the first spawn into open water beside the airboat jetty.
  // Reconcile partway through the fall, while lastSafe is behind the player.
  const input = {forward:1, yaw:Math.PI / 18};
  let safe;
  for (let i = 0; i < 180; i++) {
    const predicted = prediction.step(input);
    game.step({[player.id]:input});
    assert.deepEqual(predicted.position, player.position);
    assert.deepEqual(predicted.vel, player.vel);
    if (!safe && player.position.y < -2) {
      const packet = snapshot();
      safe = packet.movement.lastSafe;
      assert.ok(safe.z > 95 && physics.waterRecovery.safeAt(safe));
      prediction.reset(packet);
    }
    if (safe && player.onGround) break;
  }
  assert.ok(safe, 'The player reached open water');
  assert.deepEqual(player.position, safe);
  assert.equal(player.health, 100);
  assert.equal(player.yaw, input.yaw);
  assert.equal(player.vel.length(), 0);
});
