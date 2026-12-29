// Hold the actual bitmap decode for a new round, including across a purchase
// at the old deadline. Use the real frame loop for the new round's release.
const {chromium} = require('playwright');
const {statSync} = require('node:fs');
const assert = require('node:assert/strict');
async function test() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1100,height:680},locale:'en-CA'});
    page.setDefaultTimeout(90000);
    const errors = [],requests = [];
    page.on('request',r=>requests.push(new URL(r.url()).pathname));
    page.on('pageerror',e=>errors.push(e.message));
    const url = new URL('chokepoint.html',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
    url.search = new URLSearchParams({map:'frontenac',variant:'defusal',team:'OPS',look:'drag',
      bots:'tactical',ops:5,mrc:5,seed:33,dbg:1,manual:1});
    await page.addInitScript(size=>{
      const decode = window.createImageBitmap.bind(window);
      const wait = new Promise(resolve=>window.allowDecode=resolve);
      window.createImageBitmap = async (blob,...args)=>{
        if (blob?.size===size && window.blockDecode) {
          window.enteredDecode = true;
          await wait;
        }
        return decode(blob,...args);
      };
    },statSync('dist/assets/vintage/roster/cold_front-rh_sub5.webp').size);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || window.__ready && document.documentElement.classList.contains('cz-ready'));
    assert.equal(await page.evaluate(()=>__fatal),null);
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(()=>__G.game.state==='playing' && __G.matchQA.manual && !__G.inventory.state().busy);
    await page.evaluate(async()=>{
      const {matchRounds:r,matchQA:qa}=__G,s=r.state;
      await r.ready;
      s.freezeRemaining=.01;
      qa.step();qa.step();
      s.remaining=.01;qa.step();
      if(s.phase!=='roundEnd')throw Error('Expected timeout');
      window.blockDecode=true;
      s.endRemaining=.01;qa.step();
      if(s.round!==2||s.phase!=='freeze')throw Error('Expected second freeze');
      s.freezeRemaining=.3;
      qa.manual=false;
    });
    await page.waitForFunction(()=>window.enteredDecode && __G.matchRounds.waitingForGear,null,{timeout:18000});
    const held = await page.evaluate(async()=>{
      const r=__G.matchRounds;
      r.human.money=16000;
      if(!await r.buy('kestrel_m4'))throw Error('Late purchase failed');
      return r.state.elapsed;
    });
    await page.waitForTimeout(3600);
    assert.deepEqual(await page.evaluate(()=>[__G.matchRounds.state.phase,__G.matchRounds.state.elapsed,
      __G.matchRounds.waitingForGear]),['freeze',held,true]);
    await page.evaluate(()=>window.allowDecode());
    await page.waitForFunction(()=>__G.matchRounds.state.phase==='live',null,{timeout:12000});
    const count=requests.length;
    const actual=await page.evaluate(()=>({
      sheet:__G.matchRounds.diagnostics().actors.assets.includes('cold_front-rh_sub5'),
      weapon:__G.matchRounds.human.weapon,waiting:__G.matchRounds.waitingForGear,
      seconds:__G.matchRounds.state.remaining,
    }));
    assert(actual.sheet);
    assert.equal(actual.weapon,'kestrel_m4');
    assert(!actual.waiting);
    for (const key of ['v','2','1']) {await page.keyboard.press(key); await page.waitForTimeout(700);}
    assert.deepEqual(requests.slice(count).filter(path=>!path.startsWith('/api/')),[]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(await page.evaluate(()=>[...__errors,...__G.cp.diagnostics.errors,...__G.matchRounds.diagnostics().actors.errors]),[]);
    console.log('Delayed operator decode, late purchase, freeze clock and live swaps passed',actual);
  } finally {await browser.close();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
