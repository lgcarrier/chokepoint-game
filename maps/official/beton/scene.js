import { matchPerformance } from '../../../engine/performance.js';
import { basiliqueConfigure,basiliqueGround,createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { betonLayout,betonCollision } from './layout.js';
import { installDefusal,installHostage } from './rounds.js';
import { exposedSurfaces } from './finishes.js';
import { buildArt } from './art.js';
import { riverAudio } from './audio.js';

const shots={
  overview:[12,63,159,50,6,49],card:[31.6382,19.1353,47.5515,20.8375,10.3551,30],
  garden:[31.8,9.18,35,19,9.85,30],domes:[29.6,9.18,26.7,18.2,9.5,32],
  west:[18,5.18,58.5,18,9.84,42],plaza:[48,9.18,22,48,10.6,6],
  bridge:[38.1,9.18,39.5,60,9.11,40.3],gallery:[50,9.18,39.2,52,7.35,47],
  court:[43.5,5.18,53,49,8.39,37],duplex:[79.4,9.18,42,75,10.64,23],
  stairwell:[78,9.18,39,86.2,10.4,30],loft:[73,12.68,26,77,9.77,35],
  corner:[88.5,9.18,42.4,76,10.2,29],east:[78,-1.82,73,78,1.7,61],
  mural:[75.4,9.18,29,67,10,31],lifts:[47,9.18,18,47,10.6,2],
  link:[53.4,9.18,25,53.4,9.18,40],landing:[18,9.18,45,26,10,34],
  garage:[49.6,-1.82,77,56,-1.93,65],bays:[62.7,-1.82,71,44,-1.63,68],
  ramp:[50,1.68,90,50,-1.13,76],quay:[43.1,1.68,94,48,3,79],
  river:[38,1.68,92,57,1.1,100],roofline:[26,17,79,53,8,27],
  islands:[60.3,5.18,48.2,48,6.48,43.3],stereo:[68,9.18,38.6,68,8.46,35],
  tug:[37.5,1.68,94.7,61,2.65,138],verriere:[26.98,8.88,32.5,24.72,8.42,30.28]
};

export function createScene(mode){
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  let climate;
  function configure(){
    climate=basiliqueConfigure({snowfall:true,sun(light,sky){
      light.dir.set(-.60,.36,.71).normalize();light.color.setHex(0xffe0ab);
      sky.fog.setHex(0xcfd6db);
    }});
    if(climate.weather==='coastal-wind')climate.weather='clear';
  }
  function backdrop(G){
    const root=new G.THREE.Group();G.scene.add(root);
    return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
  }
  async function level(G){
    matchPerformance(G);
    const T=G.THREE,v=p=>new T.Vector3(...p),root=new T.Group();
    root.name='Béton';G.scene.add(root);
    const layout=betonLayout(),{crates}=betonCollision(G.physics,layout);
    const art=buildArt(G,root,layout,climate),audio=riverAudio(G,climate);
    const cover=isotopeRainCover(T,{boxes:layout.boxes,glass:[],ramps:[],rainFaces:layout.rainFaces},
      {size:672,origin:-6,span:112,bottom:-5,range:32});
    const weather=createBasiliqueWeather(G,root,layout,art,{id:'beton',climate,cover,particles:()=>null,
      ambience:audio.sources,gain:audio.gain,fog:[70,220]});
    exposedSurfaces(root,cover,climate);
    G.mats.uniforms.wet.value=0;
    for(const lamp of weather.lights)lamp.distance=12;
    if(climate.daylight<1)root.add(new T.HemisphereLight(0xb5cbe8,0x8094a6,.35*(1-climate.daylight)));
    Object.assign(G.render.tune,{aoRadius:.74,aoIntensity:1.6,aoStrength:.94,grain:.0022,lookSat:1.04});
    const stats={tris:art.triangles,meshes:art.draws,brushes:layout.boxes.length,props:layout.props.length,
      ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
    const diagnostics=()=>({map:'beton',geometry:stats,baseboards:art.trim,nav:G.physics.matchDebug.stats(),weather:weather.snapshot()});
    window.__beton={shots,layout,diagnostics,cutaway(active){art.cutaway(active);weather.cutaway(active);}};
    const probe=new T.Vector3(),down=v([0,-1,0]);
    return {root,layout,crates,stats,diagnostics,weather,zones:layout.zones,
      playerStart:{pos:v(layout.spawns.OPS[0]),yaw:0},extraction:{pos:v(layout.rescueGoal),radius:4},
      objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
      cinematicPath:['card','court','plaza','bridge','duplex','garage','quay'].map(id=>({
        pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
      interiorBoxes:layout.roofs.map(({min:[x,y,z],max:[X,,Z]})=>({
        min:v([x,y<4?-3.5:y<6?0:y<8?0:7.5,z]),max:v([X,y,Z])})),
      vantage:{stairsFoot:v([18,3.5,58]),roof:v(layout.siteGoals.A)},
      groundSurfaceAt(x,z){
        const y=G.player?.pos?.y??7.5;
        const s=G.physics.raycast(probe.set(x,y+.4,z),down,18)?.surface;
        return s==='garage'?'concrete':s==='skybridge'||s==='stair'?'stone':s??'concrete';
      },
      shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
      wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
      spriteDaylightAt:p=>Math.max(p.y<-.4?.79:0,weather.spriteDaylightAt(p)),
      reset(){},update(dt){weather.update(dt);art.update(dt);audio.update(dt);}
    };
  }
  return {configure,backdrop,level,ground:basiliqueGround,installRounds:mode==='defusal'?installDefusal:installHostage};
}
