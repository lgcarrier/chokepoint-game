import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { canopyContacts, canopyRelief } from './canopy-relief.js';
import { canopySconces } from './canopy-ruins.js';
import { createCanopyHangarFloor } from './canopy-signal.js';

// The native map toolchain uses generated textures. Keep the established PBR
// finishes in metres and add the tropical patina in world space so it runs
// continuously across wall segments, trim and individual terrace stones.
function createCanopyMaterials(T,layout) {
  const kit={};
  function finish(key,recipe,tint) {
    const m=createMasonryFinish(T,recipe,true);
    m.name='Canopy '+key;
    m.onBeforeCompile=()=>{};
    m.customProgramCacheKey=()=>'canopy-basic';
    m.color.set(tint);
    kit[key]=m;
    return m;
  }
  function pigment(key,color,roughness=.85,metalness=0) {
    const m=new T.MeshStandardMaterial({name:'Canopy '+key,color,roughness,metalness,vertexColors:true,side:T.DoubleSide});
    kit[key]=m;return m;
  }
  function texture(canvas,repeat=1) {
    const t=new T.CanvasTexture(canvas);
    t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
    t.repeat.setScalar(repeat);t.anisotropy=8;return t;
  }
  const wall=finish('wall','ashlar',0xe4ead3),paving=finish('paving','paving',0xe9e6c3);
  const dark=wall.clone();dark.name='Canopy dark limestone base';dark.color.set(0x929c7e);kit.darkStone=dark;
  const tunnel=paving.clone();tunnel.name='Canopy wet tunnel';tunnel.color.set(0xafb6a3);kit.tunnelStone=tunnel;
  const cliff=finish('cliff','sandstone',0xaab4a2);
  const dirt=finish('dirt','packed-earth',0xddab88);
  const understory=dirt.clone();understory.name='Canopy leaf mould';understory.color.set(0x7e8d5d);kit.soil=understory;
  kit.riverSilt=dirt.clone();kit.riverSilt.name='Canopy wet sandbars';kit.riverSilt.color.set(0x98a58c);
  kit.riverbed=cliff.clone();kit.riverbed.name='Canopy submerged cobble';kit.riverbed.color.set(0x718779);
  kit.carving=canopyRelief(T,false);kit.frieze=canopyRelief(T,true);
  const ivy=pigment('ivy',0x66832e,.65);
  ivy.map=dirt.map;ivy.color.setRGB(.64,1.56,.55);
  ivy.normalMap=dirt.normalMap;
  pigment('binding',0xb26234,.84);
  pigment('wrap',0xbca373,.87);
  pigment('lens',0xffd788,.34).emissive.setRGB(4,1.57,.32);
  const sconces=canopySconces(layout).map(p=>new T.Vector3(...p));
  const noise=`
    float canopyHash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float canopyNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(canopyHash(i),canopyHash(i+vec2(1.,0.)),f.x),mix(canopyHash(i+vec2(0.,1.)),canopyHash(i+1.),f.x),f.y);}
  `;
  for(const [mat,style] of [[wall,'stone'],[dark,'stone'],[paving,'stone'],[tunnel,'stone'],[cliff,'rock'],[dirt,'dirt'],[understory,'soil']]){
    mat.customProgramCacheKey=()=>'canopy-patina-hd-'+style;
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 canopyP,canopyN;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncanopyP=(modelMatrix*vec4(transformed,1.)).xyz;canopyN=normalize(mat3(modelMatrix)*normal);');
      s.uniforms.canopyLights={value:sconces};
      s.fragmentShader='uniform vec3 canopyLights['+sconces.length+'];\n'+noise+'\nvarying vec3 canopyP,canopyN;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 patinaUV=canopyP.xz+vec2(canopyP.y*.61,canopyP.y*.83);
        float large=canopyNoise(patinaUV*.22),small=canopyNoise(patinaUV*2.2),grain=canopyNoise(patinaUV*12.);
        float moisture=.55*large+.30*small+.15*grain;
        ${style==='stone'||style==='rock'?`
        float chalk=dot(diffuseColor.rgb,vec3(.37,.50,.13));
        vec3 mineral=vec3(chalk*1.18,chalk*1.035,chalk*.82);
        float wet=canopyNoise(vec2(canopyP.x+canopyP.z,canopyP.y*.22)*1.45);
        mineral*=.79+.21*wet+.10*small;
        float pores=texture2D(map,vMapUv*3.63).g-.27;
        float moss=smoothstep(.515,.655,moisture+.046*max(0.,canopyN.y)+.30*pores);
        mineral*=1.+.63*pores;
        diffuseColor.rgb=mix(mineral,mineral*vec3(.31,.54,.21),moss*.86);
        ${style==='rock'?`
          vec2 bedding=vec2(canopyP.x*.65+canopyP.z*.49,canopyP.y+canopyP.x*.15-canopyP.z*.09);
          float fracture=canopyNoise(bedding*vec2(1.4,5.))+canopyNoise(bedding*14.)*.30;
          float seam=abs(fract(bedding.y*2.3+.52*fracture)-.5);
          float oxide=canopyNoise(bedding*.71);
          float exposed=smoothstep(.38,.79,oxide+.13*small);
          vec3 chips=mix(vec3(.083,.087,.068),vec3(.37,.35,.26),fracture*.85);
          diffuseColor.rgb=mix(diffuseColor.rgb,chips*(.55+.45*smoothstep(.008,.087,seam)),exposed*.77+.14);
        `:''}
        `:`float sand=texture2D(map,vMapUv*4.73).g;
        diffuseColor.rgb*=(.60+.49*large+.23*small)*(.79+1.26*sand);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.61,.89,.56),smoothstep(.55,.76,moisture)*.7);`}`);
      if(style==='stone')s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Only the two gate lamps reach the ford. The other nine are
        // beyond the river, in the eastern galleries below the deck.
        bool atGate=canopyP.x>46. && canopyP.x<62. && canopyP.y<2.2 && abs(canopyP.z-46.64)<4.35;
        if(atGate || (canopyP.x>65.9 && canopyP.x<91.1 && canopyP.z>28. && canopyP.z<86.1)){
          float pool=0.;
          for(int j=0;j<${sconces.length};j++){
            if((j<2)!=atGate)continue;
            vec3 ray=canopyLights[j]-canopyP;
            float r2=dot(ray,ray);
            if(r2>=1./.053)continue;
            float fade=max(0.,1.-.053*r2);
            float facing=max(.16,dot(canopyN,ray)*inversesqrt(.01+r2));
            pool+=fade*fade*facing/(.57+r2);
          }
          totalEmissiveRadiance+=vec3(5.3,2.15,.62)*diffuseColor.rgb*pool;
        }`);
    };
  }
  kit.wood=finish('wood','wood',0xc6ab88);
  const pine=kit.wood.clone();pine.name='Canopy expedition crate battens';pine.color.setRGB(1.36,1.31,1.14);kit.pine=pine;
  const stencil=document.createElement('canvas');stencil.width=512;stencil.height=256;
  const ink=stencil.getContext('2d');
  ink.fillStyle='#ddd0a7';ink.fillRect(0,0,512,256);ink.strokeStyle='#3f443a';ink.lineWidth=9;
  ink.strokeRect(17,17,478,222);ink.fillStyle='#414238';ink.font='bold 65px monospace';ink.fillText('FIELD KIT',43,100);
  ink.font='bold 48px monospace';ink.fillText('07 / 27',44,176);
  ink.fillRect(323,140,100,9);ink.fillRect(323,162,57,7);ink.fillRect(323,182,89,6);
  kit.stencil=pigment('flight case stencil',0xcec8ba,.95);kit.stencil.map=texture(stencil);kit.iron=finish('iron','metal',0xa7b6ac);
  const fencing=document.createElement('canvas');fencing.width=fencing.height=128;
  const wire=fencing.getContext('2d');wire.lineWidth=4.5;wire.strokeStyle='#555e53';
  for(let i=-4;i<8;i++){
    for(const s of [-1,1]){wire.beginPath();wire.moveTo(i*32,0);wire.lineTo(i*32+s*64,128);wire.stroke();}
  }
  kit.fence=pigment('comm yard chain link',0x929c93,.66,.25);kit.fence.map=texture(fencing,1.45);kit.fence.alphaTest=.40;
  const steel=pigment('metal',0xffffff,.62,.32);
  // Rolled sheets have shallow physical flutes, oxidation under laps and
  // pin-size rivets. The metre UVs are also shared by the curved hangar roof.
  let seed=29483;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const panel=document.createElement('canvas');panel.width=panel.height=1024;
  const c=panel.getContext('2d'),data=c.createImageData(1024,1024);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    const wave=Math.cos(x*Math.PI/16),lap=y<5||x<4,n=(rand()-.5)*11;
    const tint=142+wave*16+Math.sin(x*.177)*3+Math.sin(x*.046+Math.sin(y*.010))*3+n-(lap?38:0),i=(y*1024+x)*4;
    data.data[i]=tint;data.data[i+1]=tint+3;data.data[i+2]=tint-2;data.data[i+3]=255;
  }
  c.putImageData(data,0,0);
  for(let i=0;i<430;i++){
    const x=rand()*1024,y=(rand()<.6?rand()**3:rand())*1024,w=1+rand()*7,h=3+rand()**2*100;
    const grd=c.createLinearGradient(0,y,0,y+h);grd.addColorStop(0,'rgba(119,59,29,.54)');grd.addColorStop(1,'rgba(126,80,43,0)');
    c.fillStyle=grd;c.fillRect(x,y,w,h);
  }
  for(let x=8;x<1024;x+=64)for(const y of [10,500,1012]){c.fillStyle='#55574e';c.fillRect(x,y,4,5);c.fillStyle='#a9afa5';c.fillRect(x+1,y,2,2);}
  steel.map=texture(panel,.34);steel.bumpMap=steel.map;steel.bumpScale=.021;
  kit.metalWall=steel;kit.metal=createCanopyHangarFloor(T);kit.riverbank=kit.dirt;
  const cloth=pigment('cloth',0xffffff,.98);
  const fabric=document.createElement('canvas');fabric.width=fabric.height=512;
  const fc=fabric.getContext('2d');fc.fillStyle='#8a8964';fc.fillRect(0,0,512,512);
  for(let j=0;j<160;j++){
    const x=rand()*512,y=rand()*512,r=2+rand()*36;
    fc.beginPath();fc.ellipse(x,y,r,r*(.25+rand()*.6),rand()*4,0,Math.PI*2);
    fc.fillStyle=j%3?'rgba(58,63,38,.15)':'rgba(180,164,119,.20)';fc.fill();
  }
  for(let x=0;x<512;x+=3){fc.fillStyle=x%2?'rgba(35,39,23,.10)':'rgba(213,204,156,.12)';fc.fillRect(x,0,1,512);fc.fillRect(0,x,512,.8);}
  cloth.map=texture(fabric,.70);cloth.bumpMap=cloth.map;cloth.bumpScale=.006;
  kit.sail=cloth.clone();kit.sail.name='Canopy faded sand sail';kit.sail.color.setRGB(1.42,1.29,.97);
  pigment('rope',0x655540,.94);pigment('dish',0xc2c5ac,.58,.23);pigment('gold',0xc89b55,.65,.22);
  // The ford reflects the sky, the two banks and a proxy of the real arch.
  // This avoids a second scene draw. The coordinates of the reflected gate
  // and the falloff of the lamps follow the two piers, even in the reverse view.
  const water=pigment('water',0x33685c,.22,.05);
  water.transparent=true;water.opacity=.80;water.depthWrite=false;
  const time={value:0},climate=window.CZCanopyClimate;
  water.customProgramCacheKey=()=>'canopy-ford-hd';
  water.onBeforeCompile=s=>{
    s.uniforms.riverClock=time;
    s.uniforms.riverSky={value:(.12+.88*climate.daylight)*(climate.weather==='rainstorm'?.50:1)};
    s.vertexShader='varying float canopyBank; varying vec3 riverP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverP=position;canopyBank=uv.x;');
    s.fragmentShader='varying float canopyBank; varying vec3 riverP;uniform float riverClock,riverSky;\n'+noise+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 q=riverP.xz;
        vec2 current=q-vec2(.037,.213)*riverClock;
        float shoal=canopyNoise(q*.37)+.22*canopyNoise(q*2.2);
        vec2 p=current*vec2(1.64,3.21);
        float wrinkle=canopyNoise(p)+.42*canopyNoise(p*3.8+riverClock*.45);
        float eddy=canopyNoise(q.yx*vec2(3.,6.)+vec2(-.47,.24)*riverClock);
        float wave=sin(p.y*4.1+p.x*1.83+wrinkle*5.3+eddy);
        float smallWave=sin(p.y*9.7-p.x*3.7+eddy*5.6+wrinkle);
        float skyGap=smoothstep(2.4,5.60,abs(q.y-42.));
        float margin=min(canopyBank,1.-canopyBank);
        float lace=(1.-smoothstep(.007,.074,margin))*smoothstep(.72,1.28,wrinkle+.32*wave);
        diffuseColor.rgb*=vec3(.74,.92,.94)*(.46+.78*shoal)*(.65+.35*skyGap);
        diffuseColor.a=.68+.21*smoothstep(.015,.24,margin);
        diffuseColor.rgb+=vec3(.12,.16,.12)*lace;
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 N=normalize(vec3((eddy-.5)*.185+.031*wave,1.,(wrinkle-.71)*.20+.051*wave+.02*smallWave));
        normal=normalize(mat3(viewMatrix)*N);
      `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        vec3 eye=normalize(cameraPosition-riverP);
        vec3 ray=reflect(-eye,N);
        float fresnel=pow(1.-max(0.,dot(eye,N)),3.);
        float height=ray.y+.22*canopyNoise(ray.xz*18.);
        float gap=smoothstep(.25,.65,height);
        vec3 canopy=mix(vec3(.017,.048,.028),vec3(.31,.56,.61),gap);
        float toward=ray.z<0.?46.26:37.75;
        float dist=(toward-riverP.z)/(ray.z+.00001);
        vec2 hit=riverP.xy+ray.xy*dist;
        float x=abs(hit.x-54.);
        if(dist>0.&&dist<36.&&x<8.&&hit.y<3.18){
          // Blend into the neighbouring water as the view crosses the
          // proxy plane. A hard cut leaves a ruler-straight line at the piers.
          vec3 openWater=canopy;
          float weight=smoothstep(0.,1.25,dist*(.75+.54*eddy))
            *(1.-smoothstep(6.,8.,x))*(1.-smoothstep(2.6,3.18,hit.y))
            *(1.-smoothstep(28.,36.,dist));
          float roof=ray.z<0.?1.24-.076*x*x:1.32-.13*x*x;
          float throat=ray.z<0.?1.82:3.97;
          if(x>throat||hit.y>roof){
            float leaf=step(1.95,x)*step(x,3.54)*step(hit.y,.43);
            canopy=mix(vec3(.106,.132,.092),vec3(.116,.047,.021),leaf)*(.44+.52*eddy);
            if(ray.z<0.){
              vec2 offset=vec2(x-2.87,hit.y-.97);
              canopy+=vec3(1.2,.63,.15)/(riverSky*(1.+95.*dot(offset,offset)));
            }
          }else canopy*=.27;
          canopy=mix(openWater,canopy,weight);
        }
        reflectedLight.indirectSpecular=canopy*riverSky*(.14+.97*fresnel)*(.21+.79*skyGap);
        reflectedLight.indirectDiffuse*=.44+.56*skyGap;
      `);
  };
  canopyContacts(T,layout,kit);
  return {kit,update(dt){time.value=(time.value+dt)%3600;}};
}

export { createCanopyMaterials };
