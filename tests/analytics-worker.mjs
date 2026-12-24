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
  const post = (path,payload,headers={}) => route(new Request(origin+path,{
    method:'POST',headers:{...identity,origin,'content-type':'application/json',...headers},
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
  return {db,env,get,post,issue,read:dashboard};
}

test('all admin documents and data require the configured owner and a matching pinned Sites identity', async t => {
  const {env,get,db} = setup(t);
  for (const headers of [{},{role:'owner'},guest,{'oai-authenticated-user-email':email}]) {
    for (const path of ['/admin','/admin/','/admin/admin.css','/admin/admin.js',access+'?owner=1']) {
      const res = await get(path,headers);
      assert.equal(res.status,403);
      assert.equal(await res.text(),'');
      assert.match(res.headers.get('cache-control'),/no-store/);
    }
  }
  assert.equal((await get(access)).status,403);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM solo_owner').get().n,0);
  env.ANALYTICS_OWNER_EMAIL = '';
  assert.equal((await get('/admin')).status,403);
  env.ANALYTICS_OWNER_EMAIL = email.toUpperCase();
  for (const path of ['/admin','/admin/','/admin/admin.css','/admin/admin.js',access]) {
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

test('all 65 official variants plus the practice scrimmage aggregate independently', async t => {
  const {post,issue,read} = setup(t);
  const cases = registry.flatMap(m=>m.variants.map(v=>[m.id,v.id,v.objective || v.id,v.side || 'OPS']));
  cases.push(['proving-grounds','scrimmage','defusal','MRC']);
  assert.equal(cases.length,66);
  for (const [map,variant,mode,team] of cases) {
    const practice = mode==='practice' ? {team:'practice',ops:0,mrc:0,won:0,policy:'none',
      takeover:'off',takeovers:0,routeFailures:0,stalledMs:0,drills:1} : {};
    const r = {...report,map,variant,mode,team,defuses:0,...practice};
    assert.equal((await post(intake,{seq:1,token:await issue(),report:r})).status,204,map+'/'+variant);
  }
  const {rows} = await read();
  assert.equal(rows.length,66);
  assert.equal(new Set(rows.map(row=>row.map)).size,20);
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
  const b = await (await get(access+'?days=1&after='+a.next)).json();
  assert.equal(b.rows.length,1);
  assert.equal(b.next,null);
});

// Optional release gate. Intercept every browser request, including media
// ranges, and use a fresh in-memory DB. No credentials or live requests.
if (packaged && process.env.CHOKEPOINT_ASSET_PACKS) test('isolated official-origin gameplay reaches the owner dashboard through the packaged Worker', async t => {
  const {chromium} = await import('playwright');
  const fs = await import('node:fs/promises');
  const {env,db} = setup(t);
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
  await page.goto(origin+'/chokepoint.html?map=frontenac&variant=defusal&team=OPS&ops=2&mrc=1&takeover=manual&policy=scripted');
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  assert.ok(await page.evaluate(()=>window.CPSoloAnalytics.enabled && !!window.__G.soloAnalytics));
  await page.click('[data-s="title"] [data-act="deploy"]');
  await page.waitForFunction(()=>window.__G.matchRounds.state.phase==='live');
  assert.deepEqual(api,[[intake+'/session',200]]);
  const reportResponse = page.waitForResponse(r=>r.url()===origin+intake);
  await page.evaluate(()=>{
    const r=window.__G.matchRounds;
    const ally=r.state.players.find(p=>p.team==='OPS' && !p.human);
    const enemy=r.state.players.find(p=>p.team==='MRC');
    if (!r.damageEnvironment('human',1000) || !r.takeOver(ally.id) ||
        !r.damageEnvironment(enemy.id,1000)) throw Error('Takeover scenario failed');
  });
  assert.equal((await reportResponse).status(),204);
  const result = db.prepare('SELECT reports,completed,won,deaths,takeovers FROM solo_daily').get();
  assert.deepEqual({...result},{reports:1,completed:1,won:1,deaths:1,takeovers:1});
  await page.goto(origin+'/admin');
  await page.waitForSelector('#export:enabled',{timeout:8000});
  assert.match(await page.locator('tbody').innerText(),/Frimas/);
  assert.deepEqual(api,[[intake+'/session',200],[intake,204],[access,200]]);
  await page.goto(origin+'/#options');
  await page.uncheck('#share-analytics');
  await page.goto(origin+'/chokepoint.html?map=frontenac&variant=defusal');
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.CPSoloAnalytics.enabled),false);
  await page.click('[data-s="title"] [data-act="deploy"]');
  await page.waitForFunction(()=>window.__G.game.state==='playing' && window.__G.game.run.time>1);
  await page.goto(origin+'/#options');
  assert.equal(await page.isChecked('#share-analytics'),false);
  assert.deepEqual(api,[[intake+'/session',200],[intake,204],[access,200]]);
  who = guest;
  const denied = await page.evaluate(async()=> {
    const response = await fetch('/admin',{cache:'no-store'});
    return [response.status,await response.text()];
  });
  assert.deepEqual(denied,[403,'']);
  assert.deepEqual(errors,[]);
});
