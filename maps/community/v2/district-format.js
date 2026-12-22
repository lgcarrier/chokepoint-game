import * as freight from './freight.js';
import {validateWeather as validateRailWeather} from './rail-weather.js';
import * as ceramic from './ceramic.js';
import {validateWeather as validateClayWeather} from './clay-weather.js';
import * as studio from './studio.js';
import {validateWeather as validateLoftWeather} from './loft-weather.js';
import {validateLoftTerrain} from './loft-terrain.js';
import * as sheltered from './sheltered.js';
import {validateWeather as validateAlpineWeather} from './rural-weather.js';
import {validateRuralTerrain} from './rural-terrain.js';
// District packages refer only to built-in material programs and indexed
// blocks. No module paths, executable source, or arbitrary property writes.
import {validatePresentation} from './presentation.js';
import {validateRobots} from './robots.js';
import {validateMissionTerrain} from './mission-terrain.js';
import * as terminal from './terminal.js';
import {validateWeather} from './terminal-weather.js';
import {validateQuayTerrain} from './quay-terrain.js';
import * as ochre from './ochre.js';
import {validateOasisTerrain} from './oasis-terrain.js';
import * as dune from './dune.js';
import {validateDesertTerrain} from './desert-terrain.js';
import {validateWeather as validateArid} from './arid-weather.js';
import * as sand from './sand.js';
import {validateCanyonTerrain} from './canyon-terrain.js';
import * as mineral from './mineral.js';
import * as mill from './mill.js';
import {validateLighting} from './overcast-sky.js';
import * as alloy from './alloy.js';
import {validatePeaks} from './alpine-sky.js';
import {validateFactoryTerrain} from './factory-terrain.js';

const MiB=1024*1024;
const num=(v,lo=0,hi=1)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const uint=(v,max)=>Number.isInteger(v)&&num(v,0,max);
const array=(v,n,max=n)=>Array.isArray(v)&&num(v.length,n,max);
const vec=(v,n=3,lo=-512,hi=512)=>array(v,n)&&v.every(x=>num(x,lo,hi));
const label=v=>typeof v==='string'&&v.length<=128&&!/[<>\u0000-\u001f]/.test(v);
const dict=v=>v&&Object.getPrototypeOf(v)===Object.prototype;
const own=(o,k)=>Object.hasOwn(o,k);
function check(valid,field){
  if(!valid)throw Error('Invalid district '+field);
}
function fields(v,keys){
  check(dict(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k)),keys.join('/'));
}
const tuning={
  volSunScale:4,volAmbient:2,volSigma:.1,volMaxDist:512,volFarHaze:1,volInteriorDustDensity:3,
  aoRadius:3,aoIntensity:4,aoStrength:4,bloom:1,bloomMix:1,dirt:1,streak:1,streakThreshold:16,
  flare:2,key:2,minExposure:8,maxExposure:8,adaptTau:10,agxMix:1,ca:.05,vignette:1,
  grain:.1,sharpen:2,lookPower:4,lookSat:4
};
function lighting(state){
  fields(state,['tune','saturation','wet','sun','env']);
  const t=state.tune;
  fields(t,Object.keys(tuning));
  check(Object.keys(tuning).every(k=>num(t[k],0,tuning[k]))&&t.minExposure>0&&t.minExposure<=t.maxExposure&&
    t.volMaxDist>0&&t.adaptTau>0&&t.lookPower>0&&num(state.saturation,0,4)&&num(state.wet)&&
    num(state.sun,0,16)&&num(state.env,0,8),'lighting');
}
const nativeSurfaces=['corrugated_roof','brick','concrete_painted','asphalt','brass','cardboard','chainlink','concrete_dirty','floor_epoxy','glass','glass_dirty',
  'glove_fabric','gunmetal','hull_paint','hull_red','paint_blue','paint_green','paint_red','paint_white',
  'plastic_blue','plastic_grey','polymer_tan','rope','steel_rust','tarp',
  'steel_dark','steel_worn','steel_galv','concrete','paint_grey','aluminium','rubber',
  'plastic_red','tire','polymer_black','paint_yellow','paint_teal','wood_pallet','diamond_plate',
  'steel_bare','paint_orange','wood_dark','hazard_stripes'];
