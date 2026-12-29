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
  let painted = 0, fallback = 0, pairs = 0, idleViews = 0, views = 0, wholeBody = 0;
  const actors = new Set([...operators, ...roster.special, ...roster.hostages, ...Object.keys(roster.vintageNPCs)]);
  const sample = document.createElement('canvas');
  const target = document.createElement('canvas');
  target.getContext('2d',{willReadFrequently:true});
  const strides = {walk:8, run:8, crouchWalk:8, jump:4, crouchJump:4};
  sample.width = sample.height = 32;
  const context = sample.getContext('2d',{willReadFrequently:true});
  for (const skin of actors) {
    const shields = (roster.shieldCompanions?.[skin] || []).map(id=>'ballistic_shield_'+id);
    for (const item of operators.includes(skin) ? [...items,...shields,'base'] : ['base']) {
      const model = await loadOperator(skin, item);
      const pair = skin + '/' + item;
      const hasSheet = item === 'base' || shields.includes(item) || roster.heldItems[skin].includes(item);
      if (model.fallback !== !hasSheet) throw Error('Wrong sheet selection for ' + pair);
      if (!hasSheet) fallback++;
      else if (shields.includes(item)) {
        pairs++;
        if (model.key!==skin+'-'+item) throw Error('Wrong shield companion for '+pair);
      }
      else if (item !== 'base') painted++;
      if (roster.artRevision && operators.includes(skin) && !model.wholeBody)
        throw Error('Missing full body for '+pair);
      if (model.wholeBody && hasSheet) {
        wholeBody++;
        for (const [gait,steps] of Object.entries(strides)) {
          if (model.actions[gait]?.count!==steps) throw Error('Missing full gait for '+pair+'/'+gait);
          for (const event of ['fire','fireLeft','reload','hit','prime','throw']) {
            const stages=model.actions[event]?.count;
            if (!stages) continue;
            const action=gait+event[0].toUpperCase()+event.slice(1);
            const clip=model.actions[action];
            if (clip?.strideCount!==steps || clip.count!==stages*steps)
              throw Error('Incorrect movement stage length for '+pair+'/'+action);
          }
        }
        if (model.actions.sheetWalk || model.actions.rearPistol) throw Error('Legacy pose on full-body sheet '+pair);
      }
      for (const [action,clip] of Object.entries(model.actions)) {
        await model.prepare(action);
        if (!Number.isFinite(clip.fps) || !clip.count) throw Error('Invalid clip for ' + pair + '/' + action);
        if (clip.strideCount && clip.count%clip.strideCount)
          throw Error('Incomplete stride for '+pair+'/'+action);
        for (let frame = 0; frame < clip.count; frame++) {
          for (const direction of clip.directions || [0,1,2,3,4,5,6,7]) {
            const {canvas, sources, scale, layer} = model.render(action,frame,direction,{gameScale:true,target});
            const view = [pair,action,frame,direction].join('/');
            if (roster.artRevision==='whole-v2' && operators.includes(skin) && clip.strideCount &&
                /Reload$/.test(action) && !sources.some(path=>path.endsWith('.motion.webp')))
              throw Error('Missing movement page for '+view);
            if (model.wholeBody && hasSheet && (scale!==1 || layer!=='Full body'))
              throw Error('Unexpected composition or height adjustment for '+view);
            if (!hasSheet && !sources.some(path => path.includes('/props/')))
              throw Error('Missing fallback prop for ' + view);
            context.clearRect(0,0,32,32);
            context.drawImage(canvas,0,0,32,32);
            const pixels = context.getImageData(0,0,32,32).data;
            if (!pixels.some((v,i)=>i%4===3 && v>32)) throw Error('Empty sprite for ' + view);
            if (item !== 'base' && action === 'idle' && frame === 0) idleViews++;
            views++;
          }
        }
      }
      model.close();
      if (roster.artRevision==='whole-v2' && operators.includes(skin)) {
        // One drawing per pole, rotated around the actor for each heading.
        for (const elevation of ['top','bottom']) {
          const vertical = await loadOperator(skin,item,elevation);
          for (const [action,clip] of Object.entries(model.actions)) {
            if (vertical.actions[action]?.count!==clip.count) throw Error('Missing vertical clip for '+pair+'/'+action);
            for (let frame=0;frame<clip.count;frame++) {
              const result=vertical.render(action,frame,frame%8,{target});
              context.clearRect(0,0,32,32);
              context.drawImage(result.canvas,0,0,32,32);
              if (result.column!==0 || !result.source.endsWith('.'+elevation+'.webp') ||
                  !context.getImageData(0,0,32,32).data.some((v,i)=>i%4===3&&v>32))
                throw Error('Invalid '+elevation+' sprite for '+pair+'/'+action+'/'+frame);
              views++;
            }
          }
          vertical.close();
        }
      }
    }
    if (operators.includes(skin)) await window.reportSweep(skin,views);
  }
  return {operators:operators.length, items:items.size, painted, fallback, pairs, idleViews, wholeBody, actors:actors.size, views};
}

