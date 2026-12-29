import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import { operatorFrame } from '../engine/sprites/operator-pose.js';

// Give each clip its own row range so diagnostics can be checked against
// the frame a real mesh received, independently of texture decoding.
function sheet(key) {
  const actions = {};
  let row = 0;
  function add(name, count, fps = 8) {
    actions[name] = {row, count, fps};
    row += count;
  }
  for (const name of ['idle','crouch','raised','raisedCrouch','hit','crouchHit']) add(name, 2);
  for (const name of ['walk','run','crouchWalk','raisedWalk','raisedRun','raisedCrouchWalk']) add(name, 8);
  for (const name of ['jump','crouchJump','raisedJump','raisedCrouchJump']) add(name, 4);
  for (const name of ['objectiveRaisedKneeling','objectiveOverheadKneeling']) add(name, 3);
  if (key === 'skin') add('death', 5);
  const attacks = key.includes('grenade') ? {prime:1, throw:2} :
    key.endsWith('knife') ? {fire:3} : key.endsWith('unarmed') ? {} : {fire:2, fireLeft:2, reload:3};
  for (const [name,count] of Object.entries(attacks)) {
    const suffix = name[0].toUpperCase() + name.slice(1);
    add(name, count);
    add('crouch' + suffix, count);
    for (const motion of ['walk','run','crouchWalk']) add(motion + suffix, count * 8);
    for (const motion of ['jump','crouchJump']) add(motion + suffix, count * 4);
  }
  return {key, frames:{actions, wholeBody:true, directions:8, worldWidth:2, worldHeight:2, footY:.98, crouchHeight:1.26}};
}

