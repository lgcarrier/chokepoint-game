
// Sample the last presented view, before the next human command is applied.
// Angles are in radians (+yaw left, +pitch up), distances in metres, ages in seconds.
function createGameplayPerception(G, rounds) {
  const { Vector3 } = G.THREE;
  const projected = new Vector3();
  const remembered = new Map(), sounds = [];
  const round = n => Math.round(n * 1000) / 1000;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let time = 0, clearance = createGameplayClearance(G), radio = null, active = false, offSound;

  // Never persist a sound source's position or identity. Quantize immediately
  // and wait until Web Audio's scheduled start, including propagation delay.
  function cue(type, position, blocked, start) {
    if (!rounds.human?.alive) return;
    const listener = G.audio.listenerPosition;
    const x = position.x-listener.x, z = position.z-listener.z;
    const distance = Math.hypot(x,position.y-listener.y,z);
    const sector = Math.PI/8;
    const yaw = wrap(Math.atan2(x,z) - rounds.human.yaw);
    sounds.push({start, type, blocked, yaw:round(Math.round(yaw/sector)*sector),
      range:distance < 4 ? 'near' : distance < 12 ? 'mid' : 'far'});
    if (sounds.length > 12) sounds.shift();
  }
  function heard() {
    if (!sounds.length) return [];
    const now = G.audio.ctx.currentTime;
    const recent = [];
    for (let i=sounds.length-1; i>=0; i--) {
      const {start,type,blocked,yaw,range} = sounds[i], age = now-start;
      if (age > .75) sounds.splice(i,1);
      else if (age >= 0 && recent.length < 4)
        recent.push({type,blocked,yaw,range,age:round(age)});
    }
    return recent;
  }
  const offRadio = G.events.on('radio:message', ({id,team}) => {
    if (active && team === rounds.human?.team) radio = {id,at:time};
  });

  // Use the camera projection, including recoil and the circular sniper mask.
  // The host checks first-body occlusion, smoke, map geometry and weather.
  function inView(point) {
    const {x,y,z} = projected.copy(point).project(G.camera);
    if (!(Math.abs(x)<=1 && Math.abs(y)<=1 && Math.abs(z)<=1)) return false;
    if (!G.cpModes?.scoped || !G.cpModes.hasSecondary) return true;
    const aspect = G.camera.aspect;
    return Math.hypot(x*aspect,y) <= Math.min(aspect,1);
  }
  function sight(human, blind) {
    const visible = [], memory = [];
    const {players,objective} = rounds.state;
    const eye = G.camera.position, matrix = G.camera.matrixWorld.elements;
    const yaw = Math.atan2(-matrix[8], -matrix[10]);
    const pitch = Math.atan2(-matrix[9], Math.hypot(matrix[8],matrix[10]));
    function relative(point) {
      const x = point.x-eye.x, y = point.y-eye.y, z = point.z-eye.z;
      return {distance:round(Math.hypot(x,y,z)), yaw:round(wrap(Math.atan2(x,z)-yaw)),
        pitch:round(Math.atan2(y,Math.hypot(x,z))-pitch)};
    }
    function observe(actor,slot) {
      if (actor === human) return;
      const point = !blind && rounds.visiblePoint(human,actor,inView);
      if (point) {
        const height = (point.y-actor.position.y)/(actor.hitboxScale ?? 1);
        const part = height > 1.48 ? 'head' : height < .72 ? 'leg' : 'chest';
        const kind = actor.isVip ? 'vip' : !actor.team ? 'hostage' :
          actor.team === human.team ? 'ally' : 'enemy';
        const contact = {slot,kind,part,...relative(point)};
        if (actor.isVip) contact.hostile = actor.team !== human.team;
        visible.push(contact);
        if (actor.team && actor.team !== human.team)
          remembered.set(slot,{at:time,point:point.clone()});
      } else {
        const old = remembered.get(slot);
        if (!old) return;
        if (!actor.alive || time-old.at > 4) remembered.delete(slot);
        else memory.push({slot,age:round(time-old.at),...relative(old.point)});
      }
    }
    players.forEach(observe);
    objective.hostages?.forEach((actor,index) => observe(actor,players.length+index));
    return {visible,memory};
  }

  function objective(human) {
    const o = rounds.state.objective;
    if (o.kind === 'defusal') return {planted:o.planted, site:o.planted ? o.site : null,
      carrying:o.carrier === human.id, dropped:human.team === 'MRC' && !!o.dropped,
      using:o.actor === human.id ? o.action : null};
    if (o.kind === 'vip') return {vip:!!human.isVip, exits:o.exits.slice()};
    return {rescued:o.hostages.filter(h => h.rescued).length,
      escorting:o.hostages.filter(h => h.leader === human.id && !h.rescued && h.health>0).length};
  }

  function sample(dt) {
    if (!active) {
      active = true;
      offSound = G.audio?.onSpatialCue?.(cue);
    }
    time += dt;
    const {human,state} = rounds;
    const blind = !!G.cpEquipment.playerBlinded || human.blindedUntil > state.elapsed;
    // A flash obscures the HUD as well as the world. Do not refresh spatial
    // information until it clears. -1 marks unavailable clearance samples.
    const spatial = blind
      ? {clearance:Array(9).fill(-1),clearanceAge:-1,allies:[],radar:[],markers:[],hybrid:null}
      : {...clearance(human,G.player.eye.y-human.position.y,time),...rounds.radar.readings()};
    return {blind,...sight(human,blind),...spatial,
      heard:heard(), radio:radio && time-radio.at < 3 ? {id:radio.id,age:round(time-radio.at)} : null,
      objective:objective(human)};
  }
  function reset() {
    offSound?.();
    offSound = null;
    active = false;
    remembered.clear();
    sounds.length = time = 0;
    clearance = createGameplayClearance(G);
    radio = null;
  }
  return {sample,reset,dispose(){reset();offRadio?.();}};
}

