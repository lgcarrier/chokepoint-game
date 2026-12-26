import assert from 'node:assert/strict';
import { closeSync, openSync, readFileSync, readSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createGearPreload, gearCandidates, gearViewKey, viewMiB } from '../engine/sprites/gear-preload.js';

const point = x => ({x, y:0, z:0});
function operator(team, weapon, extras = []) {
  return { team, weapon, inventory:['combat_knife',weapon,...extras], grenades:{}, ammo:{}, alive:true, position:point(0) };
}

test('gear follows purchases, drops, living operators, team and takeover without changing the match', () => {
  const human = {...operator('OPS','rh_45_covert'), human:true};
  const ally = operator('OPS','kestrel_m4');
  const other = operator('OPS','apex_338');
  const enemy = operator('MRC','kz_47',['volk_9x19']);
  const dead = {...operator('MRC','arden_saw249'), alive:false};
  const state = {players:[human,ally,other,enemy,dead], objective:{},
    drops:[{item:'m10_micro',position:point(18)}, {item:'kron_552',position:point(2)}]};
  const rounds = {human, state, mode:'defusal', lineup:{takeover:'off'}};
  const baseline = structuredClone(rounds);
  assert.deepEqual(gearCandidates(rounds), ['combat_knife','rh_45_covert','kron_552','m10_micro',
    'kestrel_m4','apex_338','kz_47','volk_9x19']);
  assert.deepEqual(rounds, baseline);
  human.grenades = {smoke_grenade:1,stun_grenade:0};
  human.inventory.push('kestrel_m4');
  human.team = 'MRC';
  assert.deepEqual(gearCandidates(rounds).slice(0,5), ['combat_knife','rh_45_covert','kestrel_m4','smoke_grenade','c4']);
  state.objective.planted = true;
  assert(!gearCandidates(rounds).includes('c4'));
  human.alive = false;
  assert.deepEqual(gearCandidates(rounds), []);
  human.team = 'OPS';
  rounds.lineup.takeover = 'auto';
  assert.equal(gearCandidates(rounds)[0], 'kestrel_m4');
  rounds.lineup.takeover = 'manual';
  rounds.watched = other;
  assert.equal(gearCandidates(rounds)[0], 'apex_338');
  rounds.human = null;
  assert.deepEqual(gearCandidates(rounds), []);
  assert.deepEqual(gearCandidates(undefined,true), ['combat_knife']);
});

test('view identity follows the local uniform, side and shield companion', () => {
  const assets = {viewKey:(...args) => args};
  const human = operator('OPS','ballistic_shield',['rh_45_covert']);
  human.ammo.rh_45_covert = {silenced:true};
  const skin = {skin:'gi_7',team:'OPS'};
  assert.deepEqual(gearViewKey(assets,skin,human,'ballistic_shield'), ['gi_7','ballistic_shield','OPS','rh_45_covert',true]);
  Object.assign(skin,{skin:'jackal_crew',team:'MRC'});
  assert.deepEqual(gearViewKey(assets,skin,human,'c4'), ['jackal_crew','c4','MRC']);
});

function fixture(options = {}) {
  const tasks = [], loaded = [], released = [], bytes = [];
  let candidates = [];
  const cache = createGearPreload({
    candidates:() => candidates, pinned:() => ['selected','defuse'],
    load:async (id,key) => { loaded.push(key); return {id,key}; },
    prefetch:async key => { bytes.push(key); },
    release:(key,atlas) => { assert.equal(atlas.key,key); released.push(key); },
    schedule:callback => tasks.push(callback),
    ...options,
  });
  function refresh(...ids) {
    candidates = ids.map(id => ({id,key:id}));
    cache.refresh();
  }
  async function drain() {
    while (tasks.length) await tasks.shift()();
  }
  return {cache,tasks,loaded,released,bytes,refresh,drain};
}

