// Exercise practice, an asymmetric human match and a full tactical bot round.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function combatTiming(page) {
  await page.evaluate(() => {
    __G.matchQA.manual = true;
    __G.matchQA.skipRender = true;
  });
  const select = id => page.evaluate(id => __G.inventory.select(id), id);
  const frames = (count, hz = 60) => page.evaluate(([count, hz]) => {
    for (let n = 0; n < count; n++) __G.matchQA.step(1/hz);
    return {ammo:__G.weapon.ammo, silenced:__G.cpModes.silenced, pin:__G.cpEquipment.grenadePrimed};
  }, [count, hz]);

  // Exercise the real movement controller while switching at full stride.
  assert.ok(await page.evaluate(() => __G.cpEquipment.select('combat_knife')));
  await page.keyboard.down('w');
  await frames(16);
  assert.ok(Math.abs(await page.evaluate(() => __G.player.speed) - 6.86) < 1e-6);
  assert.ok(await select('rh_45_covert'));
  await frames(3);
  assert.ok(Math.abs(await page.evaluate(() => __G.player.speed) - 6.35) < 1e-6);
  await page.keyboard.up('w');
  await frames(16);
  console.log('Running with the knife and switching to the pistol OK');

  assert.ok(await select('kestrel_m4'));
  await page.keyboard.press('t');
  assert.equal((await frames(29,15)).silenced, false);
  assert.equal((await frames(1,15)).silenced, true);
  assert.equal(await page.evaluate(() => __G.time.dt), .05, 'movement still has a bounded step');

  assert.ok(await select('apex_338'));
  await page.mouse.click(540,340); // A complete press and release between frames.
  assert.equal((await frames(1)).ammo, 9);
  assert.ok(await select('rh_45_covert'));
  await frames(17);
  assert.ok(await select('apex_338'));
  await page.mouse.down();
  assert.equal((await frames(1)).ammo, 9, 'switching cannot bypass the bolt cycle');
  assert.equal((await frames(68)).ammo, 9);
  assert.equal((await frames(1)).ammo, 8);
  await page.mouse.up();
  await frames(1);

  assert.ok(await page.evaluate(() => __G.cpEquipment.select('smoke_grenade')));
  await frames(3);
  await page.mouse.click(540,340);
  assert.equal((await frames(5)).pin, false);
  assert.equal((await frames(1)).pin, true);
  await frames(59);
  assert.equal(await page.evaluate(() => __G.cpEquipment.state().projectiles.length), 1);
  assert.deepEqual(await page.evaluate(() => __G.matchQA.errors), {});
  console.log('15 FPS suppressor, Apex switch, quick tap and buffered smoke throw OK');

  // Keep fire down past the release. Equipment stays selected until mouseup,
  // but the first-person charge should already be gone.
  await frames(60);
  assert.ok(await page.evaluate(() => {
    __G.player.pos.fromArray(__G.cpEquipment.state().practiceZone);
    return __G.cpEquipment.select('c4');
  }));
  await frames(60);
  await page.mouse.down();
  const planted = await page.evaluate(() => {
    const {cpEquipment, cp:{diagnostics}, matchQA} = __G;
    const canvas = document.getElementById('vintage-weapon');
    const visible = new Set();
    for (let i = 0; i < 260; i++) {
      matchQA.step(1/60);
      if (!canvas.hidden && cpEquipment.state().bomb) visible.add(diagnostics.frame);
    }
    return {visible:[...visible], hidden:canvas.hidden, frame:diagnostics.frame, active:cpEquipment.active};
  });
  assert.deepEqual(planted, {
    visible:['c4/release/0','c4/release/1','c4/release/2','c4/release/3'],
    hidden:true, frame:null, active:'c4'
  });
  assert.doesNotMatch(await page.locator('.cp-inventory-hint').textContent(), /to plant/i);
  const prompt = page.locator('.cp-practice-prompt');
  assert.match(await prompt.textContent(), /to defuse/i);
  await page.evaluate(() => { __G.player.pos.x += 4; });
  await frames(2);
  assert.equal(await prompt.textContent(), '', 'no prompt to replant after walking away');
  await page.mouse.up();
  await frames(2);
  await page.waitForFunction(() => __G.cpEquipment.active !== 'c4');
  assert.deepEqual(await page.evaluate(() => __G.matchQA.errors), {});
  console.log('Practice C4 releases once and stays hidden while fire is held');
}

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
      await combatTiming(page);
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
    await play(browser, 'practice', {dbg:1, operator:'red_cell'});
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
