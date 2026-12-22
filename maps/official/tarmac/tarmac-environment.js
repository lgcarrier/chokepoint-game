import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';

function tarmacConfigure(){
  window.CZTarmacClimate=basiliqueConfigure({sun(key,sky){
    key.dir.set(-.62,.38,.68).normalize();
    key.color.setHex(0xffe2b3);
    key.intensity=4.85;
    sky.zenith.setRGB(.115,.30,.58);
    sky.horizon.setRGB(1.14,.78,.46);
    sky.horizonAway.setRGB(.47,.67,.86);
    sky.fog.setHex(0xd9dee3);
  }});
}
function tarmacBackdrop(G){
  const root=new G.THREE.Group();G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
function tarmacGround(G){return {...basiliqueGround(G),kind:'tarmac'};}
function createTarmacWeather(G,root,layout,art){
  const T=G.THREE,climate=window.CZTarmacClimate;
  const tops=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,rainFaces:tops.concat(layout.rainFaces),ramps:[],glass:[]},
    {size:448,origin:-6,span:112,bottom:-7,range:32});
  const ambience=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,4,50],range:148,gain:.11},
    {id:'aircraft-idle',synth:'hum',position:[80,3,24],range:46,gain:.125},
    {id:'departing-flight',synth:'flyby',position:[69,15,4],range:115,gain:.115,triggered:true,interval:23.7},
    {id:'terminal-air',synth:'pipe',position:[22,8,31],range:37,gain:.046},
    {id:'belt-motor',synth:'hum',position:[53,-2.4,65],range:25,gain:.105,eqProfile:'stone_vault'},
    {id:'sortation-rollers',synth:'pipe',position:[69,-2.4,63],range:27,gain:.078,eqProfile:'stone_vault'},
    {id:'curb-traffic',synth:'flyby',position:[28,1,99],range:48,gain:.065,triggered:true,interval:17.3}
  ];
  const weather=createBasiliqueWeather(G,root,layout,art,{id:'tarmac',climate,cover,ambience,fog:[70,210],particles:()=>null,
    gain:(id,base,inside)=>id==='terminal-air'?base*(inside?1:.1):id==='belt-motor'||id==='sortation-rollers'?
      base*(G.camera.position.y<0?1:.06):base*(inside?.31:1)});
  for(const lamp of weather.lights)lamp.color.setHex(0xffefd8);
  // Broad apron spill under the pole-mounted floods complements the
  // four nearest practical lights inside. The effect fades in after sunset.
  const night=1-climate.daylight;
  if(night>0){
    root.add(new T.HemisphereLight(0xc8deff,0x8fa7bc,.54*night));
    for(const [x,y,z,power] of [[77.5,8.2,26,310],[49,7,89,182],[60,6,22,147]]){
      const l=new T.PointLight(0xffe1b4,night*power,22,2);
      l.position.set(x,y,z);root.add(l);
    }
  }
  return weather;
}

export { createTarmacWeather, tarmacBackdrop, tarmacConfigure, tarmacGround };
