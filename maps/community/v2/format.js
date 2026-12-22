import { validateArt } from './art.js';
import { validateRoutes } from './routes.js';
import { surfaces } from './kit.js';

const number = (v,lo,hi) => Number.isFinite(v) && v>=lo && v<=hi;
const array = (a,min,max=min) => Array.isArray(a) && number(a.length,min,max);
const vector = (a,n=3,lo=-128,hi=128) => array(a,n) && a.every(x=>number(x,lo,hi));
const identifier = s => typeof s==='string' && /^[a-z][a-z0-9_-]{0,39}$/.test(s);
const ordered = (a,b) => a.every((v,i)=>b[i]-v>=.005);
const contains = (lo,hi,p) => p.every((x,i)=>number(x,lo[i],hi[i]));
const inside = (box,p) => contains(box,box.slice(3),p);
const overlaps = (a,b) => [0,1,2].every(i=>a[i]<b[i+3] && b[i]<a[i+3]);
function check(ok,what) {
  if (!ok) throw Error('Invalid cpmap/2 '+what);
}
function record(v) {
  return v && typeof v==='object' && Object.getPrototypeOf(v)===Object.prototype;
}
function fields(v,keys,label) {
  check(record(v) && Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k)),label);
}

function worldBounds(world) {
  fields(world,['min','max','shadow','bounds'],'world');
  const {min,max,shadow,bounds}=world;
  check(vector(min) && vector(max) && ordered(min,max) && max[0]-min[0]<=80 &&
    max[2]-min[2]<=80 && max[1]-min[1]<=64 && vector(bounds,4) &&
    [min[0],max[0],min[2],max[2]].every((v,i)=>v===bounds[i]),'bounds');
  check(array(shadow,4) && shadow.every(p=>vector(p)) && ordered(shadow[0],shadow[1]) &&
    ordered(shadow[2],shadow[3]),'shadow bounds');
  return p => vector(p) && contains(min,max,p);
}

function validateBrushes(brushes,point) {
  check(array(brushes,1,256),'brush count');
  let footprint=0;
  for (const b of brushes) {
    fields(b,['min','max','material','castShadow'],'brush');
    check(point(b.min) && point(b.max) && ordered(b.min,b.max) && typeof b.castShadow==='boolean' &&
      typeof b.material==='string' && Object.hasOwn(surfaces,b.material),'brush bounds or material');
    footprint+=(b.max[0]-b.min[0])*(b.max[2]-b.min[2]);
  }
  check(footprint<=24000,'total brush area');
}

function environment(settings) {
  fields(settings,['sun','sky','tune'],'environment');
  const {sun,sky,tune}=settings;
  fields(sun,['direction','color','intensity'],'sun');
  check(vector(sun.direction,3,-1,1) && sun.direction[1]>.01 &&
    vector(sun.color,3,0,1) && number(sun.intensity,0,10),'sun parameters');
  fields(sky,['zenith','horizon','horizonAway','fog'],'sky');
  check(Object.values(sky).every(rgb=>vector(rgb,3,0,1)),'sky colors');
  const limits={volSigma:.1, volInteriorDustDensity:3, volFarHaze:1, aoRadius:2,
    aoIntensity:2, aoStrength:2, grain:.1, ca:.01, bloom:.5, vignette:1, lookSat:2};
  fields(tune,Object.keys(limits),'render settings');
  check(Object.entries(tune).every(([k,v])=>number(v,0,limits[k])),'render range');
}

function audio(settings,point,box) {
  fields(settings,['emitters','floorOverrides'],'audio');
  check(array(settings.emitters,0,16) && array(settings.floorOverrides,0,32),'audio count');
  const ids=new Set();
  for (const row of settings.emitters) {
    const radio=row?.synth==='waltz';
    const keys=['id','position','synth','range','gain'];
    if (radio) keys.push('yaw','eqProfile','breakable');
    fields(row,keys,'emitter');
    check(identifier(row.id) && !ids.has(row.id) && point(row.position) &&
      number(row.range,1,40) && number(row.gain,0,1),'emitter parameters');
    check(radio ? row.eqProfile==='am_radio' && row.breakable===true && number(row.yaw,-7,7)
      : row.synth==='hum','sound preset');
    ids.add(row.id);
  }
  for (const row of settings.floorOverrides) {
    fields(row,['zone','surface'],'footstep zone');
    check(box(row.zone) && ['concrete','metal','grate'].includes(row.surface),'footsteps');
  }
}

