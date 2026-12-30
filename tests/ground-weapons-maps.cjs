// Run against the compiled game. Optional positional map IDs narrow a rerun.
// CHOKEPOINT_URL=http://127.0.0.1:8768/ node tests/ground-weapons-maps.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const registry = require('../registry.json');
const profiles = Object.keys(require('../assets/vintage/ground/profiles.json'));
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const out = path.resolve(process.env.OUT || 'output/playwright/ground-arsenal/maps');
const grenades = ['frag_grenade','stun_grenade','smoke_grenade'];

// Observe actual draws, not just objects in the scene. A sprite fallback,
// an invisible parent or a projectile missing its reverse face must fail.
function inspect({name, flight}) {
  const {scene,matchQA:clock,THREE:T,cpEquipment,camera} = __G;
  const model = scene.getObjectByName(name);
  if (!model) throw Error('No mesh for '+name);
  const spin = model.getObjectByName('Tumble');
  const start = spin?.quaternion.clone();
  const parts = flight ? ['Profile','Relief','Reverse'] : ['Profile','Relief','Contact'];
  const drawn = new Set();
  const restore = parts.map(part => {
    const mesh = model.getObjectByName(part);
    if (!mesh?.isMesh || (part !== 'Relief' && !mesh.material.map?.image?.width))
      throw Error('Missing '+part+' on '+name);
    const after = mesh.onAfterRender;
    mesh.onAfterRender = function(...args) { drawn.add(part); after.apply(this,args); };
    return () => { mesh.onAfterRender = after; };
  });
  let view;
  try {
    clock.step();
    view = __G.cp.diagnostics.frame;
    clock.step();
  } finally { for (const reset of restore) reset(); }
  if (drawn.size !== parts.length) throw Error(name+' missing draws '+parts.filter(p => !drawn.has(p)));
  const pos = model.getWorldPosition(new T.Vector3());
  const ndc = pos.clone().project(camera);
  if (!ndc.toArray().every(v => Math.abs(v)<=1)) throw Error(name+' offscreen '+ndc.toArray());
  if (flight) {
    const p = cpEquipment.state().projectiles.find(p => name === 'Thrown '+p.type);
    if (!start || !(start.angleTo(spin.quaternion)>.001) || !p ||
        pos.distanceTo(new T.Vector3(...p.position))>.001) throw Error('Incorrect flight for '+name);
  }
  const face = model.getObjectByName('Profile');
  if (flight) {
    face.geometry.computeBoundingBox();
    const {min,max} = face.geometry.boundingBox;
    if (!(max.y-min.y>.01)) throw Error('Flat grenade painting for '+name);
  }
  return {name,position:pos.toArray(),screen:ndc.toArray(),drawn:[...drawn],
    geometry:face.geometry.type,texture:[face.material.map.image.width,face.material.map.image.height],
    light:face.material.color.toArray(),view};
}