test('idle queue coalesces changes, caps decoded and compressed work and leaves live views alone', async () => {
  const {cache,tasks,loaded,released,bytes,refresh,drain} = fixture({limited:true});
  await cache.acquire('selected','selected');
  refresh('stale');
  const gear = ['combat_knife','combat_knife','frag_grenade','smoke_grenade','rh_45_covert','kz_47','apex_338'];
  refresh(...gear);
  assert.equal(tasks.length,1);
  await drain();
  refresh(...gear);
  await drain();
  assert.deepEqual(loaded, ['selected','combat_knife','frag_grenade','smoke_grenade']);
  assert.deepEqual(bytes, ['rh_45_covert','kz_47']);
  assert.deepEqual([...cache.views.keys()], ['selected']);
  await cache.acquire('combat_knife','combat_knife');
  assert.equal(loaded.length,4);
  refresh('combat_knife');
  await drain();
  assert.deepEqual(released, ['frag_grenade','smoke_grenade']);
  assert.deepEqual([...cache.views.keys()], ['selected','combat_knife']);
});

test('foreground equip joins an in-flight decode and retries exactly once if the speculative read fails', async () => {
  for (const fail of [true,false]) {
    const pending = Promise.withResolvers();
    let count = 0;
    const {cache,tasks,refresh} = fixture({load:async (id,key) => ++count === 1 ? pending.promise : {id,key}});
    refresh('combat_knife');
    const running = tasks.shift()();
    const equip = cache.acquire('combat_knife','combat_knife');
    assert.equal(equip, cache.acquire('combat_knife','combat_knife'));
    if (fail) pending.reject(new Error('temporary failure'));
    else pending.resolve({id:'combat_knife',key:'combat_knife'});
    await Promise.all([running,equip]);
    assert.equal(count, fail ? 2 : 1);
    assert(cache.views.has('combat_knife'));
  }
});

test('a replacement plan supersedes queued work, late completion after disposal is released', async () => {
  const first = Promise.withResolvers(), last = Promise.withResolvers();
  const loaded = [];
  const {cache,tasks,released,refresh} = fixture({load:(id,key) => {
    loaded.push(key);
    return loaded.length === 1 ? first.promise : last.promise;
  }});
  refresh('combat_knife','smoke_grenade');
  const inFlight = tasks.shift()();
  refresh('stun_grenade');
  assert.equal(tasks.length,0);
  first.resolve({key:'combat_knife'});
  await inFlight;
  const replacement = tasks.shift()();
  assert.deepEqual(loaded, ['combat_knife','stun_grenade']);
  cache.dispose();
  last.resolve({key:'stun_grenade'});
  await replacement;
  assert.deepEqual(released, ['combat_knife','stun_grenade']);
  assert.equal(cache.views.size,0);
});

test('selected view and defuse survive eviction of previously equipped weapons', async () => {
  const {cache,released} = fixture();
  for (const key of ['selected','defuse','old','recent','new']) await cache.acquire(key,key);
  assert.deepEqual(released, ['old']);
  assert.deepEqual([...cache.views.keys()], ['selected','defuse','recent','new']);
});

test('speculative decode estimates cover the RGBA dimensions of both shipped layers', () => {
  const root = fileURLToPath(new URL('../assets/vintage/', import.meta.url));
  const header = Buffer.alloc(30);
  function bytes(path) {
    const file = openSync(path,'r');
    try { readSync(file,header,0,30,0); } finally { closeSync(file); }
    assert.equal(header.toString('ascii',12,16),'VP8X',path);
    return 4*(header.readUIntLE(24,3)+1)*(header.readUIntLE(27,3)+1);
  }
  let count = 0;
  for (const file of readdirSync(root,{recursive:true})) {
    if (!file.endsWith('.json') || /^(roster|locomotion)\//.test(file)) continue;
    const meta = JSON.parse(readFileSync(join(root,file),'utf8'));
    if (!meta.gunLayer) continue;
    const path = join(root,dirname(file));
    const id = meta.image.startsWith('ballistic_shield_') ? 'ballistic_shield' : meta.image.slice(0,-5);
    assert(bytes(join(path,meta.image)) + bytes(join(path,meta.gunLayer)) <= viewMiB(id)*1024**2,file);
    count++;
  }
  assert(count > 250);
});
