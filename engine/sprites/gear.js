import { createGearRenderer, configureScope, defuseAbortTime, throwProgress } from './gear-renderer.js';
import { createOperator } from './operator.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { scopeZoomLabel } from '../combat/firearms.js';
import { VintageAssets } from './atlas.js';
import { VintageC4Brick } from './c4.js';
import { prepareGroundWeapons } from './ground-weapons.js';
import { carriedGear, createGearPreload, friendlyDropItems, gearCandidates, gearViewKey, spectatorViews } from './gear-preload.js';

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
  const paintFrame = createGearRenderer(overlay, operator, diagnostics, lighting);
  const scope = document.createElement('div');
  scope.className = 'cp-scope';
  scope.setAttribute('aria-hidden', 'true');
  const zoomLabel = document.createElement('span');
  scope.append(zoomLabel);
  scope.hidden = true;
  (document.querySelector('#app') || document.body).append(scope);
  let selected = null, generation = 0, idleAge = 0, animation = null, shots = 0;
  let scopeLevel = 0, scopeKind = '', disposed = false;
  let scopeMotion = null;
  let previousAim = 0, lowering = false, shotDuringTransition = false;
  let shotPresentationDuration = null;
  let defuse = null, lastPlantProgress = 0;
  const pendingTracers = [];
  let tracerPose = null, lastSpritePose = null;
  const subscriptions = [];
  const listen = (name, callback) => subscriptions.push(G.events.on(name, callback));

  const practice = map.mode === 'practice';
  const privateMatch = 'localMatch' in G.params || 'private' in G.params;
  // Shared by the player, bots, spectators and network guests. Decode once
  // alongside held gear so a first drop or throw never waits for a download.
  const groundReady = prepareGroundWeapons(G).catch(error => {
    console.warn('Using original ground sprites', error);
    return null;
  });
  const prepareCombat = !['playback','bench','inspect','shot'].some(name => name in G.params);
  const allowPreload = prepareCombat && !privateMatch && !navigator.connection?.saveData;
  const limited = navigator.deviceMemory <= 4 || G.quality.name === 'low';
  // Only the initial loading screen owns speculative work. During a buy,
  // reserve the connection and decoder for actual loadouts and actors.
  const canPrepare = () => allowPreload && !disposed && G.game?.state !== 'playing' &&
    G.game?.state !== 'paused';
  function requiredViews() {
    const rounds = G.matchRounds, human = rounds?.human;
    if (privateMatch || !human?.alive) return [];
    return carriedGear(human, human, rounds.state.objective).map(id => ({
      id, key:gearViewKey(VintageAssets, operator, human, id),
    })).filter(view => view.key);
  }
  let followed = [];
  function updateFollowed() {
    const rounds = G.matchRounds;
    followed = privateMatch || !rounds ? [] : spectatorViews(VintageAssets,rounds.state.players,rounds.human,{
      objective:rounds.state.objective,
      localSkin:operator.skin,
      teamDropItems:friendlyDropItems(rounds.state.players,rounds.human,rounds.state.drops),
      takeoverSkin:rounds.lineup.takeover === 'off' ? undefined : operator.skinFor,
    });
  }
  function pinnedViews() {
    return [viewKey(selected), viewKey('defuse'), ...requiredViews().map(view => view.key),
      ...followed.map(view => view.key)];
  }
  const preload = createGearPreload({
    // Keep carried guns through a complete grenade/knife cycle, plus one swap.
    limited, pinned:pinnedViews, recentLimit:1, downloadLimit:limited ? 5 : 8,
    schedule:queueMicrotask, canStart:canPrepare,
    candidates:() => gearCandidates(G.matchRounds, practice).map(id => ({
      id, key:gearViewKey(VintageAssets, operator, G.matchRounds?.human, id),
    })),
    load:(id,key,signal) => VintageAssets.loadView(T,id,key,signal),
    prefetch:VintageAssets.prefetchView,
    release:VintageAssets.releaseView,
  });
  const customViews = preload.views;
  function refreshGear() {
    if (canPrepare()) preload.refresh();
  }
  listen('match:roundEvent', event => {
    if (event.type === 'live') {
      preload.cancelPreparation();
      preload.releaseUnused();
    }
    if (event.type === 'buy' || event.type === 'weaponDropped' || event.type === 'weaponPickedUp') refreshGear();
  });
  listen('match:takeover', () => queueMicrotask(() => {
    // The role and uniform are assigned together after the event.
    if (disposed) return;
    updateFollowed();
    preload.releaseUnused();
  }));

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
  let defuseRequest;
  function prepareDefuse() {
    if (privateMatch) return; // The network camera owns the active kit.
    if (practice || G.level.solo || (defusalObjective && operator.team === 'OPS'))
      defuseRequest = loadView('defuse').catch(error => diagnostics.errors.push(error.message));
  }
  listen('operator:changed', () => {
    defuse = null;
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
    else if (!canPrepare()) preload.cancelPreparation();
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
    if (event.level) defuse = null;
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
    defuse = null;
    shots++;
    animation = null;
    shotDuringTransition = !!scopeMotion || (!scopeLevel && weapon.ads > 0 && weapon.ads < 1);
    shotPresentationDuration = scopeLevel && !scopeMotion && scopeKind === 'sniper' && !viewAtlas()?.frames.bolt ? 0 : null;
  });
  let reloadState = '';
  listen('weapon:reload', event => {
    if (event.phase === 'start') {
      defuse = null;
      reloadState = event.empty ? 'Empty' : selected === 'moretti_twin_40' && weapon.ammo === 1 ? 'LeftEmpty' : '';
    }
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
    if (clip === 'idle' || clip === 'raised' || clip === 'hold') { animation = null; return; }
    // A new equipment action takes precedence over the previous exit.
    defuse = null;
    if (clip === 'release') animate(clip, atlas.frameEnds.release.at(-1));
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
      const prefix = kit ? 'kit' : 'nokit';
      const duration = rounds ? objective.required : defuseAtlas.frameEnds[prefix+'_full'].at(-1);
      defuse = {prefix, phase:'full', selected, progress:defuseElapsed/duration, fuse:objective?.fuse ?? G.cpEquipment?.practiceFuse};
    } else if (defuse?.phase === 'full' && selected !== defuse.selected) {
      // A simultaneous release and swap should show the new draw immediately.
      defuse = null;
    } else if (defuse?.phase === 'full') {
      const elapsed = defuseAbortTime(defuseAtlas,defuse.prefix,defuse.progress);
      defuse = {...defuse, phase:'abort', elapsed};
    }
    const showingDefuse = !!defuse;
    overlay.toggleAttribute('data-defusing',showingDefuse);
    const scopeRaise = scopePose();
    const scopeOpacity = Math.max(0, Math.min(1, (scopeRaise - .70) / .30));
    scope.hidden = !humanVisible || showingDefuse || roundDefusing || !scopeOpacity || !!rounds?.modalOpen;
    if (!scope.hidden) {
      const label = scopeLevel ? scopeZoomLabel(Number(G.params?.fov) || G.player.baseFov,G.camera.fov) : '';
      if (zoomLabel.textContent !== label) zoomLabel.textContent = label;
    }
    scope.style.opacity = scopeMotion ? String(scopeOpacity) : '';
    overlay.style.opacity = scopeMotion && !showingDefuse ? String(1-scopeOpacity) : '';
    const scoped = !scope.hidden && scopeKind !== 'rifle' && scopeRaise === 1;
    let key = showingDefuse ? defuseKey : viewKey(selected);
    // During an outfit change, keep the previous illustration of the same item until its replacement decodes.
    if (key && !customViews.has(key) && customViews.has(diagnostics.view) &&
        diagnostics.view.endsWith('/'+key.split('/').at(-1))) key = diagnostics.view;
    const atlas = key ? customViews.get(key) : atlases.get(selected);
    const baked = !!key && !!atlas;
    const paintedPistol = !!atlas?.paintedPistol;
    configureScope(scope, selected, baked);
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
    const clips = atlas.frames;
    let clip = 'idle', progress = 0, aimWeight = 0, raising = false, looping = false;
    let objectiveText = '', objectiveLight = null;
    if (showingDefuse) {
      clip = defuse.prefix+'_'+defuse.phase;
      const duration = atlas.frameEnds[clip].at(-1);
      progress = defuse.phase === 'full' ? defuse.progress : defuse.elapsed / duration;
      if (atlas.objectiveOverlay) {
        const done = defuse.phase === 'done';
        objectiveText = VintageAssets.formatC4Timer(defuse.fuse);
        objectiveLight = done ? 'green_100' : G.vintageAssets.c4Light?.();
      }
      if (defuse.phase !== 'full' && (defuse.elapsed += dt) >= duration) defuse = null;
    } else if (selected === 'c4') {
      const releasing = animation?.clip === 'release';
      const practiceState = rounds ? null : G.cpEquipment?.state();
      // Practice waits for the player to let go of fire before switching
      // items. Finish the hand release, then keep the spent charge hidden.
      const spent = rounds ? objective?.carrier !== rounds.human?.id : practiceState?.counts.c4 === 0;
      if (spent && !releasing) { overlay.hidden = true; diagnostics.frame = null; return; }
      const planting = objective?.action === 'plant' && objective.actor === rounds.human?.id;
      const plantProgress = rounds ? (planting ? objective.progress / objective.required : 0) :
        practiceState?.plantProgress || 0;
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
      if (clip === 'throw') progress = throwProgress(atlas,progress);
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
    const poseSnapshot = paintFrame({
      width, height, selected, atlas, key, clip, index, aimWeight, showingDefuse,
      objectiveText, objectiveLight, silenced:G.cpModes?.silenced,
      companion:G.cpEquipment?.ballisticShieldCompanion, shot:pendingTracers.at(-1),
      camera:G.camera, dt, speed:looping ? G.player.speed : 0, idleAge
    });
    idleAge = looping ? idleAge + dt : 0;
    if (animation && (animation.age += dt) >= animation.duration) animation = null;
    if (poseSnapshot) lastSpritePose = poseSnapshot;
    if (pendingTracers.length && poseSnapshot) tracerPose = poseSnapshot;
    syncEjectHooks();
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
  // The HUD uses SVG <image> references and CSS backgrounds, which otherwise
  // fetch on the first kill, buy or zoom. Hold decoded images for this game.
  async function prepareCombatArt() {
    const tasks = [VintageAssets.scopeImage('apex_338'), VintageAssets.scopeImage('rifle')];
    // Match the CSS URL used by the spectator card on the first death.
    const portraits = new Image();
    portraits.src = new URL('assets/vintage/ui/portraits.png',document.baseURI).href;
    tasks.push(portraits.decode().then(() => portraits));
    const sheets = globalThis.CPItemAtlas?.sheets;
    if (sheets) for (const surface of ['buy','stats','killfeed']) {
      const sheet = (devicePixelRatio > 1 && sheets[surface+'@2x']) || sheets[surface];
      for (const path of Object.values(sheet.images)) {
        const image = new Image();
        image.src = new URL('assets/hud/items/'+path,document.baseURI).href;
        tasks.push(image.decode().then(() => image));
      }
    }
    // All pickup illustrations together are under 0.5 MiB on the wire.
    // Their textures are outside the scene until an actual drop occurs.
    for (const id of [...items, 'kestrel_m4-suppressed', 'rh_45_covert-suppressed']) {
      if (privateMatch && id === 'ballistic_shield') continue;
      tasks.push(loadVintageProp(id).then(async ({map}) => {
        await map.image.decode?.();
        if (!disposed) G.renderer.initTexture(map);
      }));
    }
    const results = await Promise.allSettled(tasks);
    for (const result of results) if (result.status === 'rejected')
      diagnostics.errors.push(String(result.reason?.message || result.reason));
    return results;
  }
  // Both camera implementations use these props and HUD sheets. The network
  // seat owns its private first-person inventory in network-gear.js.
  let combatArt = prepareCombat ? prepareCombatArt() : null;
  async function prepareGear() {
    if (disposed) return false;
    if (!prepareCombat) return true;
    const art = combatArt ??= prepareCombatArt();
    updateFollowed();
    const kit = [...requiredViews(),...followed];
    const [results, ready] = await Promise.all([art, preload.requireViews(kit), defuseRequest]);
    if (results.some(r => r.status === 'rejected')) {
      if (combatArt === art) combatArt = null;
      return false;
    }
    if (!ready || disposed) return false;
    if (canPrepare()) await preload.prepare();
    return !disposed;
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
    if (defuse?.phase !== 'full') defuse = null;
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
  const groundWeapons = await groundReady;
  const library = G.cp = {
    firearms, diagnostics,
    equipWeapon:equip, equipEquipment:equip, holsterWeapon:holster,
    dispose(){disposed=true;holster();preload.dispose();for(const off of subscriptions)off?.();overlay.remove();scope.remove();operator.dispose();
      groundWeapons?.dispose();
      for(const promise of vintageProps.values())promise.then(frame=>frame.map.dispose()).catch(()=>{});vintageProps.clear();}
  };
  G.vintageAssets = {createWorldProp, groundWeapons, draw, queueTracer, flushTracers, operator, refreshGear, prepareGear,
    preparedView:key => customViews.get(key),
    cancelGearPreparation:preload.cancelPreparation,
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
