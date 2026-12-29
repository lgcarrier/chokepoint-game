import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { loadSound } from './packs.js';

async function loadManifest(url, signal) {
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error(url.pathname + ' HTTP ' + response.status);
  return response.json();
}

// A failed manifest must not release the loading screen while its paired
// audio file is still downloading or decoding.
async function loadPair(index, samples) {
  const pair = await Promise.allSettled([index, samples]);
  for (const result of pair) if (result.status === 'rejected') throw result.reason;
  return pair.map(result => result.value);
}

// Preload each clip once and choose from decoded takes synchronously at playback.
(function (root) {
  'use strict';

  function hash(key) {
    let seed = 2166136261;
    for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
    return seed >>> 0;
  }

  function create(ctx, {baseURL, materials} = {}) {
    const controller = new root.AbortController();
    const requested = materials == null ? null : new Set(materials);
    const families = new Map(), cursors = new Map(), gains = new Map();
    const progress = {state:'loading', loaded:0, failed:0};
    const cancelled = () => controller.signal.aborted;
    async function preload() {
      try {
        const base = new root.URL(baseURL, root.document?.baseURI ?? root.location?.href);
        if (!base.pathname.endsWith('/')) base.pathname += '/';
        const manifest = await loadManifest(new root.URL('manifest.json', base), controller.signal);
        if (cancelled()) return;
        if (manifest?.version !== 1 || !manifest.materials || typeof manifest.materials !== 'object')
          throw new Error('Invalid footstep bank manifest');
        const files = new Map();
        for (const [material, sides] of Object.entries(manifest.materials)) {
          if (requested && !requested.has(material)) continue;
          const db = manifest.playbackGainDb?.[material];
          if (Number.isFinite(db)) gains.set(material, 10 ** (db / 20));
          for (const side of ['left','right']) {
            if (!Array.isArray(sides?.[side])) continue;
            const paths = new Set(sides[side].filter(path =>
              typeof path === 'string' && /^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.wav$/i.test(path)));
            const entries = [...paths].map(path => {
              if (!files.has(path)) files.set(path, {path, buffer:null});
              return files.get(path);
            });
            families.set(material + '/' + side, entries);
          }
        }
        // Limit concurrent downloads and decodes on the game document.
        const pending = [...files.values()].values();
        async function loadFiles() {
          for (const entry of pending) {
            if (cancelled()) return;
            try {
              const buffer = await loadSound(ctx, new root.URL(entry.path, base), controller.signal);
              if (cancelled()) return;
              if (buffer.numberOfChannels !== 1 || !buffer.length) throw new Error('Invalid footstep WAV');
              entry.buffer = buffer;
              progress.loaded++;
            } catch {
              if (!cancelled()) progress.failed++;
            }
          }
        }
        await Promise.all(Array.from({length:Math.min(8, files.size)}, loadFiles));
        if (cancelled()) return;
        for (const [key, entries] of families) families.set(key, entries.filter(take => take.buffer));
        progress.state = progress.loaded ? 'ready' : 'unavailable';
      } catch {
        if (!cancelled()) progress.state = 'unavailable';
      }
    }

    function pick(actor, material, side) {
      if (progress.state !== 'ready') return null;
      const key = material + '/' + side;
      const takes = families.get(key);
      if (!takes?.length) return null;
      if (!cursors.has(actor)) cursors.set(actor, new Map());
      const contacts = cursors.get(actor);
      if (!contacts.has(key)) contacts.set(key, {
        seed:hash(String(actor?.id ?? actor) + '/' + key), bag:[], previous:null
      });
      const cursor = contacts.get(key);
      if (!cursor.bag.length) {
        cursor.bag = takes.slice();
        for (let i = takes.length - 1; i > 0; i--) {
          cursor.seed = (Math.imul(cursor.seed, 1664525) + 1013904223) >>> 0;
          const j = Math.floor((cursor.seed / 4294967296) * (i + 1));
          [cursor.bag[i], cursor.bag[j]] = [cursor.bag[j], cursor.bag[i]];
        }
        const last = takes.length - 1;
        if (last > 0 && cursor.bag[last] === cursor.previous)
          [cursor.bag[0], cursor.bag[last]] = [cursor.bag[last], cursor.bag[0]];
      }
      cursor.previous = cursor.bag.pop();
      return cursor.previous;
    }

    return {
      ready:preload(), pick, expects:material => !requested || requested.has(material),
      gainFor:material => gains.get(material) ?? 1,
      diagnostics:() => ({...progress}),
      reset:() => cursors.clear(),
      cancelPreload() {
        if (progress.state !== 'loading') return;
        controller.abort();
        for (const [key, entries] of families) families.set(key, entries.filter(take => take.buffer));
        progress.state = progress.loaded ? 'ready' : 'unavailable';
      },
      dispose() {
        controller.abort();
        progress.state = 'disposed';
        families.clear();
        cursors.clear();
      }
    };
  }

  root.createCPFootstepBank = create;
})(globalThis);

