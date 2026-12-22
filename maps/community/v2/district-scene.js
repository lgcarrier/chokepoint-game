import * as freight from './freight.js';
import * as yard from './rail-light.js';
import * as ceramic from './ceramic.js';
import * as village from './clay-light.js';
import * as studio from './studio.js';
import * as snowy from './loft-light.js';
import {createLoftTerrain,installLoftRounds} from './loft-terrain.js';
import * as sheltered from './sheltered.js';
import * as alpine from './rural-light.js';
import {createRuralTerrain,installRuralRounds} from './rural-terrain.js';
import {surfaceLight} from './surface-light.js';
import {skySource} from '../../../engine/world.js';
import {districtBlocks,districtEdition} from './district.js';
import {createMissionTerrain,installMissionRounds} from './mission-terrain.js';
import {robotAtlas} from './robots.js';
import {afternoon} from './afternoon.js';
import * as terminal from './terminal.js';
import {createMonitors,terminalAnimation} from './monitors.js';
import {installShadows} from './terminal-shadows.js';
import {createQuayTerrain,installQuayRounds} from './quay-terrain.js';
import * as waterfront from './terminal-ground.js';
import * as ochre from './ochre.js';
import {createOasisTerrain,installOasisRounds} from './oasis-terrain.js';
import * as dune from './dune.js';
import * as arid from './arid-light.js';
import {createDesertTerrain,installDesertRounds} from './desert-terrain.js';
import * as sand from './sand.js';
import * as canyonLight from './canyon-light.js';
import {createCanyonTerrain} from './canyon-terrain.js';
import * as mineral from './mineral.js';
import * as alloy from './alloy.js';
import * as mill from './mill.js';
import * as millLight from './mill-light.js';
import * as facilityLight from './facility-light.js';
import {createFactoryTerrain,installFactoryRounds} from './factory-terrain.js';

