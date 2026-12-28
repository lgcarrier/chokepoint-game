'use strict';
// Run against a local package with node tests/beton-play.cjs [A B rescue watch breach].
// Use the regular launcher, title screen, shop, WASD, arrows and E. The QA
// clock advances both players and both residents at 60 Hz with sparse draws.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/beton/play';

const west=[[45.7,90],[45.7,83.5],[22,83.5],[22,62.5],[18,62.5],[18,41],[32.25,41],[32.25,33.5],[22,34]];
const east=[[50,72],[67,72],[74,72],[78,72.7],[78,61.5],[82,61.5],[82,51.5],[78,51.5],[78,39],[80.2,37.7],[80.2,36]];
const bar=[[80.2,33],[78,32],[78,25.3]];
const livingRoom=[...bar,[75,25.3],[75,30]];
const loft=[[86,38],[86,25],[83,24]];
const bridge=[[52,40],[52,53.4],[48,53.4],[48,50],[48,53.4],[52,53.4],[52,40],[39,40]];
const evac=[...east,...bar,[76,25.3]];
const runs={
  A:{variant:'defusal',team:'MRC',seed:18,weather:'clear',route:west,plant:'A'},
  B:{variant:'defusal',team:'MRC',seed:10,weather:'rainstorm',hour:14,route:[...east,...livingRoom],plant:'B'},
  rescue:{variant:'hostage',team:'OPS',seed:10,weather:'winter',hour:6,route:evac,locale:'fr-CA'},
  watch:{variant:'beton_skybridge_watch',team:'OPS',seed:18,weather:'snowstorm',hour:22,route:bridge},
  breach:{variant:'beton_garage_breach',team:'MRC',seed:15,weather:'rainstorm',hour:18,plant:'B',
    route:[...east,...loft,...loft.toReversed().slice(1),[80.2,36],...livingRoom]},
};

function checkLink(href,{variant,weather,hour}){
  const q=new URL(href).searchParams;
  assert.equal(q.get('map'),'beton');
  assert.equal(q.get('variant'),variant);
  assert.equal(q.get('layer'),weather==='clear'?null:weather);
  assert.equal(q.get('hour'),hour==null?null:String(hour));
}
async function select(page,profile){
  await page.goto(new URL('#all',base).href);
  await page.click('#maps [data-map="beton"]');
  const field=name=>page.locator('#map-dialog [data-'+name+'-for="beton"]');
  assert.deepEqual(await field('weather').locator('option').allTextContents(),profile.locale==='fr-CA'
    ?['Temps clair','Pluie d’orage','Hiver · Neige légère','Tempête de neige']
    :['Clear skies','Rainstorm','Winter · Light snow','Snowstorm']);
  assert.equal(await field('weather').inputValue(),'clear');
  assert.equal(await field('time').inputValue(),'default');
  const values=f=>field(f).locator('option').evaluateAll(list=>list.map(o=>o.value));
  assert.deepEqual(await values('time'),['default','dawn','midday','dusk','night','custom']);
  assert.deepEqual(await values('hour'),Array.from({length:24},(_,i)=>String(i)));
  await field('weather').selectOption(profile.weather);
  const preset={6:'dawn',18:'dusk',22:'night'}[profile.hour];
  if(profile.hour!=null){
    await field('time').selectOption(preset||'custom');
    if(!preset)await field('hour').selectOption(String(profile.hour));
  }
  const links=await page.locator('#map-activities a').evaluateAll(list=>
    Object.fromEntries(list.map(a=>[a.dataset.variant,a.href])));
  assert.equal(Object.keys(links).length,4);
  for(const {variant} of Object.values(runs))checkLink(links[variant],{...profile,variant});
  if(profile.hour===14){
    await page.setViewportSize({width:1280,height:925});
    await page.locator('#map-photo').evaluate(image=>image.decode());
    await page.screenshot({path:out+'/selector.jpg'});
    await page.setViewportSize({width:1152,height:648});
  }
  return new URL(links[profile.variant]);
}

async function inspectWeather(page,profile,report){
  Object.assign(report,await page.evaluate(()=>{
    const {level,matchRounds}=__G;
    const samples={garden:[22,9.18,34],quay:[50,1.68,91],court:[48,5.18,50],
      bridge:[48,9.18,40],underpass:[48,5.18,40],garage:[50,-1.82,72],
      duplex:[75,9.18,30],loft:[82,12.68,24]};
    const shelter={};
    for(const [zone,[x,y,z]] of Object.entries(samples)){
      const p={x,y,z};
      shelter[zone]={rain:level.weather.wetnessAt(p)>0,snow:level.weather.snowAt(p)};
    }
    return {build:CPGameplayBuild,variant:__CHOKEPOINT_MAP.variant,players:matchRounds.state.players.length,
      weather:level.diagnostics().weather,shelter};
  }));
  assert.equal(report.variant,profile.variant);
  assert.equal(report.players,2);
  assert.equal(report.weather.weather,profile.weather);
  assert.equal(report.weather.hour,profile.hour??null);
  const rain=profile.weather==='rainstorm',snow=['winter','snowstorm'].includes(profile.weather);
  assert.equal(report.weather.rainInstances>0,rain);
  assert.equal(report.weather.snowInstances>0,snow);
  for(const [zone,exposure] of Object.entries(report.shelter)){
    const open=['garden','quay','court'].includes(zone);
    assert.deepEqual(exposure,{rain:open&&rain,snow:open&&snow},zone+' precipitation');
  }
}

