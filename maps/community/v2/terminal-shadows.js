// The filter is engine-owned. The only per-light constants in its source
// are finite, formatted camera parameters derived from the scene graph.
function installFilter(T, shadowLights) {
  for (const light of shadowLights) {
    const { near, far } = light.shadow.camera;
    if (
      ![near, far, light.angle].every(Number.isFinite) ||
      near <= 0 ||
      far <= near ||
      light.angle <= 0 ||
      light.angle >= Math.PI / 2
    )
      throw new Error('Invalid shadow projection');
  }
  const shadowProfiles = shadowLights
    .map((light, index) => {
      light.shadow.radius = -(index + 1);
      return `if(shadowRadius<-${(index + 0.5).toFixed(1)}){nearZ=${light.shadow.camera.near.toFixed(6)};farZ=${light.shadow.camera.far.toFixed(6)};tanHalfFov=${Math.tan(light.angle).toFixed(8)};emitterRadius=${light.intensity > 100 ? '0.50' : '0.35'};}`;
    })
    .join('\n');
  const disk = Array.from({ length: 12 }, (_, n) => {
    const r = Math.sqrt((n + 0.5) / 12),
      angle = n * 2.39996323;
    return `vec2(${(Math.cos(angle) * r).toFixed(7)},${(Math.sin(angle) * r).toFixed(7)})`;
  }).join(',');
  // Linearized blocker depth gives the broad fixtures a distance-dependent
  // penumbra. Close contacts retain bilinear PCF; the sun path stays unchanged.
  const shadowChunk = T.ShaderChunk.shadowmap_pars_fragment;
  if (!shadowChunk.includes('CP_LOCAL_CONTACT')) {
    const signature = /float getShadow\([^)]*\)\s*\{/;
    if (!signature.test(shadowChunk)) throw new Error('Local contact-shadow shader anchor is missing');
    T.ShaderChunk.shadowmap_pars_fragment = shadowChunk.replace(
      signature,
      (match) =>
        match +
        `
      // CP_LOCAL_CONTACT: negative radius indexes a fixed fixture profile.
      if(shadowRadius<0.0){
        vec3 q=shadowCoord.xyz/shadowCoord.w;
        if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0||q.z>1.0)return 1.0;
        vec2 texel=1.0/shadowMapSize;vec3 dx=dFdx(q),dy=dFdy(q);
        float det=dx.x*dy.y-dx.y*dy.x;vec2 dz=vec2(0.0);
        if(abs(det)>1e-12)dz=vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;
        dz=clamp(dz,vec2(-.2),vec2(.2));
        float z=q.z+shadowBias-dot(abs(dz),texel)*.35;
        float nearZ=.12,farZ=22.0,tanHalfFov=1.87,emitterRadius=.5;
        ${shadowProfiles}
        float receiverDistance=max(shadowCoord.w,nearZ+.001),uvPerMetre=1.0/(2.0*tanHalfFov*receiverDistance);
        vec2 searchRadius=max(texel*1.25,vec2(.20*uvPerMetre));
        const vec2 searchDisk[4]=vec2[4](vec2(0.0),vec2(.8660254,0.0),vec2(-.4330127,.75),vec2(-.4330127,-.75));
        float blockers=0.0,blockerDistance=0.0;
        for(int sampleIndex=0;sampleIndex<4;sampleIndex++){
          vec2 offset=searchDisk[sampleIndex]*searchRadius;
          float depth=unpackRGBAToDepth(texture2D(shadowMap,q.xy+offset));
          if(depth<z+dot(offset,dz)-.00001){
            blockerDistance+=nearZ*farZ/max(.00001,farZ-depth*(farZ-nearZ));blockers+=1.0;
          }
        }
        float penumbra=0.0;
        if(blockers>.5){blockerDistance/=blockers;penumbra=clamp(emitterRadius*(receiverDistance-blockerDistance)/max(blockerDistance,.01),0.0,.18)*uvPerMetre;}
        if(blockers<.5||penumbra<max(texel.x,texel.y)*1.25){
          // The no-blocker path still checks bilinear centre visibility. A thin
          // chair leg between sparse search probes must retain its contact.
          vec2 p=q.xy*shadowMapSize-.5,f=fract(p),uv=(floor(p)+.5)*texel;
          vec2 a=uv-q.xy,b=a+vec2(texel.x,0.0),c=a+vec2(0.0,texel.y),d=a+texel;
          float aa=step(z+dot(a,dz),unpackRGBAToDepth(texture2D(shadowMap,q.xy+a)));
          float bb=step(z+dot(b,dz),unpackRGBAToDepth(texture2D(shadowMap,q.xy+b)));
          float cc=step(z+dot(c,dz),unpackRGBAToDepth(texture2D(shadowMap,q.xy+c)));
          float dd=step(z+dot(d,dz),unpackRGBAToDepth(texture2D(shadowMap,q.xy+d)));
          return mix(1.0,mix(mix(aa,bb,f.x),mix(cc,dd,f.x),f.y),shadowIntensity);
        }
        const vec2 filterDisk[12]=vec2[12](${disk});float lit=0.0;
        for(int sampleIndex=0;sampleIndex<12;sampleIndex++){
          vec2 offset=filterDisk[sampleIndex]*penumbra;
          lit+=step(z+dot(offset,dz),unpackRGBAToDepth(texture2D(shadowMap,q.xy+offset)));
        }
        return mix(1.0,lit/12.0,shadowIntensity);
      }
    `,
    );
  }
}
export function installShadows(G, root) {
  const T = G.THREE,
    lamps = [],
    shadowLights = [],
    environmentCasters = new Set(),
    movers = [];
  root.traverse((object) => {
    if (object.isLight) {
      lamps.push(object);
      if (object.isSpotLight && object.castShadow) shadowLights.push(object);
    }
    if (object.isMesh && object.castShadow) environmentCasters.add(object);
    if (object.userData?.shadowMover === true) movers.push(object);
  });
  const stats = {
    directLights: lamps.length,
    shadowLights: shadowLights.length,
    shadowBakes: 0,
    shadowBakeMs: 0,
    shadowPassDrawCalls: 0,
    shadowMaps: shadowLights.map((l) => l.shadow.mapSize.x),
    shadowFilter: 'area PCF: 4 blocker + 4 contact / 12 penumbra taps',
    shadowMapRefreshes: 0,
    shadowIgnoredChanges: 0,
  };
  if (!shadowLights.length) return { lamps, stats };
  installFilter(T, shadowLights);
  const movingOccluders = [];
  // A transparent panel that contains no caster cannot invalidate a light.
  for (const object of movers) {
    let casts = false;
    object.traverse((child) => {
      if (environmentCasters.has(child)) casts = true;
    });
    if (casts)
      movingOccluders.push({
        object,
        id: object.name,
        seen: false,
        visible: false,
        matrix: new Float64Array(16),
        bounds: new T.Box3(),
      });
  }
  const shadowCache = shadowLights.map((light, index) => ({
    light,
    list: [light],
    dirty: true,
    updatedAt: -Infinity,
    frustum: null,
    stats: {
      index,
      position: light.position.toArray(),
      refreshes: 0,
      invalidations: 0,
      lastMs: 0,
      lastDrawCalls: 0,
      occluders: [],
    },
  }));
  stats.shadowPerLight = shadowCache.map((entry) => entry.stats);
  const newBounds = new T.Box3(),
    affectedBounds = new T.Box3();
  // Three keeps its render state alive through onAfterRender. Baking from a
  // pre-pass outside renderer.render fails on later door invalidation. Update
  // after the main-camera pass instead; the refreshed map is used next frame.
  const previousAfterRender = G.scene.onAfterRender;
  G.scene.onAfterRender = function (renderer, scene, camera) {
    previousAfterRender?.call(this, renderer, scene, camera);
    if (camera !== G.camera) return;
    for (const entry of shadowCache)
      if (!entry.frustum) {
        entry.light.shadow.updateMatrices(entry.light);
        entry.frustum = entry.light.shadow.getFrustum();
      }
    for (const record of movingOccluders) {
      const object = record.object,
        elements = object.matrixWorld.elements,
        visible = object.visible;
      let changed = !record.seen || visible !== record.visible;
      for (let n = 0; n < 16 && !changed; n++) changed = elements[n] !== record.matrix[n];
      if (!changed) continue;
      newBounds.setFromObject(object).expandByScalar(0.12);
      affectedBounds.makeEmpty();
      if (record.seen && record.visible) affectedBounds.union(record.bounds);
      if (visible) affectedBounds.union(newBounds);
      let relevant = false;
      for (const entry of shadowCache) {
        if (!affectedBounds.isEmpty() && entry.frustum.intersectsBox(affectedBounds)) {
          entry.dirty = true;
          relevant = true;
          if (record.seen) entry.stats.invalidations++;
          if (!entry.stats.occluders.includes(record.id)) entry.stats.occluders.push(record.id);
        }
      }
      if (record.seen && !relevant) stats.shadowIgnoredChanges++;
      record.bounds.copy(newBounds);
      record.matrix.set(elements);
      record.visible = visible;
      record.seen = true;
    }
    // Preserve dirty state while throttled. A caster leaving a frustum still
    // clears its old shadow; unrelated maps retain their already valid content.
    const now = performance.now(),
      due = shadowCache.filter((entry) => entry.dirty && now - entry.updatedAt >= 125);
    if (!due.length) return;
    const disabled = [],
      before = renderer.info.render.calls,
      begin = performance.now(),
      pending = renderer.shadowMap.needsUpdate;
    // Cache environmental contacts only. Actors retain their normal sun shadows
    // and never leave a frozen silhouette in a local map after they move away.
    scene.traverse((o) => {
      if ((o.isMesh || o.isLine || o.isPoints) && o.castShadow && !environmentCasters.has(o)) {
        disabled.push(o);
        o.castShadow = false;
      }
    });
    try {
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      for (const entry of due) {
        const drawStart = renderer.info.render.calls,
          timeStart = performance.now();
        entry.light.shadow.needsUpdate = true;
        renderer.shadowMap.needsUpdate = true;
        renderer.shadowMap.render(entry.list, scene, camera);
        entry.dirty = false;
        entry.updatedAt = performance.now();
        entry.stats.refreshes++;
        stats.shadowMapRefreshes++;
        entry.stats.lastMs = Math.round((entry.updatedAt - timeStart) * 100) / 100;
        entry.stats.lastDrawCalls = renderer.info.render.calls - drawStart;
      }
      stats.shadowBakes++;
      stats.shadowBakeMs = Math.round((performance.now() - begin) * 100) / 100;
      stats.shadowPassDrawCalls = renderer.info.render.calls - before;
    } finally {
      for (const o of disabled) o.castShadow = true;
      renderer.shadowMap.needsUpdate = pending;
    }
  };

  return { lamps, stats };
}
