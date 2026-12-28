// Use the local preview from npm run compare:operators:c.
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const out='output/playwright/operator-c/';
const host=process.env.CHOKEPOINT_C_URL||'http://127.0.0.1:8770/';
mkdirSync(out,{recursive:true});
async function verifyLanding(page) {
  const result=await page.evaluate(async()=>{
    // Let the bots play the round. Compare the first resting actor's
    // actual canvas to the final frame from the preview's atlas loader.
    const actors=()=>__G.matchRounds.diagnostics().actors.poses;
    for(let i=0;i<120;i++){
      __spectator.step(30);
      const entry=Object.entries(actors()).find(([,pose])=>pose.visible&&pose.clip==='death'&&pose.frame===3);
      if(!entry)continue;
      const [id,{skin,direction}]=entry;
      const group=__G.scene.children.find(g=>g.name==='Vintage operators'&&g.visible);
      const actor=group.children.find(n=>String(n.userData.actorId)===id);
      const {VintageAssets:art}=await import('/engine/sprites/inspector-operator-tailored.js');
      const atlas=await art.loadHeldActor(__G.THREE,skin);
      const [rect,,,,,layers]=art.actorCell(atlas,atlas.frames.actions.death.row+3,direction);
      const surface=art.createActorSurface(__G.THREE);
      surface.draw(atlas,rect,layers);
      const pixels=canvas=>canvas.getContext('2d').getImageData(0,0,rect[2],rect[3]).data;
      const actual=pixels(actor.material.map.image),expected=pixels(surface.canvas);
      surface.texture.dispose();
      return {skin,direction,same:actual.every((v,k)=>v===expected[k]),tick:__spectator.state().tick};
    }
    throw Error('No completed fall within a minute of play');
  });
  console.log('Match landing',result);
  assert(result.same);
}
async function test(browser,variant) {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message); console.error(err.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
  const get=id=>page.locator('[data-ab="'+id+'"]');
  const snap=name=>page.screenshot({path:out+name+'.jpg',quality:93});
  const state=()=>page.evaluate(()=>{
    const groups=__G.scene.children.filter(g=>g.name==='Vintage operators');
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    const sim=__G.matchRounds.state;
    return {clock:__G.matchQA.manual,sim:[__spectator.state().tick,sim.elapsed,sim.players.map(p=>[p.id,p.alive,p.health,p.position,p.weapon])],
      visible:groups.filter(g=>g.visible).length,clip:mesh.visible?mesh.userData.clip:null,
      url:mesh.visible?mesh.material.map.userData.sourceURL:null,frame:mesh.userData.frame,
      errors:__G.matchRounds.diagnostics().actors.errors};
  });
  const ready=(clip,root)=>page.waitForFunction(([clip,root])=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    return mesh?.visible && mesh.userData.clip===clip && mesh.material.map.userData.sourceURL.includes(root)
      && (clip!=='death' || mesh.userData.frame===3);
  },[clip,root]);
  await page.goto(new URL(variant+'noaudio=1',host).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.locator('#boot').waitFor({state:'hidden'});
  const play=variant.startsWith('play'),old=variant.includes('baseline=a');
  if(play)await page.click('[data-s=title] [data-act=deploy]');
  await get('c').waitFor();
  if(play){
    await page.waitForFunction(()=>__G.matchRounds.human?.alive&&!__G.inventory.state().busy);
    await page.keyboard.press('F8');
    await snap('play');
    assert(!await get('pose').isVisible());
  }else{
    await ready('death','/__tailored/');
    const start=await state();
    assert(start.clock && start.visible===1);
    assert(!await get('gear').isVisible());
    await snap(old?'c-vs-a':'c');
    await page.keyboard.press('F7');
    await ready('death',old?'/__original/':'/assets/vintage/');
    await snap(old?'a':'b');
    await get('c').click();
    await ready('death','/__tailored/');
    await get('step').click();
    await page.waitForFunction(()=>__G.scene.getObjectByName('Operator clip preview').userData.frame===0);
    for (const clip of ['crouchWalk','walk','run']) {
      await get('pose').selectOption(clip);
      await ready(clip,'/__tailored/');
      await page.waitForFunction(()=>__G.scene.getObjectByName('Operator clip preview').userData.frame===7);
      await get('step').click();
      await snap((old?'ac-':'bc-')+clip);
    }
    const heldFrame=(await state()).frame;
    const items=await get('gear').locator('option').evaluateAll(rows=>rows.map(row=>row.value).filter(Boolean));
    assert(items.includes('kestrel_m4_suppressed'));
    for(const item of items) {
      await get('gear').selectOption(item);
      await ready('run','cold_front-'+item+'.webp');
      assert.equal((await state()).frame,heldFrame);
      if (item==='kestrel_m4_suppressed') {
        await snap(old?'ac-rifle':'bc-rifle');
        await page.keyboard.press('F7');
        await ready('run',old?'/__original/':'/assets/vintage/');
        assert.equal((await state()).frame,heldFrame);
        await page.keyboard.press('F7');
        await ready('run','/__tailored/');
      }
    }
    await get('gear').selectOption('moretti_twin_40');
    await ready('run','cold_front-moretti_twin_40.webp');
    assert.deepEqual((await state()).sim,start.sim);
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>{
      const m=__G.scene.getObjectByName('Operator clip preview');
      return m.visible&&!m.material.map.userData.sourceURL.includes('cold_front');
    });
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>__G.camera.fov>70);
    assert(await page.evaluate(()=>{
      const cam=__G.camera.position,p=__G.spectator.target.position;
      return Math.hypot(cam.x-p.x,cam.z-p.z)>3;
    }));
    await snap('mobile');
    await get('pose').selectOption('');
    await page.waitForFunction(()=>!__G.scene.getObjectByName('Operator clip preview').visible);
    assert.equal(await page.evaluate(()=>__spectator.state().pose.fov),53);
    assert.deepEqual((await state()).sim,start.sim);
    if(!old)await verifyLanding(page);
  }
  const tick=(await state()).sim[0];
  await page.keyboard.press('F8');
  await page.waitForFunction(t=>__spectator.state().tick>t+10,tick);
  await page.keyboard.press('F7');
  await page.waitForTimeout(350);
  const current=await state();
  assert(!current.clock&&current.visible===1&&!current.clip);
  assert.deepEqual(current.errors,[]);
  assert.deepEqual(await page.evaluate(()=>Object.keys(__G.matchQA.errors).filter(k=>__G.matchQA.errors[k])),[]);
  assert.deepEqual(errors,[]);
  console.log(variant,'passed');
  await page.close();
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
 try{for(const variant of ['?pose=death&','?pose=death&baseline=a&','play?'])await test(browser,variant)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
