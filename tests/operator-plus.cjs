// Run against npm run compare:operators:plus after a complete Cold Front bake.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const host=process.env.CHOKEPOINT_PLUS_URL||'http://127.0.0.1:8774/';
const out='output/playwright/operator-plus/';
mkdirSync(out,{recursive:true});

async function check(browser){
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  page.setDefaultTimeout(22000);
  const errors=[],files=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('response',res=>{
    const path=new URL(res.url()).pathname;
    if(res.status()>=400)errors.push(path+' '+res.status());
    if(path.startsWith('/__'))files.push(path);
  });
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,130))});
  const control=name=>page.locator('[data-ab="'+name+'"]');
  const snap=name=>page.screenshot({path:out+name+'.jpg',quality:95});
  const state=()=>page.evaluate(()=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    const {art,frame,clip,item,direction,elevation,atlasBytes,count}=mesh.userData;
    return {art,frame,clip,item,direction,elevation,atlasBytes,count,tick:__spectator.state().tick,
      source:mesh.material.map.userData.sourceURL,skin:__G.spectator.target.skin,
      errors:__G.matchRounds.diagnostics().actors.errors};
  });
  const ready=async(art,clip='crouchWalk',elevation='level',item='moretti_twin_40')=>{
    await page.waitForFunction(([art,clip,elevation,item])=>{
      const mesh=window.__G?.scene?.getObjectByName('Operator clip preview'),p=mesh?.userData;
      return mesh?.visible && !p.loading && art===p.art && clip===p.clip && p.elevation===elevation && p.item===item;
    },[art,clip,elevation,item]);
  };
  try{
    await page.goto(host+'?noaudio=1&dir=1',{waitUntil:'domcontentloaded'});
    await ready('plus');
    assert.equal(await control('gear').locator('option').count(),40);
    await page.locator('#boot').waitFor({state:'hidden'});
    assert(!files.some(p=>/motion|stride|tailored|\.top\.|\.bottom\./.test(p)));
    await page.keyboard.press('F8');
    await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
    const start=await state();
    assert.equal(start.skin,'cold_front');
    assert.equal(start.direction,1);
    console.log('Opening',start);
    await snap('plus');
    for(const version of ['d8','c','plus']){
      await page.keyboard.press('F7');
      await ready(version);
      const pose=await state();
      assert.equal(pose.frame,start.frame);
      assert.equal(pose.direction,start.direction);
      assert.equal(pose.tick,start.tick);
      await snap(version);
    }
    for(let i=0;i<8;i++){
      await control('step').click();
      const next=(start.frame+i+1)%8;
      await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame===f,next);
    }
    for(const side of ['top','bottom']){
      await control('elevation').selectOption(side);
      await ready('plus','crouchWalk',side);
      assert(await control('c').isDisabled());
      await snap(side);
      for(const art of ['d8','plus']){
        await control(art).click();await ready(art,'crouchWalk',side);
        assert.equal((await state()).frame,start.frame);
      }
    }
    await control('elevation').selectOption('level');
    const rifle='kestrel_m4_suppressed';
    await control('gear').selectOption(rifle);
    await ready('plus','crouchWalk','level',rifle);
    const before=await state();
    assert(!files.some(p=>p.includes('.motion.')));
    await snap('rifle');
    await control('pose').selectOption('crouchWalkReload');
    await ready('plus','crouchWalkReload','level',rifle);
    assert(await control('d8').isDisabled());
    const after=await state();
    assert(after.atlasBytes>before.atlasBytes);
    assert.equal(files.filter(p=>p.includes('.motion.')).length,2);
    await snap('reload');
    console.log('Deferred page',before.atlasBytes,after.atlasBytes);
    await control('pose').selectOption('death');
    await ready('plus','death','level','unarmed');
    for(const art of ['c','d8','plus']){
      await control(art).click();await ready(art,'death','level','unarmed');
      assert.equal((await state()).count,4);
    }
    await control('pose').selectOption('walk');
    await ready('plus','walk','level',rifle);
    for(const width of [320,390,560,720,915,940,1280]){
      await page.setViewportSize({width,height:800});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('#operator-ab :is(button,select,output)')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width===0||r.left<0||r.right>innerWidth||
          document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==el||
          r.bottom>document.getElementById('operator-ab').getBoundingClientRect().bottom;
      }).map(el=>el.dataset.ab));
      assert.deepEqual(overflow,[],'Overflow at '+width+'px '+overflow);
      if(width===390)await snap('mobile');
    }
    {
      await control('gear').selectOption('ballistic_shield_falcon_50');
      await ready('plus','walk','level','ballistic_shield_falcon_50');
      await control('pose').selectOption('raisedWalk');
      await ready('plus','raisedWalk','level','ballistic_shield_falcon_50');
      await snap('shield');
      await control('c').click();
      await ready('c','raisedWalk','level','ballistic_shield_falcon_50');
      assert.match((await state()).source,/__tailored\/roster\/cold_front-ballistic_shield_falcon_50/);
    }
    assert.equal((await state()).tick,start.tick);
    assert.deepEqual((await state()).errors,[]);
    assert.deepEqual(errors,[]);
    console.log('Three-way switch, locked tick, 8 steps, poles, actions, deferred load and viewports passed.');
  }catch(error){
    console.log('Errors',errors,await page.locator('#operator-ab').allTextContents());
    await snap('failure');throw error;
  }finally{await page.close()}
}

