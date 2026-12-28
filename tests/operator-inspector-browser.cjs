// Run against the local development server. Append --all to draw every
// available frame and direction, including alternate sheets and NPCs.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function sweep() {
  const {loadOperator} = await import('/engine/sprites/inspector-operator-render.js');
  const {VintageAssets} = await import('/engine/sprites/atlas.js');
  const roster = await VintageAssets.getRoster();
  const operators = [...roster.OPS, ...roster.MRC];
  const items = new Set(operators.flatMap(skin => roster.heldItems[skin]));
  let painted = 0, fallback = 0, idleViews = 0, views = 0;
  const actors = new Set([...operators, ...roster.special, ...roster.hostages, ...Object.keys(roster.vintageNPCs)]);
  const sample = document.createElement('canvas');
  sample.width = sample.height = 32;
  const context = sample.getContext('2d',{willReadFrequently:true});
  for (const skin of actors) {
    for (const item of operators.includes(skin) ? [...items,'base'] : ['base']) {
      const model = await loadOperator(skin, item);
      const pair = skin + '/' + item;
      const hasSheet = item === 'base' || roster.heldItems[skin].includes(item);
      if (model.fallback !== !hasSheet) throw Error('Wrong sheet selection for ' + pair);
      if (!hasSheet) fallback++;
      else if (item !== 'base') painted++;
      for (const [action,clip] of Object.entries(model.actions)) {
        if (!Number.isFinite(clip.fps) || !clip.count) throw Error('Invalid clip for ' + pair + '/' + action);
        for (let frame = 0; frame < clip.count; frame++) {
          for (const direction of clip.directions || [0,1,2,3,4,5,6,7]) {
            const {canvas, sources} = model.render(action,frame,direction);
            const view = [pair,action,frame,direction].join('/');
            if (!hasSheet && !sources.some(path => path.includes('/props/')))
              throw Error('Missing fallback prop for ' + view);
            context.clearRect(0,0,32,32);
            context.drawImage(canvas,0,0,32,32);
            canvas.width = 0;
            const pixels = context.getImageData(0,0,32,32).data;
            if (!pixels.some((v,i)=>i%4===3 && v>32)) throw Error('Empty sprite for ' + view);
            if (item !== 'base' && action === 'idle' && frame === 0) idleViews++;
            views++;
          }
        }
      }
    }
  }
  return {operators:operators.length, items:items.size, painted, fallback, idleViews, actors:actors.size, views};
}

