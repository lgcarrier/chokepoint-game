import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import '../engine/rules/vip.js';

const point = z => ({x:0,y:0,z});

async function fixture(t,match) {
  const globals = {location:new URL('../chokepoint.html', import.meta.url), window:{}};
  for (const [key,value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key] = value;
    t.after(() => {
      if (before) Object.defineProperty(globalThis,key,before);
      else delete globalThis[key];
    });
  }
  const { VintageAssets } = await import('../engine/sprites/atlas.js');
  const { createVintageActors } = await import('../engine/sprites/actors.js');
  const read = name => JSON.parse(readFileSync(new URL('../assets/vintage/'+name+'.json',import.meta.url)));
  const sheet = name => {
    const {grid,frames} = read('roster/'+name);
    return {frames:grid, vintageCells:frames};
  };
  const pending = Promise.withResolvers();
  const atlases = {hostageA:sheet('hostageA'), old_joe:sheet('old_joe'), vip:sheet('vip')};
  t.mock.method(VintageAssets, 'getRoster', async () => read('roster'));
  t.mock.method(VintageAssets, 'loadRoster', async () => ({atlases}));
  t.mock.method(VintageAssets, 'loadVintageNPC', () => pending.promise);
  t.mock.method(VintageAssets, 'createActorSurface', () => ({
    canvas:{width:256, height:256}, texture:new THREE.Texture(), draw() {},
  }));
  const extra = {id:'extra', skin:'old_joe', position:point(2), health:100};
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 10;
  const G = {THREE,camera,scene:new THREE.Scene(),level:{vintageNPCs:[extra]},
    physics:{groundHeight:()=>0,raycast:()=>null}};
  const actors = await createVintageActors(G,{match});
  t.after(()=>actors.dispose());
  const volumes = CZ.createRoundHitVolumes(THREE,()=>match);
  volumes.reset();
  const first = () => volumes.raycast(camera.position.clone().setY(1.2),new THREE.Vector3(0,0,-1));
  return {actors, volumes, first, pending, sheet};
}

test('Hostage collision identity tracks the visible reserve until the seeded skin loads', async t => {
  const match = {initialSeed:7, state:{players:[],events:[],round:1},
    hooks:{hostageRoster:{cast:{theme:['bubba']},placed:['old_joe']}},
    map:{hostages:[point(0)]}, config:{hostageHealth:100,mp_maxrounds:1}};
  CZ.modeFactories.hostage(match);
  const [hostage] = match.state.objective.hostages;
  assert.equal(hostage.skin,'bubba');
  assert.ok(!match.hostagePool.includes('old_joe'));
  const {actors,first,pending,sheet} = await fixture(t,match);
  const poses = actors.diagnostics.poses;
  assert.equal(actors.diagnostics.hostageSkins[0],'bubba');
  assert.equal(hostage.skin,'hostageA');
  assert.equal(hostage.yaw,0);
  assert.equal(poses[hostage.id].skin,'hostageA');
  assert.equal(poses[hostage.id].direction,0);
  assert.equal(first().actor,hostage);
  pending.resolve(sheet('bubba'));
  await pending.promise;
  hostage.yaw = Math.PI/2;
  actors.update(.016);
  assert.equal(poses[hostage.id].direction,6);
  assert.equal(hostage.skin,'bubba');
  assert.equal(poses[hostage.id].skin,hostage.skin);
  assert.equal(poses.extra.skin,'old_joe');
  hostage.rescued = true;
  assert.equal(first(),null);
});

test('Simulation and drawing share a single rescue clock through steps, hits and camera redraws', async t => {
  const match={initialSeed:7, state:{players:[],events:[],round:1},
    map:{hostages:[point(0)]}, config:{hostageHealth:100,mp_maxrounds:1}};
  CZ.modeFactories.hostage(match);
  const [h]=match.state.objective.hostages;
  const {actors,volumes}=await fixture(t,match);
  const drawn=actors.diagnostics.poses[h.id];
  function check(dt,mode,frame) {
    volumes.update(dt);
    actors.update(dt);
    actors.update(0);
    assert.deepEqual([drawn.action,drawn.frame],[mode,frame]);
    if (h.health>0) assert.deepEqual([h.hostagePose.mode,h.hostagePose.frame],[mode,frame]);
  }
  check(0,'idle',0);
  check(1/2.4,'idle',1);
  h.leader='OPS-0';
  check(.01,'follow',0);
  check(1/2.4,'follow',1);
  for (let frame=0;frame<4;frame++) {
    h.position.x+=.3;
    check(1/6,'walk',frame);
  }
  h.health-=10;
  check(.01,'hit',0);
  check(.125,'hit',1);
  h.health-=10;
  check(.01,'hit',0);
  check(.25,'follow',0);
  h.health=0;
  check(.01,'death',0);
  assert.equal(h.hostagePose,null);
});

test('A VIP companion keeps the VIP silhouette despite sharing the hostage target list', async t => {
  const match = {state:{players:[],events:[],round:1}, map:{vipSpawn:point(0),exits:{}},
    config:{health:100},alive:()=>[],getPlayer:()=>null};
  CZ.modeFactories.vip(match);
  const {vip} = match.state.objective;
  const {actors,first} = await fixture(t,match);
  assert.equal(vip.skin,'vip');
  assert.equal(actors.diagnostics.poses[vip.id].skin,vip.skin);
  assert.equal(first().actor,vip);
  vip.rescued = true;
  assert.equal(first(),null);
});
