// With the operator inspector, npm run studio:operators and motion sheets.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const out='output/whole-operators/d8-roster/qa/';
mkdirSync(out,{recursive:true});
const studio=process.env.D8_STUDIO_URL||'http://127.0.0.1:8773/';
const inspector=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1350,height:910}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto(new URL('proof.html?skin=gi_7&item=kestrel_m4',studio).href);
    await page.locator('#clips a').first().waitFor({timeout:7000});
    await page.screenshot({path:out+'poses.png'});
    const stats=await page.evaluate(async()=>{
      const {items}=await (await fetch('/catalog.json')).json();
      let count=0;
      const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      ctx.canvas.width=192;ctx.canvas.height=128;
      // Decode one WebP at a time. Sample each cell for a nonblank silhouette.
      for(const {skin,item,actions} of items){
        const img=new Image();
        img.src='/proof/'+skin+'/'+item+'.webp';
        await img.decode();
        const n=Object.values(actions).reduce((total,c)=>total+c.count,0);
        if(img.width!==16*192||img.height!==128*Math.ceil(n/16))throw Error(img.src);
        for(let i=0;i<n;i++){
          ctx.clearRect(0,0,192,128);
          ctx.drawImage(img,(i%16)*192,Math.floor(i/16)*128,192,128,0,0,192,128);
          const rgba=ctx.getImageData(0,0,192,128).data;
          let area=0;
          for(let j=3;j<rgba.length;j+=4)if(rgba[j]>118)area++;
          if(area<200)throw Error(img.src+' blank tile '+i);
          count++;
        }
        img.removeAttribute('src');
      }
      return {count,pairs:items.length};
    });
    assert.equal(stats.pairs,320);
    assert.equal(stats.count,83704);
    console.log('Proof WebPs',stats);
    await page.fill('#filter','walk reload');
    await page.locator('#clips a[aria-label="Walk reload · 17 of 24"]').click();
    await page.waitForFunction(()=>document.getElementById('candidate')?.dataset.src?.endsWith('/walkReload/level/1/17.png'));
    await page.goto(new URL('proof.html?skin=cold_front&item=unarmed',studio).href);
    await page.setViewportSize({width:375,height:742});
    await page.locator('a[data-paint]').first().waitFor();
    await page.fill('#filter','death');
    await page.screenshot({path:out+'poses-mobile.png'});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await page.locator('a[data-paint]:visible').last().click();
    await page.waitForFunction(()=>document.getElementById('candidate')?.dataset.src?.endsWith('/paint/cold_front/unarmed/death/level/1/4.png'));
    await page.goto(new URL('operator-inspector.html?operator=navtac&item=apex_338&action=crouchWalk&frame=5&direction=2',inspector).href);
    await page.locator('#d8-link').waitFor({timeout:8000});
    const link=new URL(await page.getAttribute('#d8-link','href'));
    assert.deepEqual(Object.fromEntries(link.searchParams),{skin:'navtac',item:'apex_338',clip:'crouchWalk',tick:'5',dir:'2',elevation:'level'});
    assert.deepEqual(errors,[]);
    console.log('Studio pose links and mobile layout passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
