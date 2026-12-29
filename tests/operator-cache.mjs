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
    roster.heldItems[skin] = ['unarmed','rh_45_covert','falcon_50','kz_47','kestrel_m4','combat_knife','apex_338','ballistic_shield','frag_grenade'];
  }
  const counts = new Map(), pending = new Map(), transfers = new Map(), requests = [];
  const count = key => counts.get(key) || 0;
  async function decode(key) {
    counts.set(key, count(key) + 1);
    if (pending.has(key)) await pending.get(key).promise;
    return {width:256, height:256};
  }
  function metadata(path) {
    if (path.endsWith('/roster.json')) return roster;
    const key = path.split('/').at(-1).slice(0,-5);
    if (key.endsWith('.motion')) return {image:key+'.webp',baseCount:1,cells:[]};
    if (path.includes('/locomotion/')) return {image:key+'.webp', frames:{}};
    const idle = {row:0,count:1,fps:1};
    const reach = {row:1,count:2,fps:3};
    const grid = {wholeBody:true, cellWidth:192, cellHeight:128, columns:8, directions:8,
      poles:['top','bottom'], supplement:key+'.motion.json',
      worldWidth:3.375, worldHeight:2.25, footY:.92, actions:{idle,walk:idle,death:idle,
        objectiveRaisedStanding:reach,objectiveRaisedKneeling:reach}};
    // Only the item sheets carry attack clips. Base aliases are unarmed.
    if (!key.endsWith('-unarmed')) {
      grid.actions.fire = key.endsWith('combat_knife') ? {row:1,count:3,fps:9} : {row:1,count:2,fps:12};
      grid.actions.reload = {row:4,count:3,fps:3.3};
      grid.actions.walkReload = {row:7,count:24,fps:12,strideCount:8};
    }
    const frames = Array(31*8).fill([[0,0,16,16],0,0,8,8]);
    const locomotion = key.startsWith('legacy-') ? {legs:'locomotion/legs', upper:'locomotion/top_'+key} : null;
    return {image:key+'.webp', grid, frames, locomotion};
  }
  const globals = {
    location:new URL('../chokepoint.html', import.meta.url),
    window:{createImageBitmap:decode}, createImageBitmap:decode,
    fetch:async (url, {signal} = {}) => {
      requests.push(url.pathname);
      const transfer = transfers.get(url.pathname.split('/').at(-1));
      if (transfer) {
        transfer.signal = signal;
        signal?.addEventListener('abort', () => transfer.reject(signal.reason), {once:true});
        await transfer.promise;
      }
      return {ok:true, json:async () => metadata(url.pathname),
        blob:async () => url.pathname.split('/').at(-1).slice(0,-5)};
    },
    document:{createElement:() => ({getContext:() => ({clearRect() {}, drawImage() {}})})},
  };
  for (const [key,value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key] = value;
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const {VintageAssets, createVintageAssets} = await import('../engine/sprites/atlas.js');
  const assets = createVintageAssets();
  for (const name of ['getRoster','loadRoster','loadHeldActor','retainHeldActor','releaseHeldActor',
      'retainMotion','releaseMotion','cancelMotion'])
    t.mock.method(VintageAssets, name, assets[name]);
  const {createVintageActors} = await import('../engine/sprites/actors.js');
  async function scene(weapon = 'rh_45_covert', inventory) {
    const player = {id:'bot', team:'OPS', alive:true, weapon, position:{x:0,y:0,z:0}, yaw:0};
    const match = {state:{players:[player],objective:{},events:[]}};
    const G = {THREE, scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
    G.camera.position.z = 10;
    if (inventory) {
      Object.assign(player,{inventory,walking:true});
      Object.assign(match.state,{round:1,phase:'freeze',elapsed:0});
      G.game = {state:'playing'};
      G.matchRounds = {human:{alive:true}};
      G.vintageAssets = {createWorldProp:() => ({
        root:{children:[{isSprite:true,material:{map:new THREE.Texture()},scale:{x:.13,y:.15}}]},
        ready:Promise.resolve(),dispose(){},
      })};
    }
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
    return {G, actors, player, pose, equip, match, camera:G.camera};
  }
  return {assets, scene, count, pending, transfers, requests, load:key => assets.loadHeldActor(THREE,key)};
}

test('Solo prepares carried firearms before play and never streams a pose during combat', async t => {
  const {scene, count, pending, requests} = await fixture(t);
  const gate = Promise.withResolvers();
  pending.set('patrol-falcon_50',gate);
  const {actors, player, pose, match, camera} = await scene('kz_47',['kz_47','combat_knife','falcon_50']);
  const mesh = actors.root.children.find(node => node.userData.actorId === player.id);
  let ready = false;
  const prep = actors.prepareRound().then(() => ready=true);
  await settle();
  assert.equal(ready,false);
  assert.equal(count('patrol-combat_knife'),0);
  gate.resolve();
  await prep;
  assert.equal(pose.atlas,'patrol-kz_47');
  const start = requests.length;
  match.state.phase = 'live';
  player.reload = {weapon:player.weapon,duration:1,remaining:.6};
  player.position.x = .15;
  actors.update(.05);
  assert.equal(pose.clip,'walkReload');
  for (const y of [8,-8]) {
    camera.position.set(player.position.x,y,0);
    actors.update(.05);
    assert.equal(pose.elevation,'level');
    assert(mesh.rotation.x * y < 0);
  }
  camera.position.set(player.position.x,1,5);
  player.reload = null;
  player.primedGrenade = {type:'frag_grenade'};
  actors.update(.1);
  await settle();
  actors.update(.1);
  assert.equal(pose.heldProp,'frag_grenade');
  assert.equal(pose.action,'prime');
  assert.equal(pose.clip,'objectiveRaisedStanding');
  assert(Math.abs(mesh.children[0].position.x + 7/192) < 1e-8);
  player.crouching = true;
  actors.update(.1);
  assert.equal(pose.clip,'objectiveRaisedKneeling');
  player.primedGrenade = null;
  player.grenadeRecoveryUntil = .7;
  actors.update(.05);
  assert.equal(pose.action,'throw');
  assert.equal(pose.heldProp,null);
  match.state.elapsed = 1;
  match.state.phase = 'planted';
  player.crouching = false;
  for (const weapon of ['falcon_50','apex_338','combat_knife','kz_47']) {
    player.weapon = weapon;
    actors.update(.1);
    await settle();
    actors.update(0);
    if (weapon === 'kz_47' || weapon === 'falcon_50') assert.equal(pose.atlas,'patrol-'+weapon);
    else assert.equal(pose.heldProp,weapon);
  }
  assert.deepEqual(requests.slice(start),[]);
  assert.deepEqual(actors.diagnostics.errors,[]);
  match.state.round++;
  match.state.phase = 'freeze';
  player.weapon = 'rh_45_covert';
  player.inventory = [player.weapon];
  actors.reset();
  await actors.prepareRound();
  assert(!actors.diagnostics.assets.includes('patrol-falcon_50'));
  assert(!actors.diagnostics.assets.includes('patrol-kz_47'));
});

test('A failed Solo load uses a resident prop until the next round retries it', async t => {
  const {scene, pending, count} = await fixture(t);
  const gate = Promise.withResolvers(), key = 'patrol-kz_47';
  pending.set(key,gate);
  const {actors, pose, match} = await scene('kz_47',['kz_47','rh_45_covert']);
  const prep = actors.prepareRound();
  await settle();
  gate.reject(Error('decode failed'));
  assert.equal(await prep,false);
  pending.delete(key);
  match.state.phase = 'live';
  actors.update(.1);
  await settle();
  actors.update(.1);
  assert.equal(pose.heldProp,'kz_47');
  assert.equal(count(key),1);
  assert.deepEqual(actors.diagnostics.errors,['decode failed']);
  match.state.round++;
  match.state.phase = 'freeze';
  actors.reset();
  await actors.prepareRound();
  assert.equal(count(key),2);
  assert.equal(actors.diagnostics.poses.bot.atlas,key);
});

test('A failed freeze can retry and upload its small operator surface before play', async t => {
  const {scene, pending, count} = await fixture(t);
  const key = 'patrol-kz_47', gate = Promise.withResolvers();
  pending.set(key, gate);
  const {actors, pose, G} = await scene('kz_47',['kz_47','rh_45_covert']);
  const prep = actors.prepareRound();
  await settle();
  gate.reject(Error('temporary error'));
  assert.equal(await prep,false);
  pending.delete(key);
  const textures = [];
  G.renderer = {initTexture(texture) { textures.push(texture); }};
  assert.equal(await actors.prepareRound(), true);
  assert.equal(count(key), 2);
  assert.equal(pose.atlas, key);
  assert.equal(textures.length, 1);
  assert(textures[0].isCanvasTexture);
  assert.equal(textures[0].image.width, 256);
});

test('A decode finishing after the deadline cannot replace the fallback in combat', async t => {
  const {scene, pending, requests} = await fixture(t);
  const key = 'patrol-kz_47', gate = Promise.withResolvers();
  pending.set(key, gate);
  const {actors, match, pose, G} = await scene('kz_47',['kz_47']);
  G.cp = {firearms:['kz_47']};
  const prep = actors.prepareRound();
  await settle();
  const start = requests.length;
  match.state.phase = 'live';
  actors.update(.016);
  assert.equal(pose.heldProp, 'kz_47');
  gate.resolve();
  assert.equal(await prep, false);
  actors.update(.016);
  assert.equal(pose.atlas, 'patrol-unarmed');
  assert.equal(pose.heldProp, 'kz_47');
  assert(!actors.diagnostics.assets.includes(key));
  assert.deepEqual(requests.slice(start), []);
});

for (const network of [false,true]) test((network ? 'Network' : 'Solo') +
    ' cancels slow results-screen transfers at spawn and seals the prepared roster', async t => {
  const {scene, transfers, requests, count} = await fixture(t);
  const {actors, player, match, G, camera} = await scene('kz_47',['kz_47']);
  const prepare = () => actors.prepareRound(network ? match.state : undefined);
  if (network) G.matchRounds = {snapshotCues() {}};
  assert(await prepare());
  match.state.phase = 'live';
  actors.update(.016);
  match.state.phase = 'roundEnd';
  for (const file of ['patrol-kz_47.motion.webp','patrol-kz_47.top.json','patrol-combat_knife.webp'])
    transfers.set(file, Promise.withResolvers());
  player.reload = {weapon:player.weapon,duration:1,remaining:.6};
  player.position.x += .15;
  actors.update(.05);
  await settle();
  assert.equal(actors.diagnostics.poses.bot.clip,'walkReload');
  camera.position.set(player.position.x,8,0);
  actors.update(.05);
  player.reload = null;
  player.weapon = 'combat_knife';
  actors.update(.05);
  await settle();
  for (const [file,transfer] of transfers) assert.equal(transfer.signal?.aborted,false,file);
  player.weapon = 'kz_47';
  Object.assign(match.state,{phase:'freeze',round:2});
  actors.reset();
  const ready = prepare();
  for (const [file,transfer] of transfers) assert.equal(transfer.signal.aborted,true,file);
  assert(await ready);
  for (const key of ['patrol-kz_47.motion','patrol-kz_47.top','patrol-combat_knife']) assert.equal(count(key),0);
  const start = requests.length;
  actors.update(.016);
  camera.position.set(player.position.x,1,5);
  player.reload = {weapon:player.weapon,duration:1,remaining:.6};
  player.position.x += .15;
  actors.update(.05);
  assert.equal(actors.diagnostics.poses.bot.clip,'walkReload');
  player.reload = null;
  player.weapon = 'combat_knife';
  actors.update(.016);
  assert.equal(actors.diagnostics.poses.bot.heldProp,'combat_knife');
  match.state.phase = 'live';
  actors.update(.016);
  await settle();
  assert.deepEqual(requests.slice(start),[]);
  assert.deepEqual(actors.diagnostics.errors,[]);
});

test('Freeze joins irreversible results-screen bitmap decodes and preserves completed motion detail', async t => {
  const {scene, pending, count, load} = await fixture(t);
  const {actors, player, match} = await scene('kz_47',['kz_47']);
  assert(await actors.prepareRound());
  const motion = Promise.withResolvers(), knife = Promise.withResolvers();
  pending.set('patrol-kz_47.motion', motion);
  pending.set('patrol-combat_knife', knife);
  match.state.phase = 'roundEnd';
  player.reload = {weapon:player.weapon,duration:1,remaining:.6};
  player.position.x += .15;
  actors.update(.05);
  await settle();
  player.weapon = 'combat_knife';
  player.reload = null;
  actors.update(.016);
  await settle();
  assert.equal(count('patrol-kz_47.motion'), 1);
  assert.equal(count('patrol-combat_knife'), 1);
  player.weapon = 'kz_47';
  Object.assign(match.state,{phase:'freeze',round:2});
  actors.reset();
  let ready;
  const prep = actors.prepareRound().then(result => ready = result);
  await settle();
  assert.equal(ready,undefined);
  knife.resolve();
  await settle();
  assert.equal(ready,undefined);
  motion.resolve();
  assert(await prep);
  assert.equal((await load('patrol-kz_47')).motionReady,true);
  assert.equal(actors.diagnostics.poses.bot.atlas,'patrol-kz_47');
  assert(!actors.diagnostics.assets.includes('patrol-combat_knife'));
  assert.deepEqual(actors.diagnostics.errors,[]);
});

test('Network preparation uses only disclosed loadouts, preserves chosen skins and follows late buys', async t => {
  const {scene, pending, count, requests} = await fixture(t);
  const {actors, player, match, G} = await scene('rh_45_covert',['apex_338']);
  G.matchRounds = {snapshotCues() {}};
  G.cp = {firearms:['kz_47','apex_338','falcon_50']};
  Object.assign(player,{networkHuman:true,skin:'guard'});
  const enemy = {...player,id:'enemy',skin:'scout',position:null,weapon:null};
  match.state.players.push(enemy);
  actors.reset();
  const snapshot = {round:1,phase:'freeze',players:[
    {id:player.id,weapon:player.weapon,alive:true},
    {id:enemy.id,alive:true,hidden:true},
  ]};
  assert.equal(await actors.prepareRound(snapshot),true);
  assert.equal(player.skin,'guard');
  assert.equal(count('guard-apex_338'),0);
  assert.equal(count('scout-apex_338'),0);
  const gate = Promise.withResolvers();
  pending.set('guard-kz_47',gate);
  player.weapon = snapshot.players[0].weapon = 'kz_47';
  actors.update(.016,match,player.id);
  const old = actors.prepareRound(snapshot);
  await settle();
  player.weapon = snapshot.players[0].weapon = 'falcon_50';
  snapshot.players[0].inventory = [player.weapon,'rh_45_covert','combat_knife'];
  snapshot.players[0].grenades = {frag_grenade:1};
  actors.update(.016,match,player.id);
  let ready;
  const current = actors.prepareRound(snapshot).then(result => ready = result);
  await settle();
  assert.equal(ready,undefined, 'A superseded bitmap is already decoding');
  gate.resolve();
  assert.equal(await current,true);
  assert.equal(actors.diagnostics.poses.bot.visible,false);
  for (const id of ['falcon_50','rh_45_covert','combat_knife','frag_grenade'])
    assert(actors.diagnostics.assets.includes('guard-'+id));
  assert.equal(await old,false);
  assert(!actors.diagnostics.assets.includes('guard-kz_47'));
  const start = requests.length;
  match.state.phase = 'live';
  Object.assign(enemy,{position:{x:0,y:0,z:0},weapon:'apex_338'});
  actors.update(.016);
  assert.equal(actors.diagnostics.poses.enemy.heldProp,'apex_338');
  assert.equal(actors.diagnostics.poses.bot.atlas,'guard-falcon_50');
  await settle();
  assert.deepEqual(requests.slice(start),[]);
  assert.deepEqual(actors.diagnostics.errors,[]);
});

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
