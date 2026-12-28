// Run against the local C+ comparison. --quick checks instrumentation only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const { promisify } = require('node:util');
const exec = promisify(require('node:child_process').execFile);
const { chromium } = require('playwright');

const origin = process.env.CHOKEPOINT_PLUS_URL || 'http://127.0.0.1:8774/';
const quick = process.argv.includes('--quick');
const repeats = quick ? 1 : 3;
const duration = quick ? 1600 : 4800;
const output = 'output/playwright/operator-plus/' + (quick ? 'smoke' : 'benchmark');
const roots = { c:'/__tailored/roster/', plus:'/__plus/roster/', d8:'/__stride/' };
const first = 'moretti_twin_40', second = 'kestrel_m4_suppressed';
const viewport = { width:1280, height:720 };
const round = n => Math.round(n * 100) / 100;
const mib = n => round(n / 1048576);
const median = list => {
  const a = [...list].sort((x,y) => x-y);
  return round((a[Math.floor(a.length/2)] + a[Math.floor((a.length-1)/2)]) / 2);
};

// Query only child PIDs belonging to this dedicated Chrome instance. RSS
// includes decoded bitmaps and native memory invisible to the JS heap gauge.
async function memory(session) {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const types = new Map(processInfo.map(p => [p.id, p.type]));
  const { stdout } = await exec('ps', ['-o','pid=,rss=', '-p', [...types.keys()].join(',')]);
  let tree = 0, renderers = 0, gpu = 0;
  for (const row of stdout.trim().split('\n')) {
    const [id, kib] = row.trim().split(/\s+/).map(Number);
    if (!types.has(id)) continue;
    tree += kib;
    if (types.get(id) === 'renderer') renderers += kib;
    if (types.get(id) === 'GPU') gpu += kib;
  }
  assert(tree > 0 && renderers > 0, 'Could not sample browser RSS');
  return { time:Date.now(), tree:round(tree / 1024), renderers:round(renderers / 1024), gpu:round(gpu / 1024) };
}

// Install before navigation. Separate the first correct frame from the end
// of the boot screen's fixed fade. Reuse the same visual check after a swap.
function observe({ art, root, first }) {
  performance.setResourceTimingBufferSize(10000);
  const current = () => window.__G?.scene?.getObjectByName('Operator clip preview');
  function correct(mesh, item, clip='crouchWalk') {
    const p = mesh?.userData;
    const url = mesh?.material.map?.userData.sourceURL || '';
    return mesh?.visible && !p.loading && p.art === art && p.item === item &&
      p.clip === clip && p.direction === 1 && p.elevation === 'level' &&
      url.includes(root) && url.includes(item) && __G.spectator.target?.skin === 'cold_front';
  }
  const probe = window.coldFrontProbe = { current, correct };
  let mesh;
  function watch() {
    if (window.__ready) mesh ??= current();
    if (correct(mesh, first)) {
      probe.firstMs ??= performance.now();
      if (document.getElementById('boot')?.hidden) {
        probe.readyMs = performance.now();
        return;
      }
    }
    requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);
}

