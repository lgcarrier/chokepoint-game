'use strict';
// Run on the packaged local build. Optional filters: A B rescue watch cellar.
// Real menu, movement and use events. The QA clock advances both teams and
// followers at 60 Hz and omits most draws. This is not a frame-time test.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const out = process.env.CHOKEPOINT_SHOTS || 'output/ruelle/play';
const east = [[50,84],[78,84],[78,46],[78,30]];
const runs = {
  A:{variant:'defusal',team:'MRC',path:[[50,84],[20,84],[20,50],[20,36]]},
  B:{variant:'defusal',team:'MRC',storm:true,hour:14,path:east},
  rescue:{variant:'hostage',team:'OPS',hour:22,path:east},
  watch:{variant:'ruelle_balcony_watch',team:'OPS',storm:true,hour:22,path:[[34.4,47],[34.4,36]]},
  cellar:{variant:'ruelle_cellar_infil',team:'MRC',storm:true,
    path:[[47.7,81],[47.7,66.7],[41.6,66.7],[41.6,52],[43,50],[43,43],[37,43]]}
};

function checkURL(url,{variant,storm,hour}) {
  const q = url.searchParams;
  assert.equal(q.get('map'),'ruelle');
  assert.equal(q.get('variant'),variant);
  assert.equal(q.get('layer'),storm?'rainstorm':null);
  assert.equal(q.get('hour'),hour==null?null:String(hour));
}

async function select(page,target) {
  const profile = runs[target];
  await page.goto(new URL('#all',base).href);
  await page.click('#maps [data-map="ruelle"]');
  const field = kind=>page.locator('#map-dialog [data-'+kind+'-for="ruelle"]');
  assert.equal(await field('weather').inputValue(),'clear');
  assert.equal(await field('time').inputValue(),'default');
  assert.equal(await field('weather').locator('[value="rainstorm"]').textContent(),'Rainstorm');
  assert.equal(await field('hour').locator('option').count(),24);
  if (profile.storm) await field('weather').selectOption('rainstorm');
  if (profile.hour===22) await field('time').selectOption('night');
  else if (profile.hour!=null) {
    await field('time').selectOption('custom');
    await field('hour').selectOption(String(profile.hour));
  }
  const links = await page.locator('#map-activities a').evaluateAll(list=>
    Object.fromEntries(list.map(a=>[a.dataset.variant,a.href])));
  assert.equal(Object.keys(links).length,4);
  for (const {variant} of Object.values(runs)) checkURL(new URL(links[variant]),{...profile,variant});
  if (target==='B') {
    // Include all four activities below the preview and custom time selector.
    const viewport = page.viewportSize();
    await page.setViewportSize({...viewport,height:810});
    await page.locator('#map-photo').evaluate(img=>img.decode());
    await page.screenshot({path:out+'/selector.jpg'});
    await page.setViewportSize(viewport);
  }
  return new URL(links[profile.variant]);
}

