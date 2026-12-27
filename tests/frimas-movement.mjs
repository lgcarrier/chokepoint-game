import assert from 'node:assert/strict';
import test from 'node:test';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';

const { physics, map } = createFrimasWorld();
const dt = 1 / 60;
const idle = { forward:0, right:0, jump:false, walk:false, crouch:false };
const near = (value, expected, epsilon = 1e-8) =>
  assert.ok(Math.abs(value - expected) <= epsilon, `${value} ≠ ${expected}`);

function setup(position = map.siteGoals.A, yaw = 0) {
  const match = CZ.createMatch({ config:MATCH_ROUND_CONFIG, map, mode:'defusal', seed:1 });
  match.state.phase = 'live';
  const actor = match.getPlayer('human');
  actor.position = { ...position };
  actor.yaw = yaw;
  const cues = [];
  const movement = createHumanMovement({ physics, match, onSound:cue => cues.push(cue) });
  movement.reset(actor);
  function step(input = {}, ticks = 1) {
    let moving;
    for (let i = 0; i < ticks; i++) moving = movement.move(actor, { ...idle, ...input }, dt);
    return moving;
  }
  return { match, movement, actor, step, cues };
}

test('Human controls use match yaw, cap diagonal speed and brake before an objective', () => {
  const { actor, step } = setup();
  assert.equal(step(), false);
  assert.equal(step({ forward:1 }), true);
  near(actor.vel.z, 34 * dt);
  near(actor.vel.x, 0);
  step({ forward:1, right:1 }, 20);
  near(actor.speed, 6.35);
  near(actor.vel.x, -6.35 / Math.SQRT2);
  near(actor.vel.z, 6.35 / Math.SQRT2);
  assert.equal(step(), true);
  near(actor.speed, 6.35 - 26 * dt);
  assert.equal(step({}, 15), false);
  actor.yaw = Math.PI / 2;
  step({ right:1 }, 15);
  near(actor.vel.x, 0);
  near(actor.vel.z, 6.35);
});

test('Walking, scope, grenades and raised shield use the equipped item speed', () => {
  const { actor, step } = setup();
  step({ forward:1, walk:true }, 12);
  assert.equal(actor.walking, true);
  near(actor.speed, 6.35 * .52);
  actor.weapon = 'apex_338';
  actor.scoped = true;
  step({ forward:1 }, 12);
  assert.equal(actor.walking, false);
  near(actor.speed, 3.81);
  actor.primedGrenade = { type:'smoke_grenade' };
  step({ forward:1 }, 12);
  near(actor.speed, 6.35);
  actor.primedGrenade = null;
  actor.weapon = 'ballistic_shield';
  actor.scoped = false;
  actor.ballisticShieldRaised = true;
  step({ forward:1 }, 12);
  near(actor.speed, 4.572);
});

test('A held jump rises once, falls under gravity and makes one landing cue', () => {
  const { actor, step, cues } = setup();
  const floor = actor.position.y;
  assert.equal(step({ jump:true }), true);
  near(actor.vel.y, CZ.movement.jumpImpulse - CZ.movement.gravity * dt);
  near(actor.position.y, floor + CZ.movement.jumpImpulse * dt - CZ.movement.gravity * dt * dt / 2);
  step({ jump:true }, 19);
  near(actor.position.y - floor, CZ.movement.jumpHeight, .001);
  assert.equal(step({ jump:true }, 40), false);
  assert.equal(actor.onGround, true);
  near(actor.position.y, floor);
  assert.equal(actor.health, 100);
  assert.deepEqual(cues.map(cue => cue.type), ['jump', 'land']);
  assert.equal(cues[1].surface, 'stone');
  step();
  step({ jump:true });
  assert.equal(actor.onGround, false);
});

test('Ground duck lowers eyes before resizing the hitbox and respects low ceilings', () => {
  const { actor, step, movement } = setup();
  near(movement.eyeHeight(actor), 1.68);
  step({ forward:1, crouch:true }, 12);
  assert.equal(actor.ducking, true);
  assert.equal(actor.crouching, false);
  near(actor.speed, 6.35 * .333);
  assert.ok(actor.crouchBlend > 0 && actor.crouchBlend < 1);
  near(movement.eyeHeight(actor), .762 + (1.68 - .762) * Math.exp(-11 * .2));
  near(actor.hitboxScale * CZ.standingHitHeight, CZ.movement.standHeight);
  step({ crouch:true }, 18);
  assert.equal(actor.crouching, true);
  near(actor.hitboxScale * CZ.standingHitHeight, 1.26);
  near(CZ.movement.crouchHeight, .9144);
  actor.position = { x:28.5, y:6.5, z:32 };
  step({}, 5);
  assert.equal(actor.crouching, true);
  actor.position = { ...map.siteGoals.A };
  step();
  assert.equal(actor.crouching, false);
});

