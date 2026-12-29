// Against a served package: node tests/monsoon-browser.cjs [A|B|rescue|intercept|retake].
// Real keyboard/mouse, one opponent. Read state to steer, aim and check
// results. Only the manual 60 Hz clock and drawing cadence are controlled.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const service = [[53,85],[53,72],[53,61],[65,61],[69,60],[77,60],[84,57],[84,38],[83,31]];
const garden = [[47,21],[53,12.8],[58.6,13],[58.6,20],[61,21],[69,21]];
// Bring both guests around A Long. A shot on the open Mid causeway can
// send a trailing guest into cover and break the escort.
const extraction = [[79.5,26],[79.5,22],[74.6,22],...garden.toReversed(),[41,19.5],[28,21],[26,29],
  [21,30],[21,33.5],[16,34],[17,55],[17,69],[17,85],[42,88]];
const drills = {
  A:['defusal','MRC',[[17,85],[17,69],[17,55],[16,34],[21,33],[21,30]]],
  B:['monsoon_bungalow_sweep','MRC',[...service,[78,30]]],
  rescue:['hostage','OPS',service],
  intercept:['monsoon_service_intercept','OPS',[[65,48],[65,61]]],
  retake:['monsoon_service_intercept','OPS',[...garden,[75.5,22.5]]],
};

