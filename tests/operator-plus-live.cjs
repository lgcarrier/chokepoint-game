// Separate from the matched-pose study. This runs the real bots and reports
// the live renderer, including the Cold Front pages it actually fetches.
const {memory,median,round}=require('./operator-plus-benchmark.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=process.env.CHOKEPOINT_PLUS_URL||'http://127.0.0.1:8774/';
const out='output/playwright/operator-plus/';
const duration=8000;

async function measure({prefix,duration}) {
  performance.setResourceTimingBufferSize(10000);
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const game=()=>window.__G;
  while(!window.__ready||!document.getElementById('boot')?.hidden||!game().spectator?.target){
    if(performance.now()>30000)throw Error('Match load timed out');
    await next();
  }
  const G=game(),match=G.matchRounds.state;
  const target=match.players.find(p=>p.skin==='cold_front');
  if(!target||match.players.length!==10||G.matchQA.manual||G.bench)throw Error('Expected a live 5v5');
  const actor=G.scene.getObjectByName('Vintage operators').children.find(n=>n.userData.actorId===target.id);
  const src=()=>actor.material.map.userData.sourceURL||'';
  const ready=()=>actor.visible&&src().includes(prefix+'cold_front-')&&G.spectator.target===target;
  while(!ready()){
    if(performance.now()>30000)throw Error('No Cold Front focus '+src());
    await next();
  }
  const readyMs=performance.now();
  while(match.phase!=='live'){
    await next();
    if(performance.now()-readyMs>18000)throw Error('Round did not start');
  }
  const startTick=__spectator.state().tick;
  const start=await next(),gaps=[],clips=new Set(),gear=new Set();
  let previous=start,draw=G.renderer.info.render.frame,followed=0;
  while(previous-start<duration){
    const now=await next();
    if(now-start>duration+3000)throw Error('Stopped rendering');
    if(G.renderer.info.render.frame===draw)continue;
    draw=G.renderer.info.render.frame;
    gaps.push(now-previous);
    previous=now;
    if(ready())followed++;
    if(gaps.length%8===1){
      const pose=G.matchRounds.diagnostics().actors.poses[target.id];
      clips.add(pose.clip);
      gear.add(pose.atlas);
    }
  }
  const loads=performance.getEntriesByType('resource').filter(r=>r.name.includes('/roster/cold_front-'));
  return {readyMs,gaps,startEpoch:performance.timeOrigin+start,endEpoch:performance.timeOrigin+previous,
    ticks:__spectator.state().tick-startTick,followed,gear:[...gear],clips:[...clips],
    errors:G.matchRounds.diagnostics().actors.errors,files:loads.map(r=>[new URL(r.name).pathname,r.encodedBodySize]),
    viewport:[G.renderer.domElement.width,G.renderer.domElement.height],quality:G.quality.name};
}

async function trial(art){
  const prefix=art==='plus'?'/__plus/roster/':'/__tailored/roster/';
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  const samples=[],errors=[];
  let timer,pending;
  try{
    const session=await browser.newBrowserCDPSession();
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    timer=setInterval(()=>{
      if(!pending)pending=memory(session).then(s=>samples.push(s),e=>errors.push(e.message)).finally(()=>{pending=null});
    },300);
    await page.goto(new URL('match?trial=1&noaudio=1&art='+art,root).href,{waitUntil:'domcontentloaded'});
    const data=await page.evaluate(measure,{prefix,duration});
    const {gaps,files,clips,gear}=data;
    assert.deepEqual([...errors,...data.errors],[]);
    assert(data.ticks>100&&clips.length>1&&data.followed>0);
    assert(files.length>=4&&files.every(([path])=>path.startsWith(prefix)),JSON.stringify(files));
    const seconds=gaps.reduce((a,b)=>a+b,0)/1000;
    gaps.sort((a,b)=>a-b);
    const rss=samples.filter(s=>s.time>=data.startEpoch&&s.time<=data.endEpoch);
    assert(rss.length>5);
    return {art,readyMs:round(data.readyMs),fps:round(gaps.length/seconds),
      p95Ms:round(gaps[Math.ceil(gaps.length*.95)-1]),p99Ms:round(gaps[Math.ceil(gaps.length*.99)-1]),
      treeRssMiB:median(rss.map(s=>s.tree)),rendererRssMiB:median(rss.map(s=>s.renderers)),
    artMiB:round(files.reduce((n,[,size])=>n+size,0)/1048576),
      focusedPercent:round(data.followed/gaps.length*100),ticks:data.ticks,viewport:data.viewport,
      quality:data.quality,chrome:browser.version(),clips,gear,files};
  }finally{clearInterval(timer);await pending;await browser.close()}
}
// Some runs reuse an evicted knife bitmap from the HTTP cache. Resource
// Timing includes its full encodedBodySize again even for a cache hit.
function writeReport({runs,method}){
  for(const run of runs)run.distinctMiB=round([...new Map(run.files).values()].reduce((a,b)=>a+b,0)/1048576);
  const medians=['c','plus'].map(art=>{
    const group=runs.filter(r=>r.art===art),row={art};
    for(const key of Object.keys(group[0]))if(typeof group[0][key]==='number')row[key]=median(group.map(r=>r[key]));
    return row;
  });
  fs.writeFileSync(out+'live.json',JSON.stringify({method,medians,runs},null,2)+'\n');
  const usedMotion=runs.some(run=>run.files.some(([path])=>path.includes('.motion.')));
  fs.writeFileSync(out+'live.md',[
    '# Cold Front in live play','',method,'',
    'Medians across '+runs.length/2+' sessions per version at '+runs[0].viewport.join(' × ')+'.',
    '', '| Art | Ready ms | FPS | p99 ms | Browser RSS MiB | Distinct art MiB | All art reads MiB | Focus % |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...medians.map(r=>'| '+[r.art==='c'?'C':'C+',r.readyMs,r.fps,r.p99Ms,r.treeRssMiB,r.distinctMiB,r.artMiB,r.focusedPercent].join(' | ')+' |'),
    '', 'Distinct art counts each Cold Front file once. All art reads includes repeated loads from cache. Both are encoded file sizes. Browser RSS measures all sampled Chrome processes during gameplay.',
    '', usedMotion?'The round requested secondary motion artwork.':'These rounds exercised movement and weapon changes. No moving hit or reload page was requested. See the controlled study for first-use latency.',
    '', '[All live runs](live.json) · [Controlled C, C+ and D8 study](benchmark.md)',''
  ].join('\n'));
  console.table(medians);
}
(async()=>{
  if(process.argv.includes('--report'))return writeReport(JSON.parse(fs.readFileSync(out+'live.json')));
  const runs=[];
  fs.mkdirSync(out,{recursive:true});
  for(const art of ['c','plus','plus','c','c','plus']){
    const result=await trial(art);
    console.log(art,result.readyMs+'ms',result.fps+' FPS',result.treeRssMiB+' MiB',result.focusedPercent+'% focused',result.gear);
    runs.push(result);
  }
  const method='Local Chrome, fresh profiles, Frimas 5v5 seed 18. Ready includes boot and Cold Front as visible spectator target. Sampled first eight live seconds after real freeze time at high quality with audio and dynamic resolution off. RSS sums the Chrome process tree and can double count shared memory. Art MiB includes Cold Front resources loaded through the sample including prefetch. D8 excluded because routine movement falls back to native art.';
  writeReport({method,runs});
})().catch(e=>{console.error(e);process.exitCode=1});
