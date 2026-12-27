// Run against a packaged local build. Exercise the actual selector, compare
// fixed views at one hour, then time live frames separately from captures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/line42/weather';

async function menu(page){
  await page.goto(new URL('#all',base).href);
  await page.click('#maps [data-map="line42"]');
  const widget=kind=>page.locator('#map-dialog [data-'+kind+'-for="line42"]');
  const links=()=>page.locator('#map-activities a').evaluateAll(elements=>elements.map(a=>a.href));
  assert.equal(await widget('weather').locator('option[value=rainstorm]').textContent(),'Rainstorm');
  assert.equal(await widget('hour').locator('option').count(),24);
  const initial=await links();
  assert.equal(initial.length,4);
  assert.ok(initial.every(url=>!new URL(url).searchParams.has('hour')));
  await widget('weather').selectOption('rainstorm');
  await widget('time').selectOption('night');
  const night=await links();
  await widget('time').selectOption('custom');
  await widget('hour').selectOption('12');
  const storm=await links();
  await widget('weather').selectOption('clear');
  const noon=await links();
  for(const [set,layer,hour] of [[initial,null,null],[night,'rainstorm','22'],[storm,'rainstorm','12'],[noon,null,'12']])
    for(const href of set){
      const p=new URL(href).searchParams;
      assert.equal(p.get('map'),'line42');
      assert.equal(p.get('layer'),layer);
      assert.equal(p.get('hour'),hour);
    }
  return {initial:initial[0],night:night[0],storm:storm[0],noon:noon[0]};
}

async function probe(page,key,href,live) {
  const url=new URL(href);
  for(const [k,v] of Object.entries({team:'MRC',seed:1972,look:'drag',dbg:1,q:'high',dynres:key==='night'?1:0,dpr:1}))
    url.searchParams.set(k,v);
  const start=Date.now();
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__fatal||window.__ready);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.click('[data-s=title] [data-act=deploy]');
  await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
  const started=Date.now()-start;
  const results=await page.evaluate(()=>{
    const g=__G,d=g.level.diagnostics(),gl=g.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const wet=(x,y,z)=>g.level.wetnessAt({x,y,z});
    // Inspect the actual instance transforms. A flight needs a separate piece
    // on every tread, and a flat wall needs one full-length kickplate.
    const batch=g.scene.getObjectByName('line42-trim');
    const matrix=new g.THREE.Matrix4();
    const parts=Array.from({length:batch.count},(_,i)=>{
      batch.getMatrixAt(i,matrix);
      const m=matrix.elements;
      return {x:m[12],y:m[13],z:m[14],w:m[0],h:m[5],d:m[10]};
    });
    const missing=[];
    for(const {id,min:[x,y,z],max:[X,,Z],grade} of g.level.layout.walls){
      const count=grade?.count||1;
      for(let i=0;i<count;i++){
        const t=(i+.5)/count,base=grade?grade.ya+t*(grade.yb-grade.ya):y;
        if(!parts.some(p=>Math.abs(p.h-.35)<.001 && Math.abs(p.y-base-.175)<.001 &&
          Math.abs(p.x-(x+X)/2)<.001 && Math.abs(p.z-z-t*(Z-z))<.001 &&
          p.w>=X-x-.001 && p.d>=(Z-z)/count-.001))missing.push(id);
      }
    }
    return {build:CPGameplayBuild,weather:d.weather,geometry:d.geometry,baseboards:d.baseboards,nav:d.nav.navNodes,
      walls:g.level.layout.walls.length,missing,
      outdoors:wet(47.5,1.68,8),glass:wet(47.5,1.68,18),edge:wet(43.8,1.68,18),stair:wet(47.5,-1.7,28.5),
      inside:wet(47.5,-2.32,38),deck:wet(75,-3.52,51),train:wet(74,-6.46,51),
      browser:navigator.userAgent,device:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',
      drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:g.quality.name};
  });
  results.startedMs=started;
  assert.ok(results.walls>0);
  assert.deepEqual(results.missing,[]);
  const wet=url.searchParams.has('layer');
  assert.equal(results.weather.weather,wet?'rainstorm':'clear');
  assert.equal(results.weather.hour,key==='initial'?null:Number(url.searchParams.get('hour')));
  assert.equal(results.weather.rainInstances>0,wet);
  assert.equal(results.outdoors>0,wet);assert.equal(results.edge>0,wet);
  for(const name of ['glass','stair','inside','deck','train'])assert.equal(results[name],0,name);
  if(live) {
    await page.waitForTimeout(2500);
    results.live=await page.evaluate(async()=>{
      const times=[],sizes=new Set(),g=__G,view=g.renderer.domElement;
      const start=performance.now();let prev=start;
      while(performance.now()-start<12000){
        const now=await new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
        times.push(now-prev);prev=now;sizes.add(view.width+'x'+view.height);
      }
      times.sort((a,b)=>a-b);
      const percentile=k=>times[Math.floor(times.length*k)];
      return {frames:times.length,ms:prev-start,fps:1000*times.length/(prev-start),p50:percentile(.5),
        p95:percentile(.95),p99:percentile(.99),sizes:[...sizes],phase:g.matchRounds.state.phase,
        players:g.matchRounds.state.players.length,calls:g.renderer.info.render.calls,audio:g.audio.audible};
    });
    assert.equal(results.live.players,10);
  }
  const images=await page.evaluate(wet=>{
    const g=__G,view=g.renderer.domElement;
    g.game.pause();g.weapon.setVisible(false);g.render.post.fade=0;g.render.autoExposure=false;
    g.scene.traverse(o=>{if(o.userData.flashbangActor)o.visible=false;});
    const draw=(pose,dt=0)=>{
      const c=g.camera;c.position.set(...pose.slice(0,3));c.lookAt(...pose.slice(3));c.updateMatrixWorld();
      g.render.exposure=1;g.level.update(dt);
      for(let i=0;i<3;i++)g.render.frame(1/30);
      return view.toDataURL('image/jpeg',.91).split(',')[1];
    };
    const poses=__line42.shots;
    const captures={street:draw(poses.pavilion),interior:draw(poses.platform)};
    if(wet){
      const rain=g.scene.getObjectByName('line42-downpour');
      captures.moving=draw(poses.pavilion,.25);
      rain.visible=false;captures.without=draw(poses.pavilion);
      rain.visible=true;
    }
    return captures;
  },wet);
  if(wet){
    assert.notEqual(images.street,images.moving);
    assert.notEqual(images.moving,images.without);
  }
  for(const [name,bytes] of Object.entries(images))await fs.writeFile(out+'/'+key+'-'+name+'.jpg',Buffer.from(bytes,'base64'));
  return results;
}

async function main(){
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
  const report={},errors=[];
  await fs.mkdir(out,{recursive:true});
  try{
    const page=await browser.newPage({locale:'en-CA',viewport:{width:1280,height:720},deviceScaleFactor:1});
    page.setDefaultTimeout(120000);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text().slice(0,512));});
    const links=await menu(page);
    for(const [key,href] of Object.entries(links)){
      report[key]=await probe(page,key,href,key==='night'||key==='initial');
      console.log(key,report[key].build,report[key].weather.hour,report[key].weather.weather,report[key].live||'');
    }
    assert.deepEqual(errors,[]);
  }finally{
    await fs.writeFile(out+'/report.json',JSON.stringify({report,errors},null,2));
    await browser.close();
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
