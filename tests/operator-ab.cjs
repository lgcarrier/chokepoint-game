// Start with npm run compare:operators. Only the comparison server mounts the archive.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {mkdirSync} = require('node:fs');
const base = process.env.CHOKEPOINT_AB_URL || 'http://127.0.0.1:8769/';
const output = 'output/playwright/operator-ab';
mkdirSync(output,{recursive:true});

async function run(browser, play) {
  const page = await browser.newPage({viewport:{width:1440,height:840}});
  const errors = [];
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  page.on('response', r => {if (r.status()>=400) console.error(r.status(),r.url());});
  page.on('console', m => {if (m.type()==='error') console.error(m.text().slice(0,240));});
  const control = id => page.locator('[data-ab="'+id+'"]');
  const capture = name => page.screenshot({path:output+'/'+name+'.jpg',quality:92});
  const frozen = () => page.evaluate(()=>{
    const G=window.__G, roots=G.scene.children.filter(g=>g.name==='Vintage operators');
    const active=roots.filter(g=>g.visible);
    if (roots.length!==2 || active.length!==1) throw Error('Expected exactly one visible version');
    const sources=active[0].children.filter(n=>n.visible && n.userData.skin).map(n=>n.material.map.userData.sourceURL);
    return {sources,tick:__spectator.state().tick, pose:__spectator.state().pose,
      positions:G.matchRounds.state.players.map(p=>p.position), clock:G.matchQA.manual,
      errors:G.matchRounds.diagnostics().actors.errors, held:G.cp.diagnostics.activeWeapon};
  });
  await page.goto(new URL((play?'play':'')+'?noaudio=1',base).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.locator('#boot').waitFor({state:'hidden'});
  if(play) await page.click('[data-s=title] [data-act=deploy]');
  await control('b').waitFor();
  if(play) {
    await page.waitForFunction(()=>window.__G.matchRounds.human?.alive && !window.__G.inventory.state().busy);
    await page.keyboard.press('F8');
  }
  await page.waitForTimeout(700);
  const {sources,...state}=await frozen();
  console.log(play?'Player':'Spectator',state.tick,state.clock,sources[0],state.errors);
  assert(state.clock);
  assert.deepEqual(state.errors,[]);
  assert(sources.length>=9 && sources.every(url=>url.includes('/assets/vintage/')));
  await capture(play?'player-b':'b');
  if(play) await page.keyboard.press('Backquote');
  else await control('a').click();
  await page.waitForTimeout(180);
  const {sources:old,...prior}=await frozen();
  assert.deepEqual(prior,state);
  assert(old.length===sources.length && old.every(url=>url.includes('/__original/')));
  await capture(play?'player-a':'a');
  await page.keyboard.press('F7');
  assert.deepEqual(await frozen(),{sources,...state});
  if(!play) {
    await page.mouse.move(730,500);
    await page.mouse.down();
    await page.mouse.move(990,480,{steps:6});
    await page.mouse.up();
    await page.mouse.wheel(0,-90);
    await page.waitForFunction(p=>__spectator.state().pose.orbitYaw!==p.orbitYaw && __spectator.state().pose.distance!==p.distance,state.pose);
    assert.equal((await frozen()).tick,state.tick);
    await page.keyboard.press('Space');
    await capture('next');
    await control('step').click();
    assert.equal((await frozen()).tick,state.tick+1);
  }
  await page.keyboard.press('F8');
  await page.waitForFunction(t=>__spectator.state().tick>t+6,state.tick);
  await page.keyboard.press('F7');
  await page.waitForTimeout(300);
  const live=await frozen();
  assert(!live.clock && live.sources.every(url=>url.includes('/__original/')));
  assert.deepEqual(live.errors,[]);
  assert.deepEqual(await page.evaluate(()=>Object.keys(__G.matchQA.errors).filter(k=>__G.matchQA.errors[k])),[]);
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    await run(browser,false);
    await run(browser,true);
    console.log('Original and whole-body views, frozen pose, step, orbit, zoom, player view and live switches passed.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
