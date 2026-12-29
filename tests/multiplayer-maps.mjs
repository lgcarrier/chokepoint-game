import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrimasSimulation, MULTIPLAYER_MAPS } from '../engine/simulation/frimas.js';

test('multiplayer accepts only the supported official maps and defaults to Frimas', () => {
  assert.deepEqual(MULTIPLAYER_MAPS, ['frontenac', ...Object.keys(sites)]);
  assert.equal(createFrimasSimulation().mapId, 'frontenac');
  for (const mapId of [null, '', 'furnace', 'mod-gorge', 'constructor', ['line42']])
    assert.throws(() => createFrimasSimulation({ mapId }), RangeError);
});

// Use a private 1v1 with both seats under human control. Stage their feet at
// the authored sites, then use ordinary inputs and the live round clock.
const sites = {
  gorge: { A:[65,9.5,20.5], B:[74,1.5,71] },
  line42: { A:[14.4,-4,40.65], B:[67.65,-8.5,71.05] },
  spillway: { A:[18,12,33], B:[83,0,51] },
  ruelle: { A:[20,0,36], B:[78,0,30] },
  ferry: { A:[46,3.8,18], B:[77,0,27] },
  beton: { A:[22,7.5,34], B:[75,7.5,30] },
  'sugar-shack': { A:[26,0,31], B:[79,0,35] },
  abyss: { A:[18,2.5,22], B:[82,2,22] },
  yokocho: { A:[20,.5,27], B:[81,.5,24] },
};
for (const [mapId, goals] of Object.entries(sites)) {
  test(mapId + ' supports a human plant and kit defuse at both sites across rounds', () => {
    const game = createFrimasSimulation({
      mapId, teamSizes:{ OPS:1, MRC:1 }, humans:['OPS-0','MRC-0'],
    });
    const { state } = game;
    function until(phase, ticks, commands) {
      for (let i = 0; i < ticks && state.phase !== phase; i++) game.step(commands);
      assert.equal(state.phase, phase);
    }
    for (const [site, [x,y,z]] of Object.entries(goals)) {
      const [defender, carrier] = state.players;
      assert.ok(game.canBuy(defender.id) && game.canBuy(carrier.id));
      game.step({ [defender.id]:{ buy:'defusal_kit' } });
      until('live', 400);
      const bomb = state.objective;
      assert.equal(bomb.carrier, carrier.id);
      Object.assign(carrier.position, {x,y,z});
      until('planted', 190, { [carrier.id]:{ interact:true, yaw:0 } });
      assert.equal(bomb.site, site);
      Object.assign(defender.position, { ...bomb.position, z:bomb.position.z+.53 });
      until('roundEnd', 310, { [defender.id]:{ yaw:Math.PI, pitch:-1.25, interact:true } });
      assert.equal(bomb.resolution, 'defused');
      assert.equal(state.score.OPS, state.round);
      until('freeze', 320);
    }
    assert.equal(state.round, 3);
  });
}
