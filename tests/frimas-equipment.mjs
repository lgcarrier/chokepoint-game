import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createGrenadeSimulation, createRoundEquipment } from '../engine/simulation/equipment.js';
import { createRoundHearing } from '../engine/simulation/hearing.js';

const { physics, map } = createFrimasWorld();
const goal = new Vector3(54, 6.15, 54);
function fixture() {
  const thrower = { id:'MRC-0', position:{x:43, y:5.5, z:54}, alive:true, team:'MRC',
    grenades:{frag_grenade:1, stun_grenade:1, smoke_grenade:1} };
  const deck = { id:'OPS-0', position:{x:54, y:5.5, z:54}, alive:true, team:'OPS', yaw:Math.PI / 2 };
  const crypt = { ...deck, id:'OPS-1', position:{...deck.position, y:-1.5} };
  const state = { players:[thrower, deck, crypt], phase:'live', elapsed:0 };
  const match = { state, getPlayer:id => state.players.find(p => p.id === id) };
  const sounds = [], bursts = [], hits = [];
  const ai = {
    control() {},
    observeSound(event) { sounds.push(event); },
    grenadeDetonated(owner, item, point) { bursts.push({owner, item, point}); },
  };
  const getAI = () => ai;
  const hearing = createRoundHearing({ match, map, physics, getAI, aimHeight:() => 1.22 });
  const equipment = createRoundEquipment({ match, physics, getAI, eyeHeight:() => 1.62, hearing,
    resolveDamage(actor, amount, owner, options) { hits.push({actor, amount, owner, options}); } });
  function ticks(count) {
    for (let i = 0; i < count; i++) {
      equipment.update(1/60);
      state.elapsed += 1/60;
    }
  }
  return { state, deck, crypt, thrower, hearing, sounds, equipment, ticks, bursts, hits };
}

test('Frimas HE follows the timed bounce path, checks cover and credits the owner', () => {
  const { state, deck, thrower, equipment, ticks, bursts, hits, sounds } = fixture();
  const toss = () => equipment.throwRoundGrenade('frag_grenade', thrower, goal);
  state.phase = 'freeze';
  assert.equal(toss(), false);
  assert.equal(thrower.grenades.frag_grenade, 1);
  state.phase = 'live';
  assert.equal(toss(), true);
  assert.equal(toss(), false);
  ticks(90);
  // The existing seconds-based fuse crosses zero on the step after 90 * 1/60.
  assert.equal(bursts.length, 0);
  assert.equal(equipment.projectiles[0].bounces, 8);
  ticks(1);
  assert.equal(equipment.projectiles.length, 0);
  assert.equal(bursts.length, 1);
  assert.equal(bursts[0].owner, thrower.id);
  assert.deepEqual(sounds.map(e => e.cue),
    ['grenade_pin', 'grenade_throw', ...Array(4).fill('grenade_bounce'), 'grenade_he']);
  assert.ok(sounds.every(e => e.sourceId === thrower.id && e.team === thrower.team));
  assert.deepEqual(hits.map(h => h.actor.id), [deck.id]);
  assert.ok(Math.abs(hits[0].amount - 59.72371) < .001);
  assert.equal(hits[0].owner, thrower.id);
  assert.equal(hits[0].options.type, 'frag_grenade');
});

test('A boardwalk flash blinds an exposed bot, never the bot below it', () => {
  const { deck, crypt, thrower, equipment, ticks, sounds } = fixture();
  assert.ok(equipment.throwRoundGrenade('stun_grenade', thrower, goal));
  ticks(91);
  assert.equal(sounds.at(-1).cue, 'flash');
  assert.ok(equipment.enemyBlinded(deck) && deck.blindedUntil > 10);
  assert.equal(equipment.enemyBlinded(crypt), false);
  ticks(60 * 15);
  assert.equal(equipment.enemyBlinded(deck), false);
  equipment.reset();
  assert.equal(deck.blindedUntil, 0);
});

