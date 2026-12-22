import {surfaceLight} from './surface-light.js';
import {buffers} from './landscape.js';
import {createTerrain, installRounds} from './terrain.js';
import {createWeather} from './weather.js';

// All blocks have been dimensioned and type checked before allocating GPU objects.
function buildScene(G,data,blocks,weather,clock) {
  const T=G.THREE, g=data.graphics, crates=[];
  function attribute([index,size,type,normalized],instanced=false) {
    const values=type==='Uint16Array'?new Uint16Array(blocks[index]):new Float32Array(blocks[index]);
    return instanced ? new T.InstancedBufferAttribute(values,size,normalized) : new T.BufferAttribute(values,size,normalized);
  }
  const shaded=[];
  const geometry=g.geometry.map(({attributes:shape,groups,fade})=>{
    const geo=new T.BufferGeometry();
    for(const [name,spec] of Object.entries(shape)) {
      if(name==='index')geo.setIndex(attribute(spec));
      else geo.setAttribute(name,attribute(spec));
    }
    if(fade){
      shaded.push([geo,geo.attributes.color]);
      geo.setAttribute('color',attribute(fade));
    }
    for(const group of groups)geo.addGroup(...group);
    return geo;
  });
  const textures=g.textures.map(t=>{
    const tex=new T.DataTexture(new Uint8Array(blocks[t.pixels]),t.width,t.height);
    tex.name=t.name;
    if(t.srgb)tex.colorSpace=T.SRGBColorSpace;
    tex.flipY=t.flip;
    tex.wrapS=t.wrap[0]; tex.wrapT=t.wrap[1];
    tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    tex.repeat.fromArray(t.repeat);
    tex.anisotropy=t.af;
    tex.needsUpdate=true;
    return tex;
  });
  const materials=g.materials.map(m=>{
    const mat=m.type==='MeshStandardMaterial'?new T.MeshStandardMaterial():
      m.type==='LineBasicMaterial'?new T.LineBasicMaterial():new T.MeshBasicMaterial();
    mat.name=m.name;
    mat.color.fromArray(m.color);
    if(m.emissive)mat.emissive.fromArray(m.emissive);
    if(m.normal)mat.normalScale.fromArray(m.normal);
    Object.assign(mat,m.props);
    for (const [slot,i] of Object.entries(m.maps))mat[slot]=i===-1 ? G.render.env : textures[i];
    if(m.finish)mat.userData.cpFinish=m.finish;
    weather.apply(mat,m.rain,clock);
    return mat;
  });
  const rain=[],lamps=[];
  function object(row){
    let o;
    if(row.kind==='group'){
      o=new T.Group();
      if(row.crate!==undefined)crates[row.crate]=o;
    }else if(row.kind==='light'){
      o=new T.PointLight(new T.Color(...row.color),row.power,row.distance,row.decay);
      lamps.push(o);
    }else{
      const geo=geometry[row.geometry], mat=materials[row.material];
      if(row.instances){
        const matrices=attribute(row.instances,true);
        o=new T.InstancedMesh(geo,mat,matrices.count);
        o.instanceMatrix=matrices;
        o.count=row.count;
        if(row.tints)o.instanceColor=attribute(row.tints,true);
      }else if(row.kind==='rain'){
        o=new T.LineSegments(geo,mat);
        rain.push(o);
      }else o=new T.Mesh(geo,mat);
    }
    o.name=row.name;
    o.position.fromArray(row.pos);
    o.quaternion.fromArray(row.rot);
    o.scale.fromArray(row.scale);
    o.visible=row.visible;
    o.renderOrder=row.order;
    o.castShadow=row.cast;
    o.receiveShadow=row.receive;
    o.frustumCulled=row.cull;
    for(const child of row.children)o.add(object(child));
    return o;
  }
  const [root,horizon,details]=g.roots.map(object);
  const foliage=G.visual?.foliage;
  if(foliage){
    foliage.foliageMap('crown',textures[g.crown]);
    for(const [kind,location,w,h] of g.plants)
      foliage.plant(kind==='crown'?horizon:root,kind,location,w,h);
  }
  function animate(dt){
    const eye=G.spectator?.active?G.camera.position:G.player?.pos;
    if(!eye)return;
    for(const o of rain){
      o.position.set(eye.x,eye.y-2,eye.z);
      const a=o.geometry.attributes.position, p=a.array;
      for(let j=0;j<p.length;j+=6){
        p[j+1]-=dt*14;
        if(p[j+1]<0)p[j+1]+=18;
        p[j+4]=p[j+1]-.7;
      }
      a.needsUpdate=true;
    }
  }
  return {root,horizon,details,crates,lamps,animate,shaded,extras:g.extras.map(object)};
}

// Apply final direct lighting after the environment probe has been captured.
// The probe retains its softer overcast sky. Shadows use the late sun angle.
function finish(G,f,details) {
  G.scene.add(details);
  const {sun,sunDir,sky,tune}=G.render;
  const dir=new G.THREE.Vector3(...f.sun).normalize();
  const distance=sun.position.distanceTo(sun.target.position);
  sun.position.copy(dir).multiplyScalar(distance).add(sun.target.position);
  sun.color.fromArray(f.color);
  sun.intensity=f.intensity;
  sun.shadow.needsUpdate=true;
  G.renderer.shadowMap.needsUpdate=true;
  sunDir?.copy(dir);
  const u=sky.material.uniforms;
  u.uSunDir.value.copy(dir);
  u.uSunCol.value.fromArray(f.color);
  u.uZen.value.fromArray(f.zenith);
  u.uHor.value.fromArray(f.horizon);
  u.uHorAway.value.fromArray(f.away);
  Object.assign(tune,{volFarHaze:f.haze,lookSat:f.saturation,aoRadius:f.ao[0],aoIntensity:f.ao[1],aoStrength:f.ao[2]});
}

export function createLandscape(api,data) {
  const weather=createWeather(api,data.weather),clock={value:0};
  let scene;
  return {
    climate:'monsoon',
    configure:weather.configure,
    async level(G) {
      api.matchPerformance(G);
      scene=buildScene(G,data,await buffers(data),weather,clock);
      G.scene.add(scene.root);
      const level=createTerrain(G,data.terrain,scene.root,scene.crates);
      weather.setup(G);
      level.visitorSalt=data.visitorSalt;
      level.lightBlocked=surfaceLight(G,scene.root);
      level.shedLights=scene.lamps;
      level.packageAudio={emitters:data.audio};
      level.update=dt=>{clock.value+=dt;weather.update(G,dt);};
      return level;
    },
    backdrop(G){
      G.scene.add(scene.horizon);
      return {stub:false,root:scene.horizon,skyline:scene.horizon,update:scene.animate};
    },
    ground:weather.ground,
    installRounds:(G,config)=>installRounds(G,config,data.terrain),
    finish(G) {
      for(const [geo,color] of scene.shaded)geo.setAttribute('color',color);
      for(const mesh of scene.extras)scene.root.add(mesh);
      finish(G,data.finish,scene.details);
    }
  };
}
