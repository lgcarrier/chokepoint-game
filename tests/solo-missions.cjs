// Exercise the real title and round debrief with the manual game clock.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const registry = require('../registry.json');
const base = new URL(process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const title = '[data-s="title"]';
const debrief = '.cp-match-replay';
const labels = {
  en:{start:'Start mission',retry:'Retry mission',next:'Next mission',change:'Change mission',
    lost:'Mission failed',won:'Mission complete'},
  fr:{start:'Commencer la mission',retry:'Rejouer la mission',next:'Mission suivante',change:'Changer de mission',
    lost:'Échec de la mission',won:'Mission réussie'}
};

async function ready(page, map, variant, lang) {
  await page.waitForURL(url => url.searchParams.get('map') === map && url.searchParams.get('variant') === variant);
  await page.waitForFunction(() => window.__fatal || window.__ready && document.documentElement.classList.contains('cz-ready'));
  assert.equal(await page.evaluate(() => window.__fatal), null);
  await page.locator('#boot').waitFor({state:'hidden'});
  const mission = registry.find(m => m.id === map).variants.find(v => v.id === variant);
  assert.equal(await page.locator('html').getAttribute('lang'), lang === 'fr' ? 'fr-CA' : 'en');
  if (mission.side) {
    assert.equal(await page.locator(title+' .m-eyebrow').textContent(), mission.names[lang]);
    assert.equal(await page.locator(title+' [data-act=deploy]').textContent(), labels[lang].start);
    assert.equal(await page.locator(title+' .cz-return').textContent(), labels[lang].change);
    assert.equal(await page.evaluate(() => __G.matchRounds.human.team), mission.side);
  } else {
    assert.equal(await page.locator(title+' [data-act=deploy]').textContent(), 'Enter match');
    assert.equal(await page.locator(title+' .cz-return').textContent(), 'Change map');
  }
  return mission;
}

async function enter(page, map, variant, lang) {
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map,variant,dbg:1,manual:1,q:'low',dynres:0,seed:19,policy:'scripted',look:'drag'});
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const mission = await ready(page,map,variant,lang);
  await page.locator(title+' [data-act=deploy]').click();
  await page.waitForFunction(() => __G.game.state === 'playing' && __G.matchQA.manual && !__G.inventory.state().busy);
  return mission;
}

async function finish(page, {win,fullMatch=false}) {
  const result = await page.evaluate(({win,fullMatch}) => {
    const {matchQA:qa,matchRounds:r} = __G, s = r.state;
    // Shorten the clocks without replacing the round or emitting menu events.
    s.freezeRemaining = .01;
    qa.step();
    if (s.phase !== 'live') throw Error('Expected live round, got '+s.phase);
    if (fullMatch) s.score[r.human.team] = 15;
    if (win) {
      for (const p of s.players) if (p.team !== r.human.team) r.damageEnvironment(p.id,1000);
    } else {
      // A fallen player should still get mission controls after watching a teammate.
      r.damageEnvironment(r.human.id,1000);
      qa.step();
      if (r.human.alive || !window.__spectator.setHUD(false)) throw Error('Expected teammate view');
      if (r.mode==='defusal' && r.human.team==='OPS') {
        // Defenders win on timeout. Lose this attempt by elimination.
        for (const p of s.players) if (p.alive && p.team===r.human.team) r.damageEnvironment(p.id,1000);
      } else s.remaining = .01;
    }
    qa.step();
    if (s.phase !== 'roundEnd') throw Error('Expected round end, got '+s.phase);
    s.endRemaining = .01;
    qa.step();
    return {phase:s.phase,won:s.winner===r.human.team,id:r.matchId,errors:[...window.__errors,...Object.values(qa.errors).filter(Boolean)]};
  },{win,fullMatch});
  assert.equal(result.phase,'matchEnd');
  assert.equal(result.won,win);
  assert.deepEqual(result.errors,[]);
  await page.locator(debrief).waitFor({timeout:5000});
  return result.id;
}

async function change(page, screen, map, variant) {
  await page.locator(screen+' .cz-return').click();
  await page.waitForURL(url => url.pathname.endsWith('/index.html') && url.hash === '#solo');
  const params = new URL(page.url()).searchParams;
  assert.equal(params.get('map'),map);
  assert.equal(params.get('variant'),variant);
}

async function exercise(browser, lang, map, variant, nextMap, nextVariant) {
  const page = await browser.newPage({locale:lang+'-CA',viewport:{width:lang==='fr'?844:1280,height:lang==='fr'?390:720}});
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', res => {if (res.status()>=400) errors.push(res.status()+' '+res.url());});
  try {
    const mission = await enter(page,map,variant,lang);
    const end = page.locator(debrief);
    const previous = await finish(page,{win:false});
    const retry = end.locator('[data-cz-retry]'), next = end.locator('[data-cz-next]');
    assert.equal(await end.locator('h2').textContent(),labels[lang].lost);
    assert.equal(await end.locator('[data-team]:visible').count(),0);
    assert.equal(await retry.textContent(),labels[lang].retry);
    assert.equal(await next.textContent(),labels[lang].next);
    assert.equal(await end.locator('.cz-return').textContent(),labels[lang].change);
    await retry.click();
    await end.waitFor({state:'hidden'});
    await page.waitForFunction(() => !__G.inventory.state().busy);
    const reset = await page.evaluate(() => {
      const r = __G.matchRounds;
      return [r.matchId,__G.game.state,r.state.round,r.state.score,r.human.alive,r.human.team,window.__CHOKEPOINT_MAP.variant];
    });
    assert.notEqual(reset[0],previous);
    assert.deepEqual(reset.slice(1),['playing',1,{OPS:0,MRC:0},true,mission.side,variant]);
    await finish(page,{win:true});
    assert.equal(await end.locator('h2').textContent(),labels[lang].won);
    if (lang === 'en') {
      assert.ok(await retry.evaluate(el => el === document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await next.evaluate(el => el === document.activeElement));
      await page.keyboard.press('Enter');
    } else await next.click();
    await ready(page,nextMap,nextVariant,lang);
    await change(page,title,nextMap,nextVariant);
    if (lang === 'fr') {
      await enter(page,nextMap,nextVariant,lang);
      await finish(page,{win:true});
      await change(page,debrief,nextMap,nextVariant);
    } else {
      await enter(page,'chasm','defusal',lang);
      await finish(page,{win:true,fullMatch:true});
      assert.equal(await page.locator('[data-cz-retry], [data-cz-next]').count(),0);
      assert.equal(await end.locator('.cz-return').textContent(),'Change map');
      for (const side of ['OPS','MRC']) assert.ok(await end.locator('[data-team='+side+']').isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log(lang,map,variant,'retry and advance to',nextMap,nextVariant,'passed');
  } finally { await page.context().close(); }
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    await exercise(browser,'en','gorge','gorge_church_siege','gorge','gorge_high_ground_hold');
    await exercise(browser,'fr','monsoon','monsoon_service_intercept','monsoon','monsoon_bungalow_sweep');
    // In French Cabane à sucre follows Béton. In English Caldera does.
    await exercise(browser,'fr','beton','beton_garage_breach','sugar-shack','sugar_boiler_hold');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
