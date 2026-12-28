import {matchPerformance} from '../../../engine/performance.js';
import {installDefusalRounds} from '../../../engine/defusal.js';
import {installMatchRounds} from '../../../engine/match.js';
import {createRescueBotObjectives} from '../../../engine/bots/rescue.js';
import {createLayout,addCollision} from './layout.js';
import {roundMap,contacts} from './gameplay.js';
import {configure,backdrop,ground,environment} from './environment.js';
import {buildArt} from './art.js';

const shots={
  overview:[49,86,140,49,0,53],
  aerial:[87,36,98,44,2,40],
  yard:[47,1.68,34,45,1.92,43],
  tractor:[64,2.05,51,54,1.9,46],
  lodge:[44,1.68,22,58,2.1,17],
  barn:[26,1.68,35.8,24.5,2.25,23],
  fire:[23.2,1.58,27,21,1.2,23],
  entrance:[16,1.68,51,22,3,41],
  hall:[81,1.68,40,76,2.1,26],
  meal:[68,1.68,33,76,1.2,32],
  taffy:[82,1.68,54,84,2.5,43],
  cellar:[38.5,-1.52,68.4,51,-1.77,68],
  stairs:[47.8,1.68,85.8,47.8,-1.6,74],
  grove:[17,1.68,68,17,2.2,51],
  east:[86,1.68,66,72,2.1,58],
  vans:[57,1.68,92,64,1.5,81],
  card:[65,3.7,55,49.5,3.05,40]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),layout=createLayout();
  const root=new T.Group();root.name='sugar-shack';G.scene.add(root);
  addCollision(G.physics,layout);
  const art=buildArt(G,root,layout);
  const weather=environment(G,root,layout,art.kit,art.rainFaces,art.lampSites);
  const stats={tris:0,meshes:0,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.stairs.length,crates:layout.crates.length,doors:0,breakables:0};
  root.traverse(o=>{
    if(!o.isMesh)return;
    stats.tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    stats.meshes++;
  });
  const support=contacts(G.physics).support;
  const diagnostics=()=>({map:'sugar-shack',geometry:stats,nav:G.physics.matchDebug.stats(),weather:weather.snapshot(),
    baseboards:{height:.35,walls:layout.walls.length,faces:art.bands.length,
      missing:layout.walls.filter(w=>!art.bands.some(b=>b.id===w.id)).map(w=>w.id)}});
  function cutaway(on){art.cutaway(on);weather.cutaway(on);}
  window.__sugarShack={layout,shots,diagnostics,cutaway};
  const interiorBoxes=layout.roofs.map(({x0,z0,x1,z1,h})=>({min:vec([x0,0,z0]),max:vec([x1,h,z1])}));
  interiorBoxes.push({min:vec(layout.cellar.min),max:vec([60,-.2,76])});
  return {root,layout,stats,diagnostics,crates:layout.crates,zones:layout.zones,interiorBoxes,weather,
    hostageCast:{theme:['maple_producer','chef','quebec_guide','fiddler']},
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:vec([47.7,-3.2,75]),roof:vec([48,0,67])},
    cinematicPath:['card','grove','barn','cellar','taffy','hall'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    groundSurfaceAt(x,z){
      const y=G.player?.pos.y??0;
      return support({x,y,z})||'dirt';
    },
    reset(){},update(dt){weather.update(dt);art.update(dt);}
  };
}

function defusal(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP.group==='solo';
  const settings=solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config;
  return installDefusalRounds(G,settings,'Sugar Shack',g=>roundMap(g,false));
}
function hostage(G,config){
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:'Sugar Shack',createMap:g=>roundMap(g,true),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four dining hall staff to the vans at the grove entrance.'});
}
export function createScene(mode){
  const rounds={defusal,hostage};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
