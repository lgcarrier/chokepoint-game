import { createVintageActors } from './sprites/actors.js';
import { installMatchRounds } from './match.js';
import { createDefusalBotObjectives } from './bots/defusal.js';
import { itemLabel } from './audio/scene.js';

function createDefusalLocations(G, mapName) {
  const physics = G.physics, V = G.THREE.Vector3;
  function floor(x,y,z) {
    const fy = physics.groundHeight(x,z,y + .1);
    const p = new V(x,fy,z);
    if (!Number.isFinite(fy) || !physics.canStand(p,1.8,.32))
      throw new Error(`${mapName} round point lacks standing floor: ${x},${y},${z}`);
    const n = physics.matchDebug.nearestNav(x,fy,z);
    if (!n || Math.hypot(n.x-x,n.z-z) > 1.1 || Math.abs(n.y-fy) > .3)
      throw new Error(`${mapName} round point lacks nearby navigation: ${x},${fy},${z}`);
    return {x,y:fy,z};
  }
  // Snap a small ring to the native layered graph, rejecting inaccessible and
  // obstructed samples. Cached by coarse cell for moving friendly objectives.
  const cache = new Map();
  function staging(center, perimeter=false) {
    const key=[physics.nav.revision??0,perimeter,...[center.x,center.y,center.z].map(v=>Math.round(v/3))].join(',');
    if(cache.has(key)) return cache.get(key);
    const points=[];
    const rings=perimeter?[4,9,15,21]:[4,7,10];
    for(const [index,radius] of rings.entries()) for(let i=0;i<12 && (perimeter||points.length<8);i++) {
      const angle=(perimeter?i*5+index:i)*Math.PI/6, x=center.x+Math.cos(angle)*radius, z=center.z+Math.sin(angle)*radius;
      const n=physics.matchDebug.nearestNav(x,center.y,z);
      if(!n || Math.hypot(n.x-x,n.z-z)>.85 || Math.abs(n.y-center.y)>.6 ||
         Math.hypot(n.x-center.x,n.z-center.z)<3 || points.some(p=>Math.hypot(p.x-n.x,p.z-n.z)<2)) continue;
      const point={x:n.x,y:n.y,z:n.z};
      // The tactical coordinator checks reachability from the actor after ranking posts.
      if(!physics.canStand(new V(point.x,point.y,point.z),1.8,.32) ||
         !perimeter && !physics.nav.findPath(new V(center.x,center.y,center.z),new V(point.x,point.y,point.z))) continue;
      points.push(point);
    }
    if(cache.size>=24) cache.delete(cache.keys().next().value);
    cache.set(key,points);
    return points;
  }
  return {floor, staging};
}

// Local masking is evaluated at the listening actor, even across an exposed lane.
function createWindHearing(G) {
  const earY = listener => listener.position.y + 1.6 * (listener.hitboxScale ?? 1);
  return {
    footstepHearingScale(listener) {
      const {x,z} = listener.position;
      return G.level.windAcousticsAt(x,earY(listener),z).footstepRangeScale;
    },
    gunshotHearingScale(listener, origin, distance) {
      const closeRange = 12;
      if (distance <= closeRange) return 1;
      const {x,z} = listener.position, y = earY(listener);
      const atEar = G.level.windAcousticsAt(x,y,z).excess;
      const across = G.level.windAcousticsAt((x+origin.x)/2,(y+origin.y)/2,(z+origin.z)/2).excess;
      // Only the distant part of the report has to carry over the wind.
      // Scaling its existing radius preserves weapon, suppressor and wall attenuation.
      const extraDistance = (distance-closeRange) * 1.1 * (.7*atEar + .3*across);
      return distance / (distance + extraDistance);
    },
  };
}