async function boots(browser){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const control=name=>page.locator('[data-ab="'+name+'"]');
  const ready=async(art,clip,elevation='level',frame=null)=>{
    await page.waitForFunction(([art,clip,elevation,frame])=>{
      const mesh=window.__G?.scene?.getObjectByName('Operator clip preview'),p=mesh?.userData;
      return mesh?.visible && !p.loading && p.art===art && p.clip===clip && p.elevation===elevation &&
        (frame===null||frame===p.frame) && mesh.material.map.userData.sourceURL?.includes('/__'+art+'/roster/cold_front-');
    },[art,clip,elevation,frame],{timeout:18000});
  };
  const pose=()=>page.evaluate(()=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    const {frame,count,direction}=mesh.userData;
    return {frame,count,direction,tick:__spectator.state().tick,position:mesh.position.toArray(),camera:__G.camera.matrixWorld.toArray()};
  });
  try{
    await page.goto(host+'?boots=1&dir=2&noaudio=1',{waitUntil:'domcontentloaded'});
    await page.locator('#boot').waitFor({state:'hidden'});
    await ready('cpp','walk');
    assert.equal(await control('gear').locator('option').count(),40);
    for(const clip of ['walk','run','crouchWalk']){
      if(clip!=='walk')await control('pose').selectOption(clip);
      await ready('cpp',clip);
      await page.keyboard.press('F8');
      await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
      const start=await pose();
      assert.equal(start.direction,2);
      assert.equal(start.count,8);
      for(let i=0;i<8;i++){
        const frame=(start.frame+i)%8;
        await ready('cpp',clip,'level',frame);
        const held=await pose();
        for(const art of ['plus','cpp']){
          await page.keyboard.press('F7');
          await ready(art,clip,'level',frame);
          assert.deepEqual(await pose(),held);
          if(frame===0)await page.screenshot({path:out+art+'-'+clip+'.jpg',quality:96});
        }
        await control('step').click();
      }
    }
    for(let dir=0;dir<8;dir++){
      await page.evaluate(d=>__spectator.setPose({orbitYaw:(d-4)*Math.PI/4}),dir);
      await page.waitForFunction(d=>__G.scene.getObjectByName('Operator clip preview').userData.direction===d,dir);
      const held=await pose();
      for(const art of ['plus','cpp']){
        await page.keyboard.press('F7');
        await ready(art,'crouchWalk','level',held.frame);
        assert.deepEqual(await pose(),held);
      }
    }
    for(const side of ['top','bottom']){
      await control('elevation').selectOption(side);
      await ready('cpp','crouchWalk',side);
      await page.keyboard.press('F7');await ready('plus','crouchWalk',side);
      await page.keyboard.press('F7');await ready('cpp','crouchWalk',side);
    }
    await control('elevation').selectOption('level');
    await control('pose').selectOption('crouchWalkReload');
    await ready('cpp','crouchWalkReload');
    assert.deepEqual(errors,[]);
    console.log('C++ and C+ matched across 24 gait frames and an eight-direction crouch turn.');
  }finally{await page.close()}
}