async function play(browser,target){
  const profile=runs[target],{team,variant,seed}=profile,solo=variant.startsWith('beton_');
  const page=await browser.newPage({viewport:{width:1152,height:648},locale:profile.locale||'en-CA',reducedMotion:'no-preference'});
  page.setDefaultTimeout(60000);
  const trace=[],errors=[],held=new Set(),report={target,trace,errors};
  let state;
  page.on('pageerror',e=>errors.push(e.message));
  // Report incomplete artwork on unrelated cards separately from any
  // errors on this map, its own poster, or the shared launcher.
  const missing=new Set();
  page.on('response',r=>{
    if(r.status()===404&&/\/vintage-maps\/(?:ferry|sugar-shack)\.jpg$/.test(r.url())){
      missing.add(r.url());
      return;
    }
    if(r.status()>=400)errors.push(r.status()+' '+r.url());
  });
  page.on('console',m=>{
    if(m.type()==='error'&&!missing.has(m.location().url))errors.push(m.text().slice(0,500));
  });
  const shot=suffix=>page.screenshot({path:out+'/'+target+'-'+suffix+'.jpg'});
  async function keys(next=[]){
    for(const key of held)if(!next.includes(key)){await page.keyboard.up(key);held.delete(key);}
    for(const key of next)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
  }
  async function tick(count,draw=false){
    state=await page.evaluate(({count,draw})=>{
      const {matchRounds:r,matchQA:q,player}=__G,s=r.state,phase=s.phase;
      try{
        for(let i=0;i<count&&s.phase===phase;i++){
          q.skipRender=!draw||i<count-1;
          q.step(1/60);
        }
      }finally{q.skipRender=false;}
      const {x,y,z}=player.pos,o=s.objective;
      return {x,y,z,yaw:player.yaw,hp:r.human.health,team:r.human.team,money:r.human.money,armor:r.human.armor,
        canBuy:r.canBuy,sites:r.siteNames,time:s.roundElapsed,phase:s.phase,reason:s.reason,winner:s.winner,round:s.round,
        enemy:s.players.find(p=>p.team!==r.human.team)?.position,
        carrier:o.carrier,site:o.site,placement:o.placement,planted:o.planted,
        residents:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors||{}).filter(Boolean)]};
    },{count,draw});
    assert.deepEqual(state.errors,[]);
  }
  async function follow(route){
    for(const [x,z] of route){
      const limit=60*(3+Math.hypot(x-state.x,z-state.z)/3);
      for(let t=0;Math.hypot(state.x-x,state.z-z)>.41;t+=4){
        if(state.reason==='hostages rescued')return keys();
        assert(state.hp>0&&state.phase==='live','Round ended approaching '+[x,z]);
        assert(t<limit,'Stalled approaching '+[x,z]);
        // Select the closest of eight WASD directions in the current view.
        const dx=x-state.x,dz=z-state.z,c=Math.cos(state.yaw),s=Math.sin(state.yaw);
        const side=dx*c-dz*s,ahead=-dx*s-dz*c,turn=Math.atan2(side,ahead);
        const cut=Math.max(Math.abs(side),Math.abs(ahead))*Math.tan(Math.PI/8);
        const next=target==='rescue'&&state.z<45?['Shift']:[];
        if(Math.abs(side)>cut)next.push(side>0?'d':'a');
        if(Math.abs(ahead)>cut)next.push(ahead>0?'w':'s');
        if(Math.abs(turn)>.17)next.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(next);await tick(4);
      }
      const {x:X,y,z:Z,hp,time}=state;
      trace.push({via:[x,z],feet:[X,y,Z],hp,time});
      if(process.env.VERBOSE)console.log(trace.at(-1),state.enemy);
    }
    await keys();await tick(12,true);
  }
  async function recruit(index){
    const {x,z}=state.residents[index].pos;
    await follow([[x,z+1.4]]);
    for(let i=0;i<40;i++){
      const a=state.yaw-Math.atan2(state.x-x,state.z-z);
      const turn=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(turn)<.16)break;
      await keys([turn>0?'ArrowRight':'ArrowLeft']);await tick(4);
    }
    await keys(['e']);await tick(42,true);await keys();
    assert.equal(state.residents[index].leader,'human');
  }
  try{
    const url=await select(page,profile);
    for(const [name,value] of Object.entries({seed,ops:1,mrc:1,bots:'tactical',policy:'scripted',
        q:'low',dynres:0,manual:1,dbg:1}))url.searchParams.set(name,value);
    report.url=url.href;
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    if(solo)assert.deepEqual(await page.locator('.m-title [data-team]').evaluateAll(list=>
      list.map(el=>el.dataset.team).filter(id=>id!=='spectator')),[team]);
    else await page.click('.m-title [data-team="'+team+'"]');
    const log=await page.evaluateHandle(()=>{
      const events=[];
      __G.events.on('match:roundEvent',({type,id,time,player,site,reason})=>{
        if(['live','planted','defused','roundEnd','hostageFollow','hostageRescued'].includes(type))
          events.push({type,id,time,player,site,reason});
      });
      return events;
    });
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
    await inspectWeather(page,profile,report);
    await tick(1,true);
    report.start=state;
    assert.equal(state.team,team);
    assert(state.canBuy);
    if(target!=='rescue')assert.equal(state.sites,target==='breach'?'B':'A + B');
    const spawn=target==='watch'?[50,7.5,40]:[50,0,90];
    assert(Math.hypot(state.x-spawn[0],state.y-spawn[1],state.z-spawn[2])<.15);
    await page.keyboard.press('b');await page.locator('.cp-match-shop').waitFor({timeout:5000});
    await page.keyboard.press('8');await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100,null,{timeout:5000});
    await page.keyboard.press('b');await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife',null,{timeout:5000});
    await tick(480);
    assert.equal(state.phase,'live');assert.equal(state.armor,100);assert(state.money<report.start.money);
    if(team==='MRC')assert.equal(state.carrier,'human');
    await follow(profile.route);
    assert(Math.abs(state.y-7.5)<.1);
    const visited=y=>trace.some(p=>Math.abs(p.feet[1]-y)<.1);
    assert(visited(3.5));
    if(!['watch','A'].includes(target))assert(visited(-3.5));
    if(target==='breach')assert(visited(11));
    if(target==='rescue'){
      assert.equal(state.residents.length,2);
      await recruit(1);await recruit(0);
      await shot('escort');
      await follow([...evac.toReversed(),[50,93]]);
      for(let i=0;i<60&&state.phase==='live';i++)await tick(60);
      assert(state.residents.every(p=>p.rescued));
      assert.equal(state.reason,'hostages rescued');assert.equal(state.winner,'OPS');
    }else if(profile.plant){
      assert(!state.canBuy&&!state.planted);
      await page.keyboard.press('5');
      await page.waitForFunction(()=>__G.cpEquipment.active==='c4'&&!__G.cpEquipment.busy,null,{timeout:5000});
      await tick(24);await keys(['e']);await tick(260);await keys();
      assert.equal(state.site,profile.plant);
      assert(state.planted&&Math.abs(state.placement.position.y-7.5)<.05);
      await tick(1,true);
      report.plant=state;
      await shot('plant');
      for(let i=0;i<44&&state.phase==='planted';i++)await tick(60,i%6===0);
      assert(['bomb defused','bomb exploded'].includes(state.reason));
    }else{
      await shot('bridge');
      for(let i=0;i<160&&state.phase!=='roundEnd';i++)await tick(60,i%8===0);
      assert(['MRC','OPS'].includes(state.winner));
    }
    report.result=state;report.events=await log.jsonValue();
    if(target==='rescue')for(const type of ['hostageFollow','hostageRescued'])
      assert.equal(report.events.filter(e=>e.player==='human'&&e.type===type).length,2);
    if(profile.plant)assert(report.events.some(e=>e.type==='planted'&&e.player==='human'&&e.site===profile.plant));
    assert.equal(state.phase,'roundEnd');
    await tick(330,true);
    assert.equal(state.phase,solo?'matchEnd':'freeze');
    if(!solo){
      assert(state.round===2&&state.hp>0&&state.canBuy&&!state.planted);
      if(target==='rescue')assert(state.residents.every(p=>!p.leader&&!p.rescued));
    }
    report.next=state;
    await page.goto(new URL('#modes',base).href);
    const replay=page.locator('#replay');
    await replay.waitFor({timeout:5000});
    report.replay=await replay.evaluate(a=>a.href);
    checkLink(report.replay,profile);
    assert.deepEqual(errors,[]);
    console.log(report.build,target,report.result.reason,report.result.time.toFixed(2));
  }catch(error){
    report.failure=error.message;report.last=state;
    if(state)await tick(1,true).catch(()=>{});
    await shot('failure').catch(()=>{});
    console.error(target,state,errors);
    throw error;
  }finally{
    if(missing.size)report.otherMissingPosters=[...missing];
    await fs.writeFile(out+'/'+target+(report.failure?'-failed-'+Date.now():'')+'.json',JSON.stringify(report,null,2));
    await page.close();
  }
}

(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    for(const target of process.argv.length>2?process.argv.slice(2):Object.keys(runs)){
      assert(Object.hasOwn(runs,target),target);
      try{await play(browser,target);}catch(error){console.error(target,error);process.exitCode=1;}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
