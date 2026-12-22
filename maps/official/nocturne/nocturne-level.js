import { matchPerformance } from '../../../engine/performance.js';
import { addNocturneCollision, createNocturneLayout } from './nocturne-layout.js';
import { createNocturneMaterials } from '../../shared/nocturne-materials.js';
import { nocturneLighting, nocturneSurfaceResponse } from './nocturne-environment.js';
import { buildNocturneArt } from '../../shared/nocturne-art.js';
import { Mn } from '../../../engine/world.js';

// Fit the playable neighbourhood within the surrounding town. Its rooftops
// continue beyond the launcher's 12:7 crop on both presentation variants.
function nocturneOverview(T,root){
  const direction=new T.Vector3(-.78,.83,1).normalize(),distance=190;
  const side=new T.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(side);
  const target=new T.Vector3(46,1,49),camera=new T.Vector3(),meshPositions=[];
  root.traverse(o=>{if(o.isMesh)meshPositions.push(o.geometry.attributes.position);});
  let left,right,bottom,top;
  for(let fit=0;fit<3;fit++){
    camera.copy(target).addScaledVector(direction,distance);
    left=bottom=Infinity;right=top=-Infinity;
    for(const attr of meshPositions){
      for(let j=0;j<attr.count;j++){
        const x=attr.getX(j)-camera.x,y=attr.getY(j)-camera.y,z=attr.getZ(j)-camera.z;
        const depth=-(x*direction.x+y*direction.y+z*direction.z);
        const sx=(x*side.x+y*side.y+z*side.z)/depth,sy=(x*up.x+y*up.y+z*up.z)/depth;
        left=Math.min(left,sx);right=Math.max(right,sx);bottom=Math.min(bottom,sy);top=Math.max(top,sy);
      }
    }
    if(fit<2)target.addScaledVector(side,distance*(left+right)/2).addScaledVector(up,distance*(bottom+top)/2);
  }
  const tan=Math.max(Math.max(right,-left)/((12/7)*.925),Math.max(top,-bottom)/.925);
  return {pose:[...camera.toArray(),...target.toArray()],lens:{fov:Math.atan(tan)*360/Math.PI,exposure:1.15}};
}
async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,V=(...p)=>new T.Vector3(...p);
  const layout=createNocturneLayout(),{crates}=addNocturneCollision(G.physics,layout);
  const root=new T.Group();root.name='nocturne-village';G.scene.add(root);
  const started=performance.now(),materials=createNocturneMaterials(G,true);
  const waterClock=nocturneSurfaceResponse(T,materials);
  const materialsMs=performance.now()-started;
  const art=buildNocturneArt(G,layout,materials,root);
  const light=nocturneLighting(G,root,materials,art.lamps,art.propFinishes), fog=G.scene.fog;
  const overview=nocturneOverview(T,root);
  const shots={
    overview:overview.pose,card:[64,10.2,76,46,5.0,33],
    bridge:[50,1.64,80.8,48.6,3.1,38],market:[60.5,1.64,67.4,46.6,3.8,37.2],
    arcade:[55.7,2.3,45.0,48.2,6.1,33.6],manor:[48.8,4.64,29.0,41.7,5.4,19.2],
    gallery:[54.3,7.83,34.1,50,1.8,57.5],cellar:[25.7,-1.16,62.3,24.7,-1.04,49.2],
    apartments:[25.5,7.82,40.4,24.25,7.07,34.58],olive:[76.6,3.2,47.4,77.2,5.4,26.3],
    west:[14.2,1.64,67.1,12,2.4,42.1],garden:[61.8,5.64,8.3,47.7,6.5,15.0],
    riverside:[59.4,1.65,82.68,47.3,.02,76.5],clocktower:[58.5,5.65,9.5,41.6,13.1,-14.5],
    rooftops:[45,7.84,34.6,94,11,84],bakery:[35.35,3.1,41.05,38.7,2.84,39.35],
    bistro:[61.0,1.62,64.1,66.1,1.50,65.6],winery:[11.38,3.56,30.85,9.16,3.02,24.92],
    dining:[65.25,1.61,66.55,66.68,1.22,62.10]
  };
  const overviewLens=overview.lens;
  const path=['bridge','market','arcade','gallery','olive','cellar'];
  const tone={volFarHaze:G.render.tune.volFarHaze,volSigma:G.render.tune.volSigma};
  const overviewFog=new T.Fog(0x48596d,215,370);
  function cutaway(enabled) {
    const backdrop=G.scene.getObjectByName('nocturne-provence-hills');
    if(backdrop)backdrop.visible=!enabled;
    art.roofGroup.visible=!enabled;
    G.scene.fog=enabled?overviewFog:fog;
    G.render.tune.volFarHaze=enabled?.012:tone.volFarHaze;
    G.render.tune.volSigma=enabled?.00003:tone.volSigma;
    light.setCutaway(enabled);
  }
  const stats={tris:art.triangles,meshes:art.staticDraws,brushes:layout.boxes.length,ramps:layout.ramps.length,
    props:Object.values(art.inventory).reduce((a,b)=>a+b,0),crates:crates.length,
    materials:Object.keys(materials).length,doors:0,breakables:0};
  const diagnostics=()=>({map:'nocturne',geometry:stats,catalogue:art.inventory,hd:{materialsMs,...art.ornaments},
    surroundings:art.surroundings,playableHouses:layout.houses.length,streetCover:layout.props.filter(p=>p.kind==='street-cover').length,
    walls:layout.boxes.filter(b=>b.wall&&b.render!==false).length,baseboards:art.wallBands.length,
    baseboardHeight:.35,trimMaterial:materials.darkStone.name,windowCount:art.windowCount,lighting:{lamps:art.lamps.length,
      activePointLights:light.lamps.length,range:14,moon:Mn.dir.toArray()},nav:G.physics.matchDebug?.stats()});
  window.__nocturne={version:1,layout,shots,overviewLens,cutaway,diagnostics,wallBands:art.wallBands};
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:V(...layout.spawns.OPS[2]),yaw:0},
    extraction:{pos:V(...layout.rescueGoal),radius:3},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:path.map(k=>({pos:shots[k].slice(0,3),look:shots[k].slice(3)})),
    interiorBoxes:[...layout.houses.map(({bounds})=>({min:V(...bounds.min),max:V(...bounds.max)})),
      {min:V(16,-2.9,42),max:V(34,-.2,72)}],skylights:[],shedLights:light.lamps,
    vantage:{stairsFoot:V(40,3,29),roof:V(...layout.anchors.manor_mezzanine)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos, y=feet&&Math.hypot(x-feet.x,z-feet.z)<1?feet.y+.36:14;
      return G.physics.raycast(V(x,y,z),V(0,-1,0),25)?.surface||'stone';
    },
    reset(){waterClock.value=0;},update(dt){
      if(Number.isFinite(dt))waterClock.value+=Math.min(.1,dt);
      G.render.post.wet=0;light.update();
    }
  };
}

export { C1 };
