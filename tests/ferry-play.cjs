'use strict';
// Run against the packaged local game. Optional filters: A B rescue watch breach bots.
// Browser key events drive the usual controller, shop, C4 and hostage prompts.
// Both teams and followers tick on the 60 Hz QA clock with sparse rendering.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
const out=process.env.CHOKEPOINT_SHOTS||'output/ferry/play';

function watchErrors(page,errors){
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500));});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
}

const stern=[[20,32.9],[27,35],[30.7,35.3]];
const garage=[...stern,[37.2,35.51],[40.1,35.43],[43,35.04],[46.8,35],[51.5,35.16],
  [53.9,35.5],[56,35.1],[63.5,35.25],[72.5,34.2],[72.5,27.4]];
const below=[...stern,[30.7,31.4],[44,31.4],[53,30],[53,21.4],[60,21.4],[74.8,21.4],[75.6,27.2]];
const runs={
  A:{variant:'defusal',team:'MRC',seed:4,layer:'coastal-wind',
    route:[[25.6,21],[25.6,10.3],[12,10.3],[12,14.2],[29,14.2],[29,10],[40.7,10],[40.7,15.8],[45,17]]},
  B:{variant:'defusal',team:'MRC',seed:5,layer:'rainstorm',hour:14,route:[...garage,[77,27]]},
  rescue:{variant:'hostage',team:'OPS',seed:18,layer:'winter',hour:6,route:below},
  watch:{variant:'ferry_bridge_watch',team:'OPS',seed:19,layer:'snowstorm',hour:22,
    route:[[80,30.6],[75,33.8],[62,33.8],[62,37.2],[65,37.2],[79,37.2],[79,27],[75.5,25.9],[75.5,21.4]]},
  breach:{variant:'ferry_stern_breach',team:'MRC',seed:12,layer:'rainstorm',hour:18,
    route:[...below.slice(0,-1),[75,23.8],[80,26.5]]}
};

function checkLink(href,{variant,layer,hour}){
  const q=new URL(href).searchParams;
  assert.equal(q.get('map'),'ferry');
  assert.equal(q.get('variant'),variant);
  assert.equal(q.get('layer'),layer);
  assert.equal(q.get('hour'),hour==null?null:String(hour));
}

async function select(page,profile){
  await page.goto(new URL('#all',base).href);
  await page.click('#maps [data-map="ferry"]');
  const field=id=>page.locator('#map-dialog [data-'+id+'-for="ferry"]');
  assert.equal(await field('weather').inputValue(),'coastal-wind');
  assert.equal(await field('time').inputValue(),'default');
  assert.deepEqual(await field('weather').locator('option').allTextContents(),
    ['Coastal wind','Rainstorm','Winter · Light snow','Snowstorm']);
  assert.equal(await field('hour').locator('option').count(),24);
  const {variant,layer,hour}=profile;
  await field('weather').selectOption(layer);
  if(hour!=null){
    const preset={6:'dawn',18:'dusk',22:'night'}[hour]||'custom';
    await field('time').selectOption(preset);
    if(preset==='custom')await field('hour').selectOption(String(hour));
  }
  const links=await page.locator('#map-activities a').evaluateAll(list=>Object.fromEntries(list.map(a=>[a.dataset.variant,a.href])));
  assert.equal(Object.keys(links).length,4);
  for(const run of Object.values(runs))checkLink(links[run.variant],{variant:run.variant,layer,hour});
  if(layer==='rainstorm'&&hour===14){
    await page.locator('#map-photo').evaluate(img=>img.decode());
    await page.screenshot({path:out+'/selector.jpg'});
  }
  return new URL(links[variant]);
}

