import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { createBayouLayout, addBayouCollision } from '../maps/official/bayou/bayou-layout.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';

test('Bayou west boardwalk rail keeps a strafing operator on deck without obstructing sight above it', () => {
  const physics = addTrianglePhysics(createBoxPhysics(worlds.bayou),1.8);
  addBayouCollision(physics,createBayouLayout());
  // OPS-4 fell through this rail onto a bank over two metres below in
  // bayou/hostage, seed 18, V3-B. Exercise the bot and player capsule paths.
  const direction = new Vector3(1,0,0);
  for (const z of [53.25,53.35,53.5,54]) {
    const feet = new Vector3(12.5,physics.groundHeight(12.5,z,1.6),z);
    const at = h => feet.clone().add(new Vector3(0,h,0));
    assert.equal(physics.raycast(at(.9),direction,2)?.surface,'wood');
    assert.equal(physics.raycast(at(1.2),direction,2),null);
    for (const bot of [false,true]) {
      const position = feet.clone();
      let blocked = false;
      for (let i=0;i<50;i++) {
        const hit = physics.moveCapsule(position,new Vector3(3,-3,0),1/60,.32,1.8,true,bot);
        if (hit.hitWall) blocked = true;
      }
      assert.ok(blocked && position.y > feet.y-.1 && position.x > feet.x+.5, 'Rail gap at z='+z);
    }
  }
});
