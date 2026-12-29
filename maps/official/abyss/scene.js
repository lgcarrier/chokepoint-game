import { matchPerformance } from '../../../engine/performance.js';
import { Mn, en, Pr } from '../../../engine/world.js';
import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { abyssLayout, abyssCollision } from './layout.js';
import { abyssMap, abyssBots, ambience } from './gameplay.js';
import { aquarium } from './art.js';

const shots={
  tunnel:[49,2.18,60,49,3.25,49],sharks:[50,2.18,54,42,4.6,49],
  coral:[84.85,3.68,24.77,80.22,4.7,13.01],reef:[81,3.68,33,81,4.1,13],
  atrium:[46.4,1.68,94,49,3.53,82],whale:[49,1.68,80.1,48,4,88],
  bridge:[17,1.68,74,10,2.5,71],falls:[15,1.68,60,24,3,51],forest:[19,4.18,39,14,2,54],
  lab:[20.55,4.18,30.5,17.9,4.3,15.7],workbench:[18,4.18,22,23,3.85,17],
  filtration:[40.6,4.68,19,50,4.65,9],catwalk:[45,4.68,6,52,4.25,15],
  pipes:[80.4,.18,83,87,1.25,72],valves:[81,.18,57,80,.75,45],
  pumps:[58.7,-1.12,69,54,-1.2,55],hatch:[55.4,-1.12,49,55.4,1.4,37],
  gallery:[49,2.18,40,49,2.7,25],portal:[50,2.18,70,49,2.4,58],
  stairs:[49.8,4.68,22,49,1,36],entry:[57,1.68,87,55,2.2,78],
};
function configure(){
  Mn.dir.set(0,.9,.44).normalize();Mn.color.setHex(0x4bc5e8);Mn.intensity=.46;
  en.zenith.setHex(0x1b3b52);en.horizon.setHex(0x557485);en.horizonAway.setHex(0x385365);
  en.fog.setHex(0x122b3d);
  for(const preset of Object.values(Pr))preset.rain=0;
}
async function level(G){
  matchPerformance(G);
  const T=G.THREE,v=p=>new T.Vector3(...p),root=new T.Group();
  root.name='Abyss';G.scene.add(root);
  const layout=abyssLayout(),{crates}=abyssCollision(G.physics,layout);
  const art=aquarium(G,layout,root);
  const stats={tris:art.triangles,meshes:art.staticDraws,brushes:layout.boxes.length,props:layout.props.length,
    crates:crates.length,ramps:layout.ramps.length,doors:layout.portals.length,breakables:0};
  const diagnostics=()=>({map:'abyss',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    baseboards:{height:.35,instances:art.trimCount},nav:G.physics.matchDebug.stats()});
  const fog=G.scene.fog=new T.Fog(en.fog,45,145);
  window.__abyss={shots,layout,diagnostics,cutaway(active){
    art.cutaway(active);G.scene.fog=active?new T.Fog(en.fog,205,405):fog;
  }};
  const down=v([0,-1,0]),origin=new T.Vector3();
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:v(layout.spawns.OPS[0]),yaw:0},
    extraction:{pos:v(layout.rescueGoal),radius:4},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['tunnel','coral','lab','falls','filtration','whale'].map(id=>({
      pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:[{min:v([0,-4,0]),max:v([100,14,100])}],skylights:[],shedLights:[],ambientSources:ambience,
    spriteDaylightAt:p=>p.y<0?.63:p.x>=46&&p.x<=52&&p.z>=36&&p.z<=62?.52:.84,
    vantage:{stairsFoot:v(layout.anchors.mid),roof:v(layout.anchors.north)},
    groundSurfaceAt(x,z){
      return G.physics.raycast(origin.set(x,(G.player?.pos.y??0)+.4,z),down,15)?.surface||'tile';
    },
    reset(){},update:art.update};
}
function backdrop(G){
  const root=new G.THREE.Group();G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
function ground(G){
  return {stub:false,kind:'tile',isPuddle:()=>false,surfaceAt:(x,z)=>G.level.groundSurfaceAt(x,z),update(){}};
}
function installHostage(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP.group==='solo';
  const settings={...config,hostageSpeed:4.9,...(solo&&{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})};
  return installMatchRounds(G,settings,{mapName:'Abyss',hostageCount:2,createMap:g=>abyssMap(g,'hostage'),
    createBotObjective:abyssBots,individualHostageMarkers:true,
    titlePremise:'Escort the lab and restaurant staff to the ticket atrium.'});
}
function installDefusal(G,config){
  return installDefusalRounds(G,config,'Abyss',g=>abyssMap(g,'defusal'));
}
export function createScene(mode){
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  return {configure,level,backdrop,ground,installRounds:mode==='defusal'?installDefusal:installHostage};
}