test('Airborne duck tucks the feet and releasing restores the same arc', () => {
  const a = setup(), b = setup();
  for (const room of [a, b]) room.step({ jump:true }, 6);
  a.step({ crouch:true });
  b.step();
  near(a.actor.position.y - b.actor.position.y, CZ.movement.tuck);
  assert.equal(a.actor.crouching, true);
  a.step();
  b.step();
  near(a.actor.position.y, b.actor.position.y);
  near(a.actor.vel.y, b.actor.vel.y);
});

test('The MRC incline supports a three metre climb and an OPS wall blocks motion', () => {
  const ramp = setup(map.spawns.MRC[1], Math.PI);
  for (let i = 0; i < 65; i++) {
    ramp.step({ forward:1 });
    assert.equal(ramp.actor.onGround, true);
  }
  near(ramp.actor.position.y, -4);
  assert.equal(ramp.actor.groundSurface, 'stone');
  const wall = setup(map.spawns.OPS[0], Math.PI);
  assert.equal(wall.step({ forward:1 }, 60), true);
  near(wall.actor.position.z, 8.592, .001);
  near(wall.actor.speed, 0);
  assert.equal(wall.step(), false);
});

test('A seven metre fall uses impact speed, bypasses armor and damages once', () => {
  const { actor, match, step, cues } = setup({ ...map.siteGoals.A, y:13.5 });
  actor.armor = 100;
  step({}, 90);
  assert.equal(actor.onGround, true);
  near(actor.position.y, 6.5);
  near(actor.health, 100 - 26.348);
  assert.equal(actor.armor, 100);
  assert.deepEqual(match.state.events.filter(e => e.type === 'damage').map(e => e.cause), ['fall']);
  assert.equal(cues.length, 1);
  near(100 - actor.health, (cues[0].landingSpeed - 13) * 7);
});

test('Bot handoff preserves airborne velocity, stance and feet, then spawn clears all motion', () => {
  const { movement, actor, step } = setup({ ...map.siteGoals.A, y:6.6 });
  actor.onGround = false;
  actor.crouching = true;
  const before = { ...actor.position };
  const velocity = { x:3, y:-16, z:4 };
  movement.adopt(actor, velocity);
  assert.deepEqual(actor.position, before);
  assert.equal(actor.onGround, false);
  near(actor.speed, 5);
  near(actor.vel.y, -16);
  near(movement.eyeHeight(actor), .762);
  step({ crouch:true });
  assert.ok(actor.health < 100);
  assert.deepEqual(velocity, { x:3, y:-16, z:4 });
  movement.reset(actor);
  assert.equal(actor.onGround, true);
  assert.equal(actor.crouching, false);
  near(actor.vel.length(), 0);
  near(movement.eyeHeight(actor), 1.68);
});

test('Humans cannot run through each other, but can pass above a crypt occupant', () => {
  const { match, actor, movement, step } = setup();
  const other = match.alive('MRC')[0];
  other.human = true;
  other.position = { ...actor.position, z:31 };
  movement.reset(other);
  step({ forward:1 }, 60);
  near(other.position.z - actor.position.z, .58);
  near(actor.speed, 0);
  step({ right:1 }, 12);
  assert.ok(actor.position.x < other.position.x);
  actor.position = { x:54, y:5.5, z:54 };
  actor.yaw = Math.PI;
  other.position = { x:54, y:-1.5, z:53.4 };
  movement.reset(actor);
  step({ forward:1 }, 20);
  assert.ok(actor.position.z < other.position.z);
  near(actor.position.y, 5.5);
});

test('A wall slide preserves player clearance even when pushing diagonally into a corner', () => {
  const { match, actor, movement, step } = setup({ x:42, y:6, z:8.593 });
  const other = match.alive('MRC')[0];
  other.human = true;
  other.position = { x:43, y:6, z:9 };
  movement.reset(other);
  for (let i = 0; i < 60; i++) {
    step({ forward:-1, right:-1 });
    assert.ok(CZ.distance(actor.position, other.position) >= .58 - 1e-8);
    assert.ok(actor.position.z >= 8.591);
  }
  assert.ok(actor.position.x > 42.5);
});
