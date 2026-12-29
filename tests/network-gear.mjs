import assert from 'node:assert/strict';
import test from 'node:test';
import { createNetworkGear } from '../engine/sprites/network-gear.js';

function stub(t, name, value) {
  const old = Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,value});
  t.after(() => {
    if (old) Object.defineProperty(globalThis,name,old);
    else delete globalThis[name];
  });
}

function fixture(t, options, overrides) {
  const idle = [], decoded = [], prefetched = [], released = [], held = [];
  stub(t,'requestIdleCallback',task => idle.push(task));
  const gear = createNetworkGear({},{
    viewKey:(skin,id) => skin+'/'+id,
    loadView:async (T,id,key) => { decoded.push(key); return {key}; },
    prefetchView:async key => { prefetched.push(key); },
    releaseView:key => released.push(key),
    getRoster:async () => ({heldItems:{gi_7:['combat_knife','frag_grenade','smoke_grenade']}}),
    loadHeldActor:async (T,key) => { held.push(key); },
    ...overrides,
  },options);
  t.after(gear.dispose);
  async function drain() {
    while (idle.length) {
      assert.equal(idle.length,1);
      await idle.shift()();
    }
  }
  return {gear, idle, drain, decoded, prefetched, released, held};
}

function packet() {
  return {status:'playing',objective:{kind:'defusal'},drops:[],players:[
    {id:'OPS-0',team:'OPS',alive:true,weapon:'rh_45_covert',inventory:['rh_45_covert','combat_knife'],grenades:{}},
  ]};
}

test('network death camera draws every authorized teammate switch from the freeze cache', async t => {
  const {gear,decoded,idle} = fixture(t,{limited:true,skinFor:id=>id==='OPS-1'?'navtac':undefined});
  const state = {...packet(),phase:'freeze',round:14}, [local] = state.players;
  const ally = {id:'OPS-1',team:'OPS',alive:true,human:true,weapon:'bauer_recon',
    inventory:['apex_338'], observation:{inventory:['kz_47']},
    spectatorItems:['bauer_recon','kron_p28','combat_knife','smoke_grenade','defuse']};
  state.players.push(ally,
    {...ally,id:'MRC-0',team:'MRC',skin:'cold_front',weapon:'kz_47'},
    {...ally,id:'OPS-2',hidden:true,weapon:'moretti_twin_40'},
    {...ally,id:'OPS-3',alive:false,weapon:'arden_saw249'});
  gear.update(state,local.id);
  assert(await gear.prepare());
  ally.spectatorItems.push('frag_grenade');
  gear.update(state,local.id);
  assert(await gear.prepare());
  const keys = ally.spectatorItems.map(id=>'navtac/'+id);
  assert.deepEqual(decoded,['gi_7/rh_45_covert','gi_7/combat_knife','gi_7/defuse',...keys]);
  const count = decoded.length;
  local.alive = false;
  delete ally.spectatorItems;
  state.phase='live';
  gear.update(state,local.id,ally.id);
  for (const key of keys) {
    const view = gear.preparedView(key);
    assert.equal(view.key,key);
    assert.equal(await gear.acquire(key.split('/')[1],key),view);
  }
  assert.equal(decoded.length,count);
  assert.equal(idle.length,0);
  gear.update({...packet(),phase:'freeze',round:15},local.id);
  assert(await gear.prepare());
  for (const key of keys) assert.equal(gear.preparedView(key),undefined);
});

test('a teammate can recover a discarded rifle and switch to a discarded pistol without a live load', async t => {
  const {gear,decoded} = fixture(t);
  const state = {...packet(),phase:'freeze',round:14,teamDropItems:['apex_338']};
  const ally = {id:'OPS-2',skin:'navtac',team:'OPS',alive:true,weapon:'arden_r90',spectatorItems:['arden_r90']};
  state.players.push(ally);
  gear.update(state,'OPS-0');
  assert(await gear.prepare());
  state.teamDropItems.push('falcon_50');
  gear.update(state,'OPS-0');
  assert(await gear.prepare());
  const loads = decoded.length;
  state.players[0].alive = false;
  delete state.teamDropItems;
  state.phase='live';
  for (const id of ['apex_338','falcon_50']) {
    ally.weapon = id;
    gear.update(state,'OPS-0',ally.id);
    for (const key of ['gi_7/'+id,'navtac/'+id]) {
      const view = gear.preparedView(key);
      assert.equal(view.key,key);
      assert.equal(await gear.acquire(id,key),view);
    }
  }
  assert.equal(decoded.length,loads);
});

