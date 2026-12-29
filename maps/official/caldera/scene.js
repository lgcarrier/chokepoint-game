import {matchPerformance} from '../../../engine/performance.js';
import {createChasmMesher} from '../../shared/chasm-art.js';
import {createNocturneMaterials} from '../../shared/nocturne-materials.js';
import {createLayout,addCollision} from './layout.js';
import {hostage,defusal} from './rounds.js';
import {footsteps,footstepResponse} from './gameplay.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {buildArt} from './art.js';

const shots={
  overview:[46,66,145,50,1,52],
  chapel:[11,8.18,36.2,23,11,21],
  dome:[12,14,33,23,13,18],
  cliff:[8,5.3,54,10,8.1,35],
  bend:[16,4.68,59,7,6.4,52],
  square:[49,6.68,18,42,8,5],
  short:[35.4,6.68,27,19,8.5,24],
  mid:[48,4.68,52.6,43,5.7,35],
  descent:[38,6.68,31,43,4.4,51],
  well:[56,4.68,41.1,56,.9,53],
  vault:[48,.18,70.8,47,.27,48],
  barrels:[49,.18,49,44,.03,44],
  crossing:[57,-.32,68,79,-.1,68],
  tunnel:[81,-.82,76,80,.46,55],
  exit:[81,1.72,46,81,5.8,30],
  cellar:[80,5.18,35,82,5.9,19],
  cellars:[84,5.18,18,75,5.4,24],
  arcade:[63,5.18,22,56,6.7,23],
  landing:[50,1.68,94,48,3,80],
  jetty:[47.5,3.2,97.4,42,-2.9,104],
  coast:[6.7,8.18,38,-60,4,61],
  card:[14,12.6,33,23,11.6,19]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),layout=createLayout();
  const root=new T.Group();root.name='caldera';G.scene.add(root);
  addCollision(G.physics,layout);
  const kit=createNocturneMaterials(G,true),mesh=createChasmMesher(T,kit);
  const art=buildArt(G,root,layout,kit,mesh);
  mesh.build(root);
  art.finish?.();
  const env=createEnvironment(G,layout,root,kit);
  const stats={tris:0,meshes:0,props:layout.props.length,brushes:layout.slabs.length,
    ramps:layout.slabs.filter(s=>s.stairs).length,crates:layout.crates.length,doors:0,breakables:0};
  root.traverse(o=>{
    if(!o.isMesh)return;
    stats.tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    stats.meshes++;
  });
  const diagnostics=()=>({map:'caldera',geometry:stats,nav:G.physics.matchDebug.stats(),
    baseboards:art.baseboards,weather:env.weather.snapshot()});
  window.__caldera={shots,layout,diagnostics};
  const down=vec([0,-1,0]),probe=new T.Vector3();
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([38,3,43]),roof:vec([38,5,31])},
    interiorBoxes:layout.roofs.map(({min,max})=>({min:vec([min[0],-3,min[2]]),max:vec([max[0],min[1],max[2]])})),
    cinematicPath:['overview','dome','cliff','mid','vault','cellar','landing'].map(key=>({pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    footstepResponse,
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
