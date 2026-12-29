// Run against a served build. Without arguments every official mission is checked.
// Examples: node tests/missions.cjs chasm frontenac/vip
//           CHOKEPOINT_JOBS=2 CHOKEPOINT_SHOTS=output/shots node tests/missions.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const registry = require('../registry.json');

const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const jobs = Number(process.env.CHOKEPOINT_JOBS || 1);
const timeout = Number(process.env.CHOKEPOINT_TIMEOUT || 90000);
const quality = process.env.CHOKEPOINT_QUALITY || 'low';
const shots = process.env.CHOKEPOINT_SHOTS;
const filters = process.argv.slice(2);

// Sample the real canvases immediately after rendering. A WebGL drawing buffer
// may clear before the next browser task, so this runs in an animation callback.
function observeFrames() {
  const g = window.__G;
  const view = g.renderer.domElement;
  const sprite = document.getElementById('vintage-weapon');
  const gl = g.renderer.getContext();
  const probe = document.createElement('canvas');
  probe.width = 96;
  probe.height = 54;
  const ctx = probe.getContext('2d',{willReadFrequently:true});
  const pixels = source => {
    ctx.clearRect(0,0,96,54);
    ctx.drawImage(source,0,0,96,54);
    return ctx.getImageData(0,0,96,54).data;
  };
  const state = g.matchRounds?.state;
  const sample = {
    startFrame: window.__frames, startTime:g.time.t, freeze:state?.freezeRemaining,
    elapsed:state?.elapsed, phase:state?.phase, colors:0, ink:0
  };
  return new Promise(resolve => {
    function check() {
      const d = g.cp.diagnostics;
      const colors = new Set();
      const world = pixels(view);
      for (let i=0;i<world.length;i+=4) {
        if (world[i+3]) colors.add(world[i]*65536 + world[i+1]*256 + world[i+2]);
      }
      sample.colors = Math.max(sample.colors, colors.size);
      if (sprite && !sprite.hidden && sprite.width && sprite.height) {
        const image = pixels(sprite);
        let ink = 0;
        for (let i=3;i<image.length;i+=4) if (image[i] > 64) ++ink;
        sample.ink = Math.max(sample.ink, ink);
      }
      const frames = window.__frames-sample.startFrame;
      const current = g.matchRounds?.state;
      const advancing = !current || sample.phase !== current.phase ||
        current.freezeRemaining < sample.freeze || current.elapsed > sample.elapsed;
      const valid = sample.colors>40 && sample.ink>5 && d.vintage.registered && frames>=5 && advancing;
      if (!valid && frames<90 && !window.__fatal && !window.__errors.length) return requestAnimationFrame(check);
      const rounds = g.matchRounds;
      const stats = g.visual.stats;
      const map = window.__CHOKEPOINT_MAP;
      resolve({...sample,frames,advancing,seconds:g.time.t-sample.startTime,
        id:map.id,variant:map.variant,group:map.group,name:map.name,game:g.game.state,
        mode:rounds?.mode,rules:rounds?.rules,side:rounds?.human?.team,
        round:current?.round,players:current?.players.length,hostages:current?.objective?.hostages?.length,
        training:!!g.provingDrills,location:g.player.pos.toArray(),
        style:stats.equipment?.style,renderMap:stats.map,profile:stats.profile,post:stats.post?.installed,
        buffer:[gl.drawingBufferWidth, gl.drawingBufferHeight],lost:gl.isContextLost(),
        gear:d.activeWeapon,pose:d.frame,registered:d.vintage.registered,
        errors:[...window.__errors,...d.errors],fatal:window.__fatal});
    }
    requestAnimationFrame(check);
  });
}

function verify(result, map, variant) {
  assert(!result.fatal,result.fatal);
  assert.deepEqual(result.errors,[]);
  assert.equal(result.id,map.id);
  assert.equal(result.variant,variant.id);
  assert.equal(result.group,variant.group);
  assert.equal(result.name,map.names.en);
  assert.equal(result.game,'playing');
  assert(result.frames >= 5 && result.seconds>0 && result.advancing,'Simulation stopped');
  assert(result.location.every(Number.isFinite),'Player coordinates');
  assert.equal(result.renderMap,map.id);
  assert(result.profile && result.post,'Missing graphics pipeline');
  assert(!result.lost && result.buffer.every(n=>n>0) && result.colors>40,'Blank or lost renderer');
  assert.equal(result.style,'vintage');
  assert(result.gear?.startsWith('vintage/') && result.pose && result.registered && result.ink>5,'Missing weapon illustration');
  if (variant.id === 'practice') {
    assert(result.training,'Missing practice drills');
    return;
  }
  assert.equal(result.mode,variant.objective || variant.id);
  assert.equal(result.rules,'chokepoint');
  assert.equal(result.players,10);
  assert(result.round >= 1);
  assert(['OPS','MRC'].includes(result.side),'No active player');
  if (variant.side) assert.equal(result.side,variant.side);
  if (result.mode === 'hostage') {
    if (['abyss','aurora','beton','caldera','gorge','medina','monsoon','ruelle'].includes(map.id)) assert.equal(result.hostages,2,'Both hostages');
    else assert(result.hostages >= 4 && result.hostages <= 6,'Hostage count');
  }
}

