// Run against npm run compare:operators:d. Both densities use the same camera and world scale.
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium}=require('playwright');
const host=process.env.CHOKEPOINT_D_URL || 'http://127.0.0.1:8772/';
const out='output/playwright/operator-d8/';
mkdirSync(out,{recursive:true});

// Reconstruct the complete logical frame including the transparent margins
// that the packed atlas omitted. Compare both modes with their source PNGs.
const checkCycle=(page,item,root,legacy,density,elevation='level')=>page.evaluate(async({item,root,legacy,density,elevation})=>{
  const mesh=__G.scene.getObjectByName('Operator clip preview');
  const control=name=>document.querySelector('[data-ab="'+name+'"]');
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const width=384*density,height=256*density;
  const scratch=document.createElement('canvas');
  scratch.width=width;scratch.height=height;
  const ctx=scratch.getContext('2d',{willReadFrequently:true});
  const sample=(image,left=0,top=0)=>{
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(image,left,top);
    return ctx.getImageData(0,0,width,height).data;
  };
  const pole=elevation==='top'||elevation==='bottom';
  let count=0;
  for(let dir=0;dir<8;dir++){
    __spectator.setPose({orbitYaw:(dir-4)*Math.PI/4,...(elevation==='level'?{orbitPitch:.12,distance:3.65}:{})});
    await next();
    if(mesh.userData.direction!==dir)throw Error('Wrong direction '+dir);
    if(mesh.userData.elevation!==elevation)throw Error('Wrong elevation '+elevation);
    if(elevation!=='level'){
      const {camera,spectator,THREE}=__G;
      const pivot=mesh.position.y-spectator.target.position.y-mesh.userData.lift;
      if(Math.abs(pivot-.63)>1e-5 || camera.position.y<spectator.target.position.y)throw Error('Misplaced elevation');
      const sight=mesh.position.clone().sub(camera.position).normalize();
      const vertical=(elevation==='top'||elevation==='above'?-1:1)*(pole?1:Math.SQRT1_2);
      if(Math.abs(sight.y-vertical)>.001)throw Error('Mismatched sightline '+elevation);
      const up=new THREE.Vector3(0,1,0).applyQuaternion(mesh.quaternion).applyQuaternion(camera.quaternion.clone().invert());
      const yaw=dir*Math.PI/4;
      const x=pole?-Math.sin(yaw):0,y=pole?Math.cos(yaw)*(elevation==='top'?-1:1):1;
      if(Math.hypot(up.x-x,up.y-y)>.001)throw Error('Incorrect rotation at '+elevation+' '+dir);
      if(pole && dir>0)continue; // One pole source reused for all headings.
    }
    for(let i=0;i<8;i++) {
      const f=mesh.userData.frame;
      for(const mode of ['d4','d8']){
        control(mode).click();
        await next();
        const file=mode==='d8'?f+1:2*Math.floor(f/2)+1;
        const image=new Image();
        image.src=(mode==='d8'?root:legacy)+item+'/'+dir+'-'+file+'.png';
        await image.decode();
        if(image.naturalWidth!==width||image.naturalHeight!==height)throw Error('Wrong density '+image.src);
        if(mesh.userData.frame!==f||!mesh.visible||control('frame').textContent!==mode.toUpperCase()+' · '+(f+1)+'/8')
          throw Error('Frame mismatch '+image.src);
        const pos=mesh.geometry.attributes.position;
        const left=Math.round((.5+pos.getX(0))*width),top=Math.round((.5-pos.getY(0))*height);
        const expected=sample(image);
        const actual=sample(mesh.material.map.image,left,top);
        // Reading an offset crop back from a canvas can unpremultiply
        // partially transparent edge colors with a different rounding rule.
        // Compare the exact premultiplied paint and alpha the canvas stores.
        for(let k=0;k<expected.length;k++)if(actual[k]!==expected[k]){
          const alpha=expected[k|3];
          if(k%4===3 || Math.round(actual[k]*alpha/255)!==Math.round(expected[k]*alpha/255))
            throw Error('Pixel mismatch '+image.src+' at '+k+' ('+actual[k]+' vs '+expected[k]+')');
        }
        count++;
      }
      control('step').click();
      await next();
      if(mesh.userData.frame!==(f+1)%8)throw Error('Step skipped a frame');
    }
  }
  return count;
},{item,root,legacy,density,elevation});

