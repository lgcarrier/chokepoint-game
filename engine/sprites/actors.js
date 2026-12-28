import { VintageAssets } from './atlas.js';
import { createCarrierSatchel } from './carrier.js';
import { elevationBand, isPole, jumpStage, operatorFrame, operatorPivot } from './operator-pose.js';
import { isKneeling, poseYaw, spriteDirection } from '../simulation/hit-volumes.js';
import { CPEquipmentRules, grenadeIds as grenadeItems } from '../simulation/equipment.js';

// Distance is horizontal travel since the last simulation sample. Camera-only
// redraws and airborne travel keep the current foot phase.
function advanceOperatorStride(stride, distance, dt, grounded, walking, crouched) {
  if (dt > 0 && distance > dt * 9 + .1) {
    // A spawn or position correction is not a step.
    stride.phase = 0;
    stride.speed = 0;
    stride.stillTime = 0;
  } else if (dt > 0 && grounded) {
    const speed = distance / dt;
    // A fixed-step host can render several times between position updates.
    stride.stillTime = speed > .12 ? 0 : stride.stillTime + dt;
    stride.speed += (speed - stride.speed) * -Math.expm1(-dt / .06);
    if (stride.stillTime >= .06) stride.speed = 0;
  }
  stride.running = !walking && stride.speed > (stride.running ? 3.4 : 3.7);
  if (stride.speed <= .12) return crouched ? 'crouch' : 'idle';
  if (dt > 0 && grounded) {
    // Metres between successive contacts of the same boot. Running matches
    // the 1.8 m spacing between alternating step sounds in the simulation.
    const cycleLength = crouched ? 1.6 : stride.running ? 3.6 : 2.2;
    stride.phase = (stride.phase + distance / cycleLength) % 1;
  }
  if (crouched) return 'crouchWalk';
  return stride.running ? 'run' : 'walk';
}

