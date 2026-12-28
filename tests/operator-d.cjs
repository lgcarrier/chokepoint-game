// Start npm run compare:operators:d with the Cold Front study installed locally.
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium}=require('playwright');
const host=process.env.CHOKEPOINT_D_URL || 'http://127.0.0.1:8772/';
const out='output/playwright/operator-d/';
const detail=process.argv.includes('--detail');
const root=detail?'/__painted2x/':'/__painted/';
mkdirSync(out,{recursive:true});
async function check(browser,baseline='c'){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const control=name=>page.locator('[data-ab="'+name+'"]');
  const snap=name=>page.screenshot({path:out+(detail?'detail-':'')+baseline+'-'+name+'.jpg',quality:92});
  const ready=path=>page.waitForFunction(path=>{
    const mesh=window.__G?.scene?.getObjectByName('Operator clip preview');
    return mesh?.visible && mesh.material.map.userData.sourceURL?.includes(path);
  },path);
  const state=()=>page.evaluate(()=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    const {frame,direction,clip}=mesh.userData;
    return {frame,direction,clip,tick:__spectator.state().tick,manual:__G.matchQA.manual,
      operator:__G.spectator.target.skin,gear:__G.spectator.target.weapon};
  });
  const checkAngles=async item=>{
    const pose=await page.evaluate(()=>__spectator.state().pose);
    for(let direction=0;direction<8;direction++){
      await page.evaluate(d=>__spectator.setPose({orbitYaw:(d-4)*Math.PI/4,orbitPitch:.12,distance:3.65}),direction);
      await page.waitForFunction(d=>__G.scene.getObjectByName('Operator clip preview').userData.direction===d,direction);
      for(let i=0;i<4;i++){
        const frame=(await state()).frame;
        const url=root+item+'/'+direction+'-'+(frame+1)+'.png';
        const same=await page.evaluate(async url=>{
          const image=new Image();
          image.src=url;
          await image.decode();
          const canvas=document.createElement('canvas');
          canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
          canvas.getContext('2d').drawImage(image,0,0);
          const actual=__G.scene.getObjectByName('Operator clip preview').material.map.image;
          const pixels=c=>c.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          const expected=pixels(canvas);
          return pixels(actual).every((v,j)=>v===expected[j]);
        },url);
        assert(same,url);
        if(frame===0)await snap(item+'-'+direction);
        await control('step').click();
        await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame===f,(frame+2)%8);
      }
    }
    await page.evaluate(({orbitYaw,orbitPitch,distance})=>__spectator.setPose({orbitYaw,orbitPitch,distance}),pose);
    await page.waitForFunction(()=>__G.scene.getObjectByName('Operator clip preview').userData.direction===1);
  };
  const pistol='moretti_twin_40',rifle='kestrel_m4_suppressed';
  const initial=baseline==='c'?pistol:rifle;
  await page.goto(new URL('?noaudio=1&detail='+Number(detail)+'&baseline='+baseline+'&item='+initial,host).href,{waitUntil:'domcontentloaded'});
  try{
    await ready(root+initial+'/');
    await page.locator('#boot').waitFor({state:'hidden'});
    const start=await state();
    console.log('Initial',baseline,start);
    assert(start.manual && start.operator==='cold_front' && start.clip==='crouchWalk');
    await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame!==f,start.frame);
    await control('step').click();
    await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
    const held=await state();
    assert.equal(held.frame%2,0);
    await snap('painted');
    if(baseline==='c')await checkAngles(pistol);
    for(let i=0;i<4;i++){
      await control('step').click();
      await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame===f,(held.frame+2*(i+1))%8);
    }
    await page.keyboard.press('F7');
    await ready(({a:'/__original/',b:'/assets/vintage/',c:'/__tailored/'})[baseline]);
    assert.deepEqual(await state(),held);
    await snap('prior');
    await control('d').click();
    await ready(root);
    assert.deepEqual(await state(),held);
    await control('gear').selectOption(initial===pistol?rifle:pistol);
    await ready(root+(initial===pistol?rifle:pistol)+'/');
    assert.deepEqual(await state(),held);
    await snap('other');
    if(baseline==='c')await checkAngles(rifle);
    await page.mouse.move(440,500);
    await page.mouse.down();
    await page.mouse.move(800,470,{steps:6});
    await page.mouse.up();
    await page.mouse.wheel(0,80);
    await page.waitForFunction(d=>__G.scene.getObjectByName('Operator clip preview').userData.direction!==d,held.direction);
    await page.keyboard.press('F8');
    await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame!==f,held.frame);
    assert.equal((await state()).tick,start.tick);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>__G.camera.fov>70);
    await snap('phone');
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
    console.log('Cold Front '+baseline.toUpperCase()+'/D passed');
  }catch(error){
    console.error(await page.locator('#operator-ab').allTextContents(),errors);
    await snap('error');
    throw error;
  }finally{await page.close()}
}
module.exports=check;
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try {for(const base of ['c','a','b'])await check(browser,base)}
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