async function inspectPilot(page, shot) {
  const reviews = () => page.evaluate(() => Object.entries(localStorage)
    .filter(([name])=>name.startsWith('chokepoint.operator-inspector.v1')));
  const saved = await reviews();
  const ready = async () => {
    await page.waitForSelector('#pilot[open][aria-busy=false]');
    assert.ok(await page.isHidden('#pilot-status'),await page.textContent('#pilot-status'));
  };
  const phase = () => page.locator('#pilot-phases button[aria-pressed=true]').getAttribute('data-frame');
  const items = ['kestrel_m4_suppressed','moretti_twin_40'];
  const frames = new Set();
  assert.ok(saved.length);
  assert.ok(!require('node:fs').existsSync(require('node:path').join(__dirname,'../dist/operator-pilot')),
    'Pilot sprites must stay out of the release build');

  await page.goto(new URL('operator-inspector.html?pilot=1&operator=cold_front&item=kestrel_m4_suppressed&action=crouchWalk&frame=5&direction=1',base).href);
  await ready();
  assert.equal(await page.inputValue('#pilot-item'),items[0]);
  assert.equal(await page.inputValue('#pilot-direction'),'1');
  assert.equal(await phase(),'5');
  assert.equal(await page.locator('#pilot-stage .caption').first().innerText().then(t=>t.split(/\s+/)[0]),'Original');
  await shot('cold-front-pilot');
  await page.click('#pilot-next');
  assert.equal(await phase(),'7');
  await page.click('#pilot-next');
  assert.equal(await phase(),'1');
  await page.click('#pilot-prev');
  assert.equal(await phase(),'7');
  await page.click('#pilot-toggle');
  await page.waitForSelector('#pilot-phases button[data-frame="7"][aria-pressed=false]');
  await page.click('#pilot-toggle');
  assert.equal(await page.getAttribute('#pilot-toggle','aria-label'),'Play');

  // Both sides are pinned snapshots from the original comparison, independent
  // of subsequent revisions of the runtime atlas.
  for (const item of items) {
    await page.selectOption('#pilot-item',item);
    await ready();
    const reference = new URL(await page.getAttribute('#pilot-reference','href'),base);
    assert.equal(reference.searchParams.get('operator'),'cold_front');
    assert.equal(reference.searchParams.get('item'),item.replace(/_suppressed$/,''));
    assert.equal(reference.searchParams.get('action'),item.endsWith('_suppressed')?'idleSuppressed':'idle');
    assert.equal(await page.locator('#pilot-reference canvas').count(),1);
    for (const direction of [0,1,2]) {
      await page.selectOption('#pilot-direction',String(direction));
      await ready();
      for (const frame of [1,3,5,7]) {
        await page.click('#pilot-phases button[data-frame="'+frame+'"]');
        await ready();
        const src = item+'/'+direction+'-'+frame+'.png';
        const data = await page.evaluate(async ({item,src}) => {
          const sources = [['#pilot-original','original/'],['#pilot-new','']];
          const width=item==='kestrel_m4_suppressed'?320:288, height=256;
          return Promise.all(sources.map(async ([selector,folder])=>{
            const image = new Image();
            image.src = '/operator-pilot/'+folder+src;
            await image.decode();
            if (image.naturalWidth!==width || image.naturalHeight!==height)
              throw Error('Incorrect image dimensions for '+image.src);
            const expected = document.createElement('canvas');
            expected.width = width;
            expected.height = height;
            const ctx = expected.getContext('2d');
            ctx.drawImage(image,0,0);
            const pixels = ctx.getImageData(0,0,width,height).data;
            if (pixels[3] || !pixels.some((v,i)=>i%4===3 && v>32)) throw Error('Invalid alpha for '+image.src);
            const displayed = document.querySelector(selector).toDataURL();
            if (displayed !== expected.toDataURL()) throw Error('Incorrect snapshot for '+image.src);
            return displayed;
          }));
        },{item,src});
        assert.notEqual(data[0],data[1],'Duplicate comparison sides for '+src);
        assert.ok(!frames.has(data[1]),'Duplicate pilot sprite at '+src);
        frames.add(data[1]);
      }
    }
  }
  assert.equal(frames.size,24);
  await page.keyboard.press('Escape');
  await page.waitForURL(url=>!url.searchParams.has('pilot'));
  const original = page.url();
  const viewport = page.viewportSize();
  await page.setViewportSize({width:390,height:844});
  await page.click('#open-pilot');
  await ready();
  assert.ok(await page.locator('#pilot').evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth),
    'Pilot overflows on mobile');
  await shot('cold-front-pilot-mobile');
  await page.keyboard.press('a');
  await page.click('#pilot-close');
  await page.waitForURL(original);
  await page.setViewportSize(viewport);
  assert.deepEqual(await reviews(),saved);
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
  const canvasUrls = selector => page.locator(selector+' canvas').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()));
  async function checkHitboxes(selector,toggle,name) {
    const clean = await canvasUrls(selector);
    assert.equal(clean.length,8);
    assert.equal(await el(toggle).getAttribute('aria-pressed'),'false');
    await click(toggle);
    const visible = await canvasUrls(selector);
    assert.ok(visible.every((url,i)=>url!==clean[i]),'All eight '+name+' canvases show an overlay');
    await shot('hitboxes-'+name);
    if (name==='level') {
      assert.equal(new URL(page.url()).searchParams.get('hitboxes'),'1');
      assert.match(await el('hit-legend').innerText(),/Chest & arms/);
      await click('focus');
      assert.equal(await el('big').evaluate(c=>c.toDataURL()),visible[0]);
      await click('flag');
      assert.equal(await el('proof').evaluate(c=>c.toDataURL()),clean[0]);
      await page.keyboard.press('Escape');
      const [png] = await Promise.all([page.waitForEvent('download'),click('save')]);
      assert.equal(require('node:fs').readFileSync(await png.path(),'base64'),clean[0].split(',')[1]);
      await click('all');
    }
    await click(toggle);
    assert.deepEqual(await canvasUrls(selector),clean);
  }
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
  const roster = await page.evaluate(async () => {
    const {VintageAssets} = await import('/engine/sprites/atlas.js');
    return VintageAssets.getRoster();
  });
  const operators = [...roster.OPS,...roster.MRC];
  const held = operators.flatMap(skin=>roster.heldItems[skin]);
  const pairs = operators.flatMap(skin=>roster.shieldCompanions?.[skin] || []);
  assert.equal(new Set(operators).size,8);
  assert.equal(new Set(held).size,34);
  for (const skin of operators) {
    assert.equal(new Set(roster.heldItems[skin]).size,roster.heldItems[skin].length);
    if (roster.artRevision) {
      assert.equal(roster.heldItems[skin].length,34);
      assert.deepEqual([...roster.shieldCompanions[skin]].sort(),[
        'arden_57','combat_knife','falcon_50','rh_45_covert','rh_45_covert_suppressed','volk_9x19'
      ]);
    }
  }
  const archiveKey='chokepoint.operator-inspector.v1';
  const archive=JSON.stringify({'gi_7/kestrel_m4/walk/3/2':{tags:['Other'],note:'Original sheet'}});
  if (roster.artRevision) {
    await page.evaluate(({archiveKey,archive})=>localStorage.setItem(archiveKey,archive),{archiveKey,archive});
    if (roster.artRevision==='whole-v2')
      await page.evaluate(({archiveKey,archive})=>localStorage.setItem(archiveKey+'.whole-v1',archive),{archiveKey,archive});
    await page.reload();
    await ready();
    assert.equal(await el('flag-count').textContent(),'0');
    await click('checklist');
    const [backup] = await Promise.all([page.waitForEvent('download'), click('export-original')]);
    const original = JSON.parse(require('node:fs').readFileSync(await backup.path(),'utf8'));
    assert.equal(original.format,archiveKey);
    assert.equal(original.reviews[0].note,'Original sheet');
    if (roster.artRevision==='whole-v2') {
      const [old] = await Promise.all([page.waitForEvent('download'),click('export-v1')]);
      assert.equal(JSON.parse(require('node:fs').readFileSync(await old.path(),'utf8')).format,archiveKey+'.whole-v1');
    }
    await el('file').setInputFiles(await backup.path());
    await page.waitForFunction(()=>document.getElementById('storage').textContent.includes('another art revision'));
    await page.keyboard.press('Escape');
  }
  await checkGrid();
  await shot('overview');
  assert.equal(await el('operator').inputValue(), 'gi_7');
  assert.equal(await el('action').inputValue(), 'idle');
  assert.match(await el('name').textContent(), /Kestrel M4/);
  const actions = await el('action').locator('option').evaluateAll(options => options.map(o => o.value));
  for (const id of ['walk','run','crouchWalk','fire','reload']) assert.ok(actions.includes(id), id);
  const fullBody = (await el('variant').textContent()).includes('Full body');
  if (fullBody) {
    for (const id of ['jump','crouchJump','crouchFire','crouchReload','walkReload','runFire','crouchWalkFire',
      'jumpReload','crouchJumpFire'])
      assert.ok(actions.includes(id),id);
    assert.ok(!actions.includes('sheetWalk'));
    await select('action','walkReload');
    await el('scrub').fill('9');
    assert.match(await el('source-info').textContent(),/Stage 2\/3 · Step 1\/8/);
    await select('action','jumpReload');
    assert.equal(await el('scrub').getAttribute('max'),'12');
    await el('scrub').fill('5');
    assert.match(await el('source-info').textContent(),/Stage 2\/3 · Step 1\/4/);
    await checkGrid();
    if (roster.artRevision==='whole-v2') {
      assert.match(await el('source-info').getAttribute('title'),/gi_7-kestrel_m4\.motion\.webp/);
      await checkHitboxes('#angles','hitboxes','level');
      await select('elevation','top');
      await checkHitboxes('#angles','hitboxes','top');
      await checkGrid();
      assert.match(await el('source-info').getAttribute('title'),/gi_7-kestrel_m4\.top\.webp/);
      assert.equal(await el('scrub').inputValue(),'5');
      await click('pass');
      await select('elevation','bottom');
      await checkHitboxes('#angles','hitboxes','bottom');
      assert.match(await el('angle').textContent(),/Unreviewed/);
      assert.match(await el('source-info').getAttribute('title'),/gi_7-kestrel_m4\.bottom\.webp/);
      await checkGrid();
      await page.reload();await ready();
      assert.equal(await el('elevation').inputValue(),'bottom');
      await select('elevation','top');
      assert.match(await el('angle').textContent(),/Passed/);
      await click('clear');
      await select('elevation','level');
      assert.match(await el('source-info').getAttribute('title'),/gi_7-kestrel_m4\.motion\.webp/);
    }
  } else assert.ok(actions.includes('sheetWalk'));
  await select('action','crouchWalk');
  assert.equal(await el('scale').isHidden(),fullBody);
  assert.match(await el('source-info').textContent(),fullBody?/Full body/:/Upper body \+ legs/);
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
  const hasSidearm=roster.heldItems.red_cell.includes('rh_45_covert_suppressed');
  assert.match(await el('variant').textContent(), hasSidearm?/Full body|Painted/:/prop/i);
  await select('action','crouchWalk');
  await checkGrid();
  await shot(hasSidearm?'sidearm':'prop');
  await page.locator('#items button[data-item="frag_grenade"]').click();
  await ready();
  await select('action','idle');
  await shot('red-cell-frag');
  if (await el('scrub').isDisabled()) await select('action','walk');
  const lineupFrames=await el('scrub').getAttribute('max');
  await click('compare');
  await page.waitForSelector('#comparison[aria-busy=false]');
  await el('line-direction').selectOption('0');
  assert.equal(await page.locator('#comparison canvas').count(),8);
  await shot('lineup');
  if (roster.artRevision==='whole-v2') await checkHitboxes('#comparison','line-hitboxes','lineup');
  assert.equal(await el('line-toggle').getAttribute('aria-label'),'Play lineup');
  await click('line-next');
  assert.equal(await el('line-frame').textContent(),'2 / '+lineupFrames);
  await click('line-toggle');
  await page.waitForFunction(()=>document.getElementById('line-frame').textContent.startsWith('1 / '));
  await click('line-toggle');
  const pausedFrame=await el('line-frame').textContent();
  assert.equal(new URL(page.url()).searchParams.get('frame'),pausedFrame.split(' ')[0]);
  assert.ok(!new URL(page.url()).searchParams.has('play'));
  await page.locator('#comparison button[aria-current=true]').click();
  await ready();
  assert.equal(await el('scrub').inputValue(),pausedFrame.split(' ')[0]);
  await select('action','prime');
  await shot('red-cell-prime');
  await click('batch');
  assert.equal(await el('flag-count').textContent(),'1');
  assert.match(await el('coverage').textContent(),/^8 \//);
  const [download] = await Promise.all([
    page.waitForEvent('download'), click('checklist').then(()=>click('export'))
  ]);
  const report = JSON.parse(require('fs').readFileSync(await download.path(),'utf8'));
  assert.equal(report.format,archiveKey+(roster.artRevision?'.'+roster.artRevision:''));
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
  assert.ok(await el('hitboxes').isHidden());
  assert.ok(await el('elevation').isHidden());
  await select('action','idle');
  await checkGrid();
  await select('operator','gi_7');
  await select('mobile-item','base');
  if ((await el('variant').textContent()).includes('Full body')) {
    assert.equal(await page.locator('#action option[value="rearPistol"]').count(),0);
    await select('action','crouchJump');
    await checkGrid();
    if (roster.artRevision==='whole-v2') {
      await select('elevation','top');
      await checkGrid();
      assert.match(await el('source-info').getAttribute('title'),/gi_7-unarmed\.top\.webp/);
      await shot('mobile-top');
      await select('elevation','level');
    }
  } else {
    await select('action','rearPistol');
    assert.equal(await page.locator('#angles button:visible').count(),1);
  }
  await page.setViewportSize({width:1440,height:900});
  if (roster.shieldCompanions?.gi_7?.length) {
    for (const suffix of ['kron_p28',...roster.shieldCompanions.gi_7]) {
      const variant='ballistic_shield_'+suffix;
      const item=suffix==='kron_p28'?'ballistic_shield':variant;
      await page.locator('#items button[data-item="'+item+'"]').click();
      await ready();
      await select('action','raised');
      await checkGrid();
      assert.match(await el('name').textContent(),/^Shield \+ /);
      assert.ok((await el('source-info').getAttribute('title')).includes('gi_7-'+item+'.webp'));
      assert.equal(new URL(page.url()).searchParams.get('item'),item);
      assert.equal(new URL(await el('animations-link').getAttribute('href'),base).searchParams.get('item'),variant);
      assert.equal(new URL(await el('sounds-link').getAttribute('href'),base).searchParams.get('item'),'ballistic_shield');
    }
    const pair='ballistic_shield_rh_45_covert_suppressed';
    await page.goto(new URL('operator-inspector.html?operator=gi_7&item='+pair+'&action=jumpReload&frame=5&direction=2',base).href);
    await ready();
    await click('compare');
    await page.waitForSelector('#comparison[aria-busy=false]');
    assert.equal(await page.locator('#comparison canvas').count(),8);
    assert.equal(await el('line-frame').textContent(),'5 / 12');
    await shot('shield-comparison');
    await page.keyboard.press('Escape');
    if (roster.artRevision==='whole-v2') {
      const link=new URL('operator-inspector.html?operator=navtac&item=kestrel_m4&action=run&frame=3&direction=1&lineup=1&play=1',base);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.goto(link.href);
      await page.waitForSelector('#comparison[aria-busy=false]');
      assert.equal(await el('line-toggle').getAttribute('aria-label'),'Play lineup');
      assert.equal(await el('line-frame').textContent(),'3 / 8');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.goto(link.href);
      await page.waitForSelector('#comparison[aria-busy=false]');
      assert.equal(await el('line-toggle').getAttribute('aria-label'),'Pause lineup');
      await page.waitForFunction(()=>document.getElementById('line-frame').textContent!=='3 / 8');
      await page.keyboard.press('Space');
      assert.equal(await el('line-toggle').getAttribute('aria-label'),'Play lineup');
      assert.equal(await page.locator('#comparison canvas').count(),8);
      await shot('motion-lineup');
      await page.keyboard.press('Escape');
      await select('operator','sonder_9');
      await page.locator('#items button[data-item="'+pair+'"]').click();
      await ready();
      await select('action','runReload');
      assert.match(await el('source-info').getAttribute('title'),/sonder_9-.*\.motion\.webp/);
      await select('elevation','bottom');
      await click('compare');
      await page.waitForSelector('#comparison[aria-busy=false]');
      assert.equal(await page.locator('#comparison canvas').count(),8);
      await el('line-direction').selectOption('3');
      await click('line-next');
      await shot('bottom-lineup');
      await page.locator('#comparison button').nth(4).click();
      await ready();
      assert.equal(await el('operator').inputValue(),operators[4]);
      assert.equal(await el('elevation').inputValue(),'bottom');
      assert.equal(await el('scrub').inputValue(),'2');
      assert.match(await el('source-info').getAttribute('title'),/\.bottom\.webp/);
      await select('operator','gi_7');
      await select('elevation','level');
    }
    await click('animations-link');
    await page.waitForSelector('#workspace[aria-busy=false] #weapon[data-frame]');
    assert.equal(await el('item').inputValue(),pair);
    await page.getByRole('link',{name:'Operator inspector'}).click();
    await ready();
    assert.equal(await el('mobile-item').inputValue(),pair);
  }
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
  await inspectPilot(page,shot);
  if (roster.artRevision) assert.equal(await page.evaluate(key=>localStorage.getItem(key),archiveKey),archive);
  if (process.argv.includes('--all')) {
    page.on('requestfailed',request=>{
      if (request.url().includes('/assets/vintage/roster/'))
        console.error('Operator request failed',request.url(),request.failure()?.errorText);
    });
    await page.exposeFunction('reportSweep',(skin,count)=>console.log(skin+' complete, '+count+' views checked'));
    const {views,actors,wholeBody,...result} = await page.evaluate(sweep);
    assert.deepEqual(result, {operators:8, items:34, painted:held.length, fallback:8*34-held.length,
      pairs:pairs.length, idleViews:(8*34+pairs.length)*8});
    if (roster.artRevision) {
      assert.ok(wholeBody>=8*(34+1)+pairs.length);
      assert.ok(views>(roster.artRevision==='whole-v2'?830000:660000));
    }
    console.log('All sprite views passed', {views,actors,wholeBody,...result});
  }
  assert.deepEqual(errors, []);
  console.log('Operator views, frame controls, 24 archived comparisons, review persistence and responsive layout passed.');
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try { await inspect(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
