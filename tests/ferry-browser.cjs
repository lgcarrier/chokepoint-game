'use strict';
// Run against a packaged game. Example: CHOKEPOINT_URL=http://127.0.0.1:8768/ node tests/ferry-browser.cjs
// Optional filters: coastal-wind rainstorm winter snowstorm. --smoke checks
// the selected scenes without timing or writing files. ferry-play.cjs owns
// the selector and input-driven rounds. Here we exercise a live 5v5 clock.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/ferry/browser';
const viewport={width:1920,height:1080},seed=1972;
const profiles={
  'coastal-wind':{hour:null,team:'MRC'},
  rainstorm:{hour:22,team:'OPS'},
  winter:{hour:12,team:'MRC'},
  snowstorm:{hour:6,team:'OPS'}
};
const smoke=process.argv.includes('--smoke');

function inspect(){
  const g=window.__G,diag=g.level.diagnostics(),gl=g.renderer.getContext();
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const samples={
    stern:[8,1.68,28],bridge:[78,9.28,21],belowBridge:[78,1.68,21],
    lounge:[46,5.48,18],garage:[77,1.68,27],engine:[53,-1.82,30]
  };
  const exposure={};
  for(const [name,[x,y,z]] of Object.entries(samples)){
    const p={x,y,z};
    exposure[name]={rain:g.level.wetnessAt(p)>0,snow:g.level.weather.snowAt(p)};
  }
  // Count vertices from the actual trim meshes. The batched strips cover
  // both ends of each wall at deck height and at the top of the kickplate.
  const vertices=new Set();
  const key=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join('/');
  g.level.root.traverse(mesh=>{
    if(mesh.material?.name!=='ferry-kickplate')return;
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++)vertices.add(key(p.getX(i),p.getY(i),p.getZ(i)));
  });
  const missing=[];
  for(const {id,min:[x,y,z],max:[X,,Z]} of g.level.layout.walls){
    const ok=[x-.008,X+.008].every(a=>[z-.008,Z+.008].every(b=>
      [y,y+.35].every(h=>vertices.has(key(a,h,b)))));
    if(!ok)missing.push(id);
  }
  return {build:window.CPGameplayBuild,diag,exposure,missing,quality:g.quality.name,
    players:g.matchRounds.state.players.length,team:g.matchRounds.human.team,
    browser:navigator.userAgent,device:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',
    drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],render:g.render.stats()};
}

// Measure the unpaused loop with a normal player at spawn and nine bots.
// No fixed stepping, camera overrides, screenshots or GPU readbacks here.
async function liveFrames(duration){
  const g=window.__G,intervals=[],sizes=new Set(),phases=new Set();
  const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
  const start=await next(),frame=window.__frames;
  let prev=start;
  while(prev-start<duration){
    const now=await next();
    intervals.push(now-prev);prev=now;
    sizes.add(g.render.stats().res.join('x'));
    phases.add(g.matchRounds.state.phase);
    if(document.hidden||g.game.state!=='playing')throw Error('Interrupted live sample');
  }
  const sorted=intervals.slice().sort((a,b)=>a-b);
  const percentile=p=>sorted[Math.ceil(p*sorted.length)-1];
  const round=x=>Number(x.toFixed(2));
  return {frames:intervals.length,gameFrames:window.__frames-frame,elapsedMs:round(prev-start),
    fps:round(intervals.length*1000/(prev-start)),p50:round(percentile(.5)),p95:round(percentile(.95)),
    p99:round(percentile(.99)),worst:round(sorted.at(-1)),stalls100ms:intervals.filter(d=>d>=100).length,
    sizes:[...sizes],phases:[...phases],render:g.render.stats(),audio:g.audio.audible,intervals:intervals.map(round)};
}

// Separate paused views let the same camera inspect all four weather layers.
function fixedView({name,save}){
  const g=window.__G,cam=g.camera,pose=window.__ferry.shots[name];
  const canvas=g.renderer.domElement;
  cam.position.set(...pose.slice(0,3));cam.lookAt(...pose.slice(3));
  cam.fov=71;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  g.render.exposure=1;g.level.update(.05);
  for(let i=0;i<4;i++)g.render.frame(1/30);
  const sample=document.createElement('canvas');
  sample.width=96;sample.height=54;
  const ctx=sample.getContext('2d');
  ctx.drawImage(canvas,0,0,96,54);
  const pixels=ctx.getImageData(0,0,96,54).data;
  let first=255,last=0,sum=0;
  for(let i=0;i<pixels.length;i+=4){
    const luma=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
    first=Math.min(first,luma);last=Math.max(last,luma);sum+=luma;
  }
  return {pose,fov:cam.fov,render:g.render.stats(),mean:sum/(96*54),range:last-first,
    jpeg:save?canvas.toDataURL('image/jpeg',.93).split(',')[1]:null};
}

