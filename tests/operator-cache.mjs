import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/buy.js';

// Count actual image decodes through the same loader used by the match and
// network gear. The small synthetic roster also exercises aliased base sheets.
async function fixture(t) {
  const roster = {OPS:['patrol','guard','scout','leader'], MRC:[], aliases:{}, heldItems:{},
    shieldCompanions:{patrol:['combat_knife']}};
  for (const skin of roster.OPS) {
    roster.aliases[skin] = 'roster/' + skin + '-unarmed';
    roster.heldItems[skin] = ['unarmed','rh_45_covert','kz_47','kestrel_m4','combat_knife','apex_338','ballistic_shield'];
  }
  const counts = new Map(), pending = new Map();
  const count = key => counts.get(key) || 0;
  async function decode(key) {
    counts.set(key, count(key) + 1);
    if (pending.has(key)) await pending.get(key).promise;
    return {width:256, height:256};
  }
  function metadata(path) {
    if (path.endsWith('/roster.json')) return roster;
    const key = path.split('/').at(-1).slice(0,-5);
    if (path.includes('/locomotion/')) return {image:key+'.webp', frames:{}};
    const idle = {row:0,count:1,fps:1};
    const grid = {wholeBody:true, cellWidth:128, cellHeight:128, columns:8, directions:8,
      worldWidth:2, worldHeight:2, footY:.98, actions:{idle,walk:idle,death:idle}};
    // Only the item sheets carry attack clips. Base aliases are unarmed.
    if (!key.endsWith('-unarmed')) {
      grid.actions.fire = key.endsWith('combat_knife') ? {row:1,count:3,fps:9} : {row:1,count:2,fps:12};
      grid.actions.reload = {row:4,count:3,fps:3.3};
    }
    const frames = Array(7*8).fill([[0,0,16,16],0,0,8,8]);
    const locomotion = key.startsWith('legacy-') ? {legs:'locomotion/legs', upper:'locomotion/top_'+key} : null;
    return {image:key+'.webp', grid, frames, locomotion};
  }
  const globals = {
    location:new URL('../chokepoint.html', import.meta.url),
    window:{createImageBitmap:decode}, createImageBitmap:decode,
    fetch:async url => ({ok:true, json:async () => metadata(url.pathname),
      blob:async () => url.pathname.split('/').at(-1).slice(0,-5)}),
    document:{createElement:() => ({getContext:() => ({clearRect() {}, drawImage() {}})})},
  };
  for (const [key,value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key] = value;
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const {VintageAssets, createVintageAssets} = await import('../engine/sprites/atlas.js');
  const assets = createVintageAssets();
  for (const name of ['getRoster','loadRoster','loadHeldActor','retainHeldActor','releaseHeldActor'])
    t.mock.method(VintageAssets, name, assets[name]);
  const {createVintageActors} = await import('../engine/sprites/actors.js');
  async function scene(weapon = 'rh_45_covert') {
    const player = {id:'bot', team:'OPS', alive:true, weapon, position:{x:0,y:0,z:0}, yaw:0};
    const match = {state:{players:[player],objective:{},events:[]}};
    const G = {THREE, scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
    G.camera.position.z = 10;
    const actors = await createVintageActors(G,{match});
    t.after(actors.dispose);
    const pose = actors.diagnostics.poses.bot;
    async function equip(weapon) {
      player.weapon = weapon;
      actors.update(.01);
      await settle();
      actors.update(.01);
      assert.equal(actors.diagnostics.poses.bot.atlas,'patrol-'+weapon);
      assert.deepEqual(actors.diagnostics.errors,[]);
    }
    return {actors, player, pose, equip, match};
  }
  return {assets, scene, count, pending, load:key => assets.loadHeldActor(THREE,key)};
}

test('Opening aliases share one decode and unused starting pistols leave the match cache', async t => {
  const {assets, scene, load, count} = await fixture(t);
  const {atlases} = await assets.loadRoster(THREE,false,true);
  assert.equal(atlases.patrol, atlases['patrol-unarmed']);
  assert.equal(await load('patrol'), atlases.patrol);
  const {actors, pose} = await scene();
  assert.equal(pose.atlas, 'patrol-rh_45_covert');
  assert.equal(count('patrol'), 0);
  assert.equal(count('patrol-unarmed'), 1);
  assert.equal(count('patrol-rh_45_covert'), 1);
  assert.equal(actors.diagnostics.assets.length, 9);
  assert.equal(actors.diagnostics.assets.includes('guard-rh_45_covert'),false);
  await load('guard-rh_45_covert');
  assert.equal(count('guard-rh_45_covert'), 2);
});

test('The match keeps visible equipment, swaps back instantly and re-decodes evicted items', async t => {
  const {scene, count} = await fixture(t);
  const {actors, player, pose, equip, match} = await scene();
  await equip('kz_47');
  await equip('combat_knife');
  player.weapon = 'rh_45_covert';
  actors.update(.01);
  assert.equal(pose.atlas, 'patrol-rh_45_covert');
  assert.equal(count('patrol-rh_45_covert'), 1);
  player.weapon = 'kz_47';
  actors.update(.01);
  assert.equal(pose.atlas, 'patrol-kz_47');
  assert.equal(count('patrol-kz_47'), 1);
  await equip('apex_338');
  await equip('kestrel_m4');
  await equip('rh_45_covert');
  await equip('kz_47');
  assert.equal(count('patrol-kz_47'), 2);
  assert.equal(actors.diagnostics.assets.length, 9);
  player.weapon = 'combat_knife';
  actors.update(.01,match,player.id);
  assert.equal(actors.diagnostics.assets.length, 8);
  assert.equal(count('patrol-combat_knife'),1);
  actors.reset();
  await equip('combat_knife');
  assert.equal(count('patrol-combat_knife'),2);
});

test('A reselected pending sheet joins its decode and a failure retries only upon re-equip', async t => {
  const {scene, pending, count} = await fixture(t);
  const {actors, player, pose, equip} = await scene();
  const key = 'patrol-kz_47';
  const gate = Promise.withResolvers();
  pending.set(key,gate);
  for (const weapon of ['kz_47','combat_knife','kz_47']) {
    player.weapon = weapon;
    actors.update(.01);
    await settle();
  }
  gate.reject(Error('decode failed'));
  await settle();
  pending.delete(key);
  for (let i=0;i<8;i++) actors.update(.01);
  await settle();
  assert.equal(pose.atlas,'patrol-unarmed');
  assert.equal(count(key),1);
  assert.deepEqual(actors.diagnostics.errors.splice(0),['decode failed']);
  await equip('combat_knife');
  await equip('kz_47');
  assert.equal(count(key),2);
});

test('An event during decode resumes at its current stage or expires without replay', async t => {
  const {scene, pending} = await fixture(t);
  const {actors, player, pose, match} = await scene();
  async function delayed(weapon, type, delay, clip, frame) {
    const gate = Promise.withResolvers();
    const key = 'patrol-'+weapon+(weapon === 'ballistic_shield' ? '_combat_knife' : '');
    pending.set(key,gate);
    player.weapon = weapon;
    match.state.events.push({type,player:player.id,weapon});
    for (const dt of delay) actors.update(dt);
    await settle();
    assert.equal(pose.atlas,'patrol-unarmed');
    assert.equal(pose.action,'idle');
    gate.resolve();
    await settle();
    actors.update(0);
    assert.equal(pose.atlas,key);
    assert.equal(pose.clip,clip,key);
    assert.equal(pose.frame,frame,key);
  }
  await delayed('kz_47','shot',[.016],'fire',0);
  await delayed('kestrel_m4','shot',[.1,.1],'idle',0);
  await delayed('combat_knife','shot',[.1,.1,.05],'fire',2);
  player.ballisticShieldCompanion = 'combat_knife';
  await delayed('ballistic_shield','shot',[.1,.1,.05],'fire',2);
  await delayed('apex_338','reload',[.1,.1,.1,.1],'reload',1);
});

test('Shared sheets survive observation and are released by the last renderer', async t => {
  const {scene, load, count} = await fixture(t);
  const a = await scene('kz_47'), b = await scene('kz_47');
  await a.equip('kz_47');
  await b.equip('kz_47');
  const shared = await load('patrol-kz_47');
  a.actors.dispose();
  async function warm() {
    for (const id of ['apex_338','kestrel_m4','combat_knife']) await load('patrol-'+id);
  }
  await warm();
  assert.equal(await load('patrol-kz_47'),shared);
  assert.equal(count('patrol-kz_47'),1);
  b.actors.dispose();
  await warm();
  assert.notEqual(await load('patrol-kz_47'),shared);
  assert.equal(count('patrol-kz_47'),2);
});

test('Late loads do not revive a previous loadout or a disposed scene', async t => {
  const {scene, pending, load, count} = await fixture(t);
  const {actors, player, pose, equip} = await scene();
  for (const [id, dispose] of [['kz_47',false],['combat_knife',true]]) {
    const key = 'patrol-'+id;
    const gate = Promise.withResolvers();
    pending.set(key, gate);
    player.weapon = id;
    actors.update(.01);
    actors.update(.01);
    await settle();
    assert.equal(pose.atlas, 'patrol-unarmed');
    assert.equal(count(key),1);
    if (dispose) actors.dispose();
    else await equip('rh_45_covert');
    gate.resolve();
    await settle();
    assert.equal(actors.diagnostics.assets.includes(key),false);
    await load('patrol-apex_338');
    await load('patrol-kestrel_m4');
    await load(key);
    assert.equal(count(key),2);
  }
});

test('Legacy upper sheets follow item eviction while the shared stride stays decoded', async t => {
  const {load, count} = await fixture(t);
  for (const id of ['a','b','c','a']) await load('legacy-'+id);
  assert.equal(count('legs'),1);
  assert.equal(count('top_legacy-a'),2);
});
