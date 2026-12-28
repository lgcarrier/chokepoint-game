// Run on the packaged game with CHOKEPOINT_URL set to the local server.
// Capture staged inspection views separately from the real-time match.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/beton/review';
const scenarios={clear:[],rain:['rainstorm'],night:['rainstorm',22],snow:['winter',13],storm:['snowstorm',7]};
async function run(browser,key){
  const [layer,hour]=scenarios[key],errors=[],dir=out+'/'+key;
  await fs.mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  page.setDefaultTimeout(70000);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,1600));console.log(m.location().url,errors.at(-1));}});
  const url=new URL('chokepoint.html?map=beton&variant=defusal&seed=1972&team=MRC&look=drag&dbg=1&q=high&dpr=1&dynres=0',base);
  if(layer)url.searchParams.set('layer',layer);
  if(hour!=null)url.searchParams.set('hour',hour);
  const start=Date.now(),res=await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const sha256=createHash('sha256').update(await res.body()).digest('hex');
  await page.waitForFunction(()=>window.__fatal||window.__ready);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.click('[data-s=title] [data-act=deploy]');
  await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
  const startup=Date.now()-start;
  const report=await page.evaluate(()=>{
    const g=__G,gl=g.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const points={garden:[22,9,34],duplex:[75,9,30],loft:[83,12,24],quay:[50,1,90],ramp:[50,0,83],
      sky:[48,9,40],under:[48,5,40],court:[48,5,44],garage:[50,-2,72],west:[18,6,56]};
    const samples=Object.fromEntries(Object.entries(points).map(([k,[x,y,z]])=>{
      const p={x,y,z};return [k,{snow:g.level.weather.snowAt(p),wet:g.level.wetnessAt(p)}];
    }));
    const trim=g.level.root.children.filter(o=>o.material?.name==='beton-trim');
    const finishes=new Set(),invalid=[];
    let roofPendant=false;
    g.level.root.traverse(o=>{
      if(!o.isMesh)return;
      const name=o.material?.name;
      finishes.add(name);
      if(name==='beton-opaline')roofPendant=o.parent.name==='beton-cutaway';
      for(const [key,attr] of Object.entries(o.geometry.attributes)){
        if(!attr.array.every(Number.isFinite))invalid.push(name+'/'+key);
      }
    });
    const positions=trim[0].geometry.attributes.position;
    const uncovered=g.level.layout.walls.filter(({min:[x,y,z],max:[X,Y,Z],grade})=>{
      for(let i=0;i<positions.count;i++){
        if((grade?Math.abs(positions.getX(i)-(x<grade.x?X+.013:x-.013)):Math.abs(positions.getX(i)-x+.015))<.001&&
          Math.abs(positions.getY(i)-y-.35)<.001&&Math.abs(positions.getZ(i)-z+(grade?0:.015))<.001)return false;
      }
      return true;
    }).map(b=>b.id);
    return {build:CPGameplayBuild,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:g.quality.name,
      device:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,...g.level.diagnostics(),
      samples,trimDraws:trim.length,uncovered,cameras:__beton.shots,
      art:{finishes:[...finishes],invalid,roofPendant},gpuResources:{...g.renderer.info.memory}};
  });
  console.log(key,report.build,report.geometry,report.uncovered,report.weather.weather);
  if(process.env.MEASURE==='1'&&key==='clear'){
    await page.waitForTimeout(3000);
    report.live=await page.evaluate(async()=>{
      const intervals=[],g=__G,start=performance.now();
      let previous=start;
      while(previous-start<15000){
        const t=await new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
        intervals.push(t-previous);previous=t;
      }
      const sorted=intervals.toSorted((a,b)=>a-b),q=n=>sorted[Math.floor(n*sorted.length)];
      return {p50:q(.5),p95:q(.95),p99:q(.99),fps:1000*intervals.length/(previous-start),frames:intervals.length,
        audio:g.audio.audible,players:g.matchRounds.state.players.length,calls:g.renderer.info.render.calls,intervals};
    });
    console.log('FPS',report.live.fps,'p95',report.live.p95);
  }
  await page.evaluate(()=>{
    const g=__G,c=g.camera;
    g.game.pause();g.weapon.setVisible(false);g.render.autoExposure=false;
    g.scene.traverse(o=>{if(o.userData.flashbangActor)o.visible=false;});
    g.render.post.fade=0;
    window.captureBeton=(name,dt=0)=>{
      const pose=__beton.shots[name];
      __beton.cutaway(name==='overview');
      c.fov=name==='overview'?42:name==='card'?57:74;c.updateProjectionMatrix();
      c.position.set(...pose.slice(0,3));c.lookAt(...pose.slice(3));c.updateMatrixWorld();
      g.render.exposure=1;g.level.update(dt);
      for(let i=0;i<3;i++)g.render.frame(1/30);
      return g.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1];
    };
  });
  for(const name of Object.keys(report.cameras)){
    if(key!=='clear'&&!['garden','bridge','garage','quay','duplex','court','west','tug','islands','verriere'].includes(name))continue;
    const data=await page.evaluate(n=>captureBeton(n),name);
    await fs.writeFile(dir+'/'+name+'.jpg',Buffer.from(data,'base64'));
  }
  if(layer){
    const frames=await page.evaluate(()=>{
      const m=__G.scene.getObjectByName('beton-downpour')||__G.scene.getObjectByName('basilique-snowfall');
      const a=captureBeton('garden'),b=captureBeton('garden',.25);m.visible=false;
      const g=__G;g.render.frame(1/30);
      const c=g.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1];m.visible=true;
      return [a,b,c];
    });
    assert.equal(new Set(frames).size,3);
    for(const [i,data] of frames.entries())await fs.writeFile(dir+'/motion-'+i+'.jpg',Buffer.from(data,'base64'));
  }
  await fs.writeFile(dir+'/report.json',JSON.stringify({...report,query:url.search,startup,errors,sha256},null,2));
  await page.close();
  assert.deepEqual(errors,[]);assert.deepEqual(report.uncovered,[]);assert.equal(report.trimDraws,1);
  assert.deepEqual(report.art.invalid,[]);
  assert(report.art.roofPendant,'The chandelier must lift with the duplex roof');
  for(const name of ['mosaique','vivaces','opaline','verriere','quai-paint','fleet'])
    assert(report.art.finishes.includes('beton-'+name),'Missing Béton finish '+name);
  assert.equal(report.weather.hour,hour??null);assert.equal(report.weather.weather,layer??'clear');
  assert.deepEqual(report.buffer,[1920,1080]);
  for(const [name,value] of Object.entries(report.samples)){
    const open=['garden','quay','court','west'].includes(name);
    assert.equal(value.wet>0,open&&layer==='rainstorm',name);
    assert.equal(value.snow,open&&['winter','snowstorm'].includes(layer),name);
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(scenarios))await run(browser,key);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