// Team objectives depend on public bomb state and friendly positions only.
// Enemy knowledge remains entirely in the shared finite-perception bot brain.
function installDefusalRounds(G, config, mapName, createMap) {
  if (new URLSearchParams(location.search).get('dbg') === '1') {
    G.createDefusalLocalActorPreview = () => createVintageActors(G, {match: G.matchRounds, localOnly: true});
  }
  return installMatchRounds(G, config, {
    mode: 'defusal',
    mapName,
    createMap,
    createBotObjective: createDefusalBotObjectives,
    createObjective: createDefusalPresentation,
    createActors: createVintageActors,
  });
}

function createDefusalPlantSurfaces(G, map) {
  const { Vector3 } = G.THREE;
  const physics = G.physics;
  const point = (x, y, z) => new Vector3(x, y, z);
  const copy = ({ x, y, z }) => ({ x, y, z });
  const down = point(0, -1, 0);
  const up = point(0, 1, 0);
  const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const bodyReach = 1.26;
  const siteContains = (site, position) => CZ.contains(map.sites[site], position);
  const classify = (player, hit) => {
    if (hit.surface === 'bomb_ledge') return 'ledge';
    const { x, y, z } = hit.point;
    if (map.crates?.some(({ min, max }) => Math.abs(y - max.y) < .015 &&
        x >= min.x && x <= max.x && z >= min.z && z <= max.z)) return 'crate';
    return hit.point.y > player.position.y + .32 ? 'ledge' : 'floor';
  };
  function fits(hit, yaw) {
    if (hit?.normal?.y < .96 || !hit?.normal) return false;
    // Probe the four corners of the actual world brick at its planted angle.
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    for (const x of [-.19, .19]) {
      for (const z of [-.1225, .1225]) {
        const start = point(hit.point.x + x * cos + z * sin, hit.point.y + .08,
          hit.point.z + z * cos - x * sin);
        const support = physics.raycast(start, down, .16);
        if (!support || support.normal.y < .96 ||
            Math.abs(support.point.y - hit.point.y) > .045) return false;
        start.y = Math.max(hit.point.y, support.point.y) + .004;
        if (physics.raycast(start, up, .12)) return false;
      }
    }
    return true;
  }
  function canMaintainPlant(player, site, target) {
    const { position } = target;
    return siteContains(site, position) && horizontal(player.position, position) <= bodyReach + .06 &&
      position.y >= player.position.y - .3 && position.y <= player.position.y + 1.78;
  }
  function select(player, site, stance) {
    const foot = player.position;
    const direction = player.human ? G.camera.getWorldDirection(point(0, 0, 0)) :
      point(Math.sin(player.yaw || 0), 0, Math.cos(player.yaw || 0));
    const forwardYaw = Math.atan2(direction.x, direction.z);
    const eye = player.human && G.player.eye;
    const placementEye = eye || point(foot.x, foot.y + (stance === 'kneeling' ? 1 : 1.68), foot.z);
    const yawFor = p => horizontal(foot, p) > .01 ? Math.atan2(p.x - foot.x, p.z - foot.z) : forwardYaw;
    const eligible = hit => hit && canMaintainPlant(player, site, { position: hit.point }) &&
      fits(hit, yawFor(hit.point)) &&
      physics.lineOfSight(placementEye, point(hit.point.x, hit.point.y + .145, hit.point.z));
    const sightHit = eye && physics.raycast(eye, direction, 2.14);
    let hit = sightHit;
    if (hit && Math.abs(hit.normal.y) < .2) {
      // Aiming near a top rim also works when the handle is below eye level.
      // Probe just inside the visible rim and land on a supported top face.
      const rimDepth = hit.surface === 'bomb_ledge' ? .16 : .22;
      const rimHeight = hit.point.y;
      hit = physics.raycast(point(hit.point.x - rimDepth * hit.normal.x, rimHeight + .36,
        hit.point.z - rimDepth * hit.normal.z), down, .43);
      if (hit && hit.point.y < rimHeight - .025) hit = null;
    }
    if (!eligible(hit)) hit = null;
    if (!hit && eye && site === 'A' && Math.abs(direction.y) < .22) {
      // A crouched sight line can skim the shelf's lip or hit the back wall.
      // Beyond a shelf-top hit, search just inside that same support so the
      // device fits when the aim falls a few centimetres short of the rim.
      const shelfTopHit = sightHit?.surface === 'bomb_ledge' && sightHit.normal.y > .96;
      const limit = Math.min((sightHit?.dist ?? Infinity) + (shelfTopHit ? .14 : 0), bodyReach + .06);
      for (let distance = limit - .015; distance > .32; distance -= .04) {
        const start = point(eye.x + direction.x * distance,
          eye.y + direction.y * distance + .04, eye.z + direction.z * distance);
        const shelf = physics.raycast(start, down, .12);
        if (shelf?.surface === 'bomb_ledge' && eligible(shelf)) {
          hit = shelf;
          break;
        }
      }
    }
    if (!hit) {
      // Place the brick in front of the boots when the support has room.
      const distances = player.human ? [.58, .40, 0] : [.40, 0];
      for (const distance of distances) {
        const start = point(foot.x + Math.sin(forwardYaw) * distance, foot.y + .23,
          foot.z + Math.cos(forwardYaw) * distance);
        const floor = physics.raycast(start, down, .5);
        if (eligible(floor)) {
          hit = floor;
          break;
        }
      }
    }
    if (!hit) return null;
    return { position: copy(hit.point), surface: classify(player, hit), stance: stance ?? 'standing',
      yaw: yawFor(hit.point) };
  }
  function canUseFrom(foot, eyeY, target, range) {
    const { position } = target;
    if (horizontal(foot, position) > range + 1e-8 || position.y < foot.y - .55 ||
        position.y - eyeY > .5) return false;
    return physics.lineOfSight(point(foot.x, eyeY, foot.z), point(position.x, position.y + .145, position.z));
  }
  function canUsePlantedBomb(player, target, range) {
    const foot = player.position;
    const eyeY = (player.human ? G.player?.eye?.y : null) ?? foot.y + (player.crouching ? 1 : 1.68);
    return canUseFrom(foot, eyeY, target, range);
  }
  // The floor poses reach just ahead of the boots. Allow room for the hips and
  // knees beside raised supports, where the player's capsule meets the rim.
  const raisedDistances = [.46, .65, .84, 1.08];
  const floorDistances = [.28, ...raisedDistances];
  const workDistances = target => target?.surface === 'floor' ? floorDistances : raisedDistances;
  function approachFeet(target, origin, height = 1.8, eyeHeight = 1.68, reach = bodyReach + .1) {
    const { position, yaw } = target;
    const fromTarget = origin && horizontal(origin, position) > .01 ?
      Math.atan2(origin.x - position.x, origin.z - position.z) : yaw + Math.PI;
    const feet = [];
    for (const distance of workDistances(target)) {
      if (distance > reach) continue;
      for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
        const angle = fromTarget + turn * Math.PI / 4;
        const x = position.x + Math.sin(angle) * distance;
        const z = position.z + Math.cos(angle) * distance;
        const atSupportHeight = origin && Math.abs(origin.y - position.y) < .28;
        const top = target.surface === 'floor' || atSupportHeight ? position.y + .28 : position.y - .07;
        const foot = point(x, physics.groundHeight(x, z, top), z);
        if (Number.isFinite(foot.y) && physics.canStand(foot, height, .32) &&
            canUseFrom(foot, foot.y + eyeHeight, target, reach)) feet.push(foot);
      }
    }
    return feet;
  }
  return { select, canMaintainPlant, canUsePlantedBomb, workDistances, approachFeet };
}