function createGameplayClearance(G) {
  const { Vector3 } = G.THREE;
  const direction = new Vector3(), rayStart = new Vector3();
  const round = n => Math.round(n * 1000) / 1000;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let rays;
  // Map-only chest-height rays, left to right over 180 degrees. Cache briefly
  // while stationary and rescan on a turn, change of stance or displacement.
  return function clearance(human,eyeHeight,time) {
    const p = human.position;
    rayStart.set(p.x,p.y+eyeHeight*.7,p.z);
    if (!rays || time-rays.at >= .0625 || Math.abs(wrap(human.yaw-rays.yaw)) > .09 ||
        rayStart.distanceTo(rays.origin) > .2) {
      const distances = [];
      for (let i=4; i>=-4; i--) {
        const yaw = human.yaw+i*Math.PI/8;
        direction.set(Math.sin(yaw),0,Math.cos(yaw));
        distances.push(round(G.physics.raycast(rayStart,direction,8)?.dist ?? 8));
      }
      rays = {distances,origin:rayStart.clone(),yaw:human.yaw,at:time};
    }
    return {clearance:rays.distances,clearanceAge:round(time-rays.at)};
  };
}

// Native frame samples are kept at their original cadence. Only obs is a
// policy input. result, events and replay can include information from later.
function installGameplayRecorder(G, rounds, host) {
  const query = new URLSearchParams(location.search);
  const slug = window.__CHOKEPOINT_MAP.id;
  if (query.has('playback')) return createGameplayReplay(G, rounds, host, slug, query.get('playback'));
  if (['dbg','manual','inspect','bench','spectator','show','cam','lab','dt','renderProfile'].some(k => query.has(k))) return;
  try { if (localStorage.getItem('chokepoint.record.v1') !== '1') return; }
  catch { return; }

  const badge = document.createElement('span');
  badge.className = 'cp-recording';
  badge.hidden = true;
  document.body.append(badge);
  const fr = window.CZMapLanguage?.language === 'fr';
  const senses = createGameplayPerception(G, rounds);
  const buttons = ['fire','ads','jump','crouch','walk','reload','interact'];
  const active = () => G.game.state === 'playing' && !document.hidden && rounds.canMove &&
    G.player.alive && !G.spectator?.active && !G.matchQA?.manual;
  const p = G.player, camera = G.camera;
  let meta, frame, pendingObs, previous, commands = [], pendingEvents = [], samples = [];
  let sequence, elapsed, nextActors, nextSave, nextBadge, failed, writes = Promise.resolve();
  function fail(error) {
    if (failed) return;
    failed = true;
    console.error('[recorder]', error);
    meta = frame = null;
    samples = [];
    senses.dispose();
    badge.hidden = false;
    badge.textContent = fr ? 'Enregistrement interrompu · Vérifiez le stockage local' : 'Recording stopped · Check local storage';
  }
  function flush(complete = false) {
    if (!meta || (!samples.length && !complete)) return writes;
    const header = {...meta}, batch = samples;
    samples = [];
    writes = writes.then(() => {
      if (!failed) return CPGameplayStore.append(header, batch, complete);
    }).catch(fail);
    return writes;
  }
  function gap() {
    frame = pendingObs = previous = null;
    pendingEvents = [];
    commands = [];
    senses.reset();
    if (meta) {
      nextActors = nextBadge = 0;
      flush();
    }
    if (!failed) badge.hidden = true;
  }
  function finish(reason) {
    if (meta) {
      meta.end = reason;
      if (sequence) flush(true);
      meta = null;
    }
    gap();
    return writes;
  }
  function start() {
    const hour = Number(query.get('hour'));
    meta = {
      version:1, id:CPGameplayStore.newId(), createdAt:Date.now(), build:window.CPGameplayBuild,
      matchId:rounds.matchId, map:slug, variant:window.__CHOKEPOINT_MAP.variant, mapVersion:window.__CHOKEPOINT_MAP.version, mapHash:window.__CHOKEPOINT_MAP.hash, mapName:rounds.mapName, mode:rounds.mode, rules:rounds.rules,
      round:rounds.state.round, team:rounds.human.team, vip:!!rounds.human.isVip, seed:host.seed(),
      style:"vintage", bots:host.bots,
      layer:query.get('layer')?.match(/^[a-z-]{1,24}$/)?.[0] || null,
      hour:query.has('hour') && Number.isInteger(hour) && hour>=0 && hour<24 ? hour : null,
    };
    sequence = elapsed = nextActors = nextBadge = 0;
    nextSave = 1;
    senses.reset();
  }
  const item = () => G.cpEquipment.active || G.inventory.active || null;
  function pose() {
    return {pos:p.pos.toArray(), vel:p.vel.toArray(), yaw:p.yaw, pitch:p.pitch, grounded:!!p.onGround,
      crouched:!!p.crouching, ducking:!!p.ducking, duckTime:p.duckTime || 0, walking:!!p.walking,
      weapon:item(), ammo:G.weapon.ammo ?? 0, reserve:G.weapon.reserve ?? 0, health:p.health, armor:p.armor || 0};
  }
  function selfState() {
    const human = rounds.human, mode = G.cpModes.state();
    return {...pose(), inventory:human.inventory.slice(), grenades:{...human.grenades},
        money:human.money, kit:!!human.hasDefusalKit, helmet:!!human.helmet, ladder:!!G.level.onLadder,
        ads:G.weapon.ads || 0, scope:mode.scope || 0, burst:!!mode.burst, silenced:!!mode.silenced,
        nightVision:!!G.cpEquipment.nightVisionOn,
        shield:!!G.cpEquipment.ballisticShieldRaised, recoil:[mode.punch.x,mode.punch.y], fov:camera.fov,
        reloading:G.weapon.state === 'reloading', canFire:G.inventory.canFire};
  }
  function observation(dt) {
    const s = rounds.state;
    return {self:selfState(), clock:s.elapsed, remaining:s.remaining, phase:s.phase,
      score:{...s.score}, senses:senses.sample(dt)};
  }
  function action() {
    const input = G.input;
    const held = buttons.filter(k => ['fire','ads','crouch'].includes(k) ? input[k] : input.down(k));
    const pressed = buttons.filter(k => input.pressed(k));
    const released = buttons.filter(k => !held.includes(k) && (previous?.includes(k) || pressed.includes(k)));
    previous = held;
    const a = {device:input.gamepad ? 'gamepad' : input.touch ? 'touch' : 'mouse',
      right:input.move.x, forward:input.move.y, look:[input.look.dx,input.look.dy], held, pressed, released, commands};
    commands = [];
    return a;
  }
  function begin(dt) {
    if (failed) return;
    try {
      if (meta && (meta.matchId !== rounds.matchId || meta.round !== rounds.state.round)) finish('reset');
      if (!active() || !(dt>0)) {
        if (meta && (!rounds.human?.alive || !['live','planted'].includes(rounds.state.phase))) finish('end');
        else if (pendingObs) gap();
        return;
      }
      if (!meta) start();
      // Preserve the last displayed observation even when a weapon select or
      // radio command was handled asynchronously between two animation frames.
      frame = {i:sequence, t:elapsed, dt, wall:performance.now(), gap:!pendingObs,
        obs:pendingObs || observation(0), action:action(), events:pendingEvents, replay:{item:item()}};
      if (frame.obs.self.weapon !== frame.replay.item) frame.replay.equipped = selfState();
      pendingEvents = [];
    } catch (error) { fail(error); }
  }
  function end() {
    if (!frame || failed) return;
    try {
      const a = frame.action;
      a.yaw = -a.look[0]*p.lookScale;
      a.pitch = -a.look[1]*p.lookScale;
      frame.result = pose();
      const r = frame.replay;
      r.view = [...camera.position.toArray(),camera.rotation.x,camera.rotation.y,camera.rotation.z,camera.fov];
      if (elapsed >= nextActors || !active()) {
        const s = rounds.state;
        // Slot order within each side survives a halftime team swap. These
        // sparse visual snapshots are privileged and never enter observations.
        r.actors = [...s.players.filter(v=>!v.human).sort((a,b)=>a.team.localeCompare(b.team)),
          ...(s.objective.hostages || [])].map(v => [
            v.position.x,v.position.y,v.position.z,v.yaw || 0,
            Number(v.alive ?? (v.health>0)),Number(!!v.crouching),v.weapon || null,Number(!!v.rescued)
          ]);
        nextActors = elapsed + .06;
      }
      samples.push(frame);
      elapsed += frame.dt;
      sequence++;
      const dt = frame.dt;
      frame = null;
      if (!rounds.human?.alive) return finish('death');
      if (!['live','planted'].includes(rounds.state.phase)) return finish('round');
      if (!active()) return gap();
      pendingObs = observation(dt);
      if (elapsed >= nextSave || samples.length >= 256) { flush(); nextSave = elapsed+1; }
      if (elapsed >= nextBadge) {
        badge.textContent = (fr ? 'ENR.  ' : 'REC  ') + CPGameplayFormat.time(elapsed);
        badge.hidden = false;
        nextBadge = Math.floor(elapsed)+1;
      }
    } catch (error) { fail(error); }
  }
  function command(kind, value) {
    if (!failed && active() && commands.length < 32) commands.push({kind, value:value || null, wall:performance.now()});
  }
  function event(type, fields = {}) {
    if (frame) frame.events.push({type,...fields});
    else if (meta && active() && pendingEvents.length < 64) pendingEvents.push({type,...fields});
  }
  for (const type of ['player:jump','player:land','weapon:dry','equipment:combat_knife'])
    G.events.on(type, () => event(type));
  G.events.on('weapon:fire', e => event('fire', {weapon:e.weaponId, dir:e.dir.toArray()}));
  G.events.on('equipment:ballisticShieldFire', e => event('fire', {weapon:e.weapon}));
  G.events.on('weapon:reload', e => event('reload', {phase:e.phase}));
  G.events.on('equipment:throw', e => { if (!e.ownerId || e.ownerId === 'human') event('throw', {item:e.type}); });
  G.events.on('match:roundEvent', e => {
    if (!frame && !meta) return;
    if (e.type === 'roundStart') { finish('round'); return; }
    const publicEvent = ['death','roundEnd','planted','defused','hostageRescued','vipEscaped'].includes(e.type);
    if (!publicEvent && e.attacker !== 'human' && e.player !== 'human') return;
    const data = {};
    for (const key of ['player','attacker','weapon','item','amount','hitgroup','winner','reason','site']) {
      if (['string','number'].includes(typeof e[key])) data[key] = e[key];
    }
    event(e.type, data);
  });
  G.events.on('game:state', e => { if (e.state !== 'playing') gap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) gap(); });
  window.addEventListener('pagehide', e => {
    if (e.persisted) gap();
    else { finish('exit'); senses.dispose(); }
  });
  return {begin, end, finish, command, flush:() => flush(), get recording(){return !!meta && !badge.hidden;}};
}

