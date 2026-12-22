import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { provingLandscape } from './proving-landscape.js';

// Use the shared sky before the host captures the environment probe.
function provingConfigure(){
  window.CZProvingClimate=basiliqueConfigure({sun(key,sky){
    key.dir.set(-.48,.70,.52).normalize();
    key.color.setHex(0xf2f4f7);key.intensity=3.74;
    sky.zenith.setRGB(.21,.35,.50);
    sky.horizon.setRGB(.92,.93,.93);
    sky.horizonAway.setRGB(.61,.73,.79);
    sky.fog.setHex(0xc8d0d8);
  }});
}
function provingBackdrop(G){
  const root=new G.THREE.Group();
  root.name='proving-skyline';
  G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
function provingGround(G){return basiliqueGround(G);}

// Keep the sloping glass roof and every floor of the utility village in a
// single 25 cm chart. A player on the deck and one under it see different rain.
function provingRoofChart(T,layout){
  const tops=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  return isotopeRainCover(T,{
    boxes:layout.boxes,ramps:[],glass:[],rainFaces:tops.concat(layout.rainFaces)
  },{size:640,origin:-10,span:160,bottom:-12,range:32});
}

// Small wind-borne spruce seeds. The wind and rain share the same drift
// integral and world height mask, including at the edge of each bridge.
function provingWind(T,root,cover,climate,drift){
  const geo=new T.InstancedBufferGeometry(),time={value:0};
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -.75,0,0, -.4,-.3,0, .95,-.08,.17, 1,.21,0, -.18,.36,-.08
  ],3));
  geo.setIndex([0,1,4,4,1,2,2,3,4]);
  geo.instanceCount=climate.weather==='rainstorm'?165:240;
  let seed=0xbf51;
  const data=Float32Array.from({length:geo.instanceCount*4},()=>(
    (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  geo.setAttribute('seed',new T.InstancedBufferAttribute(data,4));
  const material=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{time,drift,cover:{value:cover.texture},bounds:{value:cover.bounds},
      light:{value:(.17+climate.daylight)*(climate.weather==='rainstorm'?.56:1)}},
    vertexShader:`
      attribute vec4 seed;
      uniform vec2 drift;
      uniform vec4 bounds;
      uniform float time,light;
      uniform sampler2D cover;
      varying vec3 tint;
      void main(){
        vec3 extent=vec3(43.,19.,43.);
        float a=time*(2.14+seed.w)+seed.y*75.;
        vec3 p=extent*seed.xyz+vec3(drift.x,-time*(.63+.37*seed.x),drift.y)*(.72+.25*seed.w);
        p+=vec3(.55*sin(a),.42*sin(1.3*a),.44*cos(.49*a));
        vec3 delta=mod(p-cameraPosition+extent*.5,extent)-extent*.5;
        p=cameraPosition+delta;
        float top=bounds.z+bounds.w*texture2D(cover,(p.xz-bounds.x)/bounds.y).r;
        float weight=smoothstep(top+.09,top+.29,p.y)*smoothstep(1.6,3.1,length(delta))
          *(1.-smoothstep(14.,21.,length(delta)))*(1.-smoothstep(7.,9.5,abs(delta.y)));
        if(weight<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 u=vec3(cos(a),0.,sin(a));
        float spin=2.41*a;
        vec3 v=vec3(-u.z*sin(spin),cos(spin),u.x*sin(spin));
        p+=mat3(u,v,cross(u,v))*position*(.024+.026*seed.w)*weight;
        tint=mix(vec3(.14,.073,.025),vec3(.66,.49,.26),seed.x)*
          (.65+.35*abs(cos(spin))+.18*position.x)*light;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='proving-spruce-seeds';mesh.frustumCulled=false;root.add(mesh);
  return {mesh,time};
}

function createProvingWeather(G,root,layout,art){
  const T=G.THREE,climate=window.CZProvingClimate,storm=climate.weather==='rainstorm';
  const terrain=provingLandscape(G,root,layout,art,climate);
  const cover=provingRoofChart(T,layout);
  const ambience=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[70,10,60],range:180,gain:storm?.175:.11},
    {id:'rotation-fan',synth:'fan',position:[70,9,60],range:25,gain:.074},
    {id:'range-hvac',synth:'hum',position:[67,7,19],range:36,gain:.057},
    {id:'bunker-pipe',synth:'pipe',position:[94,-4,105],range:20,gain:.059,eqProfile:'stone_vault'},
    {id:'canyon-trough',synth:'fountain',position:terrain.trough,range:13,gain:.16},
    {id:'canyon-cable',synth:'rope_creak',position:[37,0,93],range:22,gain:.11,triggered:true,interval:10.1},
    {id:'windsock',synth:'cloth',position:[130,6,28],range:32,gain:.115}
  ];
  if(!storm)ambience.push(climate.daylight>.3
    ? {id:'mountain-birds',synth:'bird',position:[8,10,94],range:47,gain:.114,triggered:true,interval:21.3}
    : {id:'forest-night',synth:'crickets',position:[12,1,91],range:58,gain:.067});
  const weather=createBasiliqueWeather(G,root,layout,{
    lampSites:art.lampSites,beaconSites:terrain.beaconSites
  },{id:'proving',climate,cover,particles:provingWind,fog:[80,240],ambience,
    gain(id,base,inside){
      const indoor=id==='rotation-fan'||id==='range-hvac'||id==='bunker-pipe';
      return base*(inside===indoor?1:.26);
    }
  });
  // The nearest four fixtures share real spill. Keep the flame sources
  // warm and the permanent work lights a cooler neutral white.
  for(const light of weather.lights){
    if(light.name.startsWith('basilique-lantern-')){
      light.name=light.name.replace('basilique-lantern-', 'proving-work-light-');
      light.color.setHex(0xffe7c6);
      light.distance=12;
    }
  }
  return {...weather,cover,
    update(dt){terrain.update(dt);weather.update(dt);},
    cutaway(active){terrain.cutaway(active);weather.cutaway(active);},
    snapshot(){return {...weather.snapshot(),landscape:terrain.stats};}
  };
}

export { createProvingWeather, provingBackdrop, provingConfigure, provingGround };