async function fixture(t, local = false, objective = {}) {
  const urls = {location:new URL('../chokepoint.html', import.meta.url), window:{}};
  if (objective.kind === 'defusal')
    urls.document = {createElement:() => ({getContext:() => new Proxy({}, {get:() => () => {}})})};
  for (const [key,value] of Object.entries(urls)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    globalThis[key] = value;
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  const { VintageAssets } = await import('../engine/sprites/atlas.js');
  const { createVintageActors } = await import('../engine/sprites/actors.js');
  const items = ['unarmed','combat_knife','kz_47','frag_grenade','moretti_twin_40',
    'rh_45_covert','rh_45_covert_suppressed','ballistic_shield'];
  const companions = ['rh_45_covert_suppressed','combat_knife'];
  const keys = ['skin', ...items.map(item => 'skin-' + item), ...companions.map(id => 'skin-ballistic_shield_' + id)];
  const atlases = Object.fromEntries(keys.map(key => [key, sheet(key)]));
  t.mock.method(VintageAssets, 'getRoster', async () => ({OPS:['skin'], heldItems:{skin:items},
    shieldCompanions:{skin:companions}}));
  t.mock.method(VintageAssets, 'loadRoster', async () => ({atlases}));
  t.mock.method(VintageAssets, 'createActorSurface', () => ({texture:new THREE.Texture()}));
  t.mock.method(VintageAssets, 'applyActorFrame', (mesh, atlas, row, column) => {
    mesh.userData.rendered = [atlas.key, row, column];
  });
  const player = {id:local ? 'human' : 'bot', human:local, team:'OPS', alive:true, onGround:true,
    position:{x:0,y:3,z:0}, yaw:0, weapon:'kz_47', ammo:{moretti_twin_40:{ammo:7}}};
  const state = {players:[player], objective, events:[], elapsed:0};
  const listeners = {};
  const G = {THREE, camera:new THREE.PerspectiveCamera(), scene:new THREE.Scene(),
    physics:{groundHeight:() => 3, raycast:() => null}, player, cpEquipment:{}, weapon:{},
    events:{on(key, fn) { listeners[key] = fn; return () => {}; }}};
  G.camera.position.z = 10;
  const actors = await createVintageActors(G, {match:{state}, localOnly:local});
  t.after(() => actors.dispose());
  const mesh = actors.root.children.find(node => node.userData.actorId === player.id);
  const pose = actors.diagnostics.poses[player.id];
  function check(clip, frame, dt = .02) {
    actors.update(dt);
    assert.equal(pose.clip, clip);
    assert.equal(mesh.scale.y, 2);
    assert.equal(mesh.position.y, player.position.y + .96);
    const entry = atlases[pose.atlas].frames.actions[clip];
    assert.equal(pose.row, entry.row + pose.frame);
    assert.ok(pose.frame >= 0 && pose.frame < entry.count);
    assert.deepEqual(mesh.userData.rendered, [pose.atlas, pose.row, pose.direction]);
    if (frame != null) assert.equal(pose.frame, frame);
  }
  const emit = type => state.events.push({type, player:player.id, weapon:player.weapon});
  return {G, actors, player, state, pose, check, emit, atlases, listeners};
}

test('All stride and airborne blocks contain each action stage at the corresponding foot phase', () => {
  for (const key of ['rifle','knife','grenade']) {
    const clips = sheet(key).frames.actions;
    for (const name of ['fire','fireLeft','prime','throw','reload']) {
      if (!clips[name]) continue;
      for (const motion of ['walk','run','crouchWalk','jump','crouchJump']) {
        const jump = /jump/i.test(motion), crouched = motion.startsWith('crouch');
        const size = jump ? 4 : 8;
        for (let stage=0; stage<clips[name].count; stage++) {
          for (let step=0; step<size; step++) {
            const rec = {age:stage/clips[name].fps, stride:{phase:step/size}};
            const pose = operatorFrame(rec, clips, name, jump ? 'idle' : motion, crouched, false, jump ? step : -1);
            assert.deepEqual(pose, {action:name, clip:motion+name[0].toUpperCase()+name.slice(1), frame:stage*size+step});
          }
        }
      }
    }
  }
});

test('A stride crosses weapon swaps and all eight views without replacing rear or left-hand fire', async t => {
  const {G, player, pose, check, emit} = await fixture(t);
  player.crouching = true;
  player.position.x = .24;
  check('crouchWalk', 1, .04);
  player.weapon = 'moretti_twin_40';
  player.position.x += .2;
  emit('shot');
  check('crouchWalkFireLeft', 2, .04);
  assert.equal(pose.action, 'fireLeft');
  for (let direction = 0; direction < 8; direction++) {
    const theta = direction * Math.PI / 4;
    G.camera.position.set(player.position.x + Math.sin(theta)*10, 1, Math.cos(theta)*10);
    check('crouchWalkFireLeft', 2, 0);
    assert.equal(pose.direction, direction);
    assert.equal(pose.atlas, 'skin-moretti_twin_40');
  }
  player.position.x += .2;
  check('crouchWalkFireLeft', 3, .1);
  check('crouchWalkFireLeft', 11, 0);
  player.crouching = false;
  player.walking = true;
  player.position.x += .02;
  check('walkFireLeft', 11);
  player.weapon = 'rh_45_covert';
  player.ammo.rh_45_covert = {silenced:true};
  emit('shot');
  player.walking = false;
  player.position.x += .56;
  check('runFire', 4, .08);
  assert.equal(pose.atlas, 'skin-rh_45_covert_suppressed');
});

test('Reload stage follows the magazine, while incomplete sheets fall back to the correct stance', async t => {
  const {player, pose, check, atlases} = await fixture(t);
  player.reload = {weapon:player.weapon, duration:3, remaining:2};
  player.crouching = true;
  player.position.x = .24;
  check('crouchWalkReload', 9, .05);
  delete atlases['skin-kz_47'].frames.actions.crouchWalkReload;
  player.reload.remaining = .4;
  check('crouchReload', 2);
  assert.equal(pose.action, 'reload');
  delete atlases['skin-kz_47'].frames.actions.crouchReload;
  check('crouchWalk', 1);
  assert.equal(pose.action, 'crouchWalk');
  player.crouching = false;
  check('reload', 2, .1);
  player.reload = null;
  check('idle', 0);
});

test('Bot and spectator grenades keep their item through the release, then return to the firearm', async t => {
  const {player, state, check, pose, emit} = await fixture(t);
  player.crouching = true;
  player.primedGrenade = {type:'frag_grenade'};
  check('crouchPrime', 0);
  player.primedGrenade = null;
  player.grenadeRecoveryUntil = .77;
  state.elapsed = .5;
  check('crouchThrow', 1);
  assert.equal(pose.item, 'frag_grenade');
  state.elapsed = .8;
  check('crouch', 0);
  assert.equal(pose.item, 'kz_47');
  emit('damage');
  check('crouchHit', 0);
  player.position.x = .24;
  player.networkEquipment = {item:'frag_grenade', clip:'hold'};
  check('crouchWalkPrime', 1, .05);
  player.networkEquipment = {item:'frag_grenade', clip:'throw', start:.2};
  check('crouchWalkThrow', 9);
});

test('Jump then tuck uses physical feet and vertical motion through recoil, fall and landing', async t => {
  const {player, check, pose, emit} = await fixture(t);
  player.onGround = false;
  player.position.y += .2;
  check('jump', 0, .05);
  player.crouching = true;
  player.position.y += CZ.movement.tuck + .03;
  check('crouchJump', 1, .05);
  emit('shot');
  check('crouchJumpFire', 1, .09);
  player.position.y -= .15;
  check('crouchJumpFire', 2, .05);
  check('crouchJumpFire', 6, 0);
  assert.equal(pose.action, 'fire');
  player.crouching = false;
  player.position.y -= CZ.movement.tuck;
  check('jumpFire', 6, .1);
  player.onGround = true;
  player.position.y = 3;
  check('jumpFire', 7);
  check('jump', 3);
  check('idle', null, .1);
});

test('A crouched shield can launch, land, lower and fire with the listed companion', async t => {
  const {G, player, check, pose, listeners} = await fixture(t, true);
  Object.assign(G.cpEquipment, {active:'ballistic_shield', ballisticShieldRaised:true,
    ballisticShieldCompanion:'rh_45_covert', ballisticShieldSuppressed:true});
  player.crouching = true;
  check('raisedCrouch');
  assert.equal(pose.atlas, 'skin-ballistic_shield_rh_45_covert_suppressed');
  player.onGround = false;
  player.vel = {y:6};
  check('raisedCrouchJump', 0);
  player.vel.y = 0;
  check('raisedCrouchJump', 1);
  player.crouching = false;
  player.vel.y = -4;
  check('raisedJump', 2);
  player.onGround = true;
  check('raisedJump', 3);
  G.cpEquipment.ballisticShieldRaised = false;
  listeners['equipment:ballisticShieldFire']();
  check('fire', 0, .1);
  G.cpEquipment.ballisticShieldCompanion = 'combat_knife';
  listeners['equipment:combat_knife']();
  check('fire', 0);
  assert.equal(pose.atlas, 'skin-ballistic_shield_combat_knife');
  G.cpEquipment.ballisticShieldCompanion = 'falcon_50';
  check('fire');
  assert.equal(pose.atlas, 'skin-ballistic_shield');
});

test('Damage uses the held item when available, falling back to base reactions and a terminal death frame', async t => {
  const {player, check, pose, emit, atlases} = await fixture(t);
  player.crouching = true;
  emit('damage');
  check('crouchHit', 0);
  assert.equal(pose.atlas, 'skin-kz_47');
  delete atlases['skin-kz_47'].frames.actions.crouchHit;
  emit('damage');
  check('crouchHit', 0);
  assert.equal(pose.atlas, 'skin');
  player.alive = false;
  for (let i=0; i<9; i++) check('death', null, .1);
  check('death', 4);
  assert.equal(pose.atlas, 'skin');
});

test('Loss of position discards the old shot and stride, while a spectator camera switch keeps time', async t => {
  const {actors, player, emit, check, pose} = await fixture(t);
  player.position.x = .32;
  emit('shot');
  check('runFire', 0, .04);
  const pos = player.position;
  player.position = null;
  for (let i=0; i<30; i++) actors.update(.1);
  assert.equal(pose.visible,false);
  player.position = pos;
  check('idle', 0, 0);
  assert.equal(pose.gait,'idle');
  emit('shot');
  check('fire', 0, .04);
  actors.update(.1, undefined, player.id);
  assert.equal(pose.visible,false);
  check('fire', 1, 0);
});

test('A hit leaves the shield raised at rest, during a crouched step and in the air', async t => {
  const {player, check, emit, pose} = await fixture(t);
  Object.assign(player, {weapon:'ballistic_shield', ballisticShieldRaised:true, ballisticShieldCompanion:'combat_knife'});
  emit('damage');
  check('raised', 0);
  player.crouching = true;
  player.position.x = .24;
  emit('damage');
  check('raisedCrouchWalk', 1, .04);
  player.onGround = false;
  player.position.y += .2;
  emit('damage');
  check('raisedCrouchJump', 0);
  assert.equal(pose.atlas, 'skin-ballistic_shield_combat_knife');
  player.ballisticShieldRaised = false;
  player.onGround = true;
  player.position.y = 3;
  check('crouchJump', 3);
  check('crouch', null, .1);
  emit('damage');
  check('crouchHit', 0);
});

test('Whole-body elevated defuse and overhead plant retain the authored height and empty hands', async t => {
  const objective = {kind:'defusal', actor:'bot', action:'defuse', stance:'kneeling', position:{x:1,y:4,z:0}};
  const {pose, check} = await fixture(t, false, objective);
  check('objectiveRaisedKneeling', 0);
  assert.equal(pose.action, 'defuse');
  assert.equal(pose.atlas, 'skin-unarmed');
  Object.assign(objective, {action:'plant', plantTarget:{position:{x:1,y:4.4,z:0}}});
  check('objectiveOverheadKneeling', 0);
  assert.equal(pose.action, 'plant');
  assert.equal(pose.item, 'c4');
  assert.equal(pose.atlas, 'skin-unarmed');
});

test('Eight views and camera redraws hold the sampled pose across a network weapon swap', async t => {
  const { operatorRow } = await import('../engine/simulation/operator-frames.js');
  const {G, player, pose, check, emit} = await fixture(t);
  player.networkHuman = true;
  player.operatorRow = operatorRow('moretti_twin_40', 'crouchWalkFireLeft', 13);
  player.weapon = 'combat_knife';
  player.crouching = false;
  emit('damage');
  for (let i=0; i<8; i++) {
    G.camera.position.set(5*Math.sin(i*Math.PI/4),4,5*Math.cos(i*Math.PI/4));
    check('crouchWalkFireLeft',13,.2);
    assert.equal(pose.direction,i);
    assert.equal(pose.item,'moretti_twin_40');
    assert.equal(pose.atlas,'skin-moretti_twin_40');
    assert.equal(pose.stance,'kneeling');
    assert.equal(pose.gait,'crouchWalk');
    assert.equal(pose.action,'fireLeft');
  }
  player.operatorRow = operatorRow('ballistic_shield_rh_45_covert_suppressed','raisedCrouchJump',1);
  check('raisedCrouchJump',1);
  assert.equal(pose.item,'ballistic_shield');
  assert.equal(pose.atlas,'skin-ballistic_shield_rh_45_covert_suppressed');
});

test('Combat selects a stable base frame and level plane even with cached motion and pole sheets', async t => {
  const { operatorRow } = await import('../engine/simulation/operator-frames.js');
  const {G, player, pose, check, state, atlases} = await fixture(t);
  const atlas = atlases['skin-kz_47'];
  Object.assign(atlas, {motionReady:true,actorImage:'skin-kz_47.webp'});
  Object.assign(atlas.frames, {poles:['top','bottom'],supplement:'kz_47.motion.json'});
  atlases['skin-kz_47.top'] = sheet('skin-kz_47.top');
  atlases['skin-kz_47.bottom'] = sheet('skin-kz_47.bottom');
  G.matchRounds = {human:{}};
  player.operatorRow = operatorRow('kz_47','crouchWalkReload',19);
  for (const phase of ['freeze','live','planted']) {
    state.phase = phase;
    for (const y of [-10,16]) {
      G.camera.position.set(0,y,.1);
      check('crouchReload',2);
      assert.equal(pose.elevation,'level');
    }
  }
  state.phase='roundEnd';
  G.camera.position.set(0,4,5);
  check('crouchWalkReload',19);
});
