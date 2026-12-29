
/* Preserve the light inventory and every nonzero lighting contribution while
 * avoiding BRDF evaluation for finite-range lights that contribute exactly 0.
 * Install before the level is compiled. The A/B switch is for paused profiling;
 * it invalidates shader programs, so compilation/settling is not benchmark time.
 */
function matchPerformance(i) {
  if (i.matchPerformance) return i.matchPerformance;
  const chunks = i.THREE.ShaderChunk;
  const original = chunks.lights_fragment_begin;
  const marker = 'MATCH_ZERO_LIGHT_GUARD';
  const directCall = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  if (original.includes(marker)) throw new Error('Chokepoint direct-light guard installed twice');
  let optimized = original;
  for (const [family, next] of [['POINT', 'SPOT'], ['SPOT', 'DIR']]) {
    const start = optimized.indexOf('#if ( NUM_' + family + '_LIGHTS > 0 ) && defined( RE_Direct )');
    const end = optimized.indexOf('#if ( NUM_' + next + '_LIGHTS > 0 ) && defined( RE_Direct )', start);
    if (start < 0 || end <= start) throw new Error('Missing ' + family + ' light shader section');
    const section = optimized.slice(start, end);
    if (section.split(directCall).length !== 2) throw new Error('Unexpected ' + family + ' direct-light call count');
    // Three already defines visible from the attenuated RGB value. The shadow
    // path uses that same predicate. Keep all shadow/map/attenuation work and
    // guard only the BRDF's accumulation into reflectedLight: a zero light adds
    // zero diffuse/specular energy. Do not change directional or indirect light.
    const guarded = section.replace(directCall,
      '// ' + marker + '_' + family + '\n\t\tif ( directLight.visible ) {\n\t\t\t' + directCall + '\n\t\t}');
    optimized = optimized.slice(0, start) + guarded + optimized.slice(end);
  }

  const registered = new WeakSet();
  const materialRevisions = new WeakMap();
  const diagnostics = {
    version: 1,
    enabled: String(i.params?.directlightguard ?? '1') !== '0',
    guardedFamilies: ['point', 'spot'],
    changedLightCounts: false,
    changedQuality: false,
    programRevision: 0,
    registeredMaterials: 0,
    invalidatedMaterials: 0
  };
  function register(material) {
    if (!material) return;
    if (registered.has(material)) {
      // A cached bank material may have been absent from the scene during an
      // A/B switch. Invalidate it on reuse before its old program can render.
      if (materialRevisions.get(material) !== diagnostics.programRevision) {
        material.needsUpdate = true;
        materialRevisions.set(material, diagnostics.programRevision);
      }
      return;
    }
    registered.add(material);
    // Preserve material/lighting-specific cache keys and hooks. Including the
    // mode prevents Three from reusing the other A/B branch's compiled program.
    const previous = material.customProgramCacheKey;
    material.customProgramCacheKey = function () {
      return previous.call(this) + '|cp-zero-light-' + Number(diagnostics.enabled);
    };
    material.needsUpdate = true;
    materialRevisions.set(material, diagnostics.programRevision);
    diagnostics.registeredMaterials++;
  }
  function registerScene(invalidate) {
    const seen = new Set();
    i.scene.traverse(object => {
      for (const material of object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : []) {
        if (seen.has(material)) continue;
        seen.add(material); register(material);
      }
    });
    if (invalidate) diagnostics.invalidatedMaterials = seen.size;
  }
  // Original material-bank objects may be created after initial compilation
  // (for example an enemy or a weapon). Register them when requested, without
  // altering their textures, uniforms, shader hooks, identity, or return value.
  const getMaterial = i.mats.get;
  i.mats.get = function (...args) {
    const material = getMaterial.apply(this, args); register(material); return material;
  };
  chunks.lights_fragment_begin = diagnostics.enabled ? optimized : original;
  registerScene(false);
  const api = {
    diagnostics,
    setEnabled(enabled) {
      enabled = !!enabled;
      if (enabled === diagnostics.enabled) return diagnostics;
      diagnostics.enabled = enabled;
      diagnostics.programRevision++;
      chunks.lights_fragment_begin = enabled ? optimized : original;
      registerScene(true);
      return diagnostics;
    },
    // Can be checked before rendering: exactly two guards and unchanged
    // directional/indirect sections are required, independently of frame rate.
    verify() {
      const source = chunks.lights_fragment_begin;
      const suffix = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
      return {
        enabled: diagnostics.enabled,
        guards: source.split(marker).length - 1,
        expectedGuards: diagnostics.enabled ? 2 : 0,
        directionalAndIndirectUnchanged: source.slice(source.indexOf(suffix)) === original.slice(original.indexOf(suffix))
      };
    }
  };
  i.matchPerformance = api;
  return api;
}

