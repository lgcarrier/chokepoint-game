'use strict';
// Against a package served at CHOKEPOINT_URL (default :8768), run
// node tests/aurora-browser.cjs [A|B|watch|rescue] [seed]. Omit for all four.
// The match runs normally except for the QA clock (60 Hz, selected frames
// drawn). Steering and aiming read state, then send browser inputs only.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const trench=[[48,23],[48,32],[50,41],[50,58],[50.7,71],[50,81],[50,85]];
const drills={
  A:['aurora_blackout_breach','MRC',18,[[45,86],[39,85],[22,85],[21,78],[11,77],[11,62],
    [11.8,56],[12.7,49],[13,43.1]]],
  B:['defusal','MRC',20,[[59,88],[63.5,86],[63.5,70.3],[82,70.3],[82,55],[82,39.5],
    [80.3,38.8],[80.3,34.5],[77,32]]],
  rescue:['hostage','OPS',18,trench],
  watch:['aurora_skybridge_hold','OPS',18,[[65,35],[73,35],[73,39.6]]],
};

async function run(browser,target){
  assert(Object.hasOwn(drills,target));
  const [variant,team,defaultSeed,path]=drills[target];
  const seed=Number(process.argv[3]||defaultSeed);
  const url=new URL('chokepoint.html',base);
  url.search=new URLSearchParams({map:'aurora',variant,team,seed,ops:1,mrc:1,q:'low',
    dynres:0,manual:1,dbg:1,bots:target==='rescue'?'classic':'tactical',policy:'scripted'});
  const page=await browser.newPage({viewport:{width:1152,height:648},locale:'en-CA'});
  const held=new Set(), errors=[], trace=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  let s;
  const press=key=>page.keyboard.press(key);
  const mark=event=>trace.push({event,time:s.time,pos:[s.x,s.y,s.z],hp:s.hp});
  async function advance(keys,ticks,draw=false){
    for(const key of held)if(!keys.includes(key)){await page.keyboard.up(key);held.delete(key);}
    for(const key of keys)if(!held.has(key)){await page.keyboard.down(key);held.add(key);}
    s=await page.evaluate(({ticks,draw})=>{
      const g=window.__G,r=g.matchRounds,q=g.matchQA,s=r.state,o=s.objective;
      for(let i=0;i<ticks;i++){
        q.skipRender=!(draw&&i===ticks-1);
        q.step(1/60);
        if(!['freeze','live','planted'].includes(s.phase))break;
      }
      q.skipRender=false;
      const enemy=s.players.find(p=>p.team!==r.human.team&&p.alive)?.position;
      const visible=enemy&&g.physics.lineOfSight(g.player.eye,new g.THREE.Vector3(enemy.x,enemy.y+1.32,enemy.z));
      const {x,y,z}=g.player.pos;
      return {x,y,z,yaw:g.player.yaw,pitch:g.player.pitch,time:s.roundElapsed,phase:s.phase,
        alive:r.human.alive,hp:r.human.health,kills:r.human.kills,team:r.human.team,
        canBuy:r.canBuy,winner:s.winner,reason:s.reason,enemy,visible,ammo:g.weapon.ammo,
        planted:o.planted,site:o.site,carrier:o.carrier,charge:o.position,action:o.action,
        hostages:o.hostages?.map(h=>({pos:h.position,leader:h.leader,rescued:h.rescued})),
        errors:[...window.__errors,...Object.values(q.errors||{}).filter(Boolean)]};
    },{ticks,draw});
    assert.deepEqual(s.errors,[]);
  }
  function angle(x,z){
    const a=s.yaw-Math.atan2(s.x-x,s.z-z);
    return Math.atan2(Math.sin(a),Math.cos(a));
  }
  const turn=a=>a>0?'ArrowRight':'ArrowLeft';
  async function route(path){
    for(const [x,z] of path){
      const deadline=s.time+3+Math.hypot(s.x-x,s.z-z)/3;
      while(Math.hypot(s.x-x,s.z-z)>.39){
        if(s.reason==='hostages rescued')return;
        assert(s.time<deadline&&s.phase==='live'&&s.alive,'Unable to reach '+[x,z]);
        const a=angle(x,z),u=Math.sin(a),v=Math.cos(a),keys=[];
        if(Math.abs(u)>.383)keys.push(u>0?'d':'a');
        if(Math.abs(v)>.383)keys.push(v>0?'w':'s');
        if(Math.abs(a)>.17)keys.push(turn(a));
        await advance(keys,4);
      }
      mark('via '+[x,z].map(v=>+v.toFixed(2)));
    }
    await advance([],16,true);
  }
  async function aim(x,z,pitch){
    for(let i=0;i<95;i++){
      const a=angle(x,z),b=s.pitch-pitch,keys=[];
      if(Math.abs(a)>.036)keys.push(turn(a));
      if(Math.abs(b)>.027)keys.push(b>0?'ArrowDown':'ArrowUp');
      if(!keys.length)break;
      await advance(keys,1);
    }
    await advance([],1,true);
  }
  async function escort(){
    assert.equal(s.hostages.length,2);
    for(const i of [1,0]){
      const {x,z}=s.hostages[i].pos;
      await route([[x,z-1.38]]);
      await aim(x,z,0);
      await advance(['e'],42,true);
      await advance([],2);
      assert.equal(s.hostages[i].leader,'human');
      mark('recruited '+i);
    }
    await route([...trench.toReversed(),[48,13]]);
    for(let n=0;n<70&&s.phase==='live';n++)await advance([],60,n%6===0);
    assert(s.hostages.every(h=>h.rescued));
    assert.equal(s.reason,'hostages rescued');
    assert.equal(s.winner,'OPS');
  }
  async function watch(){
    await press('1');
    await page.waitForFunction(()=>__G.inventory.active==='rh_sub5'&&!__G.inventory.state().busy);
    await advance([],12,true);
    let firing=false;
    for(let i=0;i<600&&s.alive&&s.phase==='live';i++){
      const {x,y,z}=s.visible?s.enemy:{x:82,y:1.5,z:41};
      const a=angle(x,z),b=s.pitch-Math.atan2(y-s.y-.29,Math.hypot(s.x-x,s.z-z)),keys=[];
      if(Math.abs(a)>.018)keys.push(turn(a));
      if(Math.abs(b)>.012)keys.push(b>0?'ArrowDown':'ArrowUp');
      const shoot=!!s.visible&&Math.abs(a)<.05&&Math.abs(b)<.045;
      if(shoot!==firing)await page.mouse[shoot?'down':'up']();
      firing=shoot;
      await advance(keys,keys.length?1:s.visible?4:12,i%25===0);
    }
    if(firing)await page.mouse.up();
    assert.equal(s.winner,'OPS');
    assert.equal(s.kills,1);
  }
  async function plant(){
    if(target==='A'){
      // Smoke the second partition before crossing its exposed return.
      await press('4');
      await page.waitForFunction(()=>__G.cpEquipment.active==='smoke_grenade'&&!__G.cpEquipment.busy);
      await aim(20.8,35.4,-.44);
      await advance([],48);
      await page.mouse.down();await advance([],65);await page.mouse.up();
      await advance([],170,true);
      const clouds=await page.evaluate(()=>__G.cpEquipment.state().clouds);
      assert(clouds.some(c=>Math.hypot(c.position[0]-21,c.position[2]-35)<c.radius));
      trace.push({event:'smoke',clouds});
      await route([[13,39],[17.8,38.5],[17.8,35.36],[21.32,35.36]]);
    }
    assert(!s.planted&&!s.canBuy);
    await press('5');
    await page.waitForFunction(()=>__G.cpEquipment.active==='c4'&&!__G.cpEquipment.busy,null,{timeout:5000});
    await advance([],24,true);
    for(let n=0;n<22&&s.phase==='live';n++)await advance(['e'],12,n%6===0);
    assert(s.planted&&s.site===target,'No plant at '+target);
    mark('planted '+target);
    if(target==='A'){
      // Wait for the defuse cue. The defender can approach either side
      // of the charge, so turn to face them before the close attack.
      await advance([],12,true);
      await press('3');
      await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife',null,{timeout:5000});
      for(let n=0;n<80&&s.phase==='planted'&&s.action!=='defuse';n++)await advance([],6);
      assert.equal(s.action,'defuse');
      const distance=Math.hypot(s.enemy.x-s.x,s.enemy.z-s.z);
      await aim(s.enemy.x,s.enemy.z,-Math.atan2(.97,distance));
      await page.mouse.down();
      for(let n=0;n<60&&s.phase==='planted';n++)await advance([],10,n%6===0);
      await page.mouse.up();
      assert.equal(s.winner,'MRC');
      assert.equal(s.kills,1);
    }else{
      for(let n=0;n<60&&s.phase==='planted';n++)await advance([],60,n%6===0);
      assert.equal(s.winner,'OPS');
      assert.equal(s.reason,'bomb defused');
    }
  }
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal,null,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing'&&!__G.inventory.state().busy);
    const build=await page.evaluate(()=>({build:window.CPGameplayBuild,locked:!!document.pointerLockElement,
      variant:window.__CHOKEPOINT_MAP.variant,players:__G.matchRounds.state.players.length}));
    assert.equal(build.variant,variant);assert.equal(build.players,2);
    assert(build.locked,'Expected pointer lock after Deploy');
    await advance([],1,true);
    assert.equal(s.team,team);assert(s.canBuy);
    if(target==='watch')assert(Math.abs(s.y-4.5)<.02,'Expected a skybridge start');
    mark('spawn');
    await press('b');await page.locator('.cp-match-shop').waitFor();
    await press('8');await press('1');
    await page.waitForFunction(()=>__G.matchRounds.human.armor===100);
    const itemKey=id=>page.locator('.cp-match-shop button[data-item="'+id+'"]').getAttribute('data-key');
    if(target==='A'){
      await press(await itemKey('smoke_grenade'));
      await page.waitForFunction(()=>__G.matchRounds.human.grenades.smoke_grenade===1);
    }
    if(target==='watch'){
      await press('ArrowLeft');await press('3');await press(await itemKey('rh_sub5'));
      await page.waitForFunction(()=>__G.inventory.active==='rh_sub5'&&!__G.inventory.state().busy);
    }
    await press('b');await press('3');
    await page.waitForFunction(()=>__G.cpEquipment.active==='combat_knife');
    for(let n=0;n<60&&s.phase==='freeze';n++)await advance([],10,n%10===0);
    assert.equal(s.phase,'live');
    if(team==='MRC')assert.equal(s.carrier,'human');
    await route(path);
    if(target==='rescue')await escort();
    else if(target==='watch')await watch();
    else await plant();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({target,url:url.href,...build,trace,final:s},
      (k,v)=>typeof v==='number'?+v.toFixed(3):v));
  }catch(e){
    console.error(JSON.stringify({target,url:url.href,trace,state:s,errors}));throw e;
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    for(const target of process.argv[2]?[process.argv[2]]:Object.keys(drills))await run(browser,target);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
