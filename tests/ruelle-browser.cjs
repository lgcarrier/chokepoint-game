const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/ruelle/review';
const scenarios={clear:'',rain:'&layer=rainstorm',midday:'&hour=12',night:'&hour=22&layer=rainstorm'};
// Keep the same secondary camera plan when inspecting a preserved older build.
const details={
  cardinal:[72.1,1.68,55.7,64.2,3.25,54], montagne:[61.4,1.68,22.6,66,4.23,22.8],
  planks:[29,5.08,25.7,18,4.8,24.4], courtyard:[19,1.68,30,24,4.4,24],
  shelf:[74.7,1.68,39.57,73.2,1.09,37.8], marquee:[74.6,1.68,48,78,3.4,44],
  cooler:[82,1.68,23,81,1.45,19.1], till:[74.6,1.68,29.94,72.5,1.14,29],
  middle:[46.5,1.68,38.3,47,3.65,44], west:[20,1.68,66,20,2.4,47],
  apartment:[80.8,5.08,42.44,77,4.55,38.4], landing:[86.52,5.08,45.69,79,2.2,54]
};
async function run(browser,key){
  const dir=out+'/'+key,errors=[];
  await fs.mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,900));console.log(errors.at(-1));}});
  const query='chokepoint.html?map=ruelle&variant=defusal&seed=1972&team=MRC&look=drag&dbg=1&q=high&dpr=1&dynres=0'+scenarios[key];
  const start=Date.now();
  const res=await page.goto(new URL(query,base).href,{waitUntil:'domcontentloaded'});
  const sha256=createHash('sha256').update(await res.body()).digest('hex');
  await page.waitForFunction(()=>window.__fatal||window.__ready);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.click('[data-s=title] [data-act=deploy]');
  await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
  const startup=Date.now()-start;
  const report=await page.evaluate(()=>{
    const g=__G,gl=g.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const batch=g.level.root.getObjectByName('village-ruelle-baseboard');
    const count=batch.geometry.index.count/36,coords=batch.geometry.attributes.position;
    const trim=Array.from({length:count},(_,i)=>{
      const box=new g.THREE.Box3(),v=new g.THREE.Vector3();
      for(let j=0;j<24;j++)box.expandByPoint(v.fromBufferAttribute(coords,i*24+j));
      return box;
    });
    const missing=[],thresholds=[];
    const covers=(x,y,z,X,Z)=>trim.some(({min:a,max:b})=>
      Math.abs(a.y-y)<.001&&Math.abs(b.y-y-.35)<.001&&
      a.x<=x+.001&&b.x>=X-.001&&a.z<=z+.001&&b.z>=Z-.001);
    for(const {id,min:[x,y,z],max:[X,,Z],grade} of g.level.layout.walls){
      if((!grade||y===0)&&!covers(x-.016,y,z-.016,X+.016,Z+.016))missing.push(id);
      if(!grade)continue;
      const flight=g.level.layout.ramps.find(r=>r.cuts[0][0][2]===grade.start&&r.cuts.at(-1)[0][2]===grade.end);
      for(let i=1;i<flight.cuts.length;i++){
        const [a]=flight.cuts[i-1],c=flight.cuts[i][0];
        const edge=a[0]===X?X:x;
        if(!covers(edge-.016,(a[1]+c[1])/2,Math.min(a[2],c[2]),edge+.016,Math.max(a[2],c[2])))missing.push(id+' @ '+i);
      }
    }
    // Sample the width of each passage up to a player's radius from its jambs.
    for(const [x,y,z,X,Z] of [[18,0,49.9,22.2,49.9],[36.1,0,41,36.1,45],
      [76,0,43.8,80,43.8],[85,3.4,43.8,88,43.8],[66.2,0,21,66.2,24.6],
      [45,3.4,49.9,48,49.9],[61,0,58,64,58],[52,-3.5,65,52,68.5]]){
      const width=Math.hypot(X-x,Z-z);
      for(let d=.32;d<=width-.32;d+=.04){
        const p=new g.THREE.Vector3(x+(X-x)*d/width,y+.11,z+(Z-z)*d/width);
        if(trim.some(box=>box.containsPoint(p)))thresholds.push(p.toArray());
      }
    }
    const wet=([x,y,z])=>g.level.wetnessAt({x,y,z});
    const points={plaza:[45,1.68,12],mouth:[46,1.68,42],bridge:[46,5.08,47],under:[46,1.68,47],cellar:[47,-1.82,66],
      road:[47,1.68,66],shop:[78,1.68,30],flat:[86.5,5.08,32],awning:[78,1.68,45],outside:[78,1.68,46.5]};
    return {build:CPGameplayBuild,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:g.quality.name,
      browser:navigator.userAgent,device:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
      ...g.level.diagnostics(),trim:{count,missing,thresholds,batches:g.level.root.getObjectsByProperty('material',batch.material).length},cameras:__ruelle.shots,wet:Object.fromEntries(Object.entries(points).map(([k,p])=>[k,wet(p)]))};
  });
  console.log(key,report.build,report.geometry,report.trim,report.wet);
  if(process.env.MEASURE==='1'){
    await page.waitForTimeout(3000);
    report.live=await page.evaluate(async()=>{
      const intervals=[],g=__G,start=performance.now();
      let previous=start;
      while(previous-start<15000){
        const t=await new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
        intervals.push(t-previous);previous=t;
      }
      intervals.sort((a,b)=>a-b);
      const q=n=>intervals[Math.floor(n*intervals.length)];
      return {p50:q(.5),p95:q(.95),p99:q(.99),fps:1000*intervals.length/(previous-start),frames:intervals.length,
        audio:g.audio.audible,players:g.matchRounds.state.players.length,calls:g.renderer.info.render.calls,intervals};
    });
  }
  const params=await page.evaluate(()=>{
    const g=__G,c=g.camera;
    g.game.pause();g.weapon.setVisible(false);g.render.autoExposure=false;
    g.scene.traverse(o=>{if(o.userData.flashbangActor)o.visible=false;});
    g.render.post.fade=0;c.fov=74;c.updateProjectionMatrix();
    window.captureRuelle=(pose,dt=0)=>{
      c.position.set(...pose.slice(0,3));c.lookAt(...pose.slice(3));c.updateMatrixWorld();
      g.render.exposure=1;g.level.update(dt);
      for(let i=0;i<3;i++)g.render.frame(1/30);
      return g.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1];
    };
    return {quality:g.quality.name,seed:1972,fov:c.fov,exposure:1,dynres:0};
  });
  if(process.env.DETAILS==='1')report.cameras=details;
  for(const [i,[name,pose]] of Object.entries(report.cameras).entries()){
    const data=await page.evaluate(({pose,name})=>{
      __ruelle.cutaway(name==='overview');
      return captureRuelle(pose);
    },{pose,name});
    await fs.writeFile(dir+'/'+i+'.jpg',Buffer.from(data,'base64'));
  }
  if(report.weather.rainInstances){
    const frames=await page.evaluate(()=>{
      __ruelle.cutaway(false);
      const rain=__G.scene.getObjectByName('ruelle-downpour');
      const shot=dt=>captureRuelle(__ruelle.shots.storefront,dt);
      const a=shot(0),b=shot(.25);rain.visible=false;
      const c=shot(0);rain.visible=true;
      return [a,b,c];
    });
    assert.equal(new Set(frames).size,3);
    for(const [i,data] of frames.entries())await fs.writeFile(dir+'/rain-'+i+'.jpg',Buffer.from(data,'base64'));
  }
  await fs.writeFile(dir+'/report.json',JSON.stringify({...report,params,query,startup,errors,
    pages:[{style:'vintage',variant:'defusal',sha256,buffer:report.buffer}]},null,2));
  await page.close();
  assert.deepEqual(errors,[]);assert.deepEqual(report.trim.missing,[]);
  assert.equal(report.trim.count,report.baseboards.strips);
  assert.equal(report.trim.batches,1);assert.deepEqual(report.trim.thresholds,[]);
  assert.deepEqual(report.buffer,[1920,1080]);assert.equal(report.quality,'high');
  assert.equal(report.weather.hour,key==='night'?22:key==='midday'?12:null);
  const storm=['night','rain'].includes(key);
  assert.equal(report.weather.weather,storm?'rainstorm':'clear');
  for(const [name,value] of Object.entries(report.wet))
    assert.equal(value>0,storm&&['plaza','mouth','road','outside'].includes(name),name);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(scenarios))await run(browser,key);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