async function check(browser,detail) {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(60000);
  const failures=[];
  page.on('pageerror',e=>{console.error(e);failures.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))});
  page.on('response',r=>{if(r.status()>=400)failures.push(r.url())});
  const root=detail?'/__stride2x/':'/__stride/';
  const legacy=detail?'/__painted2x/':'/__painted/';
  const density=detail?2:1;
  const items=['moretti_twin_40','kestrel_m4_suppressed'];
  const initial=items[Number(detail)];
  const get=name=>page.locator('[data-ab="'+name+'"]');
  const snap=name=>page.screenshot({path:out+density+'x-'+name+'.jpg',quality:94});
  const ready=item=>page.waitForFunction(prefix=>{
    const mesh=window.__G?.scene?.getObjectByName('Operator clip preview');
    return mesh?.visible && mesh.material.map.userData.sourceURL?.includes(prefix);
  },root+item+'/');
  const state=()=>page.evaluate(()=>{
    const mesh=__G.scene.getObjectByName('Operator clip preview');
    const {direction,frame,clip}=mesh.userData;
    return {frame,direction,clip,scale:mesh.scale.toArray(),manual:__G.matchQA.manual,
      skin:__G.spectator.target.skin,tick:__spectator.state().tick,weapon:__G.spectator.target.weapon};
  });
  try{
    await page.goto(new URL('?noaudio=1&baseline=d4&detail='+Number(detail)+'&item='+initial,host).href,
      {waitUntil:'domcontentloaded'});
    await ready(initial);
    await page.locator('#boot').waitFor({state:'hidden'});
    assert.equal(await get('elevation').inputValue(),detail?'auto':'level');
    const start=await state();
    assert(start.manual&&start.skin==='cold_front'&&start.clip==='crouchWalk');
    assert.deepEqual(start.scale,[3.375,2.25,1]);
    const cadence=()=>page.evaluate(async()=>{
      const mesh=__G.scene.getObjectByName('Operator clip preview');
      const first=performance.now();
      let previous=mesh.userData.frame,steps=0;
      while(performance.now()-first<1640){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const current=mesh.userData.frame;
        steps+=(current-previous+8)%8;
        previous=current;
      }
      return steps*1000/(performance.now()-first);
    });
    const normal=await cadence();
    await get('half').click();
    const slow=await cadence();
    assert(Math.abs(normal-10)<1.5&&Math.abs(slow-5)<1.5,'Unexpected cadence '+normal+' / '+slow);
    await page.keyboard.press('F8');
    await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
    await get('half').click();
    // Hold on an in-between painting for same-camera comparisons.
    if((await state()).frame%2===0)await get('step').click();
    await page.waitForFunction(()=>__G.scene.getObjectByName('Operator clip preview').userData.frame%2===1);
    const held=await state();
    await snap('d8');
    await page.keyboard.press('F7');
    await page.waitForFunction(()=>document.querySelector('[data-ab=frame]').textContent.includes('D4'));
    await snap('d4');
    assert.deepEqual(await state(),held);
    await page.keyboard.press('F7');
    await page.waitForFunction(()=>document.querySelector('[data-ab=frame]').textContent.includes('D8'));
    let checks=0;
    for(const item of [initial,items.find(item=>item!==initial)]) {
      if(item!==initial)await get('gear').selectOption(item);
      await ready(item);
      assert.equal((await state()).frame,held.frame);
      checks+=await checkCycle(page,item,root,legacy,density);
      await snap(item);
    }
    assert.equal(checks,256);
    for(const width of [320,390,560,820,1280]){
      await page.setViewportSize({width,height:width<600?844:740});
      await page.waitForTimeout(120);
      const clipped=await page.evaluate(()=>[...document.querySelectorAll('#operator-ab :is(button,select,output)')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width===0||r.left<0||r.right>innerWidth;
      }).map(el=>el.dataset.ab));
      assert.deepEqual(clipped,[],'Controls out of bounds at '+width+'px: '+clipped);
      if(width===390)await snap('phone');
    }
    await page.keyboard.press('F8');
    await page.waitForFunction(f=>__G.scene.getObjectByName('Operator clip preview').userData.frame!==f,held.frame);
    const end=await state();
    assert.equal(end.tick,start.tick);assert.equal(end.weapon,start.weapon);
    assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
    assert.deepEqual(failures,[]);
    console.log(density+'× matched',checks,'cells across D4/D8 at',normal.toFixed(1),slow.toFixed(1),'ticks/s');
  }catch(error){
    await snap('error');
    console.error(await page.locator('#operator-ab').allTextContents(),failures);
    throw error;
  }finally{await page.close()}
}
module.exports=check;
module.exports.checkCycle=checkCycle;
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{for(const detail of [false,true])await check(browser,detail)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
