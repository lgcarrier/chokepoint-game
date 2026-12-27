import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import '../assets/hud/items/index.js';

const code = readFileSync(new URL('../analytics.js', import.meta.url), 'utf8');
const registry = JSON.parse(readFileSync(new URL('../registry.json', import.meta.url)));
const origin = 'https://chokepoint.aidaredevils.chatgpt.site';
const path = '/chokepoint.html?map=frontenac&variant=defusal';
const key = 'chokepoint.solo.analytics.v1';
const visitorKey = 'chokepoint.solo.visitor.v1';
const settle = () => new Promise(resolve => setImmediate(resolve));
const session = token => ({ok:true, json:async () => ({token})});
const report = {
  map:'frontenac', variant:'defusal', mode:'defusal', team:'OPS', ops:2, mrc:5,
  policy:'ml', takeover:'manual', first:1, completed:1, won:0, seconds:50,
  deaths:1, takeovers:0, plants:0, defuses:0, rescues:0, vipEscapes:0, drills:0,
  stalledMs:0, routeFailures:0, fps:60, stalls:3,
  weapons:[{id:'kestrel_m4', shots:8, hits:3, kills:1, headshots:0, damage:130, buys:1}]
};

function page({url=origin+path, saved=null, framed=false, automated=false, blocked=false, readOnly=false}={}) {
  const window = new EventTarget();
  window.top = framed ? {} : window;
  window.__G = {matchRounds:{human:{id:'human',human:true}}};
  window.__CHOKEPOINT_MAP = {id:'frontenac',variant:'defusal',mode:'defusal',mod:false};
  window.CPItemAtlas = globalThis.CPItemAtlas;
  const storage = new Map(saved === null ? [] : [[key,saved]]);
  const requests = [], replies = [];
  let now = 1000;
  const location = new URL(url);
  runInNewContext(code, {
    window, location, navigator:{webdriver:automated}, Event, URLSearchParams, crypto,
    setTimeout, clearTimeout, AbortController, Date:{now:() => now},
    localStorage: {
      getItem(k) { if (blocked) throw Error(); return storage.get(k) ?? null; },
      setItem(k,v) { if (blocked || readOnly) throw Error(); storage.set(k,v); },
      removeItem(k) { storage.delete(k); }
    },
    fetch(url,options) {
      requests.push({url,...options,body:JSON.parse(options.body)});
      if (replies.length) return replies.shift()();
      return url.endsWith('/session') ? session('test_token-1') : {status:204};
    },
  });
  return {window, location, storage, requests, replies, api:window.CPSoloAnalytics,
    advance(ms=61000) { now += ms; }};
}

test('shared visits reuse a limited browser key without including page data or game credentials', async () => {
  const {window,storage,requests,advance,api} = page({url:origin+'/index.html?lang=fr#home'});
  const show = async () => { window.dispatchEvent(new Event('pageshow')); await settle(); };
  await show();
  const {id,expires} = JSON.parse(storage.get(visitorKey));
  assert.match(id,/^[a-f0-9]{64}$/);
  assert.equal(expires,1000+30*86400000);
  assert.deepEqual(requests[0].body,{visitor:id,game:false});
  assert.equal(requests[0].url,origin+'/api/analytics/visit');
  advance(30*86400000-1);
  await show();
  assert.equal(requests[1].body.visitor,id);
  advance(1);
  await show();
  assert.notEqual(requests[2].body.visitor,id);
  api.setConsent(false);
  await show();
  assert.equal(requests.length,3);
  assert.deepEqual([...storage],[[key,'0']]);
});

test('audience collection excludes private, automated, disabled and non-game traffic', async () => {
  for (const options of [{url:origin+'/#options'},{url:origin+'/#mods'},{url:origin+'/?debug=1'},
    {url:origin+'/admin'},{url:origin+path+'&playback=1'},{url:'http://localhost/'},
    {framed:true},{automated:true},{blocked:true},{readOnly:true},{saved:'0'}]) {
    const {window,api,requests,storage} = page(options);
    window.dispatchEvent(new Event('pageshow'));
    await api.visit();
    await api.pulse(true);
    assert.equal(requests.length,0,JSON.stringify(options));
    assert.ok(!storage.has(visitorKey));
  }
});

