// Run against a local build. Use real keyboard events and a fixed clock so
// defenders and followers advance during every turn, purchase and interaction.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const high = [[23,64],[23,46],[15,43],[15,23],[17,18.3],[39,18],[57.5,18]];
const routes = {
  rescue:[...high,[58,12.5],[64.9,12.5]],
  A:[...high,[60.38,17.89]],
  B:[[35,72],[51,72],[65,71],[74,71]]
};

async function play(browser, target) {
  const rescue = target === 'rescue';
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map:'gorge',variant:rescue?'hostage':'defusal',
    team:rescue?'OPS':'MRC',seed:18,noaudio:1,ops:1,mrc:1,q:'low',dynres:0,
    bots:target==='B'?'tactical':'classic',policy:'scripted',manual:1,dbg:1});
  const page = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  const held = new Set(), errors = [];
  let state;
  page.on('pageerror',err=>errors.push(err.message));
  async function keys(list) {
    if (target==='A' && state.x>57 && state.x<62) list.push('ControlLeft');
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
    state = await page.evaluate(({ticks,draw})=>{
      const g=window.__G, q=g.matchQA, r=g.matchRounds, s=r.state;
      for (let i=0;i<ticks;i++) {
        q.skipRender=!(draw && i===ticks-1);
        q.step(1/60);
        if (!['freeze','live','planted'].includes(s.phase)) break;
      }
      q.skipRender=false;
      const {x,z}=g.player.pos, o=s.objective;
      return {x,z,yaw:g.player.yaw,time:s.roundElapsed,phase:s.phase,alive:r.human.alive,
        site:o.site,planted:o.planted,reason:s.reason,winner:s.winner,carrier:o.carrier,
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors || {}).filter(Boolean)]};
    },{ticks,draw});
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
        if (Math.abs(turn)>.17) down.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(down);
        await advance(5);
      }
    }
    await keys([]);
    // Brake briefly before aiming. Lingering at the pews leaves the escort exposed.
    await advance(rescue?5:target==='A'?8:20,true);
  }
  try {
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__ready||window.__fatal,null,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.__fatal),null);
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
      for (const [i,x,z] of [[0,65.1,10.38],[1,65.8,12]]) {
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
      await follow([[62,12.5],[58,12.5],...high.toReversed(),[22,72],[22,83],[39,84]]);
      for (let i=0;i<95 && state.phase==='live';i++) await advance(60,i%4===0);
      assert(state.hostages.every(h=>h.rescued));
      assert.equal(state.reason,'hostages rescued');
    } else {
      await page.keyboard.press('5');
      await page.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy);
      await advance(target==='A'?1:24,true);
      await keys(['e']);
      for (let i=0;i<22 && state.phase==='live';i++) await advance(12,i%6===0);
      await keys([]);
      assert(state.planted && state.site===target,'No plant at '+target);
      await advance(1,true);
      for (let i=0;i<60 && state.phase==='planted';i++) await advance(60,i%6===0);
      assert(['bomb defused','bomb exploded'].includes(state.reason));
    }
    assert.deepEqual(errors,[]);
    console.log(await page.evaluate(()=>window.CPGameplayBuild),target,state.winner,state.reason,state.time.toFixed(2));
  } finally {await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    for (const target of Object.keys(routes)) await play(browser,target);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
