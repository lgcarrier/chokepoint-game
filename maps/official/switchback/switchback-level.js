import { matchPerformance } from '../../../engine/performance.js';
import { addSwitchbackCollision, createSwitchbackLayout } from './switchback-layout.js';
import { createSwitchbackMaterials } from './switchback-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { switchbackFinishBox } from './switchback-finishes.js';
import { buildSwitchbackLandscapeProps } from '../../shared/switchback-landscape.js';
import { buildSwitchbackManorProps } from './switchback-manor.js';
import { switchbackNursery } from './switchback-garden.js';
import { switchbackHearth, switchbackJoinery, switchbackRooms } from './switchback-lodge.js';
import { switchbackUtilities, switchbackVehicles } from './switchback-service.js';
import { switchbackLighting } from './switchback-environment.js';

// A single instance batch owns the operable panes. Reset restores both the
// geometry and its collision. Permanent glazing is authored with the walls.
function switchbackGlazing(G,root,layout,material) {
  const T=G.THREE,parts=layout.glass.map((p,index)=>({...p,index,box:null}));
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,parts.length);
  mesh.name='switchback-breakable-glass';root.add(mesh);
  const transform=new T.Object3D();
  function sync(pane,whole) {
    const {min,max}=pane;
    if(pane.box)G.physics.removeBox(pane.box);
    pane.box=whole?G.physics.addBox(min,max,{tag:pane.id,surface:'glass',noNav:true}):null;
    transform.position.set(...min.map((v,k)=>(v+max[k])*.5));
    transform.scale.set(...max.map((v,k)=>whole?v-min[k]:0));
    transform.updateMatrix();mesh.setMatrixAt(pane.index,transform.matrix);mesh.instanceMatrix.needsUpdate=true;
  }
  function shatter(pane,position,source) {
    sync(pane,false);G.events.emit('world:glassBreak',{position,source});
  }
  G.events.on('impact',hit=>{
    if(hit?.enemy||hit?.surface!=='glass'||!hit.point)return;
    const {x,y,z}=hit.point;
    const pane=parts.find(({box,min,max})=>box&&[x,y,z].every((v,k)=>v>=min[k]-.025&&v<=max[k]+.025));
    if(pane){hit.audioHandled=true;shatter(pane,hit.point,hit.source);}
  });
  const horizontal=p=>p.max[1]-p.min[1]<.25&&Math.min(p.max[0]-p.min[0],p.max[2]-p.min[2])>.6;
  const within=(x,z,p,extra)=>x>=p.min[0]-extra&&x<=p.max[0]+extra&&z>=p.min[2]-extra&&z<=p.max[2]+extra;
  const crossing=new Set();
  let snapshot=false;
  function reset(){crossing.clear();for(const pane of parts)sync(pane,!snapshot);mesh.computeBoundingSphere();}
  function update() {
    if(snapshot)return;
    const rounds=G.matchRounds;
    if(G.game?.state!=='playing'||!rounds?.state?.players)return;
    for(const actor of rounds.state.players) {
      if(!actor.alive){crossing.delete(actor.id);continue;}
      const p=actor.human?G.player.pos:actor.position;
      for(const pane of parts){
        if(pane.box) {
          const reach=horizontal(pane)?0:.44;
          if(!within(p.x,p.z,pane,reach)||p.y>pane.max[1]+.30||p.y+1.6<pane.min[1])continue;
          // Boots can break through the skylight. A bot following a planned
          // breach also opens the pane when its hull actually touches it.
          if(horizontal(pane)&&p.y>pane.min[1]-.15 || !actor.human)
            shatter(pane,new T.Vector3(p.x,p.y+.02,p.z),actor);
        } else if(horizontal(pane) && within(p.x,p.z,pane,.15) && p.y>pane.min[1]-.8 && p.y<pane.max[1]+.5)crossing.add(actor.id);
      }
      if(!crossing.has(actor.id))continue;
      if(p.y<11.6){
        if(p.y>11.35 && parts.some(pane=>horizontal(pane)&&within(p.x,p.z,pane,1.3))) {
          if(actor.human)rounds.damageHuman(8,null,{type:'fall'});
          else rounds.damageActor(actor,8,{type:'fall',ownerId:actor.id});
        }
        crossing.delete(actor.id);
      } else if(!parts.some(pane=>horizontal(pane)&&within(p.x,p.z,pane,1.3)))crossing.delete(actor.id);
    }
  }
  reset();
  return {reset,update,useSnapshotView(){snapshot=true;reset();},broken:()=>parts.filter(p=>!p.box).map(p=>p.id)};
}

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,vec=(...p)=>new T.Vector3(...p);
  const layout=createSwitchbackLayout(),{crates}=addSwitchbackCollision(G.physics,layout);
  const root=new T.Group();root.name='switchback-estate';G.scene.add(root);
  const startArt=performance.now();
  const kit=createSwitchbackMaterials(G),draw=createChasmMesher(T,kit);
  const bakeMs=performance.now()-startArt;
  for(const b of layout.boxes)if(b.render)switchbackFinishBox(draw,kit,b);
  for(const f of layout.faces)if(f.render){
    const floor=f.surface==='wet_rock_reverb'||f.id.startsWith('road-cave-')&&f.points.every(p=>p[0]>=76);
    const threshold=f.material==='soil'&&f.id.includes('ground-closure')&&f.points.every(p=>p[0]>=76&&p[2]>63&&p[2]<69);
    const lining=f.material==='roof'&&f.id.endsWith('-soffit');
    draw.face(floor?kit.caveFloor:threshold?kit.rock:lining?kit.walnut:kit[f.material],f.points,f.normal,f.shade??1,f.uv);
  }
  const outdoors=buildSwitchbackLandscapeProps(G,root,layout.landscape,kit,draw);
  const interiors=buildSwitchbackManorProps(G,root,layout.manor,kit,draw);
  const nursery=switchbackNursery(T,root,layout,G.visual?.foliage);
  switchbackJoinery(layout,kit,draw,nursery.flowers);
  switchbackRooms(layout,kit,draw);
  switchbackUtilities(layout,kit,draw);
  const vehicles=switchbackVehicles(T,root,layout,kit,draw);
  const planting=nursery.build();
  const built=draw.build(root),glazing=switchbackGlazing(G,root,layout,kit.glass);
  const lights=switchbackLighting(G,root,layout),fire=switchbackHearth(T,root);
  const shots={
    overview:[113,93,162,48,5.7,49],turnout:[48,1.67,91,51,7.6,38],
    garden:[21,9.65,34,44,11.1,21],court:[50,9.66,45,55,11.6,25],
    mechanical:[59,6.15,29.3,52,6.05,21],hall:[52,9.66,31,48,9.8,19],
    roof:[42,16.5,22,50,14.6,22],cave:[84.2,3.55,71,84.2,4.1,61],trim:[62.55,9.64,22.7,65.84,8.71,22.7],
    ...layout.landscape.shots};
  const stats={...built,bakeMs,planting,tris:2+built.triangles+planting.triangles+vehicles.triangles+(interiors?.tris||0)+(outdoors?.tris||0),
    meshes:1+built.staticDraws+planting.staticDraws+vehicles.staticDraws+(interiors?.draws||0)+(outdoors?.draws||0)+1,materials:Object.keys(kit).length,
    ramps:layout.ramps.length,brushes:layout.boxes.filter(b=>b.collide).length,
    props:(layout.manor.furniture?.length||0)+(layout.landscape.props?.length||0)+(layout.landscape.trees?.length||0),
    doors:layout.connections.length,breakables:layout.glass.length,crates:crates.length};
  const diagnostics=()=>({map:'switchback',geometry:stats,nav:G.physics.matchDebug.stats(),broken:glazing.broken(),
    catalogue:{...interiors?.catalog,...outdoors?.catalog},trimHeight:.35,
    trimDraws:root.children.filter(o=>o.material===kit.trim).length});
  const rescue=vec(...layout.rescueGoal),start=vec(...layout.anchors.spawn_spec_ops_base),down=vec(0,-1,0),probe=vec();
  window.__switchback={layout,shots,diagnostics,overviewLens:{fov:34,exposure:1.12},lighting:lights.update};
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:start,yaw:0},extraction:{pos:rescue,radius:4},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['court','garden','roof','mechanical','turnout'].map(k=>({pos:shots[k].slice(0,3),look:shots[k].slice(3)})),
    interiorBoxes:layout.zones.filter(z=>['manor_basement_mechanical','manor_ground_floor','manor_upper_floor',
      'manor_veranda_west','manor_garage_east','sewer_conduit_east','mountain_cave_east'].includes(z.id))
      .map(z=>({min:vec(z.min[0],z.y0,z.min[1]),max:vec(z.max[0],z.y1,z.max[1])})),
    skylights:layout.glass.filter(p=>p.id.includes('skylight')).map(p=>({x:(p.min[0]+p.max[0])/2,z:(p.min[2]+p.max[2])/2,w:p.max[0]-p.min[0],d:p.max[2]-p.min[2]})),
    shedLights:lights.lamps,vantage:{stairsFoot:vec(60.5,8,28),roof:vec(...layout.anchors.manor_roof_deck)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos,ceiling=feet&&Math.hypot(x-feet.x,z-feet.z)<.85?feet.y+.40:22;
      return G.physics.raycast(probe.set(x,ceiling,z),down,32)?.surface||'dirt';
    },reset:glazing.reset,useSnapshotView:glazing.useSnapshotView,update(dt){lights.update();glazing.update();fire.value+=dt||0;}
  };
}

export { C1 };
