// An indexed scene with bounded numeric buffers. Only the engine supplies
// constructors, surface programs, audio synthesis and gameplay rules.
import {validatePresentation} from './presentation.js';
import {validateTerrain} from './terrain.js';
import {validateWeather} from './weather.js';

const MiB=1024*1024;
export const landscapeLimit=48*MiB;
export const isLandscape=d=>d?.format==='cpmap/2' && d.kit==='landscape/1';
const num=(v,min=-512,max=512)=>Number.isFinite(v) && v>=min && v<=max;
const uint=(v,max)=>Number.isInteger(v) && v>=0 && v<=max;
const vector=(v,n=3,min=-512,max=512)=>Array.isArray(v)&&v.length===n&&v.every(x=>num(x,min,max));
const size=(a,n)=>Array.isArray(a)&&a.length>0&&a.length<=n;
const label=s=>typeof s==='string'&&s.length<=128&&!/[<>\x00-\x1f]/.test(s);
function check(ok,field) {
  if(!ok) throw Error('Invalid landscape '+field);
}
function fields(data,keys) {
  check(data && Object.getPrototypeOf(data)===Object.prototype &&
    Object.keys(data).length===keys.length && keys.every(k=>Object.hasOwn(data,k)),keys.join('/'));
}

export function validateLandscape(d) {
  fields(d,['format','id','names','author','description','version','kit','variants','presentation',
    'world','terrain','weather','graphics','audio','finish','visitorSalt']);
  check(isLandscape(d)&&size(d.variants,1)&&d.variants[0]?.id==='defusal','mission');
  fields(d.variants[0],['id']);
  check(size(d.visitorSalt,64)&&d.visitorSalt.every(x=>uint(x,255)),'visitor seed');
  const w=d.world;
  fields(w,['min','max','bounds','shadow']);
  check(vector(w.min)&&vector(w.max)&&w.min.every((v,i)=>num(w.max[i]-v,2,224)) &&
    vector(w.bounds,4)&&[w.min[0],w.max[0],w.min[2],w.max[2]].every((x,i)=>x===w.bounds[i])&&
    Array.isArray(w.shadow)&&w.shadow.length===4&&w.shadow.every(v=>vector(v))&&
    w.shadow.every((p,i)=>i%2===0?p.every((v,j)=>v<w.shadow[i+1][j]):true),'world');
  validatePresentation(d.presentation);
  validateTerrain(d.terrain);
  validateWeather(d.weather);
  const f=d.finish;
  fields(f,['sun','color','intensity','zenith','horizon','away','haze','saturation','ao']);
  check(vector(f.sun,3,-1,1)&&f.sun[1]>.05&&num(f.intensity,0,8)&&
    [f.color,f.zenith,f.horizon,f.away,f.ao].every(v=>vector(v,3,0,2))&&
    num(f.haze,0,1)&&num(f.saturation,0,2),'lighting');
  check(size(d.audio,16)&&new Set(d.audio.map(a=>a.id)).size===d.audio.length,'audio');
  for(const a of d.audio){
    const thunder=a.synth==='thunder';
    fields(a,['id','position','synth','range','gain',...thunder?['interval','triggered']:[]]);
    check(typeof a.id==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(a.id)&&
      (thunder?a.triggered===true&&a.id==='thunder'&&num(a.interval,1,300):a.synth==='rain')&&
      vector(a.position)&&num(a.range,1,256)&&num(a.gain,0,1),'sound');
  }
  inspect(d.graphics,d.terrain.crates.length);
  check(d.weather.river!==null||!d.graphics.materials.some(m=>m.rain==='river'),'missing river');
  return d;
}

const slots=['map','bumpMap','normalMap','roughnessMap','metalnessMap','aoMap','envMap'];
const flags=['vertexColors','depthWrite','transparent','polygonOffset'];
const scalars=['roughness','metalness','envMapIntensity','emissiveIntensity','alphaTest','opacity',
  'polygonOffsetFactor','polygonOffsetUnits','bumpScale'];
