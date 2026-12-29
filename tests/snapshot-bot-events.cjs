// Run against a local game build, without a multiplayer room or signaling.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const url = new URL('chokepoint.html', process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
    url.search = new URLSearchParams({map:'frontenac',variant:'defusal',localMatch:'versus',
      spectator:1,manual:1,dbg:1,noaudio:1,seed:33,q:'low'});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__fatal ||
      (window.__G?.matchQA?.manual && window.__G.spectator?.active),null,{timeout:120000});
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    const result = await page.evaluate(() => {
      const G = window.__G, rounds = G.matchRounds;
      rounds.useSnapshotView();
      const {state,ai} = rounds;
      const [victim,hidden] = state.players.filter(p=>p.team==='OPS');
      const attacker = state.players.find(p=>p.team==='MRC');
      // A new round used to reset the offline AI on a damage cue. The
      // network view deliberately has no pose for an unobserved operator.
      state.round++;
      state.phase = 'live';
      Object.assign(hidden,{position:null,alive:false,weapon:null,ammo:{}});
      const calls = [], received = [];
      ai.observeDamage = () => calls.push('damage');
      ai.grenadeDetonated = () => calls.push('grenade');
      G.events.on('match:roundEvent', e => received.push(e.type));
      state.events = [{type:'damage',player:victim.id,attacker:attacker.id,amount:1}];
      rounds.update(1/60);
      G.events.emit('equipment:detonate',{type:'stun_grenade',ownerId:attacker.id,
        position:new G.THREE.Vector3().copy(attacker.position)});
      return {calls,received,hidden:hidden.position};
    });
    assert.deepEqual(result,{calls:[],received:['damage'],hidden:null});
    console.log('Snapshot cues reached the view without activating local bots.');
  } finally { await browser.close(); }
}

check().catch(error=>{console.error(error);process.exitCode=1;});
