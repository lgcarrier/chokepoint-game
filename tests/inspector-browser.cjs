// Use a fresh browser context. No local player preferences or checklist entries
// are shared with the developer's profile.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const folder = 'output/playwright/inspector/';

async function inspect(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900},locale:'en-CA'});
  const errors = [], propRequests = [];
  page.setDefaultTimeout(12000);
  page.on('request',req => {
    if (req.url().includes('/assets/vintage/props/')) propRequests.push(req.url());
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const el = id => page.locator('#'+id);
  const click = id => el(id).click();
  const current = () => el('weapon').getAttribute('data-frame');
  const artwork = () => page.locator('#prop .cp-buy').getAttribute('data-item');
  const ready = () => page.waitForSelector('#workspace[aria-busy=false] #weapon[data-frame]');
  const select = async (id,value) => {
    await el(id).selectOption(value);
    await ready();
  };
  const shot = async name => {
    await page.waitForSelector('#filmstrip[aria-busy=false]');
    await page.waitForLoadState('networkidle');
    await page.screenshot({path:folder+name+'.png',animations:'disabled'});
  };
  async function fits(width,height) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.ok(await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth <= innerWidth && root.scrollHeight <= innerHeight &&
        document.getElementById('screen').getBoundingClientRect().width > 100;
    }), 'Layout overflow at '+width+' × '+height);
    assert.ok(await el('prop').evaluate(host => {
      const icon = host.querySelector('.cp-buy'), image = icon.querySelector('image');
      const rect = icon.getBoundingClientRect(), select = host.nextElementSibling;
      const [,,w,h] = CPItemAtlas.sheets.buy.frames[icon.dataset.item];
      return image.href.baseVal.endsWith('/assets/hud/items/buy_atlas.png') &&
        image.parentNode.width.baseVal.value === w && image.parentNode.height.baseVal.value === h &&
        rect.width >= 36 && rect.width === rect.height*2 &&
        rect.right <= select.getBoundingClientRect().left + parseFloat(getComputedStyle(select).paddingLeft);
    }), 'Buy-menu thumbnail clipped or overlapping the label at '+width);
  }
  await page.goto(new URL('inspector.html',base).href);
  await ready();
  assert.equal(await current(),'rh_45_covert/attach/1');
  assert.equal(await artwork(),'rh_45_covert_suppressed');
  assert.equal(await el('operator').locator('option').count(),9);
  assert.equal(await el('progress').textContent(),'0 / 4,607');
  await shot('overview');
  assert.equal(await el('filmstrip').locator('.cut').count(),0);
  assert.equal(await el('cuts').isDisabled(),true);
  assert.equal(await el('cuts').textContent(),'No cuts detected');
  await click('guides');
  assert.equal(await el('lines').isVisible(),true);
  await shot('sleeve');
  await click('next');
  assert.equal(await current(),'rh_45_covert/attach/2');
  await click('prev');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await current(),'rh_45_covert/attach/0');
  await page.keyboard.press('ArrowRight');
  assert.equal(await current(),'rh_45_covert/attach/1');
  await page.locator('[data-color="#65cf79"]').click();
  assert.equal(await el('screen').evaluate(e => getComputedStyle(e).backgroundColor),'rgb(101, 207, 121)');
  await el('color').evaluate(input => {
    input.value = '#122334';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  });
  assert.equal(await el('screen').evaluate(e => getComputedStyle(e).backgroundColor),'rgb(18, 35, 52)');
  await page.locator('[data-color="#b2d3db"]').click();
  for (const [ratio,width] of [['21:9',2520],['4:3',1440],['16:10',1728],['16:9',1920]]) {
    await page.locator('[data-ratio="'+ratio+'"]').click();
    assert.deepEqual(await el('weapon').evaluate(c => [c.width,c.height]),[width,1080]);
    assert.equal(await current(),'rh_45_covert/attach/1');
    await page.waitForSelector('#filmstrip[aria-busy=false]');
    assert.equal(await el('filmstrip').locator('.cut').count(),0,ratio);
  }
  await click('nvg');
  assert.equal(await page.locator('#screen .cp-nvg-screen').isVisible(),true);
  await click('nvg');
  await click('guides');
  await click('pin');
  await select('operator','red_cell');
  assert.equal(await current(),'rh_45_covert/attach/1');
  assert.match(await el('pinned').getAttribute('data-caption'),/C-Squadron/);
  assert.match(await el('screen').getAttribute('data-caption'),/Red Cell/);
  await shot('comparison');
  await click('pin');
  await select('operator','c_squadron');
  await click('focus');
  assert.equal(await page.locator('aside').isVisible(),false);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('aside').isVisible(),true);
  await select('speed','.25');
  await click('play');
  await page.waitForFunction(() => document.querySelector('#weapon').dataset.frame !== 'rh_45_covert/attach/1');
  await page.keyboard.press('Space');
  assert.equal(await el('play').getAttribute('aria-label'),'Play');
  await click('loop');
  await select('speed','2');
  await click('play');
  await page.waitForSelector('#play[aria-label=Play]');
  assert.equal(await current(),'rh_45_covert/attach/12');
  await click('loop');
  await el('scrub').evaluate(s => { s.value=140; s.dispatchEvent(new Event('input')); });
  assert.equal(await current(),'rh_45_covert/attach/1');
  await page.locator('[data-ratio="4:3"]').click();
  await click('flag');
  await el('note').fill('Sleeve edge at left');
  await page.locator('#review-form button[type=submit]').click();
  assert.equal(await el('progress').textContent(),'1 / 4,607');
  await click('advance');
  await ready();
  assert.equal(await current(),'rh_45_covert/detach/0');
  await click('pass');
  await page.reload();
  await ready();
  assert.equal(await el('progress').textContent(),'2 / 4,607');
  await click('checklist');
  await el('filter').selectOption('defect');
  await el('search').fill('sleeve edge');
  assert.equal(await el('results').locator('button').count(),1);
  await shot('checklist');
  const download = page.waitForEvent('download');
  await click('export');
  const file = await (await download).path();
  await el('results').locator('button').click();
  await ready();
  assert.equal(await current(),'rh_45_covert/attach/1');
  assert.equal(await el('weapon').evaluate(c=>c.width),1440);
  await click('review-status');
  assert.equal(await el('note').inputValue(),'Sleeve edge at left');
  await click('reset');
  await click('checklist');
  await el('upload').setInputFiles(file);
  await page.waitForFunction(() => document.getElementById('storage').textContent.includes('Imported 2'));
  assert.equal(await el('results').locator('button').count(),1);
  await page.keyboard.press('Escape');
  await select('operator','cold_front');
  await select('item','kestrel_m4');
  assert.equal(await el('filmstrip').locator('button').count(),5);
  await page.locator('#filmstrip button').nth(1).click();
  assert.equal(await current(),'kestrel_m4/attach/1');
  assert.equal(await artwork(),'kestrel_m4_suppressed');
  await select('item','ballistic_shield_rh_45_covert_suppressed');
  assert.equal(await artwork(),'ballistic_shield');
  await page.locator('#actions button').filter({hasText:'Raise shield'}).click();
  assert.equal(await current(),'ballistic_shield/ballistic_shield_up/0');
  await select('item','apex_338');
  await page.locator('#actions button').filter({hasText:'Scope 2'}).click();
  assert.equal(await current(),'apex_338/scope/2');
  assert.equal(await page.locator('#screen .cp-scope').isVisible(),true);
  await shot('scope');
  await select('item','c4');
  assert.equal(await artwork(),'c4');
  await page.locator('#actions button').filter({hasText:'Plant'}).click();
  await page.locator('#filmstrip button').last().click();
  assert.equal(await current(),'c4/plant/16');
  await select('operator','gi_7');
  await select('item','defusal_kit');
  assert.equal(await current(),'defuse/kit_full/0');
  await select('item','defuse_training');
  assert.equal(await artwork(),'defusal_kit');
  await select('item','vest_helmet');
  assert.match(await el('notice').textContent(),/no first-person animation/);
  await select('operator','vip');
  assert.equal(await el('item').locator('option[value=defuse_training]').count(),0);
  await select('item','defusal_kit');
  assert.equal(await current(),'defuse/kit_full/0');
  await page.locator('#actions button').filter({hasText:'Without kit · full'}).click();
  await ready();
  assert.equal(await current(),'defuse/nokit_full/0');
  await select('item','frag_grenade');
  assert.equal(await artwork(),'frag_grenade');
  await page.locator('#actions button').filter({hasText:'After throw'}).click();
  assert.equal(await el('play').isDisabled(),true);
  assert.match(await el('cuts').textContent(),/Empty after throw/);
  await page.goto(new URL('inspector.html',base).href);
  await ready();
  for (const [w,h] of [[1280,720],[810,710],[768,1024],[393,852],[360,740],[320,650]]) {
    await fits(w,h);
    if (w===393) {
      await shot('mobile');
      await select('action','detach');
      assert.equal(await current(),'rh_45_covert/detach/0');
      assert.equal(await artwork(),'rh_45_covert_suppressed');
      await select('action','idle');
      assert.equal(await artwork(),'rh_45_covert');
      await select('action','fireSuppressed');
      assert.equal(await artwork(),'rh_45_covert_suppressed');
    }
  }

  // Recreate the old sleeve crop on two nonadjacent frames in this page only.
  // Keep the gun, timing and placement intact so the real scanner sees the cut.
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/assets/vintage/pistols/original/rh_45_covert.json*',async route => {
    const sheet = await (await route.fetch()).json();
    for (const i of [1,4]) {
      const f = sheet.clips.attach[i];
      const cell = sheet.frames[[f.x,f.y,f.w,f.h].join(',')];
      const trim = -f.ox - cell[1];
      assert.ok(trim > 0);
      cell[0][0] += trim * sheet.density;
      cell[0][2] -= trim * sheet.density;
      cell[1] += trim;
    }
    await route.fulfill({json:sheet});
  });
  await page.goto(new URL('inspector.html?operator=c_squadron&item=rh_45_covert&action=attach&frame=1',base).href);
  await ready();
  await page.waitForSelector('#filmstrip[aria-busy=false]');
  const flagged = await el('filmstrip').locator('button').evaluateAll(buttons =>
    buttons.flatMap((button,i) => button.classList.contains('cut') ? [i] : []));
  assert.deepEqual(flagged,[1,4]);
  for (const i of [1,4,1]) {
    await click('cuts');
    assert.equal(await current(),'rh_45_covert/attach/'+i);
    assert.equal(await el('lines').isVisible(),true);
    assert.ok(await el('lines').evaluate(async canvas => {
      const {findCutEdges} = await import('/engine/sprites/inspector-edges.js');
      const [edge] = findCutEdges(document.getElementById('weapon'));
      return edge && edge.x1 === edge.x2 &&
        canvas.getContext('2d').getImageData(edge.x1,(edge.y1+edge.y2)/2,1,1).data[3] > 0;
    }), 'Missing guide on the clipped sleeve');
  }
  assert.deepEqual(propRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('Inspector controls, review persistence, frame links, cut guides, overlays and responsive layout passed.');
}

(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
