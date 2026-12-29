import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { rainCover } from './layout.js';
import { en } from '../../../engine/world.js';

const rainfall = {'rainstorm':.90, 'coastal-rain':.42, 'coastal-wind':0, 'heat-wave':0};

// Set the light, sky and hour together before the engine captures the probe.
// A direct game link with no layer opens in the same storm as the menu.
export function configure() {
  const climate = basiliqueConfigure({
    layer:id => Object.hasOwn(rainfall,id) ? id : 'rainstorm',
    seasons:['coastal-rain','heat-wave'],
    sun(key,sky,layer) {
      const hot=layer==='heat-wave', shower=layer==='coastal-rain', storm=layer==='rainstorm';
      key.dir.set(-.38,hot?.96:.54,.75).normalize();
      key.color.setHex(storm?0xc1d6dc:shower?0xe3edf0:hot?0xffdda1:0xffefce);
      key.intensity=storm?5.65:shower?2.85:hot?5.05:4.36;
      sky.zenith.setHex(hot?0x81acc8:shower?0x69869f:0x3984b8);
      sky.horizon.setHex(hot?0xffdfad:shower?0xe6d9c0:0xffebc9);
      sky.horizonAway.setHex(hot?0xe3d9c0:shower?0xa6bbc6:0x99cfe1);
      sky.fog.setHex(hot?0xf6daba:shower?0xb4cad0:0xc2dce3);
    },
  });
  // Close the blue breaks in the storm deck before capturing the lagoon
  // reflections. Keep the moonlit cloud layer readable at night.
  if(climate.weather==='rainstorm'){
    const fill=.15+.85*climate.daylight;
    en.zenith.setHex(0x293f4e).multiplyScalar(fill);
    en.horizon.setHex(0xffe2b6).multiplyScalar(fill);
    en.horizonAway.setHex(0x9ec2cc).multiplyScalar(fill);
    en.fog.setHex(0x7995a1).multiplyScalar(fill);
  }
  window.CZMonsoonClimate = {...climate,rainIntensity:rainfall[climate.weather]};
}

export function backdrop(G) {
  const root=G.level.root.getObjectByName('monsoon-coast');
  return {stub:false,root,skyline:root,update(){}};
}

export function ground(G) {
  return {...basiliqueGround(G),kind:'monsoon'};
}

function ambience({weather,rainIntensity,daylight}) {
  const heat=weather==='heat-wave';
  const sources=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[47,7,49],range:150,gain:heat?.045:.095+.1*rainIntensity},
    {id:'palms',synth:'cloth',position:[16,6,54],range:38,gain:heat?.02:.048+.06*rainIntensity},
    {id:'breakers',synth:'sea',position:[3,0,30],range:42,gain:.19+.065*rainIntensity},
    {id:'pier-surf',synth:'sea',position:[43,0,101],range:36,gain:.23},
    {id:'mooring',synth:'rope_creak',position:[41,.6,97],range:18,gain:.085,triggered:true,interval:13.3},
    {id:'lagoon',synth:'fountain',position:[44,1.6,54],range:29,gain:.077+.074*rainIntensity},
    {id:'plant-air',synth:'hum',position:[54,-.2,64],range:22,gain:.082,eqProfile:'stone_vault'},
    {id:'laundry',synth:'fan',position:[78,-.25,61],range:23,gain:.105,eqProfile:'stone_vault'},
  ];
  if(!rainIntensity)sources.push({id:'garden',synth:daylight>.3?'cicadas':'crickets',
    position:[33,4,38],range:48,gain:heat?.091:.053});
  return sources;
}

// Pick actual balusters along the two arch profiles, keeping the lights at
// the same elevation as the brass caps even through the curved approaches.
function bridgePosts(layout) {
  const points=[];
  const spans=layout.slabs.filter(s=>s.id==='arch');
  for(let i=2;i<spans.length;i+=4){
    for(const side of [0,1]){
      const [x,y,z]=spans[i].top[side];
      points.push({x,y:y+1.33,z,inward:side===0?1:-1});
    }
  }
  return points;
}

export function bridgeLanterns(layout,k,{lathe,beam}) {
  for(const {x,y,z} of bridgePosts(layout)){
    lathe(k.brass,x,y,z,[[0,.075],[.025,.095],[.046,.089]],10);
    lathe(k.lantern,x,y,z,[[.046,.075],[.146,.105],[.25,.083]],10);
    lathe(k.iron,x,y,z,[[.24,.125],[.264,.133],[.29,.085],[.35,.025]],10);
    for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const p=(r,h)=>[x+r*u,y+h,z+r*v];
      beam(k.brass,p(.078,.04),p(.105,.146),.009);
      beam(k.brass,p(.105,.146),p(.087,.25),.009);
    }
  }
}

export function createEnvironment(G,layout,root,kit) {
  const T=G.THREE, climate=window.CZMonsoonClimate;
  const night=1-climate.daylight, heat=climate.weather==='heat-wave';
  const cover=rainCover(layout,T);
  kit.windowLit.emissiveIntensity=.26+.17*climate.rainIntensity+1.04*night;
  kit.lantern.emissiveIntensity=1.14+4.16*night;
  kit.goldLight.emissiveIntensity=1.6+6.5*night;
  const lampSites=layout.lamps.map(([x,y,z,color,power])=>{
    // The fluorescent strips use the cool fixture colour from the layout.
    return {x,y:y-.18,z,color:color ?? 0xffba6b,power:(power ?? 1.1)*(color?1-.36*night:1)};
  });
  for(const {x,y,z,inward} of bridgePosts(layout))
    lampSites.push({x,y:y+.16,z:z+.32*inward,color:0xffb65c,power:.146+.16*night});
  const weather=createBasiliqueWeather(G,root,layout,{lampSites,beaconSites:[]},{
    id:'monsoon',climate,cover,particles:()=>null,rainScale:climate.rainIntensity/rainfall.rainstorm,
    rainDensity:climate.weather==='rainstorm'?2.35:.76,
    fog:heat?[41,145]:climate.rainIntensity?[46,158]:[68,210],
    ambience:ambience(climate),
    gain(id,base,inside) {
      if(id==='plant-air'||id==='laundry')return base*(inside && G.camera.position.y<1.5?1:.09);
      return base*(inside?.22:1);
    },
  });
  for(const [i,lamp] of weather.lights.entries()){
    lamp.name='monsoon-lamp-'+i;
    lamp.distance=11;
  }
  if(night>0)root.add(new T.HemisphereLight(0xadc9f6,0x758fb4,.67*night));
  Object.assign(G.render.tune,{aoRadius:.63,aoStrength:.89,aoIntensity:1.27,lookSat:1.09});
  G.mats.uniforms.wet.value=0;
  return {
    weather,shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    update:weather.update,
  };
}