test('older hosts can prepare disclosed teammates using held weapon and economy only', async t => {
  const {gear,decoded} = fixture(t);
  const state = {...packet(),phase:'freeze',round:1};
  state.players.push({id:'OPS-1',team:'OPS',alive:true,weapon:'combat_knife',skin:'navtac',
    economy:{primary:'bauer_recon'},inventory:['moretti_twin_40']});
  gear.update(state,'OPS-0');
  assert(await gear.prepare());
  assert.deepEqual(decoded.slice(3),['navtac/combat_knife','navtac/bauer_recon']);
});

test('freeze warms the complete local kit including the no-kit defuse, independent of guesses and Data Saver', async t => {
  stub(t,'navigator',{connection:{saveData:true}});
  const {gear,decoded,prefetched,held,idle} = fixture(t,{limited:true,skinFor:()=>'sonder_9'});
  const state = {...packet(),phase:'freeze',round:2}, [local] = state.players;
  local.inventory.push('apex_338');
  local.grenades = {frag_grenade:1,smoke_grenade:0,stun_grenade:2};
  state.players.push({id:'MRC-0',team:'MRC',alive:true,hidden:true,weapon:'kz_47',inventory:['moretti_twin_40']});
  state.drops.push({item:'arden_r90'});
  gear.update(state,local.id);
  assert(await gear.prepare());
  const kit = ['rh_45_covert','combat_knife','apex_338','frag_grenade','stun_grenade','defuse'];
  assert.deepEqual(decoded,kit.map(id=>'sonder_9/'+id));
  assert.deepEqual([...prefetched,...held,...idle],[]);
  for (const weapon of kit) await gear.acquire(weapon,'sonder_9/'+weapon);
  assert.equal(decoded.length,kit.length);
  gear.update({...state,phase:'live'},local.id);
  gear.update({...state,phase:'planted'},local.id);
  assert.equal(await gear.prepare(),false);
  assert.equal(idle.length,0);
});

test('new purchases and halftime replace the readiness check, ordinary packet ticks keep it intact', async t => {
  const delayed = Promise.withResolvers(), started = [];
  const {gear} = fixture(t,{},{
    loadView:async (T,id,key) => {
      started.push(key);
      return id === 'rh_45_covert' ? delayed.promise : {key};
    },
  });
  const state = {...packet(),phase:'freeze',round:2}, [local] = state.players;
  gear.update(state,local.id);
  const initial = gear.prepare();
  local.inventory.push('kestrel_m4');
  gear.update(state,local.id);
  const bought = gear.prepare();
  local.weapon='kestrel_m4';
  gear.update({...state,tick:3},local.id);
  delayed.resolve({key:'gi_7/rh_45_covert'});
  assert.equal(await initial,false);
  assert.equal(await bought,true);
  assert.equal(started.filter(key=>key.endsWith('/rh_45_covert')).length,1);
  local.team='MRC';
  local.inventory=['combat_knife','volk_9x19'];
  local.weapon='volk_9x19';
  gear.update({...state,round:16},local.id);
  assert(await gear.prepare());
  assert.deepEqual(started.slice(-3),['jackal_crew/volk_9x19','jackal_crew/combat_knife','jackal_crew/c4']);
});

test('network readiness retries failed local views, rejects hidden seats and never starts speculative work in combat', async t => {
  let first = true;
  const {gear,idle,drain,prefetched,held} = fixture(t,{},{
    loadView:async (T,id,key) => {
      if (first) {first = false;throw Error('unavailable');}
      return {key};
    },
  });
  const state = {...packet(),phase:'freeze',round:2}, [local] = state.players;
  gear.update(state,local.id);
  assert.equal(await gear.prepare(),false);
  assert(await gear.prepare());
  state.phase='live';
  local.inventory.push('apex_338');
  gear.update(state,local.id);
  assert.equal(idle.length,0);
  state.phase='roundEnd';
  gear.update(state,local.id);
  assert.equal(idle.length,1);
  local.hidden=true;
  state.phase='freeze';
  gear.update(state,local.id);
  assert.equal(await gear.prepare(),false);
  await drain();
  assert.deepEqual([...prefetched,...held],[]);
  gear.update(state,null);
  assert(await gear.prepare());
});