function mission(data,point,box) {
  const teams=['OPS','MRC'], targets=[];
  fields(data.spawns,teams,'spawns');
  fields(data.buyZones,teams,'buy zones');
  for (const team of teams) {
    const area=data.buyZones[team];
    check(box(area) && array(data.spawns[team],5),'spawn area');
    for (const p of data.spawns[team]) {
      check(point(p) && inside(area,p) && targets.every(a=>Math.hypot(a[0]-p[0],a[2]-p[2])>=1),'spawn');
      targets.push(p);
    }
  }
  check(!overlaps(data.buyZones.OPS,data.buyZones.MRC),'overlapping buy zones');
  check(array(data.variants,1) && data.variants[0]?.id==='defusal','mission');
  const [variant]=data.variants;
  fields(variant,['id','sites'],'defusal');
  fields(variant.sites,['A','B'],'sites');
  for (const site of Object.values(variant.sites)) {
    fields(site,['zone','posts'],'site');
    check(box(site.zone) && teams.every(t=>!overlaps(site.zone,data.buyZones[t])) &&
      array(site.posts,1,16) && site.posts.every(point) && inside(site.zone,site.posts[0]),'site or plant target');
    targets.push(...site.posts);
  }
  check(!overlaps(variant.sites.A.zone,variant.sites.B.zone),'overlapping sites');
  validateRoutes(data.brushes,[...targets,data.playerStart]);
}

export function validateV2(data) {
  fields(data,['format','id','version','author','names','description','world','kit','seed','brushes',
    'sourceBrushes','environment','audio','playerStart','vantage','zones','shots','spawns',
    'buyZones','variants','art'],'map fields');
  check(data.format==='cpmap/2' && data.kit==='industrial/1' &&
    Number.isInteger(data.seed) && number(data.seed,0,4294967295),'kit or seed');
  const point=worldBounds(data.world);
  const box=a=>vector(a,6) && point(a.slice(0,3)) && point(a.slice(3)) && ordered(a.slice(0,3),a.slice(3));
  validateBrushes(data.brushes,point);
  if (data.sourceBrushes!==null) validateBrushes(data.sourceBrushes,point);
  environment(data.environment);
  audio(data.audio,point,box);
  validateArt(data.art);
  fields(data.vantage,['stairsFoot','roof'],'vantage');
  check(point(data.playerStart) && point(data.vantage.stairsFoot) && point(data.vantage.roof),'viewpoints');
  check(array(data.zones,1,64),'zones');
  for (const z of data.zones) {
    fields(z,['name','min','max'],'zone');
    check(identifier(z.name) && vector(z.min,2) && vector(z.max,2) && ordered(z.min,z.max),'zone bounds');
  }
  check(record(data.shots) && number(Object.keys(data.shots).length,1,64),'views');
  for (const [key,v] of Object.entries(data.shots)) {
    check(identifier(key) && vector(v,6) && point(v.slice(0,3)) &&
      v.slice(0,3).some((x,i)=>v[i+3]!==x),'camera');
  }
  mission(data,point,box);
  return data;
}

// Project solid footprints for the library thumbnail. Never flatten the
// actual scene or use a package-supplied SVG, URL or style.
export function previewPlan(data) {
  const {min,max}=data.world;
  const rect=([x,,z,X,,Z])=>[x-(min[0]+max[0])/2,z-(min[2]+max[2])/2,
    X-(min[0]+max[0])/2,Z-(min[2]+max[2])/2];
  const {sites}=data.variants[0];
  const base=Math.min(...data.spawns.OPS.map(p=>p[1]),...data.spawns.MRC.map(p=>p[1]));
  return {
    size:[max[0]-min[0],max[2]-min[2]],
    buyZones:{OPS:rect(data.buyZones.OPS),MRC:rect(data.buyZones.MRC)},
    variants:[{sites:{A:rect(sites.A.zone),B:rect(sites.B.zone)}}],
    blocks:data.brushes.filter(b=>b.max[1]>base+.3).map(b=>({area:rect([...b.min,...b.max])}))
  };
}
