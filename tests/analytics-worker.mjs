import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { createSoloAnalytics } from '../analytics/worker.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const registry = JSON.parse(read('registry.json'));
const items = [...Object.keys(MATCH_ROUND_CONFIG.items),'combat_knife','ballistic_shield','c4'];
const pages = Object.fromEntries(['index.html','admin.css','admin.js'].map(k => [k,read('analytics/dashboard/'+k)]));
const packaged = process.env.CHOKEPOINT_SOLO_WORKER &&
  (await import(pathToFileURL(process.env.CHOKEPOINT_SOLO_WORKER))).default;
const origin = 'https://chokepoint.aidaredevils.chatgpt.site';
const intake = '/api/analytics', access = '/api/admin/analytics';
const visit = intake+'/visit', pulse = intake+'/pulse', live = access+'/live';
const noLive = {liveGames:0,livePlayers:0,liveSpectators:0,liveInMenu:0,liveMaps:[]};
const entry = (map,entered,outcomes) => ({map,entered,played:0,spectated:0,pending:0,left:0,timedOut:0,...outcomes});
const menuMap = (map,liveGames=1,liveInMenu=1) => ({map,liveGames,livePlayers:0,liveSpectators:0,liveInMenu});
const email = 'test@example.invalid';
const identity = {'oai-authenticated-user-id':'user-a','oai-authenticated-user-email':email};
const guest = {'oai-authenticated-user-id':'user-b','oai-authenticated-user-email':'friend@example.invalid'};
const report = {
  map:'frontenac',variant:'defusal',mode:'defusal',team:'OPS',ops:5,mrc:5,policy:'scripted',
  takeover:'manual',first:1,completed:1,won:1,seconds:72,deaths:1,takeovers:1,plants:0,
  defuses:1,rescues:0,vipEscapes:0,drills:0,stalledMs:600,routeFailures:1,fps:60,stalls:3,
  weapons:[{id:'kz_47',shots:20,hits:14,kills:2,headshots:1,damage:205,buys:1}]
};

