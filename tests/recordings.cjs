// Capture a short live round in an isolated browser profile, then exercise the
// same export, import, availability checks and playback controls as the player.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const packages = ['examples/kiln-gardens.cpmap','maps/official/furnace/furnace.cpmap']
  .map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8'));

async function record(page,id,variant,example,baseURL=base) {
  await page.goto(baseURL+'#options');
  await page.check('#record-gameplay');
  if (id.startsWith('mod-')) {
    await page.evaluate(text=>ChokepointMods.install(new File([text],'example.cpmap')),example);
  }
  const url = new URL('chokepoint.html',baseURL);
  url.search = new URLSearchParams({map:id,variant,q:'low',look:'drag',seed:4207,dynres:0});
  await page.goto(url.href);
  await page.click('[data-s="title"] [data-act="deploy"]');
  await page.waitForFunction(()=>window.__G?.gameplay?.recording);
  await page.keyboard.down('w');
  await page.waitForFunction(frame=>window.__frames>=frame+12,await page.evaluate(()=>window.__frames));
  await page.keyboard.up('w');
  await page.keyboard.press('p');
  await page.click('[data-s="paused"] .cz-return');
  await page.click('[data-cz-leave]');
  await page.waitForURL(url=>url.searchParams.get('map')===id && url.pathname.endsWith('/index.html'));
  const clip = await page.evaluate(async()=>{
    const [meta] = await CPGameplayStore.list();
    const {frames} = await CPGameplayStore.read(meta.id);
    const file = await CPGameplayStore.exportFile(meta.id);
    const copy = await CPGameplayStore.importFile(file);
    await CPGameplayStore.remove(meta.id);
    const replay = await CPGameplayStore.read(copy.id);
    return {meta:copy,count:frames.length,same:JSON.stringify(frames)===JSON.stringify(replay.frames)};
  });
  assert(clip.same && clip.count>=10);
  assert.equal(clip.meta.complete,true);
  assert.equal(clip.meta.map,id);
  assert.equal(clip.meta.variant,variant);
  assert.equal(clip.meta.style,'vintage');
  return clip.meta;
}

async function play(page,meta) {
  await page.goto(base+'#recordings');
  const watch=page.locator('#recording-list [data-action=watch]');
  await watch.waitFor();
  const url = new URL(await watch.getAttribute('href'),base);
  assert.equal(url.searchParams.get('map'),meta.map);
  assert.equal(url.searchParams.get('variant'),meta.variant);
  assert.equal(url.searchParams.get('playback'),meta.id);
  await watch.click();
  await page.waitForFunction(()=>{
    const s=window.__G?.gameplay?.state;
    return window.__fatal || window.__errors?.length || (s?.ready && s.index===s.total);
  });
  const replay=await page.evaluate(()=>({state:window.__G?.gameplay?.state,errors:window.__errors,fatal:window.__fatal}));
  assert.deepEqual(replay.errors,[]);
  assert(!replay.fatal);
  assert.equal(replay.state.total,meta.frameCount);
  assert.equal(replay.state.frames,meta.frameCount);
  await page.click('.cp-playback a');
  await page.waitForSelector('#recording-list [data-action=watch]');
}

async function availability(page,meta,example) {
  assert.equal(meta.mapVersion,JSON.parse(example).version);
  assert.match(meta.mapHash,/^[a-f0-9]{64}$/);
  for (const operation of ['replace','remove']) {
    await page.evaluate(async ({operation,text,id})=>{
      if (operation==='replace') {
        // Change the package content without changing its declared version.
        const changed = {...JSON.parse(text),author:'Another author'};
        await ChokepointMods.install(new File([JSON.stringify(changed)],'example.cpmap'));
      } else await ChokepointMods.remove(id);
    },{operation,text:example,id:meta.map});
    await page.reload();
    await page.waitForSelector('#recording-list [data-action=export]');
    assert.equal(await page.locator('#recording-list [data-action=watch]').count(),0);
  }
}

async function run(){
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    if (process.env.CHOKEPOINT_REFERENCE) {
      const page=await browser.newPage({viewport:{width:960,height:540},locale:'en-CA'});
      try {
        const reference=new URL('./',process.env.CHOKEPOINT_REFERENCE);
        const original=await record(page,'furnace','defusal',null,reference);
        assert.equal(original.mapHash,undefined);
        const bytes=await page.evaluate(async id=>{
          const file=await CPGameplayStore.exportFile(id);
          return Array.from(new Uint8Array(await file.arrayBuffer()));
        },original.id);
        await page.goto(base.href);
        const imported=await page.evaluate(data=>
          CPGameplayStore.importFile(new Blob([Uint8Array.from(data)])),bytes);
        await play(page,imported);
        console.log('Furnace pre-migration recording replayed on V2',original.build);
      } finally { await page.context().close(); }
    }
    for (const example of [null,...packages]) {
      const id=example ? JSON.parse(example).id : 'furnace';
      const page=await browser.newPage({viewport:{width:960,height:540},locale:'en-CA'});
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text());});
      page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});
      page.setDefaultTimeout(60000);
      try {
        const meta=await record(page,id,'defusal',example);
        await play(page,meta);
        if (id.startsWith('mod-')) await availability(page,meta,example);
        else assert.equal(meta.mapHash,require('../registry.json').find(m=>m.id===id).hash);
        assert.deepEqual(errors,[]);
        console.log(id,meta.frameCount,'frames recorded, exported, imported and replayed');
      } catch(error) {
        console.error(page.url(),errors,await page.evaluate(()=>document.body.innerText.slice(-320)).catch(()=>null));
        throw error;
      } finally {await page.context().close();}
    }
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
