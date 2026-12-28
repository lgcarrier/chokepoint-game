// Run against a local build. Use real keyboard events and a fixed clock so
// defenders and followers advance during every turn, purchase and interaction.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const fs = require('node:fs/promises');
const output = process.env.CHOKEPOINT_SHOTS || 'output/playwright/sugar-shack-rounds';
const west = [[46,87],[29,85],[18,81],[17,72],[16,63],[17,56],[17.5,52],[18,49],[21,46]];
const east = [[63,83],[73,78],[82,74],[86,71],[86,66],[82,63],[74,63],[72,59],[73,55],[82,51],[82,45],[82,40],[79,35]];
const aisle = [[77.3,34],[77.3,29],[77.3,24]];
const routes = {
  A:{weather:'clear',bots:'tactical',path:[...west,[21,39],[24,32],[26,31]]},
  B:{weather:'rainstorm',hour:14,bots:'classic',path:east},
  rescue:{variant:'hostage',weather:'snowstorm',hour:22,bots:'tactical',path:[...east,...aisle]},
  hold:{variant:'sugar_boiler_hold',weather:'clear',hour:10,bots:'tactical',
    path:[[44,21],[39,22],[37,22],[32,28],[26,31],[22,31]]},
  flank:{variant:'sugar_forest_flank',weather:'rainstorm',hour:22,bots:'tactical',path:west},
  cellar:{weather:'clear',hour:16,bots:'tactical',seed:17,path:[[48,86],[47.7,83],[47.7,74],[47.7,68],
    [48,63],[54,62],[55.7,59],[55.7,49.2],[53.5,49.2],[53.5,41],[49,39],[43,36],[36,36],[29,35],[26,31]]}
};

async function menu(page,{weather,hour},target){
  await page.goto(new URL('#all',base).href);
  await page.click('#maps [data-map="sugar-shack"]');
  const field=name=>page.locator('#map-dialog [data-'+name+'-for="sugar-shack"]');
  assert.equal(await field('weather').inputValue(),'clear');
  assert.equal(await field('time').inputValue(),'default');
  assert.equal(await field('weather').locator('option[value=rainstorm]').textContent(),'Rainstorm');
  assert.equal(await field('hour').locator('option').count(),24);
  await field('weather').selectOption(weather);
  if(hour===22)await field('time').selectOption('night');
  else if(hour!=null){
    await field('time').selectOption('custom');
    await field('hour').selectOption(String(hour));
  }
  const links=await page.locator('#map-activities a').evaluateAll(list=>
    Object.fromEntries(list.map(a=>[a.dataset.variant,a.href])));
  for(const variant of ['defusal','hostage','sugar_boiler_hold','sugar_forest_flank']){
    const p=new URL(links[variant]).searchParams;
    assert.equal(p.get('map'),'sugar-shack');
    assert.equal(p.get('variant'),variant);
    assert.equal(p.get('hour'),hour==null?null:String(hour));
    assert.equal(p.get('layer'),weather==='clear'?null:weather);
  }
  if(target==='B'){
    assert.equal(await page.locator('#map-name').textContent(),'Sugar Shack');
    await page.locator('#map-photo').evaluate(image=>image.decode());
    // Show all four activities in the launcher check, then restore game size.
    const viewport=page.viewportSize();
    await page.setViewportSize({...viewport,height:828});
    await page.screenshot({path:output+'/launcher.jpg'});
    await page.setViewportSize(viewport);
  }
  return new URL(links[routes[target].variant||'defusal']);
}

