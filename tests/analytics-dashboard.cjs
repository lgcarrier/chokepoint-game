// Local Chrome, intercepted routes only. The fixture never reaches a running Worker or database.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const root = path.join(__dirname,'..');
const origin = 'http://127.0.0.1:19997';
const shots = process.env.CHOKEPOINT_SHOTS;
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";
const asOf = '2026-06-16T15:30:00.000Z';
const day = i => new Date(Date.parse(asOf)-i*86400000).toISOString().slice(0,10);
const marker = '<img onerror=alert(1)>';
const audience = days => ({uniqueVisitors:days*34,returningVisitors:days*11,visits:days*62,uniquePlayers:days*21});
const live = {liveGames:15,livePlayers:10,liveSpectators:2,liveInMenu:1,liveMaps:[
  {map:'frontenac',livePlayers:5,liveSpectators:2,liveInMenu:1,liveGames:8},
  {map:'chasm',livePlayers:3,liveSpectators:0,liveInMenu:0,liveGames:3},
  {map:'proving-grounds',livePlayers:2,liveSpectators:0,liveInMenu:0,liveGames:2},
  {map:'basilique',livePlayers:0,liveSpectators:1,liveInMenu:0,liveGames:2}
]};
const refreshed = {liveGames:3,livePlayers:2,liveSpectators:0,liveInMenu:0,liveMaps:[
  {map:'dry-dock',livePlayers:2,liveSpectators:0,liveInMenu:0,liveGames:2},{map:null,livePlayers:1,liveSpectators:0,liveInMenu:0,liveGames:1}
]};
const menu = {liveGames:1,livePlayers:0,liveSpectators:0,liveInMenu:1,liveMaps:[
  {map:'frontenac',livePlayers:0,liveSpectators:0,liveInMenu:1,liveGames:1}
]};
const watching = {liveGames:1,livePlayers:0,liveSpectators:1,liveInMenu:0,liveMaps:[
  {map:'frontenac',livePlayers:0,liveSpectators:1,liveInMenu:0,liveGames:1}
]};
const entries = [
  {map:'frontenac',entered:20,played:10,spectated:4,pending:3,left:2,timedOut:1},
  {map:'chasm',entered:10,played:4,spectated:3,pending:0,left:1,timedOut:2}
];
const pending = {map:'frontenac',entered:1,played:0,spectated:0,pending:1,left:0,timedOut:0};
const started = {...pending,pending:0,spectated:1};
function sample(i,map,mode,n,override={}) {
  const practice = mode==='practice';
  return {
    day:day(i),map,mode,variant:mode,team:practice ? 'practice' : 'OPS',ops:practice ? 0 : 5,mrc:practice ? 0 : 5,
    policy:practice ? 'none' : 'scripted',takeover:'off',reports:n+1,first:Math.ceil(n/3),completed:n,
    won:practice ? 0 : Math.floor(n*.6),seconds:115*n,deaths:n,takeovers:0,plants:0,defuses:0,rescues:0,
    vipEscapes:0,drills:practice ? 2*n : 0,stalledMs:practice ? 0 : 3000,routeFailures:practice ? 0 : 2,fps:60*n,fpsSamples:n,stalls:n,
    weapons:practice ? [] : [{id:'rh_45_covert',shots:30,hits:12,kills:3,headshots:2,damage:50,buys:1,ignored:marker}],
    ignored:marker,...override
  };
}
function fixtures(days) {
  const rows = [];
  for (let i=0;i<Math.min(days,7);i++) {
    rows.push(sample(i,'frontenac','defusal',[19,24,11,41,12,34,23][i],{takeover:'manual',takeovers:2,defuses:2}));
    rows.push(sample(i,'rig09','hostage',6+i,{ops:2,policy:'ml',rescues:3,takeover:'auto',takeovers:1}));
    rows.push(sample(i,'proving-grounds','practice',4));
    rows.push(sample(i,'basilique','vip',3,{team:'MRC',policy:'mixed',ops:3,mrc:3}));
  }
  rows.push(sample(0,'chasm','defusal',4,{fps:120,team:'MRC',plants:2,weapons:[
    {id:'kz_47',shots:19,hits:10,kills:1,buys:3},{id:'defusal_kit',buys:5},{id:marker,buys:1}
  ]}));
  return rows;
}

