// Live, non-debug game. The only forced event is lethal damage to the
// original operator. Capture, menu actions and playback use the regular UI.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const title = new URL('chokepoint.html?map=furnace&variant=defusal&q=low&team=OPS&seed=4207&dynres=0',base);
const editor = '.cz-custom';
const select = (page,name,value)=>page.locator(editor+' input[name="'+name+'"][value="'+value+'"]').check();
const apply = page=>page.click(editor+' [type=submit]');
const line = page=>page.evaluate(()=>window.__G.matchRounds.lineup);
const defaults = {OPS:5,MRC:5,takeover:'off'};

async function menu(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'fr-CA'});
  try {
    await page.goto(title.href);
    await page.tap('.cz-lineup');
    assert.deepEqual(await line(page),defaults);
    await select(page,'OPS',1);
    await select(page,'MRC',5);
    await select(page,'takeover','manual');
    assert.match(await page.locator(editor+' p').textContent(),/sans coéquipier/);
    assert.equal(await page.locator(editor).evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    if (process.env.CHOKEPOINT_SHOTS)
      await page.screenshot({path:process.env.CHOKEPOINT_SHOTS+'/portrait-fr.png'});
    await page.tap(editor+' footer button:nth-child(2)');
    assert.deepEqual(await line(page),defaults);
    await page.setViewportSize({width:844,height:390});
    await page.tap('.cz-lineup');
    await select(page,'OPS',1);
    await select(page,'MRC',1);
    await select(page,'takeover','auto');
    await apply(page);
    assert.deepEqual(await line(page),{OPS:1,MRC:1,takeover:'auto'});
    await page.tap('.cz-lineup');
    await page.tap(editor+' footer button:first-child');
    await apply(page);
    assert.deepEqual(await line(page),defaults);
    for (const key of ['ops','mrc','takeover']) assert(!new URL(page.url()).searchParams.has(key));
    assert.deepEqual(await page.evaluate(()=>window.__errors),[]);
  } finally { await page.context().close(); }
}

async function capture(page) {
  await page.goto(base+'#options');
  await page.check('#record-gameplay');
  await page.goto(title.href);
  await page.click('.cz-lineup');
  await select(page,'OPS',2);
  await select(page,'MRC',1);
  await select(page,'takeover','manual');
  await page.locator(editor+' input[value=manual]').press('Enter');
  await page.locator(editor).waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.__G.game.state),'title');
  await page.click('[data-s=title] [data-act=deploy]');
  async function sample() {
    await page.waitForFunction(()=>window.__G?.gameplay?.recording);
    await page.keyboard.down('w');
    await page.waitForFunction(n=>window.__frames>=n+12,await page.evaluate(()=>window.__frames));
    await page.keyboard.up('w');
  }
  await sample();
  await page.evaluate(()=>window.__G.matchRounds.damageEnvironment('human',1000));
  await page.waitForFunction(()=>window.__G.spectator.active && !window.__G.input.locked && !window.__G.gameplay.recording);
  await page.keyboard.press('y');
  await page.waitForFunction(()=>window.__G.matchRounds.human.id!=='human');
  await sample();
  await page.keyboard.press('p');
  await page.click('[data-s=paused] .cz-return');
  await page.click('[data-cz-leave]');
  await page.waitForURL(url=>url.pathname.endsWith('/index.html'));
  const clips = await page.evaluate(async()=>{
    const all=await CPGameplayStore.list();
    const copy=[];
    for(const clip of all) {
      const saved=await CPGameplayStore.exportFile(clip.id);
      await CPGameplayStore.remove(clip.id);
      copy.push(await CPGameplayStore.importFile(saved));
    }
    return copy;
  });
  assert.deepEqual(clips.map(c=>c.takeover).sort(),[false,true]);
  for(const meta of clips) {
    assert.deepEqual(meta.teamSizes,{OPS:2,MRC:1});
    assert.equal(meta.team,'OPS');
    assert.equal(meta.complete,true);
    assert(meta.frameCount>=10);
  }
  await page.goto(base.href);
  const again=new URL(await page.locator('#replay').getAttribute('href'),base);
  for (const [key,value] of Object.entries({ops:'2',mrc:'1',takeover:'manual'}))
    assert.equal(again.searchParams.get(key),value);
  return clips;
}

async function play(page,clips) {
  await page.goto(base+'#recordings');
  for (const clip of clips) {
    const row=page.locator('[data-recording-id="'+clip.id+'"]');
    const watch=row.locator('[data-action=watch]');
    assert.match(await row.innerText(),/2v1/);
    if(clip.takeover) assert.match(await row.innerText(),/takeover/i);
    await watch.click();
    await page.waitForFunction(()=>{
      const s=window.__G?.gameplay?.state;
      return window.__fatal || window.__errors?.length || s?.ready && s.index===s.total;
    });
    const state=await page.evaluate(()=>({s:window.__G?.gameplay?.state,errors:window.__errors,fatal:window.__fatal}));
    assert.deepEqual(state.errors,[]);
    assert(!state.fatal);
    assert.equal(state.s.total,clip.frameCount);
    assert.equal(state.s.frames,clip.frameCount);
    assert.deepEqual(await line(page),{OPS:2,MRC:1,takeover:'off'});
    await page.click('.cp-playback a');
    await page.waitForSelector('#recording-list [data-action=watch]');
  }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try {
    await menu(browser);
    console.log('French touch editor, cancel, 1v1 and reset passed');
    const page=await browser.newPage({viewport:{width:1080,height:680},locale:'en-CA'});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const clips=await capture(page);
    await play(page,clips);
    assert.deepEqual(errors,[]);
    console.log('Manual takeover, last match, two 2v1 clips, export, import and playback passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
