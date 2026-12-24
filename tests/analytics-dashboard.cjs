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
  rows.push(sample(0,'furnace','defusal',4,{fps:120,team:'MRC',plants:2,weapons:[
    {id:'kz_47',shots:19,hits:10,kills:1,buys:3},{id:'defusal_kit',buys:5},{id:marker,buys:1}
  ]}));
  return rows;
}

async function check(browser,mobile) {
  const page = await browser.newPage({locale:mobile?'fr-CA':'en-CA',isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',
    viewport:mobile ? {width:390,height:844} : {width:1366,height:900}});
  page.setDefaultTimeout(8000);
  const errors = [], calls = [];
  let scenario = 'normal';
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if (/Content Security Policy|Refused to/.test(msg.text())) errors.push(msg.text());});
  await page.route('**/*',async route=>{
    const req = route.request(), url = new URL(req.url());
    if (url.origin!==origin || req.method()!=='GET') {
      errors.push('Unexpected request');
      return route.abort();
    }
    const file = url.pathname;
    if (file==='/api/admin/analytics') {
      const days = Number(url.searchParams.get('days')), after = Number(url.searchParams.get('after'));
      calls.push({days,after});
      if (scenario==='denied') return route.fulfill({status:403,body:marker});
      const rows = fixtures(days);
      const json = {asOf,days,rows:after ? rows.slice(3) : rows.slice(0,3),next:after ? null : 41,ignored:marker};
      if (scenario==='empty') Object.assign(json,{rows:[],next:null});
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
    assert.equal(await page.locator('.bar').count(),7);
    assert.equal(await text('#summary div:first-child dd'),String(fixtures(7).reduce((n,r)=>n+r.first,0)));
    assert.equal(await text('tbody tr:first-child td:first-child'),'Frimas');
    assert.ok(!(await text('body')).includes(marker));
    await inspect('maps');
    await page.selectOption('#metric','rounds');
    await click('.bar:first-of-type');
    assert.match(await text('#readout'),mobile?/Manches terminées/:/Rounds finished/);
    await page.selectOption('#metric','first');
    await click('[data-sort=seconds]');
    assert.equal(await text('tbody tr:first-child td:first-child'),mobile?'Fournaise':'Furnace');
    await click('tbody tr:first-child button');
    assert.equal(await page.locator('#map').inputValue(),'furnace');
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
    const [download] = await Promise.all([page.waitForEvent('download'),click('#export')]);
    const contents = await readFile(await download.path(),'utf8');
    assert.ok(!contents.includes(marker));
    const data = JSON.parse(contents);
    assert.equal(data.rows.length,7);
    assert.ok(data.rows.every(row=>row.policy==='ml' && row.map==='rig09'));
    await page.selectOption('#map','frontenac');
    assert.ok(await page.locator('#report').isHidden());
    assert.ok(await page.locator('#export').isDisabled());
    await click('#clear');
    await click('#language');
    assert.equal(await page.locator('html').getAttribute('lang'),mobile?'en':'fr');
    assert.equal(calls.length,2);
    await click('[data-days="30"]');
    await wait();
    assert.equal(await page.locator('.bar').count(),30);
    if (mobile) await page.setViewportSize({width:320,height:650});
    await inspect('performance');
    if (mobile) {
      await click('#language');
      await inspect('performance-fr');
      await click('#language');
    }
    await click('[data-days="1"]');
    await wait();
    assert.equal(await page.locator('.bar').count(),4);
    if (!mobile) await click('#language');
    for (const [key,pattern] of [['empty',/No reports/],['denied',/Owner access/],['repeat',/unavailable/],
      ['invalid',/unavailable/],['large',/Too many/]]) {
      const before = calls.length;
      scenario = key;
      await click('#refresh');
      await wait();
      assert.match(await text('#notice'),pattern);
      assert.ok(await page.locator('#report').isHidden());
      assert.ok(await page.locator('#export').isDisabled());
      assert.equal(await page.locator('tbody tr').count(),0);
      if (key==='empty') await inspect('empty');
      if (key==='large') assert.equal(calls.length-before,50);
    }
    scenario = 'low';
    await click('#refresh');
    await wait();
    await view('arsenal');
    assert.ok(!/%/.test(await text('tbody')),'accuracy must stay hidden under 20 shots');
    assert.deepEqual(errors,[]);
    console.log(mobile?'Mobile':'Desktop','dashboard passed');
  } finally { await page.context().close(); }
}
(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await check(browser,false); await check(browser,true); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
