
/* Conservative cache for Chokepoint Hostage's directional sun only. The caller
 * invokes update() immediately before rendering, after gameplay mutations. */
function installMatchRoundShadows(G) {
  const T=G.THREE, renderer=G.renderer, scene=G.scene, sun=G.render?.sun||scene.getObjectByName('sun');
  if(!sun?.isDirectionalLight||!sun.shadow||!renderer?.shadowMap)throw new Error('Chokepoint sun shadow cache requires the directional sun and renderer');
  const shadow=sun.shadow, previousAuto=shadow.autoUpdate;
  const diagnostics={enabled:true,active:false,checks:0,refreshRequests:0,casters:0,dynamicCasters:0,reason:'initial',vsmOptOut:false,lastCheckMs:0,totalCheckMs:0,dynamicCasterNames:[],firstChanged:null,signatureBuilds:0,signatureReuses:0,signatureFrameHits:0};
  let enabled=true,disposed=false,invalid=true,contextGeneration=0,lastConfig=null,prior=new Map(),lastMode=null;
  const stateScratch=[],signatureScratch=[];
  const geometryCache=new WeakMap(),materialCache=new WeakMap(),unknownCache=new WeakMap();
  let signatureFrame=0;
  // Build each shared resource once per traversal. Preserve array identity when
  // its complete immutable snapshot is unchanged, allowing cheap caster checks.
  function signature(cache,resource,write){
    if(!resource)return null;
    let entry=cache.get(resource);
    if(entry?.frame===signatureFrame){diagnostics.signatureFrameHits++;return entry.value;}
    const next=signatureScratch;next.length=0;write(next,resource);diagnostics.signatureBuilds++;
    if(entry&&same(entry.value,next)){entry.frame=signatureFrame;diagnostics.signatureReuses++;return entry.value;}
    entry={frame:signatureFrame,value:next.slice()};cache.set(resource,entry);return entry.value;
  }
  function same(a,b){
    if(!a||a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return false;
    return true;
  }
  const dynamicTexture=t=>t&&(t.isVideoTexture||t.isRenderTargetTexture);
  // Native sl_<set> targets are baked once and retained immutable.
  const immutableNativeBake=m=>!!(m.userData?.sl&&m.userData?.set&&m.map?.isRenderTargetTexture&&!m.map.isVideoTexture&&m.map.name==='sl_'+m.userData.set&&!m.alphaMap);
  function unknown(m){
    if(!m)return false;
    let entry=unknownCache.get(m);
    if(entry?.frame===signatureFrame)return entry.value;
    const value=!!(m.isShaderMaterial||m.isRawShaderMaterial||dynamicTexture(m.displacementMap)||((m.alphaTest>0||m.alphaHash||m.alphaToCoverage)&&((dynamicTexture(m.map)&&!immutableNativeBake(m))||dynamicTexture(m.alphaMap))));
    unknownCache.set(m,{frame:signatureFrame,value});return value;
  }
  const printable=x=>x===undefined?'(undefined)':x===null||['string','number','boolean'].includes(typeof x)?x:`[${x.type||x.constructor?.name||typeof x}:${x.name||x.uuid||''}]`;
  function describeChange(o,old,current){
    if(!old)return {name:o.name||'(unnamed)',type:o.type,index:-1,old:'(new caster)',value:'(present)'};
    const length=Math.max(old.length,current.length);for(let i=0;i<length;i++)if(!Object.is(old[i],current[i]))return {name:o.name||'(unnamed)',type:o.type,index:i,old:printable(old[i]),value:printable(current[i])};
    return old.length!==current.length?{name:o.name||'(unnamed)',type:o.type,index:-2,old:old.length,value:current.length}:null;
  }
  const appendMatrix=(a,m)=>a.push(...m.elements);
  function appendPlanes(a,planes){a.push(planes?.length||0);for(const p of planes||[])a.push(p,p.normal.x,p.normal.y,p.normal.z,p.constant);}
  function texture(a,t){
    a.push(t||null);if(!t)return;
    a.push(t.version,t.source?.version,t.image,t.channel,t.wrapS,t.wrapT,t.flipY,t.mapping,t.matrixAutoUpdate,t.offset?.x,t.offset?.y,t.repeat?.x,t.repeat?.y,t.center?.x,t.center?.y,t.rotation);
    if(t.matrix)appendMatrix3(a,t.matrix);
  }
  function appendMatrix3(a,m){a.push(...m.elements);}
  function material(a,m){
    a.push(m||null);if(!m)return;
    a.push(m.visible,m.side,m.shadowSide,m.opacity,m.transparent,m.alphaTest,m.alphaHash,m.alphaToCoverage,m.clipShadows,m.clipIntersection,m.clipping,m.displacementScale,m.displacementBias,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.wireframe,m.wireframeLinewidth);
    appendPlanes(a,m.clippingPlanes);texture(a,m.map);texture(a,m.alphaMap);texture(a,m.displacementMap);
  }
  function geometry(a,g){
    a.push(g,g?.version,g?.drawRange?.start,g?.drawRange?.count);if(!g)return;
    a.push(g.groups?.length||0);for(const x of g.groups||[])a.push(x.start,x.count,x.materialIndex);
    const attrs=g.attributes||{};let count=0;for(const name in attrs)count++;a.push(count);
    for(const name in attrs){const attr=attrs[name];a.push(name,attr,attr.version,attr.data?.version,attr.count,attr.itemSize,attr.normalized);}
    const index=g.index;a.push(index,index?.version,index?.data?.version,index?.count);
    const morph=g.morphAttributes||{};for(const name in morph){const list=morph[name];a.push(name,list.length);for(const attr of list)a.push(attr,attr.version,attr.data?.version,attr.count);}
  }
  // Three.BatchedMesh.onBeforeShadow delegates to its camera-specific draw
  // list builder; _indirectTexture and _visibilityChanged are renderer
  // scratch state, not scene changes. Snapshot the source instance table and
  // matrix texture instead (matching the bundled BatchedMesh implementation).
  function batchedState(a,o){
    const matrices=o._matricesTexture,instances=o._instanceInfo,geometries=o._geometryInfo;
    a.push(matrices,matrices?.version,matrices?.source?.version,matrices?.image?.data,instances,instances?.length,geometries,geometries?.length,o.perObjectFrustumCulled,o.sortObjects,o.customSort);
    for(const instance of instances||[])a.push(instance?.active,instance?.visible,instance?.geometryIndex);
    for(const g of geometries||[]){
      a.push(g?.active,g?.start,g?.count,g?.vertexStart,g?.vertexCount,g?.indexStart,g?.indexCount,g?.reservedVertexCount,g?.reservedIndexCount);
      const b=g?.boundingBox,s=g?.boundingSphere;a.push(b,b?.min.x,b?.min.y,b?.min.z,b?.max.x,b?.max.y,b?.max.z,s,s?.center.x,s?.center.y,s?.center.z,s?.radius);
    }
  }
  function casterState(o){
    const a=stateScratch;a.length=0;a.push(o,o.castShadow,o.layers.mask,o.frustumCulled,o.customDepthMaterial,o.customDistanceMaterial,o.count,o.instanceMatrix?.version,o.instanceColor?.version);
    appendMatrix(a,o.matrixWorld);a.push(signature(geometryCache,o.geometry,geometry));if(o.isBatchedMesh)batchedState(a,o);
    if(Array.isArray(o.material)){a.push(o.material.length);for(const m of o.material)a.push(signature(materialCache,m,material));}
    else a.push(1,signature(materialCache,o.material,material));
    if(o.morphTargetInfluences)a.push(...o.morphTargetInfluences);
    return a;
  }
  function cameraConfig(){
    const c=shadow.camera,a=[sun,sun.visible,sun.castShadow,sun.layers.mask,shadow,shadow.map,shadow.mapSize.x,shadow.mapSize.y,shadow.bias,shadow.normalBias,shadow.radius,shadow.intensity,renderer.shadowMap.enabled,renderer.shadowMap.type,renderer.localClippingEnabled,G.camera?.layers.mask,contextGeneration,c,c.near,c.far,c.left,c.right,c.top,c.bottom,c.zoom];
    appendMatrix(a,sun.matrixWorld);appendMatrix(a,sun.target.matrixWorld);appendMatrix(a,c.projectionMatrix);appendMatrix(a,c.matrixWorld);appendPlanes(a,renderer.clippingPlanes);return a;
  }
  function request(reason){shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;diagnostics.refreshRequests++;diagnostics.reason=reason;}
  function onContext(){contextGeneration++;invalid=true;}
  renderer.domElement?.addEventListener('webglcontextlost',onContext);
  renderer.domElement?.addEventListener('webglcontextrestored',onContext);
  function setEnabled(value){
    enabled=!!value;diagnostics.enabled=enabled;invalid=true;
    if(G.game?.state==='playing'){shadow.autoUpdate=enabled?false:previousAuto;request(enabled?'enabled':'disabled');}
    else shadow.autoUpdate=previousAuto;return enabled;
  }
  function update(){
    if(disposed)return;diagnostics.checks++;
    if(G.game?.state!=='playing'){diagnostics.active=false;shadow.autoUpdate=previousAuto;invalid=true;prior.clear();lastConfig=null;lastMode=null;return;}
    const vsm=renderer.shadowMap.type===T.VSMShadowMap;diagnostics.vsmOptOut=vsm;
    if(!enabled||vsm){const mode=vsm?'vsm':'disabled';diagnostics.active=false;shadow.autoUpdate=previousAuto;invalid=true;if(lastMode!==mode)request(mode);lastMode=mode;return;}
    lastMode='active';diagnostics.active=true;shadow.autoUpdate=false;signatureFrame++;const started=performance.now();
    // This also updates ancestor visibility-dependent transforms. updateMatrices
    // follows the renderer's directional-shadow camera placement.
    scene.updateMatrixWorld();sun.target.updateWorldMatrix(true,false);shadow.updateMatrices(sun);
    const frustum=shadow.getFrustum();
    const config=cameraConfig(),next=new Map();let dirty=invalid||!same(lastConfig,config),reason=dirty?'sun-or-renderer':'',dynamic=0;
    diagnostics.dynamicCasterNames=[];diagnostics.firstChanged=null;
    const cameraMask=G.camera?.layers.mask??shadow.camera.layers.mask;
    scene.traverseVisible(o=>{
      if(!o.castShadow||!(o.isMesh||o.isLine||o.isPoints)||(o.layers.mask&cameraMask)===0||!o.geometry||!o.material)return;
      // Match the renderer's own per-camera shadow-frustum decision, using
      // the same object bounding sphere and frustumCulled policy.
      let hasMorph=false;for(const name in o.geometry.morphAttributes||{}){hasMorph=true;break;}
      const deforms=o.isSkinnedMesh||!!o.morphTargetInfluences||hasMorph;
      if(o.frustumCulled!==false&&!frustum.intersectsObject(o))return;
      const state=casterState(o),old=prior.get(o),changed=!same(old,state);next.set(o,changed?state.slice():old);
      if(changed){dirty=true;if(!diagnostics.firstChanged)diagnostics.firstChanged=describeChange(o,old,state);if(!reason)reason='caster-changed';}
      const knownBatch=o.isBatchedMesh&&T.BatchedMesh&&o.onBeforeShadow===T.BatchedMesh.prototype.onBeforeShadow&&Array.isArray(o._instanceInfo)&&Array.isArray(o._geometryInfo)&&!!o._matricesTexture;
      const customShadow=o.customDepthMaterial||o.customDistanceMaterial||(o.onBeforeShadow&&o.onBeforeShadow!==T.Object3D.prototype.onBeforeShadow&&!knownBatch)||(o.isBatchedMesh&&!knownBatch);
      const unknownMaterial=Array.isArray(o.material)?o.material.some(unknown):unknown(o.material);
      if(deforms||customShadow||unknownMaterial){dynamic++;if(diagnostics.dynamicCasterNames.length<8)diagnostics.dynamicCasterNames.push({name:o.name||'(unnamed)',type:o.type,deforms:!!deforms,customShadow:!!customShadow,unknownMaterial:!!unknownMaterial});dirty=true;if(!reason)reason='dynamic-caster';}
    });
    // Same-size substitutions have already set dirty when the new caster was
    // absent from prior; size changes detect the remaining add/remove cases.
    if(next.size!==prior.size){dirty=true;if(!reason)reason='caster-added-or-removed';}
    prior=next;lastConfig=config;invalid=false;diagnostics.casters=next.size;diagnostics.dynamicCasters=dynamic;
    if(dirty)request(reason||'invalidated');
    diagnostics.lastCheckMs=performance.now()-started;diagnostics.totalCheckMs+=diagnostics.lastCheckMs;
  }
  function dispose(){if(disposed)return;disposed=true;shadow.autoUpdate=previousAuto;shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;renderer.domElement?.removeEventListener('webglcontextlost',onContext);renderer.domElement?.removeEventListener('webglcontextrestored',onContext);prior.clear();diagnostics.active=false;}
  return {update,setEnabled,dispose,diagnostics};
}

export { installMatchRoundShadows };