test('live signals are independent of report failures and opt-out cancels pending activity', async () => {
  const {api,requests,replies,storage,window} = page();
  const token = 'a'.repeat(64);
  replies.push(()=>session(token),()=>({status:403}));
  api.visit();
  api.prepare();
  api.pulse(true);
  await settle();
  assert.deepEqual(requests[0].body,{visitor:JSON.parse(storage.get(visitorKey)).id,game:true});
  assert.equal(requests[1].url,origin+'/api/analytics/session');
  assert.equal(requests[2].url,origin+'/api/analytics/pulse');
  assert.deepEqual(requests[2].body,{token,seq:1,active:true,map:'frontenac'});
  await api.pulse(false);
  assert.deepEqual(requests[3].body,{token,seq:2,active:false});
  let resolve;
  replies.push(()=>new Promise(done=>{ resolve=done; }));
  const pending = api.pulse(true);
  storage.set(key,'0');
  window.dispatchEvent(Object.assign(new Event('storage'),{key,newValue:'0'}));
  assert.ok(requests[4].signal.aborted);
  assert.ok(!storage.has(visitorKey));
  resolve({status:401});
  await pending;
  await api.pulse(true);
  assert.equal(requests.length,5);
});

test('menu presence takes priority over selected role until deployment and ends exactly once', async () => {
  const {window,api,requests,replies} = page();
  const token = 'a'.repeat(64), map = 'frontenac';
  window.__G.game = {state:'title'};
  replies.push(()=>session(token));
  await api.visit();
  await api.pulse(true,'menu');
  api.prepare();
  assert.equal(api.submit(report),false);
  window.__G.matchRounds = {human:null,spectatorOnly:true};
  await api.pulse(true,'menu');
  window.__G.game.state = 'playing';
  await api.pulse(true);
  await api.pulse(true);
  await api.pulse(false);
  assert.deepEqual(requests.slice(1).map(r=>r.body),[
    {token,seq:1,active:true,map,menu:true},
    {token,seq:2,active:true,map,menu:true},
    {token,seq:3,active:true,map,entered:true,spectator:true},
    {token,seq:4,active:true,map,spectator:true},
    {token,seq:5,active:false}
  ]);
});

test('fast menu exit or deployment while getting a token preserves the decision and respects opt-out', async () => {
  for (const choice of ['leave','play','watch','opt-out']) {
    const {window,api,requests,replies} = page();
    const token = 'c'.repeat(64), map = 'frontenac';
    replies.push(()=>session(token));
    const visit = api.visit();
    api.pulse(true,'menu');
    if (choice==='leave') api.pulse(false,'left');
    else if (choice==='opt-out') api.setConsent(false);
    else {
      if (choice==='watch') window.__G.matchRounds = {human:null,spectatorOnly:true};
      api.pulse(true);
    }
    await visit;
    const decision = choice==='leave' ? {active:false,left:true} :
      choice==='watch' ? {active:true,spectator:true} : {active:true};
    assert.deepEqual(requests.slice(1).map(r=>r.body),choice==='opt-out' ? [] :
      [{token,seq:1,map,entered:true,...decision}]);
  }
});

test('Spectate sends presence only, including when selected during a pending visit', async () => {
  const {window,api,requests,replies} = page({url:origin+path+'&team=OPS'});
  const token = 'b'.repeat(64), rounds = window.__G.matchRounds;
  const player = rounds.human;
  replies.push(()=>session(token));
  const opened = api.visit();
  rounds.human = null;
  rounds.spectatorOnly = true;
  assert.equal(api.enabled,true);
  api.prepare();
  assert.equal(api.submit(report),false);
  api.pulse(true);
  await opened;
  await api.pulse(false);
  assert.deepEqual(requests.map(r=>r.url),['visit','pulse','pulse'].map(k=>origin+'/api/analytics/'+k));
  assert.deepEqual(requests[1].body,{token,seq:1,active:true,map:'frontenac',spectator:true});
  assert.deepEqual(requests[2].body,{token,seq:2,active:false});
  // Following another operator after death is still a player session.
  rounds.spectatorOnly = false;
  rounds.human = {...player,alive:false};
  window.__G.spectator = {active:true};
  await api.pulse(true);
  assert.deepEqual(requests[3].body,{token,seq:3,active:true,map:'frontenac'});
  assert.equal(api.submit(report),true);
  await settle();
  assert.equal(requests[5].body.report.team,'OPS');
});

