import {matchPerformance} from '../../../engine/performance.js';
import {createChasmMesher} from '../../shared/chasm-art.js';
import {createNocturneMaterials} from '../../shared/nocturne-materials.js';
import {createLayout,addCollision} from './layout.js';
import {hostage,defusal} from './rounds.js';
import {footsteps} from './gameplay.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {buildArt} from './art.js';

const shots={
  resort:[63,61,122,48,0,49],
  lagoon:[40,6.8,60.4,46,3.5,47],
  bridges:[30,3.18,48,47,4.05,48],
  cabana:[48,3.18,51.5,34,3.65,47],
  terrace:[30,4.68,32.7,18,4.35,23],
  lounge:[18.5,4.68,26,21,4.9,20.2],
  pool:[12.3,4.68,34,14.5,3.96,20],
  palms:[17,3.18,68,15.5,3.75,49],
  pier:[42,1.68,96,42,2,80],
  entry:[46,1.68,87,53,1,80],
  lower:[52.5,-.82,69,54,-.8,59],
  laundry:[73.5,-.82,58.3,85,-.6,62],
  stairs:[84,-.82,56,84,3.65,42],
  suites:[83,4.18,31,77,4,28],
  spa:[76,4.18,22.6,80,3.82,18],
  garden:[60.1,4.18,21,67,4.36,21],
  lobby:[47,4.18,22,49,5.1,11],
  north:[47,4.18,21.25,47,3.5,50],
  card:[35,8.25,56,47,3.8,47]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),layout=createLayout();
  const root=new T.Group();root.name='monsoon';G.scene.add(root);
  addCollision(G.physics,layout);
  const kit=createNocturneMaterials(G,true),mesh=createChasmMesher(T,kit);
  const art=buildArt(G,root,layout,kit,mesh);
  mesh.build(root);
  const env=createEnvironment(G,layout,root,kit);
  const stats={tris:0,meshes:0,props:layout.props.length,brushes:layout.slabs.length,
    ramps:layout.slabs.filter(s=>s.stairs).length,crates:layout.crates.length,doors:1,breakables:0};
  root.traverse(o=>{
    if(!o.isMesh)return;
    stats.tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    stats.meshes++;
  });
  const diagnostics=()=>({map:'monsoon',geometry:stats,nav:G.physics.matchDebug.stats(),
    baseboards:art.baseboards,weather:env.weather.snapshot()});
  window.__monsoon={shots,layout,diagnostics};
  const down=vec([0,-1,0]),probe=new T.Vector3();
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([16,1.5,46]),roof:vec([16,3,35])},
    interiorBoxes:layout.roofs.map(({bottom:b})=>({min:vec([b[0][0],Math.min(b[0][1],b[2][1])-4.8,b[0][2]]),
      max:vec([b[2][0],Math.max(b[0][1],b[2][1]),b[2][2]])})),
    cinematicPath:['lagoon','terrace','palms','pier','laundry','spa','north'].map(key=>({pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    groundSurfaceAt(x,z){
      const p=G.player?.pos,y=p&&Math.hypot(x-p.x,z-p.z)<.8?p.y+.45:22;
      const surface=G.physics.raycast(probe.set(x,y,z),down,32)?.surface;
      return footsteps[surface]?.[0]??'stone';
    },
    reset(){art.reset?.();},update(dt){env.update(dt);art.update(dt);}
  };
}

export function createScene(mode){
  const rounds={hostage,defusal};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