function setup(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const migration of JSON.parse(read('analytics/drizzle/meta/_journal.json')).entries)
    db.exec(read('analytics/drizzle/'+migration.tag+'.sql'));
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      function bound(...args) {
        return {bind:bound,first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)};
      }
      return bound();
    },
    batch(commands) {
      db.exec('BEGIN');
      try {
        const results = commands.map(c => c.all());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const env = {DB,ANALYTICS_OWNER_EMAIL:email};
  const route = packaged ? (req,env) => packaged.fetch(req,env) : createSoloAnalytics(registry,items,pages);
  const get = (path,who=identity,method='GET') => route(new Request(origin+path,{headers:who,method}),env);
  const post = (path,payload,headers={},who=identity) => route(new Request(origin+path,{
    method:'POST',headers:{...who,origin,'content-type':'application/json',...headers},
    body:typeof payload === 'string' ? payload : JSON.stringify(payload)
  }),env);
  const issue = async (headers) => {
    const response = await post(intake+'/session',{},headers);
    assert.equal(response.status,200);
    return (await response.json()).token;
  };
  const dashboard = async () => {
    await get('/admin');
    return (await get(access)).json();
  };
  const anonymous = (path,payload,headers) => post(path,payload,{'sec-fetch-site':'same-origin',...headers},{});
  return {db,env,get,post,anonymous,issue,read:dashboard};
}

test('all admin documents and data require the configured owner and a matching pinned Sites identity', async t => {
  const {env,get,db} = setup(t);
  for (const headers of [{},{role:'owner'},guest,{'oai-authenticated-user-email':email}]) {
    for (const path of ['/admin','/admin/','/admin/admin.css','/admin/admin.js',access+'?owner=1',live,live+'?days=7']) {
      const res = await get(path,headers);
      assert.equal(res.status,403);
      assert.equal(await res.text(),'');
      assert.match(res.headers.get('cache-control'),/no-store/);
    }
  }
  assert.equal((await get(access)).status,403);
  assert.equal((await get(live)).status,403);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM solo_owner').get().n,0);
  env.ANALYTICS_OWNER_EMAIL = '';
  assert.equal((await get('/admin')).status,403);
  env.ANALYTICS_OWNER_EMAIL = email.toUpperCase();
  for (const path of ['/admin','/admin/','/admin/admin.css','/admin/admin.js',access,live]) {
    const r = await get(path);
    assert.equal(r.status,200);
    assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal((await get(path,{...identity,'oai-authenticated-user-id':'different'})).status,403);
    assert.equal((await get(path,identity,'POST')).status,405);
  }
  assert.equal((await get(access+'?days=999')).status,400);
  assert.equal((await get(access+'?days=1&days=7')).status,400);
  assert.equal((await get(access+'?after=-1')).status,400);
  for (const query of ['?days=2','?days=1&days=7','?after=1','?days=7&extra=1'])
    assert.equal((await get(live+query)).status,400);
  assert.equal((await get(access,{...identity,origin:'https://other.invalid'})).status,403);
  assert.equal((await get('/chokepoint.html'))?.status,packaged ? 200 : undefined);
  assert.equal((await get('/analytics/dashboard/index.html'))?.status,packaged ? 404 : undefined);
});

test('deny malformed, cross-origin, unsigned, oversize or foreign data before writing', async t => {
  const {post,get,issue,db,env} = setup(t);
  const path = intake+'/session';
  assert.equal((await get(intake)).status,405);
  for (const [headers,status] of [[{origin:''},403],[{origin:'https://other.invalid'},403],
    [{'sec-fetch-site':'same-site'},403],[{'oai-authenticated-user-id':''},403],
    [{'content-type':'text/plain'},415],[{'content-length':'500'},413]])
    assert.equal((await post(path,{},headers)).status,status);
  assert.equal((await post(path,{'extra':'x'})).status,400);
  assert.equal((await post(path,'{')).status,400);
  assert.equal((await post(intake,'a'.repeat(8193))).status,413);
  assert.equal((await post(path+'?x=1',{})).status,400);
  const token = await issue();
  const w = report.weapons[0];
  for (const bad of [{map:'mod-private'},{variant:'vip'},{extra:'field'},{team:'admin'},{ops:0},
    {policy:'debug'},{seconds:3601},{takeover:'yes'},{won:true},{completed:0},{stalls:-1},{fps:1.5},
    {weapons:[w,w]},{weapons:[{...w,id:'custom'}]},{weapons:[{...w,x:1}]},{weapons:[{...w,hits:21}]},
    {map:'sandstone',variant:'sandstone_mid_control',team:'MRC'}])
    assert.equal((await post(intake,{token,seq:1,report:{...report,...bad}})).status,400,JSON.stringify(bad));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM solo_daily').get().n,0);
  env.ANALYTICS_DISABLED = '1';
  assert.equal((await post(path,{})).status,503);
  delete env.DB;
  assert.equal((await get('/admin')).status,503);
  assert.equal((await get('/index.html'))?.status,packaged ? 200 : undefined);
});

test('atomic admission, replay protection, rate limits and aggregate-only dashboard data', async t => {
  const {post,issue,read,db} = setup(t);
  const token = await issue();
  const data = {token,seq:1,report};
  assert.equal((await post(intake,data,guest)).status,401);
  const results = await Promise.all([post(intake,data),post(intake,data)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[204,409]);
  assert.equal((await post(intake,{...data,seq:2})).status,429);
  db.exec('UPDATE solo_sessions SET recent=0');
  db.exec("CREATE TRIGGER fail_insert BEFORE INSERT ON solo_items BEGIN SELECT RAISE(ABORT,'fail'); END;");
  assert.equal((await post(intake,{...data,seq:2})).status,503);
  db.exec('DROP TRIGGER fail_insert');
  assert.equal((await post(intake,{...data,seq:2,report:{...report,first:0,fps:0}})).status,204);
  const page = await read();
  assert.equal(page.rows.length,1);
  assert.equal(page.next,null);
  const row = page.rows[0];
  assert.equal(row.reports,2);
  assert.equal(row.first,1);
  assert.equal(row.seconds,144);
  assert.equal(row.fpsSamples,1);
  assert.equal(row.fps,60);
  assert.deepEqual(row.weapons,[{id:'kz_47',shots:40,hits:28,kills:4,headshots:2,damage:410,buys:2}]);
  assert.deepEqual(Object.keys(row).sort(),[...Object.keys(report),'day','reports','fpsSamples'].sort());
  for (const table of ['solo_owner','solo_sessions','solo_daily','solo_items']) {
    const stored = JSON.stringify(db.prepare('SELECT * FROM '+table).all());
    for (const forbidden of [token,email,'user-a']) assert.ok(!stored.includes(forbidden));
  }
  db.exec('UPDATE solo_sessions SET created=0');
  assert.equal((await post(intake,{...data,seq:3})).status,401);
  db.exec("UPDATE solo_daily SET day='2000-01-01'");
  assert.deepEqual((await read()).rows,[]);
  for (const table of ['solo_items','solo_sessions','solo_daily'])
    assert.equal(db.prepare('SELECT COUNT(*) n FROM '+table).get().n,0);
});

test('all 101 official variants plus the practice scrimmage aggregate independently', async t => {
  const {post,issue,read} = setup(t);
  const cases = registry.flatMap(m=>m.variants.map(v=>[m.id,v.id,v.objective || v.id,v.side || 'OPS']));
  cases.push(['proving-grounds','scrimmage','defusal','MRC']);
  assert.equal(cases.length,102);
  for (const [map,variant,mode,team] of cases) {
    const practice = mode==='practice' ? {team:'practice',ops:0,mrc:0,won:0,policy:'none',
      takeover:'off',takeovers:0,routeFailures:0,stalledMs:0,drills:1} : {};
    const r = {...report,map,variant,mode,team,defuses:0,...practice};
    assert.equal((await post(intake,{seq:1,token:await issue(),report:r})).status,204,map+'/'+variant);
  }
  const {rows} = await read();
  assert.equal(rows.length,102);
  assert.equal(new Set(rows.map(row=>row.map)).size,28);
});

test('authored missions cannot claim an opposing-side result', async t => {
  const {post,issue} = setup(t);
  const swapped = {...report,first:0,map:'sandstone',variant:'sandstone_mid_control',team:'MRC',defuses:0};
  assert.equal((await post(intake,{seq:1,token:await issue(),report:swapped})).status,400);
});

test('bounded session issuance and cursor-based summaries', async t => {
  const {post,get,issue,db} = setup(t);
  for (let i=0;i<120;i++) await issue();
  assert.equal((await post(intake+'/session',{})).status,429);
  const today = new Date().toISOString().slice(0,10);
  for (let i=0;i<201;i++)
    db.prepare('INSERT INTO solo_daily (day,bucket) VALUES (?,?)').run(today,JSON.stringify([today,i]));
  await get('/admin');
  const a = await (await get(access+'?days=1')).json();
  assert.equal(a.rows.length,200);
  assert.equal(a.next,200);
  assert.deepEqual(a.audience,{uniqueVisitors:0,returningVisitors:0,visits:0,uniquePlayers:0,...noLive});
  assert.deepEqual(a.mapEntries,[]);
  const b = await (await get(access+'?days=1&after='+a.next)).json();
  assert.equal(b.rows.length,1);
  assert.equal(b.next,null);
  assert.ok(!Object.hasOwn(b,'audience'));
  assert.ok(!Object.hasOwn(b,'mapEntries'));
});

test('public activity accepts only bounded same-origin data and cannot submit round reports', async t => {
  const {anonymous,db,env,read} = setup(t);
  const visitor = 'a'.repeat(64), start = {visitor,game:true}, playing = {token:visitor,seq:1,active:true};
  for (const [path,data] of [[visit,start],[pulse,playing]]) {
    for (const [headers,status] of [[{origin:''},403],[{origin:'https://other.invalid'},403],
      [{'sec-fetch-site':'cross-site'},403],[{'content-type':'text/plain'},415],[{'content-length':'8193'},413]])
      assert.equal((await anonymous(path,data,headers)).status,status);
    assert.equal((await anonymous(path+'?x=1',data)).status,400);
    assert.equal((await anonymous(path,{...data,name:'private'})).status,400);
  }
  for (const bad of [{visitor:'invalid'},{visitor:'A'.repeat(64)},{visitor:[visitor]},{game:1}])
    assert.equal((await anonymous(visit,{...start,...bad})).status,400);
  for (const bad of [{token:''},{seq:0},{seq:1.5},{active:1}])
    assert.equal((await anonymous(pulse,{...playing,...bad})).status,400);
  assert.equal((await anonymous(pulse,playing)).status,401);
  env.ANALYTICS_DISABLED = '1';
  assert.equal((await anonymous(visit,start)).status,503);
  assert.equal((await anonymous(pulse,playing)).status,503);
  assert.equal((await read()).audience.uniqueVisitors,0);
  delete env.ANALYTICS_DISABLED;
  const {token} = await (await anonymous(visit,start)).json();
  for (const bad of [{map:'mod-private'},{map:'not-in-catalog'},{map:'Frimas'},{map:null},{map:['frontenac']},
    {spectator:true},{map:'frontenac',spectator:false},{map:'frontenac',spectator:1},
    {map:'frontenac',spectator:true,active:false},{map:'mod-private',spectator:true},
    {menu:true},{map:'frontenac',menu:false},{map:'frontenac',menu:1},{map:'mod-private',menu:true},
    {map:'frontenac',menu:true,spectator:true},{map:'frontenac',menu:true,active:false},
    {left:true},{map:'frontenac',active:false,left:true},{active:false,left:false},{active:false,left:1},
    {entered:true},{active:false,entered:true,left:true},{map:'frontenac',entered:1},
    {map:'frontenac',entered:true,menu:true},{map:'frontenac',entered:true,left:true},
    {map:'rig09',active:false,entered:true,left:true,spectator:true},
    {map:'frontenac',active:false},{map:'frontenac',name:'private'}])
    assert.equal((await anonymous(pulse,{...playing,token,...bad})).status,400,JSON.stringify(bad));
  assert.deepEqual((await read()).audience.liveMaps,[]);
  assert.deepEqual((await read()).mapEntries,[]);
  assert.equal((await anonymous(intake+'/session',{})).status,403);
  assert.equal((await anonymous(intake,{token,seq:1,report})).status,403);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM solo_daily').get().n,0);
});

test('public activity throttles new pages without counting rejected visits or blocking round uploads', async t => {
  const {anonymous,read,issue,post} = setup(t);
  let now = Date.parse('2026-01-01T12:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const launcher = {visitor:'a'.repeat(64),game:false};
  for (let i=0;i<240;i++) assert.equal((await anonymous(visit,launcher)).status,204);
  const next = {visitor:'b'.repeat(64),game:true};
  assert.equal((await anonymous(visit,next)).status,429);
  assert.equal((await post(intake,{token:await issue(),seq:1,report})).status,204);
  assert.equal((await read()).audience.uniqueVisitors,1);
  now += 60000;
  assert.equal((await anonymous(visit,next)).status,200);
  assert.equal((await read()).audience.uniqueVisitors,2);
});

test('visits merge reloads across UTC midnight and count returning browsers once per period', async t => {
  const {get,anonymous,post,db} = setup(t);
  let now = Date.parse('2026-01-01T23:50:00Z');
  t.mock.method(Date,'now',()=>now);
  const first = {visitor:'a'.repeat(64),game:false};
  const second = {visitor:'b'.repeat(64),game:false};
  await get('/admin');
  const audience = async days => (await (await get(access+'?days='+days)).json()).audience;
  assert.equal((await anonymous(visit,first)).status,204);
  assert.equal((await post(visit,first,{'sec-fetch-site':'same-origin'})).status,204);
  assert.equal((await anonymous(visit,second)).status,204);
  now += 30*60000-1;
  await anonymous(visit,first);
  assert.deepEqual(await audience(7),{uniqueVisitors:2,returningVisitors:0,visits:2,uniquePlayers:0,...noLive});
  for (let i=0;i<2;i++) {
    now += 30*60000;
    await anonymous(visit,first);
  }
  assert.deepEqual(await audience(1),{uniqueVisitors:1,returningVisitors:1,visits:2,uniquePlayers:0,...noLive});
  assert.deepEqual(await audience(7),{uniqueVisitors:2,returningVisitors:1,visits:4,uniquePlayers:0,...noLive});
  now += 7*86400000;
  assert.equal((await audience(7)).uniqueVisitors,0);
  assert.equal((await audience(30)).uniqueVisitors,2);
  now += 23*86400000;
  assert.equal((await audience(30)).uniqueVisitors,0);
  for (const table of ['solo_visitors','solo_presence'])
    assert.equal(db.prepare('SELECT COUNT(*) n FROM '+table).get().n,0);
});

test('an early stop delivered before the first pulse prevents stale activity, rapid heartbeats are limited', async t => {
  const {anonymous,read} = setup(t);
  let now = Date.parse('2026-01-01T12:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const {token} = await (await anonymous(visit,{visitor:'a'.repeat(64),game:true})).json();
  const signal = async (seq,active) => (await anonymous(pulse,{token,seq,active})).status;
  assert.equal(await signal(2,false),204);
  assert.equal(await signal(1,true),409);
  assert.equal((await read()).audience.liveGames,0);
  assert.equal(await signal(3,true),204);
  assert.equal(await signal(4,true),429);
  now += 5000;
  assert.equal(await signal(5,true),204);
  assert.equal((await read()).audience.liveGames,1);
});

test('live map counts deduplicate browsers per map and globally and expire each page independently', async t => {
  const {get,anonymous,read} = setup(t);
  let now = Date.parse('2026-01-01T13:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const signal = async (token,seq,map) => (await anonymous(pulse,{token,seq,active:true,map})).status;
  async function play(key,map) {
    const {token} = await (await anonymous(visit,{visitor:key.repeat(64),game:true})).json();
    assert.equal(await signal(token,1,map),204);
    return token;
  }
  async function check(liveGames,livePlayers,liveMaps) {
    const counts = {...noLive,liveGames,livePlayers,liveMaps:liveMaps.map(row=>({...row,liveSpectators:0,liveInMenu:0}))};
    const page = await read();
    assert.deepEqual(page.mapEntries,[]);
    assert.deepEqual(page.audience,
      {uniqueVisitors:2,returningVisitors:0,visits:2,uniquePlayers:2,...counts});
    assert.deepEqual(await (await get(live)).json(),{asOf:new Date(now).toISOString(),...counts});
  }
  const a = await play('a','frontenac');
  await play('b','frontenac');
  await play('a','rig09');
  await play('a','rig09');
  await play('a','rig09');
  await play('b','dry-dock');
  await play('b','canopy');
  await play('b'); // Older tab without a map.
  await check(8,2,[
    {map:'frontenac',liveGames:2,livePlayers:2},
    {map:'rig09',liveGames:3,livePlayers:1},
    {map:'canopy',liveGames:1,livePlayers:1},
    {map:'dry-dock',liveGames:1,livePlayers:1},
    {map:null,liveGames:1,livePlayers:1}
  ]);
  now += 20000;
  assert.equal(await signal(a,2,'frontenac'),204);
  assert.equal(await signal(a,2,'canopy'),409);
  now += 40000;
  await check(1,1,[{map:'frontenac',liveGames:1,livePlayers:1}]);
  assert.equal((await anonymous(pulse,{token:a,seq:3,active:false})).status,204);
  assert.equal(await signal(a,2,'frontenac'),409);
  await check(0,0,[]);
});

test('spectator games stay live per map without creating players or duplicating browsers within a role', async t => {
  const {get,anonymous,read} = setup(t);
  let now = Date.parse('2026-01-01T13:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const visitor = 'a'.repeat(64);
  const open = async () => (await (await anonymous(visit,{visitor,game:true})).json()).token;
  const watch = async (token,seq,map='frontenac') =>
    (await anonymous(pulse,{token,seq,active:true,map,spectator:true})).status;
  async function check(uniquePlayers,liveGames,livePlayers,liveSpectators,liveMaps) {
    const counts = {liveGames,livePlayers,liveSpectators,liveInMenu:0,liveMaps:liveMaps.map(row=>({...row,liveInMenu:0}))};
    const page = await read();
    assert.deepEqual(page.rows,[]);
    assert.deepEqual(page.mapEntries,[]);
    assert.deepEqual(page.audience,{uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers,...counts});
    assert.deepEqual(await (await get(live)).json(),{asOf:new Date(now).toISOString(),...counts});
  }
  const a = await open();
  assert.equal(await watch(a,1),204);
  await check(0,1,0,1,[{map:'frontenac',liveGames:1,livePlayers:0,liveSpectators:1}]);
  assert.equal(await watch(a,2),429);
  const b = await open();
  assert.equal(await watch(b,1),204);
  // The longest official map ID and maximum sequence still fit the activity body limit.
  assert.equal(await watch(await open(),1000000,'proving-grounds'),204);
  const otherMap = {map:'proving-grounds',liveGames:1,livePlayers:0,liveSpectators:1};
  await check(0,3,0,1,[{map:'frontenac',liveGames:2,livePlayers:0,liveSpectators:1},otherMap]);
  assert.equal((await anonymous(pulse,{token:a,seq:3,active:true,map:'frontenac'})).status,204);
  await check(1,3,1,1,[{map:'frontenac',liveGames:2,livePlayers:1,liveSpectators:1},otherMap]);
  assert.equal((await anonymous(pulse,{token:b,seq:3,active:false})).status,204);
  assert.equal(await watch(b,2),409);
  await check(1,2,1,1,[{map:'frontenac',liveGames:1,livePlayers:1,liveSpectators:0},otherMap]);
  now += 20000;
  assert.equal(await watch(a,4),204);
  now += 40000;
  await check(1,1,0,1,[{map:'frontenac',liveGames:1,livePlayers:0,liveSpectators:1}]);
  now += 20000;
  await check(1,0,0,0,[]);
});

function menuSetup(t) {
  const {get,read,anonymous} = setup(t);
  let now = Date.parse('2026-01-01T23:59:50Z');
  t.mock.method(Date,'now',()=>now);
  const advance = ms => { now += ms; };
  const send = async (token,seq,fields,status=204) => {
    assert.equal((await anonymous(pulse,{token,seq,...fields})).status,status);
  };
  const menu = (token,seq,map='frontenac',status) => send(token,seq,{active:true,menu:true,map},status);
  const tokenFor = async key => (await (await anonymous(visit,{visitor:key.repeat(64),game:true})).json()).token;
  async function open(map='frontenac',key='a') {
    const token = await tokenFor(key);
    await menu(token,1,map);
    return token;
  }
  async function check(entries,days=7) {
    await get('/admin');
    const summary = await (await get(access+'?days='+days)).json();
    assert.deepEqual(summary.mapEntries,entries);
    const snapshot = await (await get(live)).json();
    assert.deepEqual(await (await get(live+'?days='+days)).json(),{...snapshot,mapEntries:entries});
    const {asOf,...counts} = snapshot;
    assert.equal(asOf,summary.asOf);
    assert.deepEqual(summary.audience,{...summary.audience,...counts});
    return summary.audience;
  }
  return {read,advance,send,menu,open,check,tokenFor};
}

test('map menus count browsers per map and entries per page, with one first deployment outcome', async t => {
  const {read,advance,send,menu,open,check} = menuSetup(t);
  const a = await open(), b = await open(), c = await open(), d = await open('frontenac','b');
  await menu(a,1,'frontenac',409);
  await menu(a,2,'frontenac',429);
  advance(5000);
  await menu(a,3);
  const menuOnly = await check([entry('frontenac',4,{pending:4})]);
  assert.deepEqual(menuOnly,{uniqueVisitors:2,returningVisitors:0,visits:2,uniquePlayers:0,
    ...noLive,liveGames:4,liveInMenu:2,liveMaps:[menuMap('frontenac',4,2)]});
  await open('rig09');
  await open('canopy');
  const others = [entry('canopy',1,{pending:1}),entry('rig09',1,{pending:1})];
  const play = {active:true,map:'frontenac'}, watch = {...play,spectator:true};
  await send(a,4,play);
  await send(b,2,watch);
  const outcomes = entry('frontenac',4,{pending:2,played:1,spectated:1});
  const mixed = await check([outcomes,...others]);
  assert.deepEqual(mixed,{uniqueVisitors:2,returningVisitors:0,visits:2,uniquePlayers:1,
    liveGames:6,livePlayers:1,liveSpectators:1,liveInMenu:2,liveMaps:[
      {map:'frontenac',liveGames:4,livePlayers:1,liveSpectators:1,liveInMenu:2},
      menuMap('canopy'),menuMap('rig09')
    ]});
  // Switching sides, stopping, and resuming must not overwrite the first deployment.
  await send(a,5,watch);
  await send(b,3,{active:false});
  await send(b,4,play);
  await send(c,2,{active:false});
  await send(d,3,{active:false,left:true});
  await send(d,3,{active:false,left:true},409);
  await send(d,2,play,409);
  const after = await check([{...outcomes,pending:1,left:1},...others]);
  assert.equal(after.liveInMenu,1);
  assert.equal(after.liveMaps[0].liveInMenu,0);
  assert.deepEqual((await read()).rows,[]);
});

test('a deployment or exit arriving before the menu records the correct entry exactly once', async t => {
  const {tokenFor,send,menu,check,advance} = menuSetup(t);
  const map = 'proving-grounds';
  const exit = {active:false,entered:true,map};
  const a = await tokenFor('a'), b = await tokenFor('b'), c = await tokenFor('c');
  await send(a,2,{...exit,left:true});
  // The largest valid sequence and map with every spectator stop field.
  await send(b,1000000,{...exit,spectator:true});
  await send(c,3,exit);
  for (const token of [a,b,c]) await menu(token,1,map,409);
  await send(c,2,{active:true,entered:true,map},409);
  const stopped = await check([entry(map,3,{left:1,spectated:1,played:1})]);
  assert.deepEqual(stopped,{uniqueVisitors:3,returningVisitors:0,visits:3,uniquePlayers:1,...noLive});
  const d = await tokenFor('d'), e = await tokenFor('e');
  await send(d,2,{active:true,entered:true,map});
  await send(e,2,{active:true,entered:true,map,spectator:true});
  for (const token of [d,e]) await menu(token,1,map,409);
  const entries = [entry(map,5,{left:1,spectated:2,played:2})];
  const playing = await check(entries);
  assert.equal(playing.uniquePlayers,2);
  assert.deepEqual(playing.liveMaps,[{map,liveGames:2,livePlayers:1,liveSpectators:1,liveInMenu:0}]);
  await send(d,3,exit);
  await send(e,3,{...exit,spectator:true});
  assert.equal((await check(entries)).liveGames,0);
  advance(2*3600000);
  await check(entries);
});

test('menu timeouts are inferred and reversible, follow the entry UTC day and persist past page expiry', async t => {
  const {advance,send,menu,open,check} = menuSetup(t);
  const a = await open(), b = await open(), c = await open();
  await send(c,2,{active:false,left:true});
  const pending = entry('frontenac',3,{pending:2,left:1});
  await check([pending],1);
  advance(20000);
  await menu(a,2);
  assert.equal((await check([],1)).liveInMenu,1);
  await check([pending],7);
  advance(60000);
  assert.equal((await check([pending])).liveInMenu,0);
  advance(30*60000-60000-10000);
  await check([entry('frontenac',3,{pending:1,left:1,timedOut:1})]);
  advance(20000);
  await check([entry('frontenac',3,{timedOut:2,left:1})]);
  await menu(a,3);
  await check([entry('frontenac',3,{pending:1,left:1,timedOut:1})]);
  await send(a,4,{active:true,map:'frontenac',spectator:true});
  const resolved = entry('frontenac',3,{spectated:1,left:1,timedOut:1});
  await check([resolved]);
  await check([],1);
  advance(2*3600000);
  await menu(b,2,'frontenac',401);
  await check([resolved]);
  await check([resolved]); // A second read follows the cleanup of expired page tokens.
  advance(7*86400000);
  await check([],7);
  await check([resolved],30);
  advance(23*86400000);
  await check([],30);
});

test('games opened before the map update are counted without guessing their map', async t => {
  const {get,anonymous,db,read} = setup(t);
  let now = Date.parse('2026-01-01T13:00:00Z');
  t.mock.method(Date,'now',()=>now);
  const visitor = 'c'.repeat(64);
  async function open() {
    const response = await anonymous(visit,{visitor,game:true});
    assert.equal(response.status,200);
    const {token} = await response.json();
    assert.match(token,/^[a-f0-9]{64}$/);
    return token;
  }
  const a = await open(), b = await open();
  assert.notEqual(a,b);
  const signal = async (token,seq,active=true) => (await anonymous(pulse,{token,seq,active})).status;
  const check = async (liveGames,livePlayers) => assert.deepEqual(await (await get(live)).json(),
    {asOf:new Date(now).toISOString(),...noLive,liveGames,livePlayers,
      liveMaps:liveGames ? [{map:null,liveGames,livePlayers,liveSpectators:0,liveInMenu:0}] : []});
  assert.deepEqual((await read()).audience,{uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:0,...noLive});
  await check(0,0);
  assert.equal(await signal(a,1),204);
  assert.equal(await signal(b,1),204);
  await check(2,1);
  assert.deepEqual((await read()).audience,{uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:1,
    ...noLive,liveGames:2,livePlayers:1,liveMaps:[{map:null,liveGames:2,livePlayers:1,liveSpectators:0,liveInMenu:0}]});
  now += 20000;
  assert.equal(await signal(a,3,false),204);
  assert.equal(await signal(a,2),409);
  assert.equal(await signal(a,3),409);
  await check(1,1);
  now += 39999;
  await check(1,1);
  now += 2;
  await check(0,0);
  assert.equal(await signal(a,4),204);
  await check(1,1);
  for (const table of ['solo_visitors','solo_presence']) {
    const data = JSON.stringify(db.prepare('SELECT * FROM '+table).all());
    for (const key of [visitor,a,b,email,'user-a']) assert.ok(!data.includes(key));
  }
  now += 2*3600000+1;
  assert.equal(await signal(a,5),401);
  assert.deepEqual((await read()).audience,{uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:1,...noLive});
  assert.equal(db.prepare('SELECT COUNT(*) n FROM solo_presence').get().n,0);
});

// Optional release gate. Intercept every browser request, including media
// ranges, and use a fresh in-memory DB. No credentials or live requests.
if (packaged && process.env.CHOKEPOINT_ASSET_PACKS) test('isolated official-origin gameplay reaches the owner dashboard through the packaged Worker', async t => {
  const {chromium} = await import('playwright');
  const fs = await import('node:fs/promises');
  const {env,db,read} = setup(t);
  env.BUCKET = {async get(key,{range}) {
    assert.match(key,/^game\/[0-9a-f]{64}$/);
    const handle = await fs.open(process.env.CHOKEPOINT_ASSET_PACKS+'/'+key.slice(5));
    try {
      const bytes = Buffer.alloc(range.length);
      const {bytesRead} = await handle.read(bytes,0,range.length,range.offset);
      assert.equal(bytesRead,range.length);
      return {body:bytes};
    } finally { await handle.close(); }
  }};
  const browser = await chromium.launch({channel:'chrome',args:['--host-resolver-rules=MAP * ~NOTFOUND']});
  t.after(()=>browser.close());
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width:1280,height:800},locale:'en-CA'});
  const api = [], errors = [];
  let who = identity;
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'webdriver',{get:()=>false});
    Object.defineProperty(Element.prototype,'requestPointerLock',{value:undefined});
  });
  await page.route('**/*',async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) { errors.push('external '+url.origin); return route.abort(); }
    const headers = {...request.headers(),...who};
    const response = await packaged.fetch(new Request(url,{
      method:request.method(),headers,body:request.postDataBuffer()
    }),env);
    if (url.pathname.startsWith('/api/')) api.push([url.pathname,response.status]);
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
      body:Buffer.from(await response.arrayBuffer())});
  });
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(45000);
  await page.goto(origin+'/#options');
  await page.waitForSelector('#share-analytics:enabled');
  assert.equal(await page.isChecked('#share-analytics'),true);
  assert.deepEqual(api,[]);
  // A public visit needs no account. The same browser can then sign in
  // without creating a second visitor or joining account data to activity.
  who = {};
  const launcher = page.waitForResponse(r=>r.url()===origin+visit);
  await page.goto(origin+'/index.html');
  assert.equal((await launcher).status(),204);
  assert.deepEqual((await read()).audience,
    {uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:0,...noLive});
  who = identity;
  const match = origin+'/chokepoint.html?map=frontenac&variant=defusal&team=OPS&ops=2&mrc=1&takeover=manual&policy=scripted';
  const nextPulse = test => page.waitForResponse(r=>r.url()===origin+pulse && test(r.request().postDataJSON()));
  async function openTitle(url,entries) {
    const map = new URL(url).searchParams.get('map');
    const visitResponse = page.waitForResponse(r=>r.url()===origin+visit);
    const menuResponse = nextPulse(body=>body.active && body.menu && body.map===map);
    await page.goto(url);
    await page.waitForFunction(()=>window.__ready || window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    assert.ok(await page.evaluate(()=>window.CPSoloAnalytics.enabled && !!window.__G.soloAnalytics));
    assert.equal((await visitResponse).status(),200);
    assert.equal((await menuResponse).status(),204);
    const {audience,mapEntries} = await read();
    assert.deepEqual(audience.liveMaps,[menuMap(map)]);
    assert.equal(audience.liveInMenu,1);
    assert.equal(audience.liveGames,1);
    assert.deepEqual(mapEntries,entries);
  }
  // Choose Spectator on the title screen, which leaves team=OPS in the URL.
  await openTitle(match,[entry('frontenac',1,{pending:1})]);
  await page.click('[data-s="title"] [data-team="spectator"]');
  const watching = nextPulse(body=>body.active && body.spectator);
  await page.click('[data-s="title"] [data-act="deploy"]');
  assert.equal((await watching).status(),204);
  assert.deepEqual((await read()).audience,
    {uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:0,...noLive,liveGames:1,liveSpectators:1,
      liveMaps:[{map:'frontenac',liveGames:1,livePlayers:0,liveSpectators:1,liveInMenu:0}]});
  assert.deepEqual((await read()).mapEntries,[entry('frontenac',1,{spectated:1})]);
  const stoppedWatching = nextPulse(body=>!body.active);
  await page.evaluate(()=>window.__G.game.pause());
  assert.equal((await stoppedWatching).status(),204);
  assert.deepEqual((await read()).audience,
    {uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:0,...noLive});
  assert.deepEqual(api.filter(([path])=>path!==pulse && path!==visit),[]);
  await openTitle(match,[entry('frontenac',2,{spectated:1,pending:1})]);
  const deployed = nextPulse(body=>body.active && !body.menu && !body.spectator);
  await page.click('[data-s="title"] [data-act="deploy"]');
  await page.waitForFunction(()=>window.__G.matchRounds.state.phase==='live');
  assert.equal((await deployed).status(),204);
  assert.deepEqual((await read()).audience,
    {uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:1,...noLive,liveGames:1,livePlayers:1,
      liveMaps:[{map:'frontenac',liveGames:1,livePlayers:1,liveSpectators:0,liveInMenu:0}]});
  const matches = entry('frontenac',2,{spectated:1,played:1});
  assert.deepEqual((await read()).mapEntries,[matches]);
  const stopped = nextPulse(body=>!body.active);
  const reportResponse = page.waitForResponse(r=>r.url()===origin+intake);
  await page.evaluate(()=>{
    const r=window.__G.matchRounds;
    const ally=r.state.players.find(p=>p.team==='OPS' && !p.human);
    const enemy=r.state.players.find(p=>p.team==='MRC');
    if (!r.damageEnvironment('human',1000) || !r.takeOver(ally.id) ||
        !r.damageEnvironment(enemy.id,1000)) throw Error('Takeover scenario failed');
  });
  assert.equal((await reportResponse).status(),204);
  assert.equal((await stopped).status(),204);
  assert.deepEqual((await read()).audience.liveMaps,[]);
  const result = db.prepare('SELECT reports,completed,won,deaths,takeovers FROM solo_daily').get();
  assert.deepEqual({...result},{reports:1,completed:1,won:1,deaths:1,takeovers:1});
  await page.goto(origin+'/admin');
  await page.waitForSelector('#export:enabled',{timeout:8000});
  assert.match(await page.locator('#report tbody').innerText(),/Frimas/);
  assert.deepEqual(await page.locator('#audience dd').allTextContents(),['1','0','1','1','0','0','0','0']);
  assert.deepEqual(await page.locator('#map-entry-totals dd').allTextContents(),['2','1','1','0','0','0']);
  assert.deepEqual(api.filter(([path])=>path!==pulse && path!==visit),[[intake+'/session',200],[intake,204],[access,200]]);
  who = {};
  await openTitle(origin+'/chokepoint.html?map=proving-grounds&variant=practice',
    [matches,entry('proving-grounds',1,{pending:1})]);
  const started = nextPulse(body=>body.active && !body.menu && !body.spectator);
  await page.click('[data-s="title"] [data-act="deploy"]');
  assert.equal((await started).status(),204);
  assert.deepEqual((await read()).audience.liveMaps,
    [{map:'proving-grounds',liveGames:1,livePlayers:1,liveSpectators:0,liveInMenu:0}]);
  await page.waitForFunction(()=>window.__G.game.run.time>1);
  const paused = nextPulse(body=>!body.active);
  await page.evaluate(()=>window.__G.game.pause());
  assert.equal((await paused).status(),204);
  assert.deepEqual((await read()).audience,
    {uniqueVisitors:1,returningVisitors:0,visits:1,uniquePlayers:1,...noLive});
  const drills = entry('proving-grounds',1,{played:1});
  await openTitle(match,[{...matches,entered:3,pending:1},drills]);
  await page.click('[data-s="title"] [data-team="spectator"]');
  assert.deepEqual((await read()).audience.liveMaps,[menuMap('frontenac')]);
  const backToLauncher = page.waitForResponse(r=>r.url()===origin+visit && !r.request().postDataJSON().game);
  await page.click('[data-s="title"] .cz-return');
  await page.waitForURL(url=>url.pathname==='/index.html');
  assert.equal((await backToLauncher).status(),204);
  assert.deepEqual((await read()).mapEntries,[{...matches,entered:3,left:1},drills]);
  assert.deepEqual((await read()).audience.liveMaps,[]);
  assert.equal(api.filter(([path])=>path===intake+'/session').length,1);
  who = identity;
  const before = api.length;
  await page.goto(origin+'/#options');
  await page.uncheck('#share-analytics');
  assert.equal(await page.evaluate(()=>localStorage.getItem('chokepoint.solo.visitor.v1')),null);
  await page.goto(origin+'/chokepoint.html?map=frontenac&variant=defusal');
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.CPSoloAnalytics.enabled),false);
  await page.click('[data-s="title"] [data-act="deploy"]');
  await page.waitForFunction(()=>window.__G.game.state==='playing' && window.__G.game.run.time>1);
  await page.goto(origin+'/#options');
  assert.equal(await page.isChecked('#share-analytics'),false);
  assert.deepEqual(api.slice(before),[]);
  who = guest;
  const denied = await page.evaluate(async()=> {
    const response = await fetch('/admin',{cache:'no-store'});
    return [response.status,await response.text()];
  });
  assert.deepEqual(denied,[403,'']);
  assert.deepEqual(errors,[]);
});