async function check(browser,mobile) {
  const page = await browser.newPage({locale:mobile?'fr-CA':'en-CA',isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',
    viewport:mobile ? {width:390,height:844} : {width:1366,height:900}});
  page.setDefaultTimeout(8000);
  const errors = [], calls = [], liveQueries = [];
  let scenario = 'normal', liveCalls = 0;
  await page.clock.install();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if (/Content Security Policy|Refused to/.test(msg.text())) errors.push(msg.text());});
  await page.route('**/*',async route=>{
    const req = route.request(), url = new URL(req.url());
    if (url.origin!==origin || req.method()!=='GET') {
      errors.push('Unexpected request');
      return route.abort();
    }
    const file = url.pathname;
    if (file==='/api/admin/analytics/live') {
      liveCalls++;
      liveQueries.push(url.search);
      if (scenario==='denied') return route.fulfill({status:403,body:marker});
      if (scenario==='offline') return route.fulfill({status:503,body:marker});
      const mapEntries = scenario==='empty' ? [started] : entries;
      return route.fulfill({json:{asOf:'2026-06-16T15:30:15Z',...(scenario==='empty' ? watching : refreshed),mapEntries,ignored:marker}});
    }
    if (file==='/api/admin/analytics') {
      const days = Number(url.searchParams.get('days')), after = Number(url.searchParams.get('after'));
      calls.push({days,after});
      if (scenario==='denied') return route.fulfill({status:403,body:marker});
      const rows = fixtures(days);
      const json = {asOf,days,rows:after ? rows.slice(3) : rows.slice(0,3),next:after ? null : 41,ignored:marker};
      if (!after) json.audience = {...audience(days),...live,ignored:marker,
        liveMaps:live.liveMaps.map(row=>({...row,ignored:marker}))};
      if (!after) json.mapEntries = entries.map(row=>({...row,ignored:marker}));
      if (scenario==='retired') {
        json.audience.liveMaps[1].map = 'furnace';
        json.mapEntries[1].map = 'furnace';
        json.rows = [rows[0],sample(0,'furnace','defusal',1)];
        json.next = null;
      }
      if (scenario==='empty') Object.assign(json,{rows:[],next:null,mapEntries:[pending],audience:{...audience(days),...menu}});
      if (scenario==='zero') Object.assign(json,{rows:[],next:null,mapEntries:[],audience:{...audience(0),liveGames:0,livePlayers:0,liveSpectators:0,liveInMenu:0,liveMaps:[]}});
      if (scenario==='bad-count') json.audience.returningVisitors=marker;
      if (scenario==='bad-map') json.audience.liveMaps[0].map=marker;
      if (scenario==='no-role') json.audience.liveMaps.at(-1).liveSpectators=0;
      if (scenario==='bad-total') json.audience.liveSpectators=1;
      if (scenario==='bad-roles') json.audience.liveMaps[0].livePlayers++;
      if (scenario==='missing-count') delete json.audience.liveSpectators;
      if (scenario==='bad-menu') delete json.audience.liveMaps[0].liveInMenu;
      if (scenario==='bad-entry') json.mapEntries[0].map=marker;
      if (scenario==='duplicate-entry') json.mapEntries.push(json.mapEntries[0]);
      if (scenario==='missing-entry') delete json.mapEntries[0].left;
      if (scenario==='bad-sum') json.mapEntries[0].spectated++;
      if (scenario==='bad-timeout') json.mapEntries[0].timedOut=-1;
      if (scenario==='stale-map') json.audience.liveMaps[0].liveGames++;
      if (scenario==='repeat') json.next=41;
      if (scenario==='large') json.next=after+1;
      if (scenario==='invalid') json.next='41';
      if (scenario==='low') Object.assign(json,{rows:[rows.at(-1)],next:null});
      return route.fulfill({json});
    }
    if (file==='/admin') return route.fulfill({path:path.join(root,'analytics/dashboard/index.html'),
      headers:{'Content-Security-Policy':csp},contentType:'text/html'});
    if (file==='/admin/admin.js'||file==='/admin/admin.css')
      return route.fulfill({path:path.join(root,'analytics/dashboard',path.basename(file))});
    if (file==='/registry.json'||file==='/assets/hud/items/index.js'||/^\/assets\/launcher\/vintage-maps\/[a-z0-9-]+\.jpg$/.test(file))
      return route.fulfill({path:path.join(root,file)});
    if (file!=='/favicon.ico') errors.push('Unexpected asset '+file);
    return route.fulfill({status:404});
  });
  const click = selector => mobile ? page.tap(selector) : page.click(selector);
  const view = name => click('[data-view='+name+']');
  const text = selector => page.locator(selector).innerText();
  const wait = () => page.waitForFunction(()=>document.querySelector('#refresh')?.disabled===false);
  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent('download'),click('#export')]);
    const contents = await readFile(await file.path(),'utf8');
    assert.ok(!contents.includes(marker));
    return JSON.parse(contents);
  };
  async function inspect(name) {
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow '+name);
    if (shots) await page.screenshot({path:path.join(shots,(mobile?'phone-':'desktop-')+name+'.png'),fullPage:true});
  }
  try {
    await page.goto(origin+'/admin');
    await wait();
    assert.deepEqual(calls,[{days:7,after:0},{days:7,after:41}]);
    assert.equal(await page.locator('[style],[onclick],script:not([src])').count(),0);
    assert.equal(await page.locator('html').getAttribute('lang'),mobile?'fr':'en');
    assert.equal(await page.locator('tbody tr').count(),5);
    assert.equal(await page.locator('#map option[value=furnace]').count(),0);
    assert.equal(await page.locator('.bar').count(),7);
    assert.match(await text('#audience'),mobile?/Visiteurs de retour/:/Returning visitors/);
    assert.deepEqual(await page.locator('#audience dd').allTextContents(),['238','77','434','147','15','10','2','1']);
    assert.deepEqual(await page.locator('#live-map-list strong').allTextContents(),
      ['Frimas',mobile?'Gouffre':'Chasm','Proving Grounds','Basilique']);
    assert.equal(await text('#live-map-list li:first-child p'),mobile?'5 joueurs · 2 spectateurs · 1 au menu · 8 parties':'5 players · 2 spectators · 1 in menu · 8 games');
    assert.equal(await text('#live-map-list li:nth-child(2) p'),mobile?'3 joueurs · 3 parties':'3 players · 3 games');
    assert.equal(await text('#live-map-list li:last-child p'),mobile?'1 spectateur · 2 parties':'1 spectator · 2 games');
    assert.equal(await text('#summary div:first-child dd'),String(fixtures(7).reduce((n,r)=>n+r.first,0)));
    assert.equal(await text('tbody tr:first-child td:first-child'),'Frimas');
    assert.ok(!(await text('body')).includes(marker));
    await inspect('maps');
    assert.equal(await text('#map-entry-period'),mobile?'7 jours':'7 days');
    assert.deepEqual(await page.locator('#map-entry-totals dd').allTextContents(),['30','14','7','3','3','3']);
    await click('#map-entry-breakdown summary');
    assert.deepEqual(await page.locator('#map-entry-list h3').allTextContents(),['Frimas',mobile?'Gouffre':'Chasm']);
    assert.deepEqual(await page.locator('#map-entry-list li:first-child dd').allTextContents(),['20','10','4','3','2','1']);
    await click('.entry-details details:last-child summary');
    assert.match(await text('.entry-details'),/30 minutes/);
    await inspect('entries');
    await click('.entry-details details:last-child summary');
    await click('#map-entry-breakdown summary');
    await click('#definitions');
    assert.match(await text('#counting'),/30 minutes/);
    await inspect('definitions');
    await click('#definitions');
    await page.selectOption('#metric','rounds');
    await click('.bar:first-of-type');
    assert.match(await text('#readout'),mobile?/Manches terminées/:/Rounds finished/);
    await page.selectOption('#metric','first');
    await click('[data-sort=seconds]');
    assert.equal(await text('tbody tr:first-child td:first-child'),mobile?'Gouffre':'Chasm');
    await click('tbody tr:first-child button');
    assert.equal(await page.locator('#map').inputValue(),'chasm');
    assert.equal(await page.locator('#group').inputValue(),'variant');
    assert.match(await text('#summary'),mobile?/Échantillon réduit/:/Small sample/);
    await click('#clear');
    for (const [group,count] of [['team',2],['mode',3],['squad',3]]) {
      await page.selectOption('#group',group);
      assert.equal(await page.locator('tbody tr').count(),count);
    }
    await view('bots');
    assert.match(await text('tbody'),/V3-B/);
    await page.selectOption('#group','takeover');
    assert.equal(await page.locator('tbody tr').count(),3);
    await view('practice');
    assert.equal(await page.locator('tbody tr').count(),1);
    assert.equal(await text('tbody tr td:nth-child(6)'),'56');
    await view('arsenal');
    assert.match(await text('tbody'),/40\s*%/);
    assert.ok(!(await text('tbody')).includes(marker));
    await inspect('arsenal');
    await view('performance');
    await page.selectOption('#policy','ml');
    assert.equal(await text('tbody tr td:nth-child(3)'),'60');
    const data = await download();
    assert.deepEqual(data.audience,audience(7));
    assert.deepEqual(data.live,{asOf,...live});
    assert.deepEqual(data.mapEntries,entries);
    assert.equal(data.rows.length,7);
    assert.ok(data.rows.every(row=>row.policy==='ml' && row.map==='rig09'));
    await page.selectOption('#map','frontenac');
    assert.ok(await page.locator('#report').isHidden());
    const filtered = await download();
    assert.deepEqual(filtered.rows,[]);
    assert.deepEqual(filtered.mapEntries,entries);
    assert.equal(await text('#uniqueVisitors'),'238');
    assert.equal(await page.locator('#live-map-list li').count(),4);
    await click('#clear');
    await click('#language');
    assert.equal(await page.locator('html').getAttribute('lang'),mobile?'en':'fr');
    assert.equal(await text('#live-map-list li:nth-child(2) strong'),mobile?'Chasm':'Gouffre');
    assert.equal(calls.length,2);
    await page.clock.fastForward(15000);
    await page.waitForFunction(()=>document.querySelector('#liveGames').textContent==='3');
    assert.equal(liveQueries.at(-1),'?days=7');
    await click('[data-days="30"]');
    await wait();
    assert.equal(await page.locator('.bar').count(),30);
    assert.equal(await text('#map-entry-period'),mobile?'30 days':'30 jours');
    if (mobile) await page.setViewportSize({width:320,height:650});
    await inspect('performance');
    if (mobile) {
      await click('#language');
      await inspect('performance-fr');
      await click('#language');
    }
    await page.clock.fastForward(15000);
    await page.waitForFunction(()=>document.querySelector('#liveGames').textContent==='3');
    assert.equal(liveQueries.at(-1),'?days=30');
    await click('[data-days="1"]');
    await wait();
    assert.equal(await page.locator('.bar').count(),4);
    assert.equal(await text('#uniqueVisitors'),'34');
    scenario = 'retired';
    await click('#refresh');
    await wait();
    const retired = mobile ? 'Furnace' : 'Fournaise';
    assert.equal(await text('#map option[value=furnace]'),retired);
    assert.equal(await text('#live-map-list li:nth-child(2) strong'),retired);
    assert.equal(await page.locator('#map-entry-list h3').last().textContent(),retired);
    assert.equal(await page.locator('img[src*="furnace"]').count(),0);
    assert.deepEqual((await download()).rows.map(row=>row.map),['frontenac','furnace']);
    if (!mobile) await click('#language');
    for (const key of ['zero','empty']) {
      scenario = key;
      await click('#refresh');
      await wait();
      assert.match(await text('#notice'),/No gameplay reports/);
      assert.ok(await page.locator('#report').isHidden());
      assert.ok(await page.locator('#audience').isVisible());
      assert.equal(await text('#uniqueVisitors'),key==='empty'?'34':'0');
      assert.equal(await page.locator('#live-map-list li').count(),key==='empty'?1:0);
      if (key==='zero') {
        assert.equal(await text('#live-maps-status'),'No games in progress');
        assert.deepEqual(await page.locator('#map-entry-totals dd').allTextContents(),['0','0','0','0','0','0']);
        assert.ok(await page.locator('#map-entry-breakdown').isHidden());
      }
      const data = await download();
      assert.deepEqual(data.rows,[]);
      assert.deepEqual(data.audience,audience(key==='empty'?1:0));
      assert.deepEqual(data.mapEntries,key==='empty'?[pending]:[]);
      if (key==='empty') {
        assert.deepEqual(await page.locator('#live dd').allTextContents(),['1','0','0','1']);
        assert.equal(await text('#live-map-list p'),'1 in menu · 1 game');
        assert.deepEqual(await page.locator('#map-entry-totals dd').allTextContents(),['1','0','0','1','0','0']);
        await click('#map-entry-breakdown summary');
        await inspect('empty');
        await page.clock.fastForward(15000);
        await page.waitForFunction(()=>document.querySelector('#liveSpectators').textContent==='1');
        assert.equal(liveQueries.at(-1),'?days=1');
        assert.deepEqual(await page.locator('#live dd').allTextContents(),['1','0','1','0']);
        assert.deepEqual(await page.locator('#map-entry-list dd').allTextContents(),['1','0','1','0','0','0']);
        assert.equal(await text('#live-map-list strong'),'Frimas');
        assert.equal(await text('#live-map-list p'),'1 spectator · 1 game');
        const updated = await download();
        assert.deepEqual(updated.live,{asOf:'2026-06-16T15:30:15.000Z',...watching});
        assert.deepEqual(updated.mapEntries,[started]);
        assert.equal(await page.locator('#live-map-list img').count(),1);
        assert.ok(await page.locator('#report').isHidden());
      }
    }
    for (const [key,pattern] of [['denied',/Owner access/],['repeat',/unavailable/],
      ['bad-count',/unavailable/],['bad-map',/unavailable/],['stale-map',/unavailable/],
      ['no-role',/unavailable/],['bad-total',/unavailable/],['bad-roles',/unavailable/],['missing-count',/unavailable/],
      ['bad-menu',/unavailable/],['bad-entry',/unavailable/],['duplicate-entry',/unavailable/],
      ['missing-entry',/unavailable/],['bad-sum',/unavailable/],['bad-timeout',/unavailable/],
      ['invalid',/unavailable/],['large',/Too many/]]) {
      const before = calls.length;
      scenario = key;
      await click('#refresh');
      await wait();
      assert.match(await text('#notice'),pattern);
      assert.ok(await page.locator('#report').isHidden());
      assert.ok(await page.locator('#audience').isHidden());
      assert.ok(await page.locator('#map-entries').isHidden());
      assert.ok(await page.locator('#export').isDisabled());
      assert.equal(await page.locator('tbody tr').count(),0);
      if (key==='large') assert.equal(calls.length-before,50);
    }
    scenario = 'low';
    await click('#refresh');
    await wait();
    await view('arsenal');
    assert.ok(!/%/.test(await text('tbody')),'accuracy must stay hidden under 20 shots');
    const before = calls.length;
    await page.clock.fastForward(15000);
    await page.waitForFunction(()=>document.querySelector('#liveGames').textContent==='3');
    assert.equal(await text('#livePlayers'),'2');
    assert.equal(await text('#liveSpectators'),'0');
    assert.deepEqual(await page.locator('#live-map-list strong').allTextContents(),['Dry Dock','Unknown map']);
    assert.equal(await text('#live-time'),'15:30:15 UTC');
    assert.equal(await text('#uniqueVisitors'),'34');
    assert.equal(calls.length,before);
    assert.deepEqual((await download()).live,{asOf:'2026-06-16T15:30:15.000Z',...refreshed});
    scenario = 'offline';
    await page.clock.fastForward(15000);
    await page.waitForFunction(()=>document.querySelector('#liveGames').textContent==='—');
    assert.equal(await text('#liveSpectators'),'—');
    const offline = await download();
    assert.equal(offline.live,null);
    assert.equal(offline.mapEntries,null);
    assert.ok(await page.locator('#map-entries').isHidden());
    assert.equal(await page.locator('#live-map-list li').count(),0);
    assert.equal(await text('#uniqueVisitors'),'34');
    const hide = hidden => page.evaluate(value=>{
      Object.defineProperty(document,'hidden',{configurable:true,value});
      document.dispatchEvent(new Event('visibilitychange'));
    },hidden);
    const inactive = liveCalls;
    await hide(true);
    await page.clock.fastForward(60000);
    assert.equal(liveCalls,inactive);
    scenario = 'denied';
    await hide(false);
    await page.waitForSelector('#audience',{state:'hidden'});
    assert.match(await text('#notice'),/Owner access/);
    assert.ok(await page.locator('#export').isDisabled());
    assert.equal(await page.locator('tbody tr').count(),0);
    assert.equal(await page.locator('#uniqueVisitors').textContent(),'');
    assert.equal(await page.locator('#map-entry-list').textContent(),'');
    await page.clock.fastForward(60000);
    assert.equal(liveCalls,inactive+1);
    assert.deepEqual(errors,[]);
    console.log(mobile?'Mobile':'Desktop','dashboard passed');
  } finally { await page.context().close(); }
}
(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await check(browser,false); await check(browser,true); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