test('spectator presence respects opt-out and excludes observer tools', async () => {
  for (const options of [{saved:'0'},{url:origin+path+'&spectator=1'},{url:origin+path+'&manual=1'}]) {
    const {window,api,requests} = page(options);
    window.__G.matchRounds = {human:null,spectatorOnly:true};
    await api.visit();
    await api.pulse(true);
    assert.deepEqual(requests,[]);
  }
});

test('round uploads need no stored identifier and an explicit opt-out survives navigation', () => {
  const {api,storage,requests} = page();
  assert.equal(api.consent,true);
  assert.equal(api.enabled,true);
  assert.equal(storage.size,0);
  assert.equal(api.setConsent('1'),false);
  assert.equal(api.setConsent(false),true);
  assert.deepEqual([...storage],[[key,'0']]);
  assert.equal(api.enabled,false);
  api.prepare();
  assert.equal(api.submit(report),false);
  assert.equal(requests.length,0);
  const next = page({saved:storage.get(key)});
  assert.equal(next.api.consent,false);
  next.api.prepare();
  assert.equal(next.api.submit(report),false);
  assert.equal(next.requests.length,0);
  assert.equal(api.setConsent(true),true);
  assert.equal(api.enabled,true);
  assert.deepEqual([...storage],[[key,'1']]);
});

test('invalid or blocked storage stays off and a failed opt-out cancels sharing locally', () => {
  const blocked = page({blocked:true, saved:'1'});
  assert.equal(blocked.api.setConsent(true),false);
  assert.equal(blocked.api.enabled,false);
  assert.equal(page({saved:'invalid'}).api.enabled,false);
  const tab = page({readOnly:true});
  assert.equal(tab.api.setConsent(false),false);
  tab.window.dispatchEvent(new Event('pageshow'));
  assert.equal(tab.api.submit(report),false);
  assert.equal(tab.requests.length,0);
});

test('another tab can opt out before a pending submission or while this page is cached', () => {
  const {api,storage,requests,window} = page();
  storage.set(key,'0');
  assert.equal(api.submit(report),false);
  assert.equal(requests.length,0);
  storage.set(key,'1');
  window.dispatchEvent(Object.assign(new Event('storage'),{key,newValue:'1'}));
  assert.equal(api.enabled,true);
  storage.set(key,'0');
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(api.enabled,false);
});

test('other origins, frames, launchers, mods, replays, observers and automation never send rounds', () => {
  for (const options of [
    {url:'https://chokepoint.example.org'+path}, {url:'http://127.0.0.1:19817'+path},
    {framed:true}, {automated:true}
  ]) {
    const {api,requests} = page({...options,saved:'1'});
    assert.equal(api.available,false);
    assert.equal(api.consent,false);
    assert.equal(api.setConsent(true),false);
    api.prepare();
    assert.equal(api.submit(report),false);
    assert.equal(requests.length,0);
  }
  for (const url of ['/index.html#options','/',path+'#bench',path+'&team=spectator',
    ...['private','localMatch','playback','debug','dbg','autostart','inspect','manual',
      'bench','shot','spectator','seed','recording'].map(k => path+'&'+k+'=1')]) {
    const {api,requests} = page({url:origin+url,saved:'1'});
    assert.equal(api.enabled,false,url);
    api.prepare();
    assert.equal(api.submit(report),false);
    assert.equal(requests.length,0);
  }
  const {window,api,requests} = page();
  window.__CHOKEPOINT_MAP.mod = true;
  api.prepare();
  window.__CHOKEPOINT_MAP.mod = false;
  window.__G.gameplay = {playback:true};
  api.prepare();
  window.__G.gameplay = null;
  window.__G.matchRounds.human = null;
  api.prepare();
  assert.equal(api.submit(report),false);
  assert.equal(requests.length,0);
});

