import { matchPerformance } from '../../../engine/performance.js';
import { basiliqueConfigure,basiliqueGround,createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { ruelleLayout,ruelleCollision } from './layout.js';
import { defusal,hostage } from './rounds.js';
import { contactAt } from './gameplay.js';
import { dress } from './art.js';

const shots={
  yard:[21,1.68,48,21,3.3,27],card:[25.4,4.85,44.7,18,2.65,28],
  gates:[20,1.68,57,20,2.1,39],balcony:[34,5.08,42,18,2.1,35],
  boulevard:[47,1.68,8,39,2.6,18],intersection:[48,1.68,94,47.5,2.8,78],
  mid:[46,1.68,29,46,2.35,51],iron:[42,1.68,50.5,50,2.8,54],
  gallery:[59,5.08,47,39,4.9,47],stairs:[62.5,1.68,60,62.5,3.8,50],
  cellar:[41.7,-1.82,66.6,59,-2,67],descent:[47.7,1.68,81.5,47.7,-2,68],
  storefront:[77.4,1.68,53,78,3.3,44],spiral:[82,1.68,52,88,3,46],
  shop:[78,1.68,41,77,1.9,31],counter:[76,1.68,32,72.3,1.3,30],
  flat:[83.53,5.56,30,76,1.5,29],exit:[85.5,5.08,42,76,4.9,39],
  rear:[60,1.68,22.8,73,1.7,22.8],street:[78,1.68,69,78,2.8,44],
  overview:[57,63,106,50,0,48]
};

function ambience(){
  return [
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,8,48],range:142,gain:.089},
    {id:'maple-rustle',synth:'cloth',position:[32,6,44],range:41,gain:.093},
    {id:'passing-traffic',synth:'flyby',position:[63,1,97],range:49,gain:.128,triggered:true,interval:14.7},
    {id:'city-boulevard',synth:'hum',position:[45,2,4],range:59,gain:.079},
    {id:'balcony-creak',synth:'rope_creak',position:[19,3,27],range:19,gain:.15,triggered:true,interval:9.8},
    {id:'crypt-echo',synth:'drip',position:[53,-1,67],range:19,gain:.087,eqProfile:'stone_vault'},
    {id:'fridges',synth:'fan',position:[79,2,19.8],range:14,gain:.076}
  ];
}

function configure(){
  const climate=basiliqueConfigure({layer:value=>value==='rainstorm'?value:'clear',sun:(sun,sky)=>{
    sun.dir.set(-.56,.42,.71).normalize();
    sun.color.setHex(0xffd9a6);sky.fog.setHex(0xd8cfc4);
  }});
  if(climate.weather!=='rainstorm')climate.weather='clear';
  window.CZBasiliqueClimate=climate;
}
async function level(G){
  matchPerformance(G);
  const T=G.THREE,v=p=>new T.Vector3(...p),root=new T.Group(),climate=window.CZBasiliqueClimate;
  root.name='Ruelle';G.scene.add(root);
  const layout=ruelleLayout(),{crates}=ruelleCollision(G.physics,layout);
  const art=dress(G,root,layout,climate);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,glass:[],ramps:[],rainFaces:layout.rainFaces},
    {size:560,origin:-6,span:112,bottom:-6,range:24});
  art.light(climate.weather==='rainstorm'?cover:null);
  const weather=createBasiliqueWeather(G,root,layout,art,{id:'ruelle',climate,cover,ambience:ambience(),fog:[65,195]});
  const stats={tris:art.triangles,meshes:art.draws,brushes:layout.boxes.length,props:layout.props.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'ruelle',geometry:stats,baseboards:art.trim,inventory:art.inventory,
    nav:G.physics.matchDebug.stats(),weather:weather.snapshot()});
  window.__ruelle={layout,shots,diagnostics,cutaway(active){art.cutaway(active);weather.cutaway(active);}};
  const contact=contactAt(G.physics);
  return {root,layout,stats,diagnostics,weather,crates,zones:layout.zones,
    playerStart:{pos:v(layout.spawns.OPS[0]),yaw:0},extraction:{pos:v(layout.rescueGoal),radius:4},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    cinematicPath:['card','boulevard','mid','cellar','storefront','flat'].map(key=>({
      pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    interiorBoxes:[[[66,0,18],[92,7.4,44]],[[36,3.4,44],[64,6.6,50]],[[61,0,50],[64,6.6,58]],
      [[39,-3.5,63],[69,-.3,70]]].map(([min,max])=>({min:v(min),max:v(max)})),
    vantage:{stairsFoot:v([46,0,57.2]),roof:v(layout.anchors.sky)},
    groundSurfaceAt(x,z){return contact({x,z,y:G.player?.pos?.y??0})[0];},
    shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    spriteDaylightAt:p=>Math.max(p.y<-.4?.76:0,weather.spriteDaylightAt(p)),
    reset(){},update(dt){weather.update(dt);art.update(dt);}
  };
}
function backdrop(G){
  const root=new G.THREE.Group();G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
export function createScene(mode){
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  return {configure,level,backdrop,ground:basiliqueGround,installRounds:mode==='hostage'?hostage:defusal};
}
