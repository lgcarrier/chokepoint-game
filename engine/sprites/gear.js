import { createOperator } from './operator.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { VintageAssets } from './atlas.js';
import { VintageC4Brick } from './c4.js';
import { createGearPreload, gearCandidates, gearViewKey } from './gear-preload.js';

// The native controller owns the shot, reload, zoom and objective clocks.
// This presentation samples those clocks and shares the same art with drops.
async function installVintageGear(G) {
  const T = G.THREE, weapon = G.weapon;
  const lighting = G.visual?.equipment;
  const operator = await createOperator(G);
  const firearms = Object.keys(CP_WEAPON_DATA.guns);
  const items = new Set([...firearms, ...VintageAssets.equipment, 'c4']);
  const atlases = new Map(), vintageProps = new Map();
  const map = window.__CHOKEPOINT_MAP;
  const defusalObjective = map.mode === 'defusal';
  const viewKey = id => VintageAssets.viewKey(operator.skin,id,operator.team,G.cpEquipment?.ballisticShieldCompanion,
    id === 'ballistic_shield' && G.cpEquipment?.ballisticShieldSuppressed);
  function viewAtlas() {
    const key = viewKey(selected);
    return key ? customViews.get(key) : atlases.get(selected);
  }
  // Offsets on a 384 x 216 HUD. Keep the grip anchored through recoil and reload.
  const paintedRifleOffsets = {
    kz_47:[16,0], kestrel_m4:[24,0], apex_338:[22,0], sentinel_556:[18,0], rafale_556:[16,0],
    kron_552:[12,0], bauer_a77:[20,0], bauer_recon:[14,0], rh_308_auto:[22,0], kron_550_dmr:[20,0], arden_saw249:[28,0]
  };
  const hipOffsets = {
    moretti_twin_40:[0,24], moretti_auto12:[28,18], rh_45_covert:[0,20], moretti_12g:[16,4]
  };
  const paintedRh45CovertOffset = [26,21];
  const diagnostics = {ready:false, fallback:false, errors:[], activeWeapon:null, frame:null, tracer:null, eject:null,
    hudRect:{x:0,y:0,width:0,height:0},
    get operator(){return operator.skin;}, armPixels:0,
    vintage:{registered:false, activeView:null, density:0, sourceFrames:0, totalFrames:0, canvas:[0,0]}};
  const overlay = document.createElement('canvas');
  const lightProbe = new T.Vector3(Infinity, Infinity, Infinity);
  const viewLight = new T.Color();
  overlay.id = 'vintage-weapon';
  overlay.setAttribute('aria-hidden','true');
  G.renderer.domElement.after(overlay);
  const ctx = overlay.getContext('2d');
  const pose = document.createElement('canvas'), poseCtx = pose.getContext('2d');
  let lastFrame, lastSkin, lastAtlas, lastPaint, paintedPixels = 0;
  const scope = document.createElement('div');
  scope.className = 'cp-scope';
  scope.setAttribute('aria-hidden', 'true');
  scope.hidden = true;
  (document.querySelector('#app') || document.body).append(scope);
  let selected = null, generation = 0, idleAge = 0, animation = null, shots = 0;
  let scopeLevel = 0, scopeKind = '', disposed = false;
  let scopeMotion = null;
  let previousAim = 0, lowering = false, shotDuringTransition = false;
  let shotPresentationDuration = null;
  let defuse = null, lastPlantProgress = 0;
  const pendingTracers = [];
  let tracerPose = null, lastSpritePose = null, firingPose = null;
  const subscriptions = [];
  const listen = (name, callback) => subscriptions.push(G.events.on(name, callback));

  const practice = map.mode === 'practice';
  const privateMatch = 'localMatch' in G.params || 'private' in G.params;
  const allowPreload = !privateMatch && !navigator.connection?.saveData &&
    !['playback','bench','inspect','shot'].some(name => name in G.params);
  const preload = createGearPreload({
    limited:navigator.deviceMemory <= 4 || G.quality.name === 'low',
    pinned:() => [viewKey(selected),viewKey('defuse')],
    candidates:() => gearCandidates(G.matchRounds, practice).map(id => ({
      id, key:gearViewKey(VintageAssets, operator, G.matchRounds?.human, id),
    })),
    load:(id,key) => VintageAssets.loadView(T,id,key),
    prefetch:VintageAssets.prefetchView,
    release:VintageAssets.releaseView,
  });
  const customViews = preload.views;
  function refreshGear() {
    if (allowPreload && !disposed && !document.hidden) preload.refresh();
  }
  const gearChanges = new Set(['buy','weaponDropped','weaponPickedUp','death','bombPickedUp','planted']);
  listen('match:roundEvent', event => {
    if (gearChanges.has(event.type)) refreshGear();
  });
  listen('match:takeover', refreshGear);

  async function load(id) {
    if (!items.has(id)) throw Error('Unknown item: ' + id);
    if (atlases.has(id)) return atlases.get(id);
    const atlas = await VintageAssets.loadItem(T, id);
    if (!disposed) atlases.set(id, atlas);
    return atlas;
  }

  async function loadView(id, key = viewKey(id)) {
    return preload.acquire(id,key);
  }
  function prepareDefuse() {
    if (privateMatch) return; // The network camera owns the active kit.
    if (practice || G.level.solo || (defusalObjective && operator.team === 'OPS'))
      loadView('defuse').catch(error => diagnostics.errors.push(error.message));
  }
  listen('operator:changed', () => {
    refreshGear();
    if (selected !== 'ballistic_shield' || !viewKey('ballistic_shield')) animation = null;
    scopeMotion = null;
    previousAim = 0;
    lastPlantProgress = 0;
    const id = selected;
    // A new round or side may have replaced the old operator's firearm.
    // The match selects the new one immediately after setting the uniform.
    if (id && (!G.matchRounds || !firearms.includes(id) || G.matchRounds.human?.inventory.includes(id))) {
      updateWeaponClips();
      const key = viewKey(id);
      (key ? loadView(id,key) : load(id)).then(() => {
        if (selected === id && !disposed) updateWeaponClips();
      }).catch(error => diagnostics.errors.push(error.message));
    }
    prepareDefuse();
  });

  function animate(clip, duration) {
    if (viewAtlas()?.frames[clip]) animation = {clip, duration, age:0};
  }
  listen('game:state', () => {
    if (G.game?.state !== 'playing') { overlay.hidden = true; scope.hidden = true; defuse = null; }
    else refreshGear();
  });
  function scopePose() {
    const target = scopeLevel ? 1 : 0;
    if (!scopeMotion) return target;
    const travel = (G.time.t - scopeMotion.start) / scopeMotion.duration;
    if (travel >= Math.abs(target - scopeMotion.from)) {
      scopeMotion = null;
      return target;
    }
    return scopeMotion.from + Math.sign(target - scopeMotion.from) * travel;
  }
  listen('weapon:scope', event => {
    // Manual zoom plays the entry or exit strip. Forced unscoping reveals
    // a bolt cycle or reload immediately.
    if (!event.manual) scopeMotion = null;
    else if (event.kind === 'sniper' && !!event.level !== !!scopeLevel && viewAtlas()?.frames.lower) {
      const clip = event.level ? 'raise' : 'lower';
      scopeMotion = {from:scopePose(), start:G.time.t, duration:viewAtlas().frameEnds[clip].at(-1)};
    }
    scopeLevel = event.level;
    scopeKind = event.kind || 'sniper';
    scope.dataset.kind = scopeKind;
    scope.dataset.level = String(scopeLevel);
  });
  listen('weapon:fire', () => {
    shots++;
    animation = null;
    shotDuringTransition = !!scopeMotion || (!scopeLevel && weapon.ads > 0 && weapon.ads < 1);
    shotPresentationDuration = scopeLevel && !scopeMotion && scopeKind === 'sniper' && !viewAtlas()?.frames.bolt ? 0 : null;
  });
  let reloadState = '';
  listen('weapon:reload', event => {
    if (event.phase === 'start') reloadState = event.empty ? 'Empty' : selected === 'moretti_twin_40' && weapon.ammo === 1 ? 'LeftEmpty' : '';
    animation = null;
    const artDuration = viewAtlas()?.frameEnds.reload?.at(-1);
    if (!viewAtlas()?.useReloadProgress && !weapon.profile?.reloadShell && event.phase === 'done' && !event.interrupted && artDuration > weapon.profile?.reloadTime) {
      animation = {clip:'reload', duration:artDuration, age:weapon.profile.reloadTime};
    }
    if (weapon.profile?.reloadShell && event.phase === 'done' && !event.interrupted)
      animate('reloadEnd', viewAtlas()?.frameEnds.reloadEnd?.at(-1) ?? .3);
  });
  const aliases = {
    slash1:'attack', midslash1:'attack', slash2:'attack', stab_hit:'stab', stab_miss:'stab',
    ballistic_shield_idle:'raised', shoot:'fire', shoot1:'fire',
    arm:'plant', pressbutton:'plant', drop:'dropped'
  };
  listen('equipment:animation', event => {
    if (event.id !== selected) return;
    const atlas = viewAtlas();
    if (!atlas) return;
    const clip = atlas.frames[event.clip] ? event.clip : library.weapon?.entry.clipAliases[event.clip] || event.clip;
    if (clip === 'idle' || clip === 'raised' || clip === 'hold') animation = null;
    else if (clip === 'release') animate(clip, atlas.frameEnds.release.at(-1));
    else if (clip === 'plant' && atlas?.objectiveOverlay && animation?.clip === 'draw') return;
    else animate(clip, event.duration || (selected === 'ballistic_shield' && atlas?.frameEnds[clip]?.at(-1)) || (clip === 'fire' ? .15 : .36));
  });

  function finishDefuse() {
    if (defuse?.phase === 'full') defuse = {...defuse, phase:'done', elapsed:0};
  }
  listen('equipment:defused', finishDefuse);
  listen('match:roundEvent', event => {
    const rounds = G.matchRounds;
    if (event.type !== 'defused' || event.player !== rounds?.human?.id) return;
    if (defusalObjective && rounds.human?.team === 'OPS' && customViews.has(viewKey('defuse'))) {
      defuse = {prefix:rounds.human.hasDefusalKit ? 'kit' : 'nokit', phase:'done', elapsed:0, fuse:rounds.state.objective.fuse};
    } else finishDefuse();
  });

  function queueTracer(start, end, companion = null) {
    pendingTracers.push({start:start.clone(), end:end.clone(), item:selected,
      weapon:companion || selected, sequence:shots+1, ammo:weapon.ammo});
  }

  function spriteEjectAnchor() {
    if (!lastSpritePose || lastSpritePose.item !== selected || overlay.hidden || !overlay.width || !overlay.height) return null;
    const {frame, split, leftWidth, margin, paintedPistol} = lastSpritePose;
    const hand = selected === 'moretti_twin_40' ? ((paintedPistol ? weapon.ammo : shots) % 2 === 1 ? 'left' : 'right') : null;
    const atlas = viewAtlas();
    const anchor = (hand && frame.ejects?.[hand]) || frame.eject
      || (hand && atlas?.frames?.fire?.[0]?.ejects?.[hand])
      || atlas?.frames?.fire?.[0]?.eject || atlas?.frames?.idle?.[0]?.eject;
    if (!anchor || anchor.length !== 2 || !anchor.every(Number.isFinite)) return null;
    return {pose: lastSpritePose, frame, hand, anchor, split, leftWidth, margin};
  }

  function spriteEjectWorld(out = new T.Vector3()) {
    const info = spriteEjectAnchor();
    if (!info) return out;
    const {pose: p, frame, anchor, split, leftWidth, margin} = info;
    let sx = p.x + anchor[0] * p.w / p.logicalWidth;
    let sy = p.y + anchor[1] * p.h / p.logicalHeight;
    if (split !== null && frame.w > 0 && frame.h > 0) {
      const u = anchor[0] - (frame.ox || 0), v = anchor[1] - (frame.oy || 0);
      sx = split === frame.w || (split > 0 && u < split)
        ? p.dx - margin + u * leftWidth / split
        : p.dx + leftWidth + margin + (u - split) * (p.dw - leftWidth) / (frame.w - split);
      sy = p.dy + v * p.dh / frame.h;
    }
    const camera = G.camera;
    camera.updateMatrixWorld();
    const depth = Math.max(camera.near * 1.6, 0.34 - 0.08 * (p.aimWeight || 0));
    out.set(sx * 2 / overlay.width - 1, 1 - sy * 2 / overlay.height, 0.5)
      .applyMatrix4(camera.projectionMatrixInverse);
    out.multiplyScalar(-depth / out.z).applyMatrix4(camera.matrixWorld);
    diagnostics.eject = {source: 'sprite', frame: diagnostics.frame, weapon: selected, hand: info.hand,
      anchor, hud: [sx, sy], viewport: [overlay.width, overlay.height], world: out.toArray()};
    return out;
  }

  function spriteEjectVelocity(out = new T.Vector3(), random = Math.random) {
    const info = spriteEjectAnchor();
    const side = info?.frame.ejectSide || (info?.hand === 'left' ? -1 : 1);
    const aim = info?.pose.aimWeight || 0;
    const rightSpeed = (2.1 + random() * 1.0) * side;
    const upSpeed = (1.55 - 0.25 * aim) + random() * 0.7;
    const forwardSpeed = -0.25 - random() * 0.35;
    return out.set(rightSpeed, upSpeed, forwardSpeed).applyQuaternion(G.camera.quaternion);
  }

  function syncEjectHooks() {
    if (spriteEjectAnchor()) {
      weapon.visualEjectWorld = spriteEjectWorld;
      weapon.visualEjectVelocity = spriteEjectVelocity;
    } else {
      delete weapon.visualEjectWorld;
      delete weapon.visualEjectVelocity;
    }
  }

  function flushTracers() {
    if (!pendingTracers.length) return;
    const camera = G.camera;
    camera.updateMatrixWorld();
    for (const shot of pendingTracers) {
      const matchingPose = tracerPose?.item === shot.item ? tracerPose : null;
      let source = overlay.hidden ? 'hidden' : 'missing-anchor', hand = null, anchor = null, hud = null;
      const start = shot.start;
      if (overlay.hidden && !scope.hidden) {
        const direction = shot.end.clone().sub(camera.position);
        start.copy(camera.position).addScaledVector(direction.normalize(),camera.near*1.1);
        source = 'scope';
      } else if (matchingPose) {
        const {frame, dx, dy, dw, dh, split, leftWidth, margin, paintedPistol} = matchingPose;
        if (shot.weapon === 'moretti_twin_40') hand = (paintedPistol ? shot.ammo : shot.sequence) % 2 === 1 ? 'left' : 'right';
        anchor = (hand && frame.muzzles?.[hand]) || frame.muzzle;
        if (anchor?.length === 2 && anchor.every(Number.isFinite)) {
          const u = anchor[0] - (frame.ox || 0), v = anchor[1] - (frame.oy || 0);
          let x = dx + u*dw/frame.w;
          if (split !== null) {
            x = split === frame.w || (split > 0 && u < split) ? dx-margin+u*leftWidth/split :
              dx+leftWidth+margin+(u-split)*(dw-leftWidth)/(frame.w-split);
          }
          hud = [x,dy+v*dh/frame.h];
          // Preserve the native muzzle depth where possible. A close impact
          // can precede that depth, so start between the near plane and the hit.
          const muzzleDepth = -start.clone().applyMatrix4(camera.matrixWorldInverse).z;
          const hitDepth = -shot.end.clone().applyMatrix4(camera.matrixWorldInverse).z;
          const depth = Math.max(camera.near*1.05, Math.min(muzzleDepth, hitDepth*.8));
          start.set(hud[0]*2/overlay.width-1, 1-hud[1]*2/overlay.height, .5)
            .applyMatrix4(camera.projectionMatrixInverse);
          start.multiplyScalar(-depth/start.z).applyMatrix4(camera.matrixWorld);
          source = 'sprite';
        }
      }
      diagnostics.tracer = {source, frame:diagnostics.frame, weapon:shot.weapon, hand, anchor, hud,
        viewport:[overlay.width,overlay.height], world:start.toArray(), end:shot.end.toArray()};
      G.fx?.tracer?.(start,shot.end,{includeStart:source === 'sprite', trail:false});
    }
    pendingTracers.length = 0;
  }

  function draw(dt) {
    tracerPose = null;
    const rounds = G.matchRounds, objective = rounds?.state.objective;
    const humanVisible = G.game?.state === 'playing' && G.player.alive && (!rounds ||
      rounds.human?.alive && rounds.state.phase !== 'matchEnd');
    const roundDefusing = objective?.action === 'defuse' && objective.actor === rounds.human?.id && !objective.resolution;
    const defuseElapsed = rounds ? (roundDefusing ? objective.progress : 0) : G.cpEquipment?.practiceDefuseElapsed;
    const defuseKey = viewKey('defuse');
    const defuseAtlas = customViews.get(defuseKey);
    if (!humanVisible || !defuseAtlas) defuse = null;
    else if (roundDefusing || defuseElapsed > 0) {
      const kit = rounds ? rounds.human.hasDefusalKit : G.player.hasDefusalKit;
      defuse = {prefix:kit ? 'kit' : 'nokit', phase:'full', elapsed:defuseElapsed, fuse:objective?.fuse ?? G.cpEquipment?.practiceFuse};
    } else if (defuse?.phase === 'full') {
      defuse = {...defuse, phase:'abort', elapsed:0};
    }
    const showingDefuse = !!defuse;
    const scopeRaise = scopePose();
    const scopeOpacity = Math.max(0, Math.min(1, (scopeRaise - .70) / .30));
    scope.hidden = !humanVisible || showingDefuse || roundDefusing || !scopeOpacity || !!rounds?.modalOpen;
    scope.style.opacity = scopeMotion ? String(scopeOpacity) : '';
    overlay.style.opacity = scopeMotion ? String(1-scopeOpacity) : '';
    const scoped = !scope.hidden && scopeKind !== 'rifle' && scopeRaise === 1;
    let key = showingDefuse ? defuseKey : viewKey(selected);
    // During an outfit change, keep the previous illustration of the same item until its replacement decodes.
    if (key && !customViews.has(key) && customViews.has(diagnostics.view) &&
        diagnostics.view.endsWith('/'+key.split('/').at(-1))) key = diagnostics.view;
    const atlas = key ? customViews.get(key) : atlases.get(selected);
    const baked = !!key && !!atlas;
    const paintedPistol = !!atlas?.paintedPistol;
    scope.toggleAttribute('data-moretti_twin_40-apex_338', baked && selected === 'apex_338');
    scope.toggleAttribute('data-painted-sniper', baked && (selected === 'bauer_recon' || selected === 'rh_308_auto' || selected === 'kron_550_dmr'));
    diagnostics.view = baked ? key : selected;
    diagnostics.objectiveOverlay = null;
    overlay.hidden = !humanVisible || scoped || (!showingDefuse && (!selected || roundDefusing));
    if (overlay.hidden) {
      diagnostics.frame = scoped ? selected + '/scope/' + scopeLevel : null;
      diagnostics.armPixels = 0;
      syncEjectHooks();
      return;
    }
    if (!atlas) { overlay.hidden = true; diagnostics.frame = null; syncEjectHooks(); return; }
    if (!lighting && G.level?.spriteDaylightAt && lightProbe.distanceToSquared(G.camera.position) > .09) {
      lightProbe.copy(G.camera.position);
      // The overlay is already in display space. Apply the scene's linear
      // illumination as a display brightness, keeping menu and HUD colors intact.
      const brightness = viewLight.setScalar(G.level.spriteDaylightAt(lightProbe)).convertLinearToSRGB().r;
      overlay.style.filter = brightness < .999 ? 'brightness('+brightness.toFixed(2)+')' : '';
    }
    const height = Math.max(1, Math.round(G.renderer.domElement.clientHeight * Math.min(devicePixelRatio, 2)));
    const width = Math.round(height * G.camera.aspect);
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width; overlay.height = height;
      lastPaint = null;
    }
    const clips = atlas.frames;
    let clip = 'idle', progress = 0, aimWeight = 0, raising = false, looping = false;
    let objectiveText = '', objectiveLight = null;
    if (showingDefuse) {
      clip = defuse.prefix+'_'+defuse.phase;
      const duration = atlas.frameEnds[clip].at(-1);
      progress = defuse.elapsed / (defuse.phase === 'full' && rounds ? objective.required : duration);
      if (atlas.objectiveOverlay) {
        const done = defuse.phase === 'done';
        objectiveText = VintageAssets.formatC4Timer(defuse.fuse);
        objectiveLight = done ? 'green_100' : G.vintageAssets.c4Light?.();
      }
      if (defuse.phase !== 'full' && (defuse.elapsed += dt) >= duration) defuse = null;
    } else if (selected === 'c4') {
      const releasing = animation?.clip === 'release';
      if (rounds && objective?.carrier !== rounds.human?.id && !releasing) { overlay.hidden = true; diagnostics.frame = null; return; }
      const planting = objective?.action === 'plant' && objective.actor === rounds.human?.id;
      const plantProgress = rounds ? (planting ? objective.progress / objective.required : 0) :
        G.cpEquipment?.state().plantProgress || 0;
      const arming = planting || plantProgress > 0;
      if (atlas.objectiveOverlay) {
        if (!arming && !releasing && lastPlantProgress > .083) {
          const abort = lastPlantProgress < .75 ? 'abortPress' : 'abortDrop';
          animate(abort, atlas.frameEnds[abort].at(-1));
        }
        lastPlantProgress = plantProgress;
        // Allow the first part of the draw while the native plant clock starts.
        const drawing = animation?.clip === 'draw' && plantProgress < 1/12;
        if (arming && !drawing) {
          if (animation?.clip !== 'plant') animation = null;
          clip = 'plant';
          progress = plantProgress;
          const digits = atlas.codeEntry.findLast(([at]) => progress >= at);
          objectiveText = digits?.[1] || '';
          objectiveLight = digits === atlas.codeEntry.at(-1) ? 'red_100' : null;
        } else if (releasing || drawing || animation?.clip.startsWith('abort')) {
          clip = animation.clip;
          progress = animation.age / animation.duration;
        } else looping = true;
      } else if (arming) {
        clip = 'plant';
        progress = plantProgress;
      }
    } else if (G.cpEquipment?.active) {
      const raised = selected === 'ballistic_shield' && G.cpEquipment.ballisticShieldRaised;
      const isGren = selected === 'frag_grenade' || selected === 'stun_grenade' || selected === 'smoke_grenade';
      const holding = isGren && G.cpEquipment.grenadePrimed;
      const spent = isGren && !G.cpEquipment.state().counts[selected];
      clip = animation?.clip || (raised ? 'raised' : holding ? 'hold' : spent && clips.after_throw ? 'after_throw' : 'idle');
      progress = animation ? animation.age/animation.duration : 0;
      looping = baked && !animation && !(spent && clips.after_throw);
    } else {
      const modes = G.cpModes, suppressible = selected === 'kestrel_m4' || selected === 'rh_45_covert';
      const silenced = suppressible && modes?.silenced, suffix = silenced ? 'Suppressed' : '';
      const change = suppressible ? modes?.silencerProgress : null;
      const reload = weapon.reloadProgress, shot = Math.max(0, weapon.secondsSinceShot);
      const cycle = weapon.cpEffectiveProfile?.cycleTime || weapon.profile.cycleTime;
      const delivered = !silenced && !!clips.lower;
      const sniper = delivered && !clips.aim;
      const aim = scopeMotion ? scopeRaise : !sniper && clips['aim'+suffix] ? weapon.ads : 0;
      if (scopeMotion) lowering = !scopeLevel;
      else if (aim !== previousAim) lowering = aim < previousAim;
      previousAim = aim;
      const phase = Math.round(aim * (sniper ? 2 : 3));
      const prefix = delivered ? ['fire','halfFire','almostFire','aimFire'][phase] : aim >= .5 ? 'aimFire' : 'fire';
      const leftShot = (paintedPistol ? weapon.ammo : shots) % 2 === 1;
      const side = selected === 'moretti_twin_40' ? (leftShot ? 'Left' : 'Right') : '';
      const last = weapon.ammo === 0 || (paintedPistol && side === 'Left' && weapon.ammo === 1) ? 'Empty' : '';
      const authoredShot = delivered && phase > 0;
      const variations = (authoredShot || !paintedPistol) && clips[prefix+'3'+suffix] ? 3 : 2;
      const variation = (shots-1) % variations;
      const variant = (prefix === 'fire' || authoredShot) && variation > 0 ? prefix+(variation+1)+suffix : '';
      const specific = side || last ? prefix+side+last+suffix : '';
      const shotClips = paintedPistol
        ? [specific,side && prefix+side+suffix,variant,prefix+suffix]
        : [variant,prefix+side+last+suffix,prefix+side+suffix,prefix+suffix];
      const shotClip = shotClips.find(name => clips[name]) || 'fire';
      const shotDuration = atlas.frameEnds[shotClip]?.at(-1) ??
        atlas.frameEnds['fire'+suffix]?.at(-1) ?? (clips.bolt ? .12 : silenced ? .16 : cycle);
      // A short ADS shot must not restart a longer hip-fire strip after lowering.
      if (delivered && shots) shotPresentationDuration ??= shotDuration;
      const visibleShot = shot < shotDuration && (!delivered || shot < shotPresentationDuration);
      const boltDuration = atlas.frameEnds.bolt?.at(-1) ?? cycle-shotDuration;
      raising = aim > 0 && (aim < 1 || change != null || reload != null) && !!clips['raise'+suffix];
      if (raising) {
        aimWeight = aim;
        if (delivered) {
          // The final firing cel can be a long rest (especially on shotguns).
          // Resume the moving sights as soon as the visible recoil has ended.
          const kick = atlas.frameEnds[shotClip]?.at(-2) ?? shotDuration;
          if (shots && shotDuringTransition && change == null && reload == null && visibleShot && shot < kick) {
            clip = shotClip;
            progress = shot / shotDuration;
            raising = false;
          } else {
            clip = lowering ? 'lower' : 'raise';
            progress = lowering ? 1-aim : aim;
          }
        } else {
          const flash = change == null && reload == null && shot < (silenced ? shotDuration : .035);
          clip = (flash && clips['raiseFire'+suffix] ? 'raiseFire' : 'raise') + suffix;
          progress = aim;
        }
      } else if (change != null) {
        clip = silenced ? 'detach' : 'attach';
        progress = change;
      } else if (reload != null) {
        const special = 'reload'+reloadState+suffix;
        clip = paintedPistol && clips[special] ? special : 'reload'+suffix;
        progress = !atlas.useReloadProgress && atlas.frameEnds[clip] ? weapon.reloadElapsed / atlas.frameEnds[clip].at(-1) : reload;
        if (clips.reloadInsert && weapon.profile.reloadShell) {
          const elapsed = weapon.reloadElapsed, start = weapon.profile.reloadStart;
          if (elapsed < start) { clip = 'reloadStart'; progress = elapsed/start; }
          else { clip = 'reloadInsert'; progress = ((elapsed-start)/weapon.profile.reloadShell)%1; }
        }
      } else if (shots && visibleShot) {
        aimWeight = aim;
        clip = shotClip;
        progress = shot/shotDuration;
      } else if (shots && clips.bolt && shot < shotDuration+boltDuration) {
        clip = 'bolt'; progress = (shot-shotDuration)/boltDuration;
      } else if (animation && !aim) {
        clip = animation.clip; progress = animation.age/animation.duration;
      } else {
        aimWeight = aim;
        clip = (aim >= .5 ? 'aim' : 'idle') + suffix;
        if (paintedPistol && !aim) {
          const empty = weapon.ammo === 0 ? 'Empty' : selected === 'moretti_twin_40' && weapon.ammo === 1 ? 'LeftEmpty' : '';
          if (clips['idle'+empty+suffix]) clip = 'idle'+empty+suffix;
        }
        looping = true;
      }
    }
    const frames = clips[clip] || clips.idle;
    const ends = atlas.frameEnds[clip];
    const index = looping ? (baked && ends ? ends.filter(end => end <= idleAge%ends.at(-1)).length : Math.floor(idleAge*3) % frames.length) :
      raising ? Math.round(progress*(frames.length-1)) :
        ends ? Math.min(frames.length-1, ends.filter(end => end <= progress*ends.at(-1)).length) :
        Math.min(frames.length-1, Math.max(0, Math.floor(progress*frames.length)));
    const f = frames[index];
    const logicalWidth = atlas.hudSize?.[0] || f.w, logicalHeight = atlas.hudSize?.[1] || f.h;
    const fullWidth = Math.round(height * logicalWidth / logicalHeight);
    // Reserve the sightline during hip actions, including the widest recoil
    // and reload cels. Raised sights use their authored screen-center pivot.
    const firearm = !showingDefuse && firearms.includes(selected);
    const fitWidth = Math.min(width,fullWidth);
    // The defuse cels include both sleeves. Draw them at one operator-relative
    // scale through the entire gesture, including when the brick is farther away.
    const defuseHands = showingDefuse && !!atlas.objectiveOverlay;
    const hipWidth = fitWidth * (firearm || defuseHands ? .80 : 1);
    const offset = paintedPistol && selected === 'rh_45_covert' ? paintedRh45CovertOffset :
      firearm && ((baked && paintedRifleOffsets[selected]) || hipOffsets[diagnostics.view]);
    const offsetScale = fitWidth / 384 * (1-aimWeight);
    // The ballistic_shield and off-hand share one full-screen composition. Keep the glass
    // centered and allow a 4:3 crop before scaling down for narrower displays.
    const paintedBallisticShield = baked && selected === 'ballistic_shield' && !showingDefuse;
    let w = paintedBallisticShield ? Math.min(Math.max(width,fullWidth),Math.round(width*4/3)) :
      Math.round(hipWidth+(fullWidth-hipWidth)*aimWeight);
    let h = Math.round(w * logicalHeight / logicalWidth);
    let x = paintedBallisticShield || showingDefuse || selected === 'c4' || (paintedPistol && selected === 'moretti_twin_40') ? Math.round((width-w)/2) :
      Math.round((width-w)*(1-.5*aimWeight) + (offset ? offset[0]*offsetScale : 0));
    const bob = looping && aimWeight===0 ? Math.round(height/360*Math.min(G.player.speed || 0, 4)*Math.sin(idleAge*9)*.45) : 0;
    overlay.toggleAttribute('data-aimed',aimWeight > .65);
    let y=(paintedBallisticShield && h>height ? Math.round((height-h)/2) : height-h)+Math.abs(bob)+(offset ? Math.round(offset[1]*offsetScale) : 0);
    const dual = paintedPistol && baked && selected === 'moretti_twin_40';
    let margin = dual ? Math.round((width-w)/2*(1-aimWeight)) : 0;
    if (firearm || (paintedBallisticShield && (clip === 'idle' || clip === 'fire'))) {
      const gun = paintedBallisticShield ? G.cpEquipment.ballisticShieldCompanion : selected;
      const shot = pendingTracers.at(-1);
      const base = {x,y,w,h,margin}, viewport = [width,height], size = [logicalWidth,logicalHeight];
      const referenceClip = VintageAssets.restingBarrelClip(clips,G.cpModes?.silenced,
        gun === 'moretti_twin_40' ? 'fireLeft' : 'fire');
      // The lowered shield and its pistol share one registered pose. The
      // suppressor tip sits behind the shield, so framing from it hides the crosshair.
      const resting = paintedBallisticShield ? base :
        VintageAssets.alignBarrel(base,viewport,size,gun,clips[referenceClip]?.[0]?.muzzle,
          referenceClip,[width/2,height/2],1-aimWeight);
      if (shot?.item === selected && shot.weapon === gun) {
        G.camera.updateMatrixWorld();
        const hand = dual && ((paintedPistol ? shot.ammo : shot.sequence)%2 ? 'left' : 'right');
        const tip = f.muzzles?.[hand] || f.muzzle;
        const impact = VintageAssets.screenImpact(G.camera,shot.end,width,height);
        const stage = /^raise/i.test(clip) ? (aimWeight >= .8 ? 'aim' : aimWeight >= .25 ? 'half' : 'fire') : clip;
        const fired = VintageAssets.alignBarrel(base,viewport,size,gun,tip,stage,impact);
        firingPose = {atlas,clip,age:0, x:fired.x-resting.x,y:fired.y-resting.y,
          w:fired.w-resting.w,h:fired.h-resting.h,margin:fired.margin-resting.margin};
      }
      ({x,y,w,h,margin} = resting);
      if (firingPose?.atlas === atlas && firingPose.clip === clip && firingPose.age < .1) {
        const weight = 1-firingPose.age/.1;
        x+=weight*firingPose.x; y+=weight*firingPose.y;
        w+=weight*firingPose.w; h+=weight*firingPose.h; margin+=weight*firingPose.margin;
        firingPose.age+=dt;
      } else firingPose=null;
    }
    const left = Math.round((f.ox || 0)*w/logicalWidth), top = Math.round((f.oy || 0)*h/logicalHeight);
    const right = Math.round(((f.ox || 0)+f.w)*w/logicalWidth), bottom = Math.round(((f.oy || 0)+f.h)*h/logicalHeight);
    const rect=diagnostics.hudRect;
    rect.x=x; rect.y=y; rect.width=w; rect.height=h;
    const dx=x+left, dy=y+top, dw=right-left, dh=bottom-top;
    // Composite at sprite resolution first so filtering keeps hand edges aligned
    // and never samples neighboring cells from a tightly packed atlas.
    const cellKey = [f.x,f.y,f.w,f.h].join(',');
    const hdCell = atlas.vintageCells?.[cellKey];
    const gunCell = atlas.vintageGunCells?.[cellKey];
    const density = atlas.vintageDensity || (hdCell ? hdCell[0][2] / (hdCell[3]-hdCell[1]) : 1);
    const state = diagnostics.vintage;
    state.registered = !!atlas.vintageCells;
    state.activeView = baked ? key : selected;
    state.density = density;
    state.sourceFrames = atlas.vintageSourceFrames || 0;
    state.totalFrames = atlas.vintageTotalFrames || 0;
    state.canvas[0] = width; state.canvas[1] = height;
    const samePose = f === lastFrame && operator.skin === lastSkin && atlas === lastAtlas;
    diagnostics.frame = (showingDefuse ? 'defuse' : selected) + '/' + clip + '/' + index;
    idleAge = looping ? idleAge + dt : 0;
    if (animation && (animation.age += dt) >= animation.duration) animation = null;

    // Keep the registered HD drawing on the canvas between animation frames.
    // Projected positions still update each frame while aiming or walking.
    const split = dual ? Math.max(0, Math.min(f.w, logicalWidth/2-(f.ox || 0))) : null;
    const leftWidth = dual ? Math.round(split*dw/f.w) : 0;
    const poseSnapshot = (firearm || selected === 'ballistic_shield')
      ? {item:selected, frame:f, x, y, w, h, logicalWidth, logicalHeight, dx, dy, dw, dh, split, leftWidth, margin, paintedPistol, aimWeight}
      : null;
    if (poseSnapshot) lastSpritePose = poseSnapshot;
    if (pendingTracers.length && poseSnapshot) tracerPose = poseSnapshot;
    syncEjectHooks();
    const revision = lighting?.revision;
    if (samePose && !atlas.objectiveOverlay && lastPaint && revision===lastPaint.revision &&
        dx===lastPaint.dx && dy===lastPaint.dy && dw===lastPaint.dw && dh===lastPaint.dh && margin===lastPaint.margin) {
      diagnostics.armPixels = paintedPixels;
      return;
    }
    ctx.clearRect(0,0,width,height);
    lastPaint = {dx,dy,dw,dh,margin,revision};
    if (!samePose) {
      if (pose.width !== density*f.w || pose.height !== density*f.h) {
        pose.width = density*f.w; pose.height = density*f.h;
      } else poseCtx.clearRect(0,0,pose.width,pose.height);
      if (atlas.vintageCells) {
        if (gunCell && atlas.gunImage) {
          const [gs,gx,gy,gr,gb] = gunCell;
          poseCtx.drawImage(atlas.gunImage,...gs,gx*density,gy*density,(gr-gx)*density,(gb-gy)*density);
        }
        if (hdCell) {
          const [source,x,y,right,bottom] = hdCell;
          poseCtx.drawImage(atlas.image,...source,x*density,y*density,(right-x)*density,(bottom-y)*density);
        }
      } else poseCtx.drawImage(atlas.image,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
      paintedPixels = baked ? 0 : operator.paintArms(poseCtx,selected,atlas,f,0,0,f.w,f.h);
      lastFrame = f; lastSkin = operator.skin; lastAtlas = atlas;
    }
    // Light the registered cell only. Sights, counters and the live objective
    // display retain their authored coordinates and display brightness.
    const painted = lighting ? lighting.paint(pose,atlas,f,hdCell,gunCell,density,
      showingDefuse ? 'defuse' : selected) : pose;
    if (dual) {
      // The supplied pair has a transparent center throughout its clips. Keep
      // each cropped wrist on its own screen edge as the aspect ratio changes.
      if (split) ctx.drawImage(painted,0,0,split*density,pose.height,dx-margin,dy,leftWidth,dh);
      if (split<f.w) ctx.drawImage(painted,split*density,0,(f.w-split)*density,pose.height,dx+leftWidth+margin,dy,dw-leftWidth,dh);
    } else ctx.drawImage(painted,dx,dy,dw,dh);
    if (atlas.objectiveOverlay && f.c4 && (objectiveText || objectiveLight)) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w/logicalWidth,h/logicalHeight);
      VintageAssets.drawC4Overlay(ctx, atlas.objectiveOverlay, f.c4, objectiveText, objectiveLight);
      ctx.restore();
      diagnostics.objectiveOverlay = {label:objectiveText, light:objectiveLight};
    }
    diagnostics.armPixels = paintedPixels;
  }

  // Transparent viewmodel margins do not determine a pickup's world dimensions.
  function loadVintageProp(key, silenced) {
    const id = silenced && ['rh_45_covert','kestrel_m4'].includes(key) ? key+'-suppressed' : key;
    if (!vintageProps.has(id)) {
      const promise = new T.TextureLoader().loadAsync(VintageAssets.vintagePropURL(id)).then(map => {
        map.colorSpace = T.SRGBColorSpace;
        map.magFilter = T.LinearFilter;
        if (disposed) map.dispose();
        return {map, aspect:map.image.width/map.image.height};
      }).catch(error => { vintageProps.delete(id); throw error; });
      vintageProps.set(id,promise);
    }
    return vintageProps.get(id);
  }
  function createWorldProp(key, silenced=false) {
    const root = new T.Group(), material = new T.SpriteMaterial({alphaTest:.3,transparent:false,toneMapped:false});
    const sprite = new T.Sprite(material);
    lighting?.trackProp(sprite);
    sprite.center.set(.5,0); sprite.visible = false; root.add(sprite); root.name = 'Pickup ' + key;
    let current = null, retired = false;
    let brick, vintageFrame;
    async function prepareBrick() {
      brick = await VintageC4Brick.create(T,root);
      const eye = new T.Vector3();
      // While the local planter holds the FPV prop, observers still see
      // the work surface. Once planted, every camera sees the same mesh.
      brick.mesh.onBeforeRender = (_renderer, _scene, camera) => {
        brick.sample?.(camera);
        const rounds = G.matchRounds, o = rounds?.state.objective;
        const carrying = o?.action === 'plant' && o.actor === rounds.human?.id &&
          selected === 'c4' && !overlay.hidden;
        const sameEye = carrying && camera.getWorldPosition(eye).distanceTo(G.player.eye) < .30;
        brick.mesh.material.opacity = sameEye ? 0 : 1;
      };
      lighting?.trackProp(brick.mesh);
    }
    function setBrick(fuse, light, yaw = 0) {
      if (!brick || retired) return;
      sprite.visible = false;
      current = null;
      brick.update(fuse, light, yaw);
    }
    function setFrame(request) {
      if (retired || !vintageFrame) return;
      if (brick) brick.mesh.visible = false;
      const clip = request || 'world';
      if (current === clip) return;
      const frame = vintageFrame;
      const short = ['volk_9x19','rh_45_covert','kron_p28','falcon_50','moretti_twin_40','arden_57','combat_knife'];
      const width = key === 'c4' ? .38 : key === 'ballistic_shield' ? .62 : short.includes(key) ? .33 :
        firearms.includes(key) ? .88 : key === 'defusal_kit' ? .27 : .13;
      material.map=frame.map; material.needsUpdate=current===null;
      sprite.scale.set(width,width/frame.aspect,1); sprite.center.set(.5,0); sprite.visible=true; current=clip;
    }
    const ready = loadVintageProp(key,silenced).then(frame => { vintageFrame=frame; setFrame(); });
    return {root,ready,setFrame,prepareBrick,setBrick,dispose(){
      retired=true; material.dispose();
      brick?.dispose();
    }};
  }
  function holster() {
    generation++; selected=null; idleAge=0; animation=null; shots=0;
    previousAim=0; lastSpritePose=null;
    defuse=null; lastPlantProgress=0;
    diagnostics.activeWeapon=null; diagnostics.frame=null; diagnostics.armPixels=0; overlay.hidden=true;
    scopeLevel=0; scopeMotion=null; scope.hidden=true;
    syncEjectHooks();
  }
  function updateWeaponClips() {
    const atlas = viewAtlas();
    if (!atlas) return;
    const clips = Object.keys(atlas.frames);
    const clipAliases = Object.fromEntries(Object.entries(aliases).filter(([,value])=>clips.includes(value)));
    if (clips.includes('release')) clipAliases.drop = 'release';
    library.weapon.entry.clips = clips.map(name => ({name}));
    library.weapon.entry.clipAliases = clipAliases;
  }
  function setProfile(id) {
    const profile=CP_WEAPON_DATA.guns[id];
    if (profile) Object.assign(weapon,{profile,magSize:profile.magSize,reserveMax:profile.reserveMax,
      damage:profile.damage,rpm:60/profile.cycleTime,name:profile.name});
    library.weapon={entry:{name:id}};
  }
  async function equip(id) {
    const request = ++generation;
    let key;
    do {
      key = viewKey(id);
      await (key ? loadView(id,key) : load(id));
      if (request !== generation || disposed) return null;
    } while (key !== viewKey(id));
    G.cpModes?.cancel?.();
    selected=id; idleAge=0; animation=null; shots=0; lastPlantProgress=0;
    previousAim=0; lastSpritePose=null;
    syncEjectHooks();
    setProfile(id);
    diagnostics.activeWeapon='vintage/'+id;
    updateWeaponClips();
    const drawClip = G.cpModes?.silenced && viewAtlas().frames.drawSuppressed ? 'drawSuppressed' : 'draw';
    animate(drawClip, viewAtlas().frameEnds[drawClip]?.at(-1) ?? .32);
    return library.weapon;
  }
  const library = G.cp = {
    firearms, diagnostics,
    equipWeapon:equip, equipEquipment:equip, holsterWeapon:holster,
    dispose(){disposed=true;holster();preload.dispose();for(const off of subscriptions)off?.();overlay.remove();scope.remove();operator.dispose();
      for(const promise of vintageProps.values())promise.then(frame=>frame.map.dispose()).catch(()=>{});vintageProps.clear();}
  };
  G.vintageAssets = {createWorldProp, draw, queueTracer, flushTracers, operator, refreshGear,
    iconURL:VintageAssets.iconURL
  };
  // The inventory and combat installers need a profile. Standard round play
  // selects its actual gun and uniform in resetRound before the first frame.
  const initial = G.params.weapon;
  if (!initial && !map.mod && (privateMatch || ['defusal','hostage'].includes(map.group)))
    setProfile('kestrel_m4');
  else await equip(firearms.includes(initial) ? initial : 'kestrel_m4');
  prepareDefuse();
  if (practice) refreshGear();
  diagnostics.ready = true;
  return library;
}

export { installVintageGear };
