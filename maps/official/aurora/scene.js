import {matchPerformance} from '../../../engine/performance.js';
import {createChasmMesher} from '../../shared/chasm-art.js';
import {createLayout,addCollision} from './layout.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {defusal,hostage} from './rounds.js';
import {architecture,materials} from './station.js';
import {interiors} from './interiors.js';
import {expedition} from './expedition.js';

export const shots={
  bridge:[56,2.18,49,44,6.6,34],
  lab:[26,3.18,28,19.5,4.8,21],
  glass:[40,6.18,34.4,58,6.05,35.9],
  turbines:[78.2,3.18,30,74,3.8,20],
  storage:[79,3.18,35,86,3.2,28],
  airlock:[13,3.18,43,15,3.1,35],
  road:[11,1.68,66,9,3.2,45],
  pipes:[51.4,-1.52,73,49.8,-1.3,58],
  tunnel:[66,-1.52,71,82,-1.3,71],
  snowcats:[50,1.68,94,43,2.35,87],
  comms:[55,3.68,18,47,5.6,8],
  station:[32,18,68,44,5,29],
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=a=>new T.Vector3(...a),layout=createLayout();
  const root=new T.Group();root.name='aurora';G.scene.add(root);
  addCollision(G.physics,layout);
  const kit=materials(G),mesh=createChasmMesher(T,kit);
  const baseboards=architecture(G,layout,kit,mesh);
  expedition(G,layout,kit,mesh,root);
  interiors(G,layout,kit,mesh,root);
  const batches=mesh.build(root);
  for(const obj of root.children)if(obj.material?.transparent||obj.material?.isMeshBasicMaterial)obj.castShadow=false;
  const env=createEnvironment(G,layout,root,kit);
  const stats={tris:batches.triangles,meshes:batches.staticDraws,props:layout.props.length,
    brushes:layout.slabs.length,ramps:layout.slabs.filter(s=>s.kind==='floor'&&s.axis!=null).length,crates:layout.crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'aurora',geometry:stats,nav:G.physics.matchDebug.stats(),baseboards,weather:env.weather.snapshot()});
  window.__aurora={layout,shots,diagnostics};
  const origin=new T.Vector3(),down=vec([0,-1,0]);
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([27,1.5,35]),roof:vec([50,4.5,35])},
    interiorBoxes:[[[10,1.5,18],[36,8.5,42]],[[64,1.5,16],[92,9,42]],[[36,4.5,33.3],[64,7.6,36.7]],
      [[47,-3.2,61],[53,1,76]],[[53,-3.2,62],[78,1,65.4]],[[78,-3.2,42],[86,5.7,74]],
      [[61,-3.2,68],[78,1,74]],[[61,-3.2,74],[66,4.2,84]]].map(([a,b])=>({min:vec(a),max:vec(b)})),
    cinematicPath:['station','bridge','lab','glass','turbines','road','snowcats'].map(k=>({pos:shots[k].slice(0,3),look:shots[k].slice(3)})),
    groundSurfaceAt(x,z){
      const p=G.player?.pos,y=p&&Math.hypot(x-p.x,z-p.z)<.8?p.y+.43:18;
      const hit=G.physics.raycast(origin.set(x,y,z),down,30);
      return ({pipe:'metal',bridge:'metal',tunnel:'stone',lab:'concrete',hall:'metal'})[hit?.surface]||hit?.surface||'snow';
    },reset(){}
  };
}
export function createScene(mode){
  const rounds={defusal,hostage};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
