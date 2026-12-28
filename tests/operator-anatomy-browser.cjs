// Run against npm run compare:operators:plus. Add --motion for the next pair.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const root=process.env.CHOKEPOINT_PLUS_URL||'http://127.0.0.1:8774/';
const motion=process.argv.includes('--motion'),study=motion?'motion':'anatomy';
const versions=motion?['cppp','cpppp']:['cpp','cppp'];
const out='output/playwright/operator-'+study+'/';
mkdirSync(out,{recursive:true});

async function inspector(page){
  const sel=name=>page.locator('#anatomy-'+name);
  const ready=async()=>{
    await page.locator('#anatomy[open][aria-busy=false]').waitFor();
    assert(await sel('status').isHidden(),await sel('status').textContent());
  };
  const pick=async(name,value)=>{await sel(name).selectOption(value);await ready()};
  await page.goto(root+'operator-inspector.html?'+study+'=1&operator=cold_front&item=unarmed&action=idle&direction=0&frame=1');
  await ready();
  for(const skin of ['cold_front','gi_7']){
    await pick('operator',skin);
    assert.equal(await sel('item').locator('option').count(),40);
    const widths=await page.evaluate(keys=>keys.map(key=>{
      const c=document.querySelector('#anatomy-stage canvas[data-version="'+key+'"]'),ctx=c.getContext('2d');
      let span=0;
      for(let y=84;y<96;y++){
        const row=ctx.getImageData(0,y,c.width,1).data;
        const covered=(_,i)=>i%4===3&&row[i]>=118;
        span+=(row.findLastIndex(covered)-row.findIndex(covered))/4+1;
      }
      return span/12;
    }),versions);
    if(motion){
      assert(widths[0]>80&&Math.abs(widths[1]-widths[0])<1,'Retain C+++ shoulders '+widths);
      await pick('action','run');
      await sel('next').click();
      const metrics=await page.evaluate(()=>Array.from(document.querySelectorAll('#anatomy-stage canvas'),c=>{
        const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return Math.floor(data.findIndex((a,i)=>i%4===3&&a>=118)/(4*c.width));
      }));
      assert(metrics[1]>metrics[0],'Running impact should load the torso '+metrics);
      await page.screenshot({path:out+skin+'-run.png'});
      await pick('action','idle');
    }else assert(widths[1]>widths[0]+9,'Both panels must draw the right body '+widths);
    console.log(skin,'upper band',widths);
    await page.screenshot({path:out+skin+'-inspector.png'});
  }
  await pick('item','kestrel_m4_suppressed');
  if(motion){
    await pick('action','jump');
    await pick('direction','1');
    await sel('next').click();
    for(const mode of ['anatomy','motion']){
      await page.locator('#anatomy [data-study="'+mode+'"]').click();
      await ready();
      assert.equal(await sel('scrub').inputValue(),'2');
      assert.equal(await sel('action').inputValue(),'jump');
    }
    await page.screenshot({path:out+'jump.png'});
  }
  await pick('action','crouchWalkReload');
  await pick('direction','6');
  for(const view of ['top','bottom','level'])await pick('elevation',view);
  await pick('item','arden_saw249');
  await pick('action','crouchWalk');
  await pick('direction','2');
  await sel('next').click();
  const url=new URL(await sel('game').evaluate(a=>a.href));
  assert.equal(url.searchParams.get(study),'1');
  assert.deepEqual(['operator','item','clip','dir','frame'].map(k=>url.searchParams.get(k)),
    ['gi_7','arden_saw249','crouchWalk','2','2']);
  await page.screenshot({path:out+'support-inspector.png'});
  await sel('toggle').click();
  await page.waitForFunction(()=>document.querySelector('#anatomy-scrub').value!=='2');
  await sel('toggle').click();
  url.searchParams.set('noaudio','1');
  return url.href;
}