test('the seat uses its real sleeves for confirmed purchases, available drops and disclosed held weapons', async t => {
  const {gear,drain,idle,decoded,prefetched} = fixture(t,{skinFor:id => id === 'OPS-0' ? 'sonder_9' : 'cold_front'});
  const state = packet(), [local] = state.players;
  state.players.push(
    {id:'MRC-0',team:'MRC',alive:true,weapon:'kz_47',inventory:['sentinel_556']},
    {id:'MRC-1',team:'MRC',alive:true,hidden:true,weapon:'apex_338'},
    {id:'MRC-2',team:'MRC',alive:false,weapon:'arden_saw249'},
  );
  state.drops.push({item:'bauer_s9'}, {item:'kz_47'}, {item:'arden_r90',hidden:true});
  const current = await gear.acquire(local.weapon,'sonder_9/rh_45_covert');
  gear.update(state,local.id,'MRC-0');
  local.inventory.push('kestrel_m4');
  local.grenades = {frag_grenade:1,smoke_grenade:0};
  local.hasDefusalKit = true;
  const original = structuredClone(state);
  gear.update(state,local.id);
  await drain();
  assert.deepEqual(state,original);
  assert.deepEqual(decoded,['sonder_9/rh_45_covert','sonder_9/combat_knife','sonder_9/kestrel_m4']);
  assert.deepEqual(prefetched,['sonder_9/frag_grenade','sonder_9/defuse','sonder_9/bauer_s9','sonder_9/kz_47']);
  assert.equal(await gear.acquire(local.weapon,current.key),current);
  assert.equal((await gear.acquire('kestrel_m4','sonder_9/kestrel_m4')).key,'sonder_9/kestrel_m4');
  assert.equal(decoded.length,3);
  gear.update({...state,tick:42},local.id);
  assert.equal(idle.length,0);
});

test('dead players follow only living teammates, viewers use the chosen observation, never pooled inventories', async t => {
  const {gear,drain,decoded,prefetched,held,idle} = fixture(t);
  const state = packet(), [local] = state.players;
  local.alive = false;
  state.players.push(
    {id:'OPS-1',team:'OPS',alive:true,weapon:'kron_p28',inventory:['apex_338'],observation:{grenades:{smoke_grenade:1}}},
    {id:'MRC-1',team:'MRC',alive:true,weapon:'volk_9x19',observation:{inventory:['combat_knife']}},
  );
  state.objective.carrier = 'MRC-1';
  gear.update(state,local.id,'MRC-1');
  gear.update(state,'missing','OPS-1');
  assert.equal(idle.length,0);
  gear.update(state,local.id,'OPS-1');
  await drain();
  gear.update(state,null,'MRC-1');
  await drain();
  assert.deepEqual(decoded,['gi_7/kron_p28','gi_7/smoke_grenade','jackal_crew/volk_9x19','jackal_crew/combat_knife']);
  assert.deepEqual(prefetched,['jackal_crew/c4']);
  assert.deepEqual(held,[]);
});

test('only supported local knife and owned grenade poses warm once, with knife alone on limited devices', async t => {
  for (const limited of [true,false]) {
    const {gear,drain,idle,held} = fixture(t,{limited});
    const state = packet(), [local] = state.players;
    local.grenades = {frag_grenade:1,smoke_grenade:0,stun_grenade:2};
    gear.update({...state,status:'waiting'},local.id);
    assert.equal(idle.length,0);
    gear.update(state,local.id);
    assert.deepEqual(held,[]);
    await drain();
    local.inventory.push('kestrel_m4');
    gear.update(state,local.id);
    await drain();
    assert.deepEqual(held,limited ? ['gi_7-combat_knife'] : ['gi_7-combat_knife','gi_7-frag_grenade']);
  }
});

test('Data Saver stops queued work and leaves direct equip available', async t => {
  const {gear,drain,idle,decoded,prefetched,held} = fixture(t);
  const state = packet();
  gear.update(state,'OPS-0');
  stub(t,'navigator',{connection:{saveData:true}});
  await drain();
  gear.update(state,'OPS-0');
  assert.equal(idle.length,0);
  assert.deepEqual([...decoded,...prefetched,...held],[]);
  assert.deepEqual(await gear.acquire('combat_knife','gi_7/combat_knife'),{key:'gi_7/combat_knife'});
});

test('an equip racing a failed speculative decode retries once and returns the same atlas to both callers', async t => {
  const pending = Promise.withResolvers();
  let attempts = 0;
  const {gear,idle} = fixture(t,{},{
    loadView:async (T,id,key) => ++attempts === 1 ? pending.promise : {key},
  });
  const state = packet();
  state.players[0].weapon = 'combat_knife';
  gear.update(state,'OPS-0');
  const running = idle.shift()();
  const acquire = () => gear.acquire('combat_knife','gi_7/combat_knife');
  const a = acquire(), b = acquire();
  pending.reject(Error('transient'));
  await running;
  assert.deepEqual(await a,{key:'gi_7/combat_knife'});
  assert.equal(await a,await b);
  assert.equal(attempts,2);
});

test('rapid equips retain active and two recent views, disposal cancels queued work', async t => {
  const {gear,drain,decoded,released,held} = fixture(t);
  gear.update(packet(),'OPS-0');
  const keys = ['a','b','c','d','e'];
  const result = await Promise.all(keys.map(key => gear.acquire(key,key)));
  assert.deepEqual(result.map(view => view.key),keys);
  assert.deepEqual(released,['a','b']);
  gear.dispose();
  await drain();
  assert.deepEqual(decoded,keys);
  assert.deepEqual(released,keys);
  assert.deepEqual(held,[]);
});
