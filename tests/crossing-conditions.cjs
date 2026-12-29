'use strict';
// Run against a served build with CHOKEPOINT_URL=... node tests/crossing-conditions.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');

async function departures(){
  const maps=await (await fetch('registry.json')).json();
  const custom=['beton','ruelle','sugar-shack','gorge','spillway','line42','ferry'];
  const fixed={abyss:'bubbles','dry-dock':'embers',chasm:'snow',isotope:'rain',
    nocturne:'embers',nightshift:'snow',switchback:'rain',marquee:'embers'};
  const phases={6:'dawn',12:'day',18:'dusk',22:'night'};
  const effects={rainstorm:'rain','coastal-rain':'rain',winter:'snow',snowstorm:'snow',sandstorm:'sand',autumn:'leaves'};
  const files=new Set(), decks=new Set(), posters=new Set(), boots=[];
  let count=0;
  for(const map of maps){
    const {id,variants:[variant]}=map;
    const baseLayer=map.coastalWind?'coastal-wind':'clear';
    const layers=map.timeOfDay?[baseLayer,...CPMapLinks.weatherLayers(map)]:[];
    for(const layer of [null,...layers]){
      const looks={};
      const hours=layer||!map.timeOfDay?[null,6,12,18,22]:[null];
      for(const hour of hours){
        const url=layer ? CPMapLinks.mapURL(map,variant,undefined,layer,hour) : new URL(variant.url,document.baseURI);
        if(!map.timeOfDay && hour!==null)url.searchParams.set('hour',hour);
        url.searchParams.set('team','OPS');
        const check=(ok,why)=>{if(!ok)throw Error(url.search+' '+why)};
        CPCrossing.depart(id,variant,url.searchParams);
        const root=document.querySelector('body > .cp-crossing');
        check(root,'missing departure');
        const {phase,light,weather}=root.dataset;
        const selected=layer||map.defaultWeather||baseLayer;
        const expected=fixed[id]||effects[selected]||'none';
        check(light && (!hour||phase===phases[hour]),'light='+light+' phase='+phase);
        check(weather===expected,'weather='+weather+' expected '+expected);
        check(root.hasAttribute('data-ambient')===!map.timeOfDay,'incorrect ambient lighting');
        check(!root.getAnimations({subtree:true}).length,'animation with reduced motion');
        const file=key=>{
          const src=root.style.getPropertyValue(key).match(/url\("([^"]+)"\)/)?.[1];
          check(src,'missing '+key);
          files.add(src);
          return src;
        };
        const poster=file('--poster'),deck=file('--deck');
        const sky=root.querySelector('.cp-sky');
        check(!!sky===(weather!=='none'),'missing or unexpected weather overlay');
        if(sky)file('--weather');
        if(custom.includes(id))check(deck.endsWith('/loading/decks/'+id+'.webp'),'wrong deck '+deck);
        if(id==='frontenac')check(deck.endsWith('/frimas-terrace.webp')===
          ['summer','autumn','rainstorm'].includes(layer),'wrong terrace '+deck);
        if(!layer){decks.add(deck);posters.add(poster)}
        const floor=getComputedStyle(root.querySelector('.cp-deck'),'::before');
        check(floor.backgroundImage.includes(deck),'deck not applied');
        // Count actual light changes, even when one painting serves multiple hours.
        const styles=[getComputedStyle(root),getComputedStyle(root,'::before'),getComputedStyle(root,'::after'),
          floor,...Array.from(root.children,el=>getComputedStyle(el))];
        looks[hour]=JSON.stringify(styles.map(s=>[s.backgroundImage,s.backgroundColor,s.opacity,s.filter,s.boxShadow]));
        if(['gorge/rainstorm/6','sandstone/sandstorm/12','ferry/snowstorm/18','frontenac/autumn/22']
          .includes([id,layer,hour].join('/')))boots.push({url:url.href,phase,light,weather,deck,poster});
        for(const el of root.querySelectorAll('.cp-strip,.cp-signal,.cp-signal-detail,.cp-charge'))
          for(const m of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g))files.add(m[1]);
        root.remove();
        count++;
      }
      if(hours.length>1 && new Set([looks[6],looks[12],looks[18],looks[22]]).size!==4)
        throw Error(id+' '+layer+' did not distinguish dawn, noon, dusk and night');
    }
  }
  for(const src of files){
    const image=new Image();
    image.src=src;
    await image.decode().catch(()=>{throw Error('Cannot decode '+src)});
  }
  return {maps:maps.length,decks:decks.size,posters:posters.size,files:files.size,count,boots};
}

async function check(browser){
  const page=await browser.newPage({reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.request().resourceType()==='image')errors.push(r.url())});
  await page.goto(base.href);
  const {maps,decks,posters,files,count,boots}=await page.evaluate(departures);
  assert.deepEqual({maps,decks,posters},{maps:32,decks:32,posters:32});
  assert.equal(boots.length,4);
  // Keep the game entry intact but hold the engine before it creates WebGL.
  await page.route(new URL('engine/runtime.js',base).href,route=>route.fulfill({
    contentType:'application/javascript',body:'await new Promise(()=>{});'
  }));
  for(const [i,{url,...expected}] of boots.entries()){
    const reduced=i%2===1;
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    await page.goto(url);
    const {moving,...actual}=await page.locator('#boot.cp-traversing .cp-crossing').evaluate(root=>{
      const {phase,light,weather}=root.dataset;
      const deck=getComputedStyle(root.querySelector('.cp-deck'),'::before').backgroundImage;
      const poster=getComputedStyle(root).backgroundImage;
      return {phase,light,weather,deck:deck.match(/url\("([^"]+)"\)/)[1],
        poster:poster.match(/url\("([^"]+)"\)/)[1],moving:root.getAnimations({subtree:true}).length>0};
    });
    assert.deepEqual(actual,expected,url);
    assert.equal(moving,!reduced,url);
  }
  assert.deepEqual(errors,[]);
  console.log('Loading conditions passed',maps,'maps,',count,'departures,',files,'images,',boots.length,'boots');
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
