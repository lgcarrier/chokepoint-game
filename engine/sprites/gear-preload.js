import { CPEquipmentRules, grenadeIds } from '../simulation/equipment.js';

// The active kit is a short list of decoded views. Its size is independent
// of the separate budget for possible pickups. A player can defuse without
// a kit and can pick up the charge after their teammate drops it.
export function carriedGear(actor, kit, objective) {
  const ids = new Set([actor.weapon, ...(kit?.inventory ?? [])]);
  for (const id of grenadeIds) if (kit?.grenades?.[id] > 0) ids.add(id);
  if (objective?.kind === 'defusal') {
    if (actor.team === 'OPS') ids.add('defuse');
    if (actor.team === 'MRC' && !objective.planted) ids.add('c4');
  }
  return [...ids].filter(Boolean);
}

// Replacements bought at spawn leave the old gun on the ground. A bot can
// pick it up as soon as the freeze ends. The network host supplies the
// corresponding IDs separately, without disclosing hidden drop positions.
export function friendlyDropItems(players, owner, drops) {
  if (!owner?.alive || !drops?.length) return [];
  const team = new Set(players.filter(p => p.alive && p.team === owner.team).map(p => p.id));
  return [...new Set(drops.filter(d => d.owner != null && team.has(d.owner)).map(d => d.item))];
}

// The death camera uses the followed operator's sleeves, including during a
// switch to a previously holstered gun. A takeover instead uses the player's
// saved uniform. A network seat may use only its own authorized preview IDs,
// never private inventories or observations from a previous spectator frame.
export function spectatorViews(assets, players, owner, {
  objective, takeoverSkin, networkSkin, localSkin, teamDropItems = [],
} = {}) {
  const entries = new Map();
  if (!owner?.alive || owner.hidden) return [];
  for (const p of players) {
    if (!p.alive || p.hidden || p.team !== owner.team || (p !== owner && p.human && !networkSkin)) continue;
    const skin = (p === owner && localSkin) || networkSkin?.(p) || p.skin || (p.team === 'OPS' ? 'gi_7' : 'jackal_crew');
    // Carried local gear is already pinned separately.
    const items = p === owner ? [] : networkSkin
      ? [p.weapon, ...(p.spectatorItems ?? [p.economy?.primary])]
      : carriedGear(p,p,objective);
    if (!p.isVip) items.push(...teamDropItems);
    const uniforms = new Set([skin, takeoverSkin?.(p)]);
    for (const id of items) {
      if (!id || networkSkin && id === 'ballistic_shield') continue;
      for (const uniform of uniforms) {
        if (!uniform) continue;
        const key = gearViewKey(assets,{skin:uniform,team:p.team},p,id);
        if (key) entries.set(key,{id,key});
      }
    }
  }
  return [...entries.values()];
}

