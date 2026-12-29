import {matchPerformance} from '../../../engine/performance.js';
import {createLayout,addCollision} from './layout.js';
import {hostage,defusal} from './rounds.js';
import {footsteps} from './gameplay.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {buildArt} from './art.js';

const shots={
  overview:[44,64,123,49,2,50],
  card:[68,9.55,43,79,2.4,27],
  vats:[67,3.18,38,80,3.7,30],
  gallery:[77,6.48,19,76,1.5,32],
  tannery:[11.5,6.18,39,23,6.9,23],
  drying:[22,8.48,23.4,26,5.55,34],
  spice:[10,1.68,68,10,3.85,51],
  bridge:[56,6.48,42,35,5.9,42],
  souk:[48,3.18,55.4,48,4.72,37],
  bazaar:[49,-.32,73,48,-.14,56],
  cellar:[81,-1.32,74,81,-.97,54],
  drain:[59,-.95,68,79,-1.41,68],
  riad:[43.2,4.18,20.8,49,5.38,8],
  gate:[38,1.68,94.5,47,3.26,82],
  short:[38,4.18,28,23,6.16,29],
  exit:[83,.09,49.5,80,3.85,34],
  landing:[48,3.18,38.75,66,3.1,38],
  stair:[10,4.18,48,10,6.62,37],
  trim:[17,1.68,74,21,.55,76]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),layout=createLayout();
  const root=new T.Group();root.name='medina';G.scene.add(root);
  addCollision(G.physics,layout);
  const {kit,baseboards}=buildArt(G,root,layout);
  const stats={tris:0,meshes:0,props:layout.props.length,brushes:layout.slabs.length,
    ramps:layout.slabs.filter(s=>s.stairs).length,crates:layout.crates.length,doors:0,breakables:0};
  root.traverse(o=>{
    if(!o.isMesh)return;
    stats.tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    stats.meshes++;
  });
  const env=createEnvironment(G,layout,root,kit);
  const diagnostics=()=>({map:'medina',geometry:stats,nav:G.physics.matchDebug.stats(),
    baseboards:{height:.35,walls:layout.walls.length,strips:baseboards.length},weather:env.weather.snapshot()});
  window.__medina={shots,layout,diagnostics};
  const down=vec([0,-1,0]),probe=new T.Vector3();
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([14,4.5,31]),roof:vec([14,6.8,22])},
    interiorBoxes:layout.slabs.filter(s=>s.kind==='roof'||s.kind==='floor'&&s.bottom[0][1]>-5)
      .map(s=>({min:vec([s.top[0][0],-3.1,s.top[0][2]]),max:vec(s.bottom[2])})),
    cinematicPath:['card','gallery','spice','tannery','souk','cellar','riad'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    groundSurfaceAt(x,z){
      const p=G.player?.pos,y=p&&Math.hypot(x-p.x,z-p.z)<.8?p.y+.45:27;
      const surface=G.physics.raycast(probe.set(x,y,z),down,40)?.surface;
      return footsteps[surface]?.[0]??'stone';
    },
    reset(){},update:env.update
  };
}

export function createScene(mode){
  const rounds={hostage,defusal};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
