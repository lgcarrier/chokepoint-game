import { matchPerformance } from '../../../engine/performance.js';
import { Mn, en } from '../../../engine/world.js';
import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { stationLayout, stationCollision } from './layout.js';
import { stationArt } from './art.js';
import { stationSources } from './audio.js';
import { installDefusal, installHostage } from './rounds.js';

const shots={
  pavilion:[43.2,1.68,8.6,47.5,2.1,17],
  entrance:[47.5,.26,24,47.5,-3.3,34],
  tickets:[49,-2.32,31,40,-2.47,34.9],
  booth:[43,-2.32,37,37,-2.58,31],
  mezzanine:[19.3,-2.32,42.52,15.48,-2.88,35.1],
  lockers:[13,-2.32,42,20,-2.54,29],
  west:[21.5,-2.32,50,21.5,-7.3,65],
  escalators:[47.5,-2.32,39,47.5,-6.4,53],
  landing:[52,-6.82,55.4,46,-3.9,43],
  service:[25.15,-6.82,64.7,51,-6.97,64.7],
  east:[66,-2.32,38.6,76,-2.32,31],
  platform:[63.3,-6.82,70,75,-5.83,57],
  train:[71.22,-6.82,75.63,76.12,-6.74,70.91],
  interior:[74,-6.46,69.8,74,-6.64,54],
  bridge:[67,-3.52,51,85,-3.62,51],
  far:[71.6,-6.82,45.55,76,-6.46,52.5],
  dispatch:[35.1,-6.82,77.3,35,-7.53,74.2],
  mural:[49,-6.82,52,50,-5.65,57],
  fares:[52.7,-2.32,32.8,54,-2.5,30.5],
  transfer:[51,-6.82,83.4,63,-6.9,83.4],
  control:[39.5,-6.82,80.6,41,-6.96,70],
};

export function createScene(mode) {
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  let climate;
  function configure(){
    climate=basiliqueConfigure({authoredHour:19,layer:raw=>raw==='rainstorm'?raw:'clear',
      sun:light=>light.dir.set(-.45,.58,.68).normalize()});
    if(climate.weather!=='rainstorm')climate.weather='clear';
    if(climate.hour===null&&climate.weather==='clear'){
      Mn.dir.set(-.45,.58,.68).normalize();Mn.color.setHex(0x7d92b0);Mn.intensity=1.58;
      en.zenith.setHex(0x283d5f);en.horizon.setHex(0xb09c96);en.horizonAway.setHex(0x62768d);en.fog.setHex(0x2a3440);
    }
  }
  async function level(G){
    matchPerformance(G);
    const T=G.THREE,v=p=>new T.Vector3(...p),root=new T.Group();
    root.name='Line 42';G.scene.add(root);
    const layout=stationLayout(),{crates}=stationCollision(G.physics,layout);
    const art=stationArt(G,layout,root);
    const cover=isotopeRainCover(T,{boxes:[...layout.boxes,...layout.slabs],glass:[],ramps:[]},
      {size:448,origin:-6,span:112,bottom:-12,range:32});
    const weather=createBasiliqueWeather(G,root,layout,art,{id:'line42',climate,cover,
      particles:()=>null,ambience:[...stationSources],fog:[55,165]});
    const stats={tris:art.triangles,meshes:art.staticDraws,brushes:layout.boxes.length,props:layout.props.length,
      crates:crates.length,ramps:layout.ramps.length,doors:layout.portals.length,breakables:0};
    const diagnostics=()=>({map:'line42',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
      baseboards:{height:.35,instances:art.trimCount},weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
    function cutaway(active){art.cutaway(active);weather.cutaway(active);}
    window.__line42={shots,layout,diagnostics,cutaway};
    const down=v([0,-1,0]),origin=new T.Vector3();
    return {root,layout,crates,weather,stats,diagnostics,playerStart:{pos:v(layout.anchors.control),yaw:0},
      extraction:{pos:v(layout.rescueGoal),radius:4},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
      cinematicPath:['pavilion','tickets','mezzanine','escalators','platform','train'].map(id=>({
        pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
      interiorBoxes:layout.roofs.map(({min,max})=>({min:v([min[0],-9,min[2]]),max:v(max)})),
      skylights:[],shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
      spriteDaylightAt:p=>Math.max(p.y<-.4?.8:0,weather.spriteDaylightAt(p)),
      wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
      vantage:{stairsFoot:v(layout.anchors.mid),roof:v(layout.siteGoals.A)},
      groundSurfaceAt(x,z){
        const feet=G.player?.pos,local=feet&&Math.hypot(x-feet.x,z-feet.z)<1;
        return G.physics.raycast(origin.set(x,local?feet.y+.4:0.2,z),down,15)?.surface||'tile';
      },
      reset(){},update(dt){weather.update(dt);}
    };
  }
  function backdrop(G){
    const root=new G.THREE.Group();G.scene.add(root);
    return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
  }
  return {configure,level,backdrop,ground:basiliqueGround,installRounds:mode==='defusal'?installDefusal:installHostage};
}
