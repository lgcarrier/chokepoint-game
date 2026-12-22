
// All positions are in game metres. Facing is the cosine of the view angle.
const FlashbangExposure = (() => {
  const radius = 1500 * .0254;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  const impairmentThreshold = .08;

  function curve(distance, facing) {
    const range = smooth(clamp(1 - distance / radius));
    const angle = smooth(clamp((facing + 1) / 2));
    const alpha = range * (.12 + .88 * angle);
    return {alpha, hold: (4 / 1.5) * alpha * alpha, fade: 12 * alpha};
  }

  function sample(source, eye, forward, lineOfSight) {
    const dx = source.x - eye.x, dy = source.y - eye.y, dz = source.z - eye.z;
    const distance = Math.hypot(dx, dy, dz);
    if (distance >= radius || (distance > .0001 && !lineOfSight(source, eye))) return null;
    const dot = forward.x * dx + forward.y * dy + forward.z * dz;
    return curve(distance, distance > .0001 ? dot / distance : 1);
  }

  function impairedDuration(exposure) {
    if (!exposure || exposure.alpha <= impairmentThreshold) return 0;
    return exposure.hold + exposure.fade * (1 - impairmentThreshold / exposure.alpha);
  }

  // Each detonation keeps its own expiry. Taking the brightest remaining
  // envelope avoids splicing the peak of one flash to the tail of another.
  function envelope() {
    const active = [];
    function strength(entry, now) {
      if (now <= entry.heldUntil) return entry.alpha;
      return entry.alpha * clamp((entry.ends - now) / entry.fade);
    }
    function strongest(now) {
      let best = null, peak = 0;
      for (let i = active.length - 1; i >= 0; i--) {
        const entry = active[i];
        if (entry.ends <= now) {
          active.splice(i, 1);
          continue;
        }
        const alpha = strength(entry, now);
        if (alpha > peak) { best = entry; peak = alpha; }
      }
      return best;
    }
    return {
      add(exposure, now) {
        if (!exposure || exposure.alpha <= 0 || exposure.hold + exposure.fade <= 0) return false;
        const entry = {...exposure, heldUntil: now + exposure.hold, ends: now + exposure.hold + exposure.fade};
        active.push(entry);
        return strongest(now) === entry;
      },
      opacity(now) {
        const entry = strongest(now);
        return entry ? strength(entry, now) : 0;
      },
      dominant(now) {
        const entry = strongest(now);
        if (!entry) return null;
        const hold = Math.max(0, entry.heldUntil - now);
        return {alpha: strength(entry, now), hold, fade: Math.min(entry.fade, entry.ends - now)};
      },
      reset() { active.length = 0; },
    };
  }

  return {radius, curve, sample, impairedDuration, impairmentThreshold, envelope};
})();
if (typeof window !== 'undefined') window.FlashbangExposure = FlashbangExposure;