test('Smoke blocks the deck sightline, clears at expiry and never survives a round reset', () => {
  const { thrower, equipment, ticks, sounds } = fixture();
  const from = new Vector3(53, 7, 54), to = new Vector3(58, 7, 54);
  assert.ok(equipment.throwRoundGrenade('smoke_grenade', thrower, goal));
  assert.equal(equipment.occludes(from, to), false);
  ticks(170);
  assert.equal(sounds.at(-1).cue, 'smoke_pop');
  assert.ok(equipment.occludes(from, to));
  assert.equal(equipment.occludes(from.clone().setY(0), to.clone().setY(0)), false);
  ticks(21 * 60);
  assert.equal(equipment.occludes(from, to), false);
  thrower.grenades.smoke_grenade++;
  assert.ok(equipment.throwRoundGrenade('smoke_grenade', thrower, goal));
  ticks(170);
  assert.ok(equipment.throwRoundGrenade('stun_grenade', thrower, goal));
  assert.equal(equipment.clouds.length, 1);
  assert.equal(equipment.projectiles.length, 1);
  equipment.reset();
  assert.equal(equipment.clouds.length + equipment.projectiles.length, 0);
});

test('Practice preview is silent and agrees with throws, prop motion and cleanup', () => {
  const events = [], views = [], removed = [], puffs = [];
  const sim = createGrenadeSimulation({
    physics, ownerBlind:() => false, surfaceAt:() => 'wood',
    event:(name, data) => events.push([name, data.id]),
    effects:{
      spawn:p => views.push(p.position.clone()),
      move:p => views.push(p.position.clone()),
      puff:c => puffs.push(c.canister.id),
      remove:p => removed.push(p.id),
    },
  });
  const origin = new Vector3(43, 6.85, 54), direction = goal.clone().sub(origin);
  const velocity = new Vector3(.1, 0, 0);
  const preview = sim.grenadeLaunch(origin, direction, velocity);
  const path = [preview.position.clone()];
  for (let i = 0; i < 90; i++) {
    sim.moveProjectile(preview, 1/60);
    path.push(preview.position.clone());
  }
  assert.ok(preview.bounces > 0);
  assert.deepEqual(events, []);
  assert.deepEqual(views, []);
  const smoke = sim.spawnGrenade('smoke_grenade', origin, direction, velocity);
  for (let i = 0; i < 90; i++) sim.update(1/60);
  assert.deepEqual(views, path);
  for (let i = 0; i < 30; i++) sim.update(1/60);
  assert.equal(sim.projectiles.length, 0);
  assert.deepEqual(removed, []);
  assert.ok(puffs.length > 1 && puffs.every(id => id === smoke.id));
  const next = sim.spawnGrenade('frag_grenade', origin, direction, velocity);
  sim.reset();
  sim.reset();
  assert.deepEqual(removed, [next.id, smoke.id]);
  assert.deepEqual(events.at(-1), ['smokeEnd', smoke.id]);
});

test('Hearing uses firing pose, suppression, active phase and surface-specific running steps', () => {
  const { state, deck, crypt, hearing, sounds } = fixture();
  state.phase = 'freeze';
  const shot = { type:'shot', player:deck.id, weapon:'kestrel_m4' };
  hearing.onEvent(shot);
  assert.equal(sounds.length, 0);
  state.phase = 'live';
  hearing.onEvent(shot);
  hearing.onEvent({ ...shot, silenced:true });
  assert.equal(sounds[0].position.y, deck.position.y + 1.22);
  assert.deepEqual(sounds.map(e => e.radius), [46, 18]);
  hearing.impact({ source:deck, point:crypt.position, surface:'stone' });
  assert.equal(sounds.at(-1).cue, 'impact');
  hearing.onEvent({ type:'reloadStage', player:deck.id, cue:'reload_bolt' });
  hearing.onEvent({ type:'damage', player:crypt.id, armorHit:true });
  assert.deepEqual(sounds.slice(-2).map(e => e.cue), ['reload_bolt', 'hit_armor']);
  deck.onGround = crypt.onGround = true;
  function run() {
    hearing.sampleFootsteps(1/60);
    for (let step = 0; step < 20; step++) {
      deck.position.x -= .1;
      crypt.position.x -= .1;
      hearing.sampleFootsteps(1/60);
    }
  }
  run();
  assert.deepEqual(sounds.filter(e => e.cue === 'step').map(e => [e.sourceId, e.radius]),
    [[deck.id, 26], [crypt.id, 28]]);
  hearing.reset();
  const count = sounds.length;
  deck.walking = crypt.crouching = true;
  run();
  assert.equal(sounds.length, count);
});
