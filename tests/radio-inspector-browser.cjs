// Always use a fresh profile. Inspect the real audio graph without touching user reviews.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const url = new URL('radio-inspector.html',base);
const folder = 'output/playwright/radio-inspector/';

async function inspect(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(12000);
  const errors = [], requests = [];
  page.on('pageerror',error => errors.push(error.message));
  page.on('request',req => { if (req.url().includes('/assets/radio/')) requests.push(req.url()); });
  await page.addInitScript(() => {
    window.plays = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.context instanceof AudioContext) {
        window.plays.push({id:document.getElementById('player').dataset.id,
          duration:this.buffer.duration,state:this.context.state,rate:this.playbackRate.value,offset:args[1]});
      }
      return start.apply(this,args);
    };
  });
  const el = id => page.locator('#'+id);
  const click = id => el(id).click();
  const loaded = () => page.waitForSelector('#player[aria-busy=false] #play:enabled');
  const current = () => el('player').getAttribute('data-id');
  const plays = () => page.evaluate(() => window.plays);
  const select = async (id,value) => { await el(id).selectOption(value); await loaded(); };
  const press = async key => { await page.keyboard.press(key); await loaded(); };
  const versions = el('effects').locator('button');
  const choose = async id => { await el('library').locator('button[data-item="'+id+'"]').click(); await loaded(); };
  const version = async i => { await versions.nth(i).click(); await loaded(); };
  const shot = name => page.screenshot({path:folder+name+'.png',animations:'disabled'});
  const playing = () => page.waitForSelector('#play[aria-label=Pause]');
  await page.goto(url.href);
  await loaded();
  assert.equal(await page.title(),'Radio Inspector · Chokepoint');
  assert.equal(await el('progress').textContent(),'0 / 132');
  assert.equal(await el('library').locator('button').count(),33);
  assert.equal(await current(),'radio/coverme/en/OPS');
  assert.equal(requests.length,1,'Only the selected recording should load');
  assert.equal((await plays()).length,0);
  assert.deepEqual(await versions.locator('q').allTextContents(),
    ['Watch my back!','Watch my blind side!','Mes arrières !','Protège-moi !']);
  await shot('overview');
  await click('loop');
  await click('play');
  await playing();
  assert.equal((await plays())[0].state,'running');
  await page.locator('[data-mode=radio]').click();
  await loaded();
  await playing();
  const [raw,radio] = await plays();
  assert.equal(radio.id,raw.id);
  assert.ok(Math.abs(radio.duration-raw.duration-.11)<.0001);
  assert.equal(requests.length,1);
  await click('play');
  await click('loop');
  await version(3);
  assert.equal(await current(),'radio/coverme/fr-CA/MRC');
  assert.equal(await el('effect').textContent(),'Protège-moi !');
  await press('ArrowDown');
  assert.equal(await current(),'radio/takepoint/fr-CA/MRC');
  await press('ArrowUp');
  await press('ArrowLeft');
  assert.equal(await current(),'radio/coverme/fr-CA/OPS');
  await press('ArrowRight');
  await press('d');
  await el('note').fill('Écouter le début');
  await page.locator('#review-form [type=submit]').click();
  assert.equal(await el('progress').textContent(),'1 / 132');
  await page.reload();
  await loaded();
  assert.equal(await current(),'radio/coverme/fr-CA/MRC');
  assert.equal(await page.locator('[data-mode=radio]').getAttribute('aria-pressed'),'true');
  assert.match(await el('review-status').textContent(),/Defect.*Écouter/);
  await page.locator('[data-mode=source]').click();
  await loaded();
  assert.equal((await plays()).length,0);
  await click('checklist');
  await el('search').fill('ecouter debut');
  await el('filter').selectOption('defect');
  assert.equal(await el('results').locator('button').count(),1);
  const download = page.waitForEvent('download');
  await click('export');
  const file = await download;
  assert.equal(file.suggestedFilename(),'chokepoint-radio-reviews.json');
  await el('results').locator('button').click();
  await loaded();
  await click('review-status');
  await click('reset');
  assert.equal(await el('progress').textContent(),'0 / 132');
  await click('checklist');
  await el('upload').setInputFiles(await file.path());
  await el('storage').getByText(/Imported 1 review/).waitFor();
  await page.keyboard.press('Escape');
  await el('query').fill('protege-moi');
  assert.equal(await versions.count(),1);
  await el('query').fill('no-such-message');
  assert.ok(await el('empty').isVisible());
  await el('empty').locator('button').click();
  await loaded();
  await choose('coverme');
  await select('speed','1.5');
  await click('batch');
  await page.waitForSelector('#batch[aria-pressed=false]');
  assert.deepEqual((await plays()).map(p => p.id),
    ['en/OPS','en/MRC','fr-CA/OPS','fr-CA/MRC'].map(part => 'radio/coverme/'+part));
  assert.equal(await el('progress').textContent(),'1 / 132','A batch does not auto-approve');
  await select('language','fr-CA');
  await select('category','Objectives');
  await select('team','MRC');
  assert.equal(await versions.count(),1);
  await select('scope','all');
  assert.equal(await el('scope').locator('option:checked').textContent(),'All results (4)');
  await click('batch');
  await playing();
  await click('flag');
  assert.equal(await el('batch').getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Escape');
  await select('team','');
  await select('language','');
  await choose('planted');
  await version(2);
  await select('scope','voice');
  const before = (await plays()).length;
  await click('batch');
  await page.waitForSelector('#batch[aria-pressed=false]');
  assert.deepEqual((await plays()).slice(before).map(p => p.id),
    ['planted','defused','rescued','hostagedown'].map(item => 'radio/'+item+'/fr-CA/OPS'));
  await select('category','');
  await select('language','fr-CA');
  await select('team','OPS');
  await select('state','unreviewed');
  await choose('coverme');
  await press('Shift+P');
  assert.equal(await current(),'radio/takepoint/fr-CA/OPS');
  assert.equal(await el('progress').textContent(),'2 / 132');
  await choose('takingfire');
  await select('team','');
  await page.locator('[data-mode=radio]').click();
  await loaded();
  await el('notice').waitFor({state:'hidden'});
  await shot('french');
  for (const [width,height] of [[1280,720],[1024,768],[812,700],[768,1024],[393,852],[360,740],[320,650]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const layout = await page.evaluate(() => {
      const root = document.documentElement;
      return [root.scrollWidth-innerWidth,root.scrollHeight-innerHeight,
        ...['effects','player','filters','monitor'].map(id => {
          const e = document.getElementById(id);
          return e.scrollWidth-e.clientWidth;
        })];
    });
    assert.ok(layout.every(n => n<=1),width+'px overflow '+layout);
    assert.ok((await el('effects').boundingBox()).height >= 55);
    if (width === 393) await shot('mobile');
  }
  await select('item','roger');
  assert.equal(await current(),'radio/roger/fr-CA/OPS');
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/radio/MRC/draw.wav',route => route.fulfill({status:503}),{times:1});
  await page.goto(url.href+'?take=radio/draw/en/MRC');
  await page.waitForFunction(() => document.getElementById('load').textContent.includes('503'));
  assert.ok(await el('pass').isDisabled());
  await version(1);
  assert.equal(await current(),'radio/draw/en/MRC');
  const checked = await page.evaluate(async () => {
    const {radioCatalog} = await import('/engine/audio/inspector-radio-catalog.js');
    const {createRadioLoader} = await import('/engine/audio/inspector-radio-player.js');
    const load = createRadioLoader(new OfflineAudioContext(1,1,48000));
    const takes = radioCatalog();
    for (const take of takes) {
      const source = await load(take,'source'), radio = await load(take,'radio');
      for (const clip of [source,radio]) {
        const samples = clip.getChannelData(0);
        if (!samples.every(Number.isFinite) || !samples.some(n => Math.abs(n)>.01))
          throw Error('Invalid recording '+take.id);
      }
      if (radio.length-source.length !== 5280 || await load(take,'radio') !== radio)
        throw Error('Invalid radio padding or cache '+take.id);
    }
    return takes.length;
  });
  assert.equal(checked,132);
  await page.getByRole('link',{name:'Sound inspector'}).click();
  await loaded();
  assert.equal(await el('progress').textContent(),'0 / 729');
  await page.getByRole('link',{name:'Radio inspector'}).click();
  await loaded();
  assert.equal(await el('progress').textContent(),'2 / 132');
  assert.deepEqual(errors,[]);
  console.log('132 recordings decoded in both modes. Navigation, voices, batches, notes, backups, retry and responsive layouts passed.');
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