function inspect(g,crates,blocks) {
  fields(g,['roots','extras','geometry','materials','textures','plants','crown','lengths','payload']);
  check(size(g.lengths,4096)&&g.lengths.every(n=>uint(n,8*MiB)&&n>0)&&
    g.lengths.reduce((s,v)=>s+v,0)<=112*MiB && typeof g.payload==='string'&&g.payload.length<=landscapeLimit&&
    g.payload.startsWith('H4sI')&&g.payload.length%4===0,'data');
  check(size(g.textures,128)&&size(g.materials,256)&&size(g.geometry,1024)&&
    size(g.plants,4096)&&size(g.roots,3)&&g.roots.length===3,'resource count');
  const ref=(a,i)=>uint(i,a.length-1);
  check(ref(g.textures,g.crown),'foliage texture');
  for (const row of g.plants) check(Array.isArray(row)&&row.length===4&&
    ['grass','fern','crown'].includes(row[0])&&vector(row[1])&&
    num(row[2],.001,64)&&num(row[3],.001,64),'foliage');
  let pixels=0;
  for (const t of g.textures) {
    fields(t,['name','pixels','width','height','flip','srgb','wrap','af','repeat']);
    check(label(t.name)&&uint(t.width,2048)&&uint(t.height,2048)&&t.width*t.height>0&&
      ref(g.lengths,t.pixels)&&g.lengths[t.pixels]===4*t.width*t.height&&
      typeof t.flip==='boolean'&&typeof t.srgb==='boolean'&&uint(t.af,16)&&
      vector(t.wrap,2,1000,1001)&&t.wrap.every(x=>x===1000||x===1001)&&vector(t.repeat,2,.001,128),'texture');
    pixels+=t.width*t.height;
  }
  check(pixels<=20*MiB,'texture memory');
  for (const m of g.materials) {
    fields(m,['type','name','color','emissive','normal','props','rain','finish','maps']);
    check(label(m.name)&&['MeshStandardMaterial','MeshBasicMaterial','LineBasicMaterial'].includes(m.type)&&
      vector(m.color,3,0,16)&&(m.emissive===null||vector(m.emissive,3,0,16))&&
      (m.normal===null||vector(m.normal,2,-32,32))&&[null,'stone','deck','wood','steel'].includes(m.finish)&&
      [null,'stone','pavers','frieze','moss','earth','panel','sun','wood','river','puddle'].includes(m.rain),'material');
    check(m.type==='MeshStandardMaterial'||(m.emissive===null&&m.normal===null&&m.rain===null),'material lighting');
    check(m.props&&Object.getPrototypeOf(m.props)===Object.prototype&&m.maps&&Object.getPrototypeOf(m.maps)===Object.prototype,'material fields');
    for(const [k,v] of Object.entries(m.props))
      check(flags.includes(k)?typeof v==='boolean':k==='side'?uint(v,2):scalars.includes(k)&&num(v,-16,16),'material parameter');
    for(const [k,v] of Object.entries(m.maps))
      check(slots.includes(k)&&(k==='envMap'?v===-1:ref(g.textures,v)),'texture slot');
    check(m.rain!=='river'||m.maps.normalMap!==undefined,'river normals');
  }
  const shapes={position:3,normal:3,uv:2,color:3,stoneBase:1,index:1};
  const scanned=new Set();
  function length(a,itemSize,index=false) {
    check(Array.isArray(a)&&a.length===4&&ref(g.lengths,a[0])&&a[1]===itemSize&&
      a[2]===(index?'Uint16Array':'Float32Array')&&a[3]===false,'buffer');
    const count=g.lengths[a[0]]/(itemSize*(index?2:4));
    check(Number.isInteger(count),'buffer alignment');
    if(blocks&&!index&&!scanned.has(a[0])){
      for(const n of new Float32Array(blocks[a[0]]))check(num(n,-1e5,1e5),'vertex');
      scanned.add(a[0]);
    }
    return count;
  }
  let bytes=0;
  const counts=g.geometry.map(item=>{
    fields(item,['attributes','groups','fade']);
    const {attributes:shape,groups}=item;
    check(Array.isArray(groups)&&groups.length<=32,'geometry groups');
    const vertices=length(shape.position,3);
    if(item.fade!==null) {
      check(shape.color && length(item.fade,3)===vertices,'initial color');
      bytes+=g.lengths[item.fade[0]];
    }
    for(const [k,a] of Object.entries(shape)){
      check(Object.hasOwn(shapes,k),'attribute name');
      const n=length(a,shapes[k],k==='index');
      bytes+=g.lengths[a[0]];
      check(bytes<=48*MiB,'geometry budget');
      if(k==='index'){
        if(blocks) for(const i of new Uint16Array(blocks[a[0]]))check(i<vertices,'index');
      }else check(n===vertices,'attribute length');
    }
    const total=shape.index?length(shape.index,1,true):vertices;
    for(const part of groups)
      check(Array.isArray(part)&&part.length===3&&uint(part[0],total)&&uint(part[1],total-part[0])&&uint(part[2],31),'draw group');
    return total;
  });
  const found=new Set();
  let nodes=0, lights=0, workload=0, instances=0;
  function visit(o,depth){
    check(depth<12&&++nodes<=2048,'graph');
    const keys=['kind','name','pos','rot','scale','visible','order','cast','receive','cull','children'];
    check(label(o.name)&&vector(o.pos)&&vector(o.rot,4,-1,1)&&Math.abs(Math.hypot(...o.rot)-1)<1e-5&&
      vector(o.scale,3,-128,128)&&num(o.order,-10000,10000)&&Array.isArray(o.children)&&
      [o.visible,o.cast,o.receive,o.cull].every(v=>typeof v==='boolean'),'transform');
    if(o.kind==='group'){
      if(Object.hasOwn(o,'crate')){
        check(uint(o.crate,crates-1)&&!found.has(o.crate),'crate');
        found.add(o.crate);keys.push('crate');
      }
    }else if(o.kind==='light'){
      keys.push('color','power','distance','decay');
      check(++lights<=24&&vector(o.color,3,0,8)&&num(o.power,0,500)&&num(o.distance,0,128)&&
        num(o.decay,0,4)&&!o.cast,'point light');
    }else{
      keys.push('geometry','material');
      check(['mesh','rain'].includes(o.kind)&&ref(g.geometry,o.geometry)&&ref(g.materials,o.material),'mesh');
      const rain=o.kind==='rain';
      check(rain===(g.materials[o.material].type==='LineBasicMaterial')&&
        counts[o.geometry]%(rain?2:3)===0,'primitive');
      if(rain)check(!g.geometry[o.geometry].attributes.index&&counts[o.geometry]<=8192,'rain');
      let n=1;
      if(o.instances){
        check(!rain,'rain instances');
        keys.push('instances','count');n=length(o.instances,16);instances+=n;check(uint(o.count,n),'visible count');
        if(o.tints){keys.push('tints');check(length(o.tints,3)===n,'tints');}
      }
      workload+=counts[o.geometry]*n;
    }
    fields(o,keys);
    o.children.forEach(child=>visit(child,depth+1));
  }
  g.roots.forEach(o=>{check(o.kind==='group','root');visit(o,0)});
  check(Array.isArray(g.extras)&&g.extras.length<=128,'detailing');
  for(const o of g.extras){check(o.kind==='mesh'&&!o.children.length,'detail');visit(o,1);}
  check(found.size===crates&&instances<=24000&&workload<=6000000&&bytes<=48*MiB,'geometry budget');
}

// Inflate into a fixed allocation. Never hand unverified numbers to Three.js.
export async function buffers(data) {
  const blocks=await inflate(data.graphics.payload,data.graphics.lengths);
  inspect(data.graphics,data.terrain.crates.length,blocks);
  return blocks;
}
export async function inflate(payload,lengths) {
  const total=lengths.reduce((sum,n)=>sum+n,0);
  const raw=Uint8Array.fromBase64 ? Uint8Array.fromBase64(payload) :
    Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
  const input=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const blocks=lengths.map(n=>new ArrayBuffer(n));
  let count=0,i=0,offset=0;
  try {
    for(;;){
      const {value,done}=await input.read();
      if(done)break;
      check((count+=value.length)<=total,'inflated size');
      for(let cursor=0;cursor<value.length;){
        const n=Math.min(value.length-cursor,lengths[i]-offset);
        new Uint8Array(blocks[i],offset,n).set(value.subarray(cursor,cursor+n));
        offset+=n;cursor+=n;
        if(offset===lengths[i]){i++;offset=0;}
      }
    }
  } finally {await input.cancel().catch(()=>{});}
  check(count===total,'truncated graphics');
  return blocks;
}
