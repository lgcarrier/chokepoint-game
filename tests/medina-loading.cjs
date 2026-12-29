'use strict';
// Run against a served package with CHOKEPOINT_URL=... node tests/medina-loading.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
const tannery=['Tannery rooftops · Site A','Toits de la tannerie · Site A'];
const shots={
  defusal:['',tannery],
  hostage:['-riad',['Riad courtyard','Cour du riad']],
  medina_gallery_hold:['-gallery',['Cedar gallery · Site B','Galerie de cèdre · Site B']],
  medina_rooftop_sweep:['-roofs',tannery]
};
const skies=[
  ['','day'], ['hour=05','night'], ['hour=6','twilight'], ['hour=18','twilight'],
  ['hour=19','night'], ['hour=24','day'], ['layer=heat-wave&hour=14','heat'],
  ['layer=coastal-rain&hour=6','rain',true], ['layer=rainstorm&hour=12','rain',true],
  ['weather=tropical-storm&timeOfDay=23','night',true]
];
const poster=(id,light)=>'loading/posters/medina'+shots[id][0]+(light==='day'?'':'-'+light)+'.webp';

async function check(browser){
  const page=await browser.newPage({locale:'en-CA',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const maps=await (await page.request.get(new URL('registry.json',base).href)).json();
  const map=maps.find(m=>m.id==='medina');
  assert.deepEqual(map.variants.map(v=>v.id).sort(),Object.keys(shots).sort());
  await page.goto(base.href);
  const files=new Set(['loading/decks/medina.webp','loading/medina-lantern.webp']);
  for(const variant of map.variants)for(const [query,light,rain=false] of skies){
    const scene=await page.evaluate(({variant,query})=>{
      CPCrossing.depart('medina',variant,new URLSearchParams(query));
      const root=document.querySelector('body > .cp-crossing');
      const result={
        poster:getComputedStyle(root).backgroundImage,
        deck:getComputedStyle(root.querySelector('.cp-deck'),'::before').backgroundImage,
        weather:root.dataset.weather, sky:!!root.querySelector('.cp-sky'), light:root.dataset.light,
        hidden:root.getAttribute('aria-hidden')
      };
      root.remove();
      return result;
    },{variant,query});
    const file=poster(variant.id,light);
    assert(scene.poster.includes('/'+file),variant.id+' '+query+' expected '+file);
    assert(scene.deck.includes('/loading/decks/medina.webp'));
    assert.equal(scene.weather,rain?'rain':'none',query);
    assert.equal(scene.sky,rain,query);
    assert.equal(scene.light,light,query);
    assert.equal(scene.hidden,'true');
    files.add(file);
  }
  await page.evaluate(async files=>{
    for(const file of files){
      const image=new Image();
      image.src='assets/launcher/'+file;
      await image.decode().catch(()=>{throw Error('Cannot decode '+file)});
    }
  },[...files]);

  // Keep the real game entry and boot UI. Pause before WebGL starts so each
  // milestone can be checked even when all equipment is cached.
  await page.route(new URL('engine/runtime.js',base).href,route=>route.fulfill({
    contentType:'application/javascript',body:'await new Promise(()=>{});'
  }));
  for(const [i,lang] of ['en','fr'].entries()){
    await page.evaluate(lang=>CZMapLanguage.choose(lang),lang);
    await page.emulateMedia({reducedMotion:i?'reduce':'no-preference'});
    for(const variant of map.variants){
      const url=new URL(variant.url,base);
      url.searchParams.set('team',variant.side==='OPS'?'MRC':'OPS');
      url.searchParams.set('hour','23');
      await page.goto(url.href);
      const root=page.locator('.chokepoint-game #boot.cp-traversing .cp-crossing');
      const boot=await root.evaluate(async root=>{
        const stage=async value=>{
          document.getElementById('boot-fill').style.width=value+'%';
          await Promise.resolve();
          return root.querySelector('[role=status]').textContent;
        };
        const lanterns=[...root.querySelectorAll('.cp-signal,.cp-signal-detail')].map(el=>{
          const style=getComputedStyle(el);
          return [style.backgroundImage.includes('/loading/medina-lantern.webp'),style.animationName!=='none'];
        });
        const route=await stage(12), next=await stage(24);
        CPCrossing.preload(3,40);
        const loading=await stage(34);
        await stage(100);
        const progress=root.querySelector('[role=progressbar]').getAttribute('aria-valuenow');
        const result={lanterns,route,next,loading,progress,side:root.dataset.side,
          poster:getComputedStyle(root).backgroundImage,mode:root.querySelector('.cp-crossing-mode').textContent,
          animations:root.getAnimations({subtree:true}).length};
        CPCrossing.finish(true);
        return result;
      });
      assert(boot.poster.includes('/'+poster(variant.id,'night')));
      assert.deepEqual(boot.lanterns,[[true,!i],[true,!i]]);
      if(i)assert.equal(boot.animations,0);
      assert.equal(boot.side,variant.side||'OPS');
      assert.equal(boot.route,shots[variant.id][1][i]);
      if(variant.id==='hostage')assert.equal(boot.next,i?'Porte sud':'South gate');
      if(variant.names)assert(boot.mode.includes(variant.names[lang]));
      assert.match(boot.loading,/3 \/ 40/);
      assert.equal(boot.progress,'98');
      await page.locator('.cp-crossing').waitFor({state:'detached'});
      assert(await page.locator('#boot').isHidden());
    }
  }
  // Private rooms show the selected objective before the seat is admitted.
  // A guest in a numbered custom slot can still switch teams in the lobby.
  const rooms=[
    ['defusal','versus','host','disarm','sonder_9'],
    ['defusal','versus','join','deliver','free_rifles-c4'],
    ['hostage','coop','guest','rescue','sonder_9'],
    ['hostage','versus','join','guard','free_rifles']
  ];
  for(const [variant,localMatch,access,task,skin] of rooms){
    const url=new URL('chokepoint.html',base);
    url.search=new URLSearchParams({map:'medina',variant,localMatch,private:access});
    await page.goto(url.href);
    const boot=await page.locator('#boot.cp-traversing .cp-crossing').evaluate(root=>({
      task:root.dataset.task,
      poster:getComputedStyle(root).backgroundImage,
      leader:root.querySelector('.cp-leader .cp-strip').style.backgroundImage,
      follower:root.querySelector('.cp-follower .cp-strip')?.style.backgroundImage
    }));
    assert.equal(boot.task,task);
    assert(boot.poster.includes('/'+poster(variant,'day')));
    assert(boot.leader.includes('/loading/'+skin+'.webp'));
    if(task==='rescue')assert(boot.follower.includes('/loading/marina.webp'));
    else assert.equal(boot.follower,undefined);
  }
  assert.deepEqual(errors,[]);
  console.log('Medina loading passed',files.size,'images,',map.variants.length*skies.length,
    'departures, 8 Solo boots and',rooms.length,'multiplayer boots');
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