const slots=['map','normalMap','bumpMap','emissiveMap','roughnessMap','metalnessMap','aoMap','envMap'];
const switches=['vertexColors','depthWrite','depthTest','transparent','polygonOffset','toneMapped',
  'fog','dithering','colorWrite','premultipliedAlpha','forceSinglePass','wireframe','alphaToCoverage','alphaHash','visible'];
const common=[...switches,'alphaTest','blending','side','shadowSide','opacity','polygonOffsetFactor',
  'polygonOffsetUnits','aoMapIntensity'];
const lit=['roughness','metalness','envMapIntensity','emissiveIntensity','flatShading','bumpScale','normalMapType'];
const physical=['clearcoat','clearcoatRoughness','ior','transmission','reflectivity','sheen','sheenRoughness','specularIntensity','thickness'];
const uniforms={
  localIllumination:'texture',yardMask:'texture',
  uDustContactField:'texture',uDustFieldBounds:4,uDustFieldHeight:2,uDustSandMap:'texture',uDustFacadePlaster:'texture',
  shelteredSupportBounds:4,shelteredWorldFbm:'texture',shelteredSupportMap:'texture',
  shelteredPbrResponse:4,shelteredPbrSurface:4,shelteredPbrMacro:'number',shelteredNormalReference:2,
  shelteredDustColor:3,shelteredMossColor:3,shelteredRockUvScale:'number',
  uTime:'number',uquayWeather:'texture',uquayContact:'texture',uquayContactBounds:4,
  uquayHall:'volume',uquayLoft:'volume',uquayHallDirection:'volume',uquayLoftDirection:'volume',
  uquayHallMin:3,uquayHallMax:3,uquayLoftMin:3,uquayLoftMax:3,uquayBounceStrength:'number',
  strataField:'texture',authoredContactMap:'texture',authoredContactBounds:4,authoredContactHeightOrigin:'height',
  millLimestoneScale:'number',millLimestoneSheltered:'number',
  uPanelGlow:'texture',alloyFracture:'texture',umineralContact:'texture',umineralContactBounds:4,umineralContactHeight:2,
  uSurfaceField:'texture',uDepositTint:3,uFinish:4,uSlWet:'number',uSlWetP:4,uSlMacro:4,uSlUv:3,uSlX:2,uLeafTime:'number'};
