// Against a served game build, run node tests/operator-picker.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const roster = require('../assets/vintage/roster.json');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function exercise(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.setDefaultTimeout(75000);
  const title = page.locator('.m-title .operator-picker');
  const pause = page.locator('[data-s=paused] .operator-picker');
  const side = team => page.click('.m-title [data-team=' + team + ']');
  const sounds = () => page.evaluate(() => {
    const {ui_hover=0, ui_click=0} = window.__G.audio.diagnostics().perType;
    return [ui_hover, ui_click];
  });
  async function pick(card) {
    await page.mouse.move(5,5);
    const [hover, click] = await sounds();
    await card.hover();
    assert.deepEqual(await sounds(), [hover+1, click], 'One menu sound on hover');
    await card.click();
    assert.deepEqual(await sounds(), [hover+1, click+1], 'One menu sound on selection');
  }
  async function open(map, variant) {
    const url = new URL('chokepoint.html', base);
    url.search = new URLSearchParams({ map, variant, look:'drag', q:'low', dynres:0, seed:19 });
    await page.goto(url.href, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() => window.__fatal || window.__ready);
    assert.equal(await page.evaluate(() => window.__fatal), null);
    await title.waitFor();
  }
  async function lineup(picker, team, chosen) {
    assert(await picker.isVisible());
    assert.equal(await picker.locator('select').count(), 0);
    const cards = await picker.getByRole('radio').evaluateAll(radios => radios.map(input => {
      const style = getComputedStyle(input.nextElementSibling, '::before');
      const [width,height] = style.backgroundSize.split(' ').map(parseFloat);
      const cell = (percent,size) => Number((parseFloat(percent) * (size/100-1) / 100).toFixed(3));
      return [input.value, input.checked, cell(style.backgroundPositionX,width), cell(style.backgroundPositionY,height)];
    }));
    if (team === 'vip') {
      assert.deepEqual(cards, roster.special.map((id,i) => [id,id === chosen,i%4,4+Math.floor(i/4)]));
      return;
    }
    const row = team === 'OPS' ? 0 : 2;
    assert.deepEqual(cards, roster[team].map((id, i) => [id, id === chosen, i, row + Number(id === chosen)]));
  }
  async function deployed(team, skin) {
    await page.waitForFunction(() => window.__G.game.state === 'playing' && !window.__G.inventory.state().busy);
    const pistol = team === 'OPS' ? 'rh_45_covert' : 'volk_9x19';
    assert.deepEqual(await page.evaluate(() => {
      const { player, matchRounds:{human}, inventory, vintageAssets } = window.__G;
      return [human.team, human.skin, player.skin, vintageAssets.operator.skin, human.inventory, inventory.active];
    }), [team, skin, skin, skin, ['combat_knife', pistol], pistol]);
    assert.deepEqual(await page.evaluate(() => window.__errors), []);
  }

  await open('basilique', 'defusal');
  await lineup(title, 'OPS', 'gi_7');
  await page.mouse.click(5,5); // Unlock Web Audio with a user gesture.
  await page.waitForFunction(() => window.__G.audio.ctx.state === 'running');
  await pick(title.getByRole('radio', {name:'Sonder-9'}));
  const [hover, click] = await sounds();
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await sounds(), [hover, click+1]);
  await page.keyboard.press('Enter');
  assert.deepEqual(await sounds(), [hover, click+2]);
  await lineup(title, 'OPS', 'c_squadron');
  await side('MRC');
  await lineup(title, 'MRC', 'jackal_crew');
  await title.getByRole('radio', {name:'Cold Front'}).click();
  await side('spectator');
  assert(await title.isHidden());
  await page.selectOption('.cz-language', 'fr');
  assert(await title.isHidden(), 'Changing language exposed spectator controls');
  await side('OPS');
  await lineup(title, 'OPS', 'c_squadron');
  assert.equal(await title.getAttribute('aria-label'), 'Opérateur · Forces spéciales');
  await page.click('.m-title [data-act=deploy]');
  await deployed('OPS', 'c_squadron');
  await page.keyboard.press('p');
  await pause.waitFor();
  await lineup(pause, 'OPS', 'c_squadron');
  await pick(pause.getByRole('radio', {name:'NAVTAC'}));
  assert.equal(await page.evaluate(() => window.__G.audio.audible), false, 'Gameplay stays muted during pause');
  await page.click('[data-s=paused] [data-act=resume]');
  await deployed('OPS', 'navtac');

  // A second match restores both choices from storage, including the pause edit.
  await open('frontenac', 'vip');
  await lineup(title, 'OPS', 'navtac');
  await side('vip');
  await lineup(title, 'vip', 'vip');
  assert.equal(await title.getAttribute('aria-label'), 'Opérateur · VIP');
  await pick(title.getByRole('radio', {name:'VIP'}));
  await side('OPS');
  await lineup(title, 'OPS', 'navtac');
  await side('MRC');
  assert.equal(await title.getAttribute('aria-label'), 'Opérateur · Mercenaires');
  await lineup(title, 'MRC', 'cold_front');
  await page.click('.m-title [data-act=deploy]');
  await deployed('MRC', 'cold_front');

  await open('frontenac', 'vip');
  await side('vip');
  await page.click('.m-title [data-act=deploy]');
  await deployed('OPS', 'vip');
  assert.equal(await page.evaluate(() => window.__G.matchRounds.human.isVip), true);
  await page.keyboard.press('p');
  await pause.waitFor();
  await lineup(pause, 'vip', 'vip');

  await open('proving-grounds', 'practice');
  await page.click('.m-title button[value=MRC]');
  await lineup(title, 'MRC', 'cold_front');
  await title.getByRole('radio', {name:'Red Cell'}).click();
  assert.equal(await page.evaluate(() => window.__G.player.skin), 'red_cell');
  await page.click('.m-title button[value=vip]');
  await lineup(title, 'vip', 'vip');
  await page.click('.m-title button[value=OPS]');
  await lineup(title, 'OPS', 'navtac');
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome' });
  try {
    await exercise(await browser.newPage({ locale:'en-CA', viewport:{width:1080,height:680} }));
    console.log('Solo operator selection passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
