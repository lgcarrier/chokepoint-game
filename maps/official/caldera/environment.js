import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { buildCoast, seaLevel } from './coast.js';

// Use the same layer IDs as the launcher and replay system. The default
// afternoon is authored separately from the twenty-four fixed solar hours.
export function configure() {
  window.CZCalderaClimate = basiliqueConfigure({
    layer:id => ({'maritime-wind':'coastal-wind','heat-wave':'summer','coastal-rain':'rainstorm'})[id] ?? id,
    seasons:['summer'],
    sun(key,sky,layer) {
      const hot = layer === 'summer';
      key.dir.set(-.5,hot ? .94 : .70,.51).normalize();
      key.color.setHex(hot ? 0xffdfa6 : 0xfff5de);
      key.intensity = hot ? 4.93 : 4.32;
      sky.zenith.setHex(hot ? 0x7faed0 : 0x468acd);
      sky.horizon.setHex(hot ? 0xffe0ae : 0xf6eee2);
      sky.horizonAway.setHex(hot ? 0xead1b3 : 0xa0d5ef);
      sky.fog.setHex(hot ? 0xf7dbb7 : 0xc4dfee);
    }
  });
}

export function backdrop(G) {
  const root = G.level.root.getObjectByName('caldera-coast');
  return {stub:false,root,skyline:root,update(){}};
}

export function ground(G) {
  return {...basiliqueGround(G),kind:'caldera'};
}

function ambience({weather,daylight}) {
  const storm = weather==='rainstorm', heat = weather==='summer';
  return [
    {id:'maritime-wind',synth:'wind',position:[50,7,50],range:150,diffuse:true,gain:storm?.17:heat?.045:.115},
    {id:'breakers',synth:'sea',position:[-5,seaLevel,46],range:78,gain:storm?.29:.21},
    {id:'harbor-surf',synth:'sea',position:[48,seaLevel,104],range:46,gain:.16},
    {id:'mooring',synth:'rope_creak',position:[42,-2,101],range:24,gain:.10,triggered:true,interval:11.4},
    {id:'vault-echo',synth:'drip',position:[50,1,58],range:22,gain:.093,eqProfile:'stone_vault'},
    {id:'vault-air',synth:'pipe',position:[79,.4,58],range:25,gain:.047,eqProfile:'stone_vault'},
    {id:'vault-cellar',synth:'drip',position:[81,6,18],range:17,gain:.065,eqProfile:'stone_vault'},
    ...storm ? [] : [
      {id:'thickets',synth:daylight>.3?'cicadas':'crickets',position:[38,9,21],range:46,gain:heat?.096:.048},
      {id:'canopies',synth:'cloth',position:[43,7,41],range:26,gain:heat?.024:.075}
    ]
  ];
}

// Horizontal triangles on eaves and projecting awnings also shelter the
// player. Keep the actual arch footprint instead of a bounding rectangle.
export function shelterChart(T,layout,root,kit) {
  const rainFaces = layout.slabs.map(s=>s.top);
  const trims = new Set([kit.wood,kit.shutter,kit.plaster,kit.limestone,kit.blue,
    kit.marble,kit.wine,kit.enamel,kit.tileEdge]);
  for (const part of root.children) {
    if (!part.isMesh || !trims.has(part.material)) continue;
    const {position:p,normal:n} = part.geometry.attributes;
    const point = i=>[p.getX(i),p.getY(i),p.getZ(i)];
    for(let i=0;i<p.count;i+=3) {
      if(n.getY(i)<.3) continue;
      const area2 = (p.getX(i+1)-p.getX(i))*(p.getZ(i+2)-p.getZ(i)) -
                    (p.getX(i+2)-p.getX(i))*(p.getZ(i+1)-p.getZ(i));
      if(Math.abs(area2)>.1) rainFaces.push([point(i),point(i+1),point(i+2)]);
    }
  }
  return isotopeRainCover(T,{boxes:layout.boxes,rainFaces,ramps:[],glass:[]},
    {size:512,origin:-8,span:128,bottom:-6,range:32});
}