async function run(context, trial) {
  const {map,variant,team,gun,grenade,scrimmage} = trial;
  const id = map+'-'+variant+(scrimmage?'-scrimmage':'');
  const page = await context.newPage();
  const errors = [];
  let CPGameplayBuild;
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  page.on('response', r => { if (r.status()>=400) errors.push(r.status()+' '+r.url()); });
  const ready = () => page.waitForFunction(() => __G.game.state==='playing' &&
    !__G.inventory.state().busy && !__G.cpEquipment.busy);
  try {
    const url = new URL('chokepoint.html',base);
    url.search = new URLSearchParams({map,variant,team,ops:2,mrc:2,dbg:1,manual:1,q:'low',
      dynres:0,noaudio:1,look:'drag',policy:'scripted',seed:19,...(scrimmage?{scrimmage:1}:{})});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__ready || window.__fatal);
    assert.equal(await page.evaluate(() => window.__fatal),null);
    CPGameplayBuild = await page.evaluate(() => window.CPGameplayBuild);
    assert.ok(CPGameplayBuild);
    if (process.env.EXPECTED_BUILD) assert.equal(CPGameplayBuild,process.env.EXPECTED_BUILD);
    await page.locator('#boot').waitFor({state:'hidden'});
    await page.click('[data-s=title] [data-act=deploy]');
    await ready();
    const setup = await page.evaluate(async ({gun,grenade,profiles}) => {
      const {matchQA:q,matchRounds:r,inventory,player,cpEquipment,vintageAssets} = __G;
      q.manual = true; // Free practice has no round clock.
      if (r) {
        await r.ready;
        r.human.money = 16000;
        if (!r.human.grenades[grenade] && !await r.buy(grenade)) throw Error('Cannot buy '+grenade);
        if (!r.human.inventory.includes(gun) && !await r.buy(gun)) throw Error('Cannot buy '+gun);
        r.state.freezeRemaining = .01;
      }
      if (!await inventory.select(gun)) throw Error('Cannot equip '+gun);
      player.pitch = r ? -1.39 : -.98;
      q.step(); q.step();
      const missing = profiles.filter(key => !vintageAssets.groundWeapons?.has(key));
      return {map:__CHOKEPOINT_MAP.id,variant:__CHOKEPOINT_MAP.variant,mode:r?.mode || 'practice',
        live:r ? r.canFight : !!__G.provingDrills,held:cpEquipment.active || inventory.active,missing};
    },{gun,grenade,profiles});
    assert.equal(setup.map,map);
    assert.equal(setup.variant,variant);
    assert.equal(setup.mode,trial.mode);
    assert.ok(setup.live);
    assert.equal(setup.held,gun);
    assert.deepEqual(setup.missing,[]);
    await page.keyboard.press('g');
    await ready();
    const key = await page.evaluate(gun => {
      const {matchRounds:r,inventory} = __G;
      const drop = r ? r.state.drops.find(d=>d.item===gun) : inventory.state().dropped.find(d=>d.weapon===gun);
      if (!drop || inventory.state().owned.includes(gun)) throw Error('Drop failed for '+gun);
      return gun+(drop.ammo?.silenced?'-suppressed':'');
    },gun);
    const ground = await page.evaluate(inspect,{name:'Ground '+key});
    const picture = kind => page.screenshot({path:path.join(out,id+'-'+kind+'.jpg'),quality:85});
    await picture('drop');
    await page.evaluate(async grenade => {
      const {player,cpEquipment,matchQA:q} = __G;
      player.pitch = -.48;
      if (!await cpEquipment.select(grenade)) throw Error('Cannot equip '+grenade);
      q.step();
    },grenade);
    await page.mouse.click(480,270);
    await page.evaluate(grenade => {
      const {matchQA:q,cpEquipment} = __G;
      q.skipRender = true;
      try {
        for (let i=0;i<100;i++) {
          q.step();
          if (cpEquipment.state().projectiles.some(p=>p.type===grenade)) return;
        }
        throw Error('Throw failed for '+grenade);
      } finally { q.skipRender = false; }
    },grenade);
    const flight = await page.evaluate(inspect,{name:'Thrown '+grenade,flight:true});
    await picture('throw');
    assert.equal(flight.view,grenade+'/throw/2','The first release frame must show an open hand');
    errors.push(...await page.evaluate(() => {
      const {matchQA:q,matchRounds:r,inventory,cpEquipment,cp} = __G;
      const d = r?.diagnostics();
      return [...window.__errors,...Object.values(q.errors),...cp.diagnostics.errors,
        d?.loadoutError,d?.dropError,inventory.state().error,cpEquipment.state().error].filter(Boolean);
    }));
    assert.deepEqual(errors,[]);
    return {...trial,CPGameplayBuild,ground,flight,errors};
  } catch(e) {
    await page.screenshot({path:path.join(out,id+'-failure.jpg')}).catch(()=>{});
    return {...trial,CPGameplayBuild,errors:[...errors,e.stack]};
  } finally { await page.close(); }
}

(async () => {
  const {CP_WEAPON_DATA} = await import('../engine/combat/arsenal.js');
  const {MATCH_ROUND_CONFIG:config} = await import('../engine/rules/config.js');
  const guns = Object.keys(CP_WEAPON_DATA.guns);
  const cases = registry.map(({id,variants},i) => {
    const variant = variants.find(v=>!v.side).id;
    const gun = guns[i%guns.length];
    const team = config.items[gun].team==='MRC' || gun==='volk_9x19' ? 'MRC' : 'OPS';
    return {map:id,variant,mode:variant,gun,team,grenade:grenades[i%3]};
  });
  cases.push({map:'sandstone',variant:'sandstone_mid_control',mode:'defusal',team:'OPS',gun:'kestrel_m4',grenade:'smoke_grenade'},
    {map:'proving-grounds',variant:'practice',scrimmage:true,mode:'defusal',team:'OPS',gun:'apex_338',grenade:'stun_grenade'});
  const filter = process.argv.slice(2);
  const trials = filter.length ? cases.filter(t=>filter.includes(t.map)) : cases;
  assert.ok(trials.length);
  const results = [];
  await fs.mkdir(out,{recursive:true});
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const queue = trials.slice();
    async function worker() {
      const context = await browser.newContext({viewport:{width:960,height:540}});
      context.setDefaultTimeout(90000);
      while (queue.length) {
        const trial = queue.shift();
        const result = await run(context,trial);
        results.push(result);
        console.log(results.length,trial.map,trial.variant,trial.gun,trial.grenade,result.errors[0] || 'OK');
        await fs.writeFile(path.join(out,trial.map+'-'+trial.variant+(trial.scrimmage?'-scrimmage':'')+'.json'),
          JSON.stringify(result,null,2)+'\n');
      }
      await context.close();
    }
    await Promise.all([worker(),worker()]);
    await fs.writeFile(path.join(out,filter.length?'subset.json':'results.json'),JSON.stringify(results,null,2)+'\n');
  } finally { await browser.close(); }
  assert.ok(results.every(test=>!test.errors.length),'See '+out);
  assert.equal(new Set(results.map(t=>t.CPGameplayBuild)).size,1,'The build changed during the run');
  if (!filter.length) {
    assert.deepEqual(new Set(results.map(t=>t.map)),new Set(registry.map(t=>t.id)));
    assert.deepEqual(new Set(results.map(t=>t.gun)),new Set(guns));
    assert.deepEqual(new Set(results.map(t=>t.grenade)),new Set(grenades));
    assert.ok(results.some(t=>t.mode==='vip'));
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
