// Against a served game build: CHOKEPOINT_URL=http://127.0.0.1:8768 node tests/solo-performance-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

async function check(browser, map, variant, locale, width, height, post) {
  const page = await browser.newPage({ locale, viewport: { width, height }, deviceScaleFactor: 1.25 });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const url = new URL('chokepoint.html', process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
    url.search = new URLSearchParams({ map, variant, q:'low', look:'drag', bots:'tactical', post, dynres:0 });
    await page.goto(url.href);
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(() => window.__G?.game.state === 'playing' && window.__frames > 12);
    assert.equal(await page.locator('#solo-performance').count(), 0);
    await page.keyboard.press('p');
    await page.click('[data-s=paused] [data-act=settings]');
    const toggle = page.locator('#s-performance');
    const save = page.locator('#s-performance-save');
    assert.equal(await page.locator('#l-performance').innerText().then(s => s.toLowerCase()),
      locale === 'fr-CA' ? 'suivi des performances' : 'performance monitor');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await save.isVisible(), false);
    await page.click('[data-act=close-panel]');
    await page.click('[data-s=paused] [data-act=resume]');
    const meter = page.locator('#solo-performance');
    await meter.waitFor();
    await page.waitForFunction(frame => window.__frames >= frame + 15, await page.evaluate(() => window.__frames));
    if (variant !== 'practice') await page.waitForFunction(() => window.__G.matchRounds.botCpuMs > 0);
    const screen = await meter.boundingBox();
    assert(screen && screen.x >= 0 && screen.x + screen.width <= width + 1 && screen.y + screen.height <= height + 1);
    assert.match(await meter.textContent(), /[FI]PS.*×.*%\np95 \/ p99/);
    if (process.env.CHOKEPOINT_SHOTS) {
      await fs.mkdir(process.env.CHOKEPOINT_SHOTS, { recursive: true });
      await page.screenshot({ path: process.env.CHOKEPOINT_SHOTS + '/perf-' + map + '.png' });
    }
    const live = await page.evaluate(() => {
      const { render, renderer } = window.__G;
      const view = renderer.domElement;
      const observer = new MutationObserver(() => {});
      observer.observe(view, { attributes:true, attributeFilter:['width','height'] });
      render.resize();
      render.resize();
      const repeatedWrites = observer.takeRecords().length;
      const res = render.stats().res;
      const buffer = [view.width, view.height];
      view.style.width = (view.clientWidth - 20) + 'px';
      render.resize();
      const changedWrites = observer.takeRecords().length;
      observer.disconnect();
      view.style.width = '';
      render.resize();
      return { res, buffer, repeatedWrites, changedWrites, advanced:render.advanced };
    });
    assert.equal(live.repeatedWrites, 0);
    assert.equal(live.changedWrites, 2);
    assert.equal(live.advanced, !!post);
    await page.keyboard.press('p');
    await page.click('[data-s=paused] [data-act=settings]');
    assert.equal(await meter.isVisible(), false);
    assert.match(await page.locator('#s-performance-note').innerText(), /Stalls|Blocages/);
    if (process.env.CHOKEPOINT_SHOTS)
      await page.screenshot({ path: process.env.CHOKEPOINT_SHOTS + '/perf-settings-' + map + '.png' });
    const [download] = await Promise.all([page.waitForEvent('download'), save.click()]);
    assert.equal(download.suggestedFilename(), 'chokepoint-performance.json');
    const report = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
    assert(report.frames >= 15);
    assert(report.fps > 0 && report.frameP99Ms >= report.frameP95Ms && report.frameP95Ms > 0);
    assert(report.meanUpdateMs >= 0 && report.meanRenderMs >= 0);
    if (variant === 'practice') assert.equal(report.meanBotMs, null);
    else assert(Number.isFinite(report.meanBotMs) && report.meanBotMs >= 0);
    assert.deepEqual(report.resolution, live.res);
    assert.deepEqual(report.drawingBuffer, live.buffer);
    assert.equal(report.scalePct, Math.round(100 * live.res[0] / (width * 1.25)));
    assert.doesNotMatch(JSON.stringify(report), /url|token|name|seed|invite|map|device|userAgent/i);
    await toggle.click();
    assert.equal(await meter.count(), 0);
    assert.equal(await save.isVisible(), false);
    assert.deepEqual(await page.evaluate(() => window.__errors), []);
    assert.deepEqual(errors, []);
    console.log(map, locale, { ...live, ...report });
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless:true });
  try {
    await check(browser, 'frontenac', 'defusal', 'en-CA', 960, 540, 1);
    await check(browser, 'proving-grounds', 'practice', 'fr-CA', 640, 420, 0);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