async function createDefusalPresentation(G, { map, getMatch, getHuman }) {
  const { Group, Vector3 } = G.THREE;
  const root = new Group();
  root.name = 'Bomb and dropped kits';
  G.scene.add(root);
  const vector = p => new Vector3(p.x, p.y, p.z);
  const objective = () => getMatch().state.objective;
  const armed = () => objective().planted && !objective().resolution;
  const surfaces = createDefusalPlantSurfaces(G, map);

  async function groundedSprite(key) {
    const prop = G.vintageAssets.createWorldProp(key);
    await prop.ready;
    prop.root.visible = false;
    root.add(prop.root);
    return prop;
  }

  const charge = await groundedSprite('c4');
  const bomb = charge.root;
  await charge.prepareBrick();
  const kits = [];
  for (const player of getMatch().state.players.filter(p => p.team === 'OPS')) {
    kits.push((await groundedSprite('defusal_kit')).root);
  }
  bomb.name = 'C4 objective';
  let nextBeep = Infinity, flashUntil = -Infinity, markerKey = '', attemptedEquip = false;
  let workPath = null;
  let approachingOperator = null;
  G.vintageAssets.approachingBrick = player => approachingOperator?.id === player.id;
  function stepToBrick(player, position, placement, dt, plantSite) {
    const from = vector(player.position);
    const distanceToBrick = Math.hypot(from.x - position.x, from.z - position.z);
    if (distanceToBrick <= surfaces.workDistances(placement)[0] + .01) return;
    const crouching = player.human ? G.player.crouching : !!player.crouching;
    const height = player.human ?
      (crouching ? G.player.tuning.crouchHeight : G.player.tuning.standHeight) : (crouching ? CZ.movement.crouchHeight : CZ.movement.standHeight);
    const eyeHeight = player.human ? G.player.eye.y - from.y : 1.68;
    if (workPath?.player !== player || workPath.position !== position || workPath.crouching !== crouching) {
      const target = placement ?? { position, surface: 'floor', yaw: player.yaw || 0 };
      workPath = { player, position, crouching, nodes: [] };
      for (const foot of surfaces.approachFeet(target, from, height, eyeHeight)) {
        if (Math.hypot(foot.x - position.x, foot.z - position.z) >= distanceToBrick - .025) continue;
        if (plantSite && !CZ.contains(map.sites[plantSite], foot)) continue;
        if (G.physics.nav.clearLine(from, foot)) {
          workPath.nodes = [foot];
          break;
        }
        if (plantSite || workPath.nodes.length) continue;
        const route = G.physics.nav.findPath(from, foot);
        if (route?.length) workPath.nodes = [...route, foot];
      }
    }
    const path = workPath.nodes;
    while (path.length > 1 && Math.hypot(path[0].x - from.x, path[0].z - from.z) < .2) path.shift();
    if (!path.length) return;
    const dx = path[0].x - from.x, dz = path[0].z - from.z, distance = Math.hypot(dx, dz);
    if (distance < .012) return;
    const speed = Math.min(3.6, distance / dt);
    G.physics.moveCapsule(from, new Vector3(dx / distance * speed, -1, dz / distance * speed),
      dt, .32, height, true);
    if (Math.hypot(from.x - player.position.x, from.z - player.position.z) > .001) approachingOperator = player;
    Object.assign(player.position, { x: from.x, y: from.y, z: from.z });
    if (player.human) G.player.pos.copy(from);
  }
  const c4Light = () => objective().resolution === 'defused' ? 'green_100' :
    armed() && getMatch().state.elapsed < flashUntil ? 'red_100' : null;
  G.vintageAssets.c4Light = c4Light;

  function groundPosition(position) {
    const y = G.physics.groundHeight(position.x, position.z, position.y + .08);
    return { ...position, y: Number.isFinite(y) ? y : position.y };
  }
  function lineOfSightToBomb(player, position) {
    const eye = vector(player.position);
    eye.y += 1.38 * (player.hitboxScale ?? 1);
    const item = vector(position);
    item.y += .12;
    return G.physics.lineOfSight(eye, item);
  }
  function eligible() {
    return G.matchRounds.canMove;
  }
  function canEquipC4() {
    const human = getHuman();
    return human?.team === 'MRC' && objective().carrier === human?.id &&
      ['freeze', 'live'].includes(getMatch().state.phase);
  }
  function interaction() {
    if (!eligible()) return null;
    const fr = window.CZMapLanguage?.language === 'fr';
    const match = getMatch(), human = getHuman(), o = match.state.objective;
    const progress = o.actor === human?.id && o.required > 0 ? o.progress / o.required : 0;
    const site = canEquipC4() && match.mode.siteFor(human);
    if (site) {
      const stance = G.player.crouching ? 'kneeling' : 'standing';
      const target = o.plantTarget ?? surfaces.select(human, site, stance);
      if (!target) return null;
      const label = 'Plant C4 at ' + site + (target ? ' · ' + target.surface : '');
      return { kind: 'plant', label, text: fr ? 'Maintenir E pour poser le C4 · ' + site : 'Hold E to ' + label.toLowerCase(), progress, target };
    }
    if (match.mode.canDefuse(human)) {
      const label = 'Defuse C4' + (human.hasDefusalKit ? ' with kit' : '');
      return { kind: 'defuse', label, text: fr ? 'Maintenir E pour désamorcer' + (human.hasDefusalKit ? ' · Trousse' : '') : 'Hold E to ' + label.toLowerCase(), progress };
    }
    if (match.mode.canRecover(human)) {
      return { kind: 'recover', label: 'Recover C4', text: fr ? 'E · Ramasser le C4' : 'E · Pick up C4', progress: 0 };
    }
    return null;
  }
  function captureInput(action) {
    const held = G.input.down('interact');
    const moving = !G.player.onGround || G.player.speed > .2 ||
      Math.hypot(G.input.move.x, G.input.move.y) > .12;
    const wantsPlant = action?.kind === 'plant' && (held || G.input.fire);
    const wantsDefuse = action?.kind === 'defuse' && held;
    const busy = (wantsPlant || wantsDefuse) && (G.cpEquipment.busy ||
      G.inventory.state().busy || G.weapon.state === 'reloading' || G.cpModes?.canFire === false);
    if (!held) attemptedEquip = false;
    if (wantsPlant && held && !moving && !busy && !attemptedEquip && G.cpEquipment.active !== 'c4') {
      attemptedEquip = true;
      void G.cpEquipment.select('c4');
    }
    const plant = wantsPlant && G.cpEquipment.active === 'c4';
    return { interact: !busy && (plant || wantsDefuse), moving, plantTarget: action?.target,
      stance: G.player.crouching ? 'kneeling' : 'standing', recoverBomb: action?.kind === 'recover' && held };
  }
  function blocksCombat() {
    return G.input.down('interact') && interaction()?.kind === 'defuse';
  }
  function drop() {
    return G.player.onGround && canEquipC4() && getMatch().drop(getHuman().id);
  }
  function reset() {
    attemptedEquip = false;
    workPath = null;
    approachingOperator = null;
    nextBeep = Infinity;
    flashUntil = -Infinity;
    markerKey = '';
    bomb.visible = false;
    for (const kit of kits) kit.visible = false;
  }
  function onEvent(event) {
    const human = getHuman();
    switch (event.type) {
      case 'bombDropped':
        if (event.player === human?.id && human.alive) G.cpEquipment.releaseRoundBomb();
        if (human?.team === 'MRC') G.hud?.message?.('C4 dropped', 2.3);
        break;
      case 'bombPickedUp':
        if (event.player === human?.id) G.hud?.message?.('You picked up the C4', 2.3);
        break;
      case 'defuseKitPickedUp':
        if (event.player === human?.id) G.hud?.message?.(itemLabel('defusal_kit')+' picked up', 2.3);
        break;
      case 'planted':
        if (event.player === human?.id) G.cpEquipment.releaseRoundBomb(true);
        G.hud?.message?.('C4 planted at site ' + event.site, 3);
        nextBeep = event.time;
        break;
      case 'defused':
        G.hud?.message?.('C4 defused', 3);
        break;
      case 'bombExploded': {
        const origin = vector(event.position).add(new Vector3(0, .35, 0));
        G.fx?.explosion?.(origin, 4);
        break;
      }
    }
  }
  function updateMarkers(o) {
    const human = getHuman();
    const site = armed() ? o.site : null;
    const dropped = human?.team === 'MRC' ? o.dropped : null;
    const key = human?.alive ? JSON.stringify([site, dropped]) : 'spectator';
    if (key === markerKey) return;
    markerKey = key;
    const markers = [];
    if (human?.alive) {
      for (const id of site ? [site] : Object.keys(map.siteGoals)) {
        markers.push({ id: 'site-' + id, short: id, kind: 'objective', pos: map.siteGoals[id] });
      }
      if (dropped) markers.push({ id: 'dropped-c4', short: 'C4', kind: 'extract', pos: dropped });
    }
    G.hud?.setMarkers?.(markers);
  }
  function update(dt) {
    const { state } = getMatch(), o = state.objective, human = getHuman();
    approachingOperator = null;
    const worker = o.actor && state.players.find(player => player.id === o.actor);
    const workTarget = worker && o.action === 'plant' ? o.plantTarget : null;
    if (workTarget && dt > 0)
      stepToBrick(worker, workTarget.position, workTarget, dt, getMatch().mode.siteFor(worker));
    else workPath = null;
    const showDefused = o.planted && o.resolution === 'defused';
    const position = armed() || showDefused ? o.position : workTarget?.position || o.dropped;
    bomb.visible = !!position;
    if (position) bomb.position.set(position.x, position.y, position.z);
    for (const [index, kit] of kits.entries()) {
      const location = o.kits[index];
      kit.visible = !!location;
      if (location) kit.position.set(location.x, location.y + .018, location.z);
    }
    G.cpEquipment.setRoundBombPose(o.actor === human?.id && o.action === 'plant' ? o.required : 0);
    if (armed() && state.elapsed + 1e-8 >= nextBeep) {
      const interval = Math.max(.15, o.fuse / getMatch().config.mp_c4timer);
      nextBeep += interval;
      if (nextBeep <= state.elapsed + 1e-8) nextBeep = state.elapsed + interval;
      flashUntil = state.elapsed + Math.min(.14, interval / 2);
      G.audio?.emitGameplaySound?.({type:'c4_tick', position});
    }
    if (position) charge.setBrick(o.planted ? o.fuse : null, c4Light(), (o.placement || workTarget)?.yaw);
    updateMarkers(o);
  }
  return {
    interaction, captureInput, canEquipC4, blocksCombat, drop,
    groundPosition, lineOfSightToBomb, reset, update, onEvent, stationaryDefuse: true,
    plantTarget: (player, site, input) => player.human
        ? input.plantTarget ?? null : surfaces.select(player, site, input.stance),
    canMaintainPlant: surfaces.canMaintainPlant, canUsePlantedBomb: surfaces.canUsePlantedBomb,
    defuseView: () => ({eye:G.player.eye, direction:G.camera.getWorldDirection(new Vector3())}),
    defuseApproaches: (target, origin) => surfaces.approachFeet(target, origin, 1.8, 1.68, getMatch().config.defuseDistance),
    diagnostics: () => ({
      errors: [], worldAsset: 'c4', kitAsset: 'defusal_kit', bombVisible: bomb.visible, bombDesign: 'brick',
      kitsVisible: kits.filter(kit => kit.visible).length,
      siteGoals: Object.fromEntries(Object.entries(map.siteGoals).map(([id, point]) => [id, { ...point }])),
    }),
  };
}

export { createDefusalPlantSurfaces, createDefusalLocations, createWindHearing, installDefusalRounds };
