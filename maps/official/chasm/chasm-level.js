import { matchPerformance } from '../../../engine/performance.js';
import { addChasmCollision, createChasmLayout } from './chasm-layout.js';
import { createChasmMaterials } from '../../shared/chasm-materials.js';
import { chasmContactMap, chasmMonasteryFinishes } from './chasm-hd-finishes.js';
import { buildChasmArt, createChasmMesher } from '../../shared/chasm-art.js';
import { buildChasmMonastery } from './chasm-hd-architecture.js';
import { chasmLighting } from '../../shared/chasm-environment.js';
import { createChasmOutbuildings } from './chasm-outbuildings.js';
import { createChasmStorm } from '../../shared/chasm-storm.js';
import { Mn } from '../../../engine/world.js';

// Follows the original-map host contract. The shared layout owns every support
// height, objective bound, and landmark pivot used by the player and bots.
function chasmOverview(T,root) {
  // Fit the cutaway to the visible stone island (including its icicles) and
  // use a long photographic lens to keep distant shrines legible on the card.
  const direction=new T.Vector3(.79,1.13,1.10).normalize();
  const right=new T.Vector3(0,1,0).cross(direction).normalize();
  const up=direction.clone().cross(right);
  const target=new T.Vector3(50,0,50),camera=new T.Vector3(),distance=205;
  const positions=[];
  root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position)positions.push(o.geometry.attributes.position);});
  let minX,maxX,minY,maxY;
  for(let fit=0;fit<3;fit++){
    camera.copy(target).addScaledVector(direction,distance);
    minX=minY=Infinity;maxX=maxY=-Infinity;
    for(const p of positions)for(let j=0;j<p.count;j++){
      const x=p.getX(j)-camera.x,y=p.getY(j)-camera.y,z=p.getZ(j)-camera.z;
      const depth=-(x*direction.x+y*direction.y+z*direction.z);
      const u=(x*right.x+y*right.y+z*right.z)/depth,v=(x*up.x+y*up.y+z*up.z)/depth;
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v);
    }
    if(fit<2)target.addScaledVector(right,(minX+maxX)*.5*distance).addScaledVector(up,(minY+maxY)*.5*distance);
  }
  const aspect=12/7;
  const tangent=Math.max(Math.max(-minX,maxX)/(aspect*.985),Math.max(-minY,maxY)/1.05);
  return {pose:[...camera.toArray(),...target.toArray()],lens:{fov:2*Math.atan(tangent)*180/Math.PI,exposure:1.21}};
}
async function C1(G) {
  matchPerformance(G);
  const T=G.THREE, vector=(...v)=>new T.Vector3(...v);
  const layout=createChasmLayout(),{crates}=addChasmCollision(G.physics,layout);
  const root=new T.Group();root.name='chasm-monastery';G.scene.add(root);
  const finishStart=performance.now();
  const materials=createChasmMaterials(G,chasmMonasteryFinishes(T)),mesher=createChasmMesher(T,materials);
  chasmContactMap(T,layout,materials);
  const finishMs=performance.now()-finishStart;
  const dressing=buildChasmArt(G,layout,materials,mesher);
  const details=buildChasmMonastery(T,root,layout,materials);
  const built=mesher.build(root),lamps=chasmLighting(G,root,layout);
  const overview=chasmOverview(T,root);
  root.add(dressing.flagMesh);
  const outbuildings=createChasmOutbuildings(G,materials);
  G.scene.add(outbuildings);
  const storm=createChasmStorm(G,layout);
  const sky=G.scene.getObjectByName('sky').material.uniforms;
  sky.uChasmWhiteout={value:0};
  const shots={
    overview:overview.pose,
    card:[81,32,92, 47,1.2,42],
    bridge:[50,4.67,71.2, 47.8,3.75,41],
    gorge:[61,-2.85,63.7, 54.1,.3,47],
    underpass:[60,-2.85,54, 60.3,-2.3,45],
    cloister:[37.7,3.15,61, 39,3.1,37],
    site_a:[27.1,1.66,42.3, 18.2,2.4,35.1],
    site_b:[81,1.66,41.8, 85,2.35,33.8],
    gallery:[78.6,4.66,24.5, 84,1.9,37],
    terrace:[12.4,4.06,24.5, 29,1.5,33.5],
    doors:[17,1.66,55, 18,1.8,46.5],
    pillar_ramp:[60.5,3.16,37.2, 71,.9,37.8],
    glacial_ascent:[67,-2.5,56.4, 82,.8,54.7],
    west_rotation:[27,2.15,15.4, 25,4.1,22.2],
    temple_arch:[71.5,1.66,13, 74,2.1,22.2],
    south_gate:[41.9,3.16,88.4, 44.2,2.6,78],
    north_yard:[38.5,1.66,12, 55,2.3,19],
    north_guesthouse:outbuildings.userData.scenery.views.guesthouse,
    west_hermitage:outbuildings.userData.scenery.views.hermitage
  };
  const path=['south_gate','bridge','site_a','gorge','site_b','gallery'];
  const stats={tris:built.triangles+details.triangles+dressing.flagMesh.geometry.index.count/3,meshes:built.staticDraws+details.staticDraws+1,brushes:layout.boxes.length,ramps:layout.ramps.length,
    materials:Object.values(materials).filter(m=>m.isMaterial).length,crates:crates.length,props:Object.values(dressing.catalogue).reduce((a,b)=>a+b,0),
    doors:0,breakables:0};
  const diagnostics=()=>({map:'chasm',geometry:{...built,...stats,details,finishMs,bake:materials.bake},catalogue:dressing.catalogue,
    nav:G.physics.matchDebug?.stats(),lighting:{lamps:lamps.length,sun:Mn.dir.toArray(),weather:'snowstorm'},
    storm:storm.diagnostics(),outbuildings:outbuildings.userData,
    mountains:G.scene.getObjectByName('chasm-himalayan-ridges')?.userData});
  const nominalHaze=G.render.tune.volFarHaze,nominalDensity=G.render.tune.volSigma;
  const playerNear=G.camera.near;
  let inCutaway=false;
  const stormAt=(x,y,z)=>({intensity:storm.intensityAt(x,z),exposure:storm.exposureAt(x,y,z)});
  function updateWeather(dt=0){
    storm.update(dt);
    const wind=storm.wind;
    dressing.updateFlags(wind);
    // The high cloud deck moves more slowly in angular terms than flakes at eye level.
    sky.uChasmDrift.value.x+=wind.x*dt*.003;
    sky.uChasmDrift.value.y+=wind.z*dt*.003;
    const eye=G.camera.position;
    const local=stormAt(eye.x,eye.y,eye.z);
    sky.uChasmGust.value=.48*wind.gust+.52*local.intensity;
    sky.uChasmWhiteout.value=local.intensity;
    if(!inCutaway){
      const snow=local.intensity*(.27+.73*local.exposure);
      G.render.tune.volFarHaze=nominalHaze+.12*wind.gust+.31*snow;
      G.render.tune.volSigma=nominalDensity+.00055*wind.gust+.0018*snow;
    }
    G.render.post.wet=0;
  }
  function cutaway(enabled) {
    inCutaway=enabled;
    storm.setCutaway(enabled);
    outbuildings.visible=!enabled;
    const mountains=G.scene.getObjectByName('chasm-himalayan-ridges');
    if(mountains)mountains.visible=!enabled;
    // A card camera hundreds of metres away needs enough depth precision
    // to distinguish snow caps, mortar and planks a centimetre apart.
    G.camera.near=enabled?24:playerNear;
    G.camera.updateProjectionMatrix();
    G.render.tune.volFarHaze=enabled?.025:nominalHaze;
    G.render.tune.volSigma=enabled?.00012:nominalDensity;
    if(!enabled)updateWeather(0);
  }
  updateWeather(0);
  window.__chasm={version:2,layout,shots,overviewLens:overview.lens,cutaway,diagnostics,stormAt};
  const start=layout.anchors.spawn_t;
  return {root,layout,crates,stats,diagnostics,drawWeather:storm.draw,obscuresSight:storm.obscuresSight,
    windAcousticsAt:storm.windAcousticsAt,
    playerStart:{pos:vector(...start),yaw:0},extraction:{pos:vector(...start),radius:2},
    objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:path.map(key=>({pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    interiorBoxes:[{min:vector(68,0,22),max:vector(94,7.85,52)},{min:vector(34,1.5,32),max:vector(42,5.7,64)}],
    skylights:[{x:80,z:36,w:12,d:12}],shedLights:lamps,vantage:{stairsFoot:vector(90,0,36),roof:vector(80,3,24)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos;
      const y=feet&&Math.hypot(x-feet.x,z-feet.z)<.8?feet.y+.43:15;
      const hit=G.physics.raycast(vector(x,y,z),vector(0,-1,0),25);
      return hit?.surface||'snow';
    },
    ambientGain(id,base){
      if(id==='bridge-wind'){
        const {x,y,z}=G.camera.position;
        return base*storm.windAcousticsAt(x,y,z).gain;
      }
      if(id==='cloister-flags')return base*(.39+1.11*storm.wind.gust);
      return base;
    },
    reset(){},update:updateWeather
  };
}

export { C1 };
