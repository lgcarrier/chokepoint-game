import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { createProvingLayout } from '../maps/official/proving-grounds/proving-layout.js';
import { createProvingRoundMap } from '../maps/official/proving-grounds/proving-round-map.js';
import { addBasiliqueCollision } from '../maps/shared/basilique-layout.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';

const layout = createProvingLayout(true);
const physics = addTrianglePhysics(createBoxPhysics(worlds['proving-grounds']), 1.8);
addBasiliqueCollision(physics, layout);
const map = createProvingRoundMap({ physics, level:{ layout } });
const vector = (p, height=0) => new Vector3(p.x, p.y + height, p.z);

test('practice keeps its original pit and the additional spawn cover is confined to the scrimmage', () => {
  const practice = createProvingLayout();
  assert.deepEqual(practice.site, [96,-9,96]);
  assert.deepEqual(layout.targets, practice.targets);
  assert.equal(layout.boxes.length, practice.boxes.length + 2);
  assert.equal(practice.props.filter(p => p.kind === 'column' && p.zone === 'pit').length, 4);
});

test('both sides have five sheltered buy positions and two traversable routes to the pit', () => {
  for (const team of ['OPS','MRC']) {
    const starts = map.spawns[team];
    assert.equal(starts.length, 5);
    for (const spawn of starts) {
      assert(map.buyZones[team].some(zone => CZ.contains(zone, spawn)));
      assert(!CZ.contains(map.sites.A, spawn));
      assert(physics.canStand(vector(spawn), 1.8, .32));
      for (const other of starts) if (other !== spawn) assert(CZ.distance(spawn,other) > 1);
      for (const z of [91, 101]) {
        const lane = new Vector3(team === 'OPS' ? 85 : 108, -9, z);
        assert(physics.nav.findPath(vector(spawn), lane)?.length);
        assert(physics.nav.findPath(lane, vector(map.siteGoals.A))?.length);
      }
    }
  }
  for (const a of map.spawns.OPS) for (const b of map.spawns.MRC)
    assert.equal(physics.lineOfSight(vector(a,1.62),vector(b,1.62)), false);
});

test('the visible pit circle supports planting and defusing only on the arena floor', () => {
  const surfaces = createDefusalPlantSurfaces({ physics }, map);
  const goal = map.siteGoals.A;
  assert(CZ.contains(map.sites.A, { ...goal, x:101.8 }));
  assert(!CZ.contains(map.sites.A, { ...goal, x:101, z:101 }));
  assert(!CZ.contains(map.sites.A, { ...goal, y:-5.4 }));
  const carrier = { position:goal, yaw:0 };
  const target = surfaces.select(carrier, 'A', 'standing');
  assert.equal(target.surface, 'floor');
  assert(surfaces.canUsePlantedBomb(carrier, target, .8));
  assert(surfaces.lineOfSightToBomb(carrier, target.position));
});
