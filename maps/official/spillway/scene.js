import {matchPerformance} from '../../../engine/performance.js';
import {createChasmMesher} from '../../shared/chasm-art.js';
import {createLayout,addCollision} from './layout.js';
import {configure,backdrop,ground,createEnvironment} from './environment.js';
import {defusal,hostage} from './rounds.js';
import {buildLandscape} from './landscape.js';
import {materials,architecture} from './architecture.js';

const shots={
  dam:[22,35,92,49,4,34],
  crest:[62,15.68,23,28,13,21],
  switchyard:[27.7,13.68,41,15,15,29],
  long:[19,5.7,59,17,11,42],
  bridge:[30,5.68,56,52,6,43],
  gates:[54,5.68,47,43,7,29],
  gallery:[34,-.32,52,63,.2,52],
  catwalk:[70,5.68,46,84,3,50],
  turbine:[94,1.68,56,79,4,43],
  tunnel:[90,2.13,33.5,90,9,24],
  apron:[45,-6.32,101,48,-2,84],
};
async function level(G) {
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p);
  const layout=createLayout(),root=new T.Group();
  root.name='spillway';G.scene.add(root);
  addCollision(G.physics,layout);
  const kit=materials(G),mesh=createChasmMesher(T,kit);
  const art=architecture(G,layout,kit,mesh,root);
  const water=buildLandscape(G,root,kit,mesh);
  mesh.build(root);
  for(const child of root.children)if(child.material?.name==='spillway-markings')child.castShadow=false;
  let tris=0,meshes=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    meshes++;
  });
  const env=createEnvironment(G,layout,root,kit);
  const stats={tris,meshes,props:layout.props.length,
    brushes:layout.slabs.length,ramps:layout.slabs.filter(s=>s.axis).length,
    crates:layout.crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'spillway',geometry:stats,nav:G.physics.matchDebug.stats(),
    baseboards:art.baseboards,weather:env.weather.snapshot()});
  window.__spillway={layout,shots,diagnostics};
  const down=vec([0,-1,0]),origin=new T.Vector3();
  return {root,layout,stats,diagnostics,...env,crates:layout.crates,zones:layout.zones,
    playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},extraction:{pos:vec(layout.rescueGoal),radius:3},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    vantage:{stairsFoot:vec([59,4,46]),roof:vec([59,14,25])},
    interiorBoxes:[[[68,0,34],[96,12,62]],[[32,-2,47],[68,3.3,56]],[[86,0,18],[94,19,34]]]
      .map(([a,b])=>({min:vec(a),max:vec(b)})),
    cinematicPath:['dam','bridge','switchyard','gallery','catwalk','turbine']
      .map(key=>({pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    groundSurfaceAt(x,z){
      const f=G.player?.pos,y=f&&Math.hypot(x-f.x,z-f.z)<.8?f.y+.43:18;
      const surface=G.physics.raycast(origin.set(x,y,z),down,35)?.surface;
      return surface==='metal'||surface==='wood'?surface:'concrete';
    },
    reset(){},update(dt){env.update(dt);water(dt);}
  };
}

export function createScene(mode) {
  const rounds={defusal,hostage};
  if(!Object.hasOwn(rounds,mode))throw Error('Unsupported mission');
  return {configure,backdrop,ground,level,installRounds:rounds[mode]};
}
