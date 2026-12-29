import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';

// The hour rotates this key before the reflection probe is captured. Keep the
// actual layer ID in the replay, including the lighter, thunder-free shower.
export function configure() {
  window.CZMedinaClimate = basiliqueConfigure({
    seasons:['heat-wave','coastal-rain'],
    layer:id => id==='tropical-storm' ? 'rainstorm' : id,
    sun(key,sky,layer) {
      const heat=layer==='heat-wave', shower=layer==='coastal-rain', storm=layer==='rainstorm';
      key.dir.set(-.56,heat?.95:.62,.55).normalize();
      key.color.setHex(storm?0xcddfee:shower?0xfff4e5:heat?0xffd296:0xffe3ad);
      key.intensity=shower?2.88:heat?5.13:4.48;
      sky.zenith.setHex(heat?0x86b3cc:shower?0x6784a0:0x4184c3);
      sky.horizon.setHex(heat?0xffdb9e:shower?0xdfe5e8:0xffe9c9);
      sky.horizonAway.setHex(heat?0xf1ce9e:shower?0xa5bfd1:0xb1d5e9);
      sky.fog.setHex(heat?0xf0c794:shower?0xaac2ce:0xdec9ac);
    }
  });
}

export function backdrop(G) {
  const root=G.level.root.getObjectByName('medina-skyline');
  return {stub:false,root,skyline:root,update(){}};
}

export function ground(G) {
  return {...basiliqueGround(G),kind:'medina'};
}

function ambience({weather,daylight},rain) {
  const hot=weather==='heat-wave';
  const sources=[
    {id:'maritime-wind',synth:'wind',position:[50,8,50],diffuse:true,range:150,gain:hot?.047:.091+.093*rain},
    {id:'riad-fountain',synth:'fountain',position:[47,3.93,14.3],range:18,gain:.14},
    {id:'leather-lines',synth:'cloth',position:[24,7,25],range:21,gain:hot?.027:.072+.03*rain},
    {id:'cedar-bridge',synth:'rope_creak',position:[45,4.86,42],range:16,gain:.11,triggered:true,interval:9.7},
    {id:'market-cloth',synth:'cloth',position:[10,3.37,63.7],range:20,gain:hot?.02:.043+.055*rain},
    {id:'vault-bazaar',synth:'drip',position:[49,.2,66],range:19,gain:.10,eqProfile:'stone_vault'},
    {id:'vault-cellar',synth:'drip',position:[80,-.5,59],range:20,gain:.13,eqProfile:'stone_vault'},
  ];
  if (daylight>.35) sources.push({id:'souk',synth:'market_murmur',position:[51,4.2,51],range:28,gain:.088-.062*rain});
  if (!rain) sources.push({id:'grove',synth:daylight>.35?'cicadas':'crickets',
    position:[61,8,27],range:47,gain:hot?.09:.046});
  return sources;
}

// Airborne flecks on dry days move with the shared wind. The same field
// that shelters the cellar from rain masks them below each bridge and awning.
function dust(T,root,cover,climate,drift) {
  if (!['coastal-wind','heat-wave'].includes(climate.weather) || climate.daylight<.1) return null;
  const hot=climate.weather==='heat-wave';
  const geo=new T.InstancedBufferGeometry(), time={value:0};
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,0,1,0],3));
  geo.instanceCount=hot?560:280;
  let seed=0x4d44;
  const seeds=Float32Array.from({length:geo.instanceCount*4},()=>
    (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time,drift,chart:{value:cover.texture},bounds:{value:cover.bounds},
      speed:{value:hot?.13:.72},sun:{value:climate.daylight}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time,sun,speed;
      uniform vec2 drift;
      uniform vec4 bounds;
      uniform sampler2D chart;
      varying float light;
      void main(){
        vec3 span=vec3(27.,11.,27.);
        float phase=seed.w*19.+time*(.62+.34*seed.y);
        vec3 p=seed.xyz*span+vec3(drift.x*speed,-.38*time,drift.y*speed)*(.68+.51*seed.w);
        p+=vec3(.24*cos(phase),.43*sin(phase*1.47),.36*sin(phase));
        vec3 d=mod(p-cameraPosition+span*.5,span)-span*.5;
        p=cameraPosition+d;
        float top=bounds.z+texture2D(chart,(p.xz-bounds.x)/bounds.y).r*bounds.w;
        float air=smoothstep(top+.13,top+.41,p.y)*smoothstep(1.,2.8,length(d));
        air*=(1.-smoothstep(9.,13.4,length(d)))*(1.-smoothstep(4.,5.5,abs(d.y)));
        vec4 eye=viewMatrix*vec4(p,1.);
        eye.xy+=position.xy*vec2(.011,.007)*(.4+.9*seed.w);
        light=air*sun*(.14+.37*pow(abs(sin(phase*2.)),5.));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        gl_FragColor=vec4(1.34,.86,.42,light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='medina-dust';
  mesh.frustumCulled=false;
  root.add(mesh);
  return {mesh,time};
}

export function createEnvironment(G,layout,root,kit) {
  const T=G.THREE,climate=window.CZMedinaClimate,night=1-climate.daylight;
  const heat=climate.weather==='heat-wave';
  const rain=climate.weather==='rainstorm'?1:climate.weather==='coastal-rain'?.46:0;
  const rainFaces=layout.slabs.map(s=>s.top).concat(layout.rainFaces ?? []);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,rainFaces,ramps:[],glass:[]},
    {size:512,origin:-8,span:128,bottom:-6,range:24});
  kit.windowLit.emissiveIntensity=.10+1.2*night;
  kit.lantern.emissiveIntensity=.66+4.3*night;
  const lampSites=layout.lamps.map(([x,y,z,color=0xffbe76,power])=>{
    const height=y-G.physics.groundHeight(x,z,y-.3);
    return {x,y:y-.17,z,color,power:power ?? T.MathUtils.clamp(height*height*.12,.94,2.25)};
  });
  const weather=createBasiliqueWeather(G,root,layout,{lampSites,beaconSites:[]},{
    id:'medina',climate,cover,particles:dust,rainScale:rain,fog:heat?[39,136]:rain?[49,154]:[60,175],
    ambience:ambience(climate,rain),
    gain(id,base,inside) {
      if (id.startsWith('vault-')) return base*(inside && G.camera.position.y<1.5?1:.12);
      return base*(inside?.27:1);
    }
  });
  for (const [i,lamp] of weather.lights.entries()) {
    lamp.name='medina-lantern-'+i;
    lamp.distance=11.5;
  }
  if (night>0) root.add(new T.HemisphereLight(0xadc8f9,0x7694b5,.43*night));
  Object.assign(G.render.tune,{aoRadius:.56,aoStrength:.81,aoIntensity:1.14,lookSat:1.045});
  G.mats.uniforms.wet.value=0;
  return {
    weather,shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    update:weather.update
  };
}
