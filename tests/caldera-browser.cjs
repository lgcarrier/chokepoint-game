// node tests/caldera-browser.cjs [rescue|A|B] [seed] against a running build.
// Real keyboard events, 1v1 tactical, fixed 60 Hz unless CHOKEPOINT_LIVE=1.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const live = process.env.CHOKEPOINT_LIVE==='1';
const approach = [[48,84],[48,68],[40,68],[40,53],[38,43],[38,31],[36,18],[39,18]];
// The live escort leaves by the central stairs. The deterministic drill
// retraces the west portico to exercise the tighter turns with followers.
const escort = live
  ? [[47.8,14],[48,41],[42,43],[40,53],[40,68],[48,68],[48,88],[53,95]]
  : [[44,13.5],...approach.toReversed(),[48,88],[53,95]];
const routes = {
  rescue:approach,
  A:[[34,85.5],[16,85],[16,59],[9,59],[9,36],[14,32],[17,28]],
  // Recenter between the east-side shipping crate and the west-side barrels.
  B:[[65,88.2],[81,87],...(live?[[81.7,79],[81.7,72],[81,66],[81,59]]:[]),[81,53],[81,36],[81,28]]
};

async function play(browser, target) {
  const rescue = target === 'rescue';
  const url = new URL('chokepoint.html',base);
  const seed = Number(process.argv[3] || (target==='B'?20:18));
  url.search = new URLSearchParams({map:'caldera',variant:rescue?'hostage':'defusal',
    team:rescue?'OPS':'MRC',seed,noaudio:1,ops:1,mrc:1,q:'low',dynres:0,
    bots:'tactical',policy:'scripted',...(live?{}:{manual:1,dbg:1})});
  const page = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  const held = new Set(), errors = [], events=[];
  let state;
  page.on('pageerror',err=>errors.push(err.message));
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
  async function advance(ticks,draw=false) {
    state = await page.evaluate(async({ticks,draw,live})=>{
      const g=window.__G, q=g.matchQA, r=g.matchRounds, s=r.state;
      const active=()=>['freeze','live','planted'].includes(s.phase);
      if (live) {
        const end=s.elapsed+ticks/60,deadline=performance.now()+5000+100*ticks;
        while (s.elapsed+1e-6<end && active()) {
          if(performance.now()>deadline) throw Error('Paused game clock');
          await new Promise(requestAnimationFrame);
        }
      } else {
        for (let i=0;i<ticks;i++) {
          q.skipRender=!(draw && i===ticks-1);
          q.step(1/60);
          if (!active()) break;
        }
        q.skipRender=false;
      }
      const {x,y,z}=g.player.pos, o=s.objective;
      return {x,y,z,hp:r.human.health,yaw:g.player.yaw,time:s.roundElapsed,phase:s.phase,alive:r.human.alive,
        site:o.site,planted:o.planted,reason:s.reason,winner:s.winner,carrier:o.carrier,
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q?.errors || {}).filter(Boolean)]};
    },{ticks,draw,live});
    assert.deepEqual(state.errors,[]);
  }
  async function follow(route) {
    for (const [x,z] of route) {
      const deadline=state.time+3+Math.hypot(x-state.x,z-state.z)/3;
      while (Math.hypot(x-state.x,z-state.z)>.54) {
        if (state.reason==='hostages rescued') return;
        assert(state.alive && state.phase==='live','Round ended approaching '+[x,z]+' ('+state.reason+')');
        assert(state.time<deadline,'Movement timed out approaching '+[x,z]);
        const dx=x-state.x, dz=z-state.z, c=Math.cos(state.yaw), s=Math.sin(state.yaw);
        const u=dx*c-dz*s, v=-dx*s-dz*c, cut=Math.max(Math.abs(u),Math.abs(v))*.414;
        const down=[], turn=Math.atan2(u,v);
        if (Math.abs(u)>cut) down.push(u>0?'d':'a');
        if (Math.abs(v)>cut) down.push(v>0?'w':'s');
        if (!(live && target==='B') && Math.abs(turn)>.17) down.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(down);
        await advance(live?2:5);
      }
    }
    await keys([]);
    // Let the capsule brake before starting an interaction.
    await advance(rescue?5:12,true);
  }
  try {
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__ready||window.__fatal,null,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    await page.exposeFunction('observeObjective',event=>events.push(event));
    await page.evaluate(()=>__G.events.on('match:roundEvent',({type,id,player,site})=>{
      if(['hostageFollow','hostageRescued','plantStarted','planted','defuseStarted','defused','bombExploded'].includes(type))
        window.observeObjective({type,id,player,site,seconds:+__G.matchRounds.state.roundElapsed.toFixed(3)});
    }));
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    await advance(1,true);
    await page.keyboard.press('b');
    await page.locator('.cp-match-shop').waitFor();
    await page.keyboard.press('8');
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100);
    await page.keyboard.press('b');
    await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife');
    await advance(12,true);
    for (let i=0;i<60 && state.phase==='freeze';i++) await advance(10);
    assert.equal(state.phase,'live');
    if (!rescue) assert.equal(state.carrier,'human');
    await follow(routes[target]);
    if (rescue) {
      assert.equal(state.hostages.length,2);
      for (const [i,x,z] of [[0,42.7,11.6],[1,45,11.3]]) {
        await follow([[x,z]]);
        const pos=state.hostages[i].pos;
        for (let j=0;j<35;j++) {
          const a=state.yaw-Math.atan2(state.x-pos.x,state.z-pos.z);
          const turn=Math.atan2(Math.sin(a),Math.cos(a));
          if (Math.abs(turn)<.21) break;
          await keys([turn>0?'ArrowRight':'ArrowLeft']);
          await advance(4);
        }
        await keys(['e']);
        for (let t=0;t<42 && !state.hostages[i].leader;t+=3) await advance(3,true);
        await keys([]);
        assert.equal(state.hostages[i].leader,'human');
      }
      await follow(escort);
      for (let i=0;i<95 && state.phase==='live';i++) await advance(60,i%4===0);
      assert(state.hostages.every(h=>h.rescued));
      assert.equal(state.reason,'hostages rescued');
      assert.equal(events.filter(e=>e.type==='hostageRescued'&&e.player==='human').length,2);
    } else {
      await page.keyboard.press('5');
      await page.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy);
      await advance(24,true);
      await keys(['e']);
      for (let i=0;i<22 && state.phase==='live';i++) await advance(12,i%6===0);
      await keys([]);
      assert(state.planted && state.site===target,'No plant at '+target);
      await advance(1,true);
      for (let i=0;i<60 && state.phase==='planted';i++) await advance(60,i%6===0);
      assert(['bomb defused','bomb exploded'].includes(state.reason));
      assert(events.some(e=>e.type==='planted'&&e.site===target&&e.player==='human'));
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({build:await page.evaluate(()=>window.CPGameplayBuild),target,seed,live,
      events,winner:state.winner,reason:state.reason,seconds:+state.time.toFixed(3)}));
  } catch (err) {
    console.error(target,seed,JSON.stringify({state,events}));
    throw err;
  } finally {await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const targets=process.argv[2]?[process.argv[2]]:Object.keys(routes);
    for (const target of targets) {
      assert(Object.hasOwn(routes,target));
      await play(browser,target);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
