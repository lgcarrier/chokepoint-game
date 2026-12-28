// Start the local D8 authoring server before running this smoke test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const base=process.env.D8_STUDIO_URL||'http://127.0.0.1:8773/';
const out='output/whole-operators/d8-view-test/';
mkdirSync(out,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1376,height:864}});
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error)});
    page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
    page.setDefaultTimeout(13000);
    const evalUI=async()=>page.evaluate(()=>({
      skin:document.querySelector('#skin').value,
      item:document.querySelector('#item').value,
      clip:document.querySelector('#clip').value,
      angle:document.querySelector('#dir').value,
      pitch:document.querySelector('[data-elevation][aria-pressed=true]').dataset.elevation,
      current:document.querySelector('#current').dataset.src,
      candidate:document.querySelector('#candidate').dataset.src,
      status:document.querySelector('#status').textContent,
      source:document.querySelector('#source').textContent,
      tick:document.querySelector('#tick').textContent
    }));
    const ready=()=>page.waitForFunction(()=>document.querySelector('#current').dataset.src&&document.querySelector('#candidate').dataset.src);
    const snapshot=async name=>{
      await ready();
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('#timeline canvas')).every(c=>{
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return pixels.some((v,i)=>i%4===3&&v>100);
      }));
      await page.screenshot({path:out+name+'.png',fullPage:true});
      const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('body,main,.camera,.bar,figcaption,#timeline,footer,.transport,.tag,button')).filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>[el.tagName,el.id,el.className,el.clientWidth,el.scrollWidth]));
      assert.deepEqual(overflow,[],name+' overflow '+JSON.stringify(overflow));
    };
    const choose=async(selector,value)=>{
      if(selector==='#item'&&!await page.isVisible(selector)){
        await page.click('#items [data-item="'+value+'"]');
        return;
      }
      await page.selectOption(selector,value);
      await page.locator(selector).blur();
    };
    const catalog=await (await page.request.get(base+'catalog.json')).json();
    const variants=catalog.variants;
    const expectedSource=(skin,item,key)=>catalog.items.find(row=>row.skin===skin&&row.item===item).ready.includes(key)?'paint':'guide';
    await page.goto(base+'?tick=3');
    await snapshot('default');
    assert.equal(await page.locator('#skin option').count(),catalog.skins.length);
    assert.equal(await page.locator('#item option').count(),variants.length);
    assert.equal(await page.locator('#items button').count(),variants.length);
    assert.match((await evalUI()).candidate,/^\/paint\/cold_front\/moretti_twin_40\/crouchWalk\/level\/1\/3.png/);
    await page.click('#guide');await ready();
    assert.match((await evalUI()).candidate,/^\/guide\//);
    assert.equal((await evalUI()).status,'D8 available');
    await page.click('#guide');
    await page.click('#ref');
    await page.waitForSelector('#sheet-image');
    assert.match(await page.getAttribute('#sheet-image','src'),/\/moretti_twin_40.png$/);
    await page.click('#costume-ref');
    await page.waitForSelector('#sheet-image');
    assert.match(await page.getAttribute('#sheet-image','src'),/\/costume.png$/);
    if(catalog.originals?.includes('cold_front')){
      await page.click('#original-ref');
      await page.waitForSelector('#sheet-image');
      assert.match(await page.getAttribute('#sheet-image','src'),/\/original.png$/);
      assert.equal(await page.getAttribute('#original-ref','aria-pressed'),'true');
    }
    await page.keyboard.press('Escape');
    for(const pitch of ['top','bottom','above','below','level']){
      await page.click('[data-elevation="'+pitch+'"]');
      await ready();
      const s=await evalUI();
      const pole=pitch==='top'||pitch==='bottom';
      assert.ok(s.candidate.endsWith('/'+pitch+'/'+(pole?0:1)+'/3.png'));
      assert.ok(s.current.endsWith('/level/1/3.png'));
      if(pitch==='top')await snapshot('overhead');
    }
    await page.keyboard.press('ArrowRight');
    assert.equal((await evalUI()).tick,'Tick 4 / 8');
    await page.keyboard.press('8');
    assert.equal((await evalUI()).tick,'Tick 8 / 8');
    await page.keyboard.press('ArrowDown');
    assert.equal((await evalUI()).angle,'2');
    await page.click('#play');
    await page.waitForFunction(()=>document.querySelector('#tick').textContent!=='Tick 8 / 8');
    await page.keyboard.press('Space');
    assert.equal(await page.textContent('#play span'),'Play');
    await page.click('#painted');
    const painted=catalog.items.filter(r=>r.skin==='cold_front'&&r.painted).length;
    assert.equal(await page.locator('#items button').count(),painted);
    await page.click('#all');
    await page.fill('#search','suppressed');
    await page.click('#items [data-item="kestrel_m4_suppressed"]');
    await page.fill('#search','');
    await choose('#clip','crouchWalkReload');
    await choose('#stage','2');
    await choose('#stride','7');
    await snapshot('reload');
    const current=await evalUI();
    assert.equal(current.tick,'Tick 24 / 24');
    const reload=expectedSource(current.skin,current.item,'crouchWalkReload/level/2/24');
    assert.equal(current.source,reload==='paint'?'D8 repaint':'3D guide');
    assert.equal(current.status,reload==='paint'?'Level':'D8 pending');
    assert.ok(current.candidate.endsWith('/crouchWalkReload/level/2/24.png'));
    await page.click('#job');
    await page.waitForSelector('#job-data');
    const id=await page.textContent('#job-id');
    assert.ok(id);
    assert.ok((await page.inputValue('#command')).includes(id));
    assert.ok(page.url().includes('job=1'));
    await page.screenshot({path:out+'job.png'});
    await page.reload();
    await page.waitForSelector('#job-data');
    assert.equal(await page.textContent('#job-id'),id);
    await page.keyboard.press('Escape');
    await page.click('#loop');
    await page.click('#after');
    assert.equal((await evalUI()).tick,'Tick 17 / 24');
    await page.click('#loop');
    await choose('#skin','navtac');
    await choose('#item','frag_grenade');
    await choose('#clip','throw');
    await choose('#dir','6');
    await page.click('[data-elevation="below"]');
    await snapshot('grenade');
    const pending=await evalUI();
    assert.ok(pending.current.endsWith('/navtac/frag_grenade/throw/level/6/1.png'));
    const source=expectedSource('navtac','frag_grenade','throw/below/6/1');
    assert.equal(pending.candidate,'/'+source+'/navtac/frag_grenade/throw/below/6/1.png');
    const game=new URL(await page.getAttribute('#game','href'));
    assert.equal(game.searchParams.get('item'),'frag_grenade');
    assert.equal(game.searchParams.get('elevation'),'below');
    assert.equal(game.searchParams.get('tick'),'1');
    await choose('#item','unarmed');
    await choose('#clip','death');
    await page.keyboard.press('4');
    await snapshot('fall');
    const shield=variants.find(v=>v.startsWith('ballistic_shield_'));
    await choose('#item',shield);
    await choose('#clip','raisedWalk');
    await snapshot('shield');
    await choose('#item','moretti_twin_40');
    await choose('#clip','walkFireLeft');
    for(const [width,height] of [[1110,768],[954,720],[815,730],[680,760],[390,844],[320,640]]){
      await page.setViewportSize({width,height});
      await snapshot('width-'+width);
    }
    await page.click('#refresh');
    await page.waitForFunction(()=>!document.getElementById('refresh').disabled);
    await ready();
    for(const skin of catalog.skins){
      await choose('#skin',skin);
      const addresses=await page.locator('#item option').evaluateAll(options=>options.map(x=>x.value).sort());
      assert.deepEqual(addresses,catalog.items.filter(r=>r.skin===skin).map(r=>r.item).sort());
    }
    await choose('#skin','cold_front');
    await choose('#item','moretti_twin_40');
    await choose('#clip','crouchWalk');
    await choose('#dir','7');
    await page.click('[data-elevation="top"]');
    await ready();
    const rotated=await evalUI();
    assert.ok(rotated.current.endsWith('/cold_front/moretti_twin_40/crouchWalk/level/7/1.png'));
    assert.ok(rotated.candidate.endsWith('/cold_front/moretti_twin_40/crouchWalk/top/0/1.png'));
    await page.setViewportSize({width:1376,height:864});
    await page.goto(base+'?gallery=1');
    await page.waitForSelector('#gallery[open]');
    const grid='#gallery-grid button';
    const paintedKeys=catalog.items.flatMap(row=>[...new Set(row.ready.map(key=>key.split('/')[0]))].map(clip=>[row.skin,row.item,clip].join('/')));
    const identifiers=()=>page.locator(grid).evaluateAll(buttons=>buttons.map(b=>[b.dataset.skin,b.dataset.item,b.dataset.clip].join('/')));
    const originals=await identifiers();
    const roster=new Set(catalog.items.filter(row=>row.painted).map(row=>row.skin));
    assert.deepEqual(new Set(originals.map(key=>key.split('/')[0])),roster);
    await page.waitForFunction(()=>[...document.querySelectorAll('#gallery-grid img')].slice(0,10).every(image=>image.naturalWidth>0));
    await page.screenshot({path:out+'gallery.png'});
    await page.click('#reused');
    const aliases=await identifiers();
    assert.deepEqual([...originals,...aliases].sort(),paintedKeys.sort());
    assert.ok((await page.textContent('#recovery-info')).includes('recovery'));
    if(aliases.length){
      await page.locator(grid).first().click();
      await ready();
      const shared=await evalUI();
      assert.match(shared.candidate,/^\/paint\//);
      if(catalog.items.find(row=>row.skin===shared.skin&&row.item===shared.item).actions[shared.clip].strideCount){
        assert.equal(await page.getAttribute('#loop','aria-pressed'),'true');
      }
      await page.click('#painted-clips');
    }
    await page.click('#originals');
    await page.fill('#gallery-search','no matching operator');
    assert.equal(await page.locator(grid).count(),0);
    await page.fill('#gallery-search','Cold Front');
    assert.ok(await page.locator(grid).count()>0);
    await page.click('#gallery .close');
    await page.click('#painted');
    await page.fill('#search','impossible match');
    for(const skin of roster){
      await page.click('#painted-clips');
      const target=page.locator(grid+'[data-skin="'+skin+'"]').first();
      const targetClip=await target.getAttribute('data-clip');
      await target.click();
      await ready();
      const jump=await evalUI();
      assert.equal(jump.skin,skin);
      assert.equal(jump.clip,targetClip);
      assert.match(jump.candidate,/^\/paint\//);
      assert.equal(await page.textContent('#play span'),'Pause');
      assert.equal(await page.getAttribute('#proof','href'),'/proof.html?skin='+skin+'&item='+jump.item);
      assert.equal(await page.inputValue('#search'),'');
      assert.equal(await page.getAttribute('#all','aria-pressed'),'true');
      if(skin==='gi_7'||skin==='navtac')await snapshot('painted-'+skin);
    }
    await page.setViewportSize({width:390,height:844});
    await page.click('#painted-clips');
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('#gallery-grid img')).slice(0,6).every(image=>image.naturalWidth>0));
    await page.screenshot({path:out+'gallery-mobile.png'});
    for(const w of [390,320]){
      await page.setViewportSize({width:w,height:720});
      assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('#gallery, #gallery-grid, .gallery-tools, #gallery-grid button')).every(e=>e.scrollWidth<=e.clientWidth+2)),true);
      assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#gallery-grid button')].every(b=>b.scrollHeight<=b.clientHeight+2)),true);
    }
    // Compare actual draw widths at the pole, where a long barrel forces
    // the reference renderer to fit a larger area in the same PNG cell.
    await page.setViewportSize({width:1376,height:864});
    await page.addInitScript(()=>{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(...args){
        if(this.canvas.id)this.canvas.drawWidth=args[3];
        return draw.apply(this,args);
      };
    });
    const path='/guide/navtac/apex_338/walk/top/0/1.png';
    const header=page.waitForResponse(r=>r.url().endsWith(path));
    await page.goto(base+'?skin=navtac&item=apex_338&clip=walk&elevation=top&dir=4&tick=1');
    await ready();
    if((await evalUI()).source==='D8 repaint')await page.click('#guide');
    const zoom=Number((await header).headers()['x-d8-zoom']);
    assert.ok(zoom>1);
    await snapshot('guide-zoom');
    const ratio=await page.evaluate(()=>document.querySelector('#candidate').drawWidth/document.querySelector('#current').drawWidth);
    assert.ok(Math.abs(ratio-zoom)<1e-5);
    const proof=await page.request.get(new URL(await page.getAttribute('#proof','href'),base).href);
    assert.ok(proof.ok());
    console.log('Guide zoom compensation verified at '+zoom.toFixed(3)+'× and proof book link resolved.');
    assert.deepEqual(errors,[]);
    console.log('Gallery passed for '+originals.length+' painted clips, '+aliases.length+' recovery-only clips and '+roster.size+' operators.');
    console.log('Studio passed for '+catalog.skins.length+' skins, '+variants.length+' variants, camera and playback, stages, shields, equipment, jobs, references, links and responsive layouts.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
