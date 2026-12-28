// CHOKEPOINT_URL=http://127.0.0.1:8768/ node tests/gear-preload-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    page.setDefaultTimeout(90000);
    const requests = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Interception disables the browser HTTP cache. An accidental repeat
    // fetch must still fail this check even when running against localhost.
    await page.route('**/assets/vintage/**', async route => {
      requests.push(new URL(route.request().url()).pathname);
      await route.continue();
    });
    await page.addInitScript(() => performance.setResourceTimingBufferSize(4096));
    const url = new URL('chokepoint.html',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
    url.search = new URLSearchParams({map:'frontenac',variant:'defusal',team:'OPS',ops:1,mrc:2,
      dbg:1,manual:1,look:'drag',q:'low',noaudio:1,seed:19});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__ready || window.__fatal);
    assert.equal(await page.evaluate(() => window.__fatal),null);
    // The match already owns the decoded canvases' sources. Re-reading the
    // roster here must not be what starts a missing sheet download.
    const sheets = await page.evaluate(async () => {
      const { VintageAssets } = await import('/engine/sprites/atlas.js');
      const { imageVersions, openingSheets } = await import('/engine/sprites/opening-sheets.js');
      const ready = new Set(performance.getEntriesByType('resource').map(r => r.name));
      const {roster,atlases} = await VintageAssets.loadRoster(__G.THREE,false,true);
      const operators = [...roster.OPS,...roster.MRC];
      const images = new Set();
      for (const skin of operators) {
        const sidearm = roster.OPS.includes(skin) ? 'rh_45_covert' : 'volk_9x19';
        if (atlases[skin] !== atlases[skin+'-unarmed']) throw Error('Duplicate opening sheet for '+skin);
        for (const key of [skin,skin+'-'+sidearm]) {
          const actor = atlases[key];
          if (!actor.frames.wholeBody || !actor.frames.supplement || actor.frames.poles?.length!==2 ||
              actor.gait || !(actor.image instanceof ImageBitmap) ||
              !actor.image.width || !actor.image.height) throw Error('Missing opening artwork for '+key);
          images.add(actor.image);
        }
      }
      return {
        count:images.size,
        indexed:Object.keys(imageVersions).length,
        packed:Object.keys(openingSheets),
        missing:Object.entries(imageVersions).filter(([path,id]) =>
          !ready.has(new URL('/assets/vintage/'+path+'?art='+id,location.href).href)),
      };
    });
    assert.equal(sheets.count, 8 * 2);
    assert.equal(sheets.indexed,sheets.count);
    assert.deepEqual(sheets.packed,['roster.json']);
    assert.deepEqual(sheets.missing,[]);
    assert(!requests.some(path => /\/roster\/.*\.(motion|top|bottom)\.(webp|json)$/.test(path)),
      'Boot must not fetch moving hit/reload or vertical camera pages');
    assert(!requests.some(path => path.includes('/locomotion/') && path.endsWith('.json')));
    assert(!requests.some(path => path.endsWith('/weapons/kestrel_m4.webp')));
    await page.click('[data-s=title] [data-act=deploy]');
    await page.waitForFunction(() => window.__G.matchQA.manual && !window.__G.inventory.state().busy);
    assert(await page.evaluate(() => window.__G.matchRounds.buy('smoke_grenade')));
    const paths = ['combat_knife','smoke_grenade'].flatMap(id => [
      '/assets/vintage/equipment/gi_7/'+id+'.json',
      '/assets/vintage/equipment/gi_7/'+id+'.webp',
      '/assets/vintage/weapons/'+id+'.webp',
    ]);
    await page.waitForFunction(paths => paths.every(path =>
      performance.getEntriesByType('resource').some(r => new URL(r.name).pathname === path)), paths);
    assert.equal(await page.evaluate(() => window.__G.cp.diagnostics.activeWeapon),'vintage/rh_45_covert');
    await page.keyboard.press('v');
    await page.waitForFunction(() => window.__G.cpEquipment.active === 'combat_knife');
    await page.keyboard.press('2');
    await page.waitForFunction(() => !window.__G.cpEquipment.active && !window.__G.inventory.state().busy);
    assert(await page.evaluate(() => window.__G.cpEquipment.select('smoke_grenade')));
    assert.equal(await page.evaluate(() => window.__G.cp.diagnostics.activeWeapon),'vintage/smoke_grenade');
    await page.keyboard.press('2');
    await page.waitForFunction(() => !window.__G.cpEquipment.active && !window.__G.inventory.state().busy);

    // Low quality keeps the opposing sidearm compressed. Both layers and the
    // local uniform must be available before the operator drops the weapon.
    const pickup = ['/assets/vintage/pistols/B/volk_9x19.json',
      '/assets/vintage/pistols/B/volk_9x19.webp','/assets/vintage/weapons/volk_9x19.webp'];
    await page.waitForFunction(paths => paths.every(path =>
      performance.getEntriesByType('resource').some(r => new URL(r.name).pathname === path)), pickup, {timeout:10000});
    paths.push(...pickup);
    const dropped = await page.evaluate(() => {
      const rounds = __G.matchRounds;
      __spectator.step(400);
      const bot = rounds.state.players.find(p => p.team === 'MRC' && p.inventory.includes('volk_9x19'));
      // Arrange a reachable drop in the manual simulation. Keep another
      // opponent alive so the game stays in the same round.
      Object.assign(bot.position, rounds.human.position);
      rounds.damageEnvironment(bot.id,10000);
      return rounds.state.drops.some(d => d.item === 'volk_9x19') && rounds.drop();
    });
    assert(dropped);
    await page.waitForFunction(() => !__G.inventory.state().busy && !__G.cpEquipment.busy);
    assert(await page.evaluate(() => __G.matchRounds.interact()));
    await page.waitForFunction(() => __G.cp.diagnostics.activeWeapon === 'vintage/volk_9x19',null,{timeout:6000});
    for (const path of paths) assert.equal(requests.filter(p => p === path).length,1,path);
    assert.deepEqual(await page.evaluate(() => [...window.__errors,...window.__G.cp.diagnostics.errors]),[]);
    assert.deepEqual(errors,[]);
    console.log('Movement sheets ready, starter pistol, knife, purchased smoke and enemy pistol pickup verified with no repeated view requests.');
  } finally { await browser.close(); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
