import { VintageAssets } from './atlas.js';
import { createCarrierSatchel } from './carrier.js';
import { isKneeling, poseYaw, spriteDirection } from '../simulation/hit-volumes.js';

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

function vintageHostagePool(roster, placed) {
  const guests = Object.keys(roster.vintageNPCs).filter(skin => skin !== 'mr_whiskers' && !placed.includes(skin));
  return [...new Set([...roster.hostages, ...guests])];
}

// Draw from a separate shuffled pool so the presentation never advances match.random.
// Replay by round number: title previews, spectating and repeated resets must agree.
function vintageHostageSkins(roster, mapId, seed, round, count, placed, cast) {
  const theme = new Set(cast?.theme ?? roster.vintageHostageThemes?.[mapId]);
  const pool = vintageHostagePool(roster, placed);
  for (const code of cast?.salt ?? Array.from(mapId,c=>c.charCodeAt(0))) seed = Math.imul(seed ^ code, 16777619);
  function pick(list) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return list[Math.floor(seed / 4294967296 * list.length)];
  }
  let bag = [], selected = [];
  for (let n = 1; n <= round; ++n) {
    const previous = selected;
    const slots = Math.min(count, bag.length || pool.length);
    selected = [];
    while (selected.length < count) {
      if (!bag.length) bag = pool.slice();
      // The pool can refill partway through a round. Exclude the current
      // lineup and, whenever possible, the previous round's cast as well.
      const available = bag.filter(skin => !selected.includes(skin));
      const fresh = available.filter(skin => !previous.includes(skin));
      const choices = fresh.length ? fresh : available;
      const preferred = selected.length ? [] : choices.filter(skin => theme.has(skin));
      const skin = pick(preferred.length ? preferred : choices);
      bag.splice(bag.indexOf(skin), 1);
      selected.push(skin);
    }
    // Vary the themed guest's position without crossing a refill boundary.
    const slot = selected.indexOf(pick(selected.slice(0, slots)));
    [selected[0], selected[slot]] = [selected[slot], selected[0]];
  }
  return selected;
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
  function lineup(round) {
    return vintageHostageSkins(roster, window.__CHOKEPOINT_MAP?.id || 'range', match.initialSeed,
      round, match.state.objective.hostages.length, placed, G.level?.hostageCast);
  }
  const initial = rotate ? lineup(match.state.round).filter(skin => roster.vintageNPCs[skin]) : [];
  const {atlases} = await VintageAssets.loadRoster(T, isRescue, true, [...placed, ...initial]);
  if (match.state.objective.kind === 'vip') {
    await Promise.all(roster.special.map(async id => {
      atlases[id] ??= await VintageAssets.loadHeldActor(T,id);
    }));
  }
  const vipSkin = actor => roster.special.includes(actor.skin) ? actor.skin : roster.special[0];
  const satchel = isDefusal ? createCarrierSatchel(T) : null;
  const heldItems = roster.heldItems || {};
  const requestedAtlases = new Set();
  // Unauthored operator/item combinations use the weapon's native pickup artwork.
  const propFrames = new Map();
  const propPlane = new T.PlaneGeometry(1, 1);
  const grenadeItems = new Set(['frag_grenade', 'stun_grenade', 'smoke_grenade']);
  const raisedPoses = {idle: 'raised', walk: 'raisedWalk', run: 'raisedRun',
    crouch: 'raisedCrouch', crouchWalk: 'raisedCrouchWalk'};
  function requestAtlas(key, load) {
    if (atlases[key] || requestedAtlases.has(key)) return;
    requestedAtlases.add(key);
    load(T, key).then(atlas => {
      if (disposed) return;
      atlases[key] = atlas;
      diagnostics.assets.push(key);
    }).catch(error => {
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
    if (rec.atlas === key && rec.row === row && rec.column === column) return;
    rec.atlas = key;
    rec.row = row;
    rec.column = column;
    VintageAssets.applyActorFrame(rec.mesh, atlases[key], row, column, rec.surface);
  }
  function releaseActor(rec) {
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
    return rec.actor.human ? G.cpEquipment.active ?? rec.actor.weapon : rec.actor.networkEquipment?.item ?? rec.actor.weapon;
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
    const suppressed = (item === 'rh_45_covert' || item === 'kestrel_m4') &&
      (rec.actor.human ? G.cpModes?.silenced : rec.actor.ammo?.[item]?.silenced);
    return suppressed ? item + '_suppressed' : item ?? 'unarmed';
  }

  function atlasKey(rec, item, mode) {
    const selected = itemVariant(rec, item);
    const items = heldItems[rec.skin];
    if (!items || mode === 'death') return rec.skin;
    const neutral = rec.skin + '-unarmed';
    if (!items.includes(selected)) {
      return atlases[neutral] ? neutral : rec.skin;
    }
    if (mode === 'hit') return rec.skin;
    const variant = rec.skin + '-' + selected;
    if (atlases[variant]) return atlases[variant].frames.actions[mode] ? variant : rec.skin;
    requestAtlas(variant, VintageAssets.loadHeldActor);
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
    const clip = atlases[atlasKey(rec, item, mode)].frames.actions[mode] ||
      atlases[rec.skin].frames.actions[mode];
    const seconds = clip ? clip.count / clip.fps : {prime: .45, throw: .65, fireLeft: 1 / 6}[mode];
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
      if (rec?.actor.human && !localOnly) continue;
      if (mode === 'fire' && event.weapon === 'moretti_twin_40' && heldItems[rec?.skin]?.includes('moretti_twin_40') &&
          rec.actor.ammo?.moretti_twin_40?.ammo % 2) mode = 'fireLeft';
      if (rec) impulse(rec, mode, event.weapon ?? heldItem(rec));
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
    G.camera.getWorldPosition(cameraPos);
    const objective = match.state.objective;
    if (satchel) satchel.mesh.visible = false;
    diagnostics.animated = 0;
    diagnostics.activeClips = {};
    for (const rec of records.values()) {
      const player = rec.actor, pos = player.position;
      if (rec.heldProp) rec.heldProp.visible = false;
      const firstPerson = player.human && !localOnly && player.alive && G.game.state !== 'title';
      rec.mesh.visible = rec.shadow.visible = !!pos && !player.rescued && !firstPerson && player.id !== hiddenId;
      if (!pos || player.rescued || firstPerson) { diagnostics.poses[player.id].visible = false; continue; }
      if (rec.pendingSkin && atlases[rec.pendingSkin]) {
        rec.skin = rec.mesh.userData.skin = rec.pendingSkin;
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
      // Match the collision stance even while the camera is still easing.
      const crouched = !rec.hostage && !rec.npc && alive && (player.human && !(objectiveAction && objective.stance)
        ? G.player.crouching : isKneeling(player, objective));
      if (item !== rec.impulseItem) rec.shotAge = Infinity;
      const rearShot = rec.shotAge < .26 && direction === baseGrid.directions / 2;
      let locomotion = crouched ? 'crouch' : moving ? 'walk' : rec.hostage && player.leader ? 'follow' : 'idle';
      if (rec.stride) {
        const mover = player.human ? G.player : player;
        locomotion = advanceOperatorStride(rec.stride, distance, sampleSeconds,
          mover.onGround !== false, mover.walking ?? player.walking, crouched);
      }
      let mode = locomotion, crouchAction = null;
      if (rec.npc) mode = player.action || locomotion;
      else if (!alive) mode = 'death';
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
        if (player.networkEquipment && grenadeItems.has(item))
          mode = player.networkEquipment.clip === 'throw' ? 'throw' : 'prime';
        else if (rec.remaining > 0 && (rec.impulseItem == null || rec.impulseItem === item)) mode = rec.impulse;
        else if (rearShot && !crouched) mode = rec.impulse;
        // Action sheets only have standing poses. Keep crouched feet on
        // their stride and use the lower idle frame for a brief reaction.
        if (crouched && mode !== locomotion) {
          crouchAction = mode;
          mode = locomotion;
        }
        if (mode === locomotion && item === 'ballistic_shield' && heldItems[rec.skin]?.includes(item) &&
            (player.human ? G.cpEquipment.ballisticShieldRaised : rec.stride && player.ballisticShieldRaised))
          mode = raisedPoses[locomotion];
      }
      const gaitFrame = mode===locomotion || mode===raisedPoses[locomotion];
      // Some sheets store one walking loop per item. Retain that item's
      // artwork while distance drives a distinct cadence for each gait.
      if(!rec.extendedGaits) {
        if(mode==='run')mode='walk';
        else if(mode==='crouchWalk')mode='crouch';
        else if(mode==='raisedRun')mode='raisedWalk';
        else if(mode==='raisedCrouchWalk')mode='raisedCrouch';
      }
      // The world mesh supplies the brick during the empty-handed plant pose.
      const visualItem = planting ? null : item;
      const variant = itemVariant(rec, visualItem);
      const propNeeded = alive && !objectiveAction && visualItem && CZ.weaponProfile(visualItem) &&
        heldItems[rec.skin] && !heldItems[rec.skin].includes(variant) && G.vintageAssets.createWorldProp;
      let key = atlasKey(rec, visualItem, mode);
      if (!propNeeded && rearShot && mode === rec.impulse && !atlases[key].frames.actions[mode]) key = rec.skin;
      const grid = atlases[key].frames;
      lightAt(rec, pos);
      if (mode !== rec.mode || key !== rec.atlas) { rec.mode = mode; rec.age = 0; }
      const readyPose = propNeeded && ['fire','fireLeft','reload'].includes(mode) &&
        grid.actions[crouched ? 'objectiveRaisedKneeling' : 'objectiveShelfStanding'];
      const clip = grid.actions[mode] || readyPose || (mode === 'fireLeft' && grid.actions.fire) ||
        (crouched && (grid.actions[locomotion] || grid.actions.crouch)) || grid.actions.idle;
      const step = Math.floor(rec.age * clip.fps);
      let frame = mode === 'death' ? Math.min(clip.count - 1, step) : step % clip.count;
      if (rec.stride && rec.stride.speed > .12 && gaitFrame)
        frame = Math.floor(rec.stride.phase * clip.count);
      else if (crouchAction)
        frame = crouchAction === 'prime' || rec.age < .07 ? clip.count - 1 : 0;
      // From straight behind, the shoulders and recoil carry the animation.
      const showRearFire = rearShot && mode === rec.impulse;
      if (showRearFire)
        frame = rec.shotAge < .045 ? 0 : clip.count - 1;
      const sharedPistol = showRearFire && grid.rearPistolRow != null &&
        (CZ.weaponProfile(item)?.category === 'Pistol' || item === 'ballistic_shield');
      if (sharedPistol) writeFrame(rec, key, grid.rearPistolRow, frame);
      else writeFrame(rec, key, clip.row + frame, direction);
      if (propNeeded) fitHeldProp(rec, visualItem, variant, clip, frame, direction, mode, grid);
      if (satchel && player.id !== hiddenId && alive && player.team === 'MRC' && objective.carrier === player.id)
        satchel.fit(rec, atlases[key], direction);
      rec.mesh.rotation.y = facingCamera;
      // Match the crouched crown around the foot anchor, retaining the bob.
      // Only the raised defuse has a taller helmet. Planters can reach
      // overhead with their hands while their head stays at normal height.
      const crouchWalk = crouched && (clip === grid.actions.crouchWalk || clip === grid.actions.raisedCrouchWalk);
      const raisedDefuse = defusing && crouched && clip === grid.actions.objectiveRaisedKneeling;
      const drawnHeight = crouchWalk ? 1.40 : raisedDefuse ? 1.64 : null;
      const worldHeight = drawnHeight ? grid.worldHeight * grid.crouchHeight / drawnHeight : grid.worldHeight;
      rec.mesh.scale.set(grid.worldWidth, worldHeight, 1);
      rec.mesh.position.set(pos.x, pos.y + (grid.footY-.5) * worldHeight, pos.z);
      // The landing packet can arrive while the feet are still interpolating.
      // Keep the shadow on the map throughout the final descent, too.
      const floor = player.networkHuman && rec.shadow.visible
        ? G.physics.groundHeight(pos.x, pos.z, pos.y + .01) : pos.y;
      rec.shadow.position.set(pos.x, floor + .012, pos.z);
      rec.age += dt;
      rec.remaining = Math.max(0, rec.remaining-dt);
      rec.shotAge += dt;
      if (mode !== 'death' || step < clip.count) diagnostics.animated++;
      const label = mode.startsWith('objective') ? objectiveAction : crouchAction || mode;
      diagnostics.activeClips[label] = (diagnostics.activeClips[label] || 0) + 1;
      const pose = diagnostics.poses[player.id];
      Object.assign(pose, {team: player.team, skin: rec.skin, hostage: rec.hostage, visible: rec.mesh.visible,
        action: label, gait:locomotion,stance: crouched ? 'kneeling' : 'standing', item, atlas: key, direction, frame, row: rec.row, illumination: rec.lighting,
        heldProp: rec.heldProp?.visible ? variant : null});
    }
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
    const cast = rotate ? lineup(match.state.round) : [];
    const reserves = rotate ? vintageHostagePool(roster, placed)
      .filter(skin => atlases[skin] && !cast.includes(skin))
      .sort((a,b) => previous.has(a) - previous.has(b)) : [];
    if (rotate) {
      diagnostics.hostageSkins = cast;
      const last = match.config.mp_maxrounds;
      if (!last || match.state.round < last) {
        for (const skin of lineup(match.state.round + 1)) requestAtlas(skin, VintageAssets.loadVintageNPC);
      }
    }
    civilians.forEach((civilian, index) => {
      const skin = civilian.isVip ? vipSkin(civilian) : cast[index] || roster.hostages[(first + index) % roster.hostages.length];
      // Collisions follow the seeded cast even while a temporary sheet is drawn.
      if (rotate && !civilian.isVip) civilian.skin = skin;
      const rec = spawn(civilian, rotate && !atlases[skin] ? reserves.shift() : skin, true);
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
    satchel?.dispose();
    shadowMat.dispose(); shadowGeo.dispose(); shadowMap.dispose(); propPlane.dispose();
    diagnostics.ready = false;
  }
  reset();
  diagnostics.ready = true;
  return {root, update, reset, dispose, diagnostics};
}

export { createVintageActors };
