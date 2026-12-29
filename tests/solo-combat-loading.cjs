// Run on a served Solo build with a cold Chrome profile and real frame timing.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {writeFileSync} = require('node:fs');

function sample(cadence) {
  if (cadence) {
    // Exercise the slow-display path without changing the game's clocks.
    const frame = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => {
      const due = performance.now() + 1000 / cadence - 4;
      return frame(function wait(t) {
        if (performance.now() < due) frame(wait);
        else callback(t);
      });
    };
  }
  performance.setResourceTimingBufferSize(8192);
  const frames = [], phases = [], tasks = [], qualityChanges = [];
  new PerformanceObserver(list => {
    for (const t of list.getEntries()) tasks.push([t.startTime,t.duration]);
  }).observe({type:'longtask'});
  let last, frame, phase;
  function tick() {
    requestAnimationFrame(tick);
    const G = window.__G;
    if (!G?.matchRounds || frame === window.__frames) return;
    frame = window.__frames;
    const now = performance.now();
    const {human,state} = G.matchRounds;
    const next = G.game.state !== 'playing' ? G.game.state : !human.alive ? 'dead' : state.phase;
    if (phase !== next) phases.push([next,now]);
    if (qualityChanges.at(-1)?.[2] !== G.quality.name)
      qualityChanges.push([next,now,G.quality.name]);
    if (last) frames.push([now,now-last,next,G.cp.diagnostics.activeWeapon]);
    phase = next;
    last = now;
  }
  requestAnimationFrame(tick);
  window.combatReport = () => {
    const G = window.__G, gl = G.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const {actors,dropError,loadoutError} = G.matchRounds.diagnostics();
    const {state,footsteps,weapons,diegetic} = G.audio.diagnostics();
    return {build:window.CPGameplayBuild,frames,phases,tasks,qualityChanges, audio:{state,steps:footsteps.loaded,guns:weapons?.state,
      failed:diegetic.failedLoads,voices:G.matchRounds.radio.diagnostics().decoded},
      errors:[...window.__errors,...G.cp.diagnostics.errors,
      ...actors.errors,dropError,loadoutError].filter(Boolean),
      gpu:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      quality:G.quality.name, resolution:G.render.stats().res,
      resources:performance.getEntriesByType('resource').map(r =>
        [r.startTime,r.responseEnd,new URL(r.name).pathname,r.transferSize])};
  };
}

async function check() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720},locale:'en-CA'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if (r.status() >= 400) errors.push(r.status()+' '+new URL(r.url()).pathname);});
    page.setDefaultTimeout(90000);
    await page.addInitScript(sample,Number(process.env.CADENCE || 0));
    const url = new URL('chokepoint.html',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
    url.search = new URLSearchParams({map:process.env.MAP || 'frontenac',variant:process.env.VARIANT || 'defusal',
      team:process.env.TEAM || 'OPS',bots:'tactical',ops:5,mrc:5,look:'drag',seed:19});
    if (process.env.QUALITY) url.searchParams.set('q',process.env.QUALITY);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready || window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    if (process.env.EXPECTED_BUILD)
      assert.equal(await page.evaluate(()=>window.CPGameplayBuild),process.env.EXPECTED_BUILD);
    const effects = await page.evaluate(() => ({
      advanced: !!(__G.fx && __G.render.advanced),
      prepared: __G.matchPerformance?.warmup?.particleDepth,
    }));
    if (effects.advanced) assert.equal(effects.prepared, true,
      'Soft particles must have a depth target before the first shot');
    const profiler = process.env.PROFILE && await page.context().newCDPSession(page);
    if (profiler) {
      await profiler.send('Profiler.enable');
      await profiler.send('Profiler.start');
    }
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && __G.matchRounds.state.phase==='live');
    await page.keyboard.press('v');
    await page.waitForTimeout(700);
    await page.keyboard.press('2');
    await page.waitForTimeout(1000);
    await page.keyboard.down('w');
    await page.mouse.move(640,360);
    await page.mouse.down();
    await page.waitForTimeout(1000);
    await page.mouse.up();
    await page.keyboard.up('w');
    await page.keyboard.press('r');
    await page.waitForTimeout(Number(process.env.SAMPLE_MS || 15000));
    const data = await page.evaluate(()=>window.combatReport());
    if (profiler) writeFileSync(process.env.PROFILE, JSON.stringify((await profiler.send('Profiler.stop')).profile));
    const summary = {map:url.searchParams.get('map'),build:data.build,browser:browser.version(),gpu:data.gpu,
      quality:data.quality,qualityChanges:data.qualityChanges,resolution:data.resolution,
      audio:data.audio,phases:data.phases,errors:[...errors,...data.errors]};
    for (const phase of ['freeze','live','planted','dead']) {
      const times = data.frames.filter(f=>f[2]===phase).map(f=>f[1]).sort((a,b)=>a-b);
      if (!times.length) continue;
      const during = t => data.phases.findLast(p=>p[1]<=t)?.[0]===phase;
      const resources = data.resources.filter(([start])=>during(start));
      const carried = data.resources.filter(([start,end,path])=>
        !path.startsWith('/api/') && !during(start) && data.phases.some(([p,t])=>p===phase && start<t && end>t));
      const pct = p => +times[Math.ceil(p*times.length)-1].toFixed(1);
      summary[phase] = {frames:times.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),
        over50:times.filter(t=>t>50).length,longTasks:data.tasks.filter(([start])=>during(start)).length,
        inFlight:carried.map(r=>r[2]),assets:resources.filter(r=>!r[2].startsWith('/api/')).map(r=>r[2])};
    }
    console.log(JSON.stringify(summary,null,2));
    if (process.env.REPORT) writeFileSync(process.env.REPORT,JSON.stringify({summary,...data}));
    assert.deepEqual(summary.errors,[]);
    assert(summary.live?.frames>10);
    assert(data.frames.some(f=>f[2]==='live' && f[3]==='vintage/combat_knife'));
    for (const phase of ['live','planted']) {
      assert.deepEqual(summary[phase]?.assets || [],[]);
      assert.deepEqual(summary[phase]?.inFlight || [],[]);
    }
    assert(!data.qualityChanges.some(([phase])=>phase==='live' || phase==='planted'));
  } finally {await browser.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