// Resource residency is separate from shader compilation. Three's compileAsync
// does not upload the hidden decal atlas, dormant skinning textures, or the
// vertex buffers of invisible pools. Draw the already-created objects once
// during loading, before the game loop starts. No effects or actors are spawned.
let matchWarmupSerial = 0;
// Depth programs differ from ordinary material programs. Hidden pooled actors
// and double-sided panels otherwise compile their shadow variants on first
// contact with a light. Warm those variants in tiny temporary shadow targets;
// the real cached shadow textures and cameras are retained unchanged.
function matchPrewarmShadows(renderer,scene,camera,lights){
  if(!lights.length)return {lights:0,temporaryTargets:0};
  const records=lights.map(light=>{
    const s=light.shadow;
    return {light,shadow:s,map:s.map,mapPass:s.mapPass,mapSize:s.mapSize.clone(),camera:s.camera,matrix:s.matrix.clone(),frustum:s.getFrustum?.().clone(),autoUpdate:s.autoUpdate,needsUpdate:s.needsUpdate};
  });
  const pending=renderer.shadowMap.needsUpdate,auto=renderer.shadowMap.autoUpdate;
  let disposed=0;
  try{
    for(const r of records){const s=r.shadow;s.map=null;s.mapPass=null;s.mapSize.set(8,8);s.camera=r.camera.clone();s.autoUpdate=false;s.needsUpdate=true;}
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    // Enter through the renderer so Three establishes its current render state,
    // lights and clipping context before compiling depth/skinning programs.
    renderer.render(scene,camera);
  }finally{
    for(const r of records){
      const s=r.shadow;
      for(const target of new Set([s.map,s.mapPass]))if(target&&target!==r.map&&target!==r.mapPass){target.dispose();disposed++;}
      s.map=r.map;s.mapPass=r.mapPass;s.mapSize.copy(r.mapSize);s.camera=r.camera;s.matrix.copy(r.matrix);s.autoUpdate=r.autoUpdate;s.needsUpdate=r.needsUpdate;
      if(r.frustum)s.getFrustum().copy(r.frustum);
    }
    renderer.shadowMap.needsUpdate=pending;renderer.shadowMap.autoUpdate=auto;
  }
  return {lights:lights.length,temporaryTargets:disposed};
}
async function matchPrewarm(i) {
  const api = i.matchPerformance || matchPerformance(i);
  if (api.warmup?.complete) return api.warmup;
  if (String(i.params?.prewarm ?? '1') === '0') return api.warmup = { complete: false, skipped: true, reason: 'prewarm=0 diagnostic baseline' };
  if (i.game && !['title', 'boot', 'loading'].includes(i.game.state)) {
    throw new Error('Chokepoint resource warmup must run before Deploy');
  }
  const T = i.THREE, renderer = i.renderer, scene = i.scene;
  const started = performance.now(), objects = [], materials = new Set(), textures = new Set(), skeletons = new Set();
  const diagnostics = api.warmup = {
    complete: false, meshes: 0, texturesInitialized: 0, skeletonTexturesCreated: 0,
    fxTextures: [], before: { ...renderer.info.memory }, after: null,
    restored: false, elapsedMs: 0, gameplayUpdates: 0, interiorEnvironmentDrawn: false,
    offscreenSize: [8, 8], samples: i.quality.msaa | 0
  };
  // Three allocates UUIDs with Math.random. Use a private stream only inside
  // synchronous resource-construction/upload blocks; restore the native stream
  // before yielding. Neither the gameplay RNG nor cosmetic RNG is advanced.
  let uuidState = (0x51a17e00 + ++matchWarmupSerial) >>> 0;
  function resourceWork(work) {
    const random = Math.random;
    Math.random = () => {
      uuidState = (Math.imul(uuidState, 1664525) + 1013904223) >>> 0;
      return uuidState / 4294967296;
    };
    try { return work(); } finally { Math.random = random; }
  }
  function collectTexture(value) {
    if (Array.isArray(value)) { value.forEach(collectTexture); return; }
    if (value?.isTexture && !value.isRenderTargetTexture && !value.isDepthTexture && value.image) textures.add(value);
  }
  function resident(texture) { return !!renderer.properties.get(texture).__webglTexture; }
  scene.traverse(object => {
    let effectiveVisible = true;
    for (let parent = object; parent; parent = parent.parent) effectiveVisible &&= parent.visible;
    objects.push({ object, visible: object.visible, effectiveVisible, frustumCulled: object.frustumCulled,
      before: object.onBeforeRender, after: object.onAfterRender, beforeShadow:object.onBeforeShadow, afterShadow:object.onAfterShadow, matrix: object.matrix.clone(),
      world: object.matrixWorld.clone(), matrixWorldNeedsUpdate: object.matrixWorldNeedsUpdate,
      bind: object.bindMatrix?.clone(), bindInverse: object.bindMatrixInverse?.clone() });
    if (object.isSkinnedMesh && object.skeleton) skeletons.add(object.skeleton);
    if (object.isMesh || object.isLine || object.isPoints) diagnostics.meshes++;
    for (const material of object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : []) materials.add(material);
  });
  const materialCallbacks = [];
  for (const material of materials) {
    materialCallbacks.push([material, material.onBeforeRender]);
    Object.values(material).forEach(collectTexture);
    for (const uniform of Object.values(material.uniforms || {})) collectTexture(uniform.value);
    if (material.name === 'fx_decals' || material.name === 'fx_lit' || material.name === 'fx_add') {
      const unique = new Set();
      for (const value of [...Object.values(material), ...Object.values(material.uniforms || {}).map(u => u.value)]) {
        if (value?.isTexture && !unique.has(value)) {
          unique.add(value); diagnostics.fxTextures.push({ material: material.name, texture: value.name || value.uuid,
            before: resident(value), after: false, reference: value });
        }
      }
    }
  }
  const saved = {
    target: renderer.getRenderTarget(), face: renderer.getActiveCubeFace(), mip: renderer.getActiveMipmapLevel(),
    viewport: renderer.getViewport(new T.Vector4()), scissor: renderer.getScissor(new T.Vector4()),
    scissorTest: renderer.getScissorTest(), autoClear: renderer.autoClear,
    shadowAuto: renderer.shadowMap.autoUpdate, shadowNeeds: renderer.shadowMap.needsUpdate,
    xr: renderer.xr.enabled, environment: scene.environment
  };
  const noCallback = () => {};
  const skeletonMatrices = new Map([...skeletons].map(skeleton => [skeleton, skeleton.boneMatrices.slice()]));
  const owned = resourceWork(() => ({
    target: new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter,
      magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, samples: i.quality.msaa | 0 }),
    cameras: [i.camera, i.render.viewCamera].filter(Boolean).map(camera => camera.clone())
  }));
  let fence = null;
  const gl = renderer.getContext();
  try {
    for (const record of objects) {
      const object = record.object;
      // Keep the exact light inventory. Hidden ancestors of pooled meshes may
      // be revealed for the warm draw, but must not reveal additional lights.
      object.visible = object.isLight ? record.effectiveVisible : true;
      object.frustumCulled = false;
      object.onBeforeRender = object.onAfterRender = noCallback;
      object.onBeforeShadow = object.onAfterShadow = noCallback;
    }
    for (const [material] of materialCallbacks) material.onBeforeRender = noCallback;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;
    renderer.xr.enabled = false;
    renderer.autoClear = true;
    resourceWork(() => {
      for (const skeleton of skeletons) {
        if (!skeleton.boneTexture) { skeleton.computeBoneTexture(); diagnostics.skeletonTexturesCreated++; }
        collectTexture(skeleton.boneTexture);
      }
      for (const texture of textures) {
        if (!resident(texture)) { renderer.initTexture(texture); diagnostics.texturesInitialized++; }
      }
      // The first soft particle requests the scene depth copy. Allocate it
      // before a live render so no shot can switch the active framebuffer.
      if (i.fx && i.render.advanced) {
        const color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
        try { diagnostics.particleDepth = !!i.render.depthTexture; }
        finally { renderer.setClearColor(color, alpha); }
      }
      renderer.setRenderTarget(owned.target);
      renderer.setViewport(0, 0, 8, 8);
      renderer.setScissorTest(false);
      for (const camera of owned.cameras) renderer.render(scene, camera);
      // The runtime switches the viewmodel to the interior probe at a room
      // boundary. compile() alone does not exercise that environment/material
      // binding. Draw the existing view-camera clone with both probes while
      // loading; intensity is only a scalar uniform and needs no alternate draw.
      if (i.render.interiorEnv && i.render.viewCamera) {
        scene.environment = i.render.interiorEnv;
        try {
          renderer.render(scene, owned.cameras[owned.cameras.length - 1]);
          diagnostics.interiorEnvironmentDrawn = true;
        } finally { scene.environment = saved.environment; }
      }
      diagnostics.shadowVariants=matchPrewarmShadows(renderer,scene,owned.cameras[0],objects.filter(r=>r.object.isLight&&r.object.castShadow&&r.effectiveVisible).map(r=>r.object));
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    });
    if (!fence) throw new Error('Could not fence the Chokepoint resource warmup');
    const deadline = performance.now() + 10000;
    for (;;) {
      const status = gl.clientWaitSync(fence, 0, 0);
      if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) break;
      if (status === gl.WAIT_FAILED || performance.now() > deadline) throw new Error('Chokepoint resource warmup did not finish');
      await new Promise(resolve => setTimeout(resolve, 4));
    }
    diagnostics.complete = true;
  } finally {
    if (fence) gl.deleteSync(fence);
    for (const record of objects) {
      const object = record.object;
      object.visible = record.visible; object.frustumCulled = record.frustumCulled;
      object.onBeforeRender = record.before; object.onAfterRender = record.after;
      object.onBeforeShadow = record.beforeShadow; object.onAfterShadow = record.afterShadow;
      object.matrix.copy(record.matrix); object.matrixWorld.copy(record.world); object.matrixWorldNeedsUpdate = record.matrixWorldNeedsUpdate;
      if (record.bind) object.bindMatrix.copy(record.bind);
      if (record.bindInverse) object.bindMatrixInverse.copy(record.bindInverse);
    }
    for (const [skeleton, values] of skeletonMatrices) skeleton.boneMatrices.set(values);
    for (const [material, callback] of materialCallbacks) material.onBeforeRender = callback;
    renderer.shadowMap.autoUpdate = saved.shadowAuto;
    renderer.shadowMap.needsUpdate = saved.shadowNeeds;
    renderer.xr.enabled = saved.xr; renderer.autoClear = saved.autoClear;
    scene.environment = saved.environment;
    renderer.setRenderTarget(saved.target, saved.face, saved.mip);
    renderer.setViewport(saved.viewport); renderer.setScissor(saved.scissor); renderer.setScissorTest(saved.scissorTest);
    owned.target.dispose();
    for (const entry of diagnostics.fxTextures) { entry.after = resident(entry.reference); delete entry.reference; }
    diagnostics.after = { ...renderer.info.memory };
    diagnostics.restored = objects.every(record => record.object.visible === record.visible &&
      record.object.frustumCulled === record.frustumCulled && record.object.onBeforeRender === record.before && record.object.onAfterRender === record.after && record.object.onBeforeShadow === record.beforeShadow && record.object.onAfterShadow === record.afterShadow);
    diagnostics.elapsedMs = Math.round((performance.now() - started) * 100) / 100;
  }
  return diagnostics;
}

