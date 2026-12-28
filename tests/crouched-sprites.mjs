import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import { hitBounds } from '../engine/simulation/hit-volumes.js';
import { size } from './sprite-size.js';
import '../engine/rules/buy.js';

async function fixture(t, objective = {}, extraSheets = []) {
  // Use the actual atlas crops, tile dimensions and Three.js geometry.
  // Texture decoding and canvas drawing do not affect the sprite bounds.
  const globals = {
    location:new URL('../chokepoint.html', import.meta.url),
    window:{}, Image:class { async decode() { Object.assign(this,size(fileURLToPath(this.src))); } },
    // The defusal renderer draws a satchel once during scene setup.
    document:{createElement:() => ({getContext:() => new Proxy({}, {get:() => () => {}})})},
    fetch:async url => ({ok:true, json:async () => JSON.parse(readFileSync(url, 'utf8'))}),
  };
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    globalThis[key] = value;
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
  }
  const { VintageAssets } = await import('../engine/sprites/atlas.js');
  const { createVintageActors } = await import('../engine/sprites/actors.js');
  const T = {...THREE, TextureLoader:class {
    async loadAsync(url) { return new THREE.Texture(size(fileURLToPath(url))); }
  }};
  const skin = (await VintageAssets.getRoster()).OPS[0], atlases = {};
  for (const key of [skin, skin+'-kz_47', skin+'-frag_grenade', skin+'-ballistic_shield', ...extraSheets])
    atlases[key] = await VintageAssets.loadHeldActor(T, key);
  t.mock.method(VintageAssets, 'loadRoster', async () => ({atlases}));
  t.mock.method(VintageAssets, 'createActorSurface', () => ({
    canvas:{width:256, height:256}, texture:new T.Texture(), draw() {},
  }));
  const player = {id:'OPS-0', team:'OPS', alive:true, crouching:true, crouchBlend:0,
    position:{x:0, y:3, z:0}, yaw:0, weapon:'kz_47'};
  const state = {players:[player], objective, events:[]};
  const camera = new T.PerspectiveCamera();
  camera.position.z = 10;
  const actors = await createVintageActors({THREE:T, camera, scene:new T.Scene(),
    physics:{groundHeight:() => 3, raycast:() => null}}, {match:{state}});
  t.after(() => actors.dispose());
  const pose = actors.diagnostics.poses[player.id];
  const mesh = actors.root.children.find(node => node.userData.actorId === player.id);
  const height = index => mesh.position.y + mesh.scale.y * mesh.geometry.attributes.position.getY(index) - player.position.y;
  return {actors, state, player, pose, height, atlases, mesh};
}

function checkGround(height, crouched) {
  // The turned rear boot adds one more native pixel of tread below the foot line.
  const floor = height(2);
  assert.ok(floor > (crouched ? -.041 : -.03) && floor < .03,'feet '+floor);
}

test('Crouched operators keep their crown and feet aligned through actions, walking and recovery', async t => {
  const {actors, state, player, pose, height, atlases} = await fixture(t);
  function check() {
    actors.update(.02);
    assert.equal(pose.stance, player.crouching ? 'kneeling' : 'standing');
    assert.ok(Math.abs(height(0) - hitBounds(player).top) < .05, pose.action+' crown '+height(0));
    checkGround(height,player.crouching);
  }
  check();
  for (const [type, action] of [['shot','fire'], ['reload','reload'], ['damage','hit']]) {
    state.events.push({type, player:player.id, weapon:player.weapon});
    check();
    assert.equal(pose.action, action);
  }
  player.networkHuman = true;
  for (const clip of ['prime','throw']) {
    player.networkEquipment = {item:'frag_grenade', clip};
    check();
    assert.equal(pose.action, clip);
  }
  player.networkEquipment = null;
  for (const weapon of ['kz_47','ballistic_shield']) {
    player.weapon = weapon;
    player.ballisticShieldRaised = weapon === 'ballistic_shield';
    const frames = new Set();
    for (let i=0; i<40; i++) {
      player.position.x += .04;
      check();
      assert.equal(pose.gait, 'crouchWalk');
      // The last stage of an impact can overlap the first few steps.
      // Count foot phases independently of the action stage.
      const clip = atlases[pose.atlas].frames.actions[pose.clip];
      const stride = clip.strideCount ?? clip.count;
      assert.equal(stride,8);
      frames.add(pose.frame % stride);
    }
    assert.equal(frames.size, 8);
    assert.equal(pose.action, player.ballisticShieldRaised ? 'raisedCrouchWalk' : 'crouchWalk');
  }
  actors.update(.1);
  Object.assign(player, {networkHuman:false, crouching:false, crouchBlend:.9});
  check();
});