// Manual spectator mode submits the scene through spectator.draw() rather
// than the simulation clock. Count RAF intervals with an actual WebGL draw.
async function measure({ art, first, second, duration }) {
  const { current, correct, firstMs, readyMs } = window.coldFrontProbe;
  const mesh = current(), { renderer } = __G;
  const tick = __spectator.state().tick;
  const next = () => new Promise(resolve => requestAnimationFrame(resolve));
  const playing = () => {
    if (__G.bench || !__G.matchQA.manual || __G.matchQA.skipRender ||
        document.hidden || __G.game.state !== 'playing' || tick !== __spectator.state().tick)
      throw Error('Scene changed during measurement');
  };
  playing();
  const start = await next(), gaps = [], seen = new Set();
  let previous = start, calls = renderer.info.render.frame, steps = 0, frame = mesh.userData.frame;
  while (previous - start < duration) {
    const now = await next();
    if (now - start > duration + 5000) throw Error('Renderer stopped drawing');
    if (renderer.info.render.frame === calls) continue;
    calls = renderer.info.render.frame;
    if (!correct(mesh, first)) throw Error('Wrong Cold Front artwork during measurement');
    const index = mesh.userData.frame;
    seen.add(index);
    steps += (index - frame + 8) % 8;
    frame = index;
    gaps.push(now - previous);
    previous = now;
  }
  playing();
  const atlasBytes = mesh.userData.atlasBytes;
  const heapBytes = performance.memory.usedJSHeapSize;
  async function change(selector, value, clip) {
    const input = document.querySelector(selector);
    const start = performance.now();
    input.value = value;
    if (input.value !== value) throw Error('Missing option ' + value);
    input.dispatchEvent(new Event('change', { bubbles:true }));
    while (!correct(current(), second, clip)) {
      await next();
      if (performance.now() - start > 15000) throw Error('Failed to display ' + value);
    }
    return { start, ms:performance.now() - start, atlasBytes:current().userData.atlasBytes };
  }
  const swap = await change('[data-ab=gear]', second, 'crouchWalk');
  const swapEpoch = performance.timeOrigin + performance.now();
  // Only C+ loads an extra page when the moving reload is selected.
  const reload = art !== 'd8' && await change('[data-ab=pose]', 'crouchWalkReload', 'crouchWalkReload');
  playing();
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const scene = {
    gpu:gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    quality:__G.quality.name, buffer:[gl.drawingBufferWidth, gl.drawingBufferHeight],
    tick, camera:__G.camera.position.toArray(), fov:__G.camera.fov,
    players:__G.matchRounds.state.players.length
  };
  const resources = performance.getEntriesByType('resource').map(r => ({
    path:new URL(r.name).pathname, start:r.startTime, end:r.responseEnd,
    body:r.encodedBodySize, transfer:r.transferSize
  }));
  return { scene, firstMs, readyMs, heapBytes, atlasBytes, swap, swapEpoch, reload, resources,
    startEpoch:performance.timeOrigin + start, endEpoch:performance.timeOrigin + previous,
    gaps, steps, seen:[...seen].sort(), errors:[...__G.matchRounds.diagnostics().actors.errors,
      ...Object.keys(__G.matchQA.errors)] };
}

function summarize(data, art, rss, steady) {
  const { gaps, steps, seen, resources, reload } = data;
  assert.deepEqual(seen, [0,1,2,3,4,5,6,7]);
  assert.deepEqual(data.errors, []);
  assert.equal(data.scene.players, 10);
  assert(data.atlasBytes > 0 && data.swap.atlasBytes > 0 && data.heapBytes > 0);
  const elapsed = gaps.reduce((sum, n) => sum + n, 0);
  const cadence = steps * 1000 / elapsed;
  assert(Math.abs(cadence - 10) < 1, 'Crouch walk played at ' + cadence + ' Hz');
  gaps.sort((a,b) => a-b);
  const percentile = p => round(gaps[Math.ceil(p * gaps.length)-1]);
  for (const [id, root] of Object.entries(roots))
    if (id !== art) assert(!resources.some(r => r.path.startsWith(root)), 'Parallel artwork was loaded: ' + id);
  const hero = resources.filter(r => r.path.startsWith(roots[art]));
  const load = hero.filter(r => r.start < data.swap.start);
  const swap = hero.filter(r => r.start >= data.swap.start && (!reload || r.start < reload.start));
  const extra = hero.filter(r => reload && r.start >= reload.start);
  assert(load.some(r => r.path.includes(first)) && swap.some(r => r.path.includes(second)));
  assert(!load.some(r => r.path.includes(second)), 'The second weapon was prefetched');
  if (art === 'd8') for (const group of [load, swap])
    assert.equal(new Set(group.map(r => r.path)).size, 64, 'Expected one complete painted cycle');
  if (art === 'plus') {
    assert(extra.some(r => r.path.endsWith('.motion.webp')), 'Moving reload never loaded the secondary page');
    assert(reload.atlasBytes > data.swap.atlasBytes);
  }
  const sum = (rows, key) => mib(rows.reduce((n, r) => n + r[key], 0));
  const firstRequest = Math.min(...load.map(r => r.start));
  assert(data.firstMs >= firstRequest && data.readyMs >= data.firstMs);
  return {
    readyMs:round(data.readyMs), firstFrameMs:round(data.firstMs),
    artMs:round(data.firstMs - firstRequest), swapMs:round(data.swap.ms),
    artMiB:sum(load, 'body'), artTransferMiB:sum(load, 'transfer'), swapMiB:sum(swap, 'body'),
    swapAtlasMiB:mib(data.swap.atlasBytes),
    ...(reload && {reloadMs:round(reload.ms), reloadMiB:sum(extra, 'body'), reloadAtlasMiB:mib(reload.atlasBytes)}),
    pageTransferMiB:sum(resources.filter(r => r.end <= data.readyMs), 'transfer'),
    atlasMiB:mib(data.atlasBytes), heapMiB:mib(data.heapBytes),
    treeRssMiB:median(steady.map(v => v.tree)), peakRssMiB:Math.max(...rss.map(v => v.tree)),
    renderersRssMiB:median(steady.map(v => v.renderers)), gpuRssMiB:median(steady.map(v => v.gpu)),
    frames:gaps.length, fps:round(1000 * gaps.length / elapsed), animationHz:round(cadence),
    p95Ms:percentile(.95), p99Ms:percentile(.99), worstMs:percentile(1),
    over50ms:gaps.filter(ms => ms > 50).length
  };
}

