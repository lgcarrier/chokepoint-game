// Exercise the public entry points against a running Chokepoint build.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const official = require('../registry.json');
const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const example = path.join(__dirname, '../examples/kiln-gardens.cpmap');

async function multiplayerLink(page, lang) {
  const link = page.locator('#play + #multiplayer');
  await link.waitFor();
  assert.equal(await link.textContent(),lang === 'fr' ? 'Jouer en multijoueur' : 'Play Multiplayer');
  assert.equal(await link.getAttribute('href'),'https://chokepoint-multiplayer.aidaredevils.chatgpt.site/?lang='+lang);
}

async function credits(page, french) {
  const footer = page.locator('#home .credits');
  await footer.waitFor({state:'visible'});
  assert.equal(await footer.locator('small').textContent(),
    '© 2026 Louis-Guillaume Carrier-Bédard. '+(french ? 'Tous droits réservés.' : 'All rights reserved.'));
  const links = footer.getByRole('link');
  assert.deepEqual(await links.allTextContents(), french ?
    ['Jeu','Serveur','Entraînement des bots'] : ['Game','Server','Bot training']);
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(link => link.href)),
    ['','-server','-ml'].map(suffix => 'https://github.com/lgcarrier/chokepoint-game'+suffix));
  assert(await links.evaluateAll(nodes => nodes.every(link =>
    link.target==='_blank' && link.relList.contains('noopener') && link.relList.contains('noreferrer'))));
  const title = french ? 'Crédits et licences' : 'Credits & Licences';
  const open = footer.getByRole('button',{name:title});
  await open.click();
  const dialog = page.getByRole('dialog',{name:title});
  await dialog.waitFor();
  assert.equal(await dialog.locator('a[href*="freesound.org/people/"]').count(),40);
  assert.equal(await dialog.getByText('uqr',{exact:true}).count(),0);
  await dialog.getByText('SMAA v2.8',{exact:true}).click();
  assert.ok(await dialog.getByText(/Uses SMAA\. Copyright/).isVisible());
  if (french) await page.keyboard.press('Escape');
  else await dialog.getByRole('button',{name:'Close'}).click();
  await dialog.waitFor({state:'hidden'});
  assert(await open.evaluate(button=>document.activeElement===button));
}

async function gallery(page) {
  await page.goto(base+'#extras');
  await page.waitForSelector('#extras a[href="#solo"]');
  assert.equal(await page.locator('#extras a, #extras button').count(),1);
  assert.equal(await page.locator('#learn[href*="map=proving-grounds"]').count(),1);
  const counts = {defusal:24,hostage:18,vip:3,solo:46,all:26};
  for (const [group,count] of Object.entries(counts)) {
    await page.goto(base+'#'+group);
    await page.waitForSelector('#maps .card');
    const cards = await page.locator('#maps .card').evaluateAll(nodes => Promise.all(nodes.map(async node => {
      const img = node.querySelector('img');
      await img.decode();
      const url = node.href && new URL(node.href);
      return {
        id:node.dataset.map, variant:node.dataset.variant, title:node.querySelector('strong').firstChild.textContent,
        map:url && url.searchParams.get('map'), key:url && url.searchParams.get('variant'),
        file:url && url.pathname.split('/').pop(), image:img.naturalWidth
      };
    })));
    assert.equal(cards.length,count,group);
    assert(!cards.some(card => card.id === 'furnace'));
    assert.equal(await page.locator('#hd-only, #maps [data-hd], #maps [aria-description="HD"]').count(),0);
    assert.equal(await page.locator('#maps').getByText('HD',{exact:true}).count(),0);
    const locale = await page.evaluate(() => CZMapLanguage.language);
    for (const card of cards) {
      const entry = official.find(m => m.id === card.id);
      assert.equal(card.title,entry.names[locale]);
      assert(card.image>0);
      if (group === 'all') continue;
      assert.equal(card.file,'chokepoint.html');
      assert.equal(card.map,card.id);
      assert.equal(card.key,card.variant);
      assert(entry.variants.some(v => v.id === card.key && v.group === group));
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),group);
  }
  await page.fill('#map-search','beton');
  assert.deepEqual(await page.locator('#maps .card:visible').allTextContents(),['Béton']);
  await page.fill('#map-search','Furnace');
  await page.click('#clear-filters');
  assert.equal(await page.locator('#maps .card:visible').count(),counts.all);
  const allLinks = await page.evaluate(() => {
    const urls = [];
    for (const card of document.querySelectorAll('#maps .card')) {
      card.click();
      for (const a of document.querySelectorAll('#map-activities a')) {
        const url = new URL(a.href);
        if (url.pathname.split('/').pop() !== 'chokepoint.html' || url.searchParams.has('style')) throw Error(a.href);
        urls.push([url.searchParams.get('map'),url.searchParams.get('variant')].join('/'));
      }
      document.getElementById('map-dialog').close();
    }
    return urls.sort();
  });
  const expected = official.flatMap(m=>m.variants.map(v=>m.id+'/'+v.id)).sort();
  assert.equal(expected.length,92);
  assert.deepEqual(allLinks,expected);
  await page.click('#maps [data-map="gorge"]');
  const storm = page.locator('#map-dialog [data-weather-for="gorge"]');
  assert.equal(await storm.locator('[value=rainstorm]').textContent(),
    await page.evaluate(()=>CZMapLanguage.language) === 'fr' ? 'Orage tropical' : 'Tropical rainstorm');
  await storm.selectOption('rainstorm');
  await page.selectOption('#map-dialog [data-time-for="gorge"]','custom');
  await page.selectOption('#map-dialog [data-hour-for="gorge"]','22');
  const gorge = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a=>a.href));
  assert.equal(gorge.length,4);
  assert.equal(new URL(gorge[0]).searchParams.get('variant'),'hostage');
  for (const href of gorge) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('map'),'gorge');
    assert.equal(url.searchParams.get('layer'),'rainstorm');
    assert.equal(url.searchParams.get('hour'),'22');
  }
  await page.click('#close-map');
  await page.click('#maps [data-map="spillway"]');
  const rain = page.locator('#map-dialog [data-weather-for="spillway"]');
  assert.equal(await rain.locator('[value=rainstorm]').textContent(),
    await page.evaluate(()=>CZMapLanguage.language) === 'fr' ? 'Pluie d’orage' : 'Rainstorm');
  await rain.selectOption('rainstorm');
  await page.selectOption('#map-dialog [data-time-for="spillway"]','custom');
  await page.selectOption('#map-dialog [data-hour-for="spillway"]','23');
  const spillway = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a=>a.href));
  assert.equal(spillway.length,4);
  for (const href of spillway) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('map'),'spillway');
    assert.equal(url.searchParams.get('layer'),'rainstorm');
    assert.equal(url.searchParams.get('hour'),'23');
  }
  await page.click('#close-map');
  await page.fill('#map-search','frimas');
  assert.equal(await page.locator('#maps .card:visible').count(),1);
  await page.click('#maps .card:visible');
  await page.selectOption('#map-dialog [data-weather-for]','summer');
  await page.selectOption('#map-dialog [data-time-for]','dawn');
  const links = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a => a.href));
  assert.equal(links.length,4);
  for (const href of links) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('map'),'frontenac');
    assert.equal(url.searchParams.get('layer'),'summer');
    assert.equal(url.searchParams.get('hour'),'6');
  }
  await page.click('#close-map');
}