async function check(page,layer,report){
  const {hour,team}=profiles[layer];
  const url=new URL('chokepoint.html',base);
  url.search=new URLSearchParams({map:'ferry',variant:'defusal',team,layer,seed,look:'drag',
    q:'high',dpr:1,dynres:0,dbg:1,ops:5,mrc:5,bots:'tactical'});
  if(hour!==null)url.searchParams.set('hour',hour);
  const start=Date.now();
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ready||window.__fatal);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.locator('[data-act="deploy"]:visible').first().click();
  await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
  const startedMs=Date.now()-start;
  const result=report[layer]={url:url.href,startedMs,...await page.evaluate(inspect)};
  const {weather,baseboards,nav}=result.diag;
  assert.equal(result.quality,'high');
  assert.equal(result.team,team);assert.equal(result.players,10);
  assert.deepEqual(result.drawingBuffer,[viewport.width,viewport.height]);
  assert.ok(result.render.advanced);
  assert.equal(nav.navTiming.components,1);
  assert.equal(baseboards.height,.35);assert.ok(baseboards.walls>0);
  assert.equal(baseboards.instances,baseboards.walls);
  assert.deepEqual(result.missing,[]);
  assert.equal(weather.hour,hour);assert.equal(weather.weather,layer);
  const rain=layer==='rainstorm',snow=layer==='winter'||layer==='snowstorm';
  assert.equal(weather.rainInstances>0,rain);assert.equal(weather.snowInstances>0,snow);
  for(const [key,flags] of Object.entries(result.exposure)){
    const open=key==='stern'||key==='bridge';
    assert.deepEqual(flags,{rain:open&&rain,snow:open&&snow},layer+' '+key);
  }
  if(!smoke){
    await page.waitForFunction(()=>__G.matchRounds.state.phase==='live');
    await page.waitForTimeout(1000);
    result.live=await page.evaluate(liveFrames,10000);
    const {intervals,...stats}=result.live;
    console.log(layer,result.build,stats);
    assert.ok(stats.gameFrames>0);
    assert.deepEqual(stats.sizes,[result.render.res.join('x')]);
  }
  await page.evaluate(()=>{
    const g=window.__G;g.game.pause();g.weapon.setVisible(false);
    g.render.post.fade=0;g.render.autoExposure=false;
    g.scene.traverse(o=>{if(o.userData.flashbangActor)o.visible=false;});
  });
  result.views={};
  for(const name of smoke?['stern','cafe']:['stern','bridge','cafe','atrium','garage','machines']){
    const {jpeg,...info}=await page.evaluate(fixedView,{name,save:!smoke});
    result.views[name]=info;
    if(jpeg)await fs.writeFile(out+'/'+layer+'-'+name+'.jpg',Buffer.from(jpeg,'base64'));
    assert.ok(info.render.calls>0&&info.render.tris>0);
    assert.ok(info.range>5&&info.mean>1&&info.mean<254,'Blank render at '+layer+' '+name);
  }
  assert.deepEqual(await page.evaluate(()=>window.__errors),[]);
  if(smoke)console.log(layer,result.build,result.render.res,'render and weather checks passed');
}

async function main(){
  const args=process.argv.slice(2).filter(a=>a!=='--smoke');
  const layers=args.length?args:Object.keys(profiles);
  for(const name of layers)assert.ok(Object.hasOwn(profiles,name),'Unknown layer '+name);
  if(!smoke)await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
  const errors=[],report={};
  try{
    for(const layer of layers){
      const page=await browser.newPage({viewport,deviceScaleFactor:1,locale:'en-CA',reducedMotion:'no-preference'});
      page.setDefaultTimeout(120000);
      page.on('pageerror',e=>errors.push(e.stack));
      page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,512));});
      try{await check(page,layer,report);}finally{await page.close();}
      assert.deepEqual(errors,[]);
    }
    assert.equal(new Set(Object.values(report).map(r=>r.build)).size,1,'Build changed between samples');
  }finally{
    await browser.close();
    if(!smoke)await fs.writeFile(out+'/report.json',JSON.stringify({viewport,seed,report,errors},null,2));
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
