// Compare two served builds in the same Chrome process. The reference must
// still have the original scene. CHOKEPOINT_SANITY=1 runs the original twice.
// CHOKEPOINT_INSTALL points at the V2 file for an import via the real launcher.
// On some GPUs two texels on the site A sign vary by one channel on repeated
// loads of the same scene. CHOKEPOINT_CPU_CANVAS=1 pins 2D rasterization to
// software for both builds. WebGL and all comparison thresholds are unchanged.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const { chromium } = require('playwright');

const env = process.env;
const reference = env.CHOKEPOINT_REFERENCE || 'http://127.0.0.1:9450/';
const candidate = env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const output = path.resolve(env.CHOKEPOINT_VISUAL_OUT || 'output/furnace-visual');
const sanity = env.CHOKEPOINT_SANITY === '1';
const install = env.CHOKEPOINT_INSTALL;
const cpuCanvas = env.CHOKEPOINT_CPU_CANVAS === '1';
const quality = env.CHOKEPOINT_QUALITY || 'high';
const viewport = { width:1920, height:1080 };
const seed = 4207;
const views = {
  mrc_spawn: [-7, 1.65, 23, 3, 2, 5],
  mid: [7.8, 1.65, 6.5, -4, 1.5, -4],
  site_a: [26.8, 1.65, -15.6, 17, 1.5, -5],
  catwalk_a: [13.4, 3.22, -2.8, 20.2, .9, -9.6],
  site_b: [-26.5, 3.62, -13.8, -17.5, 1.0, -7],
  ops_spawn: [-5, 1.65, -23.5, 2, 2, -12],
  smelter: [21.25, 1.62, -6.25, 18.5, 1.37, -6.25],
  cooling: [-20, 1.62, -3.4, -20.25, 1, -6],
  press: [18, 1.62, 16.8, 18, 1.14, 13.5],
  overview: [29, 37, 36, 0, 0, -1]
};

// This executes in the page. Fingerprint rendered data, including the
// per-instance transforms of the skyline and the baked procedural pixels.
// Numeric Three.js IDs and generated UUIDs are intentionally not compared.
async function inventory() {
  const G = window.__G;
  const hash = async bytes => {
    const digest = await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  };
  async function attribute(a) {
    return {size:a.itemSize, normalized:a.normalized, type:a.array.constructor.name,
      count:a.count, hash:await hash(a.array)};
  }
  const textures = [], materials = [], meshes = [], lights = [];
  const textureIds=new Map(), materialIds=new Map();
  async function texture(t) {
    if (textureIds.has(t)) return textureIds.get(t);
    const img = t.image;
    const pixels = img.data || img.getContext('2d').getImageData(0,0,img.width,img.height).data;
    const meta = {width:img.width, height:img.height, data:await hash(pixels),
      format:t.format, colorSpace:t.colorSpace, wrap:[t.wrapS,t.wrapT], flipY:t.flipY,
      filters:[t.minFilter,t.magFilter], anisotropy:t.anisotropy, repeat:t.repeat.toArray(),
      matrix:t.matrix.toArray(), mipmaps:t.generateMipmaps, premultiplyAlpha:t.premultiplyAlpha};
    const id = textures.push(meta)-1;
    textureIds.set(t,id);
    return id;
  }
  async function material(m) {
    if (materialIds.has(m)) return materialIds.get(m);
    const maps = {};
    for (const [name,t] of Object.entries(m)) if (t?.isTexture) maps[name] = await texture(t);
    const id = materials.push({type:m.type, name:m.name, color:m.color.toArray(),
      emissive:m.emissive?.toArray(), roughness:m.roughness, metalness:m.metalness,
      normalScale:m.normalScale?.toArray(), envIntensity:m.envMapIntensity,
      emissiveIntensity:m.emissiveIntensity, vertexColors:m.vertexColors, flatShading:m.flatShading,
      depthTest:m.depthTest, depthWrite:m.depthWrite, alphaTest:m.alphaTest, blending:m.blending,
      side:m.side, transparent:m.transparent, opacity:m.opacity, maps})-1;
    materialIds.set(m,id);
    return id;
  }
  for (const group of [G.level.root,G.backdrop.root]) {
    const objects=[];
    group.traverse(o=>{if(o.isMesh) objects.push(o);});
    for (const m of objects) {
      const a = {...m.geometry.attributes};
      if (m.geometry.index) a.index=m.geometry.index;
      if (m.instanceMatrix) a.instanceMatrix=m.instanceMatrix;
      if (m.instanceColor) a.instanceColor=m.instanceColor;
      const buffers = {};
      for (const [key,data] of Object.entries(a)) buffers[key]=await attribute(data);
      meshes.push({name:m.name, visible:m.visible, material:await material(m.material),
        matrix:m.matrixWorld.toArray(), count:m.count, buffers, renderOrder:m.renderOrder,
        castShadow:m.castShadow, receiveShadow:m.receiveShadow});
    }
  }
  G.scene.traverse(o=>{
    if (o.isLight) lights.push({type:o.type, color:o.color.toArray(), intensity:o.intensity,
      position:o.position.toArray(), ground:o.groundColor?.toArray(), cast:o.castShadow,
      distance:o.distance, decay:o.decay, angle:o.angle, penumbra:o.penumbra,
      shadow:o.shadow?.mapSize.toArray(), bias:o.shadow?.bias, target:o.target?.position.toArray()});
  });
  const sky = G.render.sky.material;
  const skyColors = Object.fromEntries(['uSunDir','uZen','uHor','uHorAway','uSunCol'].map(
    name=>[name,sky.uniforms[name].value.toArray()]));
  return {materials,textures,meshes,lights,skyColors,quality:G.quality,profile:G.visual.stats.profile,
    phase:G.visual.stats.phase, exposure:G.visual.exposure, tune:G.render.tune,
    saturation:G.render.post.saturation, wet:G.render.post.wet, fog:G.scene.fog?.color.toArray(),
    shots:window.__furnace.shots, cinematicPath:G.level.cinematicPath};
}