// Exercise both sides of each loading scene before any game page is opened.
async function crossings(page) {
  const paths = await page.evaluate(async () => {
    const files = new Set();
    const maps = await (await fetch('registry.json')).json();
    for (const map of maps) for (const variant of map.variants) {
      for (const team of ['OPS','MRC']) {
        CPCrossing.depart(map.id,variant,new URLSearchParams({team}));
        const scene = document.querySelector('.cp-crossing');
        if (scene.dataset.variant !== variant.id || scene.dataset.mode !== (variant.objective || variant.id) ||
          !scene.querySelector('.cp-crossing-name').getAttribute('aria-label')) throw Error(variant.url);
        for (const value of ['--poster','--deck','--weather']) files.add(scene.style.getPropertyValue(value));
        for (const actor of scene.querySelectorAll('.cp-strip')) files.add(actor.style.backgroundImage);
        scene.remove();
      }
    }
    return [...files].map(value=>value.slice(5,-2));
  });
  await page.evaluate(async files => {
    for (const file of files) {
      const image = new Image();
      image.src = file;
      await image.decode().catch(()=>{ throw Error('Missing image '+file); });
    }
  },paths);
}

// Drive the real loading screen without waiting on map construction. Frimas
// escort exercises both the operator and the VIP during a mid-stride retarget.
async function crossingMotion(browser) {
  const page = await browser.newPage({reducedMotion:'no-preference'});
  await page.route(base.href, route => route.fulfill({contentType:'text/html',body:`
    <!doctype html><link rel="stylesheet" href="crossing.css">
    <script src="map-language.js"></script>
    <div id="boot"><i id="boot-fill"></i></div>
    <script>
      window.__CHOKEPOINT_MAP = {id:'frontenac',variant:'vip',mapNames:{en:'Frimas',fr:'Frimas'}};
      CZMapLanguage.openMap(window.__CHOKEPOINT_MAP);
    </script>
    <script src="crossing.js"></script>`}));
  await page.goto(base.href);
  const states = await page.evaluate(async () => {
    const strips = [...document.querySelectorAll('.cp-strip')];
    const poses = () => strips.map(strip => strip.getAnimations()
      .filter(a => a.effect.getKeyframes().some(frame => frame.transform))
      .map(a => a.animationName || 'walk'));
    const samples = [poses()];
    for (const stage of [4,12]) {
      document.getElementById('boot-fill').style.width = stage + '%';
      await Promise.resolve(); // Deliver the progress mutation before the next stage.
      samples.push(poses());
    }
    return samples;
  });
  const idle = [['cp-guard'],['cp-guard']], walking = [['walk'],['walk']];
  assert.deepEqual(states,[idle,walking,walking],'Only one animation may control each sprite transform');
  await page.waitForFunction(() => {
    const strips = [...document.querySelectorAll('.cp-strip')];
    return strips.length === 2 && strips.every(strip => {
      const animations = strip.getAnimations();
      return animations.length === 1 && animations[0].animationName === 'cp-guard';
    });
  },null,{timeout:3000});
  await page.close();
}