// Snapshot local visibility from the canister. Only the short-lived flash
// contribution uses these shadows; the map's sun and shadow quality are independent.
function createFlashbangWorld({THREE: T, scene, renderer, camera, quality}) {
  const reach = 16, pulseSeconds = .15, wispSeconds = .52, cubeSize = 128;
  const root = new T.Group();
  root.name = 'Flashbang light and sediment';
  root.userData.flashbangIgnore = true;
  scene.add(root);
  const capture = new T.Scene();
  capture.background = new T.Color(0xffffff); // Packed far depth in empty cube texels.
  const cubeCamera = new T.CubeCamera(.018, reach, null);
  const hidden = new T.MeshBasicMaterial({visible:false});
  const white = new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  white.needsUpdate = true;
  const sourcePosition = {value:new T.Vector3()};
  const vertex = `
    varying vec3 flashWorld;
    varying vec2 flashUV;
    uniform mat3 uvTransform;
    void main() {
      vec4 local = vec4(position, 1.);
      #ifdef USE_INSTANCING
        local = instanceMatrix * local;
      #endif
      flashWorld = (modelMatrix * local).xyz;
      flashUV = (uvTransform * vec3(uv, 1.)).xy;
      gl_Position = projectionMatrix * (modelViewMatrix * local);
    }`;
  const common = `
    #include <packing>
    varying vec3 flashWorld;
    varying vec2 flashUV;
    uniform vec3 origin;
    uniform sampler2D surfaceMap;
    uniform float cutout;
    const float reach = ${reach.toFixed(1)};
  `;
  const depthFragment = common + `
    void main() {
      if (cutout > 0. && texture2D(surfaceMap, flashUV).a < cutout) discard;
      gl_FragColor = packDepthToRGBA(clamp(length(flashWorld-origin)/reach, 0., 1.));
    }`;
  const lightFragment = common + `
    uniform samplerCube visibilityCube;
    uniform vec3 albedo;
    uniform float energy;
    float litAt(vec3 query, float depth) {
      return step(depth, unpackRGBAToDepth(textureCube(visibilityCube, query)) * reach);
    }
    void main() {
      vec3 ray = flashWorld-origin;
      float d = length(ray);
      if (d >= reach) discard;
      vec4 paint = texture2D(surfaceMap, flashUV);
      if (paint.a < cutout) discard;
      vec3 dir = ray / max(.0001,d);
      vec3 normal = normalize(cross(dFdx(flashWorld), dFdy(flashWorld)));
      float cosine = dot(normal, -dir);
      if (cosine <= 0.) discard;
      // Normal bias keeps a grazing receiver from occluding itself. The offset
      // stays small even at shallow angles so thin closed doors remain opaque.
      vec3 query = ray + normal * (.012 + .007*d);
      float depth = length(query) - .012;
      vec3 axis = abs(dir.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
      vec3 right = normalize(cross(dir, axis)), up = cross(right, dir);
      float footprint = .72 * d / ${cubeSize.toFixed(1)};
      vec3 a = (right+up)*footprint, b = (right-up)*footprint;
      float visible = .25*(litAt(query+a,depth)+litAt(query-a,depth)+litAt(query+b,depth)+litAt(query-b,depth));
      if (visible <= 0.) discard;
      float falloff = pow(1. - d*d/(reach*reach), 2.) / (1. + d*d);
      vec3 reflectance = max(vec3(.045), paint.rgb * albedo);
      gl_FragColor = vec4(reflectance * vec3(1., .984, .95) * energy * cosine * falloff * visible, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const depthMaterials = new Map();
  const transform = new T.Matrix3();
  function materialFor(material, slot) {
    if (!material?.visible || material.depthWrite === false || material.transmission > 0 ||
        (material.transparent && !(material.alphaTest > 0))) return hidden;
    const cache = slot ? slot.materials : depthMaterials;
    // Solid occluders share a single depth shader regardless of their paint.
    const key = slot || material.alphaTest > 0 ? material : null;
    if (!cache.has(key)) {
      const map = (key && material.map) || white;
      if (map.matrixAutoUpdate) map.updateMatrix();
      const uniforms = {
        origin: slot ? slot.origin : sourcePosition,
        surfaceMap:{value:map}, uvTransform:{value:map.matrix || transform},
        cutout:{value:material.alphaTest || 0}
      };
      if (slot) Object.assign(uniforms, {
        visibilityCube:{value:slot.target.texture},
        albedo:{value:material.color || new T.Color(0xffffff)}, energy:slot.energy
      });
      const m = new T.ShaderMaterial({uniforms, vertexShader:vertex,
        fragmentShader:slot ? lightFragment : depthFragment,
        side:slot ? material.side : T.DoubleSide, toneMapped:!!slot,
        transparent:!!slot, blending:slot ? T.AdditiveBlending : T.NoBlending,
        // Light only the actual camera-depth surface. A door removed or hidden
        // after capture cannot leave a luminous copy in front of the next wall.
        depthTest:true, depthWrite:!slot, depthFunc:slot ? T.EqualDepth : T.LessEqualDepth
      });
      if (slot) m.forceSinglePass = true;
      cache.set(key,m);
    }
    return cache.get(key);
  }

  // One draw casts all character shapes regardless of camera visibility/style.
  const maxActors = 64, partsPerActor = 7;
  const bodyGeometry = new T.SphereGeometry(1, 10, 8);
  const bodyBase = new T.MeshBasicMaterial();
  const bodies = new T.InstancedMesh(bodyGeometry,materialFor(bodyBase,null),maxActors*partsPerActor);
  bodies.frustumCulled = false;
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const part = new T.Object3D();
  function poseBodies(actors, pos) {
    let count=0;
    for (const actor of actors || []) {
      const foot=actor.position;
      if (!foot || actor.alive === false || actor.rescued || actor.health <= 0 ||
          count >= maxActors || pos.distanceToSquared(foot) > (reach+2)**2) continue;
      const crouch = Math.max(0, Math.min(1, actor.crouchBlend ?? (actor.crouching ? 1 : 0)));
      const yaw = actor.yaw || 0, co=Math.cos(yaw), si=Math.sin(yaw);
      function limb(index,x,y,z,w,h,d,tilt=0) {
        part.position.set(foot.x+co*x+si*z,foot.y+y,foot.z-si*x+co*z);
        part.rotation.set(tilt,yaw,0,'YXZ');
        part.scale.set(w,h,d);
        part.updateMatrix();
        bodies.setMatrixAt(count*partsPerActor+index,part.matrix);
      }
      limb(0,0,1.13-.44*crouch,.09*crouch,.245,.39,.16,.17*crouch);
      limb(1,0,1.61-.59*crouch,.11*crouch,.138,.155,.14);
      limb(6,0,.84-.31*crouch,0,.203,.159,.146);
      for (let i=0;i<2;i++) {
        const sign=i?1:-1;
        limb(2+i,sign*.225,1.12-.45*crouch,.075,.084,.255,.09,-.24);
        limb(4+i,sign*.117,.44-.16*crouch,-.026+.07*crouch,.117,.44-.15*crouch,.13,-.35*crouch);
      }
      count++;
    }
    bodies.count=count*partsPerActor;
    bodies.instanceMatrix.needsUpdate=true;
    return count;
  }

  function makeSpriteTexture(wisp) {
    const size=64, pixels=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1;
      const r=Math.hypot(u,v);
      let alpha;
      if(wisp){
        const puff=(cx,cy,s)=>Math.max(0,1-((u-cx)**2+(v-cy)**2)/(s*s))**2;
        alpha=(.55*puff(-.23,-.15,.49)+.65*puff(.13,.04,.55)+.37*puff(.33,.31,.35)+.43*puff(-.14,.32,.38));
      }else{
        alpha=Math.exp(-r*r*58)+.43*Math.exp(-r*r*11)+.07*Math.max(0,1-r)**2;
      }
      const i=(y*size+x)*4;
      pixels[i]=pixels[i+1]=pixels[i+2]=255;
      pixels[i+3]=Math.round(255*Math.min(1,alpha));
    }
    const texture=new T.DataTexture(pixels,size,size);
    texture.minFilter=texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  const coreMap=makeSpriteTexture(false), wispMap=makeSpriteTexture(true);
  function sprite(map,wisp) {
    const mat=new T.SpriteMaterial({map,color:wisp?0xa59f97:0xfffcf1,
      transparent:true,depthWrite:false,depthTest:true,
      blending:wisp?T.NormalBlending:T.AdditiveBlending,toneMapped:false});
    const object=new T.Sprite(mat);
    object.renderOrder=wisp?4:5;
    root.add(object);
    object.visible=false;
    return object;
  }
  function makeLightSlot(){
    const group=new T.Group();
    root.add(group);
    return {group,materials:new Map(), mirrors:new WeakMap(), origin:{value:new T.Vector3()},
      energy:{value:0}, start:-Infinity,core:sprite(coreMap,false),
      target:new T.WebGLCubeRenderTarget(cubeSize,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})};
  }
  function makeWisp(){return {start:-Infinity,origin:new T.Vector3(),sprite:sprite(wispMap,true)};}
  const slots=[makeLightSlot(),makeLightSlot()],wisps=[makeWisp(),makeWisp()];
  const depthMirrors=new WeakMap(), bound=new T.Box3(), lightBounds=new T.Sphere();
  function mirror(source,slot) {
    const cache=slot ? slot.mirrors : depthMirrors;
    let m=cache.get(source);
    const oldMaterial=source.material;
    if (!m || m.userData.sourceMaterial !== oldMaterial) {
      const material=Array.isArray(oldMaterial) ? oldMaterial.map(mat=>materialFor(mat,slot)) : materialFor(oldMaterial,slot);
      if(material===hidden || (Array.isArray(material)&&material.every(mat=>mat===hidden)))return null;
      m=source.isInstancedMesh ? new T.InstancedMesh(source.geometry,material,0) : new T.Mesh(source.geometry,material);
      m.userData.sourceMaterial=oldMaterial;
      m.matrixAutoUpdate=false; m.matrixWorldAutoUpdate=false;
      m.matrixWorld=source.matrixWorld;
      if(slot)m.renderOrder=-2;
      cache.set(source,m);
    }
    m.geometry=source.geometry;
    if(source.isInstancedMesh) {
      m.instanceMatrix=source.instanceMatrix;m.count=source.count;
      m.boundingSphere=source.boundingSphere;
    }
    return m;
  }
  function gather(node,slot,warmSamples) {
    if(!node.visible || node.isCamera || node.userData.flashbangActor || node.userData.flashbangIgnore) return;
    if(node.isMesh && !node.isSkinnedMesh && !node.isBatchedMesh && node.layers.isEnabled(0) && node.geometry?.attributes?.position){
      const bounded=node.isInstancedMesh ? node : node.geometry;
      if(!bounded.boundingBox) bounded.computeBoundingBox();
      if(warmSamples) {
        // Prime the real surface material objects, and exercise one actual
        // geometry per vertex layout. Large maps can share these layouts
        // across thousands of placements.
        const surface=Array.isArray(node.material)?node.material[0]:node.material;
        const material=materialFor(surface,slots[0]);
        if(material!==hidden){
          materialFor(surface,slots[1]);
          const attrs=node.geometry.attributes;
          const layout=[node.isInstancedMesh||false,material.side,!!surface.map,
            attrs.position.array?.constructor.name,attrs.position.isInterleavedBufferAttribute||false,
            attrs.uv?.array?.constructor.name,attrs.uv?.isInterleavedBufferAttribute||false].join('/');
          if(!warmSamples.has(layout))warmSamples.set(layout,node);
        }
      }
      if(slot && bound.copy(bounded.boundingBox).applyMatrix4(node.matrixWorld).intersectsSphere(lightBounds)){
        const obstacle=mirror(node,null);
        if(obstacle){
          capture.add(obstacle);
          const receiver=mirror(node,slot);
          if(receiver)slot.group.add(receiver);
        }
      }
    }
    for(const child of node.children)gather(child,slot,warmSamples);
  }
  function snapshot(slot,pos) {
    sourcePosition.value.copy(pos);
    cubeCamera.position.copy(pos);cubeCamera.renderTarget=slot.target;
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const shadowUpdate=renderer.shadowMap.needsUpdate,autoClear=renderer.autoClear;
    const xr=renderer.xr.enabled,scissor=renderer.getScissorTest();
    try{
      renderer.autoClear=true;renderer.setScissorTest(false);
      cubeCamera.update(renderer,capture);
    }finally{
      renderer.setRenderTarget(target,face,mip);renderer.setScissorTest(scissor);
      renderer.autoClear=autoClear;renderer.shadowMap.needsUpdate=shadowUpdate;renderer.xr.enabled=xr;
    }
  }

  let warmed=false,disposed=false,bursts=0,captureMs=0,peakCaptureMs=0,actors=0,casters=0;
  function clear(slot) {
    slot.group.clear();
    slot.energy.value=0;slot.group.visible=slot.core.visible=false;
    slot.start=-Infinity;
  }
  function reset(){
    for(const slot of slots)clear(slot);
    for(const wisp of wisps){wisp.start=-Infinity;wisp.sprite.visible=false;}
  }
  function update(now){
    for(const slot of slots){
      if(slot.start===-Infinity)continue;
      const t=Math.max(0,now-slot.start);
      if(t>=pulseSeconds){clear(slot);continue;}
      const pulse=Math.max(0,1-t/pulseSeconds);
      slot.energy.value=68*pulse*pulse;
      slot.group.visible=slot.core.visible=pulse>0;
      slot.core.material.opacity=pulse;
      slot.core.scale.setScalar(.77+.25*(1-pulse));
    }
    for(const wisp of wisps){
      if(wisp.start===-Infinity)continue;
      const age=Math.max(0,now-wisp.start);
      if(age>=wispSeconds){wisp.start=-Infinity;wisp.sprite.visible=false;continue;}
      const sediment=age/wispSeconds;
      wisp.sprite.visible=true;
      wisp.sprite.material.opacity=.29*(1-sediment)*Math.min(1,age/.05);
      wisp.sprite.position.copy(wisp.origin);
      wisp.sprite.position.y+=.06+.30*sediment;
      wisp.sprite.position.x+=.13*sediment;
      wisp.sprite.scale.setScalar(.29+.57*sediment);
    }
  }
  function burst(position,characters,now) {
    if(disposed)return;
    let slot=slots.find(entry=>now-entry.start>=pulseSeconds);
    if(!slot){slot=makeLightSlot();slots.push(slot);}
    clear(slot);
    const start=performance.now();
    slot.origin.value.copy(position);
    const pos=slot.origin.value;
    lightBounds.set(pos,reach);
    scene.updateMatrixWorld();
    try{
      gather(scene,slot);
      casters=capture.children.length;
      actors=poseBodies(characters,pos);
      if(actors)capture.add(bodies);
      snapshot(slot,pos);
    }finally{capture.clear();}
    captureMs=performance.now()-start;
    peakCaptureMs=Math.max(peakCaptureMs,captureMs);bursts++;
    slot.core.position.copy(pos);
    let wisp=wisps.find(entry=>now-entry.start>=wispSeconds);
    if(!wisp){wisp=makeWisp();wisps.push(wisp);}
    wisp.sprite.material.rotation=(bursts*2.4)%(2*Math.PI);
    wisp.origin.copy(pos);wisp.start=now;
    slot.start=now;update(now);
  }
  // Compile the regular and instanced cube/receiver variants, and upload all
  // targets and sprite textures during loading. This never renders the level.
  function prewarm(){
    if(warmed||disposed)return;
    const warmScene=new T.Scene(),warmCam=new T.PerspectiveCamera(65,1,.01,5);
    warmScene.fog=scene.fog;warmScene.environment=scene.environment;
    warmCam.position.z=2;
    const warmTarget=new T.WebGLRenderTarget(8,8,quality?{type:T.HalfFloatType,samples:quality.msaa|0}:{});
    const geo=new T.BoxGeometry(.35,.35,.35);
    const box=new T.Mesh(geo,materialFor(bodyBase,null));
    const inst=new T.InstancedMesh(geo,box.material,1);
    const twoSided=new T.MeshBasicMaterial({side:T.DoubleSide});
    inst.setMatrixAt(0,new T.Matrix4().makeTranslation(.4,0,0));
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const shadowUpdate=renderer.shadowMap.needsUpdate;
    const autoShadow=renderer.shadowMap.autoUpdate;
    try{
      // Prime local bounds (including static instance batches) once at load.
      // Burst-time broad phase still uses current transforms for moving doors.
      const samples=new Map();
      gather(scene,null,samples);
      // Match the host draw's light/program inventory and framebuffer format.
      // Isolated light copies only provide shader keys for this loading draw.
      const hostLights=new T.Group();
      warmScene.add(hostLights);
      scene.traverseVisible(node=>{
        if(node.isLight && node.layers.test(camera.layers))hostLights.add(node.clone(false));
      });
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
      for(const slot of slots){
        box.material=inst.material=materialFor(bodyBase,null);
        capture.add(box,inst);
        for(const source of samples.values())capture.add(mirror(source,null));
        snapshot(slot,new T.Vector3(0,0,1));capture.clear();
        const core=new T.Sprite(slot.core.material),wisp=new T.Sprite(wisps[0].sprite.material);
        box.material=inst.material=materialFor(bodyBase,slot);
        warmScene.add(box,inst,core,wisp);
        const receivers=[];
        for(const source of samples.values()){
          const receiver=mirror(source,slot);
          receiver.frustumCulled=false;
          warmScene.add(receiver);receivers.push(receiver);
        }
        renderer.setRenderTarget(warmTarget);
        renderer.clear();renderer.render(warmScene,warmCam);
        // Three keys shader variants by target color space, side, instancing
        // and the host scene's light inventory, including for ShaderMaterial.
        hostLights.visible=false;
        for(const surface of [bodyBase,twoSided]){
          box.material=inst.material=materialFor(surface,slot);
          renderer.setRenderTarget(warmTarget);renderer.compile(warmScene,camera,scene);
          renderer.setRenderTarget(null);renderer.compile(warmScene,camera,scene);
        }
        hostLights.visible=true;
        for(const receiver of receivers)receiver.frustumCulled=true;
        warmScene.remove(box,inst,core,wisp,...receivers);
      }
      warmed=true;
    }finally{
      capture.clear();warmScene.clear();renderer.setRenderTarget(target,face,mip);
      renderer.shadowMap.autoUpdate=autoShadow;renderer.shadowMap.needsUpdate=shadowUpdate;
      warmTarget.dispose();geo.dispose();inst.dispose();twoSided.dispose();
    }
  }
  function diagnostics(){return {warmed,bursts,actors,casters,captureMs,peakCaptureMs,
    activePulses:slots.filter(s=>s.group.visible).length,activeWisps:wisps.filter(w=>w.sprite.visible).length,
    lightSlots:slots.length,wispSlots:wisps.length,cubeSize,reach,pulseSeconds,wispSeconds};}
  function dispose(){
    if(disposed)return;
    disposed=true;reset();root.removeFromParent();
    for(const slot of slots){
      slot.target.dispose();slot.core.material.dispose();
      for(const m of slot.materials.values())m.dispose();
    }
    for(const wisp of wisps)wisp.sprite.material.dispose();
    for(const m of depthMaterials.values())m.dispose();
    bodies.dispose();bodyBase.dispose();bodyGeometry.dispose();hidden.dispose();white.dispose();coreMap.dispose();wispMap.dispose();
  }
  reset();
  return {burst,update,reset,dispose,diagnostics,prewarm};
}
if(typeof window!=='undefined')window.createFlashbangWorld=createFlashbangWorld;

export { FlashbangExposure };
