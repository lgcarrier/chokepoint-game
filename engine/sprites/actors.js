import { VintageAssets } from './atlas.js';
import { createCarrierSatchel } from './carrier.js';
import { elevationBand, isPole, jumpStage, operatorFrame, operatorPivot } from './operator-pose.js';
import { isKneeling, poseYaw, spriteDirection } from '../simulation/hit-volumes.js';
import { hostageClips } from '../simulation/hostage-frames.js';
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
  const requestedAtlases = new Map(), pendingMotions = new Map();
  const visibleHeld = new Set(), retainedHeld = new Set(starters);
  // A player can take over a teammate after dying. Keep the same policy while
  // watching through their camera. Inspectors and replays can still stream.
  const playerView = !localOnly && !['localMatch','private','playback','inspect','pilot','shot']
    .some(name => name in (G.params || {}));
  const solo = () => playerView && !!G.matchRounds?.human;
  // Only a playing network seat receives a freeze preparation request.
  // A read-only observer or legacy server keeps the normal streaming policy.
  let networkSeat = false;
  const competitive = () => solo() || networkSeat;
  const fighting = () => competitive() && (match.state.phase === 'live' || match.state.phase === 'planted');
  const roundHeld = new Set();
  const primed = new WeakSet();
  let inCombat = false, loadoutOnly = false, hiddenActor, preparation = 0;
  for (const key of starters) VintageAssets.retainHeldActor(key, atlases[key]);
  function releaseUnusedHeld() {
    let changed = false;
    for (const key of retainedHeld) {
      if (visibleHeld.has(key) || roundHeld.has(key)) continue;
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
  function requestAtlas(key, load, retry = false) {
    if (atlases[key]) return;
    const held = load === VintageAssets.loadHeldActor;
    // A recent swap or another viewport can provide this sheet immediately.
    if (held) {
      if (retainedHeld.has(key)) {
        // Failed decodes keep their reservation to prevent a retry per frame.
        // A new, explicit preparation can try again in the same freeze.
        if (!retry || requestedAtlases.has(key)) return;
        VintageAssets.releaseHeldActor(key);
      }
      retainedHeld.add(key);
      const ready = VintageAssets.retainHeldActor(key);
      if (ready) {
        atlases[key] = ready;
        diagnostics.assets.push(key);
        return;
      }
    }
    if (requestedAtlases.has(key)) return;
    const owner = competitive() || G.matchRounds?.snapshotCues ? new AbortController() : null;
    const signal = owner && AbortSignal.any && AbortSignal.timeout
      ? AbortSignal.any([owner.signal, AbortSignal.timeout(60000)]) : owner?.signal;
    const request = load(T, key, signal).then(atlas => {
      // An in-progress bitmap decode can finish even after a successful abort.
      // Never change an operator's appearance once the round has gone live.
      if (disposed || signal?.aborted || fighting() || (held && !retainedHeld.has(key))) return;
      atlases[key] = atlas;
      diagnostics.assets.push(key);
    }).catch(error => {
      if (!disposed && !signal?.aborted) diagnostics.errors.push(error.message);
    }).finally(() => requestedAtlases.delete(key));
    requestedAtlases.set(key, {owner, request});
  }

  function cancelUnneeded(required = []) {
    for (const [key, task] of requestedAtlases) if (!required.includes(key)) task.owner?.abort();
    for (const rec of records.values()) if (rec.motion && !rec.motion.motionReady) useMotion(rec);
    for (const atlas of pendingMotions.keys()) VintageAssets.cancelMotion(atlas);
  }

  // Bot shopping has finished at reset. Protect their opening weapons before
  // update can release unseen starters, including a holstered starting pistol.
  function pinLoadouts(snapshot) {
    roundHeld.clear();
    // The network renderer pools actors across seats. An old inventory on a
    // pooled object is never evidence of what this viewer is allowed to see.
    if (snapshot) for (const key of starters) roundHeld.add(key);
    for (const player of (snapshot ?? match.state).players) {
      if (player.hidden || !player.alive || (!snapshot && player.human)) continue;
      const rec = records.get(player.id);
      if (!rec || !heldItems[rec.skin]) continue;
      const inventory = player.inventory ?? player.observation?.inventory ?? [];
      const items = new Set([player.weapon]);
      for (const item of inventory) {
        if (CZ.weaponProfile(item) || item === 'ballistic_shield' ||
            (snapshot && player.inventory && item === 'combat_knife')) items.add(item);
      }
      if (snapshot) for (const id of grenadeItems) if (player.grenades?.[id]) items.add(id);
      for (const item of items) {
        if (!item) continue;
        const variant = itemVariant(rec, item);
        if (heldItems[rec.skin].includes(item === 'ballistic_shield' ? item : variant))
          roundHeld.add(rec.skin + '-' + variant);
      }
    }
  }
  function primePoses(atlas) {
    if (!atlas?.vintageTiles || primed.has(atlas)) return;
    // Resolve the small tile indexes for the first movement and shot from any
    // direction. Keep the actual pixels on their original shared sheets.
    for (const pose of ['idle','walk','run','fire']) {
      const clip = atlas.frames.actions[pose];
      if (clip) for (let i = 0; i < atlas.frames.directions; i++) VintageAssets.actorCell(atlas, clip.row, i);
    }
    primed.add(atlas);
  }
  async function prepareRound(snapshot) {
    if (disposed || match.state.phase !== 'freeze') return false;
    const state = match.state, round = state.round;
    if (snapshot) {
      if (localOnly || !G.matchRounds?.snapshotCues || snapshot.round !== round || snapshot.phase !== 'freeze')
        return false;
      networkSeat = true;
    } else if (!solo()) return !networkSeat;
    const ticket = ++preparation;
    pinLoadouts(snapshot);
    const required = [...roundHeld];
    for (const rec of records.values()) if (rec.pendingSkin) required.push(rec.pendingSkin);
    // Results-screen knife swaps, camera angles and moving reloads can still
    // be downloading on a slow link. Stop those transfers at spawn. An
    // already-running bitmap decode cannot be interrupted, so join it here
    // while the buy clock runs, including decodes from superseded purchases.
    cancelUnneeded(required);
    for (const key of required) {
      const prior = requestedAtlases.get(key);
      if (prior?.owner?.signal.aborted) {
        // A fast re-buy can select a just-cancelled sheet before its cache
        // entry has been released. Don't mistake it for the new request.
        await prior.request;
        if (disposed || ticket !== preparation || state.phase !== 'freeze') return false;
      }
      requestAtlas(key, roundHeld.has(key) ? VintageAssets.loadHeldActor : VintageAssets.loadVintageNPC, true);
    }
    const props = prepareProps();
    await Promise.all([...Array.from(requestedAtlases.values(), task => task.request),
      ...pendingMotions.values(), ...props.map(frame => frame.ready)]);
    if (disposed || ticket !== preparation || state !== match.state || round !== state.round || state.phase !== 'freeze')
      return false;
    for (const key of roundHeld) primePoses(atlases[key]);
    update(0, match, hiddenActor);
    // The raw source sheets are CPU images. Only upload the populated small
    // canvases, including those outside the initial camera's field of view.
    for (const rec of records.values()) {
      if (!rec.actor.human && !rec.hostage && !rec.npc) createHeldProp(rec);
      if (rec.row >= 0) G.renderer?.initTexture?.(rec.surface.texture);
    }
    return required.every(key => atlases[key]) && props.every(frame => frame.map);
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
    if (!atlas) return;
    const request = VintageAssets.retainMotion(atlas);
    if (request && !pendingMotions.has(atlas)) pendingMotions.set(atlas, request.catch(error => {
      // Keep the stationary drawing until another action can retry.
      if (!disposed) diagnostics.errors.push(error.message);
    }).finally(() => pendingMotions.delete(atlas)));
  }
  function selectElevation(rec, key, pos, clip, frame, stream) {
    const atlas = atlases[key];
    if (!atlas.frames.poles) return key;
    rec.pivot = operatorPivot(clip, frame + 1);
    rec.pitch = Math.atan2(cameraPos.y - pos.y - rec.pivot, Math.hypot(cameraPos.x - pos.x, cameraPos.z - pos.z));
    rec.band = elevationBand(rec.pitch, rec.band);
    if (!isPole(rec.band) || !atlas.frames.poles.includes(rec.band)) return key;
    // Death and unarmed poses can use the operator's base alias. Follow
    // the actual drawing so its pole always uses the same rows and item.
    const pole = atlas.actorImage.slice(0, -5) + '.' + rec.band;
    if (!stream && !atlases[pole]) return key;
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
      if (!loadoutOnly && !atlases[variant] && mode !== 'hit') requestAtlas(variant, VintageAssets.loadHeldActor);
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
      frame.ready = prop.ready.then(() => {
        if (disposed) return;
        const sprite = prop.root.children.find(node => node.isSprite);
        frame.map = sprite.material.map;
        frame.width = sprite.scale.x;
        frame.height = sprite.scale.y;
      }).catch(error => {
        frame.failed = true;
        if (!disposed) diagnostics.errors.push(error.message);
      })
        .finally(() => prop.dispose());
    }
    return propFrames.get(variant);
  }

  // The pickup textures are shared with the drop renderer. Resolve the sprite
  // handles here so a new pickup or grenade has a weapon on its very first frame.
  function prepareProps() {
    if (!G.vintageAssets?.createWorldProp) return [];
    const items = ['combat_knife', ...grenadeItems, ...(G.cp?.firearms || [])];
    if (!networkSeat) items.push('ballistic_shield');
    const frames = [];
    function add(item, variant) {
      if (propFrames.get(variant)?.failed) propFrames.delete(variant);
      frames.push(propFrame(item, variant));
    }
    for (const item of items) {
      add(item, item);
      if (item === 'rh_45_covert' || item === 'kestrel_m4') add(item, item + '_suppressed');
    }
    return frames;
  }

  // Hand positions on the neutral 128-pixel locomotion cels, indexed by rendered direction.
  const standingHands = [[46,73],[73,75],[60,75],[48,74],[43,75],[82,74],[71,75],[51,74]];
  const walkingHands = [[46,67],[65,69],[49,69],[46,68],[44,70],[81,68],[79,69],[60,69]];
  const crouchingHands = [[51,87],[54,88],[48,88],[46,91],[43,92],[79,90],[79,88],[72,88]];
  // The whole-body neutral drawings have no baked contacts. Use the right
  // glove positions from the C++++ rig, in native pixels from the foot pivot.
  // Moving pickups follow the existing stride, including the airborne keys.
  const palms = {
    idle:[[-39,82,19]], crouch:[[-39,69,40]],
    walk:[[-40,86,-12],[-44,88,-9],[-45,88,7],[-42,86,29],[-36,86,42],[-32,88,39],[-31,88,23],[-34,86,1]],
    run:[[-39,87,-16],[-42,84,-13],[-43,103,8],[-41,121,33],[-37,117,50],[-34,112,47],[-33,111,26],[-35,105,1]],
    crouchWalk:[[-42,57,20],[-47,61,22],[-48,68,29],[-44,69,38],[-38,69,44],[-33,71,42],[-32,72,35],[-36,63,26]],
    jump:[[-43,105,5],[-48,117,9],[-47,107,18],[-41,86,29]],
    crouchJump:[[-43,67,-4],[-48,78,0],[-47,66,9],[-41,50,20]],
    objectiveRaisedStanding:[[-14,147,42],[-14,144,42]],
    objectiveRaisedKneeling:[[-14,105,48],[-14,102,48]],
  };
  function createHeldProp(rec) {
    if (!rec.heldProp) {
      rec.heldProp = new T.Mesh(propPlane, new T.MeshBasicMaterial({
        alphaTest: .45, side: T.DoubleSide, toneMapped: false, map:propFrames.get('combat_knife')?.map ?? null,
      }));
      rec.heldProp.visible = false;
      rec.mesh.add(rec.heldProp);
    }
    return rec.heldProp;
  }
  function fitHeldProp(rec, item, variant, clip, frame, direction, mode, grid) {
    const art = propFrame(item, variant);
    if (!art.map) return;
    const mesh = createHeldProp(rec);
    if (mesh.material.map !== art.map) { mesh.material.map = art.map; mesh.material.needsUpdate = true; }
    const hands = mode === 'crouch' || mode === 'crouchWalk' ? crouchingHands :
      mode === 'walk' || mode === 'run' ? walkingHands : standingHands;
    let hand = clip.contacts?.[frame]?.[direction]?.[0] || hands[direction];
    const angle = direction * Math.PI / 4, sideways = Math.sin(angle);
    if (grid.wholeBody) {
      const points = palms[mode] ?? (/^crouch/.test(mode) ? palms.crouch : palms.idle);
      const [x,y,z] = points[frame % points.length];
      hand = [(grid.cellWidth + x * Math.cos(angle) - z * sideways) / 2, 118 - y / 2];
    }
    const grenade = grenadeItems.has(item);
    const width = grenade ? 1 : (direction < 5 ? -1 : 1) * (.32 + .68 * Math.abs(sideways));
    const signedWidth = width * art.width / grid.worldWidth;
    const height = art.height / grid.worldHeight;
    const grip = grenade ? .5 : item === 'rh_45_covert' ? (variant === 'rh_45_covert_suppressed' ? .12 : .20) : item === 'moretti_12g' ? .30 : .42;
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

  function stageHostages() {
    const last = match.config.mp_maxrounds;
    if (!last || match.state.round < last) {
      for (const skin of match.hostageSkins(match.state.round + 1, match.state.objective.castSeed)) requestAtlas(skin, VintageAssets.loadVintageNPC);
    }
  }

  function update(dt, nextMatch = match, hiddenId = null) {
    if (disposed) return;
    match = nextMatch;
    hiddenActor = hiddenId;
    // Use the results screen for next round's cast, leaving the current
    // loadouts the entire connection at spawn and during the buy period.
    if (rotate && inCombat && match.state.phase === 'roundEnd') stageHostages();
    const wasFighting = inCombat;
    inCombat = fighting();
    if (inCombat && !wasFighting) cancelUnneeded();
    // Once preparation starts, the roster is the sole source of new work.
    // Keep all resident angle and motion detail available throughout.
    loadoutOnly = inCombat || (competitive() && match.state.phase === 'freeze');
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
      // A defender may receive no hostage position until combat. Bind the
      // prepared sheet during freeze, while skin changes are still allowed.
      if (!inCombat && rec.pendingSkin && atlases[rec.pendingSkin]) {
        player.skin = rec.skin = rec.mesh.userData.skin = rec.pendingSkin;
        rec.pendingSkin = null;
      }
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
      let key = atlasKey(rec, visualItem, mode, crouched, variant);
      // A bot can pick up a different gun or briefly show a grenade. Its
      // uniform, neutral body, and small world props are already resident.
      // During throw recovery the projectile has already left the hand.
      const fallback = loadoutOnly && wholeBody && alive && !objectiveAction && visualItem &&
        atlases[key] === atlases[rec.skin + '-unarmed'] && (CZ.weaponProfile(visualItem) || grenadeItems.has(visualItem) ||
          visualItem === 'combat_knife' || visualItem === 'ballistic_shield');
      const propNeeded = alive && !objectiveAction && visualItem && G.vintageAssets?.createWorldProp &&
        ((fallback && mode !== 'throw') ||
          (CZ.weaponProfile(visualItem) && heldItems[rec.skin] && !heldItems[rec.skin].includes(variant)));
      if (!propNeeded && rearShot && mode === rec.impulse && !atlases[key].frames.actions[mode]) key = rec.skin;
      const grid = atlases[key].frames;
      lightAt(rec, pos);
      if (mode !== rec.mode || (!grid.wholeBody && key !== rec.atlas)) { rec.mode = mode; rec.age = 0; }
      const reach = fallback && ['prime','throw','fire','fireLeft','reload'].includes(mode) &&
        (crouched ? 'objectiveRaisedKneeling' : 'objectiveRaisedStanding');
      const poseFrame = reach && grid.actions[reach]
        ? {clip:reach, frame:mode === 'throw' ? 0 : 1, action:mode}
        : grid.wholeBody && rec.stride &&
          operatorFrame(rec, grid.actions, mode, locomotion, crouched, raised, jump, actionProgress);
      const readyPose = propNeeded && ['fire','fireLeft','reload'].includes(mode) &&
        grid.actions[crouched ? 'objectiveRaisedKneeling' : 'objectiveShelfStanding'];
      const clip = (hostagePose && hostageClips[mode]) ||
        grid.actions[poseFrame?.clip ?? mode] || readyPose || (mode === 'fireLeft' && grid.actions.fire) ||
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
      const tilt = loadoutOnly && grid.poles && rec.mesh.visible;
      const drawing = stream || tilt ? selectElevation(rec, key, pos, clipName, frame, stream && !loadoutOnly) : key;
      const vertical = drawing !== key;
      // The pole sheet already owns its moving reactions. While waiting
      // for that one view, don't also fetch the level supplement.
      const supplement = stream && (!loadoutOnly || atlases[key].motionReady) && !isPole(rec.band) &&
        grid.supplement && clip.strideCount && (mode === 'reload' || (mode === 'hit' && frame < clip.strideCount));
      useMotion(rec, supplement ? atlases[key] : undefined);
      if (sharedPistol) writeFrame(rec, key, grid.rearPistolRow, frame);
      else writeFrame(rec, drawing, clip.row + frame, vertical ? 0 : direction);
      if (propNeeded) fitHeldProp(rec, visualItem, variant, clip, frame, direction, clipName, grid);
      if (satchel && player.id !== hiddenId && alive && player.team === 'MRC' && objective.carrier === player.id)
        satchel.fit(rec, atlases[drawing], vertical ? 4 : direction);
      const elevation = vertical ? rec.band : 'level';
      rec.mesh.userData.elevation = elevation;
      if (vertical) {
        // A single top or underside painting rotates continuously with yaw.
        const delta = facingCamera - rec.yaw;
        rec.mesh.rotation.set(-rec.pitch, facingCamera, elevation === 'top' ? Math.PI - delta : delta, 'YXZ');
      } else {
        // A vertical level plane vanishes edge-on. Beyond 69 degrees lean
        // just enough to keep a readable silhouette at the steeper angles.
        const pitch = tilt ? Math.sign(rec.pitch) * Math.max(0, Math.abs(rec.pitch) - 69 * Math.PI / 180) : 0;
        rec.mesh.rotation.set(-pitch, facingCamera, 0, 'YXZ');
      }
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
        action: label, clip:clipName, gait:locomotion,stance: crouched || mode === 'cower' ? 'kneeling' : 'standing', item, atlas: key, direction, elevation, frame, row: rec.row, illumination: rec.lighting,
        heldProp: rec.heldProp?.visible ? variant : null});
    }
    releaseUnusedHeld();
  }

  function reset(nextMatch = match) {
    match = nextMatch;
    preparation++;
    roundHeld.clear();
    // Release failed reservations so the next freeze can retry them.
    for (const key of retainedHeld) if (!atlases[key] && !requestedAtlases.has(key)) {
      retainedHeld.delete(key);
      VintageAssets.releaseHeldActor(key);
    }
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
      const chosen = player.human || player.networkHuman !== undefined;
      const skin = player.isVip ? vipSkin(player) : chosen && skins.includes(player.skin) ? player.skin : slotSkin;
      if (!player.human) player.skin = skin;
      const rec = spawn(player, skin, false);
      records.set(player.id,rec);
      diagnostics.poses[player.id] = {};
    }
    diagnostics.actors = records.size;
    if (solo()) pinLoadouts();
    if (networkSeat) for (const key of starters) roundHeld.add(key);
    const civilians = localOnly ? [] : match.state.objective.hostages || [];
    // Keep the objective's IDs, spawns and hit volumes. Stream only the next
    // round's guests, with distinct resident skins for a slow load or rematch.
    const first = (match.state.round - 1) * civilians.length;
    const cast = rotate ? match.hostageSkins(match.state.round, match.state.objective.castSeed) : [];
    // A guest outside the regular pool can be the fourth resident sheet
    // when a rematch starts before any of the new cast has loaded.
    const reserves = rotate ? [...new Set([...match.hostagePool, ...previous])]
      .filter(skin => atlases[skin] && !cast.includes(skin))
      .sort((a,b) => previous.has(a) - previous.has(b)) : [];
    if (rotate) {
      diagnostics.hostageSkins = cast;
      if (!solo()) stageHostages();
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
    cancelUnneeded();
    for (const unsubscribe of localEvents) unsubscribe();
    root.removeFromParent();
    for (const rec of records.values()) releaseActor(rec);
    records.clear();
    roundHeld.clear();
    visibleHeld.clear();
    releaseUnusedHeld();
    satchel?.dispose();
    shadowMat.dispose(); shadowGeo.dispose(); shadowMap.dispose(); propPlane.dispose();
    diagnostics.ready = false;
  }
  reset();
  diagnostics.ready = true;
  function loadoutProgress() {
    let done = 0;
    for (const key of roundHeld) if (atlases[key]) done++;
    return {done, total:roundHeld.size};
  }
  return {root, update, reset, prepareRound, loadoutProgress, dispose, diagnostics};
}

export { createVintageActors };
