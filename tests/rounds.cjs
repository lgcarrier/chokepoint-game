// Play a team round through the start of the next with the game clock in manual mode.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const cases = [['furnace', 'defusal'], ['frontenac', 'defusal'], ['frontenac', 'vip'], ['rig09', 'hostage']];
async function play(browser, map, variant) {
  const page = await browser.newPage({viewport:{width:960,height:540}});
  page.setDefaultTimeout(120000);
  const errors = new Set();
  page.on('pageerror', error => errors.add(error.stack || error.message));
  page.on('console', msg => { if (msg.type()==='error') errors.add(msg.text()); });
  page.on('response', res => { if (!res.ok() && res.status() >= 400) errors.add(res.status()+' '+res.url()); });
  try {
    const url = new URL('chokepoint.html',root);
    url.search = new URLSearchParams({map,variant,seed:18,dbg:1,spectator:1,manual:1,
      cam:'fpv',q:'low',rules:'chokepoint',bots:'tactical'});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__fatal || window.__spectator?.state().active);
    const result = await page.evaluate(async () => {
      if (window.__fatal) throw Error(window.__fatal);
      const view = window.__spectator;
      view.manual(true);
      view.draw();
      await view.ready();
      const initial = view.state();
      const phases = new Set();
      let reason, winner, moved=0, elapsed=0;
      for (; elapsed < 230; elapsed++) {
        view.step(60);
        const state = view.state();
        phases.add(state.phase);
        if (state.phase === 'roundEnd') {
          ({reason, winner} = window.__G.matchRounds.state);
        }
        if (elapsed % 10 === 0 || state.phase==='roundEnd') {
          view.draw();
          await new Promise(resolve => setTimeout(resolve, 0));
        }
        if (state.round > initial.round) break;
        if (state.phase==='live') {
          moved = Math.max(moved,state.roster.filter(p => {
            const start = initial.roster.find(s=>s.id===p.id).position;
            return Math.hypot(p.position.x-start.x,p.position.z-start.z)>1;
          }).length);
        }
      }
      view.draw();
      const end = view.state();
      return {mode:end.gameMode, round:end.round, count:end.roster.length,
        score:window.__G.matchRounds.state.score, elapsed:elapsed+1, moved, phases:[...phases],
        reason, winner, loopErrors:window.__G.matchQA.errors, errors:window.__errors};
    });
    console.log(map, JSON.stringify(result));
    assert.deepEqual([...errors],[]);
    assert.deepEqual(result.errors,[]);
    assert.ok(!Object.values(result.loopErrors).some(Boolean));
    assert.equal(result.mode,variant);
    assert.equal(result.round,2);
    assert.equal(result.count,10);
    assert.ok(result.moved>0 && result.phases.includes('live') && result.phases.includes('roundEnd'));
    assert.ok(['OPS','MRC'].includes(result.winner));
    assert.equal(result.score[result.winner],1);
  } finally {
    await page.context().close();
  }
}
(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    for (const [map,mode] of cases) await play(browser,map,mode);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