async function play(browser,target) {
  const profile = runs[target], {team,variant,path} = profile;
  const page = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  page.setDefaultTimeout(90000);
  const errors = [],held = new Set(),trace = [];
  const report = {target,trace,errors};
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if (m.type()==='error') errors.push(m.text().slice(0,500)); });
  page.on('response',r=>{ if (r.status()>=400) errors.push(r.status()+' '+r.url()); });
  let state;
  const mark = label=>{
    const {x,y,z,time,hp,weapon} = state;
    trace.push({label,x,y,z,time,hp,weapon});
    if (process.env.VERBOSE) console.log(trace.at(-1));
  };
  async function keys(list) {
    for (const key of held) if (!list.includes(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
    for (const key of list) if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
  }
  async function step(n,draw=false) {
    state = await page.evaluate(({n,draw})=>{
      const {matchRounds:r,matchQA:q,player,cpEquipment,inventory,game} = window.__G;
      const s = r.state, phase = s.phase;
      try {
        for (let i=0;i<n;i++) {
          q.skipRender = !draw || i<n-1;
          q.step(1/60);
          if (s.phase!==phase) break;
        }
      } finally { q.skipRender=false; }
      const {x,y,z} = player.pos, o=s.objective;
      return {x,y,z,yaw:player.yaw,time:s.roundElapsed,game:game.state,round:s.round,phase:s.phase,
        team:r.human.team,hp:r.human.health,armor:r.human.armor,canBuy:r.canBuy,sites:r.siteNames,money:r.human.money,
        weapon:cpEquipment.active||inventory.active,locked:!!document.pointerLockElement,
        carrier:o.carrier,planted:o.planted,site:o.site,placement:o.placement,
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        winner:s.winner,reason:s.reason,errors:[...window.__errors,...Object.values(q.errors||{}).filter(Boolean)]};
    },{n,draw});
    assert.deepEqual(state.errors,[]);
    assert.equal(state.game,'playing');
  }
  async function follow(points) {
    for (const [x,z] of points) {
      const limit = 3+Math.hypot(state.x-x,state.z-z)/3;
      for (let ticks=0;Math.hypot(state.x-x,state.z-z)>.48;ticks+=5) {
        if (state.reason==='hostages rescued') return keys([]);
        assert(state.phase==='live' && state.hp>0,'Round ended on the way to '+[x,z]);
        assert(ticks<limit*60,'Stopped on the way to '+[x,z]);
        const dx=x-state.x, dz=z-state.z, c=Math.cos(state.yaw), s=Math.sin(state.yaw);
        // Pick the nearest of the eight WASD headings while turning to face the route.
        const u=dx*c-dz*s, v=-dx*s-dz*c, cut=Math.max(Math.abs(u),Math.abs(v))*Math.tan(Math.PI/8);
        const down=[],turn=Math.atan2(u,v);
        if (Math.abs(u)>cut) down.push(u>0?'d':'a');
        if (Math.abs(v)>cut) down.push(v>0?'w':'s');
        if (Math.abs(turn)>.15) down.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(down);
        await step(5);
      }
      mark('via '+[x,z]);
    }
    await keys([]);
    await step(12,true);
  }
  async function escort() {
    assert.equal(state.hostages.length,2);
    for (const [index,x] of [[0,78],[1,80]]) {
      await follow([[x,27.6]]);
      const pos = state.hostages[index].pos;
      for (let i=0;i<35;i++) {
        const a=state.yaw-Math.atan2(state.x-pos.x,state.z-pos.z);
        const turn=Math.atan2(Math.sin(a),Math.cos(a));
        if (Math.abs(turn)<.17) break;
        await keys([turn>0?'ArrowRight':'ArrowLeft']);
        await step(4);
      }
      await keys(['e']);
      await step(42,true);
      await keys([]);
      assert.equal(state.hostages[index].leader,'human');
      mark('recruited '+index);
    }
    await page.screenshot({path:out+'/escort.jpg'});
    await follow([...east.toReversed(),[50,88]]);
    for (let i=0;i<60 && state.phase==='live';i++) await step(60,i%6===0);
    assert(state.hostages.every(h=>h.rescued));
    assert.equal(state.reason,'hostages rescued');
    assert.equal(state.winner,'OPS');
  }
  async function plant(site) {
    assert(!state.canBuy && !state.planted);
    await page.keyboard.press('5');
    await page.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy,null,{timeout:5000});
    await step(24,true);
    await keys(['e']);
    for (let i=0;i<22 && state.phase==='live';i++) await step(12,i%6===0);
    await keys([]);
    assert.equal(state.site,site);
    assert(state.planted);
    assert(Math.abs(state.placement.position.y)<.05);
    report.plant = state;
    mark('planted '+site);
    await step(1,true);
    await page.screenshot({path:out+'/'+target+'-plant.jpg'});
    for (let i=0;i<38 && state.phase==='planted';i++) await step(60,i%6===0);
    assert(['bomb defused','bomb exploded'].includes(state.reason));
  }
  try {
    const url = await select(page,target);
    const options = {seed:profile.seed||18,ops:1,mrc:1,bots:target==='rescue'?'classic':'tactical',
      policy:'scripted',q:'low',dynres:0,manual:1,dbg:1};
    for (const [key,value] of Object.entries(options)) url.searchParams.set(key,value);
    report.url = url.href;
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    const teams=page.locator('.m-title [data-team]');
    const available = await teams.evaluateAll(choices=>choices.map(el=>el.dataset.team).filter(id=>id!=='spectator'));
    const solo = variant.startsWith('ruelle_');
    if (solo) assert.deepEqual(available,[team]);
    else await page.click('.m-title [data-team="'+team+'"]');
    const events = await page.evaluateHandle(()=>{
      const log = [];
      __G.events.on('match:roundEvent',({type,id,time,player,reason,site,winner})=>{
        if (['live','planted','defused','roundEnd','hostageFollow','hostageRescued'].includes(type))
          log.push({type,id,time,player,reason,site,winner});
      });
      return log;
    });
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    Object.assign(report,await page.evaluate(()=>({
      build:CPGameplayBuild,variant:__CHOKEPOINT_MAP.variant,weather:__G.level.diagnostics().weather,
      players:__G.matchRounds.state.players.length
    })));
    assert.equal(report.players,2);
    assert.equal(report.variant,variant);
    assert.equal(report.weather.weather,profile.storm?'rainstorm':'clear');
    assert.equal(report.weather.hour,profile.hour??null);
    await step(1,true);
    report.start = state;
    assert.equal(state.team,team);
    assert(state.canBuy);
    if (target!=='rescue') assert.equal(state.sites,solo?'A':'A + B');
    if (target==='watch') assert(Math.hypot(state.x-46,state.y-3.4,state.z-47)<.2);
    if (target==='cellar') assert(Math.hypot(state.x-50,state.y,state.z-91)<.2);
    mark('spawn');
    await page.keyboard.press('b');
    await page.locator('.cp-match-shop').waitFor({timeout:5000});
    await page.keyboard.press('8');
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100,null,{timeout:5000});
    await page.keyboard.press('b');
    await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife',null,{timeout:5000});
    for (let i=0;i<60 && state.phase==='freeze';i++) await step(10);
    assert.equal(state.phase,'live');
    assert.equal(state.armor,100);
    assert(state.money < report.start.money);
    if (team==='MRC') assert.equal(state.carrier,'human');
    mark('live');
    await follow(path);
    if (target==='rescue') await escort();
    else if (!solo) await plant(target);
    else {
      if (target==='watch') assert(Math.abs(state.y-3.4)<.05);
      else {
        assert(trace.some(point=>Math.abs(point.y+3.5)<.05));
        assert(Math.abs(state.y)<.05 && state.carrier==='human');
      }
      await page.screenshot({path:out+'/'+target+'.jpg'});
    }
    report.result = state;
    report.events = await events.jsonValue();
    if (!solo) {
      if (target==='rescue') {
        for (const type of ['hostageFollow','hostageRescued'])
          assert.equal(report.events.filter(e=>e.type===type && e.player==='human').length,2);
      } else assert(report.events.some(e=>e.type==='planted' && e.player==='human' && e.site===target));
      assert.equal(state.phase,'roundEnd');
      await step(320,true);
      assert.equal(state.phase,'freeze');
      assert.equal(state.round,2);
      assert(state.hp>0 && state.canBuy && !state.planted);
      if (target==='rescue') assert(state.hostages.every(h=>!h.rescued && !h.leader));
      report.restart = state;
    }
    await page.goto(new URL('#modes',base).href);
    const replay = page.locator('#replay');
    await replay.waitFor({timeout:5000});
    report.replay = await replay.evaluate(a=>a.href);
    checkURL(new URL(report.replay),profile);
    if (target==='A' || target==='watch') {
      await replay.click();
      await page.waitForFunction(()=>window.__ready||window.__fatal);
      assert.equal(await page.evaluate(()=>window.__fatal),null);
      await page.click('[data-s=title] [data-act=deploy]');
      await page.waitForFunction(()=>__G.game.state==='playing' && __G.matchRounds.state.elapsed>.2);
      const active = await page.evaluate(()=>({
        build:CPGameplayBuild,variant:__CHOKEPOINT_MAP.variant,
        hour:__G.level.diagnostics().weather.hour,weather:__G.level.diagnostics().weather.weather
      }));
      assert.deepEqual(active,{build:report.build,variant,hour:profile.hour??null,weather:report.weather.weather});
      report.replayed = active;
    }
    assert.deepEqual(errors,[]);
    const {winner,reason,phase,time} = report.result;
    console.log(report.build,target,winner||team,reason||phase,time.toFixed(2));
  } catch (error) {
    report.failure = error.message;
    report.last = state;
    throw error;
  } finally {
    const suffix = report.failure?'-failed-'+Date.now():'';
    await fs.writeFile(out+'/'+target+suffix+'.json',JSON.stringify(report,null,2));
    await page.close();
  }
}

(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try {
    const args=process.argv.slice(2);
    for (const target of args.length?args:Object.keys(runs)) {
      assert(Object.hasOwn(runs,target),target);
      try { await play(browser,target); }
      catch (error) { console.error(target,error); process.exitCode=1; }
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
