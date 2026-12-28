// Run against npm run compare:operators:d, with the elevation PNGs on disk.
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium}=require('playwright');
const {checkCycle}=require('./operator-d8.cjs');
const host=process.env.CHOKEPOINT_D_URL || 'http://127.0.0.1:8772/';
const out='output/playwright/operator-elevations/';
mkdirSync(out,{recursive:true});

async function check(browser,detail) {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(20000);
  const failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('response',r=>{if(r.status()>=400)failures.push(r.url())});
  const density=detail?2:1;
  const root=detail?'/__elevation2x/':'/__elevation/';
  const items=['moretti_twin_40','kestrel_m4_suppressed'];
  const get=name=>page.locator('[data-ab="'+name+'"]');
  const snap=name=>page.screenshot({path:out+density+'x-'+name+'.jpg',quality:94});
  const ready=(angle,item)=>page.waitForFunction(({angle,item})=>{
    const mesh=window.__G?.scene?.getObjectByName('Operator clip preview');
    return mesh?.visible && mesh.userData.elevation===angle &&
      mesh.material.map.userData.sourceURL?.endsWith('/'+item+'/') && !document.querySelector('[data-ab=step]').disabled;
  },{angle,item});
  const state=()=>page.evaluate(()=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    return {frame:mesh.userData.frame,direction:mesh.userData.direction,scale:mesh.scale.toArray(),
      tick:__spectator.state().tick,weapon:__G.spectator.target.weapon};
  });
  try{
    const params=new URLSearchParams({noaudio:1,baseline:'d4',elevation:'top',dir:detail?2:4,detail:Number(detail)});
    await page.goto(new URL('?'+params,host).href,{waitUntil:'domcontentloaded'});
    await ready('top',items[0]);
    await page.locator('#boot').waitFor({state:'hidden'});
    assert.equal(await get('elevation').inputValue(),'top');
    await page.keyboard.press('F8');
    await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
    const start=await state();
    assert.equal(start.direction,detail?2:4);
    assert.deepEqual(start.scale,[3.375,2.25,1]);
    let checks=0;
    for(const item of items){
      if(item!==items[0])await get('gear').selectOption(item);
      for(const angle of ['top','bottom','above','below']){
        if(await get('elevation').inputValue()!==angle)await get('elevation').selectOption(angle);
        await ready(angle,item);
        const current=await state();
        assert.equal(current.frame,start.frame);
        assert.deepEqual(current.scale,start.scale);
        await snap(item+'-'+angle);
        const path=root+angle+'/';
        checks+=await checkCycle(page,item,path,path,density,angle);
      }
    }
    assert.equal(checks,576);
    await get('elevation').selectOption('level');
    await ready('level',items[1]);
    await get('elevation').selectOption('auto');
    // A normal orbit hits the street before the first low-angle painting.
    // The preview must stay framed during that approach too.
    for (const pitch of [-.52,-.62,-.72,-.82,-.92,-1.02]) {
      await page.evaluate(orbitPitch=>{
        __spectator.setPose({orbitPitch,orbitYaw:2.36,distance:3.35});
        __spectator.draw();
        const {camera,scene,THREE}=__G;
        const mesh=scene.getObjectByName('Operator clip preview');
        const bounds=mesh.geometry.attributes.position;
        for(let j=0;j<4;j++){
          const p=new THREE.Vector3().fromBufferAttribute(bounds,j).applyMatrix4(mesh.matrixWorld).project(camera);
          if(Math.abs(p.x)>1 || Math.abs(p.y)>1)throw Error('Cropped approach at '+orbitPitch);
        }
      },pitch);
    }
    // These orbit pitches give ~28°, 37°, 32°, 26°, 70°, 65° and 55°
    // as measured from the torso. The spectator's pivot is above it.
    for(const [pitch,expected] of [[.21,'level'],[.4,'above'],[.28,'above'],[.16,'level'],
      [1.12,'top'],[1,'top'],[.78,'above'],[-1.20,'below'],[-1.45,'bottom'],[.21,'level']]){
      await page.evaluate(orbitPitch=>{
        __spectator.setPose({orbitPitch,orbitYaw:2.36,distance:3.35});
        __spectator.draw();
      },pitch);
      await ready(expected,items[1]);
      assert.equal((await state()).frame,start.frame);
      if(expected==='bottom'){
        // The raw orbit grazes the pavement here. Sweep all headings,
        // including the one blocked by the van, and ensure that the
        // painting fits and does not jump in scale around the corner.
        await page.evaluate(()=>{
          const {camera,scene,spectator,THREE}=__G;
          const mesh=scene.getObjectByName('Operator clip preview');
          const bounds=mesh.geometry.attributes.position;
          const corner=new THREE.Vector3();
          let height;
          for(let i=0;i<=16;i++){
            __spectator.setPose({orbitYaw:(i-8)*Math.PI/8});
            __spectator.draw();
            if(camera.position.y<spectator.target.position.y)throw Error('Camera went under the map');
            const size=2*Math.tan(camera.fov*Math.PI/360)*camera.position.distanceTo(mesh.position);
            if(height!=null && Math.abs(size-height)>.01)throw Error('Apparent scale changed at '+i);
            height=size;
            for(let j=0;j<4;j++){
              corner.fromBufferAttribute(bounds,j).applyMatrix4(mesh.matrixWorld).project(camera);
              if(Math.abs(corner.x)>1 || Math.abs(corner.y)>1)throw Error('Cropped underside at '+i);
            }
          }
        });
      }
    }
    await get('elevation').selectOption('bottom');
    await ready('bottom',items[1]);
    for(const width of [320,390,530,560,700,701,820,1280]){
      await page.setViewportSize({width,height:width<600?844:740});
      const clipped=await page.evaluate(()=>{
        const boxes=[...document.querySelectorAll('#operator-ab :is(button,select,output)')].map(el=>el.getBoundingClientRect());
        return boxes.some((a,i)=>a.width===0||a.left<0||a.right>innerWidth||boxes.slice(0,i).some(b=>
          a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom));
      });
      assert(!clipped,'Controls clipped or overlapping at '+width+'px');
      if(width===390)await snap('phone');
    }
    await page.keyboard.press('F8');
    await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame!==f,start.frame);
    const end=await state();
    assert.equal(end.tick,start.tick);assert.equal(end.weapon,start.weapon);
    assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
    assert.deepEqual(failures,[]);
    console.log(density+'× matched',checks,'elevated D4/D8 cells, both weapons, all headings and auto transitions');
  }catch(error){
    await snap('error');
    console.error(await page.locator('#operator-ab').allTextContents(),failures);
    throw error;
  }finally{await page.close()}
}
module.exports=check;
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{for(const detail of [false,true])await check(browser,detail)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