// Recorded reload parts shared by listener, world actors and the practice range.
// Each model selects its magazine, action and speed independently of its shot.
globalThis.createCPHandlingBank = function createCPHandlingBank(ctx, base) {
  const profiles = {
    // [magazine or shell, slide or bolt, playback rate]
    volk_9x19:       ['falcon_50', 'falcon_50', 1.19],
    rh_45_covert:    ['falcon_50', 'falcon_50', 1.06],
    kron_p28:        ['falcon_50', 'falcon_50', 1.13],
    falcon_50:       ['falcon_50', 'falcon_50', 1],
    moretti_twin_40: ['bauer_a77', 'falcon_50', 1.08],
    arden_57:        ['rafale_556', 'falcon_50', 1.16],
    moretti_12g:     ['moretti_12g', null, 1],
    moretti_auto12:  ['moretti_auto12', null, 1],
    m10_micro:       ['falcon_50', 'kz_47', 1.18],
    bauer_s9:        ['bauer_a77', 'rafale_556', 1.15],
    rh_sub5:         ['rafale_556', 'kz_47', 1.11],
    rh_u45:          ['falcon_50', 'bauer_a77', 1.04],
    arden_r90:       ['bauer_a77', 'bauer_a77', 1.19],
    sentinel_556:    ['bauer_a77', 'kz_47', 1.07],
    rafale_556:      ['rafale_556', 'rafale_556', 1],
    kz_47:           ['kz_47', 'kz_47', 1],
    kestrel_m4:      ['rafale_556', 'bauer_a77', .94],
    kron_552:        ['kz_47', 'rafale_556', 1.05],
    bauer_a77:       ['bauer_a77', 'bauer_a77', 1],
    bauer_recon:     ['rafale_556', 'apex_338', 1.10],
    apex_338:        ['apex_338', 'apex_338', 1],
    rh_308_auto:     ['apex_338', 'kz_47', 1.03],
    kron_550_dmr:    ['kz_47', 'bauer_a77', .95],
    arden_saw249:    ['apex_338', 'kz_47', .84]
  };
  const controller = new AbortController(), clips = new Map(), cursors = new Map();
  let state = 'loading', last = null;
  async function preload() {
    try {
      const [manifest, source] = await loadPair(
        loadManifest(new URL('handling.json?v=1',base),controller.signal),
        loadSound(ctx,new URL('handling.wav?v=1',base),controller.signal)
      );
      if (controller.signal.aborted) return;
      const scale = source.sampleRate / manifest.rate;
      if (manifest.version !== 1 || manifest.rate !== 24000 || source.numberOfChannels !== 1 ||
          Math.abs(source.length - manifest.frames * scale) > 1) throw new Error('Invalid handling bank');
      const pcm = source.getChannelData(0);
      for (const [key, offsets] of Object.entries(manifest.clips)) {
        if (offsets.length !== 2) throw new Error('Missing handling take');
        clips.set(key,offsets.map(([at,length]) => {
          const start = Math.round(at * scale), end = Math.round((at+length) * scale);
          if (!(start >= 0 && end > start && end <= pcm.length+1)) throw new Error('Invalid handling take');
          const clip = ctx.createBuffer(1,end-start,source.sampleRate);
          clip.copyToChannel(pcm.subarray(start,end),0);
          return clip;
        }));
      }
      state = 'ready';
    } catch (error) {
      if (controller.signal.aborted) return;
      clips.clear();
      state = 'fallback';
      console.warn('Using procedural handling sounds',error);
    }
  }
  function pick(event) {
    if (state !== 'ready') return null;
    const {type,weapon} = event;
    let key = type, pitch = 1;
    if (type !== 'shield_block') {
      if (!type.startsWith('reload_') || !Object.hasOwn(profiles,weapon)) return null;
      const [magazine,action,speed] = profiles[weapon];
      const cue = type === 'reload_bolt' && event.empty === false ? 'settle' : type;
      key = (type === 'reload_bolt' ? action : magazine)+'/'+cue;
      pitch = speed;
    }
    const takes = clips.get(key);
    if (!takes) return null;
    // An intervening bot reload must not repeat the player's previous take.
    const actor = event.source?.id ?? event.sourceId ?? 'local';
    const cursor = actor+'/'+weapon+'/'+key;
    const index = cursors.get(cursor) ?? 0;
    cursors.set(cursor,1-index);
    last = {weapon,key,index,pitch,actor};
    return {buffer:takes[index],pitch};
  }
  function reset() { cursors.clear(); last = null; }
  return {
    ready:preload(), pick, reset,
    diagnostics:()=>({state,last,groups:clips.size}),
    cancelPreload(){if(state==='loading'){controller.abort();state='fallback';}},
    dispose(){controller.abort();reset();clips.clear();state='disposed';}
  };
};

