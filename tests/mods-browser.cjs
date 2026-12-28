// Play an unknown map through the same runtime as the built-in missions.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const sample = JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/kiln-gardens.cpmap'),'utf8'));

async function install(page,sample) {
  await page.goto(base.href+'#mods');
  const data={...sample,id:'mod-'+randomUUID()};
  await page.waitForSelector('#mod-list .empty');
  await page.setInputFiles('#map-file',{
    name:'yard.cpmap',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))
  });
  await page.waitForSelector('#package-dialog[open]');
  assert.equal(await page.textContent('#package-description'),data.description.fr || data.description);
  await page.click('#package-confirm');
  await page.waitForSelector('#mod-list .gold');
  return await page.evaluate(async data=>{
    const mods=window.ChokepointMods;
    const file=object=>new File([JSON.stringify(object)],'yard.cpmap');
    const entry=await mods.get(data.id);
    async function rejected(fn) {
      try { await fn(); } catch { return; }
      throw Error('Unexpected package accepted');
    }
    await rejected(()=>mods.install(file({...data,script:'unsupported'})));
    await rejected(()=>mods.install(file({...data,version:'2.0.0'}),entry.hash));
    await rejected(()=>mods.load(entry.id,'incorrect'));
    const saved=await mods.get(entry.id);
    if (saved?.hash!==entry.hash || saved.version!==entry.version) throw Error('Previous version lost');
    return saved;
  },data);
}
async function deploy(page,map,variant) {
  await page.goto(base.href+'#all');
  const card=page.locator('#maps [data-map="'+map.id+'"]');
  assert.equal(await card.locator('.map-origin').textContent(),'Locale');
  await card.click();
  await page.locator('#map-activities [data-variant="'+variant.id+'"]').click();
  await page.waitForURL(url=>url.searchParams.get('map')===map.id &&
    url.searchParams.get('variant')===variant.id);
  await page.waitForFunction(()=>window.__fatal || window.__ready && document.documentElement.classList.contains('cz-ready'));
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  assert.equal(await page.evaluate(()=>typeof window.__G.audio.leaveMenu),'function');
  await page.locator('#boot').waitFor({state:'hidden'});
  await page.locator('[data-s=title] [data-act=deploy]').click();
  await page.waitForFunction(()=>window.__fatal || window.__G?.game?.state==='playing' &&
    window.__G.cp?.diagnostics.vintage?.registered && window.__G.time.t>=1);
  const result=await page.evaluate(()=>{
    const g=window.__G;
    const canvas=document.getElementById('vintage-weapon');
    const probe=document.createElement('canvas');
    probe.width=96;probe.height=54;
    const ctx=probe.getContext('2d');
    ctx.drawImage(canvas,0,0,96,54);
    return {name:window.__CHOKEPOINT_MAP.name,mode:g.matchRounds.mode,
      human:g.matchRounds.human?.team,players:g.matchRounds.state.players.length,
      ink:ctx.getImageData(0,0,96,54).data.some((v,i)=>i%4===3 && v>64),
      errors:[...window.__errors,...g.cp.diagnostics.errors],fatal:window.__fatal};
  });
  assert.deepEqual(result.errors,[]);
  assert.equal(result.fatal,null);
  assert.equal(result.name,map.names.fr);
  assert.equal(result.mode,variant.id);
  assert.equal(result.players,10);
  assert.equal(result.human,'OPS');
  assert.equal(result.ink,true);
  if (process.env.CHOKEPOINT_SHOTS) {
    await page.screenshot({path:path.join(process.env.CHOKEPOINT_SHOTS,'player-'+variant.id+'.jpg')});
  }
  console.log(variant.id,'card launch and human deployment passed');
}
async function play(page,map,variant) {
  const url = new URL(variant.url,base);
  for (const [k,v] of Object.entries({spectator:'1',dbg:'1',manual:'1',noaudio:'1',seed:'18',cam:'third',q:'low'}))
    url.searchParams.set(k,v);
  const response=await page.goto(url.href,{waitUntil:'domcontentloaded'});
  assert.equal(response?.ok(),true);
  await page.waitForFunction(()=>window.__fatal || window.__spectator?.state().active,null,{timeout:120000});
  const result=await page.evaluate(async()=>{
    if (window.__fatal) throw Error(window.__fatal);
    const {id,variant,hash}=window.__CHOKEPOINT_MAP;
    const definition=await ChokepointMods.load(id,hash);
    const mission=definition.variants.find(v=>v.id===variant);
    const centre=([x,z,X,Z])=>[(x+X)/2,(z+Z)/2];
    const targets=mission.sites?Object.values(mission.sites).map(centre):
      [...mission.hostages,centre(mission.rescue)];
    const point=([x,z])=>new window.__G.THREE.Vector3(x,0,z);
    let paths=0;
    for (const start of Object.values(definition.spawns).flat()) {
      for (const target of targets) {
        const path=window.__G.physics.nav.findPath(point(start),point(target));
        if (!path?.length) throw Error('Disconnected objective in game');
        paths++;
      }
    }
    const spectator=window.__spectator;
    spectator.manual(true);
    spectator.draw();
    await spectator.ready();
    const before=spectator.state();
    for (let batch=0;batch<12;batch++) {
      spectator.step(60);
      if (spectator.state().phase==='live' && batch>7) break;
    }
    spectator.step(120);
    spectator.draw();
    const after=spectator.state();
    const moved=after.roster.filter(p=>{
      const start=before.roster.find(s=>s.id===p.id).position;
      return Math.hypot(p.position.x-start.x,p.position.z-start.z)>1;
    });
    return {id,hash,paths,mode:after.gameMode,
      counts:['OPS','MRC'].map(team=>after.roster.filter(p=>p.team===team && !p.human).length),
      moved:moved.length,diagnostics:window.__G.level.diagnostics(),
      objectives:window.__G.matchRounds.state.objective.hostages?.length || window.__G.matchRounds.siteNames};
  });
  assert.equal(result.hash,map.hash);
  assert.equal(result.id,map.id);
  assert.equal(result.diagnostics.map,map.id);
  assert.equal(result.mode,variant.id);
  assert.deepEqual(result.counts,[5,5]);
  assert.equal(result.objectives,variant.id==='hostage'?4:'A + B');
  assert.equal(result.paths,variant.id==='hostage'?50:20);
  assert(result.moved>0,'Bots must move');
  if (process.env.CHOKEPOINT_SHOTS) {
    await page.screenshot({path:path.join(process.env.CHOKEPOINT_SHOTS,'community-'+variant.id+'.jpg')});
  }
  console.log(variant.id,result.moved,'moving bots and',result.paths,'objective routes in imported map');
}
async function run() {
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome',
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1024,height:640},locale:'fr-CA'});
    page.setDefaultTimeout(90000);
    page.on('pageerror',err=>errors.push(String(err)));
    page.on('console',msg=>{ if(msg.type()==='error') errors.push(msg.text()); });
    page.on('requestfailed',req=>{
      if (req.failure()?.errorText!=='net::ERR_ABORTED') errors.push([req.url(),req.failure()]);
    });
    page.on('response',res=>{if(res.status()>=400) errors.push(res.url());});
    const map=await install(page,sample);
    for (const variant of map.variants) {
      await deploy(page,map,variant);
      await play(page,map,variant);
    }
    await page.goto(base.href+'#mods');
    await page.evaluate(id=>ChokepointMods.remove(id),map.id);
    assert.deepEqual(await page.evaluate(()=>ChokepointMods.list()),[]);
    await page.reload();
    // A distinct ID with a relocated radio and a changed surface must work
    // without an official scene or any name-based audio/material overrides.
    const v2=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/industrial.cpmap'),'utf8'));
    v2.names={en:'Factory',fr:'Manufacture'};
    v2.audio.emitters[0].position=[1,1.32,1.64];
    v2.audio.floorOverrides[0].surface='metal';
    const requests=[];
    page.on('request',r=>{
      if (/\/maps\/official\/[^/]+\//.test(r.url())) requests.push(r.url());
    });
    const imported=await install(page,v2);
    await deploy(page,imported,imported.variants[0]);
    const result=await page.evaluate(()=>{
      const g=window.__G, audio=g.audio;
      const radio=g.level.root.getObjectByName('radio-yard-radio');
      const hit={point:radio.position.clone()};
      const first=audio.hitWorldEmitter(hit);
      const repeat=audio.hitWorldEmitter(hit);
      const {brokenRadios,sources}=audio.diagnostics().diegetic;
      audio.resetRound();
      return {sources,first,repeat,brokenRadios,restored:audio.diagnostics().brokenRadios,
        floor:audio.audioMaterialAt({x:0,y:0,z:0}), position:radio.position.toArray(),
        scene:window.__cpmap.version, material:g.level.root.children[0].material.userData.cpFinish,
        count:g.level.stats.brushes, shots:Object.keys(window.__cpmap.shots).length};
    });
    assert.deepEqual(result,{sources:['yard-radio','generator'],first:true,repeat:false,
      brokenRadios:['yard-radio'],restored:[],floor:'metal',position:[1,1.32,1.64],
      scene:2,material:'deck',count:v2.brushes.length,shots:Object.keys(v2.shots).length});
    assert.deepEqual(requests,[]);
    console.log('Renamed V2 map, modified radio, impact, reset and footstep override passed');
    assert.deepEqual(errors,[]);
  } finally {
    if(errors.length) console.error(errors);
    await browser.close();
  }
}
run().catch(err=>{console.error(err);process.exitCode=1;});
