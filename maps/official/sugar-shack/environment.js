import {basiliqueConfigure,basiliqueGround,createBasiliqueWeather} from '../../shared/basilique-environment.js';
import {trackLampSites} from './timber.js';
import {isotopeRainCover} from '../../shared/isotope-storm.js';

export function configure(){
  const climate=basiliqueConfigure({snowfall:true,sun(key,sky){
    key.dir.set(-.52,.50,.69).normalize();
    key.color.setHex(0xffdfaf);
    key.intensity=4.8;
    sky.zenith.setRGB(.074,.254,.5);
    sky.fog.setHex(0xdce2e6);
  }});
  if(climate.weather==='coastal-wind')climate.weather='clear';
  window.CZSugarClimate=climate;
}
export function backdrop(G){
  const root=G.level.root.getObjectByName('sugar-shack-forest');
  return {stub:false,root,skyline:root,update(){}};
}
export function ground(G){return {...basiliqueGround(G),kind:'sugar-shack'};}

function ambience(){
  return [
    {id:'forest-wind',synth:'wind',position:[50,9,50],diffuse:true,range:160,gain:.13},
    {id:'maple-rustle',synth:'cloth',position:[12,9,62],range:45,gain:.055},
    {id:'runoff',synth:'drip',position:[52,2.8,20],range:14,gain:.085},
    {id:'cellar-drip',synth:'drip',position:[47,-1,67],range:18,gain:.11,eqProfile:'stone_vault'},
    {id:'boiler-pressure',synth:'steam',position:[25,3,23],range:23,gain:.14},
    ...[21,29].map(x=>({id:'fire-'+x,synth:'wood_fire',position:[x,.8,24.18],range:15,gain:.19})),
    {id:'pulley',synth:'rope_creak',position:[45,2.9,47],range:15,gain:.08,triggered:true,interval:16.3}
  ];
}

export function environment(G,root,layout,kit,rainFaces,lampSites){
  const T=G.THREE,climate=window.CZSugarClimate,night=1-climate.daylight;
  const boxes=[...layout.ground,...layout.decks,...layout.boxes.filter(b=>!b.playerOnly&&b.kind!=='maple')];
  const cover=isotopeRainCover(T,{boxes,glass:[],ramps:[],rainFaces:rainFaces.concat(layout.stairs.map(s=>s.top))},
    {size:512,origin:-8,span:128,bottom:-5,range:24});
  kit.lantern.emissiveIntensity=1.75+4*night;
  for(const [x,y,z] of layout.lamps)lampSites.push({x,y:y-.17,z,color:0xffc379,power:y*.4});
  lampSites.push(...trackLampSites);
  const weather=createBasiliqueWeather(G,root,layout,{lampSites,beaconSites:[]},{
    id:'sugar-shack',climate,cover,particles:()=>null,fog:[60,190],ambience:ambience(),
    gain:(id,base,inside)=>id==='forest-wind'&&inside?base*.22:base,
    snowSurface:{id:'sugar-shack',accumulation:`
      float snowTop=uSnowBounds.z+texture2D(uSnowRoof,snowUv).r*uSnowBounds.w;
      float exposed=smoothstep(-.26,-.11,snowPoint.y-snowTop);
      float buildUp=fleck+uSnowDepth-.32;`}
  });
  for(const [i,light] of weather.lights.entries()){
    light.name='sugar-shack-light-'+i;
    light.distance=12;
  }
  Object.assign(G.render.tune,{aoRadius:.54,aoStrength:.86,aoIntensity:1.04,lookSat:1.07});
  if(night>0)root.add(new T.HemisphereLight(0xb2cdea,0x8094a6,.5*night));
  G.mats.uniforms.wet.value=0;
  return weather;
}