async function compare(page,url){
  const button=id=>page.locator('[data-ab="'+id+'"]');
  const select=(id,name)=>button(id).selectOption(name);
  const wait=expected=>page.waitForFunction(([expected,versions])=>{
    const scene=window.__G?.scene;
    const a=scene?.getObjectByName('Operator clip preview'),b=scene?.getObjectByName('Operator clip candidate');
    if(!a?.visible||!b?.visible||a.userData.loading||b.userData.loading)return false;
    const av=a.userData,bv=b.userData;
    return av.art===versions[0]&&bv.art===versions[1]&&a.position.equals(b.position)&&a.quaternion.equals(b.quaternion)
      &&a.scale.equals(b.scale)&&a.material.color.equals(b.material.color)
      &&['clip','item','frame','skin','direction','elevation'].every(k=>av[k]===bv[k])
      &&Object.entries(expected).every(([key,value])=>av[key]===value)
      &&[a,b].every(m=>m.material.map.userData.sourceURL?.includes('/__'+m.userData.art+'/roster/'+av.skin+'-'+av.item));
  },[expected,versions]);
  const snap=name=>page.screenshot({path:out+name+'.png'});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#boot').waitFor({state:'hidden'});
  await wait({skin:'gi_7',clip:'crouchWalk',direction:2,item:'arden_saw249',frame:1});
  assert.equal(await button('gear').locator('option:enabled').count(),40);
  await snap('support-game');
  const tick=await page.evaluate(()=>__spectator.state().tick);
  for(let d=0;d<8;d++){
    await page.evaluate(d=>__spectator.setPose({orbitYaw:(d-4)*Math.PI/4}),d);
    await button('step').click();
    await wait({direction:d,frame:(d+2)%8});
  }
  for(const elevation of ['top','bottom','level']){
    await select('elevation',elevation);
    await wait({elevation});
  }
  await select('gear','unarmed');
  await select('pose','idle');
  await page.evaluate(()=>__spectator.setPose({orbitYaw:-Math.PI}));
  await wait({skin:'gi_7',clip:'idle',item:'unarmed',direction:0});
  await page.keyboard.press('F8');
  await page.waitForFunction(()=>document.querySelector('[data-ab=clock]').textContent.includes('Play'));
  await snap('gi_7-game');
  await select('operator','cold_front');
  await wait({skin:'cold_front',direction:0});
  await snap('cold_front-game');
  for(const mode of [...versions,'both']){
    await button(mode).click();
    await page.waitForFunction(([mode,versions])=>{
      const see=name=>__G.scene.getObjectByName('Operator clip '+name).visible;
      return see('preview')===(mode!==versions[1])&&see('candidate')===(mode!==versions[0]);
    },[mode,versions]);
  }
  await select('gear','kestrel_m4_suppressed');
  for(const clip of ['walk','run','crouchWalk','jump','crouchJump','crouchWalkReload','death']){
    await select('pose',clip);await wait({clip,item:clip==='death'?'unarmed':'kestrel_m4_suppressed'});
    if(clip==='run')await snap('run-game');
  }
  // The unarmed fall intentionally hides the loadout selector.
  await select('pose','walk');
  await select('gear','ballistic_shield_falcon_50');
  await select('pose','raisedWalk');
  await wait({clip:'raisedWalk',item:'ballistic_shield_falcon_50'});
  if(motion){
    const shield='ballistic_shield_rh_45_covert_suppressed';
    await select('gear',shield);
    for(const clip of ['walkHit','runReload']){
      await select('pose',clip);await wait({clip,item:shield});
    }
    await snap('shield-reload');
  }
  await select('pose','walk');
  await select('gear','moretti_twin_40');
  await wait({clip:'walk',item:'moretti_twin_40'});
  assert.equal(tick,await page.evaluate(()=>__spectator.state().tick));
  for(const width of [320,390,720,1050,1280]){
    await page.setViewportSize({width,height:800});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#operator-ab :is(button,select,output)')].filter(el=>{
      if(el.hidden)return false;
      const r=el.getBoundingClientRect();
      return !r.width||r.left<0||r.right>innerWidth||document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==el;
    }).map(el=>el.dataset.ab));
    assert.deepEqual(overflow,[],'Clipped controls at '+width+' '+overflow);
  }
  assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
  console.log('Matched game views, frame handoff, eight directions, vertical views, animation and controls passed.');
}

async function live(page,skin){
  await page.goto(root+'match?art='+versions[1]+'&operator='+skin+'&noaudio=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(s=>window.__ready&&window.__G?.spectator?.target?.skin===s,skin);
  const tick=await page.evaluate(()=>__spectator.state().tick);
  await page.waitForFunction(([s,t,art])=>{
    const id=__G.spectator.target.id;
    const actor=__G.scene.getObjectByName('Vintage operators').children.find(a=>a.userData.actorId===id);
    return __spectator.state().tick>t+12&&actor?.visible&&actor.material.map.userData.sourceURL?.includes('/__'+art+'/roster/'+s+'-');
  },[skin,tick,versions[1]]);
  assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
  await page.screenshot({path:out+skin+'-live.jpg',quality:94});
  console.log('Live match',skin);
}

async function player(page){
  await page.goto(root+'play?art='+versions[1]+'&noaudio=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ready||window.__fatal);
  await page.locator('#boot').waitFor({state:'hidden'});
  await page.click('[data-s=title] [data-act=deploy]');
  await page.waitForFunction(art=>__G.matchRounds.human?.alive&&!__G.inventory.state().busy&&
    __G.scene.getObjectByName('Vintage operators').children.some(n=>
      n.userData.skin==='cold_front'&&n.material.map.userData.sourceURL?.includes('/__'+art+'/roster/cold_front-')),versions[1]);
  assert.equal(await page.locator('#operator-ab').count(),0);
  assert.deepEqual(await page.evaluate(()=>__G.matchRounds.diagnostics().actors.errors),[]);
  console.log('First-person deployment passed.');
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.setDefaultTimeout(18000);
  try{
    const url=await inspector(page);
    await compare(page,url);
    for(const skin of ['cold_front','gi_7'])await live(page,skin);
    await player(page);
    assert.deepEqual(errors,[]);
  }catch(error){
    await page.screenshot({path:out+'failure.png'});
    console.log(page.url(),errors);throw error;
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