test('Jump and crouch jump tuck, compress on ground contact and recover to the same stance', async t => {
  const {actors, player, pose, height} = await fixture(t);
  for (const crouching of [false,true]) {
    const clip = crouching ? 'crouchJump' : 'jump';
    Object.assign(player,{crouching,onGround:true,vel:{y:0}});
    actors.update(.1);
    const rest = height(0);
    checkGround(height,crouching);
    const lift = [];
    for (const [stage,speed] of [4,0,-4,0].entries()) {
      player.vel.y = speed;
      player.onGround = stage===3;
      player.position.y = [3.2,3.6,3.2,3][stage];
      actors.update(.02);
      assert.equal(pose.clip,clip);
      assert.equal(pose.frame,stage);
      lift.push(height(2));
    }
    assert.ok(lift[1]>lift[0] && lift[1]>lift[2] && lift[1]>(crouching ? .06 : .14),clip+' tuck '+lift);
    assert.ok(Math.abs(lift[3])<.01,clip+' landing '+lift[3]);
    assert.ok(height(0)<rest-.035,clip+' landing compression');
    actors.update(.1);
    assert.equal(pose.clip,crouching?'crouch':'idle');
    assert.equal(height(0),rest);
    checkGround(height,crouching);
  }
});

test('Elevated defuses align the helmet while overhead plants allow hands above the head', async t => {
  const objective = {kind:'defusal', action:'defuse', actor:'OPS-0', position:{x:-1,y:3.9,z:0}};
  const {actors, player, pose, height, atlases, mesh} = await fixture(t, objective,
    ['sonder_9','sonder_9-unarmed','sonder_9-defusal_kit','cold_front','cold_front-unarmed']);
  Object.assign(player, {networkHuman:true, skin:'sonder_9'});
  for (const hasDefusalKit of [true,false]) {
    player.hasDefusalKit = hasDefusalKit;
    for (const stance of ['kneeling','standing']) {
      objective.stance = stance;
      player.crouching = stance === 'kneeling';
      actors.update(.02);
      assert.equal(pose.action, 'defuse');
      assert.equal(pose.atlas, hasDefusalKit ? 'sonder_9-defusal_kit' : 'sonder_9-unarmed');
      assert.ok(Math.abs(height(0) - hitBounds(player).top) < .03, stance+' helmet '+height(0));
      checkGround(height,player.crouching);
    }
  }
  Object.assign(player, {team:'MRC', skin:'cold_front', crouching:true});
  Object.assign(objective, {action:'plant', stance:'kneeling', plantTarget:{position:{x:-1,y:4.3,z:0}}});
  actors.update(.02);
  assert.equal(pose.action, 'plant');
  const {frames, satchelAnchors} = atlases[pose.atlas];
  const [, crown] = satchelAnchors[pose.row * frames.columns + pose.direction];
  const helmet = mesh.position.y + (.5 - crown/frames.cellHeight) * mesh.scale.y - player.position.y;
  assert.ok(Math.abs(helmet - hitBounds(player).top) < .03);
  assert.ok(height(0) > helmet + .15);
});
