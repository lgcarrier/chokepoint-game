import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';

const { physics, map, crates, surfaces } = createFrimasWorld();
const vector = p => new Vector3(p.x, p.y, p.z);

test('A grenade leaving the map retains the browser ground material on the base plane', () => {
  // Scripted seed 18, tick 33335. This is a collision fallback below the level.
  const hit = physics.raycast(new Vector3(24.046,-99.95,75.291),new Vector3(0,-1,0),.65);
  assert.equal(hit.surface,'stone');
  assert.equal(hit.point.y,-100);
});

test('Frimas builds its official collision and both bombsites without a browser', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(typeof document, 'undefined');
  const { triangles, navNodes, navLayers, navTiming } = physics.matchDebug.stats();
  assert.deepEqual([physics.boxes.length, triangles, crates.length], [127, 8480, 29]);
  assert.deepEqual([navNodes, navLayers, navTiming.components], [7476, 146, 1]);
  assert.deepEqual(Object.keys(map.sites), ['A', 'B']);
  for (const team of ['OPS', 'MRC']) {
    assert.equal(map.spawns[team].length, 5);
    for (const spawn of map.spawns[team]) {
      assert.ok(physics.canStand(vector(spawn), 1.8, .32));
      assert.ok(map.buyZones[team].some(zone => CZ.contains(zone, spawn)));
      for (const goal of Object.values(map.siteGoals)) {
        assert.ok(physics.nav.findPath(vector(spawn), vector(goal))?.length);
      }
    }
  }
});

test('The crypt and boardwalk retain separate collision, navigation and hearing at the same XZ', () => {
  assert.deepEqual(physics.matchDebug.floorsAt(54, 54), [-1.5, 5.5]);
  const crypt = { x:54, y:-1.5, z:54 }, timber = { x:54, y:5.5, z:54 };
  assert.equal(physics.lineOfSight(vector(crypt), vector(timber)), false);
  for (const [position, material, range] of [[crypt, 'stone', 28], [timber, 'wood', 26]]) {
    const { x, y, z } = position;
    assert.equal(physics.matchDebug.nearestNav(x, y, z).y, y);
    assert.equal(physics.groundHeight(x, z, y + .1), y);
    const step = { type:'step', position };
    const sound = map.playFootfall(step, event => event);
    assert.equal(sound.audioMaterial, material);
    assert.equal(sound.range, range);
    map.playFootfall({ ...step, walking:true }, () => assert.fail('walk emitted a running step'));
  }
});

for (const [site, goal] of Object.entries(map.siteGoals)) {
  test('Site ' + site + ' supports a stationary bot plant, short approach and defuse', () => {
    const actor = { id:'carrier', position:{ ...goal }, yaw:0 };
    const target = surfaces.select(actor, site, 'standing');
    assert.equal(target.surface, 'floor');
    assert.equal(surfaces.select(actor, site === 'A' ? 'B' : 'A', 'standing'), null);
    assert.ok(CZ.contains(map.sites[site], target.position));
    assert.deepEqual(surfaces.groundPosition(target.position), target.position);
    assert.ok(surfaces.lineOfSightToBomb(actor, target.position));
    const objective = { actor:actor.id, action:'plant', plantTarget:target };
    const match = {
      state:{ objective },
      getPlayer:id => id === actor.id ? actor : null,
      mode:{ siteFor:() => site },
    };
    const before = CZ.distance(actor.position, target.position);
    assert.equal(surfaces.stepPlanter(match, 1/60), actor);
    assert.ok(CZ.distance(actor.position, target.position) < before);
    assert.ok(surfaces.canMaintainPlant(actor, site, target));
    objective.action = null;
    const after = { ...actor.position };
    assert.equal(surfaces.stepPlanter(match, 1/60), null);
    assert.deepEqual(actor.position, after);
    const candidates = surfaces.approachFeet(target, goal, 1.8, 1.68, .8);
    assert.ok(candidates.length);
    assert.ok(candidates.every(position => surfaces.canUsePlantedBomb({ position }, target, .8)));
    assert.equal(surfaces.canUsePlantedBomb({ position:map.spawns.OPS[0] }, target, .8), false);
  });
}
