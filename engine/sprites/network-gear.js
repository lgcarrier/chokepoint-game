import { grenadeIds } from '../simulation/equipment.js';
import { createGearPreload } from './gear-preload.js';

// Network actors are pooled renderer objects. Only consult them for the
// outfit used by the camera. All gear must come from this seat's packet.
function candidates(snapshot, seat, followed, skinFor, assets) {
  if (snapshot.status !== 'playing') return [];
  const { players, objective, drops } = snapshot;
  const local = players.find(p => p.id === seat);
  if (seat !== null && (!local || local.hidden)) return [];
  const actor = local?.alive ? local : players.find(p => p.id === followed);
  if (!actor?.alive || actor.hidden || (local && actor.team !== local.team)) return [];
  const kit = actor === local ? actor : actor.observation;
  const ids = new Set([actor.weapon]);
  if (kit?.inventory?.includes('combat_knife')) ids.add('combat_knife');
  for (const id of kit?.inventory ?? []) ids.add(id);
  for (const id of grenadeIds) if (kit?.grenades?.[id] > 0) ids.add(id);
  if (objective?.kind === 'defusal') {
    if (actor.team === 'OPS' && (kit?.hasDefusalKit || objective.planted || objective.kits?.length))
      ids.add('defuse');
    if (actor.team === 'MRC' && !objective.planted && (objective.carrier === actor.id || objective.dropped))
      ids.add('c4');
  }
  // A pickup is drawn with the receiving operator's sleeves. Other players'
  // stowed weapons are private, even when their held weapon is visible.
  if (actor === local) {
    for (const drop of drops ?? []) if (!drop.hidden) ids.add(drop.item);
    for (const p of players) if (!p.hidden && p.alive) ids.add(p.weapon);
  }
  const skin = skinFor?.(actor.id) || actor.skin || (actor.team === 'OPS' ? 'gi_7' : 'jackal_crew');
  const views = [];
  for (const id of ids) {
    if (!id || id === 'ballistic_shield') continue; // Not in the Frimas pack.
    const key = assets.viewKey(skin, id, actor.team);
    const held = actor === local && (id === 'combat_knife' ? kit.inventory?.includes(id) :
      grenadeIds.has(id) && kit.grenades?.[id] > 0);
    if (key) views.push({id, key, held:held ? skin : null});
  }
  return views;
}

export function createNetworkGear(T, assets, {limited = false, skinFor} = {}) {
  let active, disposed = false, planned = [];
  const suspended = () => globalThis.navigator?.connection?.saveData || globalThis.document?.hidden;
  const warmed = new Set();
  let work, busy = false, poses = [];

  // Share one idle slot with the view queue. A new first-person request
  // always precedes the next optional third-person pose.
  function schedule(viewTask) {
    if (viewTask) work = viewTask;
    if (disposed || busy || (!work && !poses.length)) return;
    busy = true;
    if (globalThis.requestIdleCallback) requestIdleCallback(run, {timeout:350});
    else setTimeout(run, 40);
  }

  async function run() {
    try {
      if (disposed) return;
      if (suspended() && planned.length) {
        planned = [];
        poses = [];
        cache.refresh();
      }
      if (work) {
        const task = work;
        work = null;
        await task();
      } else {
        const pose = poses.shift();
        if (!pose || suspended()) return;
        const {held:skin, id} = pose;
        const key = skin + '-' + id;
        if (warmed.has(key)) return;
        const roster = await assets.getRoster();
        if (!planned.includes(pose) || suspended() || !roster.heldItems?.[skin]?.includes(id)) return;
        await assets.loadHeldActor(T,key);
        warmed.add(key);
      }
    } catch { /* The normal renderer can retry a missing pose on demand. */ }
    finally { busy = false; schedule(); }
  }

  const cache = createGearPreload({
    limited, schedule,
    candidates:() => planned,
    pinned:() => [active],
    load:(id,key) => assets.loadView(T,id,key),
    release:(key,atlas) => assets.releaseView(key,atlas),
    prefetch:key => assets.prefetchView(key),
  });

  function update(snapshot, seat, followed) {
    if (disposed) return;
    const next = suspended() ? [] : candidates(snapshot,seat,followed,skinFor,assets);
    // Position, ammo and timing updates should never restart the idle queue.
    if (next.length === planned.length && next.every((v,i) =>
      v.key === planned[i].key && v.held === planned[i].held)) return;
    planned = next;
    poses = assets.loadHeldActor && assets.getRoster ? planned.filter(({held,id}) =>
      held && (!limited || id === 'combat_knife') && !warmed.has(held + '-' + id)) : [];
    cache.refresh();
  }

  async function acquire(id, key) {
    if (disposed) throw Error('Network gear disposed');
    active = key;
    return cache.acquire(id,key);
  }

  function dispose() {
    disposed = true;
    planned = [];
    poses = [];
    work = null;
    cache.dispose();
  }
  return {update, acquire, dispose};
}
