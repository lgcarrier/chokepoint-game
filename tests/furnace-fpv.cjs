// Compare the live spectator's WebGL render, Vintage overlay and composited
// frame independently. HUD text and browser chrome are outside the capture.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFile } = require('node:fs/promises');
const { env } = process;

async function frame({team,tick}) {
  const S=window.__spectator, G=window.__G;
  S.setMode('fpv');
  S.setHUD(false);
  if (tick>S.state().tick) S.step(tick-S.state().tick);
  let player=S.targets().find(p=>p.team===team && p.alive);
  if (tick>900) {
    for (let n=0; n<500; n++) {
      const state=G.matchRounds.state;
      player=state.players.find(p=>p.team===team && p.alive && state.elapsed<=p.muzzleUntil && p.cooldown>0);
      if (player) break;
      S.step(1);
    }
  }
  if (!player || !S.follow(player.id)) throw Error('Missing first-person target for '+team);
  S.draw();
  await S.ready();
  for (let i=0; i<4; i++) S.draw();
  const view=G.renderer.domElement, weapon=document.querySelector('canvas.spectator-weapon');
  const composed=document.createElement('canvas');
  composed.width=view.width;
  composed.height=view.height;
  const ctx=composed.getContext('2d',{willReadFrequently:true});
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)));
  const pixels=context=>context.getImageData(0,0,view.width,view.height).data;
  ctx.drawImage(view,0,0);
  const world=pixels(ctx);
  ctx.drawImage(weapon,0,0);
  const arms=pixels(weapon.getContext('2d')), result=pixels(ctx);
  let ink=0;
  for (let i=3; i<arms.length; i+=4) if (arms[i]>128) ink++;
  const s=S.state();
  return {tick:s.tick,pose:s.pose,target:s.target,id:player.id,mode:s.mode,ink,hidden:weapon.hidden,
    size:[view.width,view.height,weapon.width,weapon.height],weapon:weapon.dataset.weapon,frame:weapon.dataset.frame,
    world:await digest(world),arms:await digest(arms),composite:await digest(result),
    errors:[...window.__errors,...Object.keys(G.matchQA.errors)]};
}

async function capture(browser,base,original) {
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  try {
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if (m.type()==='error') errors.push(m.text());});
    let map='furnace';
    if (!original && env.CHOKEPOINT_INSTALL) {
      await page.goto(base);
      map=await page.evaluate(async text=>(await ChokepointMods.install(new File([text],'pilot.cpmap'))).id,
        await readFile(env.CHOKEPOINT_INSTALL,'utf8'));
      assert.equal(map,'mod-furnace');
    }
    // Cosmetic particles also use Math.random, independently of the match seed.
    await page.addInitScript(()=>{
      let seed=99;
      Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    });
    const url=new URL('chokepoint.html',base);
    url.search=new URLSearchParams({map,variant:'defusal',q:'high',dbg:1,manual:1,spectator:1,
      noaudio:1,cam:'fpv',dt:1/60,dynres:0,seed:18});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || (window.__spectator?.state().active && window.__G.matchQA.manual));
    const version=await page.evaluate(async()=>{
      if (window.__fatal) throw Error(window.__fatal);
      await window.__spectator.ready();
      return window.__furnace.version;
    });
    assert.equal(version,original?1:2);
    const result=[];
    for (const [team,ticks] of [['OPS',[0,320,585,880,930]],['MRC',[0,330,600,900,970]]]) {
      for (const tick of ticks) result.push({team,tick});
    }
    const frames=[];
    for (const sample of result.sort((a,b)=>a.tick-b.tick)) {
      const s=await page.evaluate(frame,sample);
      assert.equal(s.mode,'fpv');
      assert.equal(s.target,s.id);
      assert.ok(s.ink>5000 && !s.hidden);
      assert.deepEqual(s.size,[1920,1080,1920,1080]);
      assert.deepEqual(s.errors,[]);
      if (sample.tick>900) assert.match(s.frame,/^fire\//);
      assert.notDeepEqual(s.world,s.composite);
      frames.push(s);
    }
    assert.deepEqual(errors,[]);
    return frames;
  } finally { await page.context().close(); }
}

(async()=>{
  const browser=await chromium.launch({channel:env.CHROME_CHANNEL||'chrome',args:['--disable-accelerated-2d-canvas']});
  try {
    const original=await capture(browser,env.CHOKEPOINT_REFERENCE||'http://127.0.0.1:9450/',true);
    const pilot=await capture(browser,env.CHOKEPOINT_URL||'http://127.0.0.1:8768/',false);
    assert.deepEqual(pilot,original);
    console.log('10 identical Full HD first-person views, including two shots, both teams and Vintage weapon layers');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
