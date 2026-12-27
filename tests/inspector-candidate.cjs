// Opt-in check against the matching approved art bake and a local game server.
// Simulate a changed pose and a missing checkout in the browser only.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const url = new URL('inspector.html?operator=c_squadron&item=rh_45_covert&action=attach&frame=2', base);
const root = '/__candidate/assets/vintage/';
const pistol = 'pistols/original/rh_45_covert';

async function inspect(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(30000);
  const errors = [], paths = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => paths.add(new URL(request.url()).pathname));
  const el = id => page.locator('#'+id);
  const ready = () => page.waitForSelector('#workspace[aria-busy=false] #weapon[data-frame]');
  const select = async mode => {
    await page.locator('[data-mode="'+mode+'"]').click();
    await ready();
    assert.equal(new URL(page.url()).searchParams.get('mode') || 'production',mode);
    assert.equal(await el('candidate-screen').isVisible(),mode === 'comparison');
  };
  const pixelKey = id => el(id).evaluate(async canvas => {
    const data = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    // Canvas readback can switch Chrome from GPU to software filtering.
    // Compare every alpha byte, independent of RGB rounding at blend edges.
    const alpha = new Uint8Array(data.length/4);
    for (let i=0; i<alpha.length; i++) alpha[i] = data[4*i+3];
    if (!alpha.some(x => x)) throw Error('Empty first-person layer');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',alpha))).join('.');
  });
  const pair = async frame => {
    const values = await page.evaluate(() => ['weapon','candidate-weapon'].map(id => {
      const layer = document.getElementById(id);
      return [layer.dataset.frame,layer.width,layer.height];
    }));
    assert.deepEqual(values[0],values[1]);
    if (frame) assert.equal(values[0][0],frame);
  };
  const requested = file => assert.ok(paths.has(root+file),'Missing candidate request for '+file);

  await page.goto(url.href);
  await ready();
  const production = await pixelKey('weapon');
  assert.ok(!Array.from(paths).some(path => path.startsWith(root)));
  assert.ok(paths.has('/assets/vintage/'+pistol+'.webp'));
  const match = u => u.pathname === root+pistol+'.json';
  const [response] = await Promise.all([
    page.waitForResponse(r => match(new URL(r.url()))),
    select('candidate')
  ]);
  const manifest = await response.json();
  requested(pistol+'.webp');
  requested('weapons/rh_45_covert.webp');
  assert.equal(await pixelKey('weapon'),production);
  await el('pass').click();
  await select('comparison');
  assert.equal(await el('pass').getAttribute('aria-pressed'),'true');
  await pair('rh_45_covert/attach/1');
  assert.equal(await pixelKey('weapon'),production);
  assert.equal(await pixelKey('candidate-weapon'),production);

  // Move only the second attachment cel. The cache must refresh even when
  // the bake revision is unchanged, and the production pane must stay put.
  manifest.clips.attach[1].ox -= 18;
  await page.route(match,route => route.fulfill({json:manifest}));
  const reload = async () => {
    await Promise.all([page.waitForResponse(r => match(new URL(r.url()))), el('reload-candidate').click()]);
    await ready();
  };
  await reload();
  await pair('rh_45_covert/attach/1');
  assert.equal(await pixelKey('weapon'),production);
  const changed = await pixelKey('candidate-weapon');
  assert.notEqual(changed,production);
  await select('candidate');
  assert.equal(await pixelKey('weapon'),changed);
  await select('production');
  assert.equal(await el('pass').getAttribute('aria-pressed'),'false');
  assert.equal(await pixelKey('weapon'),production);
  await select('comparison');
  await page.unroute(match);
  await reload();
  assert.equal(await pixelKey('candidate-weapon'),production);

  await el('next').click();
  await pair('rh_45_covert/attach/2');
  await el('play').click();
  await page.waitForFunction(() => document.getElementById('weapon').dataset.frame !== 'rh_45_covert/attach/2');
  await el('play').click();
  await pair();
  await el('scrub').evaluate(input => { input.value = '140'; input.dispatchEvent(new Event('input')); });
  await pair('rh_45_covert/attach/1');
  await page.locator('[data-ratio="4:3"]').click();
  await pair('rh_45_covert/attach/1');
  assert.equal(await el('weapon').evaluate(canvas => canvas.width),1440);
  await el('guides').click();
  await el('nvg').click();
  await page.locator('[data-color="#65cf79"]').click();
  for (const id of ['screen','candidate-screen']) {
    assert.equal(await el(id).locator('canvas:visible').count(),2);
    assert.ok(await el(id).locator('.cp-nvg-screen').isVisible());
    assert.equal(await el(id).evaluate(s => getComputedStyle(s).backgroundColor),'rgb(101, 207, 121)');
  }
  await page.reload();
  await ready();
  assert.ok(await el('candidate-screen').isVisible());
  await pair('rh_45_covert/attach/1');
  await el('nvg').click();
  await el('guides').click();

  // Check shared layers and special paths that don't use an ordinary pistol sheet.
  for (const suffix of ['', '_suppressed']) {
    const variant = 'ballistic_shield_rh_45_covert'+suffix;
    await el('item').selectOption(variant);
    await ready();
    await el('actions').locator('button').filter({hasText:'Raise shield'}).click();
    await ready();
    await pair('ballistic_shield/ballistic_shield_up/0');
    requested('weapons/'+variant+'.webp');
  }
  await el('item').selectOption('c4');
  await ready();
  requested('equipment/c_squadron/c4.webp');
  requested('weapons/c4.webp');
  await el('actions').locator('button').filter({hasText:'Plant'}).click();
  await ready();
  await pair('c4/plant/0');
  assert.equal(await pixelKey('weapon'),await pixelKey('candidate-weapon'));
  await el('item').selectOption('defuse');
  await ready();
  requested('equipment/c_squadron/defuse-c4.webp');
  for (const skin of ['red_cell','vip']) {
    await el('operator').selectOption(skin);
    await ready();
    requested('equipment/'+skin+'/defuse-c4.webp');
    await el('actions').locator('button').filter({hasText:'Without kit · full'}).click();
    await ready();
    await pair('defuse/nokit_full/0');
    assert.equal(await pixelKey('weapon'),await pixelKey('candidate-weapon'));
  }
  // Both the practice and match charges use the live code and LED overlay.
  await el('item').selectOption('c4');
  await ready();
  await el('operator').selectOption('jackal_crew');
  await ready();
  await el('actions').locator('button').filter({hasText:'Plant'}).click();
  await ready();
  await pair('c4/plant/0');
  requested('ui/c4-overlay.json');
  requested('ui/c4-overlay-glyphs.png');
  requested('ui/c4-overlay-led.png');
  await el('item').selectOption('apex_338');
  await ready();
  await el('actions').locator('button').filter({hasText:'Scope 2'}).click();
  await ready();
  await pair('apex_338/scope/2');
  await page.waitForFunction(() => {
    const scope = document.querySelector('#candidate-screen .cp-scope');
    return !scope.hidden && getComputedStyle(scope).backgroundImage.includes('/__candidate/assets/vintage/ui/apex_338-scope.png');
  });

  // Simulate a partial bake with just the sidearm. Old shield files still
  // exist on disk but are outside this run and must not appear in either pane.
  const statusURL = '**/__candidate/status.json*';
  await page.route(statusURL,async route => {
    const report = await (await route.fetch()).json();
    await route.fulfill({json:{...report,items:['rh_45_covert']}});
  });
  await page.goto(url.href+'&mode=comparison');
  await ready();
  assert.match(await el('build-info').textContent(), /9 views/);
  assert.equal(await el('pass').getAttribute('aria-pressed'),'true');
  await el('item').selectOption('ballistic_shield_rh_45_covert');
  await el('loading').filter({hasText:/does not include/}).waitFor();
  assert.equal(await el('candidate-weapon').getAttribute('data-frame'),null);
  await select('production');
  assert.equal(await el('item').inputValue(),'ballistic_shield_rh_45_covert');
  await page.unroute(statusURL);

  await page.route(statusURL,route =>
    route.fulfill({json:{available:false,items:[],failed:[],revision:''}}));
  await page.goto(url.href+'&mode=candidate');
  await el('loading').filter({hasText:/candidate unavailable/i}).waitFor();
  assert.equal(await el('weapon').getAttribute('data-frame'),null);
  await select('production');
  assert.equal(await pixelKey('weapon'),production);
  assert.deepEqual(errors,[]);
  console.log('Candidate bake, isolated refresh, synchronized playback, overlays and missing-art handling passed.');
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