// Fallen bougainvillea bracts catch the onshore breeze. The same height
// chart that shelters the vaults from rain keeps them clear of windblown debris.
function petals(T,root,cover,climate,drift) {
  if(climate.weather!=='coastal-wind') return null;
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    0,-1,0, .7,0,0, .36,.82,.3, -.13,1,.2, -.76,0,-.16, 0,.22,.42
  ],3));
  geometry.setIndex([0,1,5,1,2,5,2,3,5,3,4,5,4,0,5]);
  geometry.instanceCount=310;
  let seed=78017;
  const values = Float32Array.from({length:4*geometry.instanceCount},()=>
    ((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(values,4));
  const time={value:0};
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{time,drift,chart:{value:cover.texture},bounds:{value:cover.bounds},light:{value:.12+climate.daylight}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time,light;
      uniform vec2 drift;
      uniform vec4 bounds;
      uniform sampler2D chart;
      varying vec3 petal;
      void main() {
        float a=2.8*time*(.7+seed.z)+6.28*seed.w;
        vec2 xz=mod(seed.xz*100.+drift*(.72+seed.y*.35)+.7*vec2(sin(a*.55),cos(a*.48)),100.);
        float y=mod(seed.y*17.-time*(.77+.63*seed.w),17.);
        float top=bounds.z+texture2D(chart,(xz-bounds.x)/bounds.y).r*bounds.w;
        vec3 p=vec3(xz.x,y+.20*sin(a),xz.y);
        float d=length(cameraPosition-p);
        float w=(.027+.023*seed.w)*smoothstep(.07,.43,p.y-top)*smoothstep(1.,3.,d)
              *(1.-smoothstep(23.,36.,d))*(1.-smoothstep(14.,17.,y));
        if(w<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 u=vec3(cos(a),0.,sin(a));
        float b=.83*a+seed.x;
        vec3 v=vec3(-u.z*sin(b),cos(b),u.x*sin(b));
        p+=w*mat3(u,v,cross(u,v))*position;
        petal=mix(vec3(.52,.024,.098),vec3(1.,.245,.47),seed.y)*light*(.61+.39*abs(sin(b)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 petal;
      void main(){
        gl_FragColor=vec4(petal,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='caldera-bracts';
  mesh.frustumCulled=false;
  root.add(mesh);
  return {mesh,time};
}

export function createWeather(G,layout,root,kit) {
  const T=G.THREE, climate=window.CZCalderaClimate, night=1-climate.daylight;
  const heat=climate.weather==='summer';
  const cover=shelterChart(T,layout,root,kit);
  kit.windowLit.emissiveIntensity=.08+1.05*night;
  kit.lantern.emissiveIntensity=.38+4.35*night;
  kit.goldLight.emissiveIntensity=1.3+6*night;
  const lampSites=[...layout.lamps,...layout.sconces].map(([x,y,z])=>{
    const height=y-G.physics.groundHeight(x,z,y-.2);
    const exposed=height>0&&cover.heightAt(x,z)<y+.5;
    const sunlit=exposed?climate.daylight:0;
    return {x,y:y-.16,z,color:0xffbd7a,
      power:T.MathUtils.clamp(.11*height*height,.71,2.2)*(1-.72*sunlit)};
  });
  const weather=createBasiliqueWeather(G,root,layout,{lampSites,beaconSites:[]},{
    id:'caldera',climate,cover,particles:petals,fog:heat?[46,157]:[70,200],
    ambience:ambience(climate),
    gain(id,base,inside) {
      return id.startsWith('vault-') ? base*(inside?1:.13) : base*(inside?.23:1);
    }
  });
  for (const [i,lamp] of weather.lights.entries()) {
    lamp.name='caldera-lantern-'+i;
    lamp.distance=12;
  }
  if(night>0)root.add(new T.HemisphereLight(0xadcdfd,0x7d96b5,.41*night));
  G.mats.uniforms.wet.value=0;
  return weather;
}

export function createEnvironment(G,layout,root,kit) {
  const weather=createWeather(G,layout,root,kit);
  const coast=buildCoast(G,root,kit,window.CZCalderaClimate,layout);
  return {
    weather,shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    update(dt){weather.update(dt);coast.update(dt);}
  };
}