async function play(browser,target) {
  const [variant,team,route] = drills[target];
  const page = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  page.setDefaultTimeout(90000);
  const url = new URL('chokepoint.html',base);
  const seed = process.env.SEED || (target==='A'?16:18);
  url.search = new URLSearchParams({map:'monsoon',variant,team,seed,
    manual:1,dbg:1,q:'low',dynres:0,ops:1,mrc:1,policy:'scripted',bots:target==='rescue'?'classic':'tactical'});
  const held = new Set(), errors = [], trace = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.location().url+' '+e.text());});
  let state;
  async function advance(keys,ticks,draw=false) {
    for (const key of held) if (!keys.includes(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
    for (const key of keys) if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
    state = await page.evaluate(({ticks,draw})=>{
      const g = window.__G, r = g.matchRounds, q = g.matchQA, s = r.state;
      for (let i=0;i<ticks;i++) {
        q.skipRender = !(draw && i===ticks-1);
        q.step(1/60);
        if (!['freeze','live','planted'].includes(s.phase)) break;
      }
      q.skipRender = false;
      const {planted,site,carrier,hostages} = s.objective;
      const enemy = s.players.find(p=>p.team!==r.human.team && p.alive)?.position;
      const {yaw,pitch,pos:{x,y,z}} = g.player;
      const leaves = g.physics.boxes.filter(b=>b.tag==='spa-leaf');
      const gap = leaves.length===2 ? leaves[1].min.z-leaves[0].max.z : null;
      return {x,y,z,yaw,pitch,phase:s.phase,time:s.roundElapsed,reason:s.reason,winner:s.winner,
        team:r.human.team,hp:r.human.health,kills:r.human.kills,canBuy:r.canBuy,carrier,planted,site,
        gap,bomb:s.objective.position,
        enemy:enemy && g.physics.lineOfSight(g.player.eye,new g.THREE.Vector3(enemy.x,enemy.y+1.32,enemy.z)) ? enemy : null,
        hostages:hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors).filter(Boolean)]};
    },{ticks,draw});
    assert.deepEqual(state.errors,[]);
    if (target==='rescue' && Math.abs(state.x-64)<.45 && Math.abs(state.z-21)<1.5) {
      assert.ok(state.gap>3.9,'Spa door did not fully open before the escort crossed');
    }
  }
  const angle = (x,z) => {
    const a = state.yaw-Math.atan2(state.x-x,state.z-z);
    return Math.atan2(Math.sin(a),Math.cos(a));
  };
  const turn = d => d>0?'ArrowRight':'ArrowLeft';
  async function follow(path) {
    for (const [x,z] of path) {
      const limit = state.time+3+Math.hypot(state.x-x,state.z-z)/3;
      while (Math.hypot(x-state.x,z-state.z)>.54) {
        if (state.reason==='hostages rescued') return;
        assert(['live','planted'].includes(state.phase) && state.hp>0 && state.time<limit,'Cannot reach '+[x,z]);
        const a = angle(x,z), u = Math.sin(a), v = Math.cos(a), keys = [];
        if (target==='rescue' && z<42 && !state.hostages.some(h=>h.leader)) keys.push('ShiftLeft');
        if (Math.abs(u)>.383) keys.push(u>0?'d':'a');
        if (Math.abs(v)>.383) keys.push(v>0?'w':'s');
        if (Math.abs(a)>.17) keys.push(turn(a));
        await advance(keys,5);
      }
      trace.push([state.time,state.x,state.y,state.z,state.gap].map(n=>Number(n.toFixed(3))));
    }
    await advance([],16,true);
  }
  async function escort() {
    assert.equal(state.hostages.length,2);
    for (const i of [1,0]) {
      const {x,z} = state.hostages[i].pos;
      await follow([[x,z+1.5]]);
      for (let n=0;n<40 && Math.abs(angle(x,z))>.18;n++) await advance([turn(angle(x,z))],4);
      await advance(['e'],42,true);
      assert.equal(state.hostages[i].leader,'human');
    }
    await follow(extraction);
    for (let n=0;n<60 && state.phase==='live';n++) await advance([],60,n%6===0);
    assert.equal(state.reason,'hostages rescued');
    assert.ok(state.hostages.every(h=>h.rescued));
  }
  async function hold(position,phase) {
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy && !__G.cpEquipment.active);
    let firing = false;
    for (let n=0;n<480 && state.phase===phase && state.hp>0 && !state.kills;n++) {
      const {x,y,z} = state.enemy || position;
      const elevation = phase==='planted'?-.06:-.29;
      const a = angle(x,z), keys = [], b = state.pitch-Math.atan2(y-state.y+elevation,Math.hypot(x-state.x,z-state.z));
      if (Math.abs(a)>.018) keys.push(turn(a));
      if (Math.abs(b)>.011) keys.push(b>0?'ArrowDown':'ArrowUp');
      const shoot = !!state.enemy && Math.abs(a)<.045 && Math.abs(b)<.042;
      if (shoot!==firing) await page.mouse[shoot?'down':'up']();
      firing = shoot;
      await advance(keys,keys.length?1:state.enemy?4:10,n%20===0);
    }
    if (firing) await page.mouse.up();
    if (target!=='retake') assert.equal(state.winner,team);
    assert.equal(state.kills,1);
  }
  async function retake() {
    for (let i=0;i<55 && state.phase==='live';i++) await advance([],60,i%5===0);
    assert.equal(state.site,'B');
    await follow([[79.5,22],[79.5,25.5]]);
    await hold({x:78,y:2.5,z:30},'planted');
    const {x,z} = state.bomb;
    await follow([[x,z]]);
    await advance(['ArrowDown'],70,true);
    for (let i=0;i<28 && state.phase==='planted';i++) await advance(['e'],15,i%8===0);
    assert.equal(state.reason,'bomb defused');
  }
  try {
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready || window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    await advance([],1,true);
    assert.equal(state.team,team);
    assert.ok(state.canBuy);
    await page.keyboard.press('b');
    await page.locator('.cp-match-shop').waitFor();
    await page.keyboard.press('8');
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100);
    if (target==='retake') {
      const kit = page.locator('.cp-match-shop button[data-item="defusal_kit"]');
      await page.keyboard.press(await kit.getAttribute('data-key'));
      await page.waitForFunction(()=>__G.matchRounds.human.hasDefusalKit);
    }
    if (target==='intercept' || target==='B' || target==='retake') {
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('3');
      const smg = page.locator('.cp-match-shop button[data-item="rh_sub5"]');
      await page.keyboard.press(await smg.getAttribute('data-key'));
      await page.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy);
    }
    await page.keyboard.press('b');
    await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife');
    for (let i=0;i<65 && state.phase==='freeze';i++) await advance([],10,i%10===0);
    assert.equal(state.phase,'live');
    if (team==='MRC') assert.equal(state.carrier,'human');
    await follow(route);
    if (target==='rescue') await escort();
    else if (target==='retake') await retake();
    else if (target==='intercept') await hold({x:53,y:-2.5,z:60},'live');
    else {
      assert.ok(!state.planted && !state.canBuy);
      await page.keyboard.press('5');
      await page.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy);
      await advance([],15,true);
      for (let n=0;n<22 && state.phase==='live';n++) await advance(['e'],12,n%6===0);
      assert.ok(state.planted && state.site===target);
      if (target==='B') {
        await follow([[75,26]]);
        await hold({x:72,y:2.5,z:29},'planted');
      }
      else {
        for (let n=0;n<60 && state.phase==='planted';n++) await advance([],60,n%6===0);
        assert.ok(['bomb exploded','bomb defused'].includes(state.reason));
      }
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({target,url:url.href,...await page.evaluate(()=>({
      build:window.CPGameplayBuild,hash:window.__CHOKEPOINT_MAP.hash,locked:!!document.pointerLockElement,
      audible:__G.audio.audible,footsteps:__G.audio.diagnostics?.().footsteps})),state,trace}));
  } catch (error) {
    console.error(target,JSON.stringify(state),errors);
    throw error;
  } finally { await page.close(); }
}

(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try {
    for (const target of process.argv[2]?[process.argv[2]]:Object.keys(drills)) await play(browser,target);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
