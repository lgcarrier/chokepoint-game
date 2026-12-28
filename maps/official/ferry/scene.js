import { matchPerformance } from '../../../engine/performance.js';
import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { ferryConfigure, ferryBackdrop, ferryGround, createFerryWeather } from './environment.js';
import { ferryLayout, ferryCollision } from './layout.js';
import { createFerryMap } from './gameplay.js';
import { ferryArt } from './art.js';

let climate;
const shots={
  overview:[-36,73,161,50,2.4,24],
  stern:[7,1.68,28,29,2.43,24],
  boarding:[20,1.68,33,37,1.42,34.5],
  launch:[28,5.45,10,23,4.85,5.85],
  long:[33,5.48,9.93,45,5.32,11.7],
  lounge:[46.3,5.43,23,34.7,5.09,19.85],
  cafe:[42.4,5.43,16.8,51.5,5.46,20.1],
  atrium:[55,5.48,24.47,66,5.89,26],
  funnel:[79,9.28,26.6,57,8.26,21],
  bridge:[76,9.28,15.1,87,10.4,23],
  starboard:[63,5.48,38.2,77,5.89,35.7],
  lane:[30.8,1.68,35.35,47,1.23,34.5],
  garage:[72,1.68,34.6,78,1.41,22],
  freight:[86,1.68,25,75,1.34,23.5],
  machines:[43.2,-1.82,30.7,58,-1.97,33.3],
  diesel:[52.2,-1.82,28,57,-2.04,24.15],
  hatch:[59,-1.82,21.5,70,.43,21.2],
};

async function level(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),root=new T.Group();
  root.name='Ferry';G.scene.add(root);
  const layout=ferryLayout(),{crates}=ferryCollision(G.physics,layout);
  const art=ferryArt(G,layout,root,climate);
  const weather=createFerryWeather(G,root,layout,art);
  const stats={tris:art.triangles,meshes:art.staticDraws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:layout.doors.length,breakables:0};
  const diagnostics=()=>({map:'ferry',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    baseboards:art.trim,inventory:art.inventory,weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  function cutaway(on){art.cutaway(on);weather.cutaway(on);}
  window.__ferry={shots,layout,diagnostics,cutaway,overviewLens:{fov:21.5,exposure:1}};
  const down=vec([0,-1,0]),origin=new T.Vector3();
  return {root,layout,crates,stats,diagnostics,weather,playerStart:{pos:vec(layout.anchors.bridge),yaw:Math.PI/2},
    extraction:{pos:vec(layout.rescueGoal),radius:4},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['stern','long','lounge','garage','machines','bridge','funnel'].map(name=>({
      pos:shots[name].slice(0,3),look:shots[name].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),skylights:[],shedLights:weather.lights,
    ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,spriteDaylightAt:weather.spriteDaylightAt,
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec(layout.anchors.short),roof:vec(layout.anchors.bridge)},
    groundSurfaceAt(x,z){
      const p=G.player?.pos,y=p&&Math.hypot(p.x-x,p.z-z)<1?p.y+.4:15;
      return G.physics.raycast(origin.set(x,y,z),down,24)?.surface||'metal';
    },
    reset(){},update(dt){weather.update(dt);}
  };
}

export function createScene(mode) {
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  function installRounds(G,config) {
    const createMap=game=>createFerryMap(game,mode);
    if(mode==='hostage')return installMatchRounds(G,{...config,hostageSpeed:4.9},{
      mapName:'Ferry',createMap,createBotObjective:createRescueBotObjectives,individualHostageMarkers:true,
      titlePremise:'Escort the four ferry crew members from the vehicle deck to the stern apron.'});
    const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
    return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,'Ferry',createMap);
  }
  return {level,installRounds,configure(){climate=ferryConfigure();},backdrop:ferryBackdrop,ground:ferryGround};
}