// The renderer owns every instruction and insertion point. World dimensions
// are formatted as numbers at fixed slots in the selected material preset.
function finishProgram(G,mat,row,source,textures,stock,preset,clock) {
  const {finishes,chunks}=preset;
  const {parameters,attribute}=source;
  const [,vertex,fragment,names]=finishes[row.program];
  const key=mat.userData.finishKey??=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|district/'+row.program;
  function apply(src,patches){
    if(!patches.length)return src;
    const lines=src.split('\n');
    for(let i=patches.length-1;i>=0;i--){
      const [start,end,text]=chunks[patches[i]];
      const code=text.replace(/@(\d+)@/g,(_,n)=>parameters[n].toFixed(7))
        .replace(/\b(?:shelteredIrradiance|mineralIrradiance|sandIrradiance|dustIrradiance|surfaceContact)\b/g,attribute);
      const sourceCode=preset===sheltered?code.replace(/\bshelteredWallFloor\b/g,attribute.replace(/Irradiance$/,'WallFloor')):code;
      lines.splice(start,end-start,...sourceCode.replace(/\n$/,'').split('\n'));
    }
    return lines.join('\n');
  }
  const values=names.map((name,i)=>{
    if(name==='uTime')return clock;
    if(name==='uLeafTime')return {get value(){return G.time.t}};
    if(preset===terminal&&name==='uSlWet')return G.mats.uniforms.wet;
    if(preset!==terminal&&!row.base&&stock?.userData.sl?.[name])return stock.userData.sl[name];
    const [kind,x]=row.uniforms[i];
    return {value:kind==='texture'?textures[x]:kind==='vec'?new G.THREE['Vector'+x.length](...x):x};
  });
  mat.onBeforeCompile=shader=>{
    names.forEach((k,i)=>shader.uniforms[k]=values[i]);
    shader.vertexShader=apply(shader.vertexShader,vertex);
    shader.fragmentShader=apply(shader.fragmentShader,fragment);
  };
}
function sceneGraph(G,data,blocks,preset) {
  const T=G.THREE,src=data.graphics,after=[],afterRoom=[];
  const clock={value:0};
  const textures=src.textures.map(r=>{
    const pixels=blocks[r.pixels];
    const array=r.props.type===T.FloatType?new Float32Array(pixels):
      r.props.type===T.HalfFloatType?new Uint16Array(pixels):new Uint8Array(pixels);
    const t=r.depth?new T.Data3DTexture(array,r.width,r.height,r.depth):new T.DataTexture(array,r.width,r.height);
    Object.assign(t,r.props);
    // The one-time room capture precedes the high anisotropy detail pass.
    if(preset===sheltered&&data.weather.probe&&t.anisotropy>8){
      t.anisotropy=8;
      afterRoom.push(()=>{t.anisotropy=r.props.anisotropy;t.needsUpdate=true;});
    }
    t.name=r.name;
    t.repeat.fromArray(r.repeat);
    t.offset.fromArray(r.offset);
    t.center.fromArray(r.center);
    t.needsUpdate=true;
    return t;
  });
  const materials=src.materials.map(r=>{
    const mat=r.type==='SpriteMaterial'?new T.SpriteMaterial():r.type==='MeshPhysicalMaterial'?new T.MeshPhysicalMaterial():
      r.type==='MeshBasicMaterial'?new T.MeshBasicMaterial():new T.MeshStandardMaterial();
    mat.name=r.name;
    const indoor=r.maps.envMap===-2;
    if(indoor)mat.userData.interior=true;
    if(indoor&&preset===sheltered&&data.weather.probe)mat.userData.keepEnvIntensity=true;
    const channels=preset.finishes[r.program][3];
    const tri=channels.indexOf('uSlUv');
    const base=Object.values(r.maps).includes(-3)||preset===terminal&&channels.includes('uSlWet');
    const stock=base?G.mats.get(r.base||r.name,{interior:indoor,triplanar:tri>=0&&r.uniforms[tri][1][2]<16}):null;
    if(stock&&(preset!==terminal||channels.includes('uSlWet')))Object.assign(mat.defines,stock.defines);
    function commit(row){
      Object.assign(mat,row.props);
      if(mat.isMeshPhysicalMaterial)mat.ior=row.props.ior;
      for(const [name,value] of Object.entries(row.vectors))mat[name].fromArray(value);
      for(const [k,id] of Object.entries(row.maps)){
        if(k==='envMap'&&id===-4){
          mat.userData.localProbe=true;
          continue;
        }
        mat[k]=id<=-4?G.monitors.feeds[-4-id].texture:id===-3?stock[k]:id===-2?G.render.interiorEnv:id===-1?G.render.env:textures[id];
      }
      if(row.floor)mat.defines.PAINTED_FLOOR=1;
      finishProgram(G,mat,row,src,textures,stock,preset,clock);
      mat.needsUpdate=true;
    }
    // The local reflection sees the first surface pass. Detail textures
    // and weathering can be installed before the main indoor probe runs.
    if(r.room){
      commit(r.room);
      if(r.maps.envMap===-4)mat.userData.localProbe=true;
      afterRoom.push(()=>commit(r.initial||r));
    }else commit(r.initial||r);
    if(r.initial)after.push(()=>commit(r));
    else if(indoor)after.push(()=>{
      // An object can use a different surface during the reflection pass.
      // Such surfaces were outside the traversed graph while the probe baked.
      if(mat.envMap!==G.render.interiorEnv)commit(r);
    });
    return mat;
  });
  function attr([n,size,type,normalized],instanced=false) {
    const array=type==='Uint32Array'?new Uint32Array(blocks[n]):type==='Uint16Array'?new Uint16Array(blocks[n]):new Float32Array(blocks[n]);
    return instanced?new T.InstancedBufferAttribute(array,size,normalized):new T.BufferAttribute(array,size,normalized);
  }
  const geometry=src.geometry.map(({shape,groups,fade})=>{
    const geo=new T.BufferGeometry();
    for(const [name,field] of Object.entries(shape)){
      if(name==='index')geo.setIndex(attr(field));
      // Contact wear is added with the detail pass, after the first exposure sample.
      else if(name==='contact')after.push(()=>geo.setAttribute(src.attribute,attr(field)));
      else if(name==='wallFloorGap'&&preset===sheltered)geo.setAttribute(src.attribute.replace(/Irradiance$/,'WallFloor'),attr(field));
      else geo.setAttribute(name==='irradiance'?src.attribute:name,attr(field,name==='leafBreeze'));
    }
    if(fade){
      const final=geo.attributes.color;
      geo.setAttribute('color',attr(fade));
      after.push(()=>geo.setAttribute('color',final));
    }
    for(const group of groups)geo.addGroup(...group);
    return geo;
  });
  function read(o){
    let obj;
    if(o.kind==='Group')obj=new T.Group();
    else if(o.kind==='Object3D')obj=new T.Object3D();
    else if(o.kind==='SpotLight'){
      obj=new T.SpotLight(new T.Color(...o.color),o.power,o.distance,o.angle,o.penumbra,o.decay);
      if(o.cast){
        const [side,radius]=o.shadow;
        obj.shadow.mapSize.set(side,side);
        Object.assign(obj.shadow.camera,{near:.12,far:o.distance});
        Object.assign(obj.shadow,{bias:-.00005,normalBias:.012,radius,intensity:.9,autoUpdate:false,needsUpdate:false});
      }
    }else if(o.kind==='Sprite'){
      obj=new T.Sprite(materials[o.material]);
      obj.center.fromArray(o.center);
    }else if(o.kind==='PointLight')obj=new T.PointLight(new T.Color(...o.color),o.power,o.distance,o.decay);
    else {
      const geo=geometry[o.geometry],m=Array.isArray(o.material)?o.material.map(i=>materials[i]):materials[o.material];
      if(o.instances){
        const matrix=attr(o.instances,true);
        obj=new T.InstancedMesh(geo,m,matrix.count);
        obj.instanceMatrix=matrix;
        obj.count=o.count;
        if(geo.attributes.leafBreeze){
          // A grass rosette contains 16 blades arranged in drawing order.
          // Shorten the index range without removing whole plant instances.
          const density=()=>{
            const blades=Math.round(16*(G.quality.foliageDensity??1));
            geo.setDrawRange(0,3*Math.round(geo.index.count/48*blades));
          };
          obj.raycast=()=>{};
          obj.computeBoundingSphere();
          obj.boundingSphere.radius+=.30;
          density();
          obj.onBeforeRender=density;
        }
        if(o.tints)obj.instanceColor=attr(o.tints,true);
      }else obj=new T.Mesh(geo,m);
    }
    if(obj.isMesh&&src.materials[o.material].maps.map<=-4)G.monitors.registerScreen(obj);
    if(o.probeMaterial!==undefined){
      const finish=obj.material;
      obj.material=materials[o.probeMaterial];
      after.push(()=>{obj.material=finish;});
    }
    // Decorative geometry can receive light without blocking sprite probes.
    if(o.decorative)obj.raycast=()=>{};
    obj.name=o.name;
    obj.position.fromArray(o.pos);
    obj.quaternion.fromArray(o.rot);
    obj.scale.fromArray(o.scale);
    obj.visible=o.visible;
    obj.castShadow=o.cast;
    obj.receiveShadow=o.receive;
    obj.frustumCulled=o.cull;
    obj.renderOrder=o.order;
    for(const child of o.children){
      const target=read(child);
      if(child.late&&!o.late)after.push(()=>obj.add(target));
      else obj.add(target);
    }
    for(const [i,child] of o.children.entries())if(child.kind==='SpotLight'){
      obj.children[i].target=obj.children[child.target];
    }
    return obj;
  }
  const [root,horizon,detail]=src.tree.map(read);
  const update=data.monitors?terminalAnimation(G,data.monitors,textures,blocks,horizon,clock):()=>{};
  return {root,horizon,update,completeRoom(){
    for(const apply of afterRoom)apply();
    afterRoom.length=0;
  },finish(){for(const apply of after)apply();if(detail)G.scene.add(detail);after.length=0;}};
}
export function createDistrict(api,pack,variant) {
  const rural=pack.climate==='alpine';
  const edition=districtEdition(pack,variant);
  const desert=pack.editions&&pack.climate==='sandstone';
  const data=pack.editions?{...pack,...pack.editions[edition]}:pack;
  let graph,weatherUpdate;
  const loft=data.climate==='loft';
  const {terrain,graphics}=data;
  const oasis=!pack.editions&&data.climate==='sandstone'&&pack.variants[0].id==='defusal';
  const facility=!desert&&!oasis&&variant==='defusal';
  const port=data.climate==='terminal';
  const canyon=!desert&&!oasis&&data.climate==='sandstone';
  const clay=data.climate==='clay',rail=data.climate==='rail';
  const overcast=data.climate==='overcast';
  const light=canyon?canyonLight:overcast?millLight:facilityLight;
  const preset=rail?freight:oasis?ochre:clay?ceramic:loft?studio:rural?sheltered:desert?dune:port?terminal:canyon?sand:overcast?mill:facility?alloy:mineral;
  return {
    climate:facility&&!clay?undefined:data.climate,splitClimb:canyon,navHeight:loft||facility||desert||rural&&variant==='hostage'?1.8:1.5,
    configure(){
      if(rail||clay)return (rail?yard:village).configure(api,data);
      if(loft)return snowy.configure(api,data);
      if(rural)return alpine.configure(api,data);
      if(desert||oasis)return arid.configure(api,data);
      if(port)return waterfront.configure(api,data);
      if(facility||canyon)return light.configure(api,data);
      const [sun,zenith,horizon,away,fog]=data.colors;
      api.Mn.dir.set(...data.sun).normalize().normalize();
      api.Mn.color.setRGB(...sun);
      api.Mn.intensity=graphics.initial.sun;
      api.en.zenith.setRGB(...zenith);
      api.en.horizon.setRGB(...horizon);
      api.en.horizonAway.setRGB(...away);
      api.en.fog.setRGB(...fog);
      api.H6=afternoon;
      skySource.directSun=true;
      skySource.gain=1;
      for(const preset of Object.values(api.Pr))preset.rain=0;
    },
    async level(G){
      api.matchPerformance(G);
      if(port)G.monitors=createMonitors(G,data.monitors);
      graph=sceneGraph(G,data,await districtBlocks(pack,edition),preset);
      if(oasis&&variant==='standard')graph.root.remove(graph.root.children[data.teamDetail]);
      G.scene.add(graph.root);
      const makeTerrain=oasis?createOasisTerrain:loft?createLoftTerrain:rural?createRuralTerrain:desert?createDesertTerrain:port?createQuayTerrain:canyon?createCanyonTerrain:
        facility?createFactoryTerrain:createMissionTerrain;
      const level=makeTerrain(G,terrain,graph.root);
      if(rural){
        level.heightMist=!!data.weather.mist;
        alpine.installWeather(G,data,level);
        graph.completeRoom();
      }
      if(port){
        level.lighting=installShadows(G,graph.root);
        level.shedLights=level.lighting.lamps;
      }
      if(loft)weatherUpdate=snowy.installWeather(G,data,level);
      if(loft||facility||desert)level.lightBlocked=surfaceLight(G,graph.root);
      // The lowest playable storey can be below the legacy fallback plane.
      if(facility)level.rescueY=data.world.min[1]-6;
      if(rail||clay){
        weatherUpdate=(rail?yard:village).installWeather(G,data,level);
      }else if(facility||canyon){
        const update=level.update,lights=light.startLights(G,data.lamps,graph.root);
        if(canyon)level.shedLights=lights.lamps;
        level.update=function(dt){update?.call(this,dt);lights(dt);};
      }
      if(level.solo)level.robots=robotAtlas(data.robots);
      Object.assign(G.render.tune,graphics.initial.tune);
      G.visual?.post?.quality(G.quality);
      G.render.post.wet=graphics.initial.wet;
      if(!port)G.mats.uniforms.wet.value=graphics.initial.wet;
      else if(G.params.wet===undefined){
        const r=graphics.materials.find(m=>preset.finishes[m.program][3].includes('uSlWet'));
        if(r)G.mats.uniforms.wet.value=r.uniforms[preset.finishes[r.program][3].indexOf('uSlWet')][1];
      }
      if(desert||oasis)arid.installWeather(G,data,level);
      return level;
    },
    backdrop(G){
      if(port)G.rng.fork();
      G.scene.add(graph.horizon);
      return {stub:false,root:graph.horizon,skyline:graph.horizon,update:graph.update};
    },
    ground(G){
      if(port)return waterfront.terminalGround(G,data.weather);
      return {stub:false,wetnessAt:()=>0,isPuddle:()=>false,
        surfaceAt:(x,z)=>G.level.groundSurfaceAt(x,z),
        update(dt){G.render.post.wet=G.mats.uniforms.wet.value=0;weatherUpdate?.(dt);}};
    },
    installRounds(G,config){
      if(loft)return installLoftRounds(G,config,terrain,variant,api);
      if(rural)return installRuralRounds(G,config,terrain,variant,api);
      if(oasis)return installOasisRounds(G,config,terrain,variant);
      if(desert)return installDesertRounds(G,config,terrain);
      if(port)return installQuayRounds(G,config,terrain,variant,api);
      if(facility)return installFactoryRounds(G,config,terrain);
      if(!canyon)return installMissionRounds(G,config,terrain,variant,api);
    },
    finish(G){
      graph.finish();
      Object.assign(G.render.tune,graphics.final.tune);
      G.visual?.post?.quality(G.quality);
      if(preset===alloy)G.render.tune.bloom=graphics.final.tune.bloom;
      G.render.post.saturation=(rural&&variant==='remaster'||oasis&&variant==='standard')?data.soloSaturation:graphics.final.saturation;
      if(desert||oasis)arid.finish(G);
      G.renderer.shadowMap.needsUpdate=true;
      G.render.sun.shadow.needsUpdate=true;
    }
  };
}