async function visit(page, session, art, errors) {
  const rss = [];
  const url = new URL(origin);
  url.search = new URLSearchParams({ art, trial:1, item:first, noaudio:1, dir:1, detail:0, elevation:'level' });
  let pending;
  const timer = setInterval(() => {
    if (!pending) pending = memory(session).then(v => rss.push(v), e => errors.push(e.message))
      .finally(() => { pending = null; });
  }, 300);
  try {
    await page.goto(url.href, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() => window.coldFrontProbe.readyMs);
    await page.waitForTimeout(900);
    const data = await page.evaluate(measure, { art, first, second, duration });
    assert.deepEqual(errors, []);
    const steady = rss.filter(({time}) => time >= data.startEpoch && time <= data.endEpoch);
    assert(steady.length >= 3, 'Too few RSS samples');
    return { scene:data.scene, metrics:summarize(data, art, rss.filter(v => v.time <= data.swapEpoch), steady) };
  } catch (error) {
    console.error(art, errors, await page.evaluate(() => ({
      path:location.pathname, mesh:window.coldFrontProbe?.current()?.userData, ready:window.__ready
    })).catch(() => null));
    throw error;
  } finally {
    clearInterval(timer);
    await pending;
    await page.goto('about:blank');
  }
}

function writeReport(report) {
  fs.writeFileSync(output+'.json', JSON.stringify(report,null,2)+'\n');
  if (quick) return;
  const { scene, method } = report;
  const labels = { c:'C', plus:'C+', d8:'D8' };
  const table = (header, keys, rows=report.medians) => [
    '| Art | Cache | '+header+' |', '|---|---|'+keys.map(() => '---:|').join(''),
    ...rows.map(row => '| '+[labels[row.art], row.cache, ...keys.map(key => row[key] ?? '—')].join(' | ')+' |')
  ].join('\n');
  const lines = [
    '# Cold Front · C, C+ and D8', '',
    'Medians of '+report.repeats+' trials per condition, rotating the version order. '+method.scene,
    'Chrome '+report.chrome+' · '+report.device+' · '+scene.buffer.join(' × ')+' · '+scene.quality+' · tick '+scene.tick+'.',
    'This isolates one actor. It cannot predict frame rate in a live firefight or the cost of an entire D8 roster.',
    '', '## Opening with the Moretti Twin .40', '', method.startup, '',
    table('First frame ms | Ready ms | Art ms | Art MiB | Art transfer MiB | Atlas MiB',
      ['firstFrameMs','readyMs','artMs','artMiB','artTransferMiB','atlasMiB']),
    '', method.art, 'The C atlas includes secondary actions. C+ defers some of them. D8 loads 64 paintings and packs their visible areas into a temporary atlas.',
    '', '## Steady crouch walk', '',
    table('FPS | p95 ms | p99 ms | Browser RSS MiB | Peak RSS MiB | JS heap MiB',
      ['fps','p95Ms','p99Ms','treeRssMiB','peakRssMiB','heapMiB']),
    '', method.fps, method.memory,
    '', '## Switching to the suppressed Kestrel M4', '', method.switch, '',
    table('Swap ms | Art MiB | Atlas MiB | Reload ms | Extra MiB | Expanded atlas MiB',
      ['swapMs','swapMiB','swapAtlasMiB','reloadMs','reloadMiB','reloadAtlasMiB']),
    '', '[Individual trials and measurement details](./benchmark.json)', ''
  ];
  fs.writeFileSync(output+'.md', lines.join('\n'));
}