async function inspect(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}, locale:'en-CA'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.setDefaultTimeout(15000);
  const el = id => page.locator('#' + id);
  const click = id => el(id).click();
  const ready = () => page.waitForSelector('#workspace[aria-busy=false]');
  const shot = async name => {
    if (process.argv.includes('--captures')) await page.screenshot({
      path:'output/playwright/operator-inspector/'+name+'.png', animations:'disabled', fullPage:true
    });
  };
  const select = async (id, value) => { await el(id).selectOption(value); await ready(); };
  const angle = index => page.locator('#angles button[data-direction="' + index + '"]');
  const checkGrid = async () => {
    const canvases = page.locator('#angles button[data-direction] canvas');
    assert.equal(await canvases.count(), 8);
    assert.ok(await canvases.evaluateAll(frames => frames.every(canvas => {
      const {width, height} = canvas;
      if (!canvas.clientWidth || !canvas.clientHeight) return false;
      const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
      return pixels.some((value,i) => i % 4 === 3 && value > 32);
    })), 'Expected eight visible sprites');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Inspector overflows viewport at ' + page.viewportSize().width + 'px');
  };

  await page.goto(new URL('operator-inspector.html?operator=gi_7&item=kestrel_m4&action=idle&frame=1&direction=0', base).href);
  await ready();
  await checkGrid();
  await shot('overview');
  assert.equal(await el('operator').inputValue(), 'gi_7');
  assert.equal(await el('action').inputValue(), 'idle');
  assert.match(await el('name').textContent(), /Kestrel M4/);
  const actions = await el('action').locator('option').evaluateAll(options => options.map(o => o.value));
  for (const id of ['walk','sheetWalk','run','crouchWalk','fire','reload']) assert.ok(actions.includes(id), id);
  await select('action', 'walk');
  await click('toggle');
  await page.waitForFunction(() => document.querySelector('#scrub').value !== '1');
  await click('toggle');
  await el('scrub').fill('1');
  await click('after');
  assert.equal(await el('scrub').inputValue(), '2');
  await click('before');
  assert.equal(await el('scrub').inputValue(), '1');
  await el('scrub').fill('3');
  await angle(2).click();
  await click('focus');
  await el('detail').waitFor();
  await el('zoom').selectOption('2');
  await shot('detail');
  await click('zoomLens');
  await el('viewport').hover();
  await el('lens').waitFor();
  await click('zoomLens');
  await click('all');
  await click('flag');
  await page.locator('#tags input[type=checkbox]').first().check();
  const note = 'Check left hand against grip';
  await el('note').fill(note);
  await shot('flag');
  await el('issue-form').getByRole('button', {name:'Save flag'}).click();
  assert.equal(await el('flag-count').textContent(), '1');

  // Navigate away before reloading so the saved flag must restore the selection.
  await select('operator', 'red_cell');
  await page.locator('#items button[data-item="rh_45_covert_suppressed"]').click();
  await ready();
  assert.match(await el('variant').textContent(), /prop/i);
  await select('action','crouchWalk');
  await checkGrid();
  await shot('prop');
  await page.locator('#items button[data-item="frag_grenade"]').click();
  await ready();
  await select('action','idle');
  await shot('red-cell-frag');
  await click('compare');
  await page.waitForSelector('#comparison[aria-busy=false]');
  await el('line-direction').selectOption('0');
  assert.equal(await page.locator('#comparison canvas').count(),8);
  await shot('lineup');
  await click('line-next');
  assert.equal(await el('line-frame').textContent(),'2 / 2');
  await page.locator('#comparison button[aria-current=true]').click();
  await ready();
  assert.equal(await el('scrub').inputValue(),'2');
  await select('action','prime');
  await shot('red-cell-prime');
  await click('batch');
  assert.equal(await el('flag-count').textContent(),'1');
  assert.match(await el('coverage').textContent(),/^8 \//);
  const [download] = await Promise.all([
    page.waitForEvent('download'), click('checklist').then(()=>click('export'))
  ]);
  const report = JSON.parse(require('fs').readFileSync(await download.path(),'utf8'));
  assert.equal(report.reviews.length,9);
  assert.ok(report.reviews.some(entry=>entry.note===note && entry.direction===2));
  // A conflict with a pass must never erase an existing note.
  const backup = {format:report.format,reviews:[
    {...report.reviews.find(entry=>entry.note===note),status:'passed'},
    {...report.reviews.find(entry=>entry.note===note),direction:5,note:'Back of rifle'}
  ]};
  await el('file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await page.waitForFunction(() => document.querySelector('#flag-count').textContent==='2');
  await page.keyboard.press('Escape');
  await page.reload();
  await ready();
  assert.equal(await el('operator').inputValue(), 'red_cell');
  assert.equal(await el('flag-count').textContent(), '2');
  await click('checklist');
  await el('log').locator('button').filter({hasText:note}).click();
  await ready();
  assert.equal(await el('operator').inputValue(), 'gi_7');
  assert.match(await el('name').textContent(), /Kestrel M4/);
  assert.equal(await el('action').inputValue(), 'walk');
  assert.equal(await el('scrub').inputValue(), '3');
  assert.equal(await angle(2).getAttribute('aria-current'), 'true');

  await page.setViewportSize({width:390,height:844});
  await click('all');
  await select('mobile-item', 'ballistic_shield');
  await select('action', 'raised');
  await checkGrid();
  await shot('mobile');
  await select('operator','vip');
  await select('action','idle');
  await checkGrid();
  await select('operator','gi_7');
  await select('mobile-item','base');
  await select('action','rearPistol');
  assert.equal(await page.locator('#angles button:visible').count(),1);
  await page.setViewportSize({width:1440,height:900});
  await page.goto(new URL('operator-inspector.html?operator=red_cell&item=rh_45_covert_suppressed',base).href);
  await ready();
  await click('animations-link');
  await page.waitForSelector('#workspace[aria-busy=false] #weapon[data-frame]');
  const operatorsLink = page.getByRole('link',{name:'Operator inspector'});
  await operatorsLink.click();
  await ready();
  assert.equal(await el('operator').inputValue(),'red_cell');
  assert.equal(await el('mobile-item').inputValue(),'rh_45_covert_suppressed');
  await click('sounds-link');
  await page.waitForSelector('#player[data-id]');
  assert.equal(await el('item').inputValue(),'rh_45_covert');
  await operatorsLink.click();
  await ready();
  assert.equal(await el('operator').inputValue(),'red_cell');
  assert.equal(await el('mobile-item').inputValue(),'rh_45_covert_suppressed');
  await page.getByRole('link',{name:'Radio inspector'}).click();
  await page.waitForSelector('#player[data-id]');
  await operatorsLink.click();
  await ready();
  if (process.argv.includes('--all')) {
    const {views,actors,...result} = await page.evaluate(sweep);
    assert.deepEqual(result, {operators:8, items:34, painted:267, fallback:5, idleViews:2176});
    console.log('All sprite views passed', {views,actors,...result});
  }
  assert.deepEqual(errors, []);
  console.log('Operator views, frame controls, prop fallback, review persistence and responsive layout passed.');
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