async function play(browser, target) {
  const rescue = target === 'rescue', profile=routes[target];
  const solo=profile.variant?.startsWith('sugar_');
  const page = await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  const held = new Set(), errors = [];
  const report={target,trace:[],errors};
  let state;
  page.on('pageerror',err=>errors.push(err.message));
  async function keys(list) {
    for (const key of held) if (!list.includes(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
    for (const key of list) if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
  }
  async function advance(ticks,draw=false) {
    state = await page.evaluate(({ticks,draw})=>{
      const g=window.__G, q=g.matchQA, r=g.matchRounds, s=r.state;
      for (let i=0;i<ticks;i++) {
        q.skipRender=!(draw && i===ticks-1);
        const before=s.phase;
        q.step(1/60);
        if (before!==s.phase) break;
      }
      q.skipRender=false;
      const {x,y,z}=g.player.pos, o=s.objective;
      return {x,y,z,yaw:g.player.yaw,time:s.roundElapsed,phase:s.phase,alive:r.human.alive,hp:r.human.health,
        round:s.round,team:r.human.team,canBuy:r.canBuy,sites:r.siteNames,pitch:g.player.pitch,ammo:g.weapon.ammo,
        opponents:s.players.filter(p=>p.team!==r.human.team && p.alive).map(p=>({
          ...p.position,visible:g.physics.lineOfSight(g.player.eye,
            new g.THREE.Vector3(p.position.x,p.position.y+1.32,p.position.z))
        })),
        site:o.site,planted:o.planted,reason:s.reason,winner:s.winner,carrier:o.carrier,
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors || {}).filter(Boolean)]};
    },{ticks,draw});
    assert.deepEqual(state.errors,[]);
  }
  async function follow(route) {
    for (const [x,z] of route) {
      const deadline=state.time+3+Math.hypot(x-state.x,z-state.z)/3;
      while (Math.hypot(x-state.x,z-state.z)>.54) {
        if (state.reason==='hostages rescued') return;
        assert(state.alive && state.phase==='live','Round ended approaching '+[x,z]+' ('+state.reason+')');
        assert(state.time<deadline,'Movement timed out approaching '+[x,z]);
        const dx=x-state.x, dz=z-state.z, c=Math.cos(state.yaw), s=Math.sin(state.yaw);
        const u=dx*c-dz*s, v=-dx*s-dz*c, cut=Math.max(Math.abs(u),Math.abs(v))*.414;
        const down=[], turn=Math.atan2(u,v);
        if (Math.abs(u)>cut) down.push(u>0?'d':'a');
        if (Math.abs(v)>cut) down.push(v>0?'w':'s');
        if (Math.abs(turn)>.17) down.push(turn>0?'ArrowRight':'ArrowLeft');
        await keys(down);
        await advance(5);
      }
      const mark={target:[x,z],liveSeconds:state.time-report.freeze,hp:state.hp,foot:[state.x,state.y,state.z]};
      if(process.env.VERBOSE)console.log(mark,state.opponents);
      report.trace.push(mark);
    }
    await keys([]);
    // Brake briefly before aiming in the aisle or equipping C4.
    await advance(rescue?5:target==='A'?8:20,true);
  }
  async function soloFight(){
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy);
    await advance(12,true);
    const loaded=state.ammo;
    // Keep watch on the south double doors. While defenders or attackers
    // cross the opening, turn using only arrow keys and hold the trigger.
    let firing=false,captured=false;
    for(let i=0;i<450 && state.phase==='live';i++){
      const contact=state.opponents.find(o=>o.visible);
      const aim=contact||{x:21,y:0,z:target==='hold'?46:31};
      const a=state.yaw-Math.atan2(state.x-aim.x,state.z-aim.z);
      const turn=Math.atan2(Math.sin(a),Math.cos(a));
      const pitch=state.pitch-Math.atan2(aim.y-state.y-.29,Math.hypot(state.x-aim.x,state.z-aim.z));
      const down=[];
      if(Math.abs(turn)>.018)down.push(turn>0?'ArrowRight':'ArrowLeft');
      if(Math.abs(pitch)>.011)down.push(pitch>0?'ArrowDown':'ArrowUp');
      const shoot=!!contact&&Math.abs(turn)<.05&&Math.abs(pitch)<.045;
      if(shoot!==firing){
        if(shoot)await page.mouse.down();
        else await page.mouse.up();
        firing=shoot;
      }
      await keys(down);
      await advance(down.length?1:contact?4:12,i%24===0||shoot&&!captured);
      if(shoot&&!captured&&state.ammo<loaded){
        await page.screenshot({path:output+'/'+target+'.jpg'});
        captured=true;
      }
    }
    if(firing)await page.mouse.up();
    await keys([]);
    assert(captured,'No SMG round fired at the barn entrance');
    assert.equal(state.reason,'elimination');
    const opponent=state.team==='OPS'?'MRC':'OPS';
    assert.equal(state.winner,state.alive?state.team:opponent);
  }
  try {
    const url=await menu(page,profile,target);
    const options={team:rescue||target==='hold'?'OPS':'MRC',seed:profile.seed||18,noaudio:1,ops:1,mrc:1,q:'low',dynres:0,
      bots:profile.bots,policy:'scripted',manual:1,dbg:1};
    for(const [key,value] of Object.entries(options))url.searchParams.set(key,value);
    report.url=url.href;
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__ready||window.__fatal,null,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    if(solo){
      const teams=await page.locator('.m-title [data-team]').evaluateAll(list=>
        list.map(el=>el.dataset.team).filter(id=>id!=='spectator'));
      assert.deepEqual(teams,[options.team]);
    }
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    Object.assign(report,await page.evaluate(()=>{
      const {level,matchRounds}=__G;
      const wet=(x,z,y=1.6)=>level.weather.wetnessAt({x,y,z})>0;
      const snow=(x,z,y=1.6)=>level.weather.snowAt({x,y,z});
      // The exact same column is outdoors on the farm track and indoors
      // below it. Probe across the eave as well as deep inside both barns.
      const probe=sample=>[sample(26,31),sample(79,35),sample(82,45),sample(82,50.2),
        sample(82,51),sample(47.7,68),sample(47.7,68,-1.6)];
      return {build:CPGameplayBuild,weather:level.diagnostics().weather,
        players:matchRounds.state.players.length,rain:probe(wet),snow:probe(snow)};
    }));
    assert.equal(report.players,2);
    assert.equal(report.weather.weather,profile.weather);
    assert.equal(report.weather.hour,profile.hour??null);
    for(const [effect,weather] of [['rain','rainstorm'],['snow','snowstorm']]){
      const active=profile.weather===weather;
      assert.equal(report.weather[effect+'Instances']>0,active);
      assert.deepEqual(report[effect],[false,false,false,false,active,active,false]);
    }
    await advance(1,true);
    assert.equal(state.team,options.team);
    assert(state.canBuy);
    if(!rescue)assert.equal(state.sites,solo?'A':'A + B');
    await page.keyboard.press('b');
    await page.locator('.cp-match-shop').waitFor();
    await page.keyboard.press('8');
    await page.keyboard.press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100);
    if(solo){
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('3');
      const button=page.locator('.cp-match-shop button[data-item="rh_sub5"]');
      await page.keyboard.press(await button.getAttribute('data-key'));
      await page.waitForFunction(()=>__G.inventory.active==='rh_sub5' && !__G.inventory.state().busy);
    }
    await page.keyboard.press('b');
    await page.keyboard.press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife');
    await advance(12,true);
    for (let i=0;i<60 && state.phase==='freeze';i++) await advance(10);
    assert.equal(state.phase,'live');
    report.freeze=state.time;
    if (options.team==='MRC') assert.equal(state.carrier,'human');
    await follow(profile.path);
    if(solo)await soloFight();
    else if (rescue) {
      assert.equal(state.hostages.length,4);
      for (const [i,x,z] of [[3,81,22],[2,78,22],[1,74,22],[0,71,22]]) {
        await follow([[x,z]]);
        const pos=state.hostages[i].pos;
        for (let j=0;j<35;j++) {
          const a=state.yaw-Math.atan2(state.x-pos.x,state.z-pos.z);
          const turn=Math.atan2(Math.sin(a),Math.cos(a));
          if (Math.abs(turn)<.21) break;
          await keys([turn>0?'ArrowRight':'ArrowLeft']);
          await advance(4);
        }
        await keys(['e']);
        for (let t=0;t<42 && !state.hostages[i].leader;t+=3) await advance(3,true);
        await keys([]);
        assert.equal(state.hostages[i].leader,'human');
      }
      await page.screenshot({path:output+'/escort.jpg'});
      await follow([[77.3,22],...aisle.toReversed(),...east.toReversed(),[56,89]]);
      for (let i=0;i<95 && state.phase==='live';i++) await advance(60,i%4===0);
      assert(state.hostages.every(h=>h.rescued));
      assert.equal(state.winner,'OPS');
      assert.equal(state.reason,'hostages rescued');
    } else {
      if(target==='cellar'){
        assert(report.trace.some(v=>Math.abs(v.foot[1]+3.2)<.02));
        assert(Math.abs(state.y)<.02);
      }
      const site=target==='cellar'?'A':target;
      await page.keyboard.press('5');
      await page.waitForFunction(()=>__G.cpEquipment.active==='c4' && !__G.cpEquipment.busy);
      await advance(target==='A'?1:24,true);
      await keys(['e']);
      for (let i=0;i<22 && state.phase==='live';i++) await advance(12,i%6===0);
      await keys([]);
      assert(state.planted && state.site===site,'No plant at '+site);
      await advance(1,true);
      report.plant=state;
      await page.screenshot({path:output+'/'+target+'-plant.jpg'});
      for (let i=0;i<60 && state.phase==='planted';i++) await advance(60,i%6===0);
      assert(['bomb defused','bomb exploded'].includes(state.reason));
      assert.equal(state.winner,state.reason==='bomb defused'?'OPS':'MRC');
    }
    report.result=state;
    report.liveSeconds=state.time-report.freeze;
    console.log(report.build,target,state.winner,state.reason,report.liveSeconds.toFixed(2));
    assert.equal(state.phase,'roundEnd');
    await advance(330,true);
    assert.equal(state.phase,solo?'matchEnd':'freeze');
    if(!solo)assert.equal(state.round,report.result.round+1);
    assert.deepEqual(errors,[]);
  } catch(error){
    console.error(target,state,errors);
    throw error;
  } finally {
    report.last=state;
    await fs.writeFile(output+'/'+target+'.json',JSON.stringify(report,null,2));
    await page.close();
  }
}

(async()=>{
  await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    for (const target of process.argv.length>2?process.argv.slice(2):Object.keys(routes)) await play(browser,target);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
