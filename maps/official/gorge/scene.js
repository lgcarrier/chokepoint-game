import {matchPerformance} from '../../../engine/performance.js';
import {createChasmMesher} from '../../shared/chasm-art.js';
import {createNocturneMaterials} from '../../shared/nocturne-materials.js';
import {createLayout,addCollision} from './layout.js';
import {hostage,defusal} from './rounds.js';
import {footsteps} from './gameplay.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {buildArt} from './art.js';
import {dressTimber} from './finishes.js';

const shots={
  canyon:[46,48,116,50,2,52],
  arch:[45,3.1,37,47,7,17],
  square:[20,-.32,78,24,2,52],
  steps:[22,-.05,64,23,4,42],
  high:[31,9.68,18.7,60,13,16],
  church:[57,11.18,22,66,13.8,12],
  aisle:[66,11.18,16,66,11.9,7],
  market:[34,4.18,44.6,51,4.4,43],
  alleys:[76,6.18,45,68,6.6,42],
  yard:[85,10.18,30,80,10.9,21],
  store:[46,-.12,71,69,3.4,71],
  counter:[75,3.18,67,72,3.1,76],
  river:[48,1.2,66,46,4.4,40],
  dock:[41,-1.82,90,34,1.5,77],
  landing:[45,-.1,99,35,-3,89],
  bell:[56,19,41,65,13,13],
  card:[46,18.6,31,63,15,15],
  fresco:[85,10.18,28,78,10,30],
  falls:[91.2,10.18,26.5,100,14,25],
  approach:[29.1,4.18,45.7,38.1,4.55,42.2]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),layout=createLayout();
  const root=new T.Group();root.name='gorge';G.scene.add(root);
  addCollision(G.physics,layout);
  const kit=createNocturneMaterials(G,true),mesh=createChasmMesher(T,kit);
  const art=buildArt(G,root,layout,kit,mesh);
  mesh.build(root);
  dressTimber(T,root.children.find(o=>o.material===kit.wood).geometry);
  const stats={tris:0,meshes:0,props:layout.props.length,brushes:layout.slabs.length,
    ramps:layout.slabs.filter(s=>s.axis!=null).length,crates:layout.crates.length,doors:0,breakables:0};
  root.traverse(o=>{
    if(!o.isMesh)return;
    stats.tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    stats.meshes++;
  });
  const env=createEnvironment(G,layout,root,kit);
  const diagnostics=()=>({map:'gorge',geometry:stats,finishesMs:art.finishesMs,nav:G.physics.matchDebug.stats(),baseboards:art.baseboards,
    weather:env.weather.snapshot()});
  window.__gorge={shots,layout,diagnostics};
  const down=vec([0,-1,0]),probe=new T.Vector3();
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:0},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([23,-2,65]),roof:vec([23,2.5,48])},
    interiorBoxes:[[[60,9.5,6],[72,15.5,17]],[[68,1.5,66],[80,5.7,78]],[[36,2.5,40],[60,6.7,48]]]
      .map(([lo,hi])=>({min:vec(lo),max:vec(hi)})),
    cinematicPath:['canyon','high','market','store','church','river'].map(key=>({pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    groundSurfaceAt(x,z){
      const p=G.player?.pos,y=p&&Math.hypot(x-p.x,z-p.z)<.8?p.y+.45:27;
      const surface=G.physics.raycast(probe.set(x,y,z),down,40)?.surface;
      return footsteps[surface]?.[0]??'stone';
    },
    reset(){},update(dt){env.update(dt);art.update(dt);}
  };
}

export function createScene(mode){
  const rounds={hostage,defusal};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
