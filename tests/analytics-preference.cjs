'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(process.env.CHOKEPOINT_SOLO_DIST || path.join(__dirname,'..','dist'));
const official = 'https://chokepoint.aidaredevils.chatgpt.site';
const local = 'http://127.0.0.1:19816';
const key = 'chokepoint.solo.analytics.v1';
const captions = {en:'Share my solo gameplay statistics', fr:'Partager mes statistiques de jeu en solo'};

async function open(context,origin) {
  const page = await context.newPage();
  await page.goto(origin+'/index.html#options');
  await page.locator('#analytics-options').waitFor();
  return page;
}

async function unavailable(page) {
  const box = page.locator('#share-analytics');
  assert.ok(await box.isDisabled());
  assert.equal(await box.isChecked(),false);
  assert.ok(await page.locator('#analytics-unavailable').isVisible());
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  await page.close();
}

async function preference(page,lang,stored) {
  const box = page.getByRole('checkbox',{name:captions[lang],exact:true});
  await box.waitFor();
  assert.ok(await box.isEnabled());
  assert.equal(await box.isChecked(),stored !== '0');
  assert.deepEqual(await page.evaluate(k=>[localStorage.getItem(k),window.CPSoloAnalytics.consent,
    window.CPSoloAnalytics.enabled],key),[stored,stored !== '0',false]);
  assert.equal(await box.getAttribute('aria-describedby'),'analytics-help analytics-privacy');
  assert.equal(await page.locator('#analytics-unavailable').isVisible(),false);
  const copy = await page.locator('#analytics-options').innerText();
  assert.match(copy,lang === 'fr' ? /30 (?:derniers )?jours/ : /30 days/);
  assert.match(copy,lang === 'fr' ? /Décochez/i : /Uncheck/i);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  return box;
}

async function main() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome',
    args:['--host-resolver-rules=MAP * ~NOTFOUND','--disable-background-networking']});
  try {
    // Both origins are local fixtures. No requests can reach the network,
    // including requests that would otherwise run on unload.
    const context = await browser.newContext({offline:true,serviceWorkers:'block',locale:'en-CA',
      viewport:{width:1280,height:900}});
    const errors = [];
    context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
    await context.route('**/*',async route=>{
      const request = route.request(), url = new URL(request.url());
      const file = path.resolve(root,'.'+decodeURIComponent(url.pathname));
      if (![official,local].includes(url.origin) || request.method() !== 'GET' ||
          url.pathname.startsWith('/api/') || !file.startsWith(root+path.sep)) {
        errors.push('Unexpected launcher request '+request.method()+' '+url.pathname);
        return route.abort();
      }
      try { await route.fulfill({path:file}); }
      catch (error) {
        errors.push(error.message);
        await route.abort().catch(()=>{});
      }
    });

    await unavailable(await open(context,official)); // Real automation guard.
    // Simulate a regular browser only in this isolated context. Both
    // launcher and analytics scripts still come unmodified from the build.
    await context.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{value:false}));
    await unavailable(await open(context,local));
    const desktop = await open(context,official);
    const phone = await open(context,official);
    const checkbox = await preference(desktop,'en',null);
    await phone.setViewportSize({width:375,height:760});
    await phone.selectOption('#map-language','fr');
    await preference(phone,'fr',null);

    await checkbox.press('Space');
    await preference(desktop,'en','0');
    await phone.waitForFunction(()=>!document.querySelector('#share-analytics').checked);
    await preference(phone,'fr','0');
    await phone.reload();
    await preference(phone,'fr','0');

    await phone.getByText(captions.fr,{exact:true}).click();
    await preference(phone,'fr','1');
    await desktop.waitForFunction(()=>document.querySelector('#share-analytics').checked);
    await preference(desktop,'en','1');
    await desktop.reload();
    await preference(desktop,'fr','1');
    await context.close();
    assert.deepEqual(errors,[]);
    console.log('PASS solo analytics preferences, EN/FR default on, cross-tab opt-out and re-enable, reload, local and automation guards, no API calls.');
  } finally { await browser.close(); }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
