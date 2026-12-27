// Run on Proving Grounds with the live controls, HUD, camera and weapon sprites.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const close = (actual, expected, tolerance=.01) =>
  assert.ok(Math.abs(actual-expected) <= tolerance, actual+' vs '+expected);

async function check(page) {
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map:'proving-grounds',variant:'practice',dbg:1,
    q:'low',dynres:0,look:'drag',seed:18});
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ready || window.__fatal);
  assert.equal(await page.evaluate(()=>window.__fatal),null);
  await page.click('[data-s=title] [data-act=deploy]');
  await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
  await page.evaluate(()=>{__G.matchQA.manual = true;});
  const frames = (count=1)=>page.evaluate(count=>{
    const {player,camera,matchQA:qa,cpModes,weapon} = __G;
    for (let i=0;i<count;i++) {
      qa.skipRender = i<count-1;
      qa.step(1/60);
    }
    const find = s=>document.querySelector(s);
    const cross = find('.h-cross'), mask = find('.cp-scope');
    return {
      cross:getComputedStyle(cross).visibility==='visible',
      dot:!find('.hud .cp-aim-dot').hidden,
      gap:parseFloat(getComputedStyle(cross).getPropertyValue('--gap')),
      label:mask.hidden ? '' : mask.textContent, scope:cpModes.state().scope,
      fov:camera.fov, scale:player.lookScale, ads:weapon.ads, ammo:weapon.ammo,
      spread:weapon.spread, grounded:player.onGround,
      name:find('.h-wname').textContent, cue:find('.h-cue').textContent,
      markers:document.querySelectorAll('.h-pips i:not(.off)').length,
    };
  },count);
  async function draw(id) {
    assert.ok(await page.evaluate(id=>{
      const g=__G;
      return (g.cp.firearms.includes(id) ? g.inventory : g.cpEquipment).select(id);
    },id),id);
    return frames(25);
  }
  const capture = async name=>{
    if (process.env.HUD_SHOTS) await page.screenshot({path:process.env.HUD_SHOTS+'/'+name+'.png'});
  };
  const key = async (name,count=21)=>{
    await page.keyboard.press(name);
    return frames(count);
  };
  const marks = () => page.evaluate(()=> {
    const visible = el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true});
    const parts = document.querySelectorAll('.hud .h-cross i, .hud .cp-aim-dot');
    return [...parts].filter(visible).map(el=>{
      const r = el.getBoundingClientRect();
      return [el.className, r.width, r.height, r.x-innerWidth/2, r.y-innerHeight/2];
    });
  });
  // Check every settled ADS pose, including both styles of centered mark.
  // Read the actual weapon layer so a housing over the aim line fails even
  // when the HUD and the camera both report the right state.
  const dotGuns=['bauer_a77','kron_552','moretti_twin_40','bauer_s9'];
  const guns=await page.evaluate(()=>__G.cp.firearms);
  for (const id of guns) {
    if (['apex_338','bauer_recon','rh_308_auto','kron_550_dmr'].includes(id)) continue;
    await draw(id);
    await page.mouse.down({button:'right'});
    const sight=await frames(36);
    assert.equal(sight.ads,1,id);
    assert.equal(sight.cross,false,id);
    assert.equal(sight.dot,dotGuns.includes(id),id);
    const pixels=await page.locator('#vintage-weapon').evaluate(canvas=>{
      const {width:w,height:h}=canvas;
      const column=canvas.getContext('2d').getImageData(w/2,h/2,1,8);
      return [...column.data].filter((_,index)=>index%4===3);
    });
    assert.ok(pixels[0]<128,id+' blocks the center of the camera');
    if (!sight.dot) assert.ok(pixels.some(a=>a>=128),id+' front post misses the center line');
    await page.mouse.up({button:'right'});
  }
  let state = await draw('bauer_a77');
  assert.ok(state.cross);
  if (await page.evaluate(()=>!!__G.audio.weaponBank)) {
    assert.doesNotMatch(await page.locator('.cp-inventory-hint').textContent(),/Z aim/);
    await page.keyboard.down('z');
    assert.equal((await frames(14)).ads,0);
    await page.keyboard.up('z');
    await key('z');
  }
  assert.equal((await key('t')).scope,0);
  await page.mouse.down({button:'right'});
  state = await frames(70);
  close(state.fov,52);
  close(state.scale,.6);
  assert.equal(state.cross,false);
  await capture('aim');
  state = await key('t');
  close(state.fov,42.654);
  close(state.scale,.480294,.00001);
  assert.equal(state.label,'1.93×');
  assert.equal(state.dot,false);
  assert.equal(state.cross,false);
  await capture('optic');
  await page.evaluate(()=>__G.player.setFov(86));
  assert.equal((await frames()).label,'2.39×');
  await page.evaluate(()=>__G.player.setFov(74));
  await page.mouse.up({button:'right'});
  state = await frames(70);
  assert.equal(state.label,'');
  assert.ok(state.cross);
  close(state.fov,74);

  // Stance changes must reach both the firing state and the visible reticle.
  for (const [id,ground,air] of [
    ['rh_sub5',0,.04], ['rh_u45',0,.048], ['m10_micro',.0045,.05625],
  ]) {
    const start = await draw(id);
    if (id === 'm10_micro') {
      await page.mouse.click(480,300);
      assert.ok((await frames(10)).ammo < start.ammo);
      assert.equal((await key('r',3)).cue,'Reloading');
      assert.equal((await frames(220)).ammo,start.ammo);
    }
    const ready = await frames();
    close(ready.spread,ground,1e-8);
    const jumping = await key('Space',6);
    assert.equal(jumping.grounded,false,id);
    close(jumping.spread,air,1e-8);
    assert.ok(jumping.gap > ready.gap,id);
    const landed = await frames(90);
    assert.equal(landed.grounded,true,id);
    assert.equal(landed.gap,ready.gap,id);
  }
  state = await draw('rh_308_auto');
  close(state.spread,.0261,1e-8);
  close((await key('t')).spread,.0011,1e-8);

  await draw('apex_338');
  assert.equal((await key('t')).label,'2.76×');
  state = await key('t');
  assert.equal(state.label,'11.48×');
  assert.equal(state.cross,false);
  await capture('scope');
  await page.mouse.click(480,300);
  state = await frames();
  assert.equal(state.label,'');
  assert.ok(state.cross && state.gap>30);
  close(state.fov,74);
  state = await frames(88);
  assert.equal(state.label,'11.48×');
  state = await key('b',2);
  assert.equal(state.label,'');
  assert.equal(state.cross,false);
  close(state.fov,74);
  await page.keyboard.press('2');
  await page.waitForFunction(()=>!__G.cpEquipment.menuOpen && !__G.inventory.state().busy);
  assert.ok((await frames(2)).cross);
  assert.equal(await page.evaluate(()=>__G.weapon.profile.category),'Pistol');

  // A fixed camera angle must also return when the last zoom step exits.
  await page.evaluate(()=>{__G.params.fov=86;});
  await draw('bauer_recon');
  close((await key('t')).fov,30.537);
  close((await key('t')).fov,11.278);
  close((await key('t')).fov,86);
  await page.evaluate(()=>{delete __G.params.fov;});

  // Switch straight from a scope, then check the actual centered geometry.
  const knife = [['c-dot',2,2,-1,-1]];
  const grenade = [['c-t',2,5,-1,-11],['c-b',2,5,-1,6],['c-l',5,2,-11,-1],['c-r',5,2,6,-1]];
  await draw('apex_338');
  await key('t');
  await draw('combat_knife');
  assert.deepEqual(await marks(),knife);
  await capture('knife');
  await draw('ballistic_shield');
  assert.equal(await page.evaluate(()=>__G.cpEquipment.ballisticShieldCompanion),'combat_knife');
  assert.deepEqual(await marks(),knife);
  await page.mouse.click(480,300,{button:'right'});
  await frames(25);
  assert.deepEqual(await marks(),knife);
  for (const id of ['frag_grenade','smoke_grenade','stun_grenade']) {
    state = await draw(id);
    assert.deepEqual(await marks(),grenade,id);
    assert.equal(await page.locator('.h-ammo').isVisible(),false,id);
  }
  await page.keyboard.down('w');
  await frames(12);
  assert.deepEqual(await marks(),grenade);
  await page.keyboard.up('w');
  await capture('grenade');
  await draw('c4');
  assert.deepEqual(await marks(),[]);
  assert.ok(await page.locator('.cp-practice-prompt').isVisible());
  await capture('c4');
  state = await draw('ballistic_shield');
  assert.equal(state.name,'Kron P-28');
  assert.equal((await marks()).length,5);
  assert.equal(state.gap,11); // 0.015 projected onto a 680 px, 74° view.
  await page.mouse.click(480,300);
  await frames(15);
  state = await key('r',3);
  assert.equal(state.cue,'Reloading');
  await capture('shield');
  state = await draw('arden_saw249');
  assert.equal(state.markers,100);
  await capture('saw');
  await page.evaluate(()=>{__G.weapon.ammo=21;});
  assert.equal((await frames()).cue,'');
  await page.evaluate(()=>{__G.weapon.ammo=20;});
  state = await frames();
  assert.equal(state.markers,20);
  assert.equal(state.cue,'Low ammo');

  // Exercise a real plant and defuse at the practice site. After the plant,
  // returning to a gun must restore the sight until USE is held.
  await page.evaluate(()=>__G.player.pos.fromArray(__G.cpEquipment.state().practiceZone));
  await draw('c4');
  const prompt = page.locator('.cp-practice-prompt');
  await page.mouse.down();
  await frames(60);
  assert.deepEqual(await marks(),[]);
  assert.match(await prompt.innerText(),/plant [1-9]\d?%/i);
  await frames(130);
  await page.mouse.up();
  await frames(45);
  await page.waitForFunction(()=>!__G.cpEquipment.active && !__G.inventory.state().busy);
  await frames(10);
  assert.equal((await marks()).length,5);
  await page.keyboard.down('e');
  await frames(30);
  assert.match(await prompt.innerText(),/defuse [1-9]\d?%/i);
  assert.deepEqual(await marks(),[]);
  await page.keyboard.up('e');
  await frames(3);
  assert.equal((await marks()).length,5);
  await draw('apex_338');
  assert.equal((await key('t')).scope,1);
  await page.keyboard.down('e');
  const defusing = await frames(30);
  assert.match(await prompt.innerText(),/defuse [1-9]\d?%/i);
  assert.equal(defusing.label,'');
  assert.equal(defusing.scope,0);
  close(defusing.fov,74);
  assert.deepEqual(await marks(),[]);
  assert.equal((await key('t',1)).scope,0);
  await page.keyboard.up('e');
  assert.ok((await frames(3)).cross);

  // Switch to touch controls, including the button inside the scoped inventory.
  await page.touchscreen.tap(450,270);
  const aim = page.locator('.t-ads'), mode = page.locator('.cp-touch-silencer');
  await draw('kron_552');
  assert.ok(await mode.isDisabled());
  await aim.tap();
  await frames(25);
  await mode.tap();
  assert.equal((await frames(21)).label,'1.93×');
  const clearOfAmmo = ()=>page.evaluate(()=>{
    const rect = selector=>document.querySelector(selector).getBoundingClientRect();
    const ammo=rect('.h-ammo'), gear=rect('.cp-equipment-open'), control=rect('.cp-touch-silencer');
    return (ammo.top>=gear.bottom || ammo.bottom<=gear.top) &&
      (control.top>innerHeight/2+20 || control.right<innerWidth/2-20);
  });
  assert.ok(await clearOfAmmo());
  await capture('touch');
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await frames(2);
  assert.ok(await clearOfAmmo());
  await capture('landscape');
  await mode.tap();
  assert.equal((await frames(21)).label,'');
  await draw('apex_338');
  for (const level of [1,2,0]) {
    await aim.tap();
    assert.equal((await frames(21)).scope,level);
  }
  assert.deepEqual(await page.evaluate(()=>__G.matchQA.errors),{});
  assert.deepEqual(errors,[]);
  console.log('Sight transitions, zoom, weapon switching, equipment HUD and touch controls OK');
}

(async()=>{
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1080,height:680},hasTouch:true,locale:'en-CA'});
    page.setDefaultTimeout(30000);
    await check(page);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
