// Run against a normal build. No pilot server, import maps or art overrides.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const out='output/playwright/roster-motion/';
const root=process.env.CHOKEPOINT_URL||'http://127.0.0.1:8768/';
mkdirSync(out,{recursive:true});

async function exercise(){
  const {VintageAssets}=await import('/engine/sprites/atlas.js');
  const {createVintageActors}=await import('/engine/sprites/actors.js');
  const {OPS,MRC,artRevision}=await VintageAssets.getRoster();
  if(artRevision!=='whole-v2')throw Error('Expected installed C++++ roster');
  const G=window.__G,T=G.THREE;
  const game=G.scene.getObjectByName('Vintage operators');
  const active=new Set(game.children.filter(m=>m.userData.skin&&m.visible&&
    m.material.map.userData.sourceURL?.includes('/assets/vintage/roster/'+m.userData.skin+'-')).map(m=>m.userData.skin));
  if(![...OPS,...MRC].every(id=>active.has(id)))throw Error('Incomplete 5v5 lineup '+[...active]);
  if(G.matchRounds.diagnostics().actors.errors.length)throw Error('Match sprite errors');
  // A second observer exercises network skin changes, vertical cameras and
  // coincident moving reloads deterministically, without mutating the match.
  const players=['OPS','MRC'].map((team,i)=>({
    id:team,team,alive:true,networkHuman:true,yaw:0,onGround:true,
    position:{x:i*.35,y:0,z:0},weapon:i?'volk_9x19':'rh_45_covert'
  }));
  const camera=new T.PerspectiveCamera();
  camera.position.set(0,1,7);
  const actors=await createVintageActors({THREE:T,camera,scene:new T.Scene(),
    physics:{groundHeight:()=>0,raycast:()=>null}}, {match:{state:{players,objective:{},events:[]}}});
  const meshes=players.map(p=>actors.root.children.find(m=>m.userData.actorId===p.id));
  const maps=()=>meshes.map(m=>m.material.map.userData);
  const allReady=async (name,ready)=>{
    const start=performance.now();
    do{
      actors.update(0);
      if(actors.diagnostics.errors.length)throw Error(actors.diagnostics.errors.join(', '));
      if(ready())return;
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }while(performance.now()-start<12000);
    throw Error(name+' '+JSON.stringify(actors.diagnostics.poses)+' '+JSON.stringify(maps()));
  };
  const drawn=(i,suffix)=>maps()[i].sourceURL?.includes('/roster/'+players[i].skin+'-'+players[i].weapon+suffix+'.webp');
  const tested=[];
  try{
    for(let k=0;k<OPS.length;k++){
      const [a,b]=players;
      a.skin=OPS[k];b.skin=MRC[k];
      camera.position.set(0,1,7);
      await allReady('level',()=>drawn(0,'')&&drawn(1,''));
      for(const p of players){
        p.position.z+=.23;
        p.reload={weapon:p.weapon,duration:2,remaining:1};
      }
      actors.update(.1);
      await allReady('concurrent walk reload',()=>players.every((p,i)=>
        actors.diagnostics.poses[p.id].clip==='walkReload'&&drawn(i,'')&&
        maps()[i].motionSourceURL?.includes('/roster/'+p.skin+'-'+p.weapon+'.motion.webp')));
      for(const p of players)p.reload=null;
      actors.update(.1);
      if(maps().some(m=>m.motionSourceURL))throw Error('Reload leaked into idle');
      for(const [angle,y] of [['top',8],['bottom',-8]]){
        camera.position.set(0,y,a.position.z);
        await allReady(angle,()=>players.every((p,i)=>drawn(i,'.'+angle)&&
          actors.diagnostics.poses[p.id].elevation===angle&&meshes[i].quaternion.toArray().every(Number.isFinite)));
      }
      tested.push(a.skin,b.skin);
    }
    return {active:[...active],tested};
  }finally{actors.dispose()}
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[],requests=[];
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  try{
    await page.goto(new URL('chokepoint.html?map=frontenac&variant=defusal&ops=5&mrc=5&seed=18&spectator=1&cam=third&manual=1&dbg=1&look=drag&noaudio=1',root).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready||window.__fatal);
    await page.locator('#boot').waitFor({state:'hidden'});
    assert.deepEqual(requests.filter(p=>/\.(motion|top|bottom)\.(webp|json)$/.test(p)),[]);
    await page.evaluate(()=>__spectator.step(425));
    // Advancing 425 simulation ticks synchronously can start an equip on
    // the final tick. Wait for every held sheet, including duplicate skins.
    await page.waitForFunction(()=>{
      __spectator.draw();
      const {poses}=__G.matchRounds.diagnostics().actors;
      return __G.matchRounds.state.players.every(({id})=>{
        const p=poses[id];
        return p.visible&&p.item&&p.atlas.startsWith(p.skin+'-'+p.item);
      });
    });
    for(const skin of ['navtac','jackal_crew']){
      const selected=await page.evaluate(async skin=>{
        const p=__G.matchRounds.state.players.find(player=>player.skin===skin);
        __spectator.follow(p.id);
        __spectator.setPose({orbitYaw:skin==='jackal_crew'?2.4:-2.4,orbitPitch:.22,distance:4.2,fov:54});
        __spectator.draw();
        await __spectator.ready();
        __spectator.draw();
        return __G.spectator.target?.skin;
      },skin);
      assert.equal(selected,skin);
      await page.screenshot({path:out+skin+'-match.png'});
    }
    const {active,tested}=await page.evaluate(exercise);
    assert.equal(active.length,8);
    assert.equal(new Set(tested).size,8);
    assert.deepEqual(errors,[]);
    console.log('5v5 match and observer pages verified for',tested.join(', '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