// Install before game handlers register their capture-phase shortcuts.
if (window.CPGameplayBuild && new URLSearchParams(location.search).has('playback')) {
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code==='Space' && !event.target.closest?.('.cp-playback')) {
      event.preventDefault();
      if (!event.repeat) document.querySelector('.cp-playback div:not([hidden]) button')?.click();
    }
    event.stopImmediatePropagation();
  },true);
}

// A dedicated viewer on the recorded map. Re-execute the local controller
// against recorded world poses. Never advance a live match or award stats.
function createGameplayReplay(G, rounds, host, slug, id) {
  const fr = window.CZMapLanguage?.language === 'fr';
  const tr = (en,frCA) => fr ? frCA : en;
  const format = CPGameplayFormat;
  const panel = document.createElement('section');
  panel.className = 'cp-playback';
  document.body.append(panel);
  document.body.classList.add('cp-viewing');
  function element(tag, label, parent=panel) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }
  const title = element('strong',tr('Loading replay…','Chargement de la reprise…'));
  const status = element('output');
  const back = element('a',tr('Recordings','Enregistrements'));
  back.href = 'index.html#recordings';
  const inputs = element('small');
  const labels = {walk:tr('Walk','Marche'), jump:tr('Jump','Saut'), crouch:tr('Crouch','Accroupi'),
    fire:tr('Fire','Tir'), ads:tr('Aim','Visée'), reload:tr('Reload','Recharge'), interact:tr('Use','Utiliser')};
  function describe(f) {
    const a=f.action, keys=[];
    if (a.forward) keys.push(a.forward>0?'↑':'↓');
    if (a.right) keys.push(a.right>0?'→':'←');
    if (keys.length && !a.held.includes('walk') && !a.held.includes('crouch')) keys.push(tr('Run','Course'));
    for (const key of new Set([...a.held,...a.pressed])) keys.push(labels[key]);
    if (a.yaw || a.pitch) {
      const degrees=n=>(n*180/Math.PI).toFixed(1)+'°';
      keys.push(tr('Look ','Vue ')+degrees(a.yaw)+' / '+degrees(a.pitch));
    }
    return '#'+(f.i+1)+'  ·  '+(keys.join('  ') || tr('Idle','Repos'));
  }
  const controls = element('div');
  const toggle = element('button',null,controls);
  const restart = element('button',tr('Restart','Recommencer'),controls);
  const step = element('button',tr('Step','Image suivante'),controls);
  const time = element('span','',controls);
  const timeline = element('input',null,controls);
  timeline.type = 'range';
  timeline.min = 0;
  timeline.step = .001;
  timeline.setAttribute('aria-label',tr('Playback time','Temps de lecture'));
  const speed = element('select',null,controls);
  speed.setAttribute('aria-label',tr('Speed','Vitesse'));
  for (const n of [.25,.5,1,2]) speed.add(new Option(n+'×',n,false,n===1));
  controls.hidden = true;
  let frames, meta, actors, previousStamp, debt = 0, index = 0, loading, ready, busy, playing, seek, single;
  let currentWorld, nextWorld, shots = 0;
  const stats = {frames:0, corrections:0, maxMetres:0, maxDegrees:0, shots:0, shotErrors:0};
  const player = G.player, camera = G.camera;
  G.events.on('weapon:fire', () => shots++);
  G.events.on('equipment:ballisticShieldFire', () => shots++);
  function play(value) {
    playing = value;
    previousStamp = null;
    toggle.textContent = playing ? tr('Pause','Pause') : tr('Play','Lire');
  }
  function fail(e) {
    ready = false;
    controls.hidden = true;
    play(false);
    title.textContent = tr('Cannot play this recording','Lecture impossible');
    status.textContent = tr('Check the map and file version.','Vérifiez le tableau et la version du fichier.');
    console.error('[replay]',e);
  }
  function jump(seconds) {
    let lo=0, hi=frames.length-1;
    while (lo<hi) {
      const mid=(lo+hi+1)>>1;
      if (frames[mid].t<=seconds) lo=mid;
      else hi=mid-1;
    }
    seek=lo;
    debt=0;
  }
  function switchPlayback() {
    if (index===frames.length) jump(0);
    play(!playing);
    G.audio?.resume?.();
  }
  toggle.onclick = switchPlayback;
  restart.onclick = () => { jump(0); play(true); };
  step.onclick = () => { play(false); single=true; };
  timeline.oninput = () => { play(false); jump(Number(timeline.value)); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) play(false); });
  async function load() {
    ({meta,frames} = await CPGameplayStore.read(id));
    if (meta.map!==slug || meta.variant!==window.__CHOKEPOINT_MAP.variant ||
        !CPGameplayFormat.sameMap(window.__CHOKEPOINT_MAP,meta) || meta.mode!==rounds.mode || meta.team!==rounds.human?.team ||
        meta.vip!==!!rounds.human.isVip) throw Error('Recording does not match roster');
    if (G.game.state!=='playing') {
      const deployed = new Promise(resolve => {
        const off=G.events.on('game:state', ({state}) => { if (state==='playing') { off?.(); resolve(); } });
      });
      G.game.start({skipIntro:true});
      await deployed;
    }
    G.input.setGameplay(false);
    G.input.exitLock();
    G.hud.message('',0);
    while (G.inventory.state().busy || G.cpEquipment.busy)
      await new Promise(resolve=>requestAnimationFrame(resolve));
    const s = rounds.state;
    actors = [...s.players.filter(p=>!p.human).sort((a,b)=>a.team.localeCompare(b.team)),...(s.objective.hostages || [])];
    s.round = meta.round;
    title.textContent = rounds.mapName+' · '+tr('Round ','Manche ')+meta.round+
      (meta.build===window.CPGameplayBuild ? '' : tr(' · Different build',' · Version différente'));
    timeline.max = meta.duration;
    controls.hidden = false;
    ready = true;
    jump(0);
    play(true);
  }
  function position(pose) {
    player.pos.fromArray(pose.pos);
    player.vel.fromArray(pose.vel);
    player.onGround=!!pose.grounded;
    player.crouching=!!pose.crouched;
    player.ducking=!!pose.ducking;
    player.duckTime=pose.duckTime;
    player.walking=!!pose.walking;
    player.yaw=pose.yaw;
    player.pitch=pose.pitch;
  }
  async function equip(item, self) {
    const human=rounds.human;
    const guns=self.inventory.filter(id=>G.cp.firearms.includes(id));
    if (G.cp.firearms.includes(item) && !guns.includes(item)) guns.push(item);
    human.inventory=[...guns,...['combat_knife','ballistic_shield'].filter(id=>id===item || self.inventory.includes(id))];
    const selected=guns.includes(item) ? item : guns[0];
    const ammo = selected ? {[selected]:{ammo:self.ammo,reserve:self.reserve,silenced:self.silenced===true}} : {};
    G.cpEquipment.deactivate();
    await G.inventory.setRoundLoadout(guns,selected,ammo,true);
    if (item===self.weapon) G.cpModes.restoreReplay(self);
    if (['combat_knife','ballistic_shield','frag_grenade','stun_grenade','smoke_grenade','c4'].includes(item)) {
      if (item==='c4') rounds.state.objective.carrier='human';
      for (const grenade of ['frag_grenade','stun_grenade','smoke_grenade'])
        human.grenades[grenade] = Math.max(item===grenade ? 1 : 0, Number(self.grenades?.[grenade]) || 0);
      G.cpEquipment.setRoundCounts(human.grenades);
      await G.cpEquipment.select(item);
    }
    G.weapon.setVisible?.(!!item);
  }
  // Interpolate only visual transforms. Never interpolate commands, invent
  // button edges, or bridge a pause, death or discontinuity.
  function world(i) {
    if (frames[i].replay.actors || currentWorld===undefined) {
      currentWorld=i;
      while (currentWorld>0 && !frames[currentWorld].replay.actors) currentWorld--;
      nextWorld=currentWorld+1;
      while (nextWorld<frames.length && !frames[nextWorld].replay.actors) nextWorld++;
    }
    const first=frames[currentWorld], next=frames[nextWorld];
    const mix=next && !next.gap ? (frames[i].t-first.t)/(next.t-first.t) : 0;
    actors.forEach((p,j)=>{
      const a=first.replay.actors[j], b=next?.replay.actors[j] || a;
      if (!a) return;
      const lerp = k=>a[k]+(b[k]-a[k])*mix;
      p.position = {x:lerp(0),y:lerp(1),z:lerp(2)};
      p.yaw=a[3];
      p.alive=!!a[4];
      p.health=p.alive ? 100 : 0;
      p.crouching=!!a[5];
      if (p.team && G.cp.firearms.includes(a[6])) p.weapon=a[6];
      p.rescued=!!a[7];
    });
  }
  async function simulate(i, reset) {
    const f=frames[i], {dt,obs,action,replay:r,result}=f, self=r.equipped ?? obs.self;
    const s=rounds.state;
    s.elapsed=obs.clock;
    s.remaining=obs.remaining;
    s.phase=obs.phase;
    if (reset || f.gap) {
      currentWorld=undefined;
      player.reset({pos:new G.THREE.Vector3().fromArray(self.pos),yaw:self.yaw});
      position(self);
      G.fx?.clear?.();
      G.cpEquipment.reset();
    }
    if (reset || f.gap || r.item!==(G.cpEquipment.active || G.inventory.active || null))
      await equip(r.item,self);
    world(i);
    player.health=self.health;
    player.armor=self.armor;
    G.weapon.ads=self.ads;
    G.weapon.ammo=self.ammo;
    G.weapon.reserve=self.reserve;
    G.time.dt=dt;
    G.time.t=obs.clock;
    G.time.frame++;
    const real=G.input;
    shots=0;
    try {
      G.input=format.input(action);
      if (action.commands.some(c=>c.kind==='mode')) G.cpModes.extra();
      G.cpModes.update(dt);
      player.update(dt);
      G.cpEquipment.update(dt);
      G.weapon.update(dt);
      G.level.update?.(dt);
    } finally { G.input=real; }
    const error=format.difference(player,f,shots);
    stats.frames++;
    stats.shots+=shots;
    stats.shotErrors+=error.shots;
    stats.maxDegrees=Math.max(stats.maxDegrees,error.degrees);
    stats.maxMetres=Math.max(stats.maxMetres,error.metres);
    if (error.metres>.001 || error.degrees>.01) {
      stats.corrections++;
      position(result);
    }
    // Camera shake, damage and recoil are visual effects of the original run.
    const v=r.view;
    camera.position.fromArray(v);
    camera.rotation.set(v[3],v[4],v[5],'YXZ');
    if (camera.fov!==v[6]) { camera.fov=v[6]; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(true);
    G.fx?.update?.(dt);
    G.audio?.update?.(dt);
  }
  function draw(dt) {
    host.present(dt);
    G.vintageAssets?.draw(dt);
    G.vintageAssets?.flushTracers();
    G.render.frame(dt);
    const f=frames[index-1], cursor=f.t+f.dt;
    timeline.value=cursor;
    step.disabled=index===frames.length;
    time.textContent=format.time(cursor)+' / '+format.time(meta.duration);
    const caption=tr('corrections','corrections')+' · '+tr('Shot count Δ ','Écart de tirs ')+stats.shotErrors;
    inputs.textContent=describe(f);
    status.textContent=(f.result.weapon || '—').replaceAll('_',' ')+' · '+f.result.ammo+' / '+f.result.reserve+
      '  ·  '+stats.corrections+' '+caption;
    status.title=tr('Maximum drift','Écart maximal')+' '+stats.maxMetres.toFixed(3)+' m · '+stats.maxDegrees.toFixed(2)+'°';
  }
  async function advance(stamp) {
    if (!loading) { loading=true; load().catch(fail); }
    if (!ready || busy || document.hidden || (!playing && seek==null && !single)) return;
    busy=true;
    try {
      if (previousStamp!=null && playing) debt+=Math.min(.1,(stamp-previousStamp)/1000)*Number(speed.value);
      previousStamp=stamp;
      let count=0, dt=0;
      if (seek!=null) {
        index=seek;
        seek=null;
        for (const k of Object.keys(stats)) stats[k]=0;
        await simulate(index,true);
        dt=frames[index++].dt;
      } else {
        while (index<frames.length && count++<32 && (single || playing && debt>=frames[index].dt)) {
          const delta=frames[index].dt;
          if (!single) debt-=delta;
          single=false;
          await simulate(index++,false);
          dt+=delta;
        }
      }
      if (index===frames.length) play(false);
      if (dt) draw(dt);
    } catch (error) { fail(error); }
    finally { busy=false; }
  }
  return {playback:true,advance,get state(){return {ready,playing,index,total:frames?.length,...stats};}};
}

// Shared 16 Hz decision input for the recorder converter and the bot controller.
// Call createState once per seat and again after gaps, deaths or round resets.
// encode reuses its output buffers. Copy them before retaining a history row.
// A zero mask means unavailable. Every valid feature is clipped to [-1, 1].

export { createGameplayClearance, installGameplayRecorder };
