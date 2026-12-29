// Render alternate loading backgrounds with the shipped Vintage renderer.
// Start a local build first. Only the requested hour and weather are baked.
// Usage: node tools/loading/posters.mjs [map,map...] [light,light...]
import {chromium} from 'playwright';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import maps from '../../registry.json' with {type:'json'};

const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const out = 'output/playwright/crossings-all/posters';
// Camera, target and vertical field of view. Leave room for the title at left.
const cameras = {
  beton:[31.64,19.14,47.55,23.2,11.8,30,57],
  ruelle:[25.4,4.85,44.7,16,3.25,28,60],
  'sugar-shack':[65,3.7,55,48,3.35,41.2,56],
  gorge:[46,18.6,31,60,16,14,52],
  spillway:[29,18,78,43,7,33,50],
  line42:[52.2,2.35,6.78,50.35,2.88,16,56],
  ferry:[-13,38,96,43,5,24,40],
  yokocho:[17.5,1.68,68,17.4,3.8,52,64],
  frontenac:[26,14,76,36,15.9,30,48],
  sandstone:[25.6,5.14,35.5,11.8,7.25,25.75,58],
  bayou:[63,13.1,59.6,42,5.35,44.5,56],
  canopy:[54,-.85,56.8,51,.85,42,62],
  rig09:[27.5,7.65,48,15.8,17,32,66],
  kowloon:[44,1.62,67,40,5.9,35,63],
  whiteout:[51,1.6,61,44,4.5,39,63],
  basilique:[19,19,75,41,15,23,50],
  bastion:[4,23,106,32,7,51,43],
  cloister:[26.6,5.13,35,8.7,9.05,21.6,62],
  tarmac:[65.6,6.8,35.8,75,3.9,16,53],
  'proving-grounds':[55,-2.32,91,23,2.4,94,62],
};
const conditions = {
  day:[12], night:[22], twilight:[18], rain:[12,'rainstorm'],
  snow:[12,'snowstorm'], autumn:[12,'autumn'], summer:[12,'summer'], sand:[12,'sandstorm'],
  'summer-night':[22,'summer'], 'summer-twilight':[18,'summer'],
  'autumn-night':[22,'autumn'], 'autumn-twilight':[18,'autumn']
};
async function capture(browser,id,key) {
  const map = maps.find(m=>m.id===id);
  const [hour,layer] = conditions[key];
  const query = new URLSearchParams({map:id,variant:map.variants[0].id,team:'OPS',dbg:1,
    look:'drag',style:'vintage',q:'high',dynres:0,dpr:1,noaudio:1,seed:1972,hour,shot:1,
    layer:layer || (map.coastalWind?'coastal-wind':'clear')});
  const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  page.setDefaultTimeout(65000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(new URL('chokepoint.html?'+query,base).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__ready || window.__fatal);
    const fatal = await page.evaluate(()=>window.__fatal);
    if (fatal) throw Error(fatal);
    const frame = await page.evaluate(({pose,id,hour,key})=>{
      const g=window.__G, c=g.camera;
      g.game.pause();
      g.weapon.setVisible(false);
      g.render.post.fade=0;
      g.render.autoExposure=false;
      g.render.exposure=hour===22 ? (id==='sandstone' ? 2.35 : 1.2) : 1;
      const [x,y,z,X,Y,Z,fov]=pose;
      c.fov=fov;
      if(id==='ferry')c.near=2;
      c.updateProjectionMatrix();
      c.position.set(x,y,z);
      c.lookAt(X,Y,Z);
      c.updateMatrixWorld(true);
      g.level.update(.05);
      // Above the river the camera is over 100 m from the bow. Move the
      // near fog bank behind the ship so the squall preserves its silhouette.
      if(id==='ferry' && (key==='snow'||key==='rain')){
        Object.assign(g.scene.fog,{near:105,far:235});
        Object.assign(g.render.tune,{volSigma:.00065,volFarHaze:.08});
      }
      // The loading screen animates precipitation separately.
      g.scene.traverse(n=>{
        if(n.userData.flashbangActor || /snowfall|windblown-snow|rain-streak|downpour|wind-driven-rain|tropical-rain/.test(n.name))n.visible=false;
      });
      for(let i=0;i<4;i++)g.render.frame(1/30);
      const canvas=g.renderer.domElement;
      if(canvas.width!==1920 || canvas.height!==1080)throw Error('Unexpected size '+canvas.width+'x'+canvas.height);
      return canvas.toDataURL('image/webp',.89).split(',')[1];
    },{pose:cameras[id],id,hour,key});
    if(errors.length)throw Error(errors.join('\n'));
    await writeFile(join(out,id+'-'+key+'.webp'),Buffer.from(frame,'base64'));
  } finally {
    await page.close();
  }
}
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
try {
  await mkdir(out,{recursive:true});
  for(const id of process.argv[2]?.split(',') || Object.keys(cameras)) {
    const map=maps.find(m=>m.id===id);
    if(!map || !cameras[id])throw Error('Unknown camera '+id);
    for(const [key,[,layer]] of Object.entries(conditions)){
      if(layer && !map[layer])continue;
      if(process.argv[3] && !process.argv[3].split(',').includes(key))continue;
      const start=Date.now();
      try {
        await capture(browser,id,key);
        console.log(id,key,Math.round((Date.now()-start)/100)/10+'s');
      } catch(error) {
        console.error(id,key,error);
        process.exitCode=1;
      }
    }
  }
} finally {
  await browser.close();
}
