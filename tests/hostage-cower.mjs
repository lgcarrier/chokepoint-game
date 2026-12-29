import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { hostageClips, hostageFrames } from '../engine/simulation/hostage-frames.js';
import { hitBounds } from '../engine/simulation/hit-volumes.js';

function fixture() {
  const actor = {id:'hostage-0', skin:'hank', position:new Vector3(), health:100, yaw:0};
  const state = {players:[], objective:{hostages:[actor]}};
  const volumes = CZ.createRoundHitVolumes({Vector3}, () => ({state}));
  volumes.reset();
  return {actor, volumes};
}

test('A waiting civilian braces, kneels, and gets back up without losing the recorded silhouette', () => {
  const {actor, volumes} = fixture();
  const step = (amount, dt = .1) => {
    actor.cower = amount;
    volumes.update(dt);
    return actor.hostagePose.mode;
  };
  const shoot = (source, height) =>
    source.raycast(new Vector3(0,height,10), new Vector3(0,0,-1), 12)?.part;
  assert.equal(step(0), 'idle');
  assert.equal(shoot(volumes, 1.58), 'head');
  volumes.record(1, 4);
  assert.equal(step(.45), 'follow');
  assert.equal(actor.leader, undefined);
  assert.equal(step(1), 'cower');
  assert.equal(step(1, 1.2), 'cower');
  assert.equal(actor.hostagePose.frame, 0);
  assert.equal(shoot(volumes, 1.58), undefined);
  assert.equal(shoot(volumes, 1.03), 'head');
  volumes.record(2, 4);
  assert.equal(step(.5), 'follow');
  assert.equal(step(0), 'idle');
  for (const [tick, part] of [[1.25,'head'], [1.75,undefined]]) {
    volumes.setShotTicks({shooter:tick});
    assert.equal(shoot(volumes.rewindShot('shooter'), 1.58), part);
  }
  actor.leader = 'OPS-0';
  assert.equal(step(1), 'follow');
  actor.health = 0;
  volumes.update(.1);
  assert.equal(actor.hostagePose, null);
  assert.equal(shoot(volumes, 1.03), undefined);
});

test('Every living kneel uses the authored foot pivot and crown in all eight directions', () => {
  const {actor, volumes} = fixture();
  actor.cower = 1;
  volumes.reset();
  const row = hostageClips.cower.row;
  for (const skin of Object.keys(hostageFrames)) {
    actor.skin = skin;
    const path = new URL('../assets/vintage/roster/' + skin + '.json', import.meta.url);
    const {grid, frames} = JSON.parse(readFileSync(path));
    assert.equal(row, grid.actions.death.row + 1);
    for (let i = 0; i < grid.directions; i++) {
      const [, , top, , foot] = frames[row * grid.columns + i];
      const height = y => (grid.footY - y / grid.cellHeight) * grid.worldHeight;
      const bounds = hitBounds(actor, i * Math.PI / 4);
      assert.ok(Math.abs(bounds.top - height(top)) <= .005, skin + ' view ' + i);
      assert.ok(Math.abs(height(foot)) <= .005, skin + ' foot contact');
    }
  }
});

test('Hostage foot cadence tracks travel speed and preserves phase through gait changes', () => {
  function frames(speed, hz) {
    const {actor, volumes} = fixture();
    const advance = speed => {
      actor.position.z += speed / hz;
      volumes.update(1 / hz);
      return actor.hostagePose.frame;
    };
    let last = advance(speed), changes = 0;
    for (let i = 0; i < 2 * hz; i++) {
      const frame = advance(speed);
      if (last !== frame) changes++;
      last = frame;
    }
    return changes;
  }
  for (const hz of [30, 60, 120]) {
    assert.equal(frames(.6, hz), 9);
    assert.equal(frames(1.8, hz), 12);
    assert.equal(frames(5.5, hz), 17);
  }
  const {actor, volumes} = fixture();
  for (const speed of [2, 2, 2, 2, 5.5]) {
    actor.position.z += speed * .1;
    volumes.update(.1);
  }
  assert.equal(actor.hostagePose.frame, 2);
});
