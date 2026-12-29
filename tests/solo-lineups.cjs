// Exercise the actual title, native controller and handoff on every team
// scenario. Death and the end of a round are forced under the manual clock.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const registry = require('../registry.json');
const base = new URL(process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const filters = process.argv.slice(2);
const jobs = Number(process.env.CHOKEPOINT_JOBS || 2);
const all = registry.flatMap(map=>map.variants.map(variant=>({
  map:map.id,variant:variant.id,side:variant.side,key:map.id+'/'+variant.id
})));
const selected = all.map((v,i)=>({...v,i})).filter(v=>!filters.length||filters.includes(v.key)||filters.includes(v.map));
assert.ok(selected.length && Number.isInteger(jobs) && jobs>0);
async function exercise(browser,{map,variant,key,side,i}) {
  const auto = i%2!==0, french = i%3===1;
  const team = side || (i%4<2?'OPS':'MRC');
  const ops = team==='OPS'?3:2, mrc = team==='OPS'?2:3;
  const settings = {map,variant,dbg:1,manual:1,team,look:'drag',seed:19,q:'low',dynres:0,policy:auto?'ml':'scripted'};
  if (variant==='practice') settings.scrimmage=1;
  const page = await browser.newPage({viewport:{width:1080,height:680}, locale:french?'fr-CA':'en-CA'});
  // Concurrent pages cannot all own the pointer. Exercise the native drag
  // fallback in parallel runs and real pointer lock in serial runs.
  if (jobs>1) await page.addInitScript(()=>{
    Object.defineProperty(Element.prototype,'requestPointerLock',{value:undefined});
  });
  const errors=[];
  page.setDefaultTimeout(75000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  try {
    const url = new URL('chokepoint.html',base);
    url.search = new URLSearchParams(settings);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || window.__ready && window.__G?.matchRounds);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    const editor = page.locator('.cz-custom');
    assert.match(await page.locator('.cz-lineup').innerText(),french?/partie personnalisée/i:/custom match/i);
    await page.click('.cz-lineup');
    for(const [name,value] of [['OPS',ops],['MRC',mrc],['takeover',auto?'auto':'manual']])
      await editor.locator('input[name='+name+'][value="'+value+'"]').check();
    if (process.env.CHOKEPOINT_SHOTS) {
      await page.screenshot({path:process.env.CHOKEPOINT_SHOTS+'/'+map+'-'+variant+'-editor.png'});
    }
    await editor.locator('button[type="submit"]').click();
    assert.equal(await editor.isVisible(),false);
    const mode = await page.evaluate(()=> {
      const r = window.__G.matchRounds;
      return [r.lineup,r.human.team,r.state.players.length,r.teamChoices];
    });
    assert.deepEqual(mode.slice(0,3),[{OPS:ops,MRC:mrc,takeover:auto?'auto':'manual'},team,5]);
    if (side) assert(!mode[3].includes(side==='OPS'?'MRC':'OPS'));
    if (process.env.CHOKEPOINT_SHOTS) await page.screenshot({path:process.env.CHOKEPOINT_SHOTS+'/'+map+'-'+variant+'-title.png'});
    await page.click('[data-s="title"] [data-act="deploy"]');
    await page.waitForFunction(()=>window.__G.matchQA.manual && !window.__G.inventory.state().busy);
    const before = await page.evaluate(({ops,mrc})=>{
      const g=window.__G, r=g.matchRounds, s=r.state,qa=g.matchQA;
      const check=(ok,label)=>{if(!ok)throw Error(label)};
      check(s.players.length===ops+mrc && s.players.filter(p=>p.team==='OPS').length===ops,'actual roster');
      check(!r.canTakeOver(s.players[1].id),'cannot abandon live body');
      check(!r.configure({OPS:1,MRC:1,takeover:'auto'}),'mid-game edit');
      qa.skipRender=true;
      for(let i=0;i<390 && s.phase==='freeze';i++)qa.step();
      qa.step();
      check(['live','planted'].includes(s.phase),'no live round');
      const ally=s.players.find(p=>p.team===r.human.team&&!p.human);
      const other=s.players.find(p=>p.team!==r.human.team);
      check(r.damageEnvironment('human',1000),'forced death');
      qa.step();
      check(!r.human.alive && g.spectator.active,'death did not activate spectator');
      check(!r.canTakeOver(other.id) && !r.takeOver(other.id) && !r.takeOver('human'),'enemy/dead takeover');
      const target = r.lineup.takeover==='auto' ? ally : r.watched;
      check(target && r.canTakeOver(target.id),'no teammate');
      target.health=67;
      target.armor=23;
      target.money=1370;
      const weapon=target.weapon;
      const expected={id:target.id,health:target.health,armor:target.armor,money:target.money,
        weapon,inventory:[...target.inventory],kit:!!target.hasDefusalKit,grenades:{...target.grenades}};
      qa.skipRender=false;
      qa.step();
      return expected;
    },{ops,mrc});
    if (auto) await page.evaluate(()=>{
      const qa=window.__G.matchQA;qa.skipRender=true;
      for(let i=0;i<40 && !window.__G.matchRounds.human.alive;i++)qa.step();
      qa.skipRender=false;
    });
    else {
      await page.waitForFunction(()=>!window.__G.input.locked);
      await page.keyboard.press('y');
    }
    await page.waitForFunction(()=>!window.__G.inventory.state().busy && !window.__G.cpEquipment.busy);
    const after = await page.evaluate(()=>{
      const g=window.__G,r=g.matchRounds,p=r.human;
      if (!p.alive || p.id==='human') throw Error('No transfer '+JSON.stringify([r.lineup,r.state.phase,g.spectator.active]));
      const pos=g.player.pos;
      if(Math.hypot(pos.x-p.position.x,pos.y-p.position.y,pos.z-p.position.z)>.01)throw Error('Wrong position');
      if (r.state.players.filter(p=>p.human).length!==1 || g.spectator.active || !r.canMove ||
          r.state.players.find(p=>p.id==='human').alive) throw Error('Wrong controller');
      const active=g.cpEquipment.active || g.inventory.active;
      const ammo=p.ammo[p.weapon];
      if(active!==p.weapon || ammo && (g.weapon.ammo!==ammo.ammo || g.weapon.reserve!==ammo.reserve))
        throw Error('Weapon transfer '+JSON.stringify([active,p.weapon,g.weapon.ammo,p.ammo]));
      return {id:p.id,health:g.player.health,armor:g.player.armor,money:p.money,weapon:p.weapon,
        inventory:[...p.inventory],kit:!!p.hasDefusalKit,grenades:{...p.grenades}};
    });
    assert.deepEqual(after,before);
    if (after.weapon==='combat_knife') {
      await page.keyboard.press('2');
      await page.waitForFunction(()=>!window.__G.inventory.state().busy && !window.__G.cpEquipment.active);
    }
    // Without pointer lock the first click answers "Click to aim". Wait for
    // the new controller to own the mouse before measuring the actual shot.
    if (jobs>1) await page.locator('#view').click();
    await page.waitForFunction(()=>__G.input.locked || __G.input.mode==='drag');
    await page.keyboard.down('w');
    await page.mouse.down();
    const result = await page.evaluate(()=>{
      const g=window.__G,r=g.matchRounds,qa=g.matchQA, s=r.state;
      const p=r.human, pos=g.player.pos.clone(), ammo=g.weapon.ammo;
      qa.skipRender=true;
      for(let i=0;i<30;i++)qa.step();
      qa.skipRender=false;
      qa.step();
      return {moved:g.player.pos.distanceTo(pos),fired:ammo>g.weapon.ammo,alive:p.alive,mode:r.mode};
    });
    await page.mouse.up();
    await page.keyboard.up('w');
    assert(result.moved>.01 && result.fired,'Movement and fire '+JSON.stringify(result));
    const restored = await page.evaluate(()=>{
      const g=window.__G,r=g.matchRounds,qa=g.matchQA,s=r.state;
      qa.skipRender=true;
      s.remaining=.01;
      if (s.phase==='planted') s.objective.fuse=.01;
      for(let i=0;i<450 && s.round===1 && s.phase!=='matchEnd';i++)qa.step();
      // Authored single-round missions end at the debrief. Redeploy on
      // the mission's assigned side instead of waiting for a second round.
      if (s.phase==='matchEnd' && window.__CHOKEPOINT_MAP.side) r.reset();
      qa.skipRender=false;
      qa.step();
      return [r.human.id,r.human.alive,r.state.players.filter(p=>p.human).length,r.state.round,r.state.players.length,
        r.human.team,window.__errors,Object.values(qa.errors).filter(Boolean)];
    });
    assert.deepEqual(restored,['human',true,1,side?1:2,5,team,[],[]]);
    assert.deepEqual(errors,[]);
    console.log(key,auto?'auto':'manual',team,JSON.stringify(result));
    return result;
  } catch(e) {
    throw Error(key+' '+e.message+' '+errors.join('; '));
  } finally { await page.context().close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  const failures=[],results=[];
  try{
    const work=selected.slice();
    await Promise.all(Array.from({length:jobs},async()=>{
      while(work.length){
        const entry=work.shift();
        try{results.push(await exercise(browser,entry))}
        catch(e){console.error(e.message);failures.push(e.message)}
      }
    }));
  }finally{await browser.close()}
  console.log('Solo rosters and takeovers',JSON.stringify({runs:selected.length,passed:results.length,
    moved:results.filter(r=>r.moved>.01).length,fired:results.filter(r=>r.fired).length}));
  assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
