// Run against a served build. Capture the inspector independently, then use
// the normal Proving Grounds controls to reach the very same animation cel.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function compare(browser, operator, item, ratio) {
  const page = await browser.newPage({viewport:{width:1920,height:1080}, deviceScaleFactor:1});
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  try {
    const frame = item + '/attach/1';
    const inspector = new URL('inspector.html', base);
    inspector.search = new URLSearchParams({operator, item, action:'attach', frame:2, ratio});
    await page.goto(inspector.href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(id => document.getElementById('weapon')?.dataset.frame === id, frame);
    const {width, height, png} = await page.locator('#weapon').evaluate(canvas =>
      ({width:canvas.width, height:canvas.height, png:canvas.toDataURL()}));
    if (ratio === '16:9') assert.deepEqual([width,height], [1920,1080]);
    const [x,y] = ratio.split(':').map(Number);
    assert.ok(Math.abs(width - height*x/y) <= 1, 'Inspector canvas must match ' + ratio);

    await page.setViewportSize({width,height});
    const game = new URL('chokepoint.html', base);
    game.search = new URLSearchParams({map:'proving-grounds', variant:'practice', weapon:item,
      operator, look:'drag', q:'low', dynres:0, dbg:1, noaudio:1, seed:18});
    await page.goto(game.href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__fatal || window.__ready);
    assert.equal(await page.evaluate(() => window.__fatal), null);
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(id => __G.game.state === 'playing' && !__G.inventory.state().busy &&
      __G.cp.diagnostics.frame?.startsWith(id + '/idle/'), item);
    // Freeze after the real draw finishes so even a slow GPU can't skip the cel.
    await page.evaluate(() => { __G.matchQA.manual = true; });
    await page.keyboard.press('t');
    const state = await page.evaluate(target => {
      const {matchQA, cp:{diagnostics}} = __G;
      for (let i = 0; i < 60 && diagnostics.frame !== target; i++) matchQA.step();
      return {frame:diagnostics.frame, operator:diagnostics.operator, errors:Object.keys(matchQA.errors)};
    }, frame);
    assert.deepEqual(state, {frame, operator, errors:[]});

    // Map lighting changes RGB. Compare the full alpha silhouettes in screen
    // coordinates, allowing a small number of antialiasing differences.
    const result = await page.locator('#vintage-weapon').evaluate(async (live, png) => {
      const image = new Image();
      image.src = png;
      await image.decode();
      const {width,height} = live;
      if (image.width !== width || image.height !== height) throw Error('Viewport mismatch');
      const preview = document.createElement('canvas');
      preview.width = width;
      preview.height = height;
      preview.getContext('2d').drawImage(image,0,0);
      const pixels = c => c.getContext('2d').getImageData(0,0,width,height).data;
      const a = pixels(live), b = pixels(preview);
      let ink = 0, different = 0;
      for (let i = 3; i < a.length; i += 4) {
        if (a[i] >= 128) ink++;
        if ((a[i] >= 128) !== (b[i] >= 128)) different++;
      }
      return {ink, different};
    }, png);
    assert.ok(result.ink > 5000 && result.ink < width*height/2, 'Expected a visible weapon over transparency');
    assert.ok(result.different <= result.ink*.001, frame + ' silhouette mismatch ' + JSON.stringify(result));
    assert.deepEqual(errors, []);
    console.log(operator, frame, ratio, result);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    await compare(browser, 'c_squadron', 'rh_45_covert', '16:9');
    await compare(browser, 'cold_front', 'kestrel_m4', '4:3');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
