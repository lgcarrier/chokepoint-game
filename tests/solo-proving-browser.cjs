// Exercise practice, an asymmetric human match and a full tactical bot round.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function play(browser, kind, settings) {
  const page = await browser.newPage({ viewport:{ width:1080, height:680 } });
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    const url = new URL('chokepoint.html', base);
    url.search = new URLSearchParams({ map:'proving-grounds', variant:'practice', q:'low', dynres:0,
      look:'drag', seed:18, ...settings });
    if (kind==='human') url.searchParams.delete('scrimmage');
    await page.goto(url.href, { waitUntil:'domcontentloaded' });
    if (kind==='human') {
      await page.click('a.cz-lineup');
      await page.waitForURL(u=>u.searchParams.get('scrimmage')==='1');
    }
    await page.waitForFunction(() => window.__fatal || window.__ready);
    assert.equal(await page.evaluate(() => window.__fatal), null);
    if (kind !== 'bots') await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(() => window.__G.game.state === 'playing');
    const state = await page.evaluate(() => {
      const { provingDrills, matchRounds:r, level } = window.__G;
      return { drills: !!provingDrills, practiceC4: !!level.practiceSite,
        mode:r?.mode, sites:r?.siteNames, ops:r?.state.players.filter(p => p.team === 'OPS').length,
        mrc:r?.state.players.filter(p => p.team === 'MRC').length, human:r?.human?.team,
        canBuy:r?.canBuy, money:r?.human?.money, bots:r?.diagnostics().botMode };
    });
    console.log(kind, state);
    assert.equal(state.drills, kind === 'practice');
    assert.equal(state.practiceC4, kind === 'practice');
    if (kind === 'practice') {
      assert.equal(state.mode, undefined);
      const draw = async key => {
        await page.keyboard.press(key);
        await page.waitForFunction(()=>!__G.inventory.state().busy && !__G.cpEquipment.busy);
        return page.evaluate(()=>__G.cpEquipment.active || __G.inventory.active);
      };
      await page.waitForFunction(()=>!__G.inventory.state().busy);
      assert.equal(await draw('3'),'combat_knife');
      const guns = new Set();
      for (const [key,count] of [['1',19],['2',6]]) {
        const group = new Set();
        for (let i=0;i<count;i++) group.add(await draw(key));
        assert.equal(group.size,count);
        assert.equal(group.has('ballistic_shield'),key==='1');
        for (const item of group) if (item!=='ballistic_shield') guns.add(item);
      }
      assert.deepEqual(guns,new Set(await page.evaluate(()=>__G.cp.firearms)));
      assert.equal(await draw('4'),'frag_grenade');
      assert.equal(await draw('5'),'c4');
      assert.equal(await draw('q'),'frag_grenade');
    } else {
      assert.equal(state.mode, 'defusal');
      assert.equal(state.sites, 'A');
      assert.equal(state.bots, 'tactical');
      assert.equal(state.ops, settings.ops ?? 5);
      assert.equal(state.mrc, settings.mrc ?? 5);
    }
    if (kind === 'human') {
      assert.equal(state.human, 'OPS');
      assert.equal(state.canBuy, true);
      const economy = await page.evaluate(async () => {
        const rounds = window.__G.matchRounds;
        const bought = await rounds.buy('defusal_kit');
        return { bought, money:rounds.human.money };
      });
      assert(economy.bought && economy.money < state.money);
      await page.waitForFunction(() => window.__G.matchRounds.state.phase === 'live');
      await page.keyboard.down('w');
      await page.waitForFunction(() => window.__G.player.pos.z < 92.5);
      await page.keyboard.up('w');
    } else if (kind === 'bots') {
      const result = await page.evaluate(async () => {
        const view = window.__spectator;
        view.manual(true);
        view.draw();
        await view.ready();
        const starts = view.state().roster;
        const moved = new Set(), phases = new Set();
        for (let i = 0; i < 160; i++) {
          view.step(60);
          const current = view.state();
          phases.add(current.phase);
          for (const p of current.roster) {
            const s = starts.find(other => other.id === p.id).position;
            if (Math.hypot(s.x - p.position.x, s.z - p.position.z) > 2) moved.add(p.id);
          }
          if (i % 8 === 0) { view.draw(); await new Promise(resolve => setTimeout(resolve, 0)); }
          if (current.phase === 'roundEnd') break;
        }
        view.draw();
        const { reason, winner, score } = window.__G.matchRounds.state;
        return { moved:moved.size, phases:[...phases], reason, winner, score, errors:window.__G.matchQA.errors };
      });
      console.log('bot round', result);
      assert(result.moved >= 6 && result.phases.includes('live') && result.phases.includes('roundEnd'));
      assert.equal(result.score[result.winner], 1);
      assert.deepEqual(result.errors, {});
    }
    if (process.env.CHOKEPOINT_SHOTS) {
      await fs.mkdir(process.env.CHOKEPOINT_SHOTS, { recursive:true });
      await page.screenshot({ path:process.env.CHOKEPOINT_SHOTS + '/pit-' + kind + '.png' });
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => window.__errors), []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome', headless:true });
  try {
    await play(browser, 'human', { scrimmage:1, ops:2, mrc:5, team:'OPS' });
    await play(browser, 'bots', { scrimmage:1, dbg:1, spectator:1, manual:1, cam:'fpv' });
    await play(browser, 'practice', {});
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
