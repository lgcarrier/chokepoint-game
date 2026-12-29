import assert from 'node:assert/strict';
import { closeSync, openSync, readFileSync, readSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { carriedGear, createGearPreload, friendlyDropItems, gearCandidates, gearViewKey, spectatorViews, viewMiB } from '../engine/sprites/gear-preload.js';
import { roundViewBudget } from '../engine/sprites/view-cache.js';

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
  assert.deepEqual(gearCandidates(rounds), ['combat_knife','rh_45_covert','frag_grenade','stun_grenade','smoke_grenade','kron_552','m10_micro',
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
  assert.deepEqual(gearCandidates(undefined,true), ['combat_knife','c4','frag_grenade','stun_grenade','smoke_grenade']);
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

test('the required gear set includes stowed guns, owned grenades and the side objective', () => {
  const player = operator('OPS','kestrel_m4',['rh_45_covert']);
  player.grenades = {frag_grenade:0, smoke_grenade:1, stun_grenade:2};
  const owned = ['kestrel_m4','combat_knife','rh_45_covert','stun_grenade','smoke_grenade'];
  assert.deepEqual(carriedGear(player,player,{kind:'defusal'}), [...owned,'defuse']);
  assert.deepEqual(carriedGear(player,player,{kind:'hostage'}), owned);
  player.team = 'MRC';
  assert.deepEqual(carriedGear(player,player,{kind:'defusal'}), [...owned,'c4']);
  assert.deepEqual(carriedGear(player,player,{kind:'defusal',planted:true}), owned);
});

test('Solo death camera and bot takeover use the right sleeves for stowed gear and objective actions', () => {
  const human = {...operator('OPS','rh_45_covert'),human:true,skin:'gi_7'};
  const ally = {...operator('OPS','bauer_recon',['kron_p28']),skin:'navtac',grenades:{smoke_grenade:1}};
  const rival = {...operator('MRC','kz_47'),skin:'cold_front'};
  const players = [human,ally,{...ally},{...ally,skin:'sonder_9',alive:false},rival];
  const original = structuredClone(players);
  const assets = {viewKey:(skin,id)=>skin+'/'+id};
  const options = {objective:{kind:'defusal'}};
  const keys = () => spectatorViews(assets,players,human,options).map(v=>v.key).sort();
  const items = ['bauer_recon','combat_knife','kron_p28','smoke_grenade','defuse'];
  assert.deepEqual(keys(),items.map(id=>'navtac/'+id).sort());
  options.takeoverSkin = () => human.skin;
  assert.deepEqual(keys(),items.flatMap(id=>['navtac/'+id,'gi_7/'+id]).sort());
  assert.deepEqual(players,original);
  assert.deepEqual(spectatorViews(assets,players,null,options),[]);
});

test('spawn replacements prepare local and teammate sleeves, excluding rival and abandoned drops', () => {
  const owner = {...operator('MRC','kz_47'),id:'human',human:true};
  const ally = {...operator('MRC','arden_r90'),id:'ally',skin:'free_rifles'};
  const players = [owner,ally,{id:'enemy',alive:true,team:'OPS'}];
  const drops = [{owner:'human',item:'apex_338'},{owner:'ally',item:'falcon_50'},
    {owner:'ally',item:'apex_338'},{owner:'enemy',item:'bauer_recon'},{owner:null,item:'kron_552'}];
  const teamDropItems = friendlyDropItems(players,owner,drops);
  assert.deepEqual(teamDropItems,['apex_338','falcon_50']);
  const assets = {viewKey:(skin,id)=>skin+'/'+id};
  const views = spectatorViews(assets,players,owner,{localSkin:'red_cell',teamDropItems});
  for (const id of teamDropItems)
    assert.deepEqual(views.filter(v=>v.id===id).map(v=>v.key),['red_cell/'+id,'free_rifles/'+id]);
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

test('required decoding bypasses speculative limits, waits for equipped guns and ignores speculative downloads', async () => {
  const owned = ['rh_45_covert','apex_338','combat_knife','smoke_grenade','c4'];
  const entries = owned.map(id => ({id,key:id}));
  const selected = Promise.withResolvers(), optional = Promise.withResolvers(), decoded = [];
  const {cache,tasks,refresh,released} = fixture({limited:true, pinned:() => owned,
    load:async (id,key) => {decoded.push(key);return id === 'apex_338' ? selected.promise : {key};},
    prefetch:() => optional.promise,
  });
  refresh('moretti_twin_40');
  const running = tasks.shift()();
  const equip = cache.acquire('apex_338','apex_338');
  let done = false;
  const prepared = cache.requireViews(entries).then(ready => {done=true;return ready;});
  await Promise.resolve();
  assert.equal(done,false);
  selected.resolve({key:'apex_338'});
  assert(await prepared);
  assert.equal(decoded.length,owned.length);
  assert.deepEqual(new Set(decoded),new Set(owned));
  assert.equal(cache.acquire('apex_338','apex_338'),await equip);
  assert.equal(cache.acquire('rh_45_covert','rh_45_covert').key,'rh_45_covert');
  optional.resolve();
  await running;
  assert.deepEqual(released,[]);
  owned.length = 0;
  assert(await cache.requireViews([]));
  assert.equal(cache.views.size,2);
  assert.equal(released.length,3);
});

test('failed required views stay unready until retried and cannot claim readiness after disposal', async () => {
  let failed = false;
  const late = Promise.withResolvers();
  const {cache} = fixture({load:async (id,key) => {
    if (id === 'late') return late.promise;
    if (!failed) {failed=true;throw Error('bad decode');}
    return {key};
  }});
  const kit = [{id:'combat_knife',key:'selected'}];
  assert.equal(await cache.requireViews(kit),false);
  assert(await cache.requireViews(kit));
  const pending = cache.requireViews([{id:'late',key:'late'}]);
  cache.dispose();
  late.resolve({key:'late'});
  assert.equal(await pending,false);
});

test('a superseded set stops issuing HD decodes and the new roster releases retired views', async () => {
  const gate = Promise.withResolvers(), seen = [];
  let keys = ['one','two','three','four','five'];
  const {cache,released} = fixture({limited:true,pinned:()=>keys,load:async (id,key) => {
    seen.push(key);
    await gate.promise;
    return {key};
  }});
  const prepare = () => cache.requireViews(keys.map(id=>({id,key:id})));
  const first = prepare(), joined = prepare();
  assert.deepEqual(seen,['one','two']);
  keys = ['two','six'];
  const next = prepare();
  gate.resolve();
  assert.equal(await first,false);
  assert.equal(await joined,false);
  assert(await next);
  assert.deepEqual(seen,['one','two','six']);
  cache.releaseUnused();
  assert.deepEqual(released,['one']);
  assert.deepEqual([...cache.views.keys()].sort(),keys.sort());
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

test('deployment joins current equip and the final pre-round plan, including compressed pickups', async () => {
  const selected = Promise.withResolvers(), first = Promise.withResolvers();
  const {cache,tasks,refresh,drain,released,bytes} = fixture({
    limited:true, load:(id,key) => key === 'selected' ? selected.promise : key === 'combat_knife' ? first.promise : Promise.resolve({id,key}),
  });
  const equip = cache.acquire('selected','selected');
  refresh('combat_knife');
  const running = tasks.shift()();
  // A full-size view exceeds the Low budget. Verify a wait for a pending
  // equip even when the remainder of the queue has already drained.
  let ready = false;
  const prepared = cache.prepare().then(() => { ready = true; });
  refresh('smoke_grenade','rh_45_covert');
  first.resolve({key:'combat_knife'});
  await running;
  await drain();
  assert.equal(ready,false);
  assert.deepEqual(bytes,['rh_45_covert']);
  assert.deepEqual(released,['combat_knife']);
  selected.resolve({key:'selected'});
  await Promise.all([prepared,equip]);
  assert.equal(ready,true);
  assert.equal(cache.acquire('smoke_grenade','smoke_grenade').key,'smoke_grenade');
});

test('no queued decode or download starts after the round goes live', async () => {
  let freeze = true;
  const {cache,tasks,refresh,drain,loaded,bytes} = fixture({canStart:() => freeze});
  refresh('combat_knife','stun_grenade','rh_45_covert');
  const prepared = cache.prepare();
  await tasks.shift()();
  freeze = false;
  await drain();
  await prepared;
  assert.deepEqual(loaded,['combat_knife']);
  assert.deepEqual(bytes,[]);
  // A real equip is still allowed. No input is held for a later round.
  assert.equal((await cache.acquire('stun_grenade','stun_grenade')).key,'stun_grenade');
  freeze = true;
  const next = cache.prepare();
  await drain();
  await next;
  assert.deepEqual(loaded,['combat_knife','stun_grenade']);
  assert.deepEqual(bytes,['rh_45_covert']);
});

test('a late transfer is cancelled at deployment without cancelling a foreground equip', async () => {
  const {cache,tasks,refresh,bytes} = fixture({
    load:(id,key,signal) => signal ? new Promise((_,reject) => {
      signal.addEventListener('abort',() => reject(signal.reason),{once:true});
    }) : Promise.resolve({key}),
  });
  refresh('combat_knife','rh_45_covert');
  const prepared = cache.prepare();
  const running = tasks.shift()();
  const equip = cache.acquire('combat_knife','combat_knife');
  cache.cancelPreparation();
  await Promise.all([prepared,running]);
  assert.equal((await equip).key,'combat_knife');
  assert.deepEqual(bytes,[]);
  assert.equal(tasks.length,0);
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

test('the compressed round budget fits the largest carried kit and plausible pickups in each uniform', () => {
  const root = fileURLToPath(new URL('../assets/vintage/', import.meta.url));
  const sleeves = {c_squadron:'original',free_rifles:'A',gi_7:'B',jackal_crew:'C',
    cold_front:'cold_front',sonder_9:'sonder_9',navtac:'navtac',red_cell:'red_cell',vip:'vip'};
  for (const [skin,arms] of Object.entries(sleeves)) {
    const weapons = [], standard = new Set();
    let equipment = statSync(join(root,'c4-brick/world.webp')).size;
    for (const dir of [skin,'smg-shotguns/'+arms,'pistols/'+arms,'equipment/'+skin]) {
      const base = join(root,dir);
      for (const file of readdirSync(base).filter(name => name.endsWith('.json'))) {
        if (file === 'defuse.json') continue; // Original inspector-only training kit.
        const sheet = JSON.parse(readFileSync(join(base,file),'utf8'));
        const paths = [sheet.image,sheet.gunLayer].filter(Boolean).map(path => join(base,path));
        if (!file.startsWith('ballistic_shield')) for (const path of paths) standard.add(path);
        const bytes = paths.reduce((n,path) => n + statSync(path).size,0);
        if (dir.startsWith('equipment/') && !file.startsWith('ballistic_shield')) equipment += bytes;
        else weapons.push(bytes);
      }
    }
    assert.equal(standard.size,60); // 24 firearms and six equipment views, each in two layers.
    assert([...standard].reduce((n,path) => n + statSync(path).size,0) < roundViewBudget(false),
      skin+' exceeds the full first-person preload budget');
    weapons.sort((a,b) => b-a);
    for (const limited of [true,false]) {
      // Carried primary and secondary, plus the largest possible prefetch set.
      const bytes = weapons.slice(0,2+(limited ? 5 : 8)).reduce((a,b) => a+b,equipment);
      assert(bytes < roundViewBudget(limited), skin+' exceeds the compressed view budget');
    }
  }
});
