'use strict';
// Run node tests/spillway-browser.cjs A (or B, watch, rescue) on a served build.
// Inspect positions for steering and combat decisions. No location, health or objective writes.
// Live browser keyboard input. The default clock advances in fixed 60 Hz
// increments to make runs repeatable. LIVE=1 uses ordinary wall-clock play.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const live = process.argv.includes('live') || process.env.LIVE === '1';
const target = process.argv[2] || 'B';
const seed = Number(process.argv[3] || 18);
const variant = {B:'spillway_powerhouse_breach',A:'defusal',watch:'spillway_penstock_watch',rescue:'hostage'}[target];
const team = target==='rescue'||target==='watch' ? 'OPS' : 'MRC';
const routes = {
  B: [[51.3,91],[51.3,87],[49,85],[49,80],[53.5,73],[53.5,65],[50.7,60],[50.7,52.5],[59.2,52.5],[74,52.5],[81,52]],
  A: [[45,98.5],[40,98.5],[34,95.5],[29,93.5],[21,93.5],[20,88],[15,78],[14.5,72],[17.8,63],[18,57],[17.1,50],[17.1,44],[18,36]],
  rescue: [[64,14],[72,14],[90,14],[89.7,19],[89.7,37],[84,40],[83,46],[82,52.5],[72,52.5],[59,52.5],[51,52],[51,59],[53.5,65],[53.5,72],[49,78],[49,85],[51.4,88],[51.4,92],[48,98]],
  watch: [[54,49],[62,47.5],[71,47.5],[71,59.6],[71.2,61.3],[74.5,61.3],[75,59],[74,52.5],[81.5,52.5]],
};
assert(routes[target]);
async function run(browser) {
  const p = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  p.setDefaultTimeout(90000);
  const errors=[], events=[], trace=[], held = new Set();
  p.on('console',m=>{ if (m.type()==='error') errors.push(m.text()); });
  p.on('pageerror',m=>errors.push(m.message));
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map:'spillway',variant,team,seed,ops:process.env.OPS || 1,
    mrc:process.env.MRC || 1,q:'low',dynres:0,bots:process.env.BOTS || (target==='rescue'?'classic':'tactical'),policy:'scripted',
    ...(live?{}:{manual:1,dbg:1})});
  let state;
  const outcome={url:url.href,live,target,errors,events,trace};
  async function keys(list) {
    for (const key of held) if (!list.includes(key)) {
      await p.keyboard.up(key);
      held.delete(key);
    }
    for (const key of list) if (!held.has(key)) {
      await p.keyboard.down(key);
      held.add(key);
    }
  }
  async function sample(ticks=0,draw=false) {
    state = await p.evaluate(async({ticks,draw,live})=>{
      const g=window.__G, r=g.matchRounds, q=g.matchQA;
      const s=r.state;
      if (live && ticks>0) {
        const start=s.elapsed;
        await new Promise((resolve,reject)=>{
          const deadline=performance.now()+4000+ticks*100;
          function next() {
            if (s.elapsed-start+1e-6>=ticks/60 || !['freeze','live','planted'].includes(s.phase)) resolve();
            else if (performance.now()>deadline) reject(Error('Clock stalled in '+g.game.state));
            else requestAnimationFrame(next);
          }
          requestAnimationFrame(next);
        });
      } else if (!live && ticks>0) {
        for (let i=0;i<ticks;i++) {
          q.skipRender=!(draw && i===ticks-1);
          q.step(1/60);
          if (!['freeze','live','planted'].includes(s.phase)) break;
        }
        q.skipRender=false;
      }
      const o=s.objective, h=r.human;
      return {pos:g.player.pos.toArray(),time:s.roundElapsed,phase:s.phase,alive:h.alive,hp:h.health,armor:h.armor,
        money:h.money,yaw:g.player.yaw,pitch:g.player.pitch,weapon:g.cpEquipment.active || g.inventory.active,
        canBuy:r.canBuy,game:g.game.state,locked:!!document.pointerLockElement,team:h.team,
        planted:o.planted,progress:o.progress,site:o.site,carrier:o.carrier,place:o.placement?.surface,
        winner:s.winner,reason:s.reason,resolution:o.resolution,ammo:g.weapon.ammo,kills:h.kills,
        hostages:o.hostages?.map(h=>[h.id,h.position,h.leader,h.rescued]),
        opposition:s.players.filter(a=>a.team!==h.team).map(a=>[a.id,a.position,a.alive,
          a.alive && g.physics.lineOfSight(g.player.eye,new g.THREE.Vector3(a.position.x,a.position.y+1.32,a.position.z))]),
        errors:[...window.__errors,...Object.values(q?.errors || {}).filter(Boolean)]};
    },{ticks,draw,live});
    assert.deepEqual(state.errors,[]);
    return state;
  }
  const mark = label=>{
    const at={label,pos:state.pos.map(n=>+n.toFixed(2)),time:+state.time.toFixed(3),hp:state.hp,weapon:state.weapon};
    trace.push(at);
    if (process.env.VERBOSE) console.log(at);
  };
  async function route(path) {
    for (const [x,z] of path) {
      const start=state.time, max=3+Math.hypot(x-state.pos[0],z-state.pos[2])/3;
      while (Math.hypot(x-state.pos[0],z-state.pos[2])>.54) {
        if (!state.alive || state.phase!=='live') throw Error('Lost round on way to '+[x,z]);
        if (state.time-start>max) throw Error('Stopped on way to '+[x,z]);
        const dx=x-state.pos[0], dz=z-state.pos[2], c=Math.cos(state.yaw),s=Math.sin(state.yaw);
        const u=dx*c-dz*s, v=-dx*s-dz*c, cut=Math.max(Math.abs(u),Math.abs(v))*.414;
        const down=[];
        if (Math.abs(u)>cut) down.push(u>0?'d':'a');
        if (Math.abs(v)>cut) down.push(v>0?'w':'s');
        const turn=Math.atan2(u,v);
        if (Math.abs(turn)>.17) down.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(down);
        await sample(live?2:5,Math.floor(state.time*12)%8===0);
      }
      mark('via '+[x,z]);
    }
    await keys([]);
    await sample(20,true);
  }
  async function rescue() {
    for(const [i,x,z] of [[2,52.7,101.4],[3,59.1,100.9],[1,37.1,100.5],[0,35,97.5]]) {
      await route([[x,z]]);
      const o=state.hostages[i][1];
      for(let j=0;j<35;j++) {
        const a=state.yaw-Math.atan2(state.pos[0]-o.x,state.pos[2]-o.z);
        const turn=Math.atan2(Math.sin(a),Math.cos(a));
        if(Math.abs(turn)<.21) break;
        await keys([turn>0?'ArrowRight':'ArrowLeft']);
        await sample(4);
      }
      await keys(['e']);
      await sample(42,true);
      await keys([]);
      assert.equal(state.hostages[i][2],'human');
      mark('recruited '+i);
    }
    await route([[42,99],...routes.rescue.slice().reverse(),[54.5,11]]);
    for (let i=0;i<95 && state.phase==='live';i++) await sample(60,i%4===0);
    assert(state.hostages.every(h=>h[3]));
  }
  async function watch() {
    await p.keyboard.press('1');
    await p.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy,null,{timeout:3000});
    await sample(12,true);
    mark('guarding lower turbine entrance');
    // Look west down the skirt of the penstock. Move the reticle with the
    // standard arrow bindings when the approaching attacker breaks cover.
    let firing=false;
    for(let i=0;i<510 && state.alive && state.phase==='live';i++) {
      const contact=state.opposition.find(([id,pos,alive,visible])=>alive && visible);
      const aim=contact?.[1] || {x:68,y:0,z:52.5};
      const [x,y,z]=state.pos;
      const delta=state.yaw-Math.atan2(x-aim.x,z-aim.z), turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const range=Math.hypot(x-aim.x,z-aim.z);
      const pitch=state.pitch-Math.atan2(aim.y-y-.29,range);
      const down=[];
      if (Math.abs(turn)>.018) down.push(turn>0?'ArrowRight':'ArrowLeft');
      if (Math.abs(pitch)>.011) down.push(pitch>0?'ArrowDown':'ArrowUp');
      const shoot=!!contact && Math.abs(turn)<.05 && Math.abs(pitch)<.045;
      if (shoot!==firing) {
        if (shoot) await p.mouse.down();
        else await p.mouse.up();
        firing=shoot;
      }
      await keys(down);
      await sample(down.length?1:(contact?4:12),i%24===0);
    }
    if(firing) await p.mouse.up();
    await keys([]);
    mark('defence');
    assert.equal(state.winner,'OPS');
    assert.equal(state.kills,1);
  }
  try {
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__ready || window.__fatal);
    assert.equal(await p.evaluate(()=>window.__fatal),null);
    outcome.build=await p.evaluate(()=>window.CPGameplayBuild);
    await p.exposeFunction('recordRoundEvent',e=>events.push(e));
    await p.evaluate(()=>__G.events.on('match:roundEvent',e=>{
      if (['live','planted','plantStarted','roundEnd','bombExploded','defused','hostageFollow','hostageRescued','kill','death'].includes(e.type)) {
        const {type,id,player,time,site,winner,reason,attacker,target}=e;
        window.recordRoundEvent({type,id,player,time,site,winner,reason,attacker,target});
      }
    }));
    await p.click('[data-s=title] [data-act=deploy]');
    await p.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    await sample(1,true);
    outcome.start=state;
    assert.equal(state.team,team);
    assert(state.canBuy);
    mark('spawn');
    await p.keyboard.press('b');
    await p.locator('.cp-match-shop').waitFor();
    await p.keyboard.press('8');
    await p.keyboard.press('1');
    await p.waitForFunction(()=>__G.matchRounds.human.armor===100,null,{timeout:5000});
    if (target==='watch') {
      await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('3');
      const smg=p.locator('.cp-match-shop button[data-item="rh_sub5"]');
      await smg.waitFor({timeout:2000});
      await p.keyboard.press(await smg.getAttribute('data-key'));
      await p.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy,null,{timeout:3000});
    }
    await p.keyboard.press('b');
    await p.keyboard.press('3');
    await p.waitForFunction(()=>__G.cpEquipment.active==='combat_knife',null,{timeout:5000});
    await sample(12,true);
    mark('vest and knife');
    while (state.phase==='freeze') await sample(10);
    assert.equal(state.phase,'live');
    if (team==='MRC') assert.equal(state.carrier,'human');
    mark('live');
    await route(routes[target]);
    if (target==='rescue') {
      await rescue();
    } else if (target==='watch') {
      await watch();
    } else {
      assert(!state.canBuy);
      assert(!state.planted);
      await p.keyboard.press('5');
      await p.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy,null,{timeout:2000});
      await sample(24,true);
      mark('C4 out');
      await keys(['e']);
      for (let i=0;i<22 && state.phase==='live';i++) await sample(12,i%6===0);
      await keys([]);
      assert(state.planted && state.site===target,'No C4 at '+target);
      outcome.plant=state;
      mark('planted '+target);
      assert(events.find(e=>e.type==='planted' && e.player==='human' && e.site===target));
      for (let i=0;i<38 && state.phase==='planted';i++) await sample(60,i%6===0);
      assert(state.winner && state.reason,'Round did not resolve');
    }
    assert.deepEqual(errors,[]);
    outcome.passed=true;
  } catch(e) {
    outcome.error=String(e);
    process.exitCode=1;
  } finally {
    outcome.final=state;
    console.log(JSON.stringify(outcome,(k,v)=>typeof v==='number'?+v.toFixed(4):v));
    await p.close();
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
