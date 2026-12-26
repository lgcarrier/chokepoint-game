// Exercise the real-time controller, including browser-initiated unlocks.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function exercise(browser, map, variant) {
  const page = await browser.newPage({viewport:{width:1280,height:720},locale:'en-CA'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  const press = (key='Escape') => page.keyboard.press(key);
  const state = () => page.evaluate(()=>__G.game.state);
  const view = () => page.evaluate(()=>[__G.player.yaw,__G.player.pitch,__G.weapon.ammo]);
  const captured = () => page.waitForFunction(()=>document.pointerLockElement===__G.renderer.domElement && __G.input.locked);
  const released = () => page.waitForFunction(()=>!document.pointerLockElement && !__G.input.locked);
  const resume = page.locator('[data-s=paused] [data-act=resume]');
  try {
    const url = new URL('chokepoint.html',base);
    url.search = new URLSearchParams({map,variant,team:'OPS',q:'low',dynres:0,seed:19,policy:'scripted'});
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.__ready,null,{timeout:90000});
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && !__G.inventory.state().busy);
    await captured();
    await page.evaluate(()=>{
      window.transitions=[];
      __G.events.on('game:state',({state})=>transitions.push(state));
      window.requests=0;
      const canvas=__G.renderer.domElement;
      const native=canvas.requestPointerLock.bind(canvas);
      canvas.requestPointerLock=()=>{
        requests++;
        if (window.delay) {
          window.grantLate=native;
          return new Promise(()=>{});
        }
        if (window.deny) return Promise.reject(new DOMException('Blocked','NotAllowedError'));
        return native();
      };
    });
    const checkAim = async (x,y) => {
      const [yaw,,ammo]=await view();
      assert.equal(await state(),'playing');
      assert.equal(await page.evaluate(()=>getComputedStyle(__G.renderer.domElement).cursor),'none');
      assert.equal(await page.evaluate(()=>__G.input.describeMode()),'');
      await page.mouse.move(x,y);
      await page.waitForFunction(yaw=>Math.abs(__G.player.yaw-yaw)>.01,yaw);
      const stopped=await view();
      assert.equal(stopped[2],ammo);
      await page.waitForTimeout(320);
      assert.deepEqual(await view(),stopped,'Stationary mouse must not rotate or shoot');
    };
    await press();
    await released();
    assert.equal(await state(),'paused');
    await page.mouse.move(640,360);
    await page.keyboard.down('Escape');
    await checkAim(670,360);
    assert.equal(await page.evaluate(()=>requests),0,'Wait for Escape release before native capture');
    await page.keyboard.up('Escape');
    await captured();
    await checkAim(700,360);
    assert.deepEqual(await page.evaluate(()=>transitions),['paused','playing']);

    await press();
    await released();
    await page.mouse.move(640,360);
    await press();
    await captured();
    await checkAim(670,360);

    // An external unlock can arrive without any DOM Escape key event.
    await page.evaluate(()=>document.exitPointerLock());
    await resume.waitFor();
    await page.click('[data-s=paused] [data-act=settings]');
    await press();
    assert.equal(await state(),'paused');
    assert.equal(await page.evaluate(()=>__G.game.menus.panelOpen),false);
    await resume.click();
    await captured();
    await page.keyboard.down('Escape');
    await page.keyboard.down('Escape');
    await page.waitForTimeout(400);
    await page.keyboard.up('Escape');
    assert.equal(await state(),'paused','A held key cannot toggle twice');
    // No click, movement key or second mouse event after Escape is required.
    await page.evaluate(()=>{window.deny=true;});
    await page.mouse.move(1240,680);
    await press();
    await released();
    await checkAim(1279,680);
    await page.evaluate(()=>{window.deny=false;});
    await press('w');
    await captured();
    await press('p');
    await press('p');
    await captured();
    assert.equal(await state(),'playing','Late unlock must not reopen pause');
    await press();
    await released();
    await page.mouse.move(640,360);
    await page.evaluate(()=>{window.delay=true;});
    await press();
    await checkAim(680,360);
    // A late error from an old request cannot invalidate the active one.
    await page.evaluate(async()=>{
      document.dispatchEvent(new Event('pointerlockerror'));
      await window.grantLate();
    });
    await captured();
    await checkAim(710,360);
    await press();
    await released();
    await press();
    await press();
    await page.evaluate(()=>__G.game.resume());
    // The browser grants a request made before pause. It must be released
    // without taking the cursor or treating that release as another Escape.
    await page.evaluate(async()=>{
      const changed=new Promise(resolve=>document.addEventListener('pointerlockchange',()=>resolve(),{once:true}));
      await window.grantLate();
      await changed;
    });
    await released();
    assert.equal(await state(),'playing');
    assert.notEqual(await page.evaluate(()=>getComputedStyle(__G.renderer.domElement).cursor),'none');
    assert.deepEqual(errors,[]);
    console.log(map,'mouse-only Escape resume, held key, settings, Resume, denial and stale grant passed');
  } finally {
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    await exercise(browser,'frontenac','defusal');
    await exercise(browser,'proving-grounds','practice');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