async function exercise(browser,target){
  const page=await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA',reducedMotion:'no-preference'});
  page.setDefaultTimeout(90000);
  const profile=runs[target],{variant,team,layer,hour,route}=profile,solo=variant.startsWith('ferry_');
  const errors=[],trace=[],report={target,trace,errors},held=new Set();
  watchErrors(page,errors);
  let state;
  const picture=name=>page.screenshot({path:out+'/'+name+'.jpg'});
  async function keys(list=[]){
    for(const key of held)if(!list.includes(key)){await page.keyboard.up(key);held.delete(key);}
    for(const key of list)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
  }
  async function step(n,draw=false){
    state=await page.evaluate(({n,draw})=>{
      const {matchRounds:r,matchQA:q,player,game,physics,THREE}=window.__G;
      const s=r.state,phase=s.phase;
      try{
        for(let i=0;i<n;i++){
          q.skipRender=!draw||i<n-1;
          q.step(1/60);
          if(s.phase!==phase)break;
        }
      }finally{q.skipRender=false;}
      const {x,y,z}=player.pos,o=s.objective;
      return {x,y,z,yaw:player.yaw,pitch:player.pitch,phase:s.phase,time:s.roundElapsed,game:game.state,round:s.round,
        kills:r.human.kills,ammo:window.__G.weapon.ammo,
        team:r.human.team,hp:r.human.health,armor:r.human.armor,canBuy:r.canBuy,money:r.human.money,sites:r.siteNames,
        carrier:o.carrier,planted:o.planted,site:o.site,placement:o.placement,winner:s.winner,reason:s.reason,
        opponents:s.players.filter(p=>p.team!==r.human.team).map(({position:p,alive})=>({
          ...p,visible:alive&&physics.lineOfSight(player.eye,new THREE.Vector3(p.x,p.y+1.33,p.z))})),
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors||{}).filter(Boolean)]};
    },{n,draw});
    assert.deepEqual(state.errors,[]);
    assert.equal(state.game,'playing');
  }
  async function follow(points){
    for(const [x,z] of points){
      const limit=60*(3+Math.hypot(state.x-x,state.z-z)/3);
      for(let t=0;Math.hypot(state.x-x,state.z-z)>.42;t+=4){
        if(state.reason==='hostages rescued')return keys();
        assert(state.phase==='live'&&state.hp>0,'Round ended before '+[x,z]);
        assert(t<limit,'Stopped before '+[x,z]);
        // Approximate the route vector with an eight-way WASD heading.
        const dx=x-state.x,dz=z-state.z,c=Math.cos(state.yaw),s=Math.sin(state.yaw);
        const u=dx*c-dz*s,v=-dx*s-dz*c,threshold=Math.max(Math.abs(u),Math.abs(v))*Math.tan(Math.PI/8);
        const down=[],turn=Math.atan2(u,v);
        if(Math.abs(u)>threshold)down.push(u>0?'d':'a');
        if(Math.abs(v)>threshold)down.push(v>0?'w':'s');
        if(Math.abs(turn)>.17)down.push(turn>0?'ArrowRight':'ArrowLeft');
        // Approach quietly below the garage. Sprint down the companionway
        // once the crew follows, to break sight with the ramp guard.
        if(state.x>26&&(target==='breach'||target==='rescue'&&!state.hostages.every(h=>h.leader)))down.push('ShiftLeft');
        await keys(down);
        await step(4);
      }
      trace.push({x:state.x,y:state.y,z:state.z,time:state.time,hp:state.hp,opponents:state.opponents});
      if(process.env.VERBOSE)console.log(trace.at(-1));
    }
    await keys();await step(12,true);
  }
  async function escort(){
    assert.equal(state.hostages.length,4);
    for(let j=0;j<4;j++){
      const {x,z}=state.hostages[j].pos;
      await follow([[x,z-1.5]]);
      for(let i=0;i<32;i++){
        const a=state.yaw-Math.atan2(state.x-x,state.z-z);
        const turn=Math.atan2(Math.sin(a),Math.cos(a));
        if(Math.abs(turn)<.17)break;
        await keys([turn>0?'ArrowRight':'ArrowLeft']);await step(4);
      }
      await keys(['e']);await step(43,true);await keys();
      assert.equal(state.hostages[j].leader,'human');
    }
    await picture('escort');
    await follow([...route.toReversed(),[8,28]]);
    for(let i=0;i<60&&state.phase==='live';i++)await step(60);
    assert(state.hostages.every(h=>h.rescued));
    assert.equal(state.reason,'hostages rescued');assert.equal(state.winner,'OPS');
  }
  async function guard(){
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.inventory.active==='rh_sub5'&&!__G.inventory.state().busy,null,{timeout:5000});
    // Face the engine stair, then track only opponents in direct sight.
    // Win or lose, this mission must finish after exactly one round.
    let firing=false;
    for(let i=0;i<540&&state.phase==='live'&&state.hp>0;i++){
      const contact=state.opponents.find(o=>o.visible);
      const {x,y,z}=contact||{x:67,y:-1.75,z:21.4};
      const delta=state.yaw-Math.atan2(state.x-x,state.z-z),turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const pitch=state.pitch-Math.atan2(y-state.y-.28,Math.hypot(state.x-x,state.z-z));
      const down=[];
      if(Math.abs(turn)>.018)down.push(turn>0?'ArrowRight':'ArrowLeft');
      if(Math.abs(pitch)>.011)down.push(pitch>0?'ArrowDown':'ArrowUp');
      const fire=!!contact&&Math.abs(turn)<.06&&Math.abs(pitch)<.042;
      if(fire!==firing){
        if(fire)await page.mouse.down();
        else await page.mouse.up();
        firing=fire;
      }
      await keys(down);await step(down.length?1:contact?4:12,i%40===0);
    }
    if(firing)await page.mouse.up();
    await keys();
    for(let i=0;i<150&&state.phase!=='roundEnd';i++)await step(60);
  }
  async function plant(site=target){
    assert(!state.canBuy&&!state.planted);
    await page.keyboard.press('5');
    await page.waitForFunction(()=>__G.cpEquipment.active==='c4'&&!__G.cpEquipment.busy,null,{timeout:5000});
    await step(24,true);await keys(['e']);
    for(let i=0;i<22&&state.phase==='live';i++)await step(12,i%6===0);
    await keys();
    assert.equal(state.site,site);
    assert(state.planted);
    assert(Math.abs(state.placement.position.y-(site==='A'?3.8:0))<.05);
    report.plant=state;
    await step(1,true);await picture(target+'-plant');
    for(let i=0;i<39&&state.phase==='planted';i++)await step(60,i%6===0);
    assert(['bomb defused','bomb exploded'].includes(state.reason));
  }
  try{
    const url=await select(page,profile);
    const options={seed:profile.seed,ops:1,mrc:1,bots:target==='rescue'?'classic':'tactical',
      policy:'scripted',q:'low',dynres:0,manual:1,dbg:1};
    for(const [id,value] of Object.entries(options))url.searchParams.set(id,value);
    report.url=url.href;
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    if(solo)assert.deepEqual(await page.locator('.m-title [data-team]').evaluateAll(list=>
      list.map(el=>el.dataset.team).filter(id=>id!=='spectator')),[team]);
    else await page.click('.m-title [data-team="'+team+'"]');
    const log=await page.evaluateHandle(()=>{
      const events=[];
      __G.events.on('match:roundEvent',({type,id,time,player,site,winner})=>{
        if(['live','planted','defused','roundEnd','hostageFollow','hostageRescued'].includes(type))
          events.push({type,id,time,player,site,winner});
      });
      return events;
    });
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
    Object.assign(report,await page.evaluate(()=>{
      const {level,matchRounds}=__G;
      const samples=[[8,1.68,28],[78,9.28,21],[46,5.48,18],[77,1.68,27],[53,-1.82,30]];
      return {build:CPGameplayBuild,variant:__CHOKEPOINT_MAP.variant,weather:level.diagnostics().weather,
        players:matchRounds.state.players.length,samples:samples.map(([x,y,z])=>({
          rain:level.wetnessAt({x,y,z})>0,snow:level.weather.snowAt({x,y,z})}))};
    }));
    const rain=layer==='rainstorm',snow=layer==='winter'||layer==='snowstorm';
    assert.equal(report.players,2);assert.equal(report.variant,variant);
    assert.equal(report.weather.weather,layer);assert.equal(report.weather.hour,hour??null);
    assert.equal(report.weather.rainInstances>0,rain);assert.equal(report.weather.snowInstances>0,snow);
    for(const [i,sample] of report.samples.entries())assert.deepEqual(sample,{rain:rain&&i<2,snow:snow&&i<2});
    await step(1,true);
    report.start=state;
    assert.equal(state.team,team);assert(state.canBuy);
    if(target!=='rescue')assert.equal(state.sites,solo?'B':'A + B');
    assert(Math.abs(state.y-(target==='watch'?7.6:0))<.1);
    assert(-Math.sin(state.yaw)*(target==='watch'?-1:1)>.8,'Spawn should face the ship');
    await page.keyboard.press('b');await page.locator('.cp-match-shop').waitFor({timeout:5000});
    await page.keyboard.press('8');await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100,null,{timeout:5000});
    if(target==='watch'){
      await page.keyboard.press('ArrowLeft');await page.keyboard.press('3');
      const smg=page.locator('.cp-match-shop button[data-item="rh_sub5"]');
      await smg.waitFor({timeout:3000});
      await page.keyboard.press(await smg.getAttribute('data-key'));
      await page.waitForFunction(()=>__G.inventory.active==='rh_sub5'&&!__G.inventory.state().busy,null,{timeout:5000});
    }
    await page.keyboard.press('b');await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife',null,{timeout:5000});
    for(let i=0;i<60&&state.phase==='freeze';i++)await step(10);
    assert.equal(state.phase,'live');assert.equal(state.armor,100);assert(state.money<report.start.money);
    if(team==='MRC')assert.equal(state.carrier,'human');
    await follow(route);
    if(target==='rescue')await escort();
    else if(!solo)await plant();
    else{
      assert(trace.some(p=>Math.abs(p.y-(target==='watch'?3.8:-3.5))<.05));
      assert(Math.abs(state.y)<.05);
      if(target==='breach')assert.equal(state.carrier,'human');
      await picture(target);
      if(target==='breach')await plant('B');
      else await guard();
    }
    report.result=state;report.events=await log.jsonValue();
    assert.equal(state.phase,'roundEnd');
    if(solo){
      assert(['OPS','MRC'].includes(state.winner));
      await step(320,true);
      assert.equal(state.phase,'matchEnd');assert.equal(state.round,1);
      report.end=state;
    }else{
      if(target==='rescue'){
        for(const type of ['hostageFollow','hostageRescued'])
          assert.equal(report.events.filter(e=>e.type===type&&e.player==='human').length,4);
      }else assert(report.events.some(e=>e.type==='planted'&&e.player==='human'&&e.site===target));
      await step(320,true);
      assert.equal(state.phase,'freeze');assert.equal(state.round,2);
      assert(state.hp>0&&state.canBuy&&!state.planted);
      if(target==='rescue')assert(state.hostages.every(h=>!h.rescued&&!h.leader));
      report.restart=state;
    }
    await page.goto(new URL('#modes',base).href);
    const replay=page.locator('#replay');
    await replay.waitFor({timeout:5000});
    report.replay=await replay.evaluate(a=>a.href);
    checkLink(report.replay,profile);
    assert.deepEqual(errors,[]);
    const {phase,reason,time}=report.result;
    console.log(report.build,target,reason||phase,time.toFixed(2));
  }catch(error){
    report.failure=error.message;report.last=state;
    await picture(target+'-failed').catch(()=>{});
    throw error;
  }finally{
    const suffix=report.failure?'-failed-'+Date.now():'';
    await fs.writeFile(out+'/'+target+suffix+'.json',JSON.stringify(report,null,2));
    await page.close();
  }
}

