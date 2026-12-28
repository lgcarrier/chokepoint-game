// CHOKEPOINT_URL must serve a built game. Optional CHOKEPOINT_SHOTS saves the inspected layouts.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { join } = require('node:path');
const root = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const shots = process.env.CHOKEPOINT_SHOTS;
const phone = {width:390,height:844};
const landscape = {width:844,height:390};
const control = (page,key) => page.locator('.sp-solo [data-spec='+key+']');
const state = page => page.evaluate(()=>window.__spectator.state());
async function draw(page, name) {
  await page.evaluate(async () => {
    const view = window.__spectator;
    // Let the renderer adopt a changed viewport before drawing in manual mode.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    view.draw();
    await view.ready();
    view.draw();
  });
  if (name && shots) await page.screenshot({path:join(shots,name+'.png')});
}

async function run(browser, map, variant, touch, team, exercise, settings = {}) {
  const page = await browser.newPage({
    viewport:touch ? phone : {width:1280,height:720}, isMobile:touch, hasTouch:touch,
    locale:team ? 'en-US' : 'fr-CA',
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  const url = new URL('chokepoint.html',root);
  url.search = new URLSearchParams({map,variant,dbg:1,manual:1,seed:18,q:'low',look:'drag',takeover:'manual',
    ...(team ? {team} : {spectator:1}), ...settings});
  try {
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || window.__ready && document.documentElement.classList.contains('cz-ready'));
    assert.equal(await page.evaluate(()=>window.__fatal), null);
    await page.locator('#boot').waitFor({state:'hidden'});
    if (team) {
      const deploy = page.locator('[data-s=title] [data-act=deploy]');
      if (touch) await deploy.tap();
      else await deploy.click();
      await page.waitForFunction(()=>window.__G.game.state === 'playing' && !window.__G.inventory.state().busy);
    } else await page.waitForFunction(()=>window.__spectator?.state().active);
    await draw(page);
    await exercise(page,touch,team);
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>window.__errors),[]);
    assert.ok(!await page.evaluate(()=>Object.values(window.__G.matchQA.errors).some(Boolean)));
    console.log(map+'/'+variant, touch ? 'touch' : 'desktop', team || 'neutral', 'passed');
  } finally { await page.context().close(); }
}

// Use browser touch input, including independent pointer capture and cancellation.
async function flight(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  async function center(key,id) {
    const box = await control(page,key).boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44,key+' target too small');
    return {id,x:box.x+box.width/2,y:box.y+box.height/2};
  }
  const stick = await center('move',1), up = await center('up',2), look = {id:3,x:200,y:350};
  const pose = () => page.evaluate(()=>{
    window.__spectator.step(12);
    return window.__spectator.state().pose;
  });
  const before = await pose();
  await send('touchStart',stick);
  await send('touchStart',stick,up);
  await send('touchStart',stick,up,look);
  await send('touchMove',{...stick,y:stick.y-40},up,{...look,x:280,y:325});
  const moved = await pose();
  assert.ok(Math.hypot(moved.x-before.x,moved.z-before.z) > .3,'stick did not move camera');
  assert.ok(moved.y > before.y && moved.yaw !== before.yaw && moved.pitch !== before.pitch,'independent rise and drag');
  await send('touchCancel');
  assert.deepEqual(await pose(),moved,'stuck camera after cancel');
  await send('touchStart',await center('down',4));
  const lower = await pose();
  await send('touchEnd');
  assert.ok(lower.y < moved.y);
  assert.deepEqual(await pose(),lower,'stuck camera after release');
  await cdp.detach();
}

async function equipmentReticles(page) {
  const marks = await page.evaluate(() => {
    const view = __spectator, {players,objective} = __G.matchRounds.state;
    const original = view.state().target;
    const carrier = players.find(p => p.id === objective.carrier);
    const defender = players.find(p => p.team === 'OPS');
    const {weapon,scoped,primedGrenade} = carrier;
    const {actor,action} = objective;
    // Switch cameras without advancing the round. A bot keeps its gun in
    // weapon while pulling a pin or interacting with the objective.
    function inspect(player) {
      if (!view.follow(player.id)) throw Error('Cannot follow '+player.id);
      return [...document.querySelectorAll('.sp-fpv .h-cross i, .sp-fpv .cp-aim-dot')]
        .filter(el => el.checkVisibility({visibilityProperty:true,opacityProperty:true}))
        .map(el => [el.className,el.offsetWidth,el.offsetHeight]);
    }
    try {
      carrier.weapon = 'combat_knife';
      const knife = inspect(carrier);
      carrier.weapon = 'apex_338';
      carrier.scoped = true;
      carrier.primedGrenade = {type:'frag_grenade',remaining:.5};
      const grenade = inspect(carrier);
      carrier.primedGrenade = null;
      carrier.scoped = false;
      carrier.weapon = 'c4';
      const bomb = inspect(carrier);
      carrier.weapon = 'volk_9x19';
      objective.actor = carrier.id;
      objective.action = 'plant';
      const plant = inspect(carrier), watchingOther = inspect(defender);
      objective.actor = defender.id;
      objective.action = 'defuse';
      const defuse = inspect(defender), backToGun = inspect(carrier);
      return {knife,grenade,bomb,plant,watchingOther,defuse,backToGun};
    } finally {
      Object.assign(carrier,{weapon,scoped,primedGrenade});
      Object.assign(objective,{actor,action});
      view.follow(original);
    }
  });
  const dot = ['c-dot',2,2];
  const bars = length => [['c-t',2,length],['c-b',2,length],['c-l',length,2],['c-r',length,2]];
  assert.deepEqual(marks.knife,[dot]);
  assert.deepEqual(marks.grenade,bars(5));
  for (const key of ['bomb','plant','defuse']) assert.deepEqual(marks[key],[],key);
  for (const key of ['watchingOther','backToGun']) assert.deepEqual(marks[key],[...bars(9),dot],key);
}

