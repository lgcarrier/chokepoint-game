// Run against npm run compare:operators:d. The live fixture is scoped to one
// browser page. It never registers a painting or alters the game files.
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium}=require('playwright');
const origin=process.env.CHOKEPOINT_D_URL || 'http://127.0.0.1:8772/';
const out='output/playwright/operator-roster/';
mkdirSync(out,{recursive:true});

async function run(browser) {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const failures=[],requests=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>failures.push(e.message));
  page.on('request',r=>{if(r.url().includes('/__d8/')&&r.url().endsWith('.png'))requests.push(r.url())});
  page.on('response',r=>{if(r.status()>=400)failures.push(r.url())});
  const get=name=>page.locator('[data-ab="'+name+'"]');
  const snap=name=>page.screenshot({path:out+name+'.jpg',quality:93});
  async function visit(query,play=false){
    requests.length=0;
    await page.goto(new URL((play?'play':'')+'?roster=1&noaudio=1&'+query,origin).href,{waitUntil:'domcontentloaded'});
    await page.locator('#boot').waitFor({state:'hidden'});
    if(play)await page.click('[data-s=title] [data-act=deploy]');
    await get('d8').waitFor();
  }
  const wait=(state,tick)=>page.waitForFunction(({state,tick})=>{
    const active=__G.matchRounds.diagnostics().actors.roster?.focus;
    return active?.state===state&&(!tick||active.tick===tick);
  },{state,tick});
  const sample=()=>page.evaluate(()=>{
    const {actors}=__G.matchRounds.diagnostics();
    const layers=__G.scene.getObjectByName('D8 roster').children.filter(node=>node.visible);
    const players=__G.matchRounds.state.players.map(p=>[p.id,p.position,p.weapon,p.skin]);
    return {...actors.roster,players,tick:__spectator.state().tick,
      origins:layers.map(mesh=>mesh.position.y-mesh.userData.lift-players.find(([id])=>id===mesh.userData.actorId)[1].y),
      sources:layers.map(mesh=>mesh.material.map.userData.sourceURL),
      scales:layers.map(mesh=>mesh.scale.toArray()),errors:actors.errors};
  });
  try{
    const key='skin=cold_front&item=moretti_twin_40&clip=crouchWalk&dir=1&tick=2';
    await visit(key);
    await wait('D8',2);
    const first=await sample();
    assert.deepEqual(first.scales,[[3.375,2.25,1]]);
    assert.deepEqual(first.sources,['/__d8/detail/cold_front/moretti_twin_40/crouchWalk/level/1/2.png']);
    await snap('approved');
    await page.keyboard.press('F7');
    await wait('native',2);
    assert.match((await sample()).sources[0],/cold_front-moretti_twin_40/);
    await page.keyboard.press('F7');
    await wait('D8',2);
    let release;
    const blocked=new Promise(resolve=>{release=resolve});
    await page.route('**/__d8/**/level/1/3.png',async route=>{await blocked;await route.continue()});
    await get('step').click();
    await wait('loading',3);
    assert.match((await sample()).sources[0],/cold_front-moretti_twin_40/);
    await get('step').click();
    await wait('D8',4);
    release();
    await page.waitForTimeout(200);
    const later=await sample();
    assert.equal(later.focus.tick,4);
    assert.match(later.sources[0],/level\/1\/4\.png$/);
    assert.equal(later.tick,first.tick);
    assert.deepEqual(later.players,first.players);
    assert.equal(requests.length,3,'Unexpected repeated painting requests');
    // Exercise a compensated crop even if all currently available poses
    // fit the nominal 384 × 256 cell. The pole key always uses direction 0.
    await page.route('**/__d8/catalog.json',async route=>{
      const response=await route.fetch(),data=await response.json();
      const record=data.items.find(x=>x.skin==='cold_front'&&x.item==='moretti_twin_40');
      record.zoom={'crouchWalk/bottom/0/2':1.125};
      await route.fulfill({response,json:data});
    },{times:1});
    await visit(key+'&elevation=bottom&detail=0');
    await wait('D8',2);
    const bottom=await sample();
    assert.match(bottom.sources[0],/frames\/.*\/bottom\/0\/2\.png$/);
    assert.equal(bottom.focus.direction,1);
    assert.deepEqual(bottom.scales,[[3.375*1.125,2.25*1.125,1]]);
    assert(Math.abs(bottom.origins[0]-.63)<1e-5);
    await get('native').click();
    await wait('native',2);
    assert.deepEqual((await sample()).scales,[[3.375,2.25,1]]);
    await get('d8').click();
    await wait('D8',2);
    await page.evaluate(()=>__spectator.setPose({orbitYaw:Math.PI/2}));
    await page.waitForFunction(()=>__G.matchRounds.diagnostics().actors.roster.focus.direction===6);
    assert.equal(requests.length,1,'A pole should rotate the same painting');
    await visit('skin=gi_7&item=kestrel_m4_suppressed&clip=runReload&dir=3&tick=22&elevation=above');
    await wait('missing',22);
    await page.waitForTimeout(200);
    assert.equal(requests.length,0);
    assert.match((await sample()).sources[0],/gi_7-kestrel_m4_suppressed/);
    await snap('missing');
    await get('target').click();
    await page.waitForFunction(()=>__G.matchRounds.diagnostics().actors.roster.total>1);
    assert.equal((await sample()).total,10);
    // Additional approved sheets are local art. Exercise deterministic
    // examples when present without assuming every checkout has the set.
    const {items}=await (await page.request.get(new URL('/__d8/catalog.json',origin).href)).json();
    const extra=[
      ['cold_front','unarmed','death','level',2,4],
      ['sonder_9','ballistic_shield_falcon_50','raisedWalk','level',1,5],
      ['jackal_crew','combat_knife','jump','level',2,3],
      ['gi_7','kestrel_m4','walk','level',2,2],
      ['c_squadron','defusal_kit','objectiveStanding','level',1,1],
      ['navtac','apex_338','crouchWalk','above',2,3],
      ['red_cell','unarmed','crouchJump','level',2,2],
      ['free_rifles','kz_47','run','level',2,3]
    ];
    for(const [skin,item,clip,elevation,dir,tick] of extra){
      const id=[clip,elevation,dir,tick].join('/');
      if(!items.find(x=>x.skin===skin&&x.item===item)?.ready.includes(id)){
        console.log('No approved sheet for',skin,item,id);continue;
      }
      await visit(new URLSearchParams({skin,item,clip,elevation,dir,tick}));
      await wait('D8',tick);
      const shot=await sample();
      assert.deepEqual(shot.focus,{skin,item,clip,elevation,direction:dir,tick,state:'D8'});
      assert.deepEqual(shot.sources,['/__d8/detail/'+skin+'/'+item+'/'+id+'.png']);
      const zoom=items.find(x=>x.skin===skin&&x.item===item).zoom?.[id]||1;
      assert.deepEqual(shot.scales,[[3.375*zoom,2.25*zoom,1]]);
      await snap(skin+'-'+clip);
      await page.keyboard.press('F7');
      await wait('native',tick);
      assert.equal((await sample()).tick,shot.tick);
      await page.keyboard.press('F7');
      await wait('D8',tick);
      assert.equal(requests.length,1);
      console.log('Verified',skin,item,id);
    }
    // Only the current Cold Front pose in the frozen match is registered in
    // this isolated fixture. Other views must fall back with no pending art.
    const fixture='/__d8/detail/cold_front/volk_9x19/walk/level/7/2.png';
    await page.route('**/__d8/catalog.json',async route=>{
      const response=await route.fetch(),data=await response.json();
      for(const item of data.items)item.ready=item.skin==='cold_front'&&item.item==='volk_9x19'?['walk/level/7/2']:[];
      data.items.find(x=>x.skin==='cold_front'&&x.item==='volk_9x19').zoom={'walk/level/7/2':1.125};
      await route.fulfill({response,json:data});
    });
    await page.route('**'+fixture,route=>route.fulfill({path:'output/whole-operators/d8/detail/moretti_twin_40/7-2.png'}));
    await visit('');
    await wait('D8',2);
    const live=await sample();
    assert.equal(live.total,10);assert.equal(live.painted,1);
    assert.deepEqual(live.sources,[fixture]);
    assert.deepEqual(live.scales,[[3.375*1.125,2.25*1.125,1]]);
    assert(Math.abs(live.origins[0]-(.92-.5)*2.25*1.125)<1e-5);
    await page.evaluate(()=>__spectator.setPose({orbitYaw:0}));
    await wait('missing',2);
    assert.deepEqual((await sample()).sources,[]);
    await page.evaluate(()=>__spectator.setPose({orbitYaw:2.6}));
    await wait('D8',2);
    assert.equal(requests.length,1);
    await page.keyboard.press('F8');
    await page.waitForFunction(t=>__spectator.state().tick>t+6,live.tick);
    assert.deepEqual((await sample()).errors,[]);
    await page.unrouteAll({behavior:'wait'});
    await visit('',true);
    await page.waitForFunction(()=>__G.matchRounds.human?.alive);
    await page.keyboard.press('F8');
    await page.waitForFunction(()=>__G.matchQA.manual);
    const player=await sample();
    await page.keyboard.press('F7');
    await page.waitForFunction(()=>!__G.matchRounds.diagnostics().actors.roster.candidate);
    const prior=await sample();
    assert.equal(prior.tick,player.tick);assert.deepEqual(prior.players,player.players);
    assert.deepEqual(prior.sources,[]);assert.deepEqual(prior.errors,[]);
    assert.deepEqual(failures,[]);
    console.log('D8 pose links, delayed responses, cache, fallback, poles, live spectator and playable comparison passed.');
  }catch(error){
    await snap('error');
    console.error(await page.locator('#operator-ab').allTextContents(),failures,requests);
    throw error;
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{await run(browser)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
