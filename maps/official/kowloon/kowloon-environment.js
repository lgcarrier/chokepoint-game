import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { Mn, en } from '../../../engine/world.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';

// Keep authored night distinct from an explicit midnight selection on replay.
function kowloonConfigure(){
  const climate=basiliqueConfigure({authoredHour:0,
    layer:raw=>['coastal-wind','maritime-wind'].includes(raw)?'coastal-wind':'rainstorm',
    sun(light){light.dir.set(-.42,.74,.52).normalize();}});
  if(climate.hour===null){
    Mn.dir.set(-.42,.74,.52).normalize();
    Mn.color.setHex(0x91b5e2);Mn.intensity=.68;
    en.zenith.setHex(0x101e35);en.horizon.setHex(0x455670);
    en.horizonAway.setHex(0x354561);en.fog.setHex(0x203043);
  }
  window.CZKowloonClimate=climate;
}
function kowloonBackdrop(G){
  const root=new G.THREE.Group();G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
function kowloonGround(G){return {...basiliqueGround(G),kind:'market'};}

function createKowloonWeather(G,root,layout,art){
  const T=G.THREE,climate=window.CZKowloonClimate;
  const tops=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,rainFaces:tops.concat(layout.rainFaces),ramps:[],glass:[]},
    {size:448,origin:-6,span:112,bottom:-7,range:32});
  const ambience=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,5,50],range:145,gain:.097},
    {id:'city-boulevard',synth:'hum',position:[48,1,99],range:85,gain:.08},
    {id:'passing-traffic',synth:'flyby',position:[37,1,98],range:65,gain:.095,triggered:true,interval:13.7},
    {id:'neon-transformer',synth:'hum',position:[37,5,59],range:24,gain:.066},
    {id:'platform',synth:'pipe',position:[64,-2,67],range:23,gain:.075,eqProfile:'stone_vault'},
    {id:'subway-echo',synth:'drip',position:[51,-3,64],range:20,gain:.069,eqProfile:'stone_vault'},
  ];
  return createBasiliqueWeather(G,root,layout,art,{id:'kowloon',climate,cover,ambience,fog:[45,150],particles:()=>null,
    gain:(id,base,inside)=>id==='subway-echo'||id==='platform'?base*(G.camera.position.y<0?1:.08):base*(inside?.36:1)});
}