// Character sprites consume the same feet, yaw, action events and hit volumes as the native match.
async function createVintageActors(G, {match, localOnly = false}) {
  const T = G.THREE;
  const isDefusal = match.state.objective.kind === 'defusal';
  const npcs = !localOnly ? G.level?.vintageNPCs || [] : [];
  const isRescue = match.state.objective.kind === 'hostage';
  const rotate = isRescue && !localOnly;
  const placed = npcs.map(npc => npc.skin);
  const roster = await VintageAssets.getRoster();
  const initial = rotate ? match.state.objective.hostages.map(h=>h.skin).filter(skin => roster.vintageNPCs[skin]) : [];
  const {atlases, starters = []} = await VintageAssets.loadRoster(T, isRescue, true, [...placed, ...initial]);
  if (match.state.objective.kind === 'vip') {
    await Promise.all(roster.special.map(async id => {
      atlases[id] ??= await VintageAssets.loadHeldActor(T,id);
    }));
  }
  const vipSkin = actor => roster.special.includes(actor.skin) ? actor.skin : roster.special[0];
  const satchel = isDefusal ? createCarrierSatchel(T) : null;
  const heldItems = roster.heldItems || {};
  const requestedAtlases = new Set();
  const visibleHeld = new Set(), retainedHeld = new Set(starters);
  for (const key of starters) VintageAssets.retainHeldActor(key, atlases[key]);
  function releaseUnusedHeld() {
    let changed = false;
    for (const key of retainedHeld) {
      if (visibleHeld.has(key)) continue;
      retainedHeld.delete(key);
      delete atlases[key];
      VintageAssets.releaseHeldActor(key);
      changed = true;
    }
    if (changed) diagnostics.assets = Object.keys(atlases);
  }
  // Unauthored operator/item combinations use the weapon's native pickup artwork.
  const propFrames = new Map();
  const propPlane = new T.PlaneGeometry(1, 1);
  const raisedPoses = {idle: 'raised', walk: 'raisedWalk', run: 'raisedRun',
    crouch: 'raisedCrouch', crouchWalk: 'raisedCrouchWalk'};
  function requestAtlas(key, load) {
    if (atlases[key]) return;
    const held = load === VintageAssets.loadHeldActor;
    // A recent swap or another viewport can provide this sheet immediately.
    if (held) {
      if (retainedHeld.has(key)) return;
      retainedHeld.add(key);
      const ready = VintageAssets.retainHeldActor(key);
      if (ready) {
        atlases[key] = ready;
        diagnostics.assets.push(key);
        return;
      }
    }
    if (requestedAtlases.has(key)) return;
    requestedAtlases.add(key);
    load(T, key).then(atlas => {
      requestedAtlases.delete(key);
      if (disposed || (held && !retainedHeld.has(key))) return;
      atlases[key] = atlas;
      diagnostics.assets.push(key);
    }).catch(error => {
      // A failed held item can retry on the next equip, not every redraw.
      if (held) requestedAtlases.delete(key);
      if (!disposed) diagnostics.errors.push(error.message);
    });
  }
  const shadowSide = 24, shadowPixels = new Uint8Array(shadowSide * shadowSide * 4);
  for (let y = 0; y < shadowSide; y++) for (let x = 0; x < shadowSide; x++) {
    const radius = Math.hypot((x + .5) / shadowSide * 2 - 1, (y + .5) / shadowSide * 2 - 1);
    const falloff = Math.max(0, 1-radius);
    shadowPixels[(y * shadowSide + x) * 4 + 3] = Math.round(118*falloff + 42*falloff**3);
  }
  const shadowMap = new T.DataTexture(shadowPixels, shadowSide, shadowSide);
  shadowMap.needsUpdate = true;
  shadowMap.magFilter = T.LinearFilter;
  const shadowMat = new T.MeshBasicMaterial({map: shadowMap, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false});
  const shadowGeo = new T.PlaneGeometry(.91, .91);
  const root = new T.Group();
  root.name = 'Vintage operators';
  root.userData.flashbangActor = true;
  G.scene.add(root);
  const records = new Map();
  const seenEvents = new WeakSet();
  const diagnostics = {ready: false, actors: 0, hostages: 0, animated: 0, drawSurfaces: 0,
    assets: Object.keys(atlases), errors: [], activeClips: {}, poses: {}};
  const cameraPos = new T.Vector3();
  let disposed = false;

  function spawn(actor, skin, hostage, npc = false) {
    const surface = VintageAssets.createActorSurface(T);
    const material = new T.MeshBasicMaterial({
      map:surface.texture, vertexColors:true, alphaTest:.46, depthTest:true, depthWrite:true, toneMapped:false
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), material);
    const color = new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3);
    mesh.geometry.setAttribute('color', color);
    mesh.name = (npc ? 'Vintage NPC · ' : hostage ? 'Vintage hostage · ' : 'Vintage operator · ') + actor.id;
    mesh.userData.actorId = actor.id;
    mesh.userData.skin = skin;
    const shadow = new T.Mesh(shadowGeo, shadowMat);
    if (npc) shadow.scale.setScalar(atlases[skin].frames.worldWidth / 2.25);
    shadow.rotation.x = -Math.PI / 2;
    root.add(shadow, mesh);
    const actions = atlases[skin].frames.actions;
    const stride = !hostage && !npc && actions.walk
      ? {phase: 0, speed: 0, stillTime: 0, running: false} : null;
    return {actor, skin, hostage, npc, mesh, shadow, surface, mode: null, age: 0, impulse: '', remaining: 0, shotAge: Infinity,
      previous: null, stride,extendedGaits:!!(actions.run&&actions.crouchWalk), atlas: skin, row: -1, column: -1, yaw: 0};
  }

  function writeFrame(rec, key, row, column) {
    const atlas = atlases[key];
    // A pending motion page can arrive between two draws at the same tick.
    if (rec.atlas === key && rec.row === row && rec.column === column &&
        rec.motionReady === atlas.motionReady) return;
    rec.motionReady = atlas.motionReady;
    rec.atlas = key;
    rec.row = row;
    rec.column = column;
    VintageAssets.applyActorFrame(rec.mesh, atlas, row, column, rec.surface);
  }
  function useMotion(rec, atlas) {
    if (rec.motion === atlas) return;
    if (rec.motion) VintageAssets.releaseMotion(rec.motion);
    rec.motion = atlas;
    if (atlas) VintageAssets.retainMotion(atlas)?.catch(error => {
      // Keep the stationary drawing until another action can retry.
      if (!disposed) diagnostics.errors.push(error.message);
    });
  }
  function selectElevation(rec, key, pos, clip, frame) {
    const atlas = atlases[key];
    if (!atlas.frames.poles) return key;
    rec.pivot = operatorPivot(clip, frame + 1);
    rec.pitch = Math.atan2(cameraPos.y - pos.y - rec.pivot, Math.hypot(cameraPos.x - pos.x, cameraPos.z - pos.z));
    rec.band = elevationBand(rec.pitch, rec.band);
    if (!isPole(rec.band) || !atlas.frames.poles.includes(rec.band)) return key;
    // Death and unarmed poses can use the operator's base alias. Follow
    // the actual drawing so its pole always uses the same rows and item.
    const pole = atlas.actorImage.slice(0, -5) + '.' + rec.band;
    visibleHeld.add(pole);
    requestAtlas(pole, VintageAssets.loadHeldActor);
    return atlases[pole] ? pole : key;
  }
  function releaseActor(rec) {
    useMotion(rec);
    rec.mesh.geometry.dispose();
    rec.heldProp?.material.dispose();
    rec.surface.texture.dispose();
    rec.mesh.material.dispose();
  }

  // Actor colors already contain directional shading. Scale them using the
  // current level's daylight, cover and local lamps.
  const sunDirection = new T.Vector3(.48,.73,.49).normalize();
  const probe = new T.Vector3();
  function underCover() {
    const dir=G.render?.sunDir || sunDirection;
    return G.level?.lightBlocked?.(probe,dir,45,true) ?? !!G.physics?.raycast(probe,dir,45);
  }
  function lightAt(rec, pos) {
    if (rec.probe && Math.hypot(pos.x-rec.probe.x,pos.y-rec.probe.y,pos.z-rec.probe.z) < .5) return;
    probe.set(pos.x, pos.y+1, pos.z);
    if (!rec.probe) rec.probe = new T.Vector3();
    rec.probe.set(pos.x,pos.y,pos.z);
    const indoors = (G.level?.interiorBoxes || []).some(({min,max}) =>
      probe.x > min.x && probe.x < max.x && probe.y > min.y && probe.y < max.y && probe.z > min.z && probe.z < max.z);
    const shaded = indoors || underCover();
    let brightness = shaded ? .65 : 1;
    if (indoors) {
      let nearest = Infinity;
      for (const lamp of G.level.shedLights || []) nearest = Math.min(nearest, lamp.position.distanceTo(probe));
      brightness = .47 + .27 * Math.max(0, 1-nearest/9);
    }
    brightness *= G.level?.spriteDaylightAt?.(probe) ?? 1;
    const color = rec.mesh.geometry.attributes.color;
    for (let i=0; i<color.count; i++) color.setXYZ(i, brightness, brightness, brightness*(shaded ? 1.035 : 1));
    color.needsUpdate = true;
    rec.lighting = brightness;
  }

  function heldItem(rec) {
    if (rec.hostage || rec.npc) return null;
    const actor = rec.actor;
    if (actor.human) return G.cpEquipment.active ?? actor.weapon;
    if (actor.networkEquipment?.item) return actor.networkEquipment.item;
    // A bot keeps its firearm selected while priming and throwing. Retain
    // only a grenade we actually saw it hold, until recovery finishes.
    if (atlases[rec.skin].frames.wholeBody) {
      if (actor.primedGrenade) rec.grenade = actor.primedGrenade.type;
      else if (!(actor.grenadeRecoveryUntil > match.state.elapsed)) rec.grenade = null;
      if (rec.grenade) return rec.grenade;
    }
    return actor.weapon;
  }

  function plantPose(height, kneeling) {
    // Measure the support from the boots so the same ledge can be worked
    // from either the ground or a platform beside it.
    if (kneeling) {
      if (height > 1.18) return 'objectiveOverheadKneeling';
      return height > .55 ? 'objectiveRaisedKneeling' : 'objective';
    }
    if (height > 1.18) return 'objectiveRaisedStanding';
    if (height > .72) return 'objectiveShelfStanding';
    return height < .4 ? 'objectiveLowStanding' : 'objectiveStanding';
  }

  function itemVariant(rec, item) {
    if (item === 'ballistic_shield') {
      const carrier = rec.actor.human ? G.cpEquipment : rec.actor;
      const companion = carrier.ballisticShieldCompanion;
      const silenced = companion === 'rh_45_covert' &&
        (carrier.ballisticShieldSuppressed ?? carrier.ammo?.[companion]?.silenced);
      const suffix = silenced ? companion + '_suppressed' : companion;
      if (roster.shieldCompanions?.[rec.skin]?.includes(suffix)) return item + '_' + suffix;
    }
    const suppressed = (item === 'rh_45_covert' || item === 'kestrel_m4') &&
      (rec.actor.human ? G.cpModes?.silenced : rec.actor.ammo?.[item]?.silenced);
    return suppressed ? item + '_suppressed' : item ?? 'unarmed';
  }

  function atlasKey(rec, item, mode, crouched = false, selected = itemVariant(rec, item)) {
    const items = heldItems[rec.skin];
    if (!items || mode === 'death') return rec.skin;
    const neutral = rec.skin + '-unarmed';
    if (!items.includes(item === 'ballistic_shield' ? item : selected)) {
      return atlases[neutral] ? neutral : rec.skin;
    }
    const variant = rec.skin + '-' + selected;
    if (rec.mesh.visible && variant !== neutral) {
      visibleHeld.add(variant);
      if (!atlases[variant] && mode !== 'hit') requestAtlas(variant, VintageAssets.loadHeldActor);
    }
    const grid = atlases[variant]?.frames;
    if (mode === 'hit') return grid?.wholeBody && grid.actions[crouched ? 'crouchHit' : 'hit'] ? variant : rec.skin;
    if (grid) return grid.wholeBody || grid.actions[mode] ? variant : rec.skin;
    // A known item must not flash the outgoing or generic rifle during decode.
    return atlases[neutral] ? neutral : rec.skin;
  }

  function propFrame(item, variant) {
    if (!propFrames.has(variant)) {
      const frame = {}, prop = G.vintageAssets.createWorldProp(item, variant !== item);
      propFrames.set(variant, frame);
      prop.ready.then(() => {
        if (disposed) return;
        const sprite = prop.root.children.find(node => node.isSprite);
        frame.map = sprite.material.map;
        frame.width = sprite.scale.x;
        frame.height = sprite.scale.y;
      }).catch(error => { if (!disposed) diagnostics.errors.push(error.message); })
        .finally(() => prop.dispose());
    }
    return propFrames.get(variant);
  }

  // Hand positions on the neutral 128-pixel locomotion cels, indexed by rendered direction.
  const standingHands = [[46,73],[73,75],[60,75],[48,74],[43,75],[82,74],[71,75],[51,74]];
  const walkingHands = [[46,67],[65,69],[49,69],[46,68],[44,70],[81,68],[79,69],[60,69]];
  const crouchingHands = [[51,87],[54,88],[48,88],[46,91],[43,92],[79,90],[79,88],[72,88]];
  function fitHeldProp(rec, item, variant, clip, frame, direction, mode, grid) {
    const art = propFrame(item, variant);
    if (!art.map) return;
    if (!rec.heldProp) {
      rec.heldProp = new T.Mesh(propPlane, new T.MeshBasicMaterial({
        alphaTest: .45, side: T.DoubleSide, toneMapped: false,
      }));
      rec.mesh.add(rec.heldProp);
    }
    const mesh = rec.heldProp;
    if (mesh.material.map !== art.map) { mesh.material.map = art.map; mesh.material.needsUpdate = true; }
    const hands = mode === 'crouch' || mode === 'crouchWalk' ? crouchingHands :
      mode === 'walk' || mode === 'run' ? walkingHands : standingHands;
    const hand = clip.contacts?.[frame]?.[direction]?.[0] || hands[direction];
    const sideways = Math.sin(direction * Math.PI / 4);
    const signedWidth = (direction < 5 ? -1 : 1) * (.32 + .68 * Math.abs(sideways)) * art.width / grid.worldWidth;
    const height = art.height / grid.worldHeight;
    const grip = item === 'rh_45_covert' ? (variant === 'rh_45_covert_suppressed' ? .12 : .20) : item === 'moretti_12g' ? .30 : .42;
    mesh.name = 'Held prop · ' + variant;
    mesh.scale.set(signedWidth, height, 1);
    mesh.position.set(hand[0] / grid.cellWidth - .5 + signedWidth * (.5-grip),
      .5 - hand[1] / grid.cellHeight + height * .19, direction === 4 ? -.012 : .012);
    mesh.material.color.setScalar(rec.lighting);
    mesh.visible = true;
  }

  function impulse(rec, mode, item) {
    const base = atlases[rec.skin].frames;
    const clip = atlases[atlasKey(rec, item, mode)].frames.actions[mode] || base.actions[mode];
    let seconds = clip ? clip.count / clip.fps : {prime: .45, throw: .65, fireLeft: 1 / 6}[mode];
    if (base.wholeBody) {
      // The unarmed fallback has no weapon clips. Start the clock now so
      // the incoming sheet joins the action in progress, or skips it if late.
      if (mode === 'throw') seconds = CPEquipmentRules.throwSeconds;
      else if (!clip && mode === 'fire') seconds = itemVariant(rec, item).endsWith('combat_knife') ? 3/9 : 2/12;
      else if (!clip && mode === 'reload') seconds = 3/3.3;
    }
    if (!seconds) return;
    rec.impulse = mode;
    rec.impulseItem = mode === 'hit' ? null : item;
    rec.remaining = seconds;
    rec.shotAge = (mode === 'fire' || mode === 'fireLeft') && (CZ.weaponProfile(item) || item === 'ballistic_shield')
      ? 0 : Infinity;
    rec.mode = null;
  }

  function events(state) {
    for (const event of state.events || []) {
      if (!event || typeof event !== 'object' || seenEvents.has(event)) continue;
      seenEvents.add(event);
      let mode = {shot: 'fire', damage: 'hit', hostageDamage: 'hit', reload: 'reload'}[event.type];
      if (!mode) continue;
      const player = event.player?.id ?? event.player ?? event.id;
      const rec = records.get(player);
      if (!rec?.actor.position) continue;
      if (rec.hostage && rec.actor.hostagePose) continue;
      if (rec.actor.human && !localOnly) continue;
      if (mode === 'fire' && event.weapon === 'moretti_twin_40' && heldItems[rec.skin]?.includes('moretti_twin_40') &&
          rec.actor.ammo?.moretti_twin_40?.ammo % 2) mode = 'fireLeft';
      const shield = rec.actor.weapon === 'ballistic_shield' && event.weapon === rec.actor.ballisticShieldCompanion;
      impulse(rec, mode, mode === 'hit' || shield ? heldItem(rec) : event.weapon ?? heldItem(rec));
    }
  }

  // The local actor is ordinarily hidden in first person. An observer can
  // instantiate just that actor and still use the native inventory and events.
  const localEvents = [];
  if (localOnly) {
    function localImpulse(mode) {
      const rec = records.get('human');
      if (rec) impulse(rec, mode, heldItem(rec));
    }
    localEvents.push(
      G.events.on('weapon:fire', () => localImpulse(
        G.inventory.state().active === 'moretti_twin_40' && G.weapon.ammo % 2 ? 'fireLeft' : 'fire')),
      G.events.on('weapon:reload', event => { if (event.phase === 'start') localImpulse('reload'); }),
      G.events.on('equipment:combat_knife', () => localImpulse('fire')),
      G.events.on('equipment:ballisticShieldFire', () => localImpulse('fire')),
      G.events.on('equipment:animation', event => {
        if (grenadeItems.has(event.id) && event.clip === 'pullpin') localImpulse('prime');
        if (event.id === 'ballistic_shield' && event.clip === 'reload') localImpulse('reload');
      }),
      G.events.on('equipment:throw', event => {
        if (grenadeItems.has(event.type)) localImpulse('throw');
      })
    );
  }

  function update(dt, nextMatch = match, hiddenId = null) {
    if (disposed) return;
    match = nextMatch;
    const sampleSeconds = Math.max(0, dt || 0);
    dt = Math.min(.1, sampleSeconds);
    events(match.state);
    visibleHeld.clear();
    G.camera.getWorldPosition(cameraPos);
    // Before deployment the camera starts at the player's eyes, directly
    // above its own feet, then moves to a title flyover. Keep both on the
    // opening sheets, while still updating orientation during the flyover.
    const streamPages = VintageAssets.streamOperatorPages && (localOnly || G.game?.state !== 'title');
    const objective = match.state.objective;
    if (satchel) satchel.mesh.visible = false;
    diagnostics.animated = 0;
    diagnostics.activeClips = {};
    for (const rec of records.values()) {
      const player = rec.actor, pos = player.position;
      if (rec.heldProp) rec.heldProp.visible = false;
      const firstPerson = player.human && !localOnly && player.alive && G.game.state !== 'title';
      rec.mesh.visible = rec.shadow.visible = !!pos && !player.rescued && !firstPerson && player.id !== hiddenId;
      if (!pos || player.rescued || firstPerson) {
        useMotion(rec);
        rec.air = rec.grenade = null;
        // A missing network position ends this observation. Hiding only
        // the mesh for a spectator camera must still advance its animation.
        if (!pos) {
          rec.previous = rec.mode = rec.impulseItem = null;
          rec.impulse = '';
          rec.remaining = 0;
          rec.shotAge = Infinity;
          if (rec.stride) {
            rec.stride.phase = rec.stride.speed = rec.stride.stillTime = 0;
            rec.stride.running = false;
          }
        }
        diagnostics.poses[player.id].visible = false;
        continue;
      }
      if (rec.pendingSkin && atlases[rec.pendingSkin]) {
        player.skin = rec.skin = rec.mesh.userData.skin = rec.pendingSkin;
        rec.pendingSkin = null;
      }
      // Network actors reuse the spectator's meshes, even across seat and side swaps.
      if ((player.human || player.networkHuman !== undefined) && player.skin !== rec.skin &&
          (player.isVip ? roster.special : roster[player.team]).includes(player.skin))
        rec.skin = rec.mesh.userData.skin = player.skin;
      const objectiveAction = objective?.actor === player.id ? objective.action : null;
      const item = objectiveAction === 'plant' ? 'c4' :
        objectiveAction === 'defuse' ? (player.hasDefusalKit ? 'defusal_kit' : null) : heldItem(rec);
      const baseGrid = atlases[rec.skin].frames;
      const dx = rec.previous ? pos.x - rec.previous.x : 0;
      const dz = rec.previous ? pos.z - rec.previous.z : 0;
      if (Number.isFinite(player.yaw)) rec.yaw = player.yaw + (G.actorYawOffset || 0);
      else if (dx * dx + dz * dz > 1e-6) rec.yaw = Math.atan2(dx, dz);
      const planting = isDefusal && objectiveAction === 'plant';
      const defusing = isDefusal && objectiveAction === 'defuse';
      const reaching = planting ? objective.plantTarget?.position :
        defusing ? objective.placement?.position || objective.position : null;
      const approaching = planting && reaching && G.vintageAssets?.approachingBrick?.(player);
      if (reaching) rec.yaw = poseYaw(player,objective,rec.yaw);
      const facingCamera = Math.atan2(cameraPos.x - pos.x, cameraPos.z - pos.z);
      const direction = spriteDirection(facingCamera,rec.yaw,baseGrid.directions);
      const distance = Math.hypot(dx, dz);
      const moving = player.human ? G.player.speed > .12 :
        player.botMoving || (dt > 0 && distance > .12 * dt);
      if (!rec.previous) rec.previous = {x: pos.x, z: pos.z};
      else if (dt > 0 || !rec.stride) { rec.previous.x = pos.x; rec.previous.z = pos.z; }
      const alive = rec.npc || (rec.hostage ? player.health > 0 : player.alive);
      const hostagePose = rec.hostage && !player.isVip && alive ? player.hostagePose : null;
      // Match the collision stance even while the camera is still easing.
      const crouched = !rec.hostage && !rec.npc && alive && (player.human && !(objectiveAction && objective.stance)
        ? G.player.crouching : isKneeling(player, objective));
      // The world mesh supplies the brick during the empty-handed plant pose.
      const visualItem = planting ? null : item;
      const variant = itemVariant(rec, visualItem);
      const itemGrid = atlases[rec.skin + '-' + variant]?.frames ?? baseGrid;
      const wholeBody = rec.stride && itemGrid.wholeBody;
      if (item !== rec.impulseItem) {
        rec.shotAge = Infinity;
        if (wholeBody && rec.impulseItem != null) rec.remaining = 0;
      }
      const rearShot = !wholeBody && rec.shotAge < .26 && direction === baseGrid.directions / 2;
      let jump = -1;
      let locomotion = crouched ? 'crouch' : moving ? 'walk' : rec.hostage && player.leader ? 'follow' : 'idle';
      if (hostagePose) locomotion = hostagePose.gait;
      else if (rec.stride) {
        const mover = player.human ? G.player : player;
        locomotion = advanceOperatorStride(rec.stride, distance, sampleSeconds,
          mover.onGround !== false, mover.walking ?? player.walking, crouched);
        if (wholeBody && alive && !(player.human && G.level?.onLadder))
          jump = jumpStage(rec, mover, pos.y, crouched, sampleSeconds);
        else rec.air = null;
      }
      let mode = locomotion, crouchAction = null, actionProgress = null, raised = false;
      if (rec.npc) mode = player.action || locomotion;
      else if (!alive) mode = 'death';
      else if (hostagePose) mode = hostagePose.mode;
      else if (approaching) mode = rec.stride ? locomotion : crouched ? 'crouch' : 'walk';
      else if (objectiveAction === 'plant' || objectiveAction === 'defuse') {
        mode = 'objective';
        const height = reaching ? reaching.y - pos.y : 0;
        if (planting) mode = plantPose(height, crouched);
        else if (defusing) {
          if (height > .55) {
            mode = crouched ? 'objectiveRaisedKneeling' : 'objectiveRaisedStanding';
          } else if (!crouched) {
            mode = height < .4 ? 'objectiveLowStanding' : 'objectiveStanding';
          }
        }
      }
      else {
        const reload = player.reload?.weapon === item ? player.reload : null;
        const localReload = player.human && item === player.weapon ? G.weapon?.reloadProgress : null;
        if (player.networkEquipment && grenadeItems.has(item)) {
          const equipment = player.networkEquipment;
          mode = equipment.clip === 'throw' ? 'throw' : 'prime';
          if (mode === 'throw' && Number.isFinite(match.state.elapsed - equipment.start))
            actionProgress = (match.state.elapsed - equipment.start) / CPEquipmentRules.throwSeconds;
        }
        else if (wholeBody && grenadeItems.has(item) &&
            (player.human ? G.cpEquipment.grenadePrimed : player.primedGrenade)) mode = 'prime';
        else if (wholeBody && rec.grenade && item === rec.grenade && player.grenadeRecoveryUntil > match.state.elapsed) {
          mode = 'throw';
          actionProgress = 1 - (player.grenadeRecoveryUntil - match.state.elapsed) / CPEquipmentRules.throwSeconds;
        }
        else if (wholeBody && rec.remaining > 0 && rec.impulse === 'hit') mode = 'hit';
        else if (wholeBody && (reload || localReload != null ||
            (player.human && item === 'ballistic_shield' && G.cpEquipment.ballisticShieldReloading))) {
          mode = 'reload';
          actionProgress = reload?.duration ? 1 - reload.remaining / reload.duration : localReload;
          if (rec.impulse === 'reload') rec.remaining = 0;
        }
        else if (rec.remaining > 0 && (rec.impulseItem == null || rec.impulseItem === item)) mode = rec.impulse;
        else if (rearShot && !crouched) mode = rec.impulse;
        // Legacy action sheets have standing poses only.
        if (!wholeBody && crouched && mode !== locomotion) {
          crouchAction = mode;
          mode = locomotion;
        }
        raised = item === 'ballistic_shield' && heldItems[rec.skin]?.includes(item) &&
          (player.human ? G.cpEquipment.ballisticShieldRaised : rec.stride && player.ballisticShieldRaised);
        // Hit clips carry the shield lowered. Keep the protected silhouette
        // and consume the reaction so it cannot play later on lowering.
        if (wholeBody && raised && mode === 'hit') {
          rec.remaining = 0;
          mode = locomotion;
        }
        if (mode === locomotion && raised) mode = raisedPoses[locomotion];
      }
      const gaitFrame = mode===locomotion || mode===raisedPoses[locomotion];
      // Some sheets store one walking loop per item. Retain that item's
      // artwork while distance drives a distinct cadence for each gait.
      if(!wholeBody && !rec.extendedGaits) {
        if(mode==='run')mode='walk';
        else if(mode==='crouchWalk')mode='crouch';
        else if(mode==='raisedRun')mode='raisedWalk';
        else if(mode==='raisedCrouchWalk')mode='raisedCrouch';
      }
      const propNeeded = alive && !objectiveAction && visualItem && CZ.weaponProfile(visualItem) &&
        heldItems[rec.skin] && !heldItems[rec.skin].includes(variant) && G.vintageAssets.createWorldProp;
      let key = atlasKey(rec, visualItem, mode, crouched, variant);
      if (!propNeeded && rearShot && mode === rec.impulse && !atlases[key].frames.actions[mode]) key = rec.skin;
      const grid = atlases[key].frames;
      lightAt(rec, pos);
      if (mode !== rec.mode || (!grid.wholeBody && key !== rec.atlas)) { rec.mode = mode; rec.age = 0; }
      const poseFrame = grid.wholeBody && rec.stride &&
        operatorFrame(rec, grid.actions, mode, locomotion, crouched, raised, jump, actionProgress);
      const readyPose = propNeeded && ['fire','fireLeft','reload'].includes(mode) &&
        grid.actions[crouched ? 'objectiveRaisedKneeling' : 'objectiveShelfStanding'];
      const clip = grid.actions[poseFrame?.clip ?? mode] || readyPose || (mode === 'fireLeft' && grid.actions.fire) ||
        (crouched && (grid.actions[locomotion] || grid.actions.crouch)) || grid.actions.idle;
      const step = Math.floor(rec.age * clip.fps);
      let frame = mode === 'death' ? Math.min(clip.count - 1, step) : step % clip.count;
      if (poseFrame) frame = poseFrame.frame;
      else if (hostagePose) frame = hostagePose.frame;
      else if (rec.stride && rec.stride.speed > .12 && gaitFrame)
        frame = Math.floor(rec.stride.phase * clip.count);
      else if (crouchAction)
        frame = crouchAction === 'prime' || rec.age < .07 ? clip.count - 1 : 0;
      // From straight behind, the shoulders and recoil carry the animation.
      const showRearFire = !grid.wholeBody && rearShot && mode === rec.impulse;
      if (showRearFire)
        frame = rec.shotAge < .045 ? 0 : clip.count - 1;
      const sharedPistol = showRearFire && grid.rearPistolRow != null &&
        (CZ.weaponProfile(item)?.category === 'Pistol' || item === 'ballistic_shield');
      const clipName = poseFrame?.clip ?? mode;
      // Don't download an unarmed pole for a fallback that will disappear
      // as soon as the equipped item's level drawing finishes decoding.
      const waiting = variant !== 'unarmed' && mode !== 'death' && key.endsWith('-unarmed');
      const stream = streamPages && rec.mesh.visible && !waiting && !propNeeded;
      const drawing = stream ? selectElevation(rec, key, pos, clipName, frame) : key;
      const vertical = drawing !== key;
      // The pole sheet already owns its moving reactions. While waiting
      // for that one view, don't also fetch the level supplement.
      const supplement = stream && !isPole(rec.band) &&
        grid.supplement && clip.strideCount && (mode === 'reload' || (mode === 'hit' && frame < clip.strideCount));
      useMotion(rec, supplement ? atlases[key] : undefined);
      if (sharedPistol) writeFrame(rec, key, grid.rearPistolRow, frame);
      else writeFrame(rec, drawing, clip.row + frame, vertical ? 0 : direction);
      if (propNeeded) fitHeldProp(rec, visualItem, variant, clip, frame, direction, mode, grid);
      if (satchel && player.id !== hiddenId && alive && player.team === 'MRC' && objective.carrier === player.id)
        satchel.fit(rec, atlases[drawing], vertical ? 4 : direction);
      const elevation = vertical ? rec.band : 'level';
      rec.mesh.userData.elevation = elevation;
      if (vertical) {
        // A single top or underside painting rotates continuously with yaw.
        const delta = facingCamera - rec.yaw;
        rec.mesh.rotation.set(-rec.pitch, facingCamera, elevation === 'top' ? Math.PI - delta : delta, 'YXZ');
      } else rec.mesh.rotation.set(0, facingCamera, 0, 'YXZ');
      // Legacy gaits and raised defuses need height correction around the
      // foot anchor. Whole-body clips already have the authored crown height.
      const crouchWalk = crouched && (clip === grid.actions.crouchWalk || clip === grid.actions.raisedCrouchWalk);
      const raisedDefuse = defusing && crouched && clip === grid.actions.objectiveRaisedKneeling;
      const drawnHeight = crouchWalk ? 1.40 : raisedDefuse ? 1.64 : null;
      const worldHeight = !grid.wholeBody && drawnHeight ? grid.worldHeight * grid.crouchHeight / drawnHeight : grid.worldHeight;
      rec.mesh.scale.set(grid.worldWidth, worldHeight, 1);
      rec.mesh.position.set(pos.x, pos.y + (vertical ? rec.pivot : (grid.footY-.5) * worldHeight), pos.z);
      // The landing packet can arrive while the feet are still interpolating.
      // Keep the shadow on the map throughout the final descent, too.
      const floor = (player.networkHuman || jump >= 0) && rec.shadow.visible && G.physics?.groundHeight
        ? G.physics.groundHeight(pos.x, pos.z, pos.y + .01) : pos.y;
      rec.shadow.position.set(pos.x, floor + .012, pos.z);
      rec.age += dt;
      rec.remaining = Math.max(0, rec.remaining-dt);
      rec.shotAge += dt;
      if (mode !== 'death' || step < clip.count) diagnostics.animated++;
      const visibleMode = poseFrame?.action || mode;
      const label = visibleMode.startsWith('objective') ? objectiveAction : crouchAction || visibleMode;
      diagnostics.activeClips[label] = (diagnostics.activeClips[label] || 0) + 1;
      const pose = diagnostics.poses[player.id];
      Object.assign(pose, {team: player.team, skin: rec.skin, hostage: rec.hostage, visible: rec.mesh.visible,
        action: label, clip:clipName, gait:locomotion,stance: crouched ? 'kneeling' : 'standing', item, atlas: key, direction, elevation, frame, row: rec.row, illumination: rec.lighting,
        heldProp: rec.heldProp?.visible ? variant : null});
    }
    releaseUnusedHeld();
  }

  function reset(nextMatch = match) {
    match = nextMatch;
    const previous = new Set();
    for (const rec of records.values()) {
      if (rec.hostage) previous.add(rec.skin);
      rec.mesh.removeFromParent(); rec.shadow.removeFromParent();
      releaseActor(rec);
    }
    records.clear();
    diagnostics.poses = {};
    const count = {OPS: 0, MRC: 0};
    for (const player of match.state.players) {
      if (localOnly && !player.human) continue;
      const skins = roster[player.team];
      const slotSkin = skins[count[player.team]++ % skins.length];
      const skin = player.isVip ? vipSkin(player) : player.human && skins.includes(player.skin) ? player.skin : slotSkin;
      if (!player.human) player.skin = skin;
      const rec = spawn(player, skin, false);
      records.set(player.id,rec);
      diagnostics.poses[player.id] = {};
    }
    diagnostics.actors = records.size;
    const civilians = localOnly ? [] : match.state.objective.hostages || [];
    // Keep the objective's IDs, spawns and hit volumes. Stream only the next
    // round's guests, with distinct resident skins for a slow load or rematch.
    const first = (match.state.round - 1) * civilians.length;
    const cast = rotate ? match.hostageSkins(match.state.round) : [];
    const reserves = rotate ? match.hostagePool
      .filter(skin => atlases[skin] && !cast.includes(skin))
      .sort((a,b) => previous.has(a) - previous.has(b)) : [];
    if (rotate) {
      diagnostics.hostageSkins = cast;
      const last = match.config.mp_maxrounds;
      if (!last || match.state.round < last) {
        for (const skin of match.hostageSkins(match.state.round + 1)) requestAtlas(skin, VintageAssets.loadVintageNPC);
      }
    }
    civilians.forEach((civilian, index) => {
      const skin = civilian.isVip ? vipSkin(civilian) : cast[index] || roster.hostages[(first + index) % roster.hostages.length];
      const rec = spawn(civilian, rotate && !atlases[skin] ? reserves.shift() : skin, true);
      // Use the reserve's silhouette until the requested sheet is visible.
      if (!civilian.isVip) civilian.skin = rec.skin;
      if (rec.skin !== skin) {
        rec.pendingSkin = skin;
        requestAtlas(skin, VintageAssets.loadVintageNPC);
      }
      records.set(civilian.id, rec);
      diagnostics.poses[civilian.id] = {};
    });
    diagnostics.hostages = civilians.length;
    // Map-authored NPCs are visual only. They never enter the rescue objective.
    for (const npc of npcs) {
      if (!npc.id || records.has(npc.id)) throw Error('Invalid Vintage NPC id: ' + npc.id);
      records.set(npc.id, spawn(npc, npc.skin, false, true));
      diagnostics.poses[npc.id] = {};
    }
    diagnostics.drawSurfaces = records.size*2;
    // Discard previous-round effects even when the match retains its event history.
    for (const event of match.state.events || []) if (event && typeof event === 'object') seenEvents.add(event);
    update(0);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const unsubscribe of localEvents) unsubscribe();
    root.removeFromParent();
    for (const rec of records.values()) releaseActor(rec);
    records.clear();
    visibleHeld.clear();
    releaseUnusedHeld();
    satchel?.dispose();
    shadowMat.dispose(); shadowGeo.dispose(); shadowMap.dispose(); propPlane.dispose();
    diagnostics.ready = false;
  }
  reset();
  diagnostics.ready = true;
  return {root, update, reset, dispose, diagnostics};
}

export { createVintageActors };