async function neutral(page) {
  const spec = key => control(page,key);
  assert.equal(await spec('mode').getAttribute('aria-label'),'Caméra');
  assert.equal(await spec('mode').inputValue(),'fpv');
  assert.equal((await state(page)).mode,'fpv');
  assert.equal(await spec('takeover').isVisible(),false);
  const start = (await state(page)).target;
  await spec('next').tap();
  assert.notEqual((await state(page)).target,start);
  await spec('prev').tap();
  assert.equal((await state(page)).target,start);
  await draw(page,'first-person');
  assert.ok(await page.locator('.sp-fpv').isVisible());
  // Bots have a single scoped state. A first-person observer sees step one
  // and gets the original camera back when the bolt opens.
  const sights = await page.evaluate(async () => {
    const g=__G, p=g.spectator.target, view=__spectator;
    const before={weapon:p.weapon, scoped:p.scoped}, fov=g.camera.fov;
    try {
      p.weapon='apex_338';
      p.scoped=true;
      view.draw();
      await view.ready();
      view.draw();
      const mask=document.querySelector('.cp-scope:not([hidden])');
      const zoom=g.camera.fov;
      const hidden=document.querySelector('.sp-fpv .h-cross').hidden &&
        document.querySelector('.spectator-weapon').hidden;
      p.scoped=false;
      view.draw();
      return [Math.round(zoom*100),hidden,mask?.hidden,g.camera.fov===fov,
        !document.querySelector('.sp-fpv .h-cross').hidden];
    } finally { Object.assign(p,before); view.draw(); }
  });
  assert.deepEqual(sights,[3054,true,true,true,true]);
  await equipmentReticles(page);
  await spec('mode').selectOption('ghost');
  await draw(page,'flight');
  assert.ok(await page.locator('.sp-fpv').isHidden());
  await flight(page);
  await spec('hud').tap();
  assert.equal((await state(page)).hud,false);
  await page.touchscreen.tap(190,320);
  assert.equal((await state(page)).hud,true);
  await spec('stats').tap();
  assert.equal(await spec('move').isVisible(),false);
  assert.equal(await page.locator('.sp-board tbody tr:visible').count(),10);
  for (const [name,viewport] of Object.entries({phone,small:{width:320,height:568},landscape})) {
    await page.setViewportSize(viewport);
    await draw(page,'scores-'+name);
    const fits = await page.evaluate(()=>{
      const panel = document.querySelector('[data-spectator-panel]');
      const board = document.querySelector('.sp-board');
      const visible = el => {
        const rect = el.getBoundingClientRect();
        return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight &&
          el.scrollWidth <= el.clientWidth+1;
      };
      const badges = [...board.querySelectorAll('.sp-team-gear:not([hidden])')];
      return visible(panel) && visible(board) && badges.every(badge => {
        const cash = badge.closest('tr').cells[5];
        return badge.getBoundingClientRect().bottom <= cash.getBoundingClientRect().top ||
          badge.getBoundingClientRect().right <= cash.getBoundingClientRect().left;
      });
    });
    assert.ok(fits,'scoreboard layout at '+name);
  }
  const row = page.locator('.sp-team[data-team=MRC] tbody tr').first();
  const id = await row.getAttribute('data-player');
  // Tap the weapon column rather than the name to exercise the entire row.
  await row.evaluate(el => el.scrollIntoView({block:'center'}));
  const box = await row.locator('td').nth(3).boundingBox();
  await page.touchscreen.tap(box.x + box.width/2,box.y + box.height/2);
  assert.equal((await state(page)).target,id);
  assert.equal((await state(page)).mode,'fpv');
  assert.equal(await page.locator('.sp-board').isVisible(),false);
  assert.ok(await page.locator('.sp-fpv').isVisible());
  await spec('mode').selectOption('ghost');
  await draw(page,'flight-landscape');
  await spec('side').selectOption('OPS');
  assert.equal((await state(page)).mode,'fpv');
  assert.equal(await spec('move').isVisible(),false);
  assert.equal(await page.evaluate(()=>window.__spectator.setMode('ghost')),false);
  assert.equal(await page.evaluate(id=>window.__spectator.follow(id),id),false);
  await draw(page,'follow-landscape');
}