function material(m,textures,preset,monitors,initial=false){
  const textureCount=textures.length;
  const raster=n=>uint(n,textureCount-1)&&!textures[n].depth;
  const {finishes}=preset;
  const base=preset===sheltered&&own(m,'base');
  if(base)check(nativeSurfaces.includes(m.base)&&Object.values(m.maps).includes(-3),'base finish');
  const floor=preset===alloy&&own(m,'floor');
  if(floor)check(m.floor===true&&finishes[m.program]?.[3]?.includes('uPanelGlow'),'floor finish');
  const before=!initial&&own(m,'initial');
  const room=!initial&&preset===sheltered&&own(m,'room');
  fields(m,['type','name','props','vectors','maps','program','uniforms',...(before?['initial']:[]),...(room?['room']:[]),...(floor?['floor']:[]),...(base?['base']:[])]);
  check(label(m.name)&&uint(m.program,finishes.length-1)&&finishes[m.program][0]===m.type,'material program');
  const sprite=m.type==='SpriteMaterial',basic=m.type==='MeshBasicMaterial',coated=m.type==='MeshPhysicalMaterial';
  const props=m.props;
  fields(props,sprite?[...common.filter(k=>!['wireframe','aoMapIntensity'].includes(k)),'sizeAttenuation','rotation']:[...common,...(basic?['reflectivity']:lit),...(coated?physical:[])]);
  for(const [k,v] of Object.entries(props)){
    const valid=switches.includes(k)||k==='flatShading'||k==='sizeAttenuation'?typeof v==='boolean':
      k==='side'?uint(v,2):k==='shadowSide'?v===null||uint(v,2):k==='blending'?v===1||preset===sand&&v===2:
      k==='rotation'?num(v,-7,7):
      k==='normalMapType'?v===0:k==='ior'?num(v,1,2.5):k==='transmission'?v===0:k==='roughness'?num(v,0,2):
      ['polygonOffsetFactor','polygonOffsetUnits','bumpScale'].includes(k)?num(v,-16,16):
      ['aoMapIntensity','envMapIntensity','emissiveIntensity','thickness'].includes(k)?num(v,0,16):num(v);
    check(valid,'material '+k);
  }
  fields(m.vectors,['color',...(basic||sprite?[]:['emissive','normalScale']),
    ...(coated?['clearcoatNormalScale','specularColor','sheenColor','attenuationColor']:[])]);
  for(const [k,v] of Object.entries(m.vectors))
    check(/normalScale$/i.test(k)?vec(v,2,-32,32):vec(v,3,0,32),'material vector');
  check(dict(m.maps),'material textures');
  for(const [k,v] of Object.entries(m.maps)){
    check((sprite?k==='map':slots.includes(k)||coated&&k==='clearcoatRoughnessMap')&&(k==='envMap'?(v===-1||v===-2||preset===sheltered&&v===-4):
      raster(v)||(monitors&&basic&&k==='map'&&uint(-4-v,monitors.feeds.length-1))||(v===-3&&nativeSurfaces.includes(base?m.base:m.name)&&
        ['map','aoMap','normalMap','roughnessMap','metalnessMap'].includes(k))),'texture slot');
  }
  const names=finishes[m.program][3];
  if(preset===terminal&&names.includes('uSlWet'))check(nativeSurfaces.includes(m.name),'surface finish');
  check(array(m.uniforms,names.length),'uniform count');
  for(const [i,name] of names.entries()){
    const u=m.uniforms[i],kind=uniforms[name];
    check(array(u,2)&&(kind==='texture'?u[0]===kind&&raster(u[1]):
      kind==='volume'?u[0]==='texture'&&uint(u[1],textureCount-1)&&!!textures[u[1]].depth:
      kind==='height'?u[0]==='number'&&num(u[1],-512,512):
      kind==='number'?u[0]===kind&&num(u[1],0,1024):Number.isInteger(kind)&&u[0]==='vec'&&vec(u[1],kind,-1024,1024)),'uniform '+name);
  }
  const stock=Object.values(m.maps).includes(-3);
  if(stock)check(m.type==='MeshStandardMaterial'&&['map','normalMap','aoMap','roughnessMap','metalnessMap'].every(k=>m.maps[k]===-3),'built-in maps');
  for(const key of [...(before?['initial']:[]),...(room?['room']:[])]){
    const state=m[key];
    material(state,textures,preset,monitors,true);
    check(state.type===m.type&&state.name===m.name&&state.base===m.base&&
      stock===Object.values(state.maps).includes(-3)&&
      Object.keys(state.maps).every(k=>own(m.maps,k)),'material transition');
  }
}
function rasters(g,sideLimit,blocks,contact,port,rural){
  let pixels=0;
  for(const t of g.textures){
    const volume=port&&own(t,'depth');
    fields(t,[...(volume?['depth']:[]),'name','width','height','pixels','props','repeat','offset','center']);
    const fp=contact&&t.props?.type===1015;
    if(volume)check(uint(t.depth,64)&&t.depth>0&&t.width<=64&&t.height<=64&&[1009,1016].includes(t.props?.type),'light volume');
    const half=rural&&t.props?.type===1016;
    if(half)check(t.props.colorSpace===''&&
      (t.props.generateMipmaps?t.props.minFilter===1008&&t.props.magFilter===1006:
        t.props.minFilter===1003&&t.props.magFilter===1003),'half-float surface');
    const bpp=half?8:volume?t.depth*(t.props.type===1016?8:4):fp?16:4;
    check(label(t.name)&&uint(t.width,sideLimit)&&uint(t.height,sideLimit)&&t.width*t.height>0&&
      uint(t.pixels,g.sizes.length-1)&&g.sizes[t.pixels]===t.width*t.height*bpp&&vec(t.repeat,2,.0001,128)&&
      vec(t.offset,2,-128,128)&&vec(t.center,2,-1,1),'texture');
    pixels+=t.width*t.height;
    const p=t.props;
    fields(p,['type','format','flipY','wrapS','wrapT','colorSpace','generateMipmaps','minFilter','magFilter',
      'anisotropy','channel','premultiplyAlpha','rotation']);
    if((volume||half)&&p.type===1016&&blocks)for(const x of new Uint16Array(blocks[t.pixels]))check((x&0x7c00)!==0x7c00,'finite light volume');
    if(fp&&blocks)for(const x of new Float32Array(blocks[t.pixels]))check(num(x,-1e5,1e5),'finite contact field');
    check((volume?!p.generateMipmaps&&p.minFilter===1006&&p.magFilter===1006&&p.colorSpace==='':fp?(!p.generateMipmaps&&p.minFilter===1003&&p.magFilter===1003&&p.colorSpace===''):half||p.type===1009)&&p.format===1023&&[1000,1001].includes(p.wrapS)&&[1000,1001].includes(p.wrapT)&&
      ['','srgb'].includes(p.colorSpace)&&[p.flipY,p.generateMipmaps,p.premultiplyAlpha].every(b=>typeof b==='boolean')&&
      (half||fp||p.magFilter===1006||sideLimit>2048&&p.magFilter===1003)&&(half||fp||p.minFilter===1006||p.minFilter===1008&&p.generateMipmaps)&&
      uint(p.anisotropy,16)&&p.channel===0&&num(p.rotation,-7,7),'texture parameters');
  }
  check(pixels<=48*MiB,'texture budget');
}
const shapes={position:3,normal:3,uv:2,color:3,index:1,irradiance:3};
function graphics(g,terrain,blocks,preset,monitors){
  const loft=preset===studio,oasis=preset===ochre;
  const port=preset===terminal,desert=preset===dune,rural=preset===sheltered;
  const clay=preset===ceramic,rail=preset===freight,canyon=preset===sand;
  const facility=preset===alloy||preset===mill||clay||rail;
  const {parameterCount}=preset;
  fields(g,['tree','geometry','materials','textures','initial','final','sizes','parameters','payload','attribute']);
  check((preset===mill||port||desert||loft||clay||rail?g.attribute===null:typeof g.attribute==='string'&&
    (facility?/^[a-z][a-zA-Z0-9]{0,30}Foot$/:/^[a-z][a-zA-Z0-9]{0,30}Irradiance$/).test(g.attribute))&&
    vec(g.parameters,parameterCount,0,1024),'parameters');
  check(array(g.sizes,1,8192)&&g.sizes.every(n=>uint(n,16*MiB)&&n>0)&&
    g.sizes.reduce((a,b)=>a+b,0)<=256*MiB&&typeof g.payload==='string'&&g.payload.length<=96*MiB&&
    g.payload.length%4===0&&g.payload.startsWith('H4sI'),'payload');
  if(blocks!==undefined)check(array(blocks,g.sizes.length)&&g.sizes.every((n,i)=>
    blocks[i] instanceof ArrayBuffer&&blocks[i].byteLength===n),'buffer size');
  check(array(g.tree,port||desert?2:3)&&array(g.geometry,1,2048)&&array(g.materials,1,384)&&array(g.textures,1,rural?448:canyon?384:256),'resource count');
  lighting(g.initial);lighting(g.final);
  rasters(g,facility?4096:2048,blocks,canyon||port||rural||oasis,port,rural);
  for(const m of g.materials)material(m,g.textures,preset,monitors);
  const scanned=new Set();
  let bytes=0;
  function length(spec,width,index=false){
    const wide=(port||oasis)&&index&&spec?.[2]==='Uint32Array';
    check(array(spec,4)&&uint(spec[0],g.sizes.length-1)&&spec[1]===width&&
      spec[2]===(wide?'Uint32Array':index?'Uint16Array':'Float32Array')&&spec[3]===false,'array descriptor');
    const id=spec[0],size=g.sizes[id],count=size/(width*(index&&!wide?2:4));
    check(Number.isInteger(count)&&(bytes+=size)<=(port||rural?128:96)*MiB,'geometry budget');
    if(blocks&&!index&&!scanned.has(id)){
      for(const n of new Float32Array(blocks[id]))check(num(n,-1e5,1e5),'finite vertex');
      scanned.add(id);
    }
    return count;
  }
  const breeze=new Map();
  const counts=g.geometry.map((item,id)=>{
    fields(item,['shape','fade','groups']);
    const {shape,fade,groups}=item;
    check(dict(shape)&&own(shape,'position')&&(facility||canyon||port||desert||rural||loft||oasis||own(shape,'normal')&&own(shape,'uv'))&&array(groups,0,32),'geometry');
    const vertices=length(shape.position,3);
    let total=vertices;
    for(const [name,a] of Object.entries(shape)){
      if(rail&&name==='clearance'){
        check(length(a,1)===vertices,'surface clearance');
        continue;
      }
      if(rural&&(name==='air'||name==='wallFloorGap')){
        check(length(a,1)===vertices,'surface shading');
        continue;
      }
      if((desert||clay)&&(name==='wallFloorGap'||name==='color'&&a?.[1]===4)){
        check(length(a,name==='color'?4:1)===vertices,'contact shading');
        continue;
      }
      if(port&&name==='blink'){
        check(length(a,3)===vertices,'beacon');
        continue;
      }
      if((canyon||port)&&(name==='leafBreeze'||name==='leafFlex')){
        if(name==='leafBreeze'){
          check(own(shape,'index')&&own(shape,'leafFlex'),'grass geometry');
          breeze.set(id,length(a,3));
        }
        else check(length(a,1)===vertices,'leaf motion');
        continue;
      }
      if(preset===alloy&&name==='contact'){
        check(length(a,1)===vertices,'contact length');
        continue;
      }
      check(own(shapes,name)&&(!facility||name!=='irradiance'),'attribute');
      if(name==='position')continue;
      if(name==='index'){
        total=length(a,1,true);
        if(blocks)for(const n of new (a[2]==='Uint32Array'?Uint32Array:Uint16Array)(blocks[a[0]]))check(n<vertices,'vertex index');
      }else check(length(a,shapes[name])===vertices,'attribute length');
    }
    if(fade!==null)check(own(shape,'color')&&length(fade,3)===vertices,'initial colors');
    check(total%3===0,'triangles');
    for(const part of groups)
      check(array(part,3)&&uint(part[0],total)&&uint(part[1],total-part[0])&&uint(part[2],31),'draw group');
    return total;
  });
  const names=new Map();
  let work=0,instances=0,nodes=0,lights=0,spots=0,shadows=0;
  function visit(o,depth,interactive,parent){
    check(depth<12&&++nodes<=4096,'scene budget');
    const keys=['name','pos','rot','scale','visible','late','order','cast','receive','cull','kind','children'];
    check(label(o.name)&&vec(o.pos)&&vec(o.rot,4,-1,1)&&Math.abs(Math.hypot(...o.rot)-1)<1e-5&&
      vec(o.scale,3,-128,128)&&num(o.order,-10000,10000)&&[o.visible,o.late,o.cast,o.receive,o.cull].every(b=>typeof b==='boolean')&&
      Array.isArray(o.children),'transform');
    if(interactive&&!o.late)names.set(o.name,names.has(o.name)?null:o);
    if((port||rural)&&o.kind==='SpotLight'){
      keys.push('color','power','distance','decay','target','angle','penumbra');
      check(++spots<=12&&vec(o.color,3,0,8)&&num(o.power,0,512)&&num(o.distance,.2,128)&&num(o.decay,0,4)&&
        num(o.angle,.01,1.55)&&num(o.penumbra)&&uint(o.target,parent.children.length-1)&&parent.children[o.target].kind==='Object3D','spotlight');
      if(o.cast){
        keys.push('shadow');
        check(++shadows<=3&&array(o.shadow,2)&&[256,512,1024].includes(o.shadow[0])&&o.shadow[1]===(rural?1:-shadows),'shadow');
      }
    }else if(o.kind==='PointLight'){
      keys.push('color','power','distance','decay');
      check(++lights<=24&&vec(o.color,3,0,8)&&num(o.power,0,500)&&num(o.distance,0,128)&&num(o.decay,0,4)&&!o.cast,'light');
    }else if(canyon&&o.kind==='Sprite'){
      keys.push('center','material');
      check(vec(o.center,2,0,1)&&!o.cast&&uint(o.material,g.materials.length-1)&&
        g.materials[o.material].type==='SpriteMaterial','halo');
    }else if(o.kind==='Mesh'){
      keys.push('geometry','material');
      if(own(o,'decorative')){
        keys.push('decorative');
        check(o.decorative===true,'decoration');
      }
      if(own(o,'probeMaterial')){
        keys.push('probeMaterial');
        check(uint(o.probeMaterial,g.materials.length-1),'probe material');
      }
      check(uint(o.geometry,g.geometry.length-1)&&uint(o.material,g.materials.length-1)&&g.materials[o.material].type!=='SpriteMaterial','mesh reference');
      let count=1;
      if(own(o,'instances')){
        keys.push('instances','count');
        count=length(o.instances,16);
        check(uint(o.count,count)&&(instances+=count)<=24000,'instances');
        if(own(o,'tints')){keys.push('tints');check(length(o.tints,3)===count,'tints');}
      }
      if(breeze.has(o.geometry))check(o.instances&&count===breeze.get(o.geometry),'wind instances');
      check((work+=counts[o.geometry]*count)<=6e6,'draw budget');
    }else check(o.kind==='Group'||(port||rural)&&o.kind==='Object3D','object kind');
    fields(o,keys);
    o.children.forEach(n=>visit(n,depth+1,interactive&&!o.late,o));
  }
  g.tree.forEach((o,i)=>{check(o.kind==='Group','root');visit(o,0,i===0);});
  if(loft){
    validateLoftTerrain(terrain,names);
    return;
  }
  if(rural||canyon||oasis){
    const nodes=[];
    function relays(n){
      if(n.late)return;
      if(n.name==='relay_node')nodes.push(n);
      n.children.forEach(relays);
    }
    relays(g.tree[0]);
    check(nodes.length===3&&nodes.every(n=>n.kind==='Group'&&n.children.some(c=>c.kind==='Group'&&c.name==='relay_dynamic'&&!c.late)),'relay scenes');
  }
  if(oasis){
    validateOasisTerrain(terrain,names);
    return;
  }
  if(rural){
    validateRuralTerrain(terrain,names);
    return;
  }
  if(desert){
    validateDesertTerrain(terrain,names);
    return;
  }
  if(port){
    check(shadows===3,'shadow lights');
    validateQuayTerrain(terrain,names);
    return;
  }
  if(canyon){
    const pool=g.tree[0].children.filter(n=>n.kind==='Group'&&n.children.some(o=>o.kind==='PointLight'));
    check(lights===4&&pool.length===1&&!pool[0].late&&pool[0].children.filter(n=>!n.late&&n.kind==='PointLight').length===4&&
      array(pool[0].children.filter(n=>!n.late&&n.kind==='Sprite'),4,256),'halo lights');
    validateCanyonTerrain(terrain,names);
    return;
  }
  if(facility){
    check(lights===4&&g.tree[0].children.filter(o=>o.kind==='PointLight'&&!o.late).length===4,'lighting pool');
    validateFactoryTerrain(terrain,names,{rail});
    return;
  }
  for(const id of terrain.pool)check(names.get(id)?.kind==='PointLight','lamp reference');
  for(const {id} of terrain.destructibles)check(names.get(id)?.kind==='Group','prop reference');
  for(const {name,peck} of terrain.animals){
    const node=names.get(name);
    check(node?.kind==='Group'&&(!peck||node.children.some(n=>n.kind==='Group')),'actor reference');
  }
}
function illumination(data){
  check(vec(data.sun,3,-1,1)&&data.sun[1]>.01&&array(data.colors,5)&&data.colors.every(c=>vec(c,3,0,4)),'sun');
}
function translations(names){
  fields(names,['fr','en']);
  check(Object.values(names).every(s=>typeof s==='string'&&/^[\p{L}\p{N} ·.'’_-]{1,64}$/u.test(s)),'variant names');
}
export function validateDistrict(data,blocks,selected){
  const editions=own(data,'editions');
  const rural=editions&&data.climate==='alpine';
  const facility=data.variants?.[0]?.id==='defusal';
  const port=data.climate==='terminal'&&data.variants?.[0]?.id==='hostage';
  const loft=data.climate==='loft'&&data.variants?.[0]?.id==='hostage';
  const canyon=data.variants?.[0]?.id==='standard';
  const oasis=!editions&&facility&&data.climate==='sandstone';
  const clay=facility&&data.climate==='clay';
  const rail=facility&&data.climate==='rail';
  const overcast=facility&&data.climate==='overcast';
  fields(data,['format','id','version','author','names','description','kit','variants','presentation','world',
    'terrain','climate',...(oasis?['sun','colors','weather','graphics','teamDetail','soloSaturation','robots']:
      loft||clay||rail?['sun','colors','weather','graphics']:rural?['editions','robots','soloSaturation']:editions?['editions']:[
      ...(port?['monitors','weather']:[]),...(overcast?['lamps']:facility?['lamps','peaks']:['robots']),'sun','colors','graphics'])]);
  check(data.format==='cpmap/2'&&data.kit==='district/1'&&(editions?rural||data.climate==='sandstone':
    loft||port||overcast||clay||rail||oasis||data.climate===(facility?'harbour':canyon?'sandstone':'limestone')),'format');
  const w=data.world;
  fields(w,['min','max','bounds','shadow']);
  check(vec(w.min)&&vec(w.max)&&w.min.every((v,i)=>num(w.max[i]-v,2,224))&&vec(w.bounds,4)&&
    [w.min[0],w.max[0],w.min[2],w.max[2]].every((x,i)=>x===w.bounds[i])&&array(w.shadow,4)&&
    w.shadow.every((p,i)=>vec(p)&&(i%2||p.every((v,j)=>v<w.shadow[i+1][j]))),'world');
  if(rural){
    check(array(data.editions,2)&&array(data.variants,3)&&num(data.soloSaturation,0,4),'rescue editions');
    validatePresentation(data.presentation);
    validateRobots(data.robots);
    check(data.presentation.relays?.length===3,'objectives');
    for(const [i,v] of data.variants.entries()){
      fields(v,i?['id','group','names']:['id','group']);
      check(v.id===['hostage','restored','remaster'][i]&&v.group===(i?'solo':'hostage'),'mission');
      if(i)translations(v.names);
    }
    let total=0;
    for(const [i,e] of data.editions.entries()){
      fields(e,['sun','colors','weather','graphics']);
      illumination(e);
      graphics(e.graphics,data.terrain,i===selected?blocks:undefined,sheltered);
      validateAlpineWeather(e.weather,e.graphics.tree[0]);
      total+=e.graphics.sizes.reduce((a,b)=>a+b,0);
    }
    check(total<=352*MiB,'edition budget');
    return data;
  }
  check(array(data.variants,1,2),'variants');
  if(editions){
    check(array(data.editions,2)&&array(data.variants,2),'edition count');
    validatePresentation(data.presentation);
    let total=0;
    for(const [index,e] of data.editions.entries()){
      const v=data.variants[index];
      fields(v,['id','group','objective','names']);
      check(v.id===(index?'remaster':'defusal')&&v.group==='defusal'&&v.objective===v.group,'edition');
      translations(v.names);
      fields(e,['sun','colors','weather','graphics']);
      illumination(e);
      graphics(e.graphics,data.terrain,index===selected?blocks:undefined,dune);
      validateArid(e.weather,e.graphics.tree[0]);
      total+=e.graphics.sizes.reduce((a,b)=>a+b,0);
    }
    check(total<=256*MiB,'edition budget');
    return data;
  }
  illumination(data);
  const [round,second]=data.variants;
  const solo=canyon?round:second;
  if(!canyon)fields(round,['id','group']);
  if(loft){
    check(round.group==='hostage'&&!second,'rescue mission');
    validatePresentation(data.presentation);
    graphics(data.graphics,data.terrain,blocks,studio);
    validateLoftWeather(data.weather,data.graphics.tree[0]);
    return data;
  }
  if(oasis){
    check(round.group==='defusal'&&solo?.id==='standard'&&solo.group==='solo'&&num(data.soloSaturation,0,4),'paired missions');
    fields(solo,['id','group','names']);
    translations(solo.names);
    validateRobots(data.robots);
    validatePresentation(data.presentation);
    check(data.presentation.relays?.length===3,'objectives');
    graphics(data.graphics,data.terrain,blocks,ochre);
    const root=data.graphics.tree[0],children=root.children.filter(o=>!o.late);
    const detail=children[data.teamDetail];
    check(uint(data.teamDetail,children.length-1)&&detail.kind==='Mesh'&&!detail.children.length,'team detail');
    validateArid(data.weather,root);
    return data;
  }
  if(facility){
    check(round.group==='defusal'&&!solo,'defusal mission');
    if(rail)validateRailWeather(data.weather,data.graphics.tree[0]);
    else if(clay)validateClayWeather(data.weather,data.graphics.tree[0]);
    else if(overcast)validateLighting(data);
    else{
      check(array(data.lamps,0,256)&&data.lamps.every(v=>vec(v)),'lamp positions');
      validatePeaks(data.peaks);
    }
    validatePresentation(data.presentation);
    graphics(data.graphics,data.terrain,blocks,rail?freight:clay?ceramic:overcast?mill:alloy);
    return data;
  }
  check(canyon?!second:round.id==='hostage'&&round.group==='hostage','mission');
  if(solo!==undefined){
    fields(solo,['id','group','names']);
    translations(solo.names);
    check(solo.id==='standard'&&solo.group==='solo','solo mission');
    validateRobots(data.robots);
    check(data.terrain.relays?.length===3&&data.presentation.relays?.length===3,'relays');
  }else check(data.robots===null,'unused robot sprites');
  validatePresentation(data.presentation);
  if(port){
    check(solo,'terminal missions');
    const {monitors:m,graphics:g}=data;
    fields(m,['feeds','panel','frames','spreader','radar']);
    check(array(m.feeds,1,8),'cameras');
    for(const f of m.feeds){
      fields(f,['name','from','direction']);
      check(label(f.name)&&vec(f.from)&&vec(f.direction,4,-1,1)&&Math.abs(Math.hypot(...f.direction)-1)<1e-5,'camera pose');
    }
    validateWeather(data.weather);
    graphics(g,data.terrain,blocks,terminal,m);
    check(uint(m.panel,g.textures.length-1),'panel');
    const t=g.textures[m.panel];
    check(!t.depth&&t.props.type===1009&&array(m.frames,8)&&m.frames[0]===t.pixels&&
      m.frames.every(i=>uint(i,g.sizes.length-1)&&g.sizes[i]===g.sizes[t.pixels]),'relay frames');
    for(const path of [m.spreader,m.radar]){
      check(array(path,1,10),'animation path');
      let node=g.tree[1];
      for(const id of path){
        check(uint(id,node.children.length-1),'animation reference');
        node=node.children[id];
      }
      check(node.kind==='Group','animated assembly');
    }
    return data;
  }
  if(!canyon)validateMissionTerrain(data.terrain);
  graphics(data.graphics,data.terrain,blocks,canyon?sand:mineral);
  return data;
}
