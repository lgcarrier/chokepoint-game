import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  createFrimasSimulation, MULTIPLAYER_MAPS, MULTIPLAYER_VARIANTS,
  MULTIPLAYER_DEFUSAL_MAPS, MULTIPLAYER_RESCUE_MAPS, supportsMultiplayerMission,
} from '../engine/simulation/frimas.js';

const catalog = JSON.parse(readFileSync(new URL('../registry.json', import.meta.url)));

test('multiplayer offers exactly the official Defusal and Rescue layouts', () => {
  const modes = { defusal:MULTIPLAYER_DEFUSAL_MAPS, hostage:MULTIPLAYER_RESCUE_MAPS };
  const available = new Set();
  assert.deepEqual(MULTIPLAYER_VARIANTS, Object.keys(modes));
  for (const [variant, maps] of Object.entries(modes)) {
    const expected = [];
    for (const map of catalog) {
      const supported = map.variants.some(v => v.id === variant);
      assert.equal(supportsMultiplayerMission(map.id, variant), supported, map.id + '/' + variant);
      if (supported) {
        expected.push(map.id);
        available.add(map.id);
      } else {
        assert.throws(() => createFrimasSimulation({ mapId:map.id, variant }), RangeError);
      }
    }
    assert.deepEqual(maps.toSorted(), expected.sort());
  }
  assert.deepEqual(MULTIPLAYER_MAPS.toSorted(), [...available].sort());
  assert.deepEqual(Object.keys(sites).sort(), MULTIPLAYER_DEFUSAL_MAPS.toSorted());
});

test('multiplayer accepts only the supported official maps and defaults to Frimas', () => {
  assert.equal(createFrimasSimulation().mapId, 'frontenac');
  assert.equal(supportsMultiplayerMission('frontenac'), true);
  assert.equal(supportsMultiplayerMission('marquee'), false);
  assert.throws(() => createFrimasSimulation({ mapId:'marquee' }), RangeError);
  for (const mapId of [null, '', 'furnace', 'mod-gorge', 'constructor', ['line42']])
    assert.throws(() => createFrimasSimulation({ mapId }), RangeError);
});

// Use a private 1v1 with both seats under human control. Stage their feet at
// the authored sites, then use ordinary inputs and the live round clock.
const sites = {
  frontenac: { A:[16,6.5,29], B:[86.5,6,28.6] },
  gorge: { A:[65,9.5,20.5], B:[74,1.5,71] },
  line42: { A:[14.4,-4,40.65], B:[67.65,-8.5,71.05] },
  spillway: { A:[18,12,33], B:[83,0,51] },
  ruelle: { A:[20,0,36], B:[78,0,30] },
  ferry: { A:[46,3.8,18], B:[77,0,27] },
  beton: { A:[22,7.5,34], B:[75,7.5,30] },
  'sugar-shack': { A:[26,0,31], B:[79,0,35] },
  abyss: { A:[18,2.5,22], B:[82,2,22] },
  yokocho: { A:[20,.5,27], B:[81,.5,24] },
  caldera: { A:[17,6.5,28], B:[81,3.5,28] },
  aurora: { A:[25.4,1.5,35.25], B:[77.4,1.5,31.9] },
  monsoon: { A:[21,3,29], B:[78,2.5,30] },
  medina: { A:[22,4.5,31], B:[76,1.5,35] },
  basilique: { A:[16.6,5.5,30], B:[85.7,5,28.8] },
  bastion: { A:[26.2,11.85,46.7], B:[73.55,11.35,47.1] },
  bayou: { A:[16,3.5,26], B:[84,.5,22] },
  canopy: { A:[17,3.5,26], B:[86,1,21] },
  chasm: { A:[25,0,34], B:[81,0,38] },
  cloister: { A:[18.2,3.5,27.3], B:[89.1,0,22.95] },
  'dry-dock': { A:[79,0,37], B:[18,0,36.5] },
  isotope: { A:[46,0,46], B:[45,-5,45] },
  kowloon: { A:[16.75,4.5,27.45], B:[81,4,25.25] },
  nightshift: { A:[78.6,0,27], B:[49,0,57] },
  nocturne: { A:[51,3,24], B:[44,0,55] },
  rig09: { A:[17,6,33], B:[83.5,6,29] },
  sandstone: { A:[20.5,3.5,28.8], B:[88.8,0,20.25] },
  switchback: { A:[52,8,24], B:[57,4.5,26.7] },
  tarmac: { A:[18,4,25.6], B:[78.6,0,23.3] },
  whiteout: { A:[20,4.5,27], B:[84.6,4,22.5] },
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
