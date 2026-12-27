// Run against the local dev server, in a fresh profile with isolated reviews.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const folder = 'output/playwright/sound-inspector/';

async function inspect(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(8000);
  const errors = [], propRequests = [];
  page.on('pageerror',error => errors.push(error.message));
  page.on('request',req => {
    if (req.url().includes('/assets/vintage/props/')) propRequests.push(req.url());
  });
  // Observe the real running graph and output level, without substituting
  // a fake audio device or advancing the batch timer by hand.
  await page.addInitScript(() => {
    window.plays = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      const record = {id:document.querySelector('#player').dataset.id,
        loop:this.loop, rate:this.playbackRate.value, offset:args[1], state:this.context.state};
      window.plays.push(record);
      this.addEventListener('ended',() => record.ended = true);
      return start.apply(this,args);
    };
    const connect = GainNode.prototype.connect;
    GainNode.prototype.connect = function(to,...args) {
      if (to === this.context.destination) {
        const analyser = this.context.createAnalyser();
        connect.call(this,analyser);
        window.outputPeak = () => {
          const pcm = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(pcm);
          return Math.max(...pcm.map(Math.abs));
        };
      }
      return connect.call(this,to,...args);
    };
  });
  const el = id => page.locator('#'+id);
  const click = id => el(id).click();
  const key = name => page.keyboard.press(name);
  const current = () => el('player').getAttribute('data-id');
  const loaded = () => page.waitForSelector('#player[aria-busy=false] #play:enabled');
  const libraryItem = id => page.locator('#library button[data-item="'+id+'"]');
  const choose = async id => { await libraryItem(id).click(); await loaded(); };
  const artwork = () => page.locator('#art .cp-buy').getAttribute('data-item');
  const shot = name => page.screenshot({path:folder+name+'.png',animations:'disabled'});
  const press = async name => { await key(name); await loaded(); };
  const plays = () => page.evaluate(() => window.plays);
  const goto = async path => { await page.goto(new URL(path,base).href); await loaded(); };
  await goto('sound-inspector.html');
  const initial = await current();
  assert.equal((await plays()).length,0);
  assert.equal(await el('progress').textContent(),'0 / 729');
  assert.ok(await el('library').locator('button').count() >= 34);
  const icons = await page.evaluate(async () => {
    const {soundCatalog} = await import('/engine/audio/inspector-catalog.js');
    const takes = await soundCatalog();
    const failures = [];
    for (const button of document.querySelectorAll('#library button')) {
      const take = takes.find(t => t.item === button.dataset.item);
      const svg = button.querySelector('.cp-buy');
      if (!take.icon && !svg) continue;
      const image = svg?.querySelector('image');
      const rect = CPItemAtlas.sheets.buy.frames[take.icon];
      if (!rect || svg?.dataset.item !== take.icon || !image?.href.baseVal.endsWith('/assets/hud/items/buy_atlas.png') ||
          svg.getAttribute('visibility') === 'hidden' ||
          Number(image.getAttribute('x')) !== -rect[0] || Number(image.getAttribute('y')) !== -rect[1] ||
          image.parentNode.width.baseVal.value !== rect[2] || image.parentNode.height.baseVal.value !== rect[3])
        failures.push(take.item);
    }
    return failures;
  });
  assert.deepEqual(icons,[]);
  await shot('overview');

  await choose('kestrel_m4');
  assert.equal(await artwork(),'kestrel_m4');
  await click('loop');
  await click('play');
  await page.waitForFunction(() => window.outputPeak?.() > .005);
  await page.waitForTimeout(500);
  assert.equal(await el('play').getAttribute('aria-label'),'Pause');
  assert.equal((await plays())[0].loop,true);
  await key('Space');
  assert.equal(await el('play').getAttribute('aria-label'),'Play');
  await click('loop');
  await el('speed').selectOption('.25');
  await el('seek').evaluate(input => { input.value = .5; input.dispatchEvent(new Event('input')); });
  await click('play');
  await page.waitForFunction(() => window.plays.length === 2);
  const last = (await plays()).at(-1);
  assert.equal(last.state,'running');
  assert.equal(last.rate,.25);
  assert.ok(last.offset > .17 && last.offset < .19);
  await press('ArrowRight');
  assert.equal(await current(),'arsenal/kestrel_m4/shot/2');
  await press('ArrowDown');
  assert.equal(await current(),'arsenal/kestrel_m4/suppressed/1');
  assert.equal(await artwork(),'kestrel_m4_suppressed');
  await press('ArrowUp');
  await press('p');
  await press('n');
  assert.equal(await current(),'arsenal/kestrel_m4/shot/2');
  await key('d');
  await el('note').fill('Tail needs review');
  await page.locator('#review-form [type=submit]').click();
  assert.equal(await el('progress').textContent(),'2 / 729');
  await shot('review');
  await page.reload();
  await loaded();
  assert.match(await el('review-status').textContent(),/Defect.*Tail needs review/);
  await click('checklist');
  await el('search').fill('Kestrel tail');
  await el('filter').selectOption('defect');
  assert.equal(await el('results').locator('button').count(),1);
  const downloaded = page.waitForEvent('download');
  await click('export');
  const file = await (await downloaded).path();
  await el('results').locator('button').click();
  await loaded();
  await click('review-status');
  await click('reset');
  assert.equal(await el('progress').textContent(),'1 / 729');
  await click('checklist');
  await el('upload').setInputFiles(file);
  await page.waitForFunction(() => document.getElementById('storage').textContent.includes('Imported 2'));
  assert.equal(await el('results').locator('button').count(),1);
  await key('Escape');
  await el('query').fill('needs review');
  assert.equal(await el('effects').locator('button').count(),1);
  await el('query').fill('no such sound');
  assert.ok(await el('empty').isVisible());
  await el('empty').locator('button').click();
  await loaded();
  assert.equal(await current(),initial);
  await el('category').selectOption('Equipment');
  await choose('armor');
  assert.equal(await artwork(),'ballistic_vest');
  await choose('defusal_kit');
  assert.equal(await artwork(),'defusal_kit');
  await shot('equipment');
  await choose('smoke_grenade');
  assert.equal(await artwork(),'smoke_grenade');
  await el('effects').locator('button').nth(3).click();
  await loaded();
  assert.equal(await current(),'synth/smoke_grenade/smoke_hiss/1');
  await press('Shift+P');
  assert.equal(await current(),'synth/smoke_grenade/smoke_hiss/2');
  await el('state').selectOption('unreviewed');
  await click('pass');
  await loaded();
  assert.equal(await current(),'synth/smoke_grenade/smoke_hiss/3');
  await el('state').selectOption('');
  await choose('combat_knife');
  await el('scope').selectOption('effect');
  const before = (await plays()).length;
  await click('batch');
  await page.waitForSelector('#batch[aria-pressed=false]');
  assert.deepEqual((await plays()).slice(before).map(p => p.id),
    [1,2,3].map(n => 'synth/combat_knife/combat_knife_air/'+n));
  assert.equal(await el('progress').textContent(),'4 / 729');

  await el('scope').selectOption('all');
  await click('batch');
  await page.waitForSelector('#play[aria-label=Pause]');
  await click('flag');
  await page.waitForTimeout(900);
  assert.equal((await plays()).length,before+4);
  assert.equal(await el('batch').getAttribute('aria-pressed'),'false');
  await key('Escape');
  await click('batch');
  await page.waitForSelector('#play[aria-label=Pause]');
  await el('volume').focus();
  await key('Escape');
  assert.equal(await el('batch').getAttribute('aria-pressed'),'false');
  await el('category').selectOption('');
  await choose('kestrel_m4');
  await el('effects').locator('button').last().click();
  await loaded();
  const scroll = await el('effects').evaluate(e => e.scrollTop);
  await key('p');
  assert.equal(await el('effects').evaluate(e => e.scrollTop),scroll);
  await choose('kestrel_m4');
  for (const [width,height] of [[1280,720],[1024,768],[812,700],[768,1024],[393,852],[360,740],[320,650]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      return [root.scrollWidth-innerWidth,root.scrollHeight-innerHeight,
        ...['effects','player','filters'].map(id => {
          const e = document.getElementById(id);
          return e.scrollWidth-e.clientWidth;
        })];
    });
    assert.ok(overflow.every(n => n <= 1),width+'px overflow '+overflow);
    if (width === 393) {
      await el('notice').waitFor({state:'hidden'});
      await shot('mobile');
      await el('item').selectOption('c4');
      await loaded();
      assert.equal(await current(),'synth/c4/c4_plant/1');
      assert.equal(await artwork(),'c4');
      assert.ok(await page.locator('#art .cp-buy').isVisible());
    }
  }

  // A stale fetch cannot start playback or repaint over a newer selection.
  await page.setViewportSize({width:1280,height:800});
  let unblock;
  const hold = new Promise(resolve => { unblock = resolve; });
  const slow = '**/arsenal/volk_9x19.wav';
  await page.route(slow,async route => { await hold; await route.continue(); });
  const waiting = page.waitForRequest(slow);
  await libraryItem('volk_9x19').click();
  await waiting;
  await el('effects').locator('button').first().click();
  await choose('moretti_auto12');
  const now = (await plays()).length;
  const response = page.waitForResponse(slow);
  unblock();
  await response;
  await page.waitForTimeout(150);
  assert.equal(await current(),'mix/moretti_auto12/shot/1');
  assert.equal((await plays()).length,now);
  await page.route('**/arsenal/arden_57.wav',route => route.fulfill({status:503}),{times:1});
  await libraryItem('arden_57').click();
  await page.waitForFunction(() => document.getElementById('load').textContent.includes('503'));
  assert.ok(await el('pass').isDisabled());
  await el('effects').locator('button').first().click();
  await loaded();

  const checked = await page.evaluate(async () => {
    const {soundCatalog,createTakeLoader} = await import('/engine/audio/inspector-catalog.js');
    const ctx = new OfflineAudioContext(1,1,48000);
    const load = createTakeLoader(ctx), takes = await soundCatalog();
    for (const take of takes) {
      const clip = await load(take), pcm = clip.getChannelData(0);
      if (clip.numberOfChannels !== 1 || !pcm.every(Number.isFinite) || !pcm.some(x => Math.abs(x)>.001))
        throw Error('Invalid take '+take.id);
    }
    return takes.length;
  });
  assert.equal(checked,729);
  assert.deepEqual(propRequests,[],'The sound inspector must not load world pickup artwork');
  await choose('moretti_auto12');
  await page.getByRole('link',{name:'Animation inspector'}).click();
  await page.waitForSelector('#workspace[aria-busy=false] #weapon[data-frame]');
  assert.equal(await el('item').inputValue(),'moretti_auto12');
  await page.getByRole('link',{name:'Sound inspector'}).click();
  await loaded();
  assert.equal(await current(),'mix/moretti_auto12/shot/1');
  assert.deepEqual(errors,[]);
  console.log(checked,'takes decoded. Playback, batches, navigation, reviews, error recovery and layouts passed.');
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