// Let a full roster play without a human, using the ordinary spectator path.
// Sample positions separately from objective events to expose stalled routes.
async function spectate(browser){
  const page=await browser.newPage({viewport:{width:960,height:540}});
  page.setDefaultTimeout(90000);
  const errors=[],url=new URL('chokepoint.html',base);
  url.search=new URLSearchParams({map:'ferry',variant:'defusal',seed:18,spectator:1,manual:1,
    dbg:1,cam:'fpv',q:'low',rules:'chokepoint',bots:'tactical',policy:'scripted'});
  watchErrors(page,errors);
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal||window.__spectator?.state().active);
    const report=await page.evaluate(async()=>{
      if(window.__fatal)throw Error(window.__fatal);
      const view=__spectator,r=__G.matchRounds;
      view.manual(true);view.draw();await view.ready();
      const moved=new Set(),rounds=[],roster=view.state().roster,events=[];
      __G.events.on('match:roundEvent',({type,time,player,site,winner})=>{
        if(['live','planted','defused','roundEnd'].includes(type))
          events.push({round:r.state.round,type,time,player,site,winner});
      });
      for(let i=0;i<3;i++){
        const sample={round:r.state.round,opening:[]};
        const start=r.state.players.map(p=>({...p.position}));
        for(let t=0;t<160;t++){
          view.step(60);
          const s=r.state;
          if(s.phase==='live'&&s.roundElapsed<30){
            const bots=r.ai.diagnostics().bots;
            sample.opening.push({time:s.roundElapsed,players:s.players.map(({id,position:{x,y,z},alive},j)=>{
              if(Math.hypot(x-start[j].x,z-start[j].z)>1)moved.add(id);
              return {id,x,y,z,alive,role:bots.find(b=>b.id===id)?.role};
            })});
          }
          if(t%10===0||s.phase==='roundEnd'){
            view.draw();await new Promise(resolve=>setTimeout(resolve,0));
          }
          if(s.phase==='roundEnd'){
            Object.assign(sample,{winner:s.winner,reason:s.reason,elapsed:s.roundElapsed,planted:s.objective.site,
              metrics:r.ai.diagnostics().roundMetrics});
            break;
          }
        }
        rounds.push(sample);
        if(!sample.winner)break;
        for(let t=0;t<7&&r.state.round===sample.round;t++)view.step(60);
      }
      return {build:CPGameplayBuild,count:roster.length,moved:moved.size,rounds,events,restart:r.state.round,
        errors:[...window.__errors,...Object.values(__G.matchQA.errors).filter(Boolean)]};
    });
    await fs.writeFile(out+'/bots.json',JSON.stringify({...report,console:errors},null,2));
    console.log(report.build,'bots',report.rounds.map(r=>[r.winner,r.reason,r.planted]));
    assert.deepEqual(errors,[]);assert.deepEqual(report.errors,[]);
    assert.equal(report.count,10);assert.equal(report.moved,10);
    assert.equal(report.restart,4);assert.equal(report.rounds.length,3);
    for(const round of report.rounds)assert(['OPS','MRC'].includes(round.winner));
  }finally{await page.close();}
}

(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    const args=process.argv.slice(2);
    for(const target of args.length?args:[...Object.keys(runs),'bots']){
      if(target==='bots'){await spectate(browser);continue;}
      assert(Object.hasOwn(runs,target),target);
      try{await exercise(browser,target);}catch(error){console.error(target,error);process.exitCode=1;}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