export { matchPerformance, matchPrewarm };

// Three's setPixelRatio calls setSize internally. Avoid writing both canvas
// dimensions twice, or at all when only the offscreen render targets resize.
export function resizeDrawingBuffer(renderer, size, width, height, ratio) {
  renderer.getSize(size);
  if (size.x !== width || size.y !== height || renderer.getPixelRatio() !== ratio)
    renderer.setDrawingBufferSize(width, height, ratio);
}

const windowMs = 10000, stallMs = 100;
const rounded = value => Math.round(value * 100) / 100;

// Keep up to 10 s of actual, unclamped frame intervals. Pauses and background
// tabs break the chain. All storage and sampling are opt-in. Sort only at UI
// refresh time, never on the per-frame path.
export function frameWindow() {
  const capacity = 4096;
  const gaps = new Float64Array(capacity), updates = new Float64Array(capacity);
  const renders = new Float64Array(capacity), bots = new Float64Array(capacity);
  const scratch = new Float64Array(capacity);
  let count = 0, cursor = 0, previous;
  function sample(start, update, render, bot) {
    const gap = start - previous;
    previous = start;
    if (!(gap > 0)) return;
    gaps[cursor] = gap;
    updates[cursor] = update;
    renders[cursor] = render;
    bots[cursor] = bot ?? NaN;
    cursor = (cursor + 1) % capacity;
    count = Math.min(count + 1, capacity);
  }
  function summary() {
    if (!count) return null;
    let n = 0, elapsed = 0, update = 0, render = 0, bot = 0, botFrames = 0, stalls = 0;
    while (n < count && elapsed < windowMs) {
      const i = (cursor + capacity - 1 - n) % capacity;
      scratch[n++] = gaps[i];
      elapsed += gaps[i];
      if (gaps[i] >= stallMs) stalls++;
      update += updates[i];
      render += renders[i];
      if (bots[i] >= 0) { bot += bots[i]; botFrames++; }
    }
    scratch.subarray(0, n).sort();
    return {
      frames: n, elapsedMs: rounded(elapsed), fps: rounded(1000 * n / elapsed),
      frameP95Ms: rounded(scratch[Math.ceil(n * .95) - 1]),
      frameP99Ms: rounded(scratch[Math.ceil(n * .99) - 1]), stalls,
      meanUpdateMs: rounded(update / n), meanRenderMs: rounded(render / n),
      meanBotMs: botFrames ? rounded(bot / botFrames) : null,
    };
  }
  return { sample, summary, suspend() { previous = undefined; } };
}

