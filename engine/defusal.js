import { createWindHearing, createDefusalLocations, createDefusalPlantSurfaces as createSurfaces } from './simulation/defusal.js';
import { createVintageActors } from './sprites/actors.js';
import { installMatchRounds } from './match.js';
import { createDefusalBotObjectives } from './bots/defusal.js';
import { itemLabel } from './audio/scene.js';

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

// Adapt the native player's eye, view and capsule to the shared placement
// solver. These references may change during a round reset.
function createDefusalPlantSurfaces(G, map) {
  return createSurfaces(G, map, {
    player: () => G.player,
    direction: out => G.camera.getWorldDirection(out),
  });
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
  const ground = G.vintageAssets.groundWeapons;
  const groundKit = ground?.has('defusal_kit'), groundC4 = ground?.has('c4');
  const kits = [];
  // A lineup change or halftime can enlarge the defending team.
  for (let i = 0; !groundKit && i < getMatch().config.teamSize; i++) {
    kits.push((await groundedSprite('defusal_kit')).root);
  }
  // Guest snapshots replace position objects. Preserve the pose and mesh
  // across packets, including two kits at the same coordinates.
  const loose = new Map();
  function clearLoose(key,instance) {
    instance.root.removeFromParent();
    instance.dispose();
    loose.delete(key);
  }
  function syncLoose(seed) {
    const {state} = getMatch(), o = state.objective;
    if (!loose.size && !o.dropped && !o.kits.length) return;
    const keys = new Set();
    function place(item,position) {
      let key = [item,position.x,position.y,position.z].join('/');
      while (keys.has(key)) key += '+';
      keys.add(key);
      if (loose.has(key)) return;
      const instance = ground.create({item,position},state,seed);
      root.add(instance.root);
      loose.set(key,instance);
    }
    if (groundC4 && o.dropped) place('c4',o.dropped);
    if (groundKit) for (const point of o.kits) place('defusal_kit',point);
    for (const [key,instance] of loose) if (!keys.has(key)) clearLoose(key,instance);
  }
  bomb.name = 'C4 objective';
  let nextBeep = Infinity, flashUntil = -Infinity, markerKey = '', attemptedEquip = false;
  let approachingOperator = null;
  G.vintageAssets.approachingBrick = player => approachingOperator?.id === player.id;
  const c4Light = () => objective().resolution === 'defused' ? 'green_100' :
    armed() && getMatch().state.elapsed < flashUntil ? 'red_100' : null;
  G.vintageAssets.c4Light = c4Light;

  const { groundPosition, lineOfSightToBomb } = surfaces;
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
      return { kind: 'recover', label: 'Recover C4', text: fr ? 'E · Ramasser le C4' : 'E · Pick up C4', progress: 0, grounded:groundC4 };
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
    surfaces.reset();
    approachingOperator = null;
    nextBeep = Infinity;
    flashUntil = -Infinity;
    markerKey = '';
    bomb.visible = false;
    for (const [key,instance] of loose) clearLoose(key,instance);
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
        G.hud?.message?.(event.site ? 'C4 planted at site ' + event.site : 'C4 planted', 3);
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
    approachingOperator = surfaces.stepPlanter(getMatch(), dt);
    const workTarget = o.actor && o.action === 'plant' ? o.plantTarget : null;
    const showDefused = o.planted && o.resolution === 'defused';
    // Planted charges retain their timer, status light and work animation.
    const position = armed() || showDefused ? o.position : workTarget?.position || (!groundC4 && o.dropped);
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
      if (position) G.audio?.emitGameplaySound?.({type:'c4_tick', position});
    }
    if (position) charge.setBrick(o.planted ? o.fuse : null, c4Light(), (o.placement || workTarget)?.yaw);
    updateMarkers(o);
    return approachingOperator;
  }
  return {
    interaction, captureInput, canEquipC4, blocksCombat, drop, syncLoose,
    groundPosition, lineOfSightToBomb, reset, update, onEvent, stationaryDefuse: true,
    plantTarget: (player, site, input) => player.human
        ? input.plantTarget ?? null : surfaces.select(player, site, input.stance),
    canMaintainPlant: surfaces.canMaintainPlant, canUsePlantedBomb: surfaces.canUsePlantedBomb,
    defuseView: () => ({eye:G.player.eye, direction:G.camera.getWorldDirection(new Vector3())}),
    defuseApproaches: (target, origin) => surfaces.approachFeet(target, origin, 1.8, 1.68, getMatch().config.defuseDistance),
    diagnostics: () => ({
      errors: [], worldAsset: 'c4', kitAsset: 'defusal_kit', bombVisible: bomb.visible || !!(groundC4 && objective().dropped),
      bombDesign: groundC4 && objective().dropped ? 'profile' : 'brick',
      kitsVisible: groundKit ? objective().kits.length : kits.filter(kit => kit.visible).length,
      siteGoals: Object.fromEntries(Object.entries(map.siteGoals).map(([id, point]) => [id, { ...point }])),
    }),
  };
}

export { createDefusalPlantSurfaces, createDefusalLocations, createWindHearing, installDefusalRounds };
