// Fixed, public artwork only. No future purchases, team economy or opponent
// positions enter this list. Both clients use the same versioned asset loader.
const common = {OPS:['kestrel_m4','bauer_a77'], MRC:['kron_552','m10_micro']};

export function matchArtPlan(roster, firearms, skin, team, viewKey) {
  const actors = Object.entries(common).flatMap(([side, weapons]) =>
    roster[side].flatMap(outfit => weapons.map(id => outfit + '-' + id)));
  const views = [...new Set(firearms.map(id => viewKey(skin,id,team)))];
  if (views.some(key => !key)) throw Error('Unknown operator uniform');
  return {actors, views};
}

// Report completed sets, including browser cache hits. The value describes
// readiness, not wire bytes. Keep download concurrency below a full origin.
export async function prepareSets(sets, onProgress, signal) {
  let index = 0, done = 0, failed = false;
  const report = phase => onProgress?.({phase,done,total:sets.length});
  report(sets[0]?.phase);
  async function worker() {
    while (!signal?.aborted && index < sets.length) {
      const job = sets[index++];
      let loaded = false;
      for (let i = 0; i < 2 && !signal?.aborted; i++) {
        const timer = new AbortController();
        const cancel = () => timer.abort();
        const timeout = setTimeout(cancel, 90000);
        signal?.addEventListener('abort',cancel,{once:true});
        try {
          await job.load(timer.signal);
          if (!timer.signal.aborted) { loaded = true; break; }
        } catch (error) {
          if (i && !signal?.aborted) console.warn('Match art', error);
        } finally {
          clearTimeout(timeout);
          signal?.removeEventListener('abort',cancel);
        }
      }
      if (signal?.aborted) return;
      if (!loaded) failed = true;
      else { done++; report(job.phase); }
    }
  }
  await Promise.all(Array.from({length:4},worker));
  return !signal?.aborted && !failed;
}

export function installMatchPreload(G, assets) {
  const network = 'localMatch' in G.params || 'private' in G.params;
  const enabled = !navigator.connection?.saveData &&
    !['playback','bench','inspect','shot','pilot'].some(k => k in G.params);
  const gear = G.vintageAssets;
  let completedSkin, sharedReady = false;
  gear.prepareMatch = async (skin,team,report,signal) => {
    if (signal?.aborted) return false;
    const tasks = [];
    if (network) tasks.push({phase:'equipment',load:async () => {
      if (await gear.prepareGear() === false) throw Error('World equipment unavailable');
    }});
    if (enabled && completedSkin !== skin) {
      const roster = await assets.getRoster();
      const {actors,views} = matchArtPlan(roster,G.cp.firearms,skin,team,assets.viewKey);
      if (!sharedReady) for (const key of actors)
        tasks.push({phase:'operators', load:s => assets.prefetchHeld(key,s)});
      for (const key of views) tasks.push({phase:'weapons',load:s => assets.prefetchView(key,s)});
    }
    if (!tasks.length) return true;
    const ready = await prepareSets(tasks,report,signal);
    if (ready) { completedSkin = skin; sharedReady = true; }
    return ready;
  };
  // If the player chooses another uniform on the title screen or switches
  // sides at halftime, warm the new sleeves before the next live clock.
  let pending, owner;
  gear.prepareUniform = (report) => {
    const {skin,team} = gear.operator;
    if (network || !enabled || completedSkin === skin && !pending) return;
    if (pending?.skin === skin) return pending.work;
    owner?.abort();
    owner = new AbortController();
    const work = gear.prepareMatch(skin,team,report,owner.signal).finally(() => {
      if (pending?.work === work) pending = null;
    });
    pending = {skin,work};
    return work;
  };

  // Use the results screen for at most two additional compressed sheets.
  // Retained weapons are already decoded. Stop guessing as soon as bots buy.
  let intermission;
  const staged = new Set();
  gear.endIntermission = () => { intermission?.abort(); intermission = null; };
  gear.stageNextRound = (players,half) => {
    if (!enabled || network || G.matchQA?.manual || document.hidden) return;
    gear.endIntermission();
    intermission = new AbortController();
    const {signal} = intermission;
    const keys = new Set();
    for (const p of players) {
      if (p.human || p.isVip || !p.skin || !common[p.team]) continue;
      const pistol = p.team === 'OPS' ? 'rh_45_covert' : 'volk_9x19';
      const guess = half ? pistol : p.team === 'OPS' ? 'moretti_auto12' : 'rh_sub5';
      const key = p.skin + '-' + guess;
      if (!staged.has(key) && (half || !p.alive || p.weapon === pistol)) keys.add(key);
      if (keys.size === 2) break;
    }
    for (const key of keys) assets.prefetchHeld(key,signal).then(() => {
      if (!signal.aborted) staged.add(key);
    }).catch(() => {}); // Speculation cannot delay the next round.
  };
}
