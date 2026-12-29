import { Mn, en } from '../../../engine/world.js';
import { chasmBackdrop, chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { buildFloe } from './floe.js';

const sea=-8.5;

// Both geothermal stacks eject a narrow jet which fans out in the same
// crosswind as the precipitation. One instanced pass, no particle objects.
function vapour(T,climate,sky,clock,severe) {
  const count=24, geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, -1,1,0, 1,1,0
  ],3));
  geometry.setIndex([0,1,2,2,1,3]);
  const cells=[];
  // Stack mouths in canopies.js, 10.32 m plinth + 4.28 m vent.
  for(const x of [84,86.2])for(let i=0;i<count;i++)cells.push(x,14.6,20,i/count);
  geometry.instanceCount=cells.length/4;
  geometry.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(cells),4));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock,noiseMap:sky.tNoise,wind:{value:severe?.41:.15},
      tint:{value:new T.Color(.19,.29,.42).lerp(new T.Color(.89,.92,.96),climate.daylight)},
      density:{value:climate.weather==='heat-wave'?.025:.082}},
    vertexShader:`
      attribute vec4 cell;
      uniform float clock,wind;
      varying vec2 uvFog,drift;
      varying float strength;
      void main(){
        float age=fract(cell.w+clock*.178+cell.x*.19);
        float t=age*5.62,phase=cell.w*628.3+cell.x;
        float radius=.25+t*(.32+.079*sin(phase));
        vec3 p=cell.xyz;
        p.y+=.11+1.96*t-.14*t*t;
        p.xz+=wind*t*t*vec2(1.+.15*cos(clock*.32),-.35+.10*sin(clock*.21));
        p.xz+=t*.086*vec2(sin(t+phase),cos(t-phase));
        vec4 eye=viewMatrix*vec4(p,1.);
        eye.xy+=position.xy*radius;
        gl_Position=projectionMatrix*eye;
        uvFog=position.xy;
        drift=vec2(phase+.31*t,-.38*t-phase*.56);
        strength=smoothstep(0.,.09,age)*(1.-smoothstep(.33,.99,age));
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      uniform vec3 tint;
      uniform float density;
      varying vec2 uvFog,drift;
      varying float strength;
      void main(){
        float noise=texture2D(noiseMap,(uvFog*2.9+drift)/256.).r;
        float alpha=(1.-smoothstep(.04,.96,dot(uvFog,uvFog)))*strength*(.26+noise);
        gl_FragColor=vec4(tint,density*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  geometry.boundingSphere=new T.Sphere(new T.Vector3(91,18,18),14);
  const plume=new T.Mesh(geometry,material);
  plume.name='aurora-geothermal-vapour';
  return plume;
}

// Mipmapped slopes derived from Bastion's wave field break the reflection
// of the moon and the aurora across the stretches of unfrozen water.
function polarSea(T,climate,sky,clock,severe){
  const material=new T.ShaderMaterial({
    uniforms:{
      clock,chop:{value:bastionChop(T)},sheet:sky.uBasiliqueSheet,
      lightDir:{value:Mn.dir},key:{value:Mn.color},horizon:{value:en.horizonAway},
      daylight:{value:climate.daylight},curtain:{value:climate.aurora},chopScale:{value:severe?.94:.43}
    },
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform vec3 lightDir,key,horizon;
      uniform float clock,sheet,daylight,chopScale,curtain;
      uniform sampler2D chop;
      void main(){
        vec3 eye=normalize(cameraPosition-p);
        vec2 drift=vec2(.021,-.012)*clock;
        vec2 plane=p.xz*vec2(.029,.018);
        vec3 swell=texture2D(chop,plane-drift).rgb;
        vec3 ripple=texture2D(chop,plane*3.31+.42*swell.rg+drift).rgb;
        vec2 slope=(swell.rg-.5+.62*(ripple.rg-.5))*chopScale;
        vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
        float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float glint=max(0.,dot(normal,normalize(eye+lightDir)));
        vec3 mirror=reflect(-eye,normal);
        float ribbon=exp(-abs(mirror.y-.32-.14*sin(9.*mirror.x))*9.);
        vec3 emerald=vec3(.028,.24,.161)*ribbon*curtain;
        vec3 deep=mix(vec3(.003,.009,.018),vec3(.013,.068,.095),daylight);
        vec3 water=mix(deep*(.81+.32*swell.b),horizon+emerald,.09+.51*fresnel);
        water+=key*(.13+daylight)*(.77*pow(glint,166.)+.15*pow(glint,28.));
        water+=vec3(.14,.25,.36)*sheet;
        gl_FragColor=vec4(mix(water,horizon,smoothstep(52.,320.,length(cameraPosition-p))),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const plane=new T.Mesh(new T.PlaneGeometry(1150,1150),material);
  plane.name='aurora-polar-sound';
  plane.rotation.x=-Math.PI/2;
  plane.position.set(50,sea,50);
  return plane;
}

// The outer range catches the key light above the stratus. Lower down,
// layered tidal ice gives way to exposed seams of slate and packed snow.
// Only the two Aurora meshes use this finish. They share the relief tile
// with the nearby glacier and move the cloud bank with the same clock.
function snowline(G,range,climate,sky) {
  const T=G.THREE,far=range.name==='chasm-far-snowline';
  const geo=range.geometry,p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    const bearing=Math.atan2(z-50,x-50);
    const cut=Math.max(0,Math.cos(3*bearing+1.02));
    const h=(y+10)*(far?.68:.415)*(1-(far?.35:.54)*cut);
    const dips=2.3*Math.sin(.036*x+.067*z)+1.7*Math.cos(.072*x-.024*z);
    const step=far?16:8;
    const row=(h+dips)/step,level=Math.floor(row);
    const ledge=(level+T.MathUtils.smoothstep(row-level,.29,.64))*step-dips;
    const spur=Math.abs(Math.sin(.091*x-.057*z+.58*dips))+.5*Math.abs(Math.cos(.22*z+.13*x));
    const cutback=(far?10:4)*(.75-spur)*T.MathUtils.smoothstep(h,0,far?70:24);
    p.setY(i,sea+T.MathUtils.lerp(h,ledge,far?.29:.77)+cutback);
  }
  geo.computeVertexNormals();
  // Spend the triangles hidden behind opaque water on the glacier at the rail.
  const faces=geo.index.array,exposed=[];
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2];
    if(Math.max(p.getY(a),p.getY(b),p.getY(c))>=sea)exposed.push(a,b,c);
  }
  geo.setIndex(exposed);
  const m=range.material;
  m.fog=false;
  m.customProgramCacheKey=()=>'aurora-polar-range';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      mineralRelief:{value:chasmMountainRelief(G)},sun:{value:Mn.dir},sunColor:{value:Mn.color},
      haze:{value:en.horizonAway},day:{value:climate.daylight},
      gust:sky.uChasmGust,whiteout:sky.uChasmWhiteout,drift:sky.uChasmDrift,flash:sky.uBasiliqueSheet
    });
    shader.vertexShader='attribute float shelter; varying float hollow; varying vec3 summit,gradient;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nsummit=position;gradient=normal;hollow=shelter;');
    shader.fragmentShader=chasmTriplanarReliefShader+`
      varying vec3 summit,gradient;
      varying float hollow;
      uniform vec3 sun,sunColor,haze;
      uniform vec2 drift;
      uniform float day,gust,whiteout,flash;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 n=normalize(gradient),w=pow(abs(n),vec3(3.));
      w/=max(.001,w.x+w.y+w.z);
      vec4 crag=strata(summit/58.,w);
      vec3 warp=vec3(.11,-.07,.09)*crag.w;
      vec4 scree=strata(summit/14.7+warp,w);
      vec3 shadeN=normalize(n-1.21*crag.xyz-.74*scree.xyz);
      float seam=sin(dot(summit,vec3(.156,1.48,-.23))+4.*crag.w+.94*scree.w);
      float ledge=smoothstep(.1,.87,seam);
      float ridge=clamp(.65*crag.w+.43*scree.w+.075*ledge,0.,1.);
      float glacier=1.-smoothstep(-4.,11.,summit.y+6.*ridge);
      float snow=smoothstep(.72,.945,shadeN.y+.47*(ridge-.59)+.1*hollow-.47*glacier);
      float incidence=max(0.,dot(sun,shadeN));
      float shoulder=clamp(.41+.59*shadeN.y-.35*hollow,.18,1.);
      vec3 slate=mix(vec3(.043,.078,.119),vec3(.23,.32,.4),ridge*ridge);
      vec3 shelf=mix(vec3(.04,.16,.25),vec3(.27,.59,.71),ridge*.85+.15*ledge);
      vec3 surface=mix(mix(slate,shelf,glacier),vec3(.75,.87,.99)*(.71+.47*ridge),snow);
      vec3 fill=mix(vec3(.039,.089,.158),vec3(.23,.31,.48),day);
      vec3 light=fill*shoulder+sunColor*incidence*mix(.24,1.04,day)*(1.-whiteout*.79);
      vec3 face=surface*(light+vec3(.17,.26,.34)*flash);
      vec2 uvCloud=summit.xz/485.-drift*.12;
      float cloud=texture2D(mineralRelief,uvCloud).r;
      float fringe=texture2D(mineralRelief,uvCloud*3.8+summit.y*.006).r;
      float ceiling=3.+26.*cloud+13.*fringe+7.*gust;
      float bank=(1.-smoothstep(0.,15.,abs(summit.y-ceiling)))*smoothstep(.38,.69,cloud);
      float distanceHaze=smoothstep(75.,445.,length(cameraPosition-summit));
      float mist=.04+.49*distanceHaze+.17*glacier;
      mist+=(1.-mist)*(.51*bank+whiteout*.52+gust*.09);
      diffuseColor.rgb=mix(face,haze*1.13,clamp(mist,0.,1.));
    `);
  };
}

export function backdrop(G) {
  const T=G.THREE,climate=window.CZAuroraClimate,{weather}=climate;
  const bank=chasmBackdrop(G),root=bank.root;
  root.name='aurora-icefield';
  const sky=G.render.sky.material.uniforms;
  const severe=weather==='rainstorm'||weather==='snowstorm';
  sky.uChasmWhiteout.value=severe?.85:weather==='coastal-rain'?.53:.11;
  for(const range of root.children)snowline(G,range,climate,sky);
  root.userData.scenery.triangles=root.children.reduce((n,o)=>n+o.geometry.index.count/3,0);
  const clock={value:0};
  root.add(buildFloe(G,sea),polarSea(T,climate,sky,clock,severe));
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    root.add(vapour(T,climate,sky,clock,severe));
  return {...bank,update(dt){
    clock.value+=dt;
    sky.uChasmDrift.value.set(-clock.value*.015,clock.value*.008);
    sky.uChasmGust.value=(severe?.6:.14)+.08*Math.sin(clock.value*.32);
  }};
}