// The Auto-12 recording is just the port and slide. Blend it with the
// pressure wave without modifying the shared shotgun waveform.
export function mixAutoReport(ctx, layer, variant) {
  const core = CPAudioSFX.buffer(ctx,{type:'shot',weapon:'moretti_auto12'},variant);
  const result = ctx.createBuffer(1,core.length,core.sampleRate);
  result.copyToChannel(core.getChannelData(0),0);
  const out = result.getChannelData(0), extra = layer.getChannelData(0);
  for (let n=0;n<out.length;n++) {
    const v = .91*out[n]+(extra[n]||0);
    out[n] = Math.abs(v) <= .82 ? v : Math.sign(v)*(.82+.15*Math.tanh((Math.abs(v)-.82)/.15));
  }
  return result;
}

// One decoded copy per mixer. Each shooter has independent takes and actions.
globalThis.createCPWeaponBank = function createCPWeaponBank(G, audio, base) {
  // Follow the range rack, keeping the two 5.56 reference rifles adjacent.
  const ids = [
    'kestrel_m4','rafale_556','bauer_a77','sentinel_556','kron_552','kz_47',
    'rh_45_covert','volk_9x19','kron_p28','falcon_50','arden_57','moretti_twin_40',
    'rh_sub5','bauer_s9','m10_micro','arden_r90','rh_u45','moretti_12g','moretti_auto12',
    'apex_338','bauer_recon','rh_308_auto','kron_550_dmr','arden_saw249'
  ];
  const pilots = ['rafale_556','bauer_a77','moretti_12g','moretti_auto12','falcon_50','apex_338','kz_47'];
  const isShotgun = id => id === 'moretti_12g' || id === 'moretti_auto12';
  const expanded = ids.filter(id => !pilots.includes(id) || id === 'moretti_auto12');
  const {ctx} = audio, controller = new AbortController();
  const bank = new Map(), additions = new Map(), failed = new Set();
  let state = 'loading', mode = 3, count = 0, last = null;
  const listener = Symbol('listener'), actors = new Map(), cycles = new Map(), cases = [];
  const cycleTimes = {apex_338:.345, bauer_recon:.263, moretti_12g:.297};

  function asset(name) {
    const version = name.startsWith('weapons.') ? '2.1' : '3';
    return new URL(name+'?v='+version,base);
  }
  function group(takes, seed) {
    return {takes, previous:-1, remaining:[], seed, random:seed};
  }
  function decode(source, frames, entries, seed) {
    // Convert both boundaries after decodeAudioData resamples to the device.
    const scale = source.sampleRate / 48000;
    if (source.numberOfChannels !== 1 || !Number.isInteger(frames) ||
        Math.abs(source.length - frames * scale) > 1) throw new Error('Invalid weapon bank');
    const samples = source.getChannelData(0), groups = new Map();
    for (const [cue, offsets] of Object.entries(entries)) {
      const reports = cue === 'shot' || cue === 'suppressed';
      if (offsets.length !== (reports ? 5 : 2)) throw new Error('Missing takes for '+cue);
      const takes = offsets.map(([at, length]) => {
        const start = Math.round(at * scale), end = Math.round((at + length) * scale);
        if (!(start >= 0 && end > start && end <= samples.length + 1)) throw new Error('Invalid take');
        const buffer = ctx.createBuffer(1, end - start, source.sampleRate);
        buffer.copyToChannel(samples.subarray(start,end),0);
        return buffer;
      });
      groups.set(cue,group(takes,seed++));
    }
    return groups;
  }
  function shotgun(weapon, variant) {
    return CPAudioSFX.buffer(ctx,{type:'shot',weapon},variant);
  }
  async function preloadPilots() {
    const [manifest, source] = await loadPair(
      loadManifest(asset('weapons.json'),controller.signal),
      loadSound(ctx,asset('weapons.wav'),controller.signal)
    );
    if (controller.signal.aborted) return;
    if (manifest.version !== 2 || manifest.rate !== 48000) throw new Error('Invalid pilot bank');
    const staged = new Map();
    for (const id of pilots) {
      const cues = manifest.weapons[id];
      if (!cues?.case || (!isShotgun(id) && !cues.shot)) throw new Error('Missing weapon '+id);
      // Preserve the approved shuffle seeds, including the first 12G pump.
      for (const [cue,data] of decode(source,manifest.frames,cues,4207+staged.size))
        staged.set(id+'/'+cue,data);
    }
    for (const [key,data] of staged) bank.set(key,data);
    additions.set('moretti_12g/shot',group(Array.from({length:5},(_,i)=>shotgun('moretti_12g',i)),7041));
  }

  async function preloadArsenal() {
    const manifest = await loadManifest(asset('arsenal.json'),controller.signal);
    if (manifest.version !== 3 || manifest.rate !== 48000) throw new Error('Invalid arsenal index');
    const queue = expanded.slice();
    async function worker() {
      while (queue.length && !controller.signal.aborted) {
        // Prefer a gun equipped while the other files are still streaming.
        const index = Math.max(0,queue.indexOf(G.inventory?.active));
        const [id] = queue.splice(index,1);
        try {
          const entry = manifest.weapons[id];
          if (!entry?.clips?.shot || (id!=='moretti_auto12' && !entry.clips.case))
            throw new Error('Missing weapon '+id);
          const source = await loadSound(ctx,asset('arsenal/'+id+'.wav'),controller.signal);
          if (controller.signal.aborted) return;
          const groups = decode(source,entry.frames,entry.clips,8000+ids.indexOf(id)*32);
          if (id==='moretti_auto12') {
            const shots = groups.get('shot');
            shots.takes = shots.takes.map((layer,i) => mixAutoReport(ctx,layer,i));
          }
          for (const [cue,data] of groups) additions.set(id+'/'+cue,data);
        } catch (error) {
          if (controller.signal.aborted) return;
          failed.add(id);
          console.warn('Using fallback for '+id,error);
        }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  async function preload() {
    const results = await Promise.allSettled([preloadPilots(),preloadArsenal()]);
    if (controller.signal.aborted) return;
    results.forEach((result,index)=>{
      if (result.status !== 'rejected') return;
      for (const id of index===0 ? pilots : expanded) failed.add(id);
      console.warn('Weapon audio fallback',result.reason);
    });
    state = bank.size || additions.size ? 'ready' : 'fallback';
  }

  // Preserve the approved local shuffle. Remote shooters share only PCM data.
  function take(weapon, cue, actor=listener) {
    const key = weapon+'/'+cue;
    let pool = (mode===3 && additions.get(key)) || bank.get(key);
    if (!pool?.takes.length) return null;
    if (actor!==listener) {
      if (!actors.has(actor)) actors.set(actor,new Map());
      const cues = actors.get(actor);
      if (!cues.has(pool)) {
        let seed = pool.seed;
        for (const c of String(actor)) seed = Math.imul(seed ^ c.charCodeAt(0),16777619) >>> 0;
        cues.set(pool,group(pool.takes,seed));
      }
      pool = cues.get(pool);
    }
    const {takes,remaining} = pool;
    if (!remaining.length) {
      for (let i=0; i<takes.length; i++) remaining.push(i);
    }
    pool.random = (Math.imul(pool.random,1664525) + 1013904223) >>> 0;
    let index = Math.floor(pool.random / 4294967296 * remaining.length);
    if (remaining.length > 1 && remaining[index] === pool.previous) index = (index+1)%remaining.length;
    const variant = pool.previous = remaining.splice(index,1)[0];
    last = {weapon, cue, variant, actor:actor===listener?'local':actor};
    count++;
    return takes[variant];
  }
  function cancelCycle(actor) {
    cycles.get(actor)?.handle?.stop();
    cycles.delete(actor);
  }
  function cancelActions() {
    for (const actor of cycles.keys()) cancelCycle(actor);
    cases.length = 0;
  }
  function pick(event, local=event.local) {
    if (!mode || !event.weapon) return null;
    const {type,weapon,source} = event;
    const actor = local || source?.human || (source && source===G.player)
      ? listener : source?.id ?? event.sourceId ?? 'world';
    if (type === 'shell_bounce') {
      const surface = CPAudioSFX.surface(event.surface);
      if (surface === 'water') return null;
      const buffer = take(weapon,'case',actor);
      if (buffer) {
        const hard = ['metal','grate','vent'].includes(surface);
        event.gain = (hard ? .26 : surface === 'dirt' ? .065 : .16) * (event.bounce ? .32 : 1);
        event.pitch = hard ? 1.08 : surface === 'wood' ? .87 : 1;
      }
      return buffer;
    }
    if (mode===2 && !local) return null;
    let cue = type;
    if (type === 'reload_bolt' && event.empty === false) cue = 'settle';
    if (type === 'silencer') cue = event.enabled ? 'silencer_on' : 'silencer_off';
    if (type === 'shot' && event.silenced) cue = 'suppressed';
    const buffer = take(weapon,cue,actor);
    if (type === 'shot') {
      cancelCycle(actor);
      const native = local && !!G.inventory;
      if (bank.has(weapon+'/cycle') || (mode===3 && additions.has(weapon+'/cycle'))) {
        cycles.set(actor,{weapon, source, native, elapsed:0, at:cycleTimes[weapon]});
      }
      // Native first-person shells already provide their own collision events.
      // Round actors without a shell simulation get one nearby ground contact.
      const p = source?.position, ear = audio.listenerPosition;
      if (mode===3 && buffer && !native && p && ear &&
          Math.hypot(p.x-ear.x,p.y-ear.y,p.z-ear.z)<8) {
        cases.push({weapon,source,position:{x:p.x,y:p.y+.05,z:p.z},
          remaining:.46+(cycleTimes[weapon]||0)});
      }
    }
    return buffer;
  }
  function detail(weapon,cue,actor=listener,source) {
    if (!mode || !audio.audible) return;
    const local = actor===listener, p = source?.position;
    if (!local && !p) return;
    const position = local ? undefined : {x:p.x,y:p.y+(source.crouching?.76:1.25),z:p.z};
    const buffer = take(weapon,cue,actor);
    if (buffer) return audio.emitGameplaySound({type:'weapon_'+cue,buffer,weapon,source,position,local,hearing:null});
  }
  function update(dt=0) {
    if (!cycles.size && !cases.length) return;
    if (!audio.audible) return cancelActions();
    for (const [actor,cycle] of cycles) {
      const {weapon,source,native,at} = cycle, held = G.weapon;
      const interrupted = native
        ? G.inventory.active!==weapon || !G.inventory.canHandle || !G.player.alive || held?.state==='reloading'
        : !source?.alive || source.weapon!==weapon || source.reload;
      if (interrupted) { cancelCycle(actor); continue; }
      const elapsed = native ? held.secondsSinceShot : (cycle.elapsed+=dt);
      if (elapsed >= (native ? held.profile.cycleTime : CP_WEAPON_DATA.guns[weapon].cycleTime)) {
        cancelCycle(actor);
      } else if (elapsed>=at && !cycle.started) {
        cycle.started = true;
        cycle.handle = detail(weapon,'cycle',actor,source);
      }
    }
    for (let i=cases.length-1;i>=0;i--) {
      if ((cases[i].remaining-=dt)>0) continue;
      const {weapon,source,position} = cases.splice(i,1)[0];
      audio.emitGameplaySound({type:'shell_bounce',weapon,source,position,local:false,
        surface:audio.surfaceAt(position),hearing:null});
    }
  }
  const off = G.events ? [
    G.events.on('weapon:mode', e => {
      if (e.mode === 'burst' && e.phase === 'done') detail(G.weapon.profile?.id,'selector');
    }),
    G.events.on('weapon:reload', e => { if (e.phase === 'start') cancelCycle(listener); }),
    G.events.on('game:state', e => { if (e.state !== 'playing') cancelActions(); })
  ] : [];
  function reset() {
    cancelActions();
    actors.clear();
    last = null;
    count = 0;
    for (const group of [...bank.values(),...additions.values()]) {
      group.previous = -1;
      group.random = group.seed;
      group.remaining.length = 0;
    }
  }
  return {
    ids, ready:preload(), pick, update, reset, cancelActions,
    cancelPreload() {
      if (state !== 'loading') return;
      controller.abort();
      for (const id of ids) if (!bank.has(id+'/shot') && !additions.has(id+'/shot')) failed.add(id);
      state = bank.size || additions.size ? 'ready' : 'fallback';
    },
    get state() { return state; },
    get enabled() { return mode!==0; },
    get mode() { return mode; },
    fallback:id=>mode===3 && failed.has(id) || mode===2 && pilots.includes(id) && !bank.size,
    toggle(previous=false) {
      cancelActions();
      mode = mode===3 ? (previous ? 2 : 0) : 3;
      return mode!==0;
    },
    diagnostics:() => ({state,enabled:mode!==0,mode,count,last,groups:bank.size+additions.size,failed:[...failed]}),
    dispose() {
      cancelActions();
      actors.clear();
      controller.abort();
      for (const stop of off) stop?.();
      bank.clear();
      additions.clear();
      state = 'disposed';
    }
  };
};

// Append a ricochet to the original CPAudioSFX contact after range culling
// and pellet grouping. Both shooters share the listener's cooldown.
globalThis.createCPImpactBank = function createCPImpactBank(ctx, base) {
  // Incidence measured from the plane, not the surface normal.
  const limits={metal:26,plate:26,concrete:15,brick:11};
  // Authored collision names can include the room, finish or weather.
  // Classify the tail separately so the Phase 3 contact stays untouched.
  function family(surface){
    if(/(?:^|_)(?:metal|steel|iron|aluminum|grate|grating|vent)(?:_|$)/.test(surface))return 'metal';
    if(/(?:^|_)brick(?:_|$)/.test(surface))return 'brick';
    if(/(?:^|_)(?:concrete|stone|limestone|fieldstone|marble|tile|slate|terrazzo)(?:_|$)/.test(surface) ||
       surface==='cobblestone')return 'concrete';
    return surface;
  }
  const controller=new AbortController(), groups=new Map();
  let state='loading', enabled=true, last=null, count=0, ricochets=0, nextRing=0, seed=4207;
  async function preload(){
    try{
      const [index,source]=await loadPair(
        loadManifest(new URL('impacts.json?v=2',base),controller.signal),
        loadSound(ctx,new URL('impacts.wav?v=2',base),controller.signal)
      );
      if(controller.signal.aborted)return;
      const scale=source.sampleRate/index.rate;
      if(index.version!==2 || index.rate!==48000 || source.numberOfChannels!==1 ||
         !Number.isSafeInteger(index.frames) || Math.abs(source.length-index.frames*scale)>1)
        throw new Error('Invalid ricochet bank');
      const samples=source.getChannelData(0);
      for(const key of ['metal','masonry']){
        const clips=index.clips[key];
        if(clips?.length!==4)throw new Error('Missing ricochet takes for '+key);
        const takes=clips.map(([start,length])=>{
          if(!Number.isSafeInteger(start)||!Number.isSafeInteger(length)||start<0||
             length<=0||start+length>index.frames)throw new Error('Invalid clip for '+key);
          const a=Math.round(start*scale), b=Math.min(source.length,Math.round((start+length)*scale));
          return samples.slice(a,b);
        });
        groups.set(key,{takes,remaining:[],previous:-1,mixes:new WeakMap()});
      }
      state='ready';
    }catch(error){
      if(controller.signal.aborted)return;
      groups.clear();
      state='fallback';
      console.warn('Playing impacts without ricochets',error);
    }
  }
  function grazing({dir:d,normal:n},degrees){
    if(!degrees || !d || !n)return false;
    const norm=Math.hypot(d.x,d.y,d.z)*Math.hypot(n.x,n.y,n.z);
    return norm>0 && Math.abs(d.x*n.x+d.y*n.y+d.z*n.z)<=Math.sin(degrees*Math.PI/180)*norm;
  }
  function select(group){
    const {remaining}=group;
    if(!remaining.length)remaining.push(0,1,2,3);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    let at=Math.floor(seed/4294967296*remaining.length);
    if(remaining[at]===group.previous && remaining.length>1)at=(at+1)%remaining.length;
    group.previous=remaining.splice(at,1)[0];
    return group.previous;
  }
  function layer(event,dry){
    if(event.from!=='player' && event.from!=='enemy')return dry;
    const kind=event.practicePlate?'plate':family(event.surface);
    const now=ctx.currentTime;
    const ricochet=enabled && state==='ready' && now>=nextRing && grazing(event,limits[kind]);
    count++;
    last={kind,from:event.from,ricochet,time:now};
    if(!ricochet)return dry;
    nextRing=now+.32;
    ricochets++;
    const steel=kind==='metal'||kind==='plate';
    const group=groups.get(steel?'metal':'masonry');
    const variant=last.variant=select(group);
    // Give the steel ring more room than the short masonry transient.
    const offset=Math.round((steel?.105:.065)*dry.sampleRate);
    // One voice, one panner, one hearing event. Never edit the shared dry PCM.
    let mixes=group.mixes.get(dry);
    if(!mixes)group.mixes.set(dry,mixes=[]);
    if(!mixes[variant]){
      const tail=group.takes[variant];
      const buffer=ctx.createBuffer(1,Math.max(dry.length,offset+tail.length),dry.sampleRate);
      buffer.copyToChannel(dry.getChannelData(0),0);
      const out=buffer.getChannelData(0);
      for(let i=0;i<tail.length;i++)out[offset+i]+=tail[i];
      mixes[variant]=buffer;
    }
    return mixes[variant];
  }
  function reset(){
    last=null;
    count=ricochets=nextRing=0;
    seed=4207;
    for(const group of groups.values()){
      group.remaining.length=0;
      group.previous=-1;
    }
  }
  return {
    ready:preload(),layer,reset,
    cancelPreload(){if(state==='loading'){controller.abort();state='fallback';}},
    get state(){return state;},
    get enabled(){return enabled && state==='ready';},
    get last(){return last && ctx.currentTime-last.time<1.5?last:null;},
    toggle(){enabled=!enabled;last=null;nextRing=0;},
    diagnostics:()=>({state,enabled:enabled && state==='ready',count,ricochets,last}),
    dispose(){controller.abort();groups.clear();reset();state='disposed';}
  };
};