async function live(browser,art='plus'){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('response',res=>{if(res.status()>=400)errors.push(res.url())});
  try{
    await page.addInitScript(()=>performance.setResourceTimingBufferSize(10000));
    await page.goto(host+'match?noaudio=1&art='+art,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready && window.__spectator && __G.matchRounds?.state?.players?.some(p=>p.skin==='cold_front'));
    const pose=await page.evaluate(()=>{
      const p=__G.matchRounds.state.players.find(p=>p.skin==='cold_front');
      __spectator.follow(p.id);
      __spectator.setPose({orbitYaw:-2.4,orbitPitch:.25,distance:3.65});
      return {id:p.id,tick:__spectator.state().tick};
    });
    await page.waitForFunction(({id,tick,art})=>{
      const actor=__G.scene.getObjectByName('Vintage operators')?.children.find(node=>node.userData.actorId===id);
      return __spectator.state().tick>tick+15 && actor?.visible && actor.material.map.userData.sourceURL?.includes('/__'+art+'/roster/cold_front');
    },{...pose,art},{timeout:16000});
    await page.screenshot({path:out+(art==='cpp'?'cpp-match':'match')+'.jpg',quality:94});
    const duplicates=await page.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>/\/assets\/vintage\/roster\/cold_front-.*\.webp/.test(r.name)).map(r=>r.name));
    assert.deepEqual(duplicates,[],'Redundant default Cold Front preload');
    await page.evaluate(()=>__spectator.setPose({orbitPitch:1.43,distance:3.85}));
    await page.waitForFunction(id=>{
      const mesh=__G.scene.getObjectByName('Cold Front vertical · '+id);
      return mesh?.visible&&mesh.userData.elevation==='top';
    },pose.id,{timeout:5000});
    await page.evaluate(()=>__spectator.setPose({orbitPitch:.1}));
    await page.waitForFunction(id=>!__G.scene.getObjectByName('Cold Front vertical · '+id).visible,pose.id);
    const check=await page.evaluate(async version=>{
      // Exercise the real live drawing path without changing the bot's
      // inventory or waiting for the bot to decide to fire a specific gun.
      __spectator.manual(true);
      const {VintageAssets:art,atlasBytes}=await import('/engine/sprites/inspector-operator-plus-assets.js');
      const T=__G.THREE,surface=art.createActorSurface(T);
      const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:surface.texture}));
      const atlas=await art.loadHeldActor(T,'cold_front-kestrel_m4_suppressed');
      const {walk,walkFire,crouchWalkReload}=atlas.frames.actions;
      const start=atlasBytes(atlas);
      const url='/__'+version+'/roster/'+atlas.frames.supplement;
      const count=()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith(url)).length;
      const draw=row=>art.applyActorFrame(mesh,atlas,row,1,surface);
      draw(walk.row);
      await new Promise(resolve=>setTimeout(resolve,250));
      const before=count();
      draw(walkFire.row);
      const deadline=performance.now()+6000;
      while(atlasBytes(atlas)===start&&performance.now()<deadline)
        await new Promise(resolve=>requestAnimationFrame(resolve));
      const row=crouchWalkReload.row+2;
      draw(row);
      const [rect,,,,,layers]=art.actorCell(atlas,row,1);
      if(!layers.extra)throw Error('No motion page after first shot');
      const ref=document.createElement('canvas');
      ref.width=surface.canvas.width;ref.height=surface.canvas.height;
      const ctx=ref.getContext('2d',{willReadFrequently:true});
      const cols=Math.ceil((rect[2]+layers.insetX)/16);
      ctx.beginPath();ctx.rect(0,0,rect[2],rect[3]);ctx.clip();
      // Independently draw one tile at a time from each exact image.
      for(const [image,ids] of [[atlas.image,layers.tiles],[layers.extra.image,layers.over]]){
        const stride=image.width/16;
        ids.forEach((id,i)=>{
          if(!id)return;
          ctx.drawImage(image,((id-1)%stride)*16,Math.floor((id-1)/stride)*16,16,16,
            i%cols*16-layers.insetX,Math.floor(i/cols)*16-layers.insetY,16,16);
        });
      }
      const pixels=c=>c.getImageData(0,0,ref.width,ref.height).data;
      const actual=pixels(surface.canvas.getContext('2d')),expected=pixels(ctx);
      const same=expected.every((v,i)=>v===actual[i]);
      mesh.geometry.dispose();mesh.material.dispose();surface.texture.dispose();
      return {before,after:count(),same};
    },art);
    assert.deepEqual(check,{before:0,after:1,same:true});
    assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
    assert.deepEqual(errors,[]);
    console.log('Live spectator Cold Front verified.');
  }finally{await page.close()}
}
async function player(browser,art='plus'){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url())});
  try{
    await page.goto(host+'operator-inspector.html?pilot=1&operator=cold_front&item=kestrel_m4_suppressed&action=crouchWalk&frame=5&direction=1');
    await page.waitForSelector('#pilot[open][aria-busy=false]');
    const link=new URL(await page.locator('#pilot-plus').getAttribute('href'));
    assert.equal(link.searchParams.get('item'),'kestrel_m4_suppressed');
    assert.equal(link.searchParams.get('dir'),'1');
    await page.goto(host+'play?noaudio=1&art='+art,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal);
    await page.locator('#boot').waitFor({state:'hidden'});
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(version=>__G.matchRounds.human?.alive&&!__G.inventory.state().busy&&
      __G.scene.getObjectByName('Vintage operators').children.some(n=>
        n.userData.skin==='cold_front'&&n.material.map.userData.sourceURL?.includes('/__'+version+'/roster/cold_front-')),art);
    assert.equal(await page.locator('#operator-ab').count(),0);
    assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
    assert.deepEqual(errors,[]);
    console.log('Operator Inspector link and live first-person deployment verified.');
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    await check(browser);await live(browser);await player(browser);
    if(process.argv.includes('--cpp')){
      await boots(browser);await live(browser,'cpp');await player(browser,'cpp');
    }
  }
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
