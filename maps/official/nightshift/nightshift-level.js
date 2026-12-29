import { matchPerformance } from '../../../engine/performance.js';
import { addNightshiftCollision, createNightshiftLayout } from './nightshift-layout.js';
import { createNightshiftMaterials, nightshiftLightField } from './nightshift-materials.js';
import { buildNightshiftArt } from '../../shared/nightshift-art.js';
import { nightshiftLighting } from './nightshift-environment.js';
import { createNightshiftProjector } from './nightshift-audio.js';

// Geometry is authored in metres. The round controllers consume the same layout
// used to trim walls, place furniture, build the bridge and create collisions.
function nightshiftGuardGlass(G,root,layout,material){
  const T=G.THREE,geometry=new T.BoxGeometry(1,1,1);
  const panes=new T.InstancedMesh(geometry,material,layout.glass.length);
  panes.name='nightshift-glazed-balustrade';panes.castShadow=false;root.add(panes);
  const transform=new T.Object3D();
  const items=layout.glass.map((pane,index)=>({...pane,index,box:null,broken:false}));
  function sync(item,broken){
    const {min,max}=item;
    if(item.box)G.physics.removeBox(item.box);
    item.box=broken?null:G.physics.addBox(min,max,{surface:'glass',tag:item.id,noNav:true});
    item.broken=broken;transform.position.set(...min.map((v,i)=>(v+max[i])/2));
    transform.scale.set(...max.map((v,i)=>broken?0:v-min[i]));
    transform.updateMatrix();panes.setMatrixAt(item.index,transform.matrix);panes.instanceMatrix.needsUpdate=true;
  }
  let snapshot=false;
  function reset(){for(const item of items)sync(item,snapshot);panes.computeBoundingSphere();}
  G.events.on('impact',hit=>{
    const p=hit?.point;
    if(!p||hit.enemy||hit.surface!=='glass')return;
    const item=items.find(({min,max,broken})=>!broken&&p.x>=min[0]-.018&&p.x<=max[0]+.018&&p.y>=min[1]-.018&&p.y<=max[1]+.018&&p.z>=min[2]-.018&&p.z<=max[2]+.018);
    if(item){sync(item,true);hit.audioHandled=true;G.events.emit('world:glassBreak',{position:p,source:hit.source});}
  });
  reset();
  return {reset,useSnapshotView(){snapshot=true;reset();},broken:()=>items.filter(i=>i.broken).map(i=>i.id)};
}
async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,v=(...p)=>new T.Vector3(...p);
  const layout=createNightshiftLayout(),{crates}=addNightshiftCollision(G.physics,layout);
  const root=new T.Group();root.name='nightshift-headquarters';G.scene.add(root);
  const kit=createNightshiftMaterials(G),dressing=buildNightshiftArt(G,layout,root,kit);
  const glass=nightshiftGuardGlass(G,root,layout,kit.glass);
  const applyLight=nightshiftLightField(T,dressing.fixtures,layout);
  root.traverse(o=>{if(o.isMesh)applyLight(o.material);});
  const lights=nightshiftLighting(G,root,dressing.fixtures);
  const trimProbe={low:[19.842,.175,46.25],high:[19.86,.70,46.25]};
  const shots={
    overview:[159.56,111.27,211.36,50.43,-8.77,55.46],plaza:[48.3,1.66,91.5,50.2,2.9,70],
    atrium:[48.65,1.66,75.7,51,2.56,46.5],bridge:[43.3,5.46,46.45,65.1,4.72,52.1],
    stairs:[46.2,1.66,63.6,41.9,3.1,50.2],cubicles:[78.4,1.66,70.4,86.1,1.2,61.6],
    conference:[36.2,1.66,23.35,27.6,1.62,13.4],server:[79.15,1.66,34.1,71.1,1.44,25.6],
    server_entry:[82.4,1.66,44.7,83.25,1.42,28.5],westhall:[26.25,1.66,52.7,24.9,1.59,29.5],
    executive:[55.65,1.66,22.7,59.0,1.25,12.7],garage:[78,1.66,92.2,82,1.3,80.8],
    trim:[17.15,1.62,46.25,19.86,.77,46.25],
    port:[45,1.68,91,26,8.6,128],west_quay:[14.3,1.68,68.3,-15,1.1,66.5],
    garage_quay:[78,1.68,86.6,53,6.6,125],service_gate:[77.1,1.66,89.8,77.1,1.25,99.6],
    harbor_overview:[160,92,145,47,2.8,78],dispatch_window:[87.7,1.65,55.8,111.4,2.6,45.3],
    waterfront_district:[111.05,65.68,152.19,57,-12.23,78.65],north_windows:[57.1,1.63,8.6,57.4,1.84,-8],
    dispatch_standing:[75.65,1.68,49.9,69,1.51,52.5],dispatch_crouched:[75.65,.762,49.9,69,.592,52.5],
    workstation:[70.22,1.58,46.15,70.22,1.06,43.60],
    reception_entry:[48.8,1.63,76.6,51,1.07,61.5],reception_east:[64,1.63,57.2,43.1,1.02,70.2],
  };
  const path=['plaza','atrium','stairs','bridge','cubicles','conference'];
  const stats={...dressing.stats,tris:dressing.stats.triangles,meshes:dressing.stats.staticDraws+1,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,materials:Object.keys(kit).length,props:layout.props.length,doors:layout.portals.length,
    breakables:layout.glass.length};
  const diagnostics=()=>({map:'nightshift',geometry:stats,catalogue:dressing.catalog,broken:glass.broken(),nav:G.physics.matchDebug?.stats(),
    port:G.backdrop?.port,district:G.backdrop?.district,lighting:{activeLamps:lights.lamps.length,bakedFixtures:dressing.fixtures.length,weather:'winter twilight'}});
  const haze=G.render.tune.volFarHaze,sigma=G.render.tune.volSigma;
  function cutaway(active,showHarbor=false){
    dressing.cutaway(active);
    G.backdrop?.cutaway?.(active&&!showHarbor);
    G.render.tune.volFarHaze=active?.075:haze;G.render.tune.volSigma=active?.00026:sigma;
    const flakes=G.scene.getObjectByName('nightshift-snowflakes');if(flakes)flakes.visible=!active;
  }
  window.__nightshift={layout,shots,trimProbe,overviewLens:{fov:20.54,exposure:1.05},
    harborLens:{fov:49,exposure:1.12},districtLens:{fov:64.37,exposure:1.10},cutaway,diagnostics};
  const start=v(...layout.anchors.spawn_ct_plaza),rescue=v(...layout.rescueGoal),down=v(0,-1,0),probe=v();
  const projectorProp=layout.props.find(p=>p.kind==='projector'),projector=projectorProp.position.slice();
  projector[1]+=projectorProp.size[1]+.03;
  const updateProjector=createNightshiftProjector(G,projector);
  return {root,layout,crates,stats,diagnostics,projector,
    playerStart:{pos:start,yaw:0},extraction:{pos:rescue,radius:4},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:path.map(name=>({pos:shots[name].slice(0,3),look:shots[name].slice(3)})),
    interiorBoxes:layout.boxes.filter(b=>b.kind==='roof').map(b=>({min:v(b.min[0],0,b.min[2]),max:v(b.max[0],b.min[1],b.max[2])})),
    skylights:[],shedLights:lights.lamps,vantage:{stairsFoot:v(42,0,61),roof:v(51,3.8,46.5)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,y=feet&&Math.hypot(x-feet.x,z-feet.z)<.85?feet.y+.43:8.8;
      return G.physics.raycast(probe.set(x,y,z),down,15)?.surface||'concrete';
    },reset:glass.reset,useSnapshotView:glass.useSnapshotView,update(dt){lights.update();updateProjector(dt);}
  };
}

export { C1 };
