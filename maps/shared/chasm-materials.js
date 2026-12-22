import { createRiverbankDefusalMaterials } from '../official/whiteout/ruin-materials.js';
import { createEnvironmentArtKit } from './common.js';
import { createMasonryFinish } from './masonry-finishes.js';
import { createOfficeMaterials } from './interior-materials.js';
import { chasmMountainRelief, chasmTriplanarReliefShader } from './chasm-environment.js';

// Original Chasm architecture is dressed with Office, Riverbank and Masonry finishes.
// World-space UVs keep quarry courses, paving and bridge grain at human scale.
function createChasmMaterials(G,hd=null) {
  const T = G.THREE;
  const monastery = hd?null:createRiverbankDefusalMaterials(T, false);
  const heritage = createEnvironmentArtKit(T, (lib,kind)=>createMasonryFinish(lib,kind,!!hd));
  const winter = hd?null:createOfficeMaterials(T, false);
  function clone(material, name, tint) {
    const m = material.clone();
    m.name = 'chasm-' + name;
    m.vertexColors = true;
    if (tint) m.color.set(tint);
    return m;
  }
  function finish(name, color, roughness = .9, metalness = 0) {
    return new T.MeshStandardMaterial({name:'chasm-' + name, color, roughness, metalness,
      vertexColors:true, side:T.DoubleSide});
  }
  // Fine fissures branch through the body of an opaque glacier. A toroidal
  // tile places copies across each edge, so cracks remain joined between repeats.
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  // Periodic value noise is baked once. Milky pockets of air, submerged
  // mineral rafts and clear blue ice all survive the distant mip levels.
  function tileNoise(u,v,cells){
    const x=u*cells,y=v*cells,ix=Math.floor(x),iy=Math.floor(y);
    const hash=(a,b)=>{
      const m=Math.imul((a%cells+cells)%cells+173,32537)^Math.imul((b%cells+cells)%cells+3391,17117);
      return (Math.imul(m^(m>>>13),1597334677)>>>0)/4294967295;
    };
    const fx=x-ix,fy=y-iy,tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);
    const low=hash(ix,iy)*(1-tx)+hash(ix+1,iy)*tx;
    const high=hash(ix,iy+1)*(1-tx)+hash(ix+1,iy+1)*tx;
    return low*(1-ty)+high*ty;
  }
  const icePixels=ctx.createImageData(512,512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const u=x/512,v=y/512;
    const warp=tileNoise(u,v,5)*.12,grain=tileNoise(u,v,73);
    const cloud=.40*tileNoise(u+warp,v,4)+.32*tileNoise(u-warp,v,9)+
      .20*tileNoise(u,v+warp,18)+.08*grain;
    const air=Math.max(0,(cloud-.43)*2.7);
    const fog=air*(.61+.39*tileNoise(u,v,34)),i=(y*512+x)*4;
    icePixels.data[i]=45+63*cloud+108*fog;
    icePixels.data[i+1]=112+44*cloud+63*fog;
    icePixels.data[i+2]=145+37*cloud+42*fog;
    icePixels.data[i+3]=255;
  }
  ctx.putImageData(icePixels,0,0);
  let seed = 4023;
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  for (let j=0; j<5500; j++) {
    ctx.fillStyle = j%2 ? 'rgba(224,251,251,.04)' : 'rgba(15,69,87,.035)';
    ctx.fillRect(rand()*512, rand()*512, 1+rand()*13, 1+rand()*3);
  }
  const lines = [];
  function fissure(x,y,a,n,branch) {
    const points = [[x,y]];
    for (let j=0; j<n; j++) {
      a += (rand()-.5)*.62;
      const step = 8+rand()*16;
      x += Math.cos(a)*step; y += Math.sin(a)*step;
      points.push([x,y]);
      if (branch && j%5===2) fissure(x,y,a+(rand()<.5?-.91:.85),2+Math.floor(rand()*4),false);
    }
    lines.push({points,branch});
  }
  for (let j=0; j<19; j++) fissure(rand()*512,rand()*512,rand()*Math.PI*2,6+Math.floor(rand()*10),true);
  for (const {points,branch} of lines) for (const dx of [-512,0,512]) for (const dz of [-512,0,512]) {
    ctx.beginPath(); points.forEach(([x,z],j)=>j?ctx.lineTo(x+dx,z+dz):ctx.moveTo(x+dx,z+dz));
    ctx.lineWidth=hd?(branch?3.1:1.6):(branch?5.2:2.1); ctx.strokeStyle=hd?'rgba(23,67,100,.31)':'rgba(23,67,100,.66)'; ctx.stroke();
    ctx.lineWidth=hd?(branch?1.28:.57):(branch?1.85:.8); ctx.strokeStyle=branch?'rgba(219,247,246,.72)':'rgba(200,237,240,.58)'; ctx.stroke();
  }
  const glacier = new T.CanvasTexture(canvas);
  glacier.colorSpace=T.SRGBColorSpace; glacier.wrapS=glacier.wrapT=T.RepeatWrapping;
  glacier.repeat.setScalar(1/14); glacier.anisotropy=hd?8:4;
  const ice = finish('glacier',0xffffff,.40,.04);
  ice.map=glacier; ice.bumpMap=glacier; ice.bumpScale=.048;
  ice.customProgramCacheKey=()=> 'chasm-channel-ice';
  ice.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 channelP; varying vec3 channelN;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nchannelP=position;channelN=normal;');
    shader.fragmentShader='varying vec3 channelP; varying vec3 channelN;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
        if(channelP.y < -3.8 && channelN.y>.8){
          vec2 p=channelP.xz;
          float folds=sin(.53*p.y+.23*p.x)+.49*cos(.74*p.x-.36*p.y);
          float center=53.+4.4*sin((p.y-31.)*.091);
          float mainStream=abs(p.x-center)-folds;
          float mouth=abs(p.y-(69.8+.8*sin(.24*p.x)))-.45*folds;
          float channel=min(mainStream,mouth+max(57.-p.x,0.));
          float shoal=smoothstep(2.2,8.8,channel);
          vec3 deep=diffuseColor.rgb*vec3(.53,.76,.90);
          vec3 shelf=diffuseColor.rgb*vec3(1.12,1.17,1.12)+vec3(.028,.05,.045);
          diffuseColor.rgb=mix(deep,shelf,shoal*.72+.1);
        }`);
  };
  const snow=hd?.snow||clone(winter.get('','snow'),'snow','#f5faff');
  const paving=clone(heritage.finish('paving'),'paving','#c9d9ec');
  // Ten HD courses or six original courses at about 34 cm per row.
  const pavingPeriod=hd?3.46:2.05;
  const pavingTextures=new Map();
  for(const key of ['map','normalMap','roughnessMap','aoMap','metalnessMap']){
    const source=paving[key];
    if(!source)continue;
    if(!pavingTextures.has(source)){
      const copy=source.clone();
      copy.repeat.setScalar(1/pavingPeriod);
      copy.needsUpdate=true;
      pavingTextures.set(source,copy);
    }
    paving[key]=pavingTextures.get(source);
  }
  const cobbles=hd?`vec3 monasteryPaving(vec3 c){
    float l=dot(c,vec3(.32,.55,.13));
    return vec3(.86,.94,1.01)*(.041+l*.92);
  }`:`vec3 monasteryPaving(vec3 c){
    float tone=dot(c,vec3(.21,.72,.07));
    return mix(vec3(.26,.27,.275),vec3(.47,.46,.44),smoothstep(.12,.46,tone));
  }`;
  paving.customProgramCacheKey=()=>'chasm-worn-cobbles-snow-opening'+(hd?'-hd':'');
  paving.onBeforeCompile=shader=>{
    shader.uniforms.roofPowder={value:snow.map};
    shader.vertexShader='varying vec3 pavingPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npavingPosition=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=cobbles+'\nvarying vec3 pavingPosition;uniform sampler2D roofPowder;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        diffuseColor.rgb=monasteryPaving(diffuseColor.rgb);
        vec2 footprint=(pavingPosition.xz-vec2(81.,37.))/vec2(5.8,6.5);
        if(abs(pavingPosition.y)<.12 && dot(footprint,footprint)<1.45){
          vec2 p=pavingPosition.xz;
          float rim=length(footprint)+.11*sin(p.x*1.7+sin(p.y))+.065*sin(p.y*3.-p.x*.8);
          float tracked=smoothstep(.08,1.2,abs(p.x-79.5-1.4*sin(p.y*.37)));
          float sediment=(1.-smoothstep(.55,1.08,rim))*(.31+.60*tracked);
          diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(roofPowder,p*.34).rgb,sediment);
        }`);
  };
  // Scoured patches in an otherwise continuous snowpack show the reused
  // paving at foot level and give players a reading of slope and distance.
  const snowStone=clone(snow,'snow-on-paving');
  snowStone.customProgramCacheKey=()=> 'chasm-snow-on-paving-4'+(hd?'-hd':'');
  snowStone.onBeforeCompile=shader=>{
    shader.uniforms.chasmPaving={value:paving.map};
    shader.vertexShader='varying vec3 chasmPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nchasmPosition = (modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader=cobbles+`\nuniform sampler2D chasmPaving; varying vec3 chasmPosition;
      float snowHash(vec2 p){return fract(sin(dot(p,vec2(83.13,47.51)))*13758.443);}
      float snowPatch(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(snowHash(i),snowHash(i+vec2(1,0)),f.x),
          mix(snowHash(i+vec2(0,1)),snowHash(i+1.),f.x),f.y);
      }\n`+shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       vec2 p=chasmPosition.xz;
       float drift=.51*snowPatch(p*.34)+.31*snowPatch(p*.83)+.13*snowPatch(p*2.4)+.05*snowPatch(p*7.5)-.5;
       // The treads between the doors have blown clear. The uneven margin
       // belongs to the same snow texture as the banks at the foot of the walls.
       float north=(1.-smoothstep(2.0,6.5,abs(p.y-11.3-1.6*sin(p.x*.23)) + drift*4.))*step(p.y,21.);
       float alley=(1.-smoothstep(.9,4.5,abs(p.x-18.-2.1*sin(p.y*.19)) + drift*3.5))*step(42.,p.y)*step(p.x,28.);
       float ring=abs(length((p-vec2(19.5,36.))*vec2(.91,1.))-5.15);
       float court=1.-smoothstep(.9,4.0,ring+3.*drift);
       float towardGate=(1.-smoothstep(1.3,3.,abs(p.x-18.3)+drift))*smoothstep(38.,42.,p.y)*step(p.y,48.);
       float south=(1.-smoothstep(1.6,3.5,min(abs(p.x-50.),abs(p.x-60.))+.6*drift))*(1.-smoothstep(83.,91.,p.y))*step(81.,p.y);
       // Wind and foot traffic clear a shallow S across the ice ascent.
       // A quarter-circle bends the same trail onto the sanctuary landing.
       float rampT=clamp((p.x-66.)/16.,0.,1.);
       float rampTrack=abs(p.y-(54.4+2.*sin(3.14159*rampT)+1.3*rampT));
       float onRamp=step(66.,p.x)*step(p.x,82.)*step(52.,p.y)*step(p.y,60.);
       vec2 corner=p-vec2(82.,52.5);
       float onBend=step(0.,corner.x)*step(0.,corner.y)*step(p.x,87.)*step(p.y,60.);
       float radius=length(corner);
       float ascent=max(onRamp*(1.-smoothstep(.84,2.0,rampTrack+drift*1.35)),
         onBend*(1.-smoothstep(.84,1.95,abs(radius-3.2)+drift*1.35)));
       float tracked=max(ascent,max(max(north,alley),max(court,max(towardGate,south))));
       vec3 worn=monasteryPaving(texture2D(chasmPaving,p/${pavingPeriod}).rgb);
       float crust=smoothstep(-.12,.1,.23+drift-tracked*.54);
       diffuseColor.rgb=mix(worn,diffuseColor.rgb,crust);`);
    if(hd){
      shader.uniforms.pavingRelief={value:paving.normalMap};
      shader.fragmentShader='uniform sampler2D pavingRelief;\n'+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`
          vec3 grit=texture2D(pavingRelief,chasmPosition.xz/${pavingPeriod}).xyz*2.-1.;
          vec3 powder=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;
          normal=normalize(tbn*mix(grit,powder,crust));`);
    }
  };
  const stone=hd?.stone||clone(monastery.get('','stone'),'quarried-stone','#c3cfd7');
  const engraving=hd?.border||clone(monastery.get('','stat'),'carved-frieze','#89b69e');
  const jade=hd?.jade||clone(monastery.get('','stone'),'carved-jade','#aacfb1');
  const rock=clone(heritage.finish('sandstone'),'quarry-schist','#c3cfda');
  // Mountain schist breaks into tilted beds. Soft frost lodges on the
  // upturned edges, leaving exposed wet charcoal-blue fracture faces.
  function mineralVein(m,kind) {
    m.customProgramCacheKey=()=> 'chasm-mineral-4-'+kind;
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 mineralP; varying vec3 mineralN;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nmineralP=(modelMatrix*vec4(transformed,1.)).xyz;mineralN=normal;');
      s.fragmentShader=`varying vec3 mineralP;varying vec3 mineralN;
        float gritHash(vec2 p){return fract(sin(dot(p,vec2(31.71,183.2)))*43758.5453);}
        float gritNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gritHash(i),gritHash(i+vec2(1.,0.)),f.x),mix(gritHash(i+vec2(0.,1.)),gritHash(i+vec2(1.,1.)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 pp=mineralP;vec2 q=vec2(pp.x*.77+pp.z*.64,pp.y+.23*pp.z-.15*pp.x);
        float quarry=gritNoise(q*.36),grain=gritNoise(q*4.2),micro=gritNoise(q*24.);
        float bed=fract(q.y*1.86+.42*quarry+.12*grain);
        float edge=1.-smoothstep(.013,.095,min(bed,1.-bed));
        ${kind==='rock'?`
          float quartz=smoothstep(.50,.80,quarry*.57+grain*.25+.18*gritNoise(q*12.));
          vec3 shale=mix(vec3(.105,.135,.161),vec3(.34,.33,.30),quarry*.70+grain*.30);
          shale=mix(shale,vec3(.48,.52,.53),quartz*.48+edge*.30);
          shale*=.84+.14*micro+.13*sin(bed*6.28);
          float hoar=clamp((normalize(mineralN).y-.19)*1.15+.33*quarry+.18*edge-.16,0.,.7);
          diffuseColor.rgb=mix(shale,vec3(.70,.79,.81),hoar*.76);`:
          kind==='jade'?`
          float vein=1.-smoothstep(.015,.075,abs(fract(q.y*2.3+.84*quarry)-.5));
          vec3 pigment=mix(vec3(.088,.224,.155),vec3(.25,.42,.30),.7*quarry+.3*grain);
          diffuseColor.rgb=mix(pigment,vec3(.55,.64,.45),vein*.31)*(.87+.13*micro);`:
          `vec2 wall=vec2(abs(mineralN.x)>abs(mineralN.z)?pp.z:pp.x,pp.y);
          float course=floor(wall.y/.51);
          vec2 blocks=vec2(wall.x/1.16+.49*mod(course,2.),wall.y/.51);
          blocks+=.018*vec2(grain-.5,quarry-.5);
          vec2 joint=min(fract(blocks),1.-fract(blocks))*vec2(1.16,.51);
          float face=smoothstep(.007,.036,min(joint.x,joint.y));
          float piece=gritHash(floor(blocks));
          float patina=.75+.24*piece+.17*grain+.13*micro;
          diffuseColor.rgb*=mix(vec3(.55,.52,.49),vec3(1.04,.99,.94)*patina,face);`}
      `);
    };
  }
  mineralVein(rock,'rock');
  if(!hd){mineralVein(jade,'jade');mineralVein(stone,'masonry');}
  const ashlar=hd?.ashlar||clone(heritage.finish('ashlar'),'ashlar','#c3d7e7');
  const timber=clone(hd?.cedar||heritage.finish('wood'),'cedar','#e2c6b4');
  const bridgeWood=clone(timber,'silvered-cedar','#ffffff');
  bridgeWood.customProgramCacheKey=()=>'chasm-weathered-deck';
  bridgeWood.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float woodGrain=dot(diffuseColor.rgb,vec3(.32,.55,.13));
      diffuseColor.rgb=mix(vec3(.195,.166,.13),vec3(.53,.49,.42),smoothstep(.04,.37,woodGrain));`);
  };
  const cliffRock=clone(rock,'outer-basalt','#655348');
  const mineralTile=chasmMountainRelief(G);
  cliffRock.normalMap=null;
  cliffRock.customProgramCacheKey=()=>'chasm-outer-basalt-triplanar'+(hd?'-hd':'');
  cliffRock.onBeforeCompile=shader=>{
    shader.uniforms.mineralRelief={value:mineralTile};
    shader.vertexShader='varying vec3 basaltP,basaltN;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbasaltP=(modelMatrix*vec4(position,1.)).xyz;basaltN=mat3(modelMatrix)*normal;');
    shader.fragmentShader=chasmTriplanarReliefShader+'\nvarying vec3 basaltP,basaltN;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 faceN=normalize(basaltN);
        vec3 blend=pow(abs(faceN),vec3(4.));blend/=max(.001,blend.x+blend.y+blend.z);
        vec4 blocks=strata(basaltP/9.7,blend),chips=strata(basaltP/1.18+vec3(.11,.58,.39),blend);
        float mineral=blocks.w*.66+chips.w*.34;
        float bed=abs(fract(dot(basaltP,vec3(-.077,.38,.052))+blocks.w*.55+chips.w*.12)-.5);
        float joint=abs(fract(dot(basaltP,vec3(.22,.034,.161))+blocks.w*.36)-.5);
        float crack=(1.-smoothstep(.013,.067,min(bed,joint)))*smoothstep(.33,.68,blocks.w);
        vec3 basalt=mix(vec3(.046,.041,.037),vec3(.24,.19,.145),clamp(1.64*mineral-.37,0.,1.));
        basalt=mix(basalt,vec3(.037,.049,.058),crack*.69);
        float frost=smoothstep(.28,.76,faceN.y+.42*(blocks.w-.5)+.16*chips.w);
        diffuseColor.rgb=mix(basalt,vec3(.48,.54,.56),frost*.57);
        ${hd?`
        float striation=sin(dot(basaltP,vec3(.68,9.5,1.6))+blocks.w*8.+chips.w*1.7);
        float fissure=smoothstep(.73,.99,striation)*smoothstep(.34,.58,blocks.w);
        basalt*=.64+.73*chips.w+.17*striation-.36*fissure;
        float snowCatch=faceN.y+.83*(blocks.w-.49)+.72*(chips.w-.5)-.075*striation;
        float cap=smoothstep(.36,.68,snowCatch);
        diffuseColor.rgb=mix(basalt,vec3(.68,.78,.86)*(.84+.2*chips.w),cap);`:''}
        #ifdef USE_COLOR
          diffuseColor.rgb*=.77+.23*vColor.rgb;
        #endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 fractureN=normalize(faceN-blocks.xyz*.48-chips.xyz*.59);
        normal=normalize(mat3(viewMatrix)*fractureN)*faceDirection;`);
  };
  const icicle=finish('icicle',0xb7dae2,.29,.08);
  const bronze=hd?.bronze||finish('patinated-bronze',0xad8352,.55,.49);
  const lamplight=finish('lantern-paper',0xf4cd88);
  lamplight.emissive.setHex(0xffb465);lamplight.emissiveIntensity=1.6;
  const palette={snow,snowStone,ice,stone,jade,engraving,ashlar,paving,timber,bridgeWood,bronze,rock,cliffRock,icicle,lamplight,
    charcoal:finish('iron',0x35434b,.64,.35),
    roof:finish('blue-slate',0x766e61), red:finish('vermilion',0xa73e31),
    gold:finish('brass',0xdac18b,.53,.49), rope:finish('braided-rope',0x85775b),
    shade:finish('soot',0x333839), flagBlue:finish('flag-blue',0x4b839b),
    flagYellow:finish('flag-yellow',0xc7a451), flagGreen:finish('flag-green',0x587e6a),
    paper:finish('painted-white',0xe6e1d0)};
  return hd?Object.assign(palette,hd):palette;
}

export { createChasmMaterials };