// The native shot camera is the only camera override. Keep the real renderer,
// shadows and post-processing. Read the world before WebGL clears the back
// buffer. This deliberately excludes HTML menus, HUD and first-person canvas.
function render(camera) {
  const G = window.__G;
  const gl = G.renderer.getContext();
  const before = G.time.frame;
  window.__setShot({cam:camera.join(','), fov:74});
  const start = performance.now();
  for (let i=0; i<8; ++i) G.matchQA.step(1/60);
  if (window.__fatal || window.__errors.length || Object.values(G.matchQA.errors).some(Boolean))
    throw Error(window.__fatal || window.__errors.join(', ') || JSON.stringify(G.matchQA.errors));
  const frame = G.renderer.domElement;
  const data = frame.toDataURL('image/png');
  return {data, elapsedMs:performance.now()-start, stats:window.__stats(), lost:gl.isContextLost(),
    width:frame.width,height:frame.height, frame:G.time.frame, ticks:G.time.frame-before,
    time:G.time.t, position:G.camera.position.toArray(), orientation:G.camera.quaternion.toArray(),
    fov:G.camera.fov, exposure:G.render.exposure, fade:G.render.post.fade};
}

async function comparePixels({a,b}) {
  async function pixels(data) {
    const image = new Image();
    image.src = data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  const [one,two] = await Promise.all([pixels(a),pixels(b)]);
  if (one.length!==two.length) throw Error('View dimensions differ');
  let changed=0, max=0, sum=0;
  for (let i=0; i<one.length; i+=4) {
    let delta=0;
    for (let k=i; k<i+4; k++) {
      const d = Math.abs(one[k]-two[k]);
      sum += d;
      delta = Math.max(delta,d);
    }
    if (delta) changed++;
    max = Math.max(max,delta);
  }
  return {changed, max, mean:sum/one.length};
}

async function capture(browser,label,base,baseline) {
  const dir = path.join(output,label);
  await fs.mkdir(dir,{recursive:true});
  const page = await browser.newPage({viewport,deviceScaleFactor:1});
  const errors=[], resources=[], frames={}, names=new Set();
  const migrated = Boolean(baseline && !sanity);
  let map='furnace';
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{if(m.type()==='error') errors.push(m.text());});
  if (migrated && install) {
    map = 'mod-furnace';
    await page.goto(new URL('#mods',base).href);
    await page.waitForSelector('#mod-list .empty');
    await page.setInputFiles('#map-file',path.resolve(install));
    await page.click('#package-dialog[open] #package-confirm');
    await page.waitForSelector('#mod-list [data-id="mod-furnace"] .gold');
    assert.equal(await page.getAttribute('#mod-list [data-id="mod-furnace"] img','src'),
      'assets/launcher/vintage-maps/furnace.jpg');
  }
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map,variant:'defusal',q:quality,dbg:1,manual:1,
    spectator:1,noaudio:1,cam:'third',dt:1/60,dynres:0,seed});
  page.on('requestfailed', r=>errors.push(r.url()+' '+r.failure()?.errorText));
  page.on('response', r=>{
    const u = new URL(r.url());
    if (r.status()>=400 || (u.protocol.startsWith('http') && u.origin!==url.origin))
      errors.push(r.status()+' '+r.url());
    if (u.pathname.includes('/maps/official/furnace/')) resources.push(u.pathname);
  });
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__fatal ||
    (window.__spectator?.state().active && window.__G.matchQA.manual),null,{timeout:90000});
  const load = await page.evaluate(async ()=>{
    if (window.__fatal) throw Error(window.__fatal);
    await window.__spectator.ready();
    const G=window.__G;
    G.game.pause();
    const gl=G.renderer.getContext();
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    return {map:window.__CHOKEPOINT_MAP.id,mod:window.__CHOKEPOINT_MAP.mod,readyMs:performance.now(),
      version:window.__furnace.version, packageScene:window.__furnace===window.__cpmap,
      renderer:info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)};
  });
  assert.equal(load.map,map);
  if (migrated && install) assert.equal(await page.evaluate(()=>window.__CHOKEPOINT_MAP.presentation),'furnace');
  assert.equal(load.mod,map.startsWith('mod-'));
  assert.equal(load.version,migrated ? 2 : 1);
  assert.equal(load.packageScene,migrated);
  console.log(label,load,resources);
  if (migrated) {
    assert.equal(resources.some(p=>p.endsWith('/furnace.cpmap')),!install,'Unexpected package loading route');
    assert.ok(!resources.some(p=>/\.m?js$/.test(p)),'Legacy script used to load V2');
  } else assert.ok(resources.some(p=>p.endsWith('/furnace-level.js')),'Expected original Furnace');
  for (const [name,camera] of Object.entries(views)) {
    const {data,...frame} = await page.evaluate(render,camera);
    const png = Buffer.from(data.split(',')[1],'base64');
    await fs.writeFile(path.join(dir,name+'.png'),png);
    const sha = createHash('sha256').update(png).digest('hex');
    assert.ok(png.length>10000 && !names.has(sha),'Blank or repeated view '+name);
    names.add(sha);
    assert.deepEqual(frame.position,camera.slice(0,3));
    assert.deepEqual([frame.ticks,frame.lost,frame.fade,frame.fov,frame.exposure],[8,false,0,74,1]);
    const {calls,tris,res,state,advanced,softShadows} = frame.stats;
    assert.ok(calls>0 && tris>1000);
    assert.deepEqual([frame.width,frame.height], [viewport.width,viewport.height]);
    // The V1 reference predates effectiveScale. At deviceScaleFactor 1 the
    // display width is the viewport width. Require V2 to report the same ratio.
    const expectedScale = res[0] / viewport.width;
    if (!migrated && !Object.hasOwn(frame.stats,'effectiveScale')) frame.stats.effectiveScale = expectedScale;
    assert.equal(frame.stats.effectiveScale,expectedScale,name+' effective scale');
    if (quality==='high' || quality==='ultra') assert.deepEqual(res,[viewport.width,viewport.height]);
    assert.equal(state,'paused');
    if (quality==='high') assert.ok(advanced && softShadows);
    frames[name] = {...frame,sha};
    if (baseline) {
      const previous = baseline.frames[name];
      const diff = sha===previous.sha ? {changed:0,max:0,mean:0} :
        await page.evaluate(comparePixels,{
          a:'data:image/png;base64,'+await fs.readFile(path.join(output,'reference',name+'.png'),'base64'),
          b:data
        });
      frames[name].diff = diff;
      console.log(name,diff);
    } else console.log(name,frame.frame,sha.slice(0,12),calls,tris);
  }
  const scene = await page.evaluate(inventory);
  await fs.writeFile(path.join(dir,'inventory.json'),JSON.stringify(scene,null,2)+'\n');
  console.log(label,scene.meshes.length,'meshes',scene.textures.length,'textures',
    scene.materials.length,'materials',scene.lights.length,'lights',errors);
  assert.equal(scene.quality.name,quality);
  assert.equal(scene.meshes.length,21);
  assert.equal(scene.materials.length,13);
  assert.equal(scene.textures.length,13);
  assert.ok(scene.lights.length);
  assert.deepEqual(scene.shots,Object.fromEntries(Object.entries(views).slice(0,6)));
  await page.context().close();
  return {url:url.href,load,resources,frames,errors,scene};
}