async function checkMission(context,{map,variant,key}) {
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);
  const url = new URL(variant.url,base);
  const errors = new Set();
  let state;
  const failure = new Promise((_,reject) => {
    const report = message => {
      errors.add(String(message).slice(0,1200));
      reject(new Error(message));
    };
    page.on('crash', () => report('Browser crashed'));
    page.on('pageerror', err => report(err.stack || err.message));
    page.on('console', msg => { if (msg.type()==='error') report(msg.text()); });
    page.on('response', r => { if (r.status()>=400) report(r.status()+' '+r.url()); });
    page.on('requestfailed', req => report(req.failure()?.errorText+' '+req.url()));
    page.on('request', req => {
      const target = new URL(req.url());
      if (target.protocol.startsWith('http') && target.origin !== base.origin) report('External request '+target.href);
      if (/\.(?:glb|gltf|fbx|mdl|bsp)$/i.test(target.pathname)) report('Unexpected asset '+target.pathname);
    });
  });
  async function exercise() {
    assert.equal(url.origin,base.origin);
    assert.equal(url.pathname,new URL('chokepoint.html',base).pathname);
    assert.equal(url.searchParams.get('map'),map.id);
    assert.equal(url.searchParams.get('variant'),variant.id);
    const settings={q:quality,look:'drag',dynres:0,seed:4207};
    if (variant.id !== 'practice') settings.rules='chokepoint';
    for (const [k,v] of Object.entries(settings)) url.searchParams.set(k,v);
    const response = await page.goto(url.href,{waitUntil:'domcontentloaded'});
    assert(response?.ok(),'Mission page unavailable');
    await page.waitForFunction(() => window.__fatal || window.__ready && document.documentElement.classList.contains('cz-ready'));
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    await page.locator('#boot').waitFor({state:'hidden'});
    const deploy = page.locator('[data-s=title] [data-act=deploy]');
    await deploy.click();
    await page.waitForFunction(() => window.__fatal || window.__G?.game?.state === 'playing' &&
      !window.__G.inventory?.state()?.busy && window.__G.cp?.diagnostics.ready);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    state = await page.evaluate(observeFrames);
    verify(state,map,variant);
    if (variant.id === 'hostage' && ['frontenac','sugar-shack'].includes(map.id)) {
      // Seed 4207 exercises the named rotation through title preview and deployment.
      const skins = await page.evaluate(()=>__G.matchRounds.state.objective.hostages.map(h=>h.skin));
      assert.deepEqual(skins,map.id === 'frontenac' ? ['silver_fox','ginette','carnavalier','bubba']
        : ['fiddler','carnavalier','ginette','quebec_guide']);
      assert.deepEqual(await page.locator('.h-wm b').allTextContents(),
        map.id === 'frontenac' ? ['H ×2','H ×2'] : ['H ×4']);
    }
    if (shots) await page.screenshot({path:path.join(shots,key.replace('/','-')+'.png')});
    assert.deepEqual([...errors],[]);
  }
  let timer;
  try {
    const deadline = new Promise((_,reject) => {
      timer = setTimeout(() => reject(new Error('Mission timeout after '+timeout+' ms')),timeout);
    });
    await Promise.race([exercise(), failure, deadline]);
    return {key,passed:true,state};
  } catch (err) {
    return {key,passed:false,error:err.message.slice(0,1200),errors:[...errors],state};
  } finally {
    clearTimeout(timer);
    await page.close().catch(()=>{});
  }
}

async function run() {
  assert(Number.isInteger(jobs) && jobs>0 && jobs<=8, 'CHOKEPOINT_JOBS must be 1–8');
  assert(Number.isInteger(timeout) && timeout>0, 'CHOKEPOINT_TIMEOUT must be milliseconds');
  const response = await fetch(new URL('registry.json',base));
  assert(response.ok,'Cannot read the official registry');
  assert.deepEqual(await response.json(),registry, 'Served build differs from local registry');
  const missions = registry.flatMap(map=>map.variants.map(variant=>({map,variant,key:map.id+'/'+variant.id})));
  assert.equal(registry.length,32);
  assert.equal(missions.length,117);
  assert.equal(new Set(missions.map(m=>m.key)).size,missions.length);
  const matches = (mission,filter) => mission.key===filter || mission.map.id===filter;
  for (const filter of filters) assert(missions.some(m=>matches(m,filter)),'Unknown map or variant '+filter);
  const selected = missions.filter(m=>!filters.length || filters.some(f=>matches(m,f)));
  if (shots) await fs.mkdir(shots,{recursive:true});
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome', headless:true});
  const results = [];
  let index = 0;
  try {
    async function worker() {
      const context = await browser.newContext({locale:'en-CA',viewport:{width:960,height:540}});
      try {
        while (index < selected.length) {
          const result = await checkMission(context,selected[index++]);
          results.push(result);
          console.log(JSON.stringify(result));
        }
      } finally { await context.close(); }
    }
    await Promise.all(Array.from({length:Math.min(selected.length,jobs)},worker));
  } finally { await browser.close(); }
  const failed = results.filter(result=>!result.passed);
  assert.equal(results.length,selected.length);
  assert.equal(failed.length,0,'Failed missions: '+failed.map(result=>result.key).join(', '));
  console.log('Playable missions checked: '+results.length);
}

run().catch(error => {console.error(error); process.exitCode=1;});