async function packages(page) {
  await page.goto(base+'#mods');
  await page.waitForSelector('#mod-list .empty');
  await page.setInputFiles('#map-file',{name:'invalid.cpmap',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(() => document.querySelector('#mod-status').textContent.includes('incompatible'));
  assert.equal(await page.locator('#mod-list [data-id]').count(),0);

  await page.setInputFiles('#map-file',example);
  await page.waitForSelector('#package-dialog[open]');
  assert.deepEqual(await page.evaluate(() => ChokepointMods.list()),[]);
  await page.click('#package-confirm');
  await page.waitForSelector('#mod-list .gold');
  await page.reload();
  await page.click('#mod-list .gold');
  const links = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a => a.href));
  assert.equal(links.length,2);
  for (const href of links) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('map'),'mod-kiln-gardens');
    assert(['defusal','hostage'].includes(url.searchParams.get('variant')));
  }
  await page.click('#close-map');
  await page.goto(base+'#all');
  await page.waitForSelector('.map-origin');
  assert.equal(await page.locator('#maps .card').count(),official.length+1);
  await page.goto(base+'#mods');
  await page.waitForSelector('#mod-list .gold');
  const toggle = '#mod-list button:not(.remove):not(.gold)';
  await page.click(toggle);
  await page.waitForSelector('#mod-list .gold',{state:'detached'});
  assert.equal(await page.evaluate(() => ChokepointMods.get('mod-kiln-gardens')),null);
  await page.click(toggle);
  await page.waitForSelector('#mod-list .gold');
  await page.setInputFiles('#map-file',example);
  await page.waitForSelector('#package-dialog[open]');
  assert.match(await page.textContent('#package-confirm'),/Remplacer|Replace/);
  await page.keyboard.press('Escape');
  await page.click('#mod-list .remove');
  await page.click('#package-confirm');
  await page.waitForSelector('#mod-list .empty');
  assert.deepEqual(await page.evaluate(() => ChokepointMods.list()),[]);
  assert.deepEqual(await page.evaluate(() => fetch('registry.json').then(r => r.json())),official);

  // Imported maps retain their origin label even with embedded artwork.
  const {square} = await import('./district-fixture.js');
  await page.setInputFiles('#map-file',{name:'square.cpmap',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(square()))});
  await page.click('#package-confirm');
  await page.waitForSelector('#mod-list .gold');
  await page.goto(base+'#all');
  const squareCard = page.locator('#maps [data-map="mod-square"]');
  assert.equal(await squareCard.locator('.map-origin').innerText(),'Local');
  assert.equal(await squareCard.getByText('HD',{exact:true}).count(),0);
}

async function run() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const errors = [];
    const page = await browser.newPage({locale:'fr-CA',reducedMotion:'reduce'});
    page.setDefaultTimeout(8000);
    page.on('pageerror',err => errors.push(String(err)));
    page.on('response',response => {if (response.status() >= 400) errors.push(response.url());});
    await page.goto(base+'?style=invalid');
    await multiplayerLink(page,'fr');
    await credits(page,true);
    await page.click('#play');
    await page.waitForSelector('#modes .card');
    assert.equal(await page.locator('#modes .card').count(),3);
    await gallery(page);
    await crossings(page);
    await crossingMotion(browser);
    await page.goto(base+'#options');
    assert.equal(await page.locator('#style').count(),0);
    await page.selectOption('#map-language','en');
    await page.setViewportSize({width:390,height:844});
    await page.goto(base+'#home');
    await multiplayerLink(page,'en');
    await credits(page,false);
    await gallery(page);
    await packages(page);
    await page.goto(base+'index.html?map=proving-grounds&variant=practice');
    await page.waitForSelector('body[data-page="all"] #maps [data-map="proving-grounds"]');
    for (const map of ['furnace','mod-missing']) {
      await page.goto(base+'chokepoint.html?map='+map+'&variant=defusal');
      await page.locator('#boot a').click();
      await page.waitForSelector('#play');
    }
    assert.deepEqual(errors,[]);
    console.log('Launcher: 26 maps, 92 variants, search, Extras, localization, weather, mobile layout and local map management passed.');
  } finally { await browser.close(); }
}
run().catch(err => { console.error(err); process.exitCode=1; });