// Settings-only, local to this game tab. No persistent preference, URL switch,
// raw input, machine identifiers, user map data or external collection.
export function installPerformanceMeter(game, menu) {
  const toggle = menu.querySelector('#s-performance');
  const save = menu.querySelector('#s-performance-save');
  const note = menu.querySelector('#s-performance-note');
  const text = (en, fr) => window.CZMapLanguage?.language === 'fr' ? fr : en;
  let readings, meter, latest, refreshAt;
  function costs(stats) {
    const bot = stats.meanBotMs === null ? '' : ' · ' + text('Bots ', 'IA ') + stats.meanBotMs.toFixed(1);
    return [
      text('Update ', 'Màj ') + stats.meanUpdateMs.toFixed(1) + bot + ' ms',
      text('Render ', 'Rendu ') + stats.meanRenderMs.toFixed(1) + ' ms · ' + text('Stalls ', 'Blocages ') + stats.stalls,
    ];
  }
  function labels() {
    menu.querySelector('#l-performance').textContent = text('Performance monitor', 'Suivi des performances');
    toggle.setAttribute('aria-pressed', String(!!readings));
    toggle.querySelector('span').textContent = readings ? text('On', 'Activé') : text('Off', 'Désactivé');
    save.textContent = text('Save local report', 'Enregistrer le rapport');
    save.hidden = !latest;
    note.hidden = !readings;
    note.textContent = (latest ? costs(latest).join(' · ') + '. ' : '') +
      text('Last 10 s of play. Stalls last at least 100 ms. CPU update time includes bots. The report stays on this device.',
        '10 dernières secondes de jeu. Un blocage dure au moins 100 ms. Le temps CPU de mise à jour inclut l’IA. Le rapport reste sur cet appareil.');
  }
  function capture() {
    const stats = readings.summary();
    if (!stats) return;
    const { res, scale, effectiveScale } = game.render.stats();
    const canvas = game.renderer.domElement;
    return {
      version: 1, windowMs, stallMs, ...stats, resolution: res, scalePct: Math.round(effectiveScale * 100),
      drawingBuffer: [canvas.width, canvas.height], dynamicScale: scale,
    };
  }
  function sample(start, update, render, bot) {
    readings.sample(start, update, render, bot);
    if (start < refreshAt) return;
    const stats = capture();
    if (!stats) return;
    refreshAt = start + 500;
    const compact = window.innerWidth < 840 || window.innerHeight < 500;
    meter.textContent = [
      Math.round(stats.fps) + text(' FPS · ', ' IPS · ') + stats.resolution.join('×') + ' ' + stats.scalePct + '%',
      'p95 / p99  ' + stats.frameP95Ms.toFixed(1) + ' / ' + stats.frameP99Ms.toFixed(1) + ' ms',
      ...(compact ? [] : costs(stats)),
    ].join('\n');
    meter.hidden = false;
  }
  function suspend() {
    if (!readings) return;
    // Include the last fraction of a second even when pausing between HUD updates.
    latest = capture();
    readings.suspend();
    meter.hidden = true;
    refreshAt = 0;
    labels();
  }
  toggle.onclick = () => {
    if (readings) {
      game.frameMeter = readings = latest = null;
      meter.remove();
      meter = null;
    } else {
      readings = frameWindow();
      meter = document.createElement('div');
      meter.id = 'solo-performance';
      const corner = document.querySelector('.cp-match-corner');
      meter.style.cssText = `
        pointer-events:none; white-space:pre-wrap; width:max-content; max-width:100%;
        margin:.3rem 0 0 auto; padding:5px 8px; background:#0f1214df;
        color:var(--bone); border-left:2px solid var(--signal);
        font:500 clamp(10px,1vw,13px)/1.4 var(--f-mono); font-variant-numeric:tabular-nums;
      `;
      if (!corner) Object.assign(meter.style, {
        position: 'absolute', top: 'calc(10px + var(--sat))', right: 'var(--gr)', zIndex: 25,
      });
      (corner || document.getElementById('ui')).append(meter);
      suspend();
      game.frameMeter = { sample };
    }
    if (!readings) labels();
  };
  save.onclick = () => {
    if (!latest) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(latest, null, 2)], { type: 'application/json' }));
    link.download = 'chokepoint-performance.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  game.events.on('game:state', suspend);
  document.addEventListener('visibilitychange', suspend);
  window.addEventListener('maplanguagechange', labels);
  labels();
}
