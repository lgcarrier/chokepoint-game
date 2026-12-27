import { CPEquipmentRules, grenadeIds } from '../simulation/equipment.js';

// Rank the current roster, not the armory. A takeover uses the local player's
// chosen uniform for that side, so all candidates use the same view resolver.
export function gearCandidates(rounds, practice = false) {
  if (!rounds) return practice ? ['combat_knife'] : [];
  const { human, state, lineup } = rounds;
  if (!human || (!human.alive && lineup.takeover === 'off')) return [];
  const ids = new Set();
  if (human.alive) {
    if (human.inventory.includes('combat_knife')) ids.add('combat_knife');
    for (const id of human.inventory) ids.add(id);
    for (const id of grenadeIds) if (human.grenades[id]) ids.add(id);
    if (rounds.mode === 'defusal' && human.team === 'MRC' && !state.objective.planted) ids.add('c4');
  }
  const bots = state.players.filter(p => p.alive && !p.human);
  const allies = lineup.takeover === 'off' ? [] : bots.filter(p => p.team === human.team);
  if (!human.alive && allies.length) {
    const next = lineup.takeover === 'manual' && allies.includes(rounds.watched) ? rounds.watched : allies[0];
    ids.add(next.weapon);
    for (const id of next.inventory) ids.add(id);
    for (const id of grenadeIds) if (next.grenades[id]) ids.add(id);
  }
  const distance = ({position:p}) => Math.hypot(p.x-human.position.x,p.y-human.position.y,p.z-human.position.z);
  for (const drop of [...state.drops].sort((a,b) => distance(a)-distance(b))) ids.add(drop.item);
  for (const ally of allies) ids.add(ally.weapon);
  const counts = new Map();
  for (const bot of bots) for (const id of bot.inventory)
    counts.set(id, (counts.get(id) || 0) + (bot.weapon === id ? 2 : 1));
  for (const [id] of [...counts].sort((a,b) => b[1]-a[1])) ids.add(id);
  return [...ids].filter(Boolean);
}

export function gearViewKey(assets, operator, human, id) {
  if (id !== 'ballistic_shield') return assets.viewKey(operator.skin, id, operator.team);
  const companion = CPEquipmentRules.ballisticShieldCompanion(human.weapon, human.inventory);
  return assets.viewKey(operator.skin, id, operator.team, companion, !!human.ammo[companion]?.silenced);
}

// Conservative upper bounds for both RGBA layers, verified against the
// packaged WebPs in tests. Keep oversized views compressed until requested.
export function viewMiB(id) {
  if (grenadeIds.has(id)) return 20;
  if (id === 'combat_knife') return 24;
  if (id === 'c4') return 32;
  if (id === 'apex_338') return 113; // NAVTAC and Cold Front reach 112.64 MiB with the shared rifle.
  if (id === 'kestrel_m4') return 96;
  if (id === 'arden_57') return 81; // VIP arms and the shared pistol decode to 80.6 MiB.
  if (id === 'moretti_twin_40' || id === 'rh_45_covert') return Infinity;
  return 80;
}

function idle(callback) {
  if (globalThis.requestIdleCallback) requestIdleCallback(callback, {timeout:350});
  else setTimeout(callback, 40);
}

// Only an explicit equip may promote a speculative view into the player's
// active cache. The renderer never observes a speculative completion.
export function createGearPreload({ candidates, pinned, load, release, prefetch, limited, schedule = idle }) {
  const views = new Map(), pending = new Map(), warm = new Map(), compressed = new Set();
  let dirty = false, scheduled = false, disposed = false, running = null, queue = [];

  function retain(key, atlas) {
    if (disposed) { release(key, atlas); return atlas; }
    views.delete(key);
    views.set(key, atlas);
    const protectedKeys = pinned();
    const recent = [...views.keys()].filter(k => !protectedKeys.includes(k));
    for (const old of recent.slice(0, -2)) {
      release(old, views.get(old));
      views.delete(old);
    }
    return atlas;
  }

  function acquire(id, key) {
    if (!key || disposed) return;
    if (views.has(key)) return retain(key, views.get(key));
    if (pending.has(key)) return pending.get(key);
    if (warm.has(key)) {
      const atlas = retain(key, warm.get(key));
      warm.delete(key);
      return atlas;
    }
    // If the player wins the race, share the in-flight decode. An unsuccessful
    // speculative read must not consume the normal equip attempt.
    const join = running?.key === key;
    if (join) running.claimed = true;
    let read = join && running.decode ? running.promise : load(id,key);
    if (join) read = read.catch(() => load(id,key));
    const task = read.then(atlas => retain(key,atlas)).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  }

  function plan() {
    dirty = false;
    queue = [];
    let budget = limited ? 64 : 128, downloads = limited ? 2 : 5;
    const keep = new Set(), bytes = new Set();
    for (const {id,key} of candidates()) {
      if (!key || views.has(key) || pending.has(key) || keep.has(key) || bytes.has(key)) continue;
      const cost = viewMiB(id);
      if (cost <= budget) {
        budget -= cost;
        keep.add(key);
        if (!warm.has(key)) queue.push({id,key,decode:true});
      } else if (downloads > 0) {
        downloads--;
        bytes.add(key);
        if (!compressed.has(key)) queue.push({id,key,decode:false});
      }
    }
    for (const [key,atlas] of warm) if (!keep.has(key)) {
      release(key, atlas);
      warm.delete(key);
    }
    for (const key of compressed) if (!bytes.has(key)) compressed.delete(key);
  }

  // Coalesce purchases (including autobuy), team changes and dropped items.
  // Never wait on speculative work in the match loop or start a second group.
  function pump() {
    if (disposed || scheduled || running || (!dirty && !queue.length)) return;
    scheduled = true;
    schedule(async () => {
      scheduled = false;
      if (disposed) return;
      if (dirty) plan();
      const next = queue.shift();
      if (!next) return;
      const {id,key,decode} = next;
      if (views.has(key) || pending.has(key)) { pump(); return; }
      running = next;
      try {
        next.promise = decode ? load(id,key) : prefetch(key);
        const atlas = await next.promise;
        if (decode && !next.claimed) {
          if (disposed) release(key, atlas);
          else warm.set(key, atlas);
        } else if (!decode && !disposed) compressed.add(key);
      } catch { /* Normal equip remains available on a cache miss. */ }
      finally { running = null; pump(); }
    });
  }

  return {
    views, acquire,
    refresh() { dirty = true; pump(); },
    dispose() {
      disposed = true;
      for (const cache of [views,warm]) {
        for (const [key,atlas] of cache) release(key, atlas);
        cache.clear();
      }
      compressed.clear();
      queue = [];
    },
  };
}
