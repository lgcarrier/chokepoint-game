// Exercise the public entry points against a running Chokepoint build.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const official = require('../registry.json');
const { version } = require('../package.json');
const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const example = path.join(__dirname, '../examples/kiln-gardens.cpmap');

async function multiplayerLink(page, lang) {
  const link = page.locator('#play + #multiplayer');
  await link.waitFor();
  assert.equal(await link.textContent(),lang === 'fr' ? 'Jouer en multijoueur' : 'Play Multiplayer');
  assert.equal(await link.getAttribute('href'),'https://chokepoint-multiplayer.aidaredevils.chatgpt.site/?lang='+lang);
}

async function menuVersion(page) {
  const entry = await page.request.get(new URL('engine/start.js', base).href);
  const build = /window\.CPGameplayBuild\s*=\s*'([a-f0-9]{20})'/.exec(await entry.text())?.[1];
  assert.ok(build, 'Missing gameplay build ID');
  const label = page.locator('#home .game-version');
  await label.waitFor({state:'visible'});
  assert.equal(await label.innerText(), 'v'+version+' · '+build.slice(0,8));
  assert.equal(await label.getAttribute('title'), build);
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

async function quickPlay(page) {
  const fr = await page.evaluate(() => CZMapLanguage.language === 'fr');
  assert.equal(await page.locator('#extras, a[href="#extras"]').count(),0);
  assert.equal(await page.locator('#learn[href*="map=proving-grounds"]').count(),1);
  await page.click('#play');
  await page.waitForSelector('#full-modes .card');
  assert.deepEqual(await page.locator('#modes .card').evaluateAll(links => links.map(a=>a.hash)),
    ['#solo','#defusal','#hostage','#vip']);
  const quick = page.locator('#modes a[href="#solo"]');
  assert.equal(await quick.locator('.mode-label').textContent(),fr ? 'Partie rapide' : 'Quick play');
  assert.equal(await quick.locator('strong').textContent(),fr ? 'Missions en une manche' : 'Single-round missions');
  assert.equal(await quick.locator('small').textContent(),fr ? '50 missions · 25 cartes · 1 manche' : '50 missions · 25 maps · 1 round');
  assert.equal(await page.locator('.full-heading h3').textContent(),fr ? 'Parties complètes' : 'Full matches');
  assert.match(await page.locator('.full-heading p').textContent(),/16/);
  assert.deepEqual(await page.locator('#full-modes small').evaluateAll(nodes=>nodes.map(el=>+el.textContent.split(' · ')[1].split(' ')[0])),[26,21,3]);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await quick.click();
  const random = page.locator('#random-mission');
  await random.waitFor();
  assert.equal(await random.locator('span').textContent(),fr ? 'Mission au hasard' : 'Play a random mission');
  assert.equal(await page.locator('#match-rules').isVisible(),false);
  await page.fill('#map-search','Furnace');
  assert(await random.isDisabled());
  await page.click('#clear-filters');
  await page.fill('#map-search',fr ? 'Forces spéciales' : 'Spec-Ops');
  assert.equal(await page.locator('#maps a:visible').count(),25);
  await page.fill('#map-search',fr ? 'Escorte de VIP' : 'VIP Escort');
  assert.equal(await page.locator('#maps a:visible').count(),2);
  // Return the same URL as Change mission. Gameplay itself is covered by test:solo:missions.
  const game = base+'chokepoint.html?*';
  await page.route(game, route => {
    const url = new URL(route.request().url());
    const params = new URLSearchParams({map:url.searchParams.get('map'),variant:url.searchParams.get('variant')});
    return route.fulfill({status:302,headers:{location:base+'index.html?'+params+'#solo'}});
  });
  await page.fill('#map-search','Winter Ascent');
  assert.equal(await page.locator('#maps a:visible').count(),1);
  await random.click();
  await page.waitForURL(url => url.searchParams.get('variant') === 'frontenac_funicular_breach' && url.hash === '#solo');
  await page.waitForSelector('#maps a[data-variant="frontenac_funicular_breach"]:focus');
  assert.equal(await page.inputValue('#map-search'),'Winter Ascent');
  await page.fill('#map-search','Merc');
  await page.click('#all-link');
  await page.click('#back');
  assert.equal(await page.inputValue('#map-search'),'Merc');
  const target = page.locator('#maps a[data-variant="beton_garage_breach"]');
  await target.evaluate(el => el.scrollIntoView({block:'center'}));
  const scroll = await page.evaluate(()=>scrollY);
  await target.click();
  await page.waitForURL(url => url.searchParams.get('variant') === 'beton_garage_breach' && url.hash === '#solo');
  await page.waitForSelector('#maps a[data-variant="beton_garage_breach"]:focus');
  assert.equal(await page.inputValue('#map-search'),'Merc');
  assert.equal(await page.evaluate(()=>scrollY),scroll);
  await page.unroute(game);
  await page.click('#back');
  assert.equal(new URL(page.url()).hash,'#modes');
  await page.goto(base+'#extras');
  await page.waitForSelector('body[data-page=solo] #maps .card');
  assert.equal(new URL(page.url()).hash,'#solo');
}

async function gallery(page) {
  const counts = {defusal:26,hostage:21,vip:3,solo:50,all:28};
  for (const [group,count] of Object.entries(counts)) {
    await page.goto(base+'#'+group);
    await page.waitForSelector('#maps .card');
    const cards = await page.locator('#maps .card').evaluateAll(nodes => Promise.all(nodes.map(async node => {
      const img = node.querySelector('img');
      await img.decode();
      const url = node.href && new URL(node.href);
      return {
        id:node.dataset.map, variant:node.dataset.variant, title:node.querySelector('strong').firstChild.textContent,
        place:node.querySelector('.mission-map')?.textContent, role:node.querySelector('.mission-role')?.textContent,
        summary:node.querySelector('p')?.textContent,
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
      if (group === 'solo') {
        const mission = entry.variants.find(v => v.id === card.key);
        assert.equal(card.title,mission.names[locale]);
        assert.equal(card.place,entry.names[locale]);
        const roles = locale === 'fr' ? {OPS:'Forces spéciales',MRC:'Mercenaires'} : {OPS:'Spec-Ops',MRC:'Mercs'};
        const modes = locale === 'fr' ? {defusal:'Désamorçage',hostage:'Sauvetage d’otages',vip:'Escorte de VIP'}
          : {defusal:'Bomb Defusal',hostage:'Hostage Rescue',vip:'VIP Escort'};
        assert.equal(card.role,roles[mission.side]+' · '+modes[mission.objective]);
        assert.equal(card.summary,mission.summary[locale]);
      } else assert.equal(card.title,entry.names[locale]);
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
  assert.equal(expected.length,101);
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
  await page.click('#maps [data-map="yokocho"]');
  const district = page.locator('#map-dialog [data-weather-for="yokocho"]');
  assert.deepEqual(await district.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),
    ['coastal-wind','rainstorm','winter','snowstorm']);
  assert.equal(await district.locator('[value=winter]').textContent(),
    await page.evaluate(()=>CZMapLanguage.language) === 'fr' ? 'Hiver · Neige légère' : 'Winter · Light snow');
  await district.selectOption('winter');
  await page.selectOption('#map-dialog [data-time-for="yokocho"]','custom');
  await page.selectOption('#map-dialog [data-hour-for="yokocho"]','0');
  const yokocho = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a=>a.href));
  assert.equal(yokocho.length,4);
  for (const href of yokocho) {
    const url = new URL(href);
    assert.equal(url.searchParams.get('map'),'yokocho');
    assert.equal(url.searchParams.get('layer'),'winter');
    assert.equal(url.searchParams.get('hour'),'0');
  }
  await page.click('#close-map');
  await page.fill('#map-search','frimas');
  assert.equal(await page.locator('#maps .card:visible').count(),1);
  await page.click('#maps .card:visible');
  await page.selectOption('#map-dialog [data-weather-for]','summer');
  await page.selectOption('#map-dialog [data-time-for]','dawn');
  const links = await page.locator('#map-activities a').evaluateAll(nodes => nodes.map(a => a.href));
  assert.equal(links.length,5);
  assert(links.some(href => new URL(href).searchParams.get('variant') === 'hostage'));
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
        if (map.id === 'abyss' || map.id === 'yokocho') {
          const side = variant.side || team;
          const rescue = scene.dataset.mode === 'hostage' && side === 'OPS';
          const follower = map.id === 'abyss' ? 'field_biologist' : 'dr_nakamura';
          const actor = scene.querySelector('.cp-follower .cp-strip');
          if (scene.dataset.side !== side || scene.dataset.scene !== map.id ||
              !scene.style.getPropertyValue('--poster').includes('/vintage-maps/'+map.id+'.jpg') ||
              !scene.style.getPropertyValue('--deck').includes('/loading/decks/'+map.id+'.webp') ||
              scene.dataset.weather !== (map.id === 'abyss' ? 'bubbles' : 'rain') ||
              (rescue ? !actor?.style.backgroundImage.includes('/'+follower+'.webp') : actor))
            throw Error('Wrong loading scene for '+variant.url+' and '+team);
        }
        for (const value of ['--poster','--deck','--weather']) files.add(scene.style.getPropertyValue(value));
        for (const actor of scene.querySelectorAll('.cp-strip')) files.add(actor.style.backgroundImage);
        scene.remove();
      }
    }
    const district = maps.find(map=>map.id==='yokocho');
    for (const [layer,weather] of Object.entries({'coastal-wind':'none',rainstorm:'rain',winter:'snow',snowstorm:'snow'})) {
      CPCrossing.depart(district.id,district.variants[0],new URLSearchParams({layer}));
      const scene = document.querySelector('.cp-crossing');
      if (scene.dataset.weather !== weather || !!scene.querySelector('.cp-sky') !== (weather !== 'none'))
        throw Error('Wrong Yokocho loading weather for '+layer);
      scene.remove();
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
    await menuVersion(page);
    await credits(page,true);
    await quickPlay(page);
    await gallery(page);
    await crossings(page);
    await crossingMotion(browser);
    await page.goto(base+'#options');
    assert.equal(await page.locator('#style').count(),0);
    await page.selectOption('#map-language','en');
    await page.setViewportSize({width:390,height:844});
    await page.goto(base+'#home');
    await multiplayerLink(page,'en');
    await menuVersion(page);
    await credits(page,false);
    await quickPlay(page);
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
    console.log('Launcher: 28 maps, 101 variants, quick play, mission navigation, localization, weather, mobile layout and local map management passed.');
  } finally { await browser.close(); }
}
run().catch(err => { console.error(err); process.exitCode=1; });