async function main() {
  assert.ok(!(sanity && install),'Sanity mode cannot load the mod');
  if (!sanity) assert.notEqual(new URL(candidate).href,new URL(reference).href);
  const browser = await chromium.launch({channel:env.CHROME_CHANNEL||'chrome',headless:true,
    args:cpuCanvas ? ['--disable-accelerated-2d-canvas'] : []});
  try {
    const a = await capture(browser,'reference',reference);
    const b = await capture(browser,'candidate',sanity ? reference : candidate,a);
    const pixels = viewport.width*viewport.height*Object.keys(views).length;
    const changed = Object.values(b.frames).reduce((sum,frame)=>sum+frame.diff.changed,0);
    const {scene:sceneA,...before}=a;
    const {scene:sceneB,...after}=b;
    const differences = Object.keys(sceneA).filter(k=>!isDeepStrictEqual(sceneA[k],sceneB[k]));
    const report = {sanity,cpuCanvas,browser:browser.version(),seed,viewport,quality,views,pixels,changed,
      differences,before,after};
    await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
    assert.deepEqual([...a.errors,...b.errors],[]);
    assert.deepEqual(differences,[],'Scene data changed. See the two inventory.json files.');
    assert.equal(a.load.renderer,b.load.renderer);
    function stable({frame,time,position,orientation,stats:{fps,...stats}}) {
      return {frame,time,position,orientation,stats};
    }
    for (const name of Object.keys(views))
      assert.deepEqual(stable(b.frames[name]),stable(a.frames[name]),name);
    assert.equal(changed,0,'Pixel output changed');
    console.log('PASS',sanity ? 'A/A' : 'A/B',pixels,'pixels, zero differences.',output);
  } finally { await browser.close(); }
}

main().catch(error=>{console.error(error);process.exitCode=1;});