// A 1 m RGB irradiance volume keeps every neon sign and pendant lit even
// when the four local actor lights move on. The alpha channel stores the
// sharper cores used for broken, view-dependent highlights on wet streets.
function kowloonIrradiance(T,root,lamps,kit,halos){
  const day=window.CZKowloonClimate.daylight;
  const width=112,layers=24,field=new Uint8ClampedArray(width*width*layers*4);
  for(const [x,y,z,color,power=1,r=9] of lamps){
    const col=new T.Color(color);
    for(let k=0;k<layers;k++){
      const Y=k-6;
      if(Math.abs(Y-y)>r||y<-.5&&Y>=0||y>1&&Y<-.6)continue;
      for(let i=Math.max(0,Math.floor(x+6-r));i<Math.min(width,x+7+r);i++)
        for(let j=Math.max(0,Math.floor(z+6-r));j<Math.min(width,z+7+r);j++){
          const d=(i-6-x)**2+(j-6-z)**2+(Y-y)**2;
          if(d>r*r)continue;
          const p=4*((k*width+j)*width+i);
          const e=135*power*(1-d/(r*r))**2/(1+.21*d);
          field[p]+=e*col.r;field[p+1]+=e*col.g;field[p+2]+=e*col.b;
          field[p+3]+=255*power*Math.exp(-d*.56);
        }
    }
  }
  const volume=new T.DataTexture(new Uint8Array(field.buffer),width,width*layers,T.RGBAFormat);
  volume.name='kowloon-market-lights';volume.magFilter=volume.minFilter=T.LinearFilter;volume.needsUpdate=true;
  const materials=new Set();
  root.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material);});
  for(const mat of materials){
    const before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
    const road=mat===kit.road||mat===kit.paving||mat===kit.deck;
    const rain=road&&window.CZKowloonClimate.weather==='rainstorm';
    mat.customProgramCacheKey=()=>key+'|kowloon-irradiance'+(rain?'|puddles':'');
    mat.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.uDistrict={value:volume};
      shader.uniforms.uNightGain={value:2.95-1.66*day};
      shader.vertexShader='varying vec3 kwWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          kwWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          kwWorld=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif
        `);
      shader.fragmentShader=`varying vec3 kwWorld;
        uniform sampler2D uDistrict;
        uniform float uNightGain;
        vec4 district(vec3 p){
          vec2 uv=clamp(p.xz+6.5,vec2(.5),vec2(111.5));
          float h=clamp(p.y+6.,0.,23.);
          vec2 a=vec2(uv.x,uv.y+112.*floor(h))/vec2(112.,2688.);
          return mix(texture2D(uDistrict,a),texture2D(uDistrict,a+vec2(0.,1./24.)),fract(h));
        }
        `+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          vec3 spill=district(kwWorld).rgb;
          reflectedLight.indirectDiffuse+=spill*diffuseColor.rgb*uNightGain;
          ${rain?`
          // Project a mirror ray at the two usual heights of shop fittings.
          // Aggregate normals break up the reflection as the eye moves.
          vec3 view=normalize(kwWorld-cameraPosition);
          vec3 nrm=inverseTransformDirection(normal,viewMatrix);
          vec3 ray=reflect(view,normalize(mix(vec3(0.,1.,0.),nrm,.36)));
          float h=max(.16,ray.y);
          vec4 low=district(kwWorld+ray*2.65/h);
          vec4 tall=district(kwWorld+ray*5.5/h);
          // Large shallow puddles surrounded by fine, rough aggregate.
          vec2 p=kwWorld.xz;
          float wet=texture2D(roughnessMap,p*.078).g+texture2D(roughnessMap,p*.183).g*.44;
          float pool=1.-smoothstep(.63,1.08,wet+.54*nrm.x);
          float shape=mapRain*max(0.,nrm.y)*clamp((.86-roughnessFactor)*2.6,0.,1.)*(.51+1.18*pool);
          vec3 reflection=low.rgb*(.31+low.a*1.33)+tall.rgb*(.23+tall.a*1.48);
          reflectedLight.indirectSpecular+=reflection*shape*(.22+.78*pow(1.-clamp(-view.y,0.,1.),3.));
          `:''}
        `);
    };
  }
  // Camera-facing luminous halos share one transparent draw and respect depth.
  const points=[],colors=[],coords=[];
  for(const [x,y,z,color,size] of halos){
    const rgb=new T.Color(color).toArray();
    for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){
      points.push(x,y,z);colors.push(...rgb);coords.push(s,t,size);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [id,array] of [['position',points],['tint',colors],['offset',coords]])
    geo.setAttribute(id,new T.Float32BufferAttribute(array,3));
  const halo=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{strength:{value:.44-.29*day}},vertexShader:`
      attribute vec3 tint,offset;varying vec3 c;varying vec2 uv0;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);uv0=offset.xy;
        c=tint*(1.-smoothstep(25.,60.,-p.z));
        p.xy+=uv0*offset.z*.55;p.z+=.072;gl_Position=projectionMatrix*p;
      }`,fragmentShader:`varying vec3 c;varying vec2 uv0;uniform float strength;
      void main(){float r=length(uv0);gl_FragColor=vec4(c,strength*max(0.,exp(-r*4.)-.019));}`});
  const lights=new T.Mesh(geo,halo);lights.name='kowloon-light-bloom';root.add(lights);
}

export { createKowloonWeather, kowloonBackdrop, kowloonConfigure, kowloonGround, kowloonIrradiance };