test('all official variants and the Proving Grounds scrimmage can report', async () => {
  for (const map of registry) for (const v of map.variants) {
    const {window,api,requests} = page({url:origin+'/'+v.url+'&layer=winter&hour=12&ops=2&takeover=manual'});
    const mode = v.objective || v.id;
    window.__CHOKEPOINT_MAP = {id:map.id,variant:v.id,mode,mod:false};
    const practice = mode === 'practice' ? {team:'practice',ops:0,mrc:0,policy:'none'} : {};
    assert.ok(api.submit({...report,map:map.id,variant:v.id,mode,...practice}),v.url);
    await settle();
    assert.equal(requests[1].body.report.variant,v.id);
  }
  const {window,api} = page({url:origin+'/chokepoint.html?map=proving-grounds&variant=practice&scrimmage=1'});
  window.__CHOKEPOINT_MAP = {id:'proving-grounds',variant:'practice',mode:'defusal',mod:false,scrimmage:true};
  assert.ok(api.submit({...report,map:'proving-grounds',variant:'scrimmage'}));
});

test('one session, only known counters, and synchronous keepalive dispatch on pagehide', async () => {
  const {window,api,requests,storage} = page({saved:'1'});
  assert.equal(requests.length,0);
  api.prepare();
  api.prepare();
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,origin+'/api/analytics/session');
  assert.deepEqual(requests[0].body,{});
  const local = {...report, name:'private', id:'private', toJSON:() => 'private',
    weapons:[{...report.weapons[0], extra:'private', toJSON:() => 'private'}]};
  assert.equal(api.submit(local),true);
  local.weapons[0].shots = 99;
  await settle();
  window.addEventListener('pagehide', () => api.submit(report));
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(requests.length,3);
  for (const request of requests) {
    assert.equal(request.method,'POST');
    assert.equal(request.mode,'same-origin');
    assert.equal(request.credentials,'same-origin');
    assert.equal(request.redirect,'error');
    assert.equal(request.referrerPolicy,'strict-origin');
    assert.equal(request.cache,'no-store');
    assert.equal(request.keepalive,true);
  }
  for (const seq of [1,2]) {
    assert.equal(requests[seq].url,origin+'/api/analytics');
    assert.deepEqual(requests[seq].body,{token:'test_token-1',seq,report});
  }
  assert.deepEqual([...storage],[[key,'1']]);
});

test('reports reject private or arbitrary labels and non-numeric counters before a session begins', () => {
  const {api,requests} = page();
  for (const invalid of [{map:'mod-private'}, {variant:'private'}, {mode:'private'},
    {policy:'private'}, {team:'spectator'}, {takeover:'private'}, {seconds:'private'},
    {weapons:[{...report.weapons[0],id:'private'}]}, {weapons:[{...report.weapons[0],shots:NaN}]}])
    assert.equal(api.submit({...report,...invalid}),false);
  assert.equal(requests.length,0);
});

test('bounded queue is discarded on revocation, including in another tab and during token acquisition', async () => {
  const {api,window,storage,requests,replies} = page();
  let resolveSession, changes = 0;
  window.addEventListener('cp:analytics-consent', () => changes++);
  replies.push(() => new Promise(resolve => { resolveSession = resolve; }));
  for (let i=0; i<3; i++) assert.equal(api.submit(report),true);
  assert.equal(api.submit(report),false);
  assert.equal(requests.length,1);
  storage.set(key,'0');
  window.dispatchEvent(Object.assign(new Event('storage'),{key,newValue:'0'}));
  assert.equal(api.enabled,false);
  assert.equal(requests[0].signal.aborted,true);
  api.setConsent(true);
  resolveSession(session('expired'));
  await settle();
  assert.equal(requests.length,1);
  let resolveRequest;
  replies.push(() => session('new'), () => new Promise(resolve => { resolveRequest = resolve; }));
  api.submit(report);
  await settle();
  assert.equal(requests[2].body.token,'new');
  api.setConsent(false);
  assert.equal(requests[2].signal.aborted,true);
  assert.equal(changes,3);
  resolveRequest({status:204});
});

test('loss and expiry drop reports without retries, session sequences never repeat', async () => {
  const {api,replies,requests,advance} = page();
  replies.push(() => session('initial'), () => Promise.reject(Error('offline')));
  api.submit(report);
  await settle();
  assert.equal(api.submit(report),false);
  assert.equal(requests.length,2);
  advance();
  replies.push(() => ({status:401}));
  api.submit(report);
  await settle();
  assert.equal(requests[2].body.seq,2);
  assert.equal(api.submit(report),false);
  api.prepare();
  assert.equal(requests.length,3);
  advance();
  api.submit(report);
  await settle();
  assert.equal(requests.length,5);
  assert.equal(requests[4].body.seq,1);
  assert.equal(requests[4].body.token,'test_token-1');
});