async function teammate(page,touch,team) {
  await page.evaluate(()=>{
    const view = window.__spectator, rounds = window.__G.matchRounds;
    view.step(400);
    if (rounds.state.phase !== 'live') throw Error('Round is not live');
    rounds.damageEnvironment(rounds.human.id,10000);
    view.step();
  });
  const before = await state(page);
  assert.ok(before.active && !before.neutral && before.side === team);
  assert.equal(before.mode,'fpv');
  const opponent = before.roster.find(p=>p.team!==team);
  assert.deepEqual(await page.evaluate(id=>{
    const view = window.__spectator;
    return [view.setMode('ghost'),view.setSide('both'),view.follow(id)];
  },opponent.id),[false,false,false]);
  assert.ok(await control(page,'takeover').isVisible());
  if (touch) {
    await control(page,'next').tap();
    await control(page,'stats').tap();
    assert.equal(await page.locator('.sp-team:visible').count(),1);
    assert.equal(await page.locator('.touch').isVisible(),false);
    await draw(page,'team-scores');
    await control(page,'stats').tap();
  } else {
    await page.keyboard.press('Space');
    await page.keyboard.press('v');
    assert.equal((await state(page)).mode,'third');
    await page.keyboard.down('Tab');
    assert.ok(await page.locator('.sp-board').isVisible());
    await page.keyboard.up('Tab');
    assert.equal(await page.locator('.sp-board').isVisible(),false);
  }
  const selected = (await state(page)).target;
  assert.notEqual(selected,before.target);
  await draw(page,'takeover-'+team);
  if (touch) await control(page,'takeover').tap();
  else await page.keyboard.press('y');
  assert.equal(await page.evaluate(()=>window.__G.matchRounds.human.id),selected);
  assert.equal((await state(page)).active,false);
  assert.equal(await page.locator('.sp-dock').isVisible(),false);
  if (touch) assert.ok(await page.locator('.touch').isVisible());
}

// Force two eliminations while C4 belongs to the first borrowed teammate.
// No substitute may be spawned, revived or given a second bomb.
async function chain(page) {
  const result = await page.evaluate(async()=>{
    const g=window.__G, r=g.matchRounds, view=window.__spectator;
    view.step(380);
    const s=r.state, o=s.objective;
    const [first,second]=s.players.filter(p=>p.team==='MRC' && !p.human);
    o.carrier=first.id;
    r.damageEnvironment('human',1000);
    view.step(1);
    const claimed=r.takeOver(first.id);
    while(g.inventory.state().busy || g.cpEquipment.busy) await new Promise(resolve=>requestAnimationFrame(resolve));
    const held=claimed && r.canEquip('c4') && await g.cpEquipment.select('c4');
    r.damageEnvironment(first.id,1000);
    const dropped=!!o.dropped && !o.carrier;
    const again=r.takeOver(second.id);
    return [claimed,held,dropped,again,r.human.id===second.id,r.canEquip('c4'),
      s.players.length,s.players.filter(p=>p.human).length,s.players.filter(p=>p.team==='MRC' && p.alive).length];
  });
  assert.deepEqual(result,[true,true,true,true,true,false,5,1,1]);
}

async function classic(page) {
  await page.evaluate(()=>{
    window.__spectator.step(380);
    window.__G.matchRounds.damageEnvironment('human',1000);
    window.__spectator.step(60);
  });
  await page.keyboard.press('y');
  assert.deepEqual(await page.evaluate(()=>{
    const r=window.__G.matchRounds;
    return [r.human.id, r.human.alive, window.__G.spectator.active, r.takeOver(r.watched.id)];
  }),['human',false,true,false]);
  assert(!await control(page,'takeover').isVisible());
  // A manual camera choice lasts until respawn. Start the next death in first person.
  await control(page,'mode').selectOption('third');
  await page.evaluate(()=>{
    const rounds=window.__G.matchRounds, view=window.__spectator;
    rounds.state.remaining=.01;
    view.step(700);
    if (rounds.state.round!==2 || !rounds.human.alive) throw Error('Expected a new life');
    rounds.damageEnvironment('human',1000);
    view.step();
  });
  assert.ok((await state(page)).active);
  assert.equal((await state(page)).mode,'fpv');
}

(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    await run(browser,'frontenac','defusal',true,null,neutral);
    await run(browser,'rig09','hostage',true,'OPS',teammate);
    await run(browser,'frontenac','vip',false,'MRC',teammate);
    await run(browser,'chasm','defusal',true,'MRC',chain,{ops:2,mrc:3});
    await run(browser,'chasm','defusal',false,'OPS',classic,{takeover:'off'});
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