async function main() {
  const variants = Object.keys(roots);
  const runs = [], medians = [];
  fs.mkdirSync('output/playwright/operator-plus', { recursive:true });
  const report = {
    mode:quick ? 'smoke' : 'benchmark', platform:os.platform() + ' ' + os.release() + ' ' + os.arch(),
    device:os.cpus()[0].model, ramMiB:mib(os.totalmem()), viewport, duration, repeats, first, second,
    method:{
      scene:'One animated Cold Front in a paused 5v5 Frimas spectator scene, high quality, no dynamic resolution or audio. Same nine other actors. D8 covers the crouch walk only.',
      startup:'Each cold trial starts a fresh local Chrome profile. Warm navigation reuses the HTTP cache. Times run from navigation through scripted spectator setup to the first matching frame. Ready also requires boot overlay dismissal.',
      art:'Art time starts with the first candidate resource request and ends on the first matching frame. Art size is encoded response bodies before weapon switch. Transfer is Resource Timing transferSize including header estimates. Page transfer counts completed subresources through ready.',
      switch:'Suppressed Kestrel selected after the Moretti loop. C and C+ then activate the moving reload. Reload MiB counts additional encoded response bodies. Reload atlas MiB includes all active Kestrel pages. Live C+ prefetch can hide some of this cost.',
      memory:'Active source atlas at 4 bytes per pixel. Sampled RSS via ps every 300 ms for all Chrome CDP process IDs including renderers and GPU. Shared pages can count twice. Steady RSS is the median during playback. Peak RSS is sampled through weapon switch. Heap is usedJSHeapSize after playback.',
      fps:'After a 900 ms settle, only animation callbacks with a new WebGL render count during the '+duration+' ms sample. Percentiles use nearest ranks within each run. Summary values are medians of runs.'
    },
    medians, runs
  };
  for (let cycle = 0; cycle < repeats; cycle++) {
    // Rotate first position across trials. No other artwork or test tabs
    // coexist in a browser. Reuse its HTTP cache only within a cold/warm pair.
    for (let i = 0; i < variants.length; i++) {
      const art = variants[(i + cycle) % variants.length];
      // Use a throwaway profile with a normal HTTP disk cache. An incognito
      // context can evict the hero art before a single map reload.
      const context = await chromium.launchPersistentContext('', {
        channel:process.env.CHROME_CHANNEL || 'chrome', viewport, deviceScaleFactor:1, locale:'en-CA',
        args:['--enable-precise-memory-info','--disk-cache-size=268435456']
      });
      try {
        const browser = context.browser(), page = context.pages()[0];
        report.chrome = browser.version();
        const session = await browser.newBrowserCDPSession();
        const errors = [];
        page.setDefaultTimeout(60000);
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
        await page.addInitScript(observe, { art, root:roots[art], first });
        for (const cache of ['cold','warm']) {
          const { scene, metrics } = await visit(page, session, art, errors);
          report.scene ??= scene;
          assert.deepEqual(scene, report.scene, 'Camera, renderer, or match changed between trials');
          assert.equal(metrics.artTransferMiB === 0, cache === 'warm', 'Unexpected candidate HTTP cache state');
          runs.push({ cycle:cycle+1, art, cache, ...metrics });
          console.log(cycle+1, art, cache, metrics.readyMs+' ms', metrics.artTransferMiB+' MiB art',
            metrics.treeRssMiB+' MiB RSS', metrics.fps+' FPS');
        }
      } finally { await context.close(); }
    }
  }
  for (const art of variants) for (const cache of ['cold','warm']) {
    const group = runs.filter(r => r.art === art && r.cache === cache);
    const summary = { art, cache };
    for (const key of Object.keys(group[0]))
      if (!['cycle','art','cache'].includes(key)) summary[key] = median(group.map(r => r[key]));
    medians.push(summary);
  }
  writeReport(report);
  console.log(output+'.json');
  if (!quick) console.log(output+'.md');
}

module.exports={memory,median,round};
if(require.main===module)main().catch(error => { console.error(error); process.exitCode = 1; });