// Rank the current roster, not the armory. A takeover uses the local player's
// chosen uniform for that side, so all candidates use the same view resolver.
export function gearCandidates(rounds, practice = false) {
  if (!rounds) return practice ? ['combat_knife','c4',...grenadeIds] : [];
  const { human, state, lineup } = rounds;
  if (!human || (!human.alive && lineup.takeover === 'off')) return [];
  const ids = new Set();
  if (human.alive) {
    if (human.inventory.includes('combat_knife')) ids.add('combat_knife');
    for (const id of human.inventory) ids.add(id);
    for (const id of grenadeIds) if (human.grenades[id]) ids.add(id);
    if (rounds.mode === 'defusal' && human.team === 'MRC' && !state.objective.planted) ids.add('c4');
    // Grenades can be purchased and used within a few frames. Put the
    // player's own grenades first, then the other two or three options.
    if (!human.isVip) for (const id of grenadeIds) ids.add(id);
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
  const companion = CPEquipmentRules.ballisticShieldCompanion(human.weapon, human.inventory ?? []);
  return assets.viewKey(operator.skin, id, operator.team, companion, !!human.ammo?.[companion]?.silenced);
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
export function createGearPreload({ candidates, pinned, load, release, prefetch, limited, schedule = idle,
  canStart = () => true, downloadLimit = limited ? 2 : 5, recentLimit = 2 }) {
  const views = new Map(), pending = new Map(), warm = new Map(), compressed = new Set();
  let dirty = false, scheduled = false, disposed = false, running = null, queue = [];
  let resolveReady, ready, controller, batch;

  function trim(limit = recentLimit) {
    const protectedKeys = new Set(pinned());
    const recent = [...views.keys()].filter(k => !protectedKeys.has(k));
    for (const old of recent.slice(0, Math.max(0,recent.length-limit))) {
      release(old, views.get(old));
      views.delete(old);
    }
  }

  // A different lineup should not inherit the previous round's large
  // recently equipped views. Unused title guesses can go after deployment.
  function releaseUnused() {
    trim(0);
    for (const [key,atlas] of warm) release(key,atlas);
    warm.clear();
  }

  function retain(key, atlas) {
    if (disposed) { release(key, atlas); return atlas; }
    views.delete(key);
    views.set(key, atlas);
    trim();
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

  // Pin through the caller's authoritative inventory, so a switch or refund
  // can release old views even if there is no new item to request. Acquire
  // joins foreground equips and promotes a completed speculative decode.
  async function requireViews(entries) {
    if (disposed) return false;
    trim();
    const needed = new Map(entries.map(({id,key}) => [key,id]));
    if (batch && needed.size === batch.keys.size && [...needed.keys()].every(key => batch.keys.has(key)))
      return batch.work;
    // A complete team can have dozens of HD layers. Limit concurrent
    // decoders, stop issuing obsolete work after a new buy, and let any
    // requests already in flight finish before confirming the final kit.
    const current = batch = {keys:needed};
    const todo = needed.entries();
    async function worker() {
      for (const [key,id] of todo) {
        if (disposed || current !== batch) break;
        try { await acquire(id,key); } catch { /* Missing views fail the check below. */ }
      }
    }
    const jobs = [...pending.values(), ...Array.from({length:limited ? 2 : 4},worker)];
    current.work = Promise.allSettled(jobs).then(() => {
      if (disposed || batch !== current) return false;
      batch = null;
      return [...needed.keys()].every(key => views.has(key));
    });
    return current.work;
  }

  function plan() {
    dirty = false;
    queue = [];
    let budget = limited ? 64 : 128, downloads = downloadLimit;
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

  // A deployment can join the current queue. A change of side before that
  // queue finishes must include the replacement kit in the same wait.
  function finish() {
    resolveReady?.();
    ready = resolveReady = undefined;
  }
  function cancelPreparation() {
    dirty = false;
    queue = [];
    controller?.abort();
    controller = undefined;
    finish();
  }
  function prepare() {
    if (disposed) return;
    if (!ready) ready = new Promise(resolve => { resolveReady = resolve; });
    const tasks = [ready, ...pending.values()];
    // Compressed entries may have aged out of the byte cache between
    // rounds. Reconfirm them there before accepting this lineup.
    compressed.clear();
    dirty = true;
    pump();
    return Promise.allSettled(tasks);
  }

  // Coalesce purchases, team changes and dropped items. A queued callback
  // can outlast the countdown, so recheck before starting each new request.
  function pump() {
    if (disposed || scheduled || running) return;
    if (!dirty && !queue.length) return finish();
    scheduled = true;
    schedule(async () => {
      scheduled = false;
      if (disposed) return;
      if (!canStart()) {
        return cancelPreparation();
      }
      if (dirty) plan();
      const next = queue.shift();
      if (!next) return finish();
      const {id,key,decode} = next;
      if (views.has(key) || pending.has(key)) { pump(); return; }
      running = next;
      try {
        const {signal} = controller ??= new AbortController();
        next.promise = decode ? load(id,key,signal) : prefetch(key,signal);
        const atlas = await next.promise;
        if (decode && !next.claimed) {
          if (disposed || signal.aborted) release(key, atlas);
          else warm.set(key, atlas);
        } else if (!decode && !disposed && !signal.aborted) compressed.add(key);
      } catch { /* Normal equip remains available on a cache miss. */ }
      finally { running = null; pump(); }
    });
  }

  return {
    views, acquire, requireViews, prepare, cancelPreparation, releaseUnused,
    refresh() { dirty = true; pump(); },
    dispose() {
      disposed = true;
      for (const cache of [views,warm]) {
        for (const [key,atlas] of cache) release(key, atlas);
        cache.clear();
      }
      compressed.clear();
      cancelPreparation();
    },
  };
}
