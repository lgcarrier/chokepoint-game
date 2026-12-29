import { matchSightFrustum } from './bots/decisions.js';

function createTacticalRadar(G, rounds, map, visiblePoint, eyeHeight) {
  const element = document.createElement('aside');
  element.className = 'tactical-radar';
  element.hidden = true;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', window.CZMapLanguage?.language === 'fr' ? 'Radar tactique' : 'Tactical radar');
  element.append(canvas);
  const ctx = canvas.getContext('2d');
  const contacts = new Map(), calls = new Map(), losses = [], overviewKeys = new Set();
  const staticSlices = new Map();
  let movingWalls, sliceHeight, nextMapUpdate = 0;
  let hybrid = true, time = 0, nextScan = 0, pulse = null, zoom = 1.25;
  let diameter = 220;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width) diameter = entry.contentRect.width;
  }).observe(canvas);

  function reset() {
    time = nextScan = nextMapUpdate = 0;
    zoom = 1.25;
    pulse = null;
    contacts.clear(); calls.clear(); overviewKeys.clear();
    losses.length = 0;
    element.hidden = true;
  }
  function toggleMode() {
    hybrid = !hybrid;
    G.gameplay?.command?.('radar',hybrid ? 'hybrid' : 'classic');
    contacts.clear();
    pulse = null;
    nextScan = time;
  }
  function scanDrone() {
    if (hybrid && rounds.human?.team === 'OPS' && !pulse && rounds.canMove) {
      G.gameplay?.command?.('drone');
      pulse = { origin: {...rounds.human.position}, start: time };
      nextScan = time;
    }
  }
  function overview(key, down) {
    if (down) overviewKeys.add(key);
    else overviewKeys.delete(key);
  }
  function usable() {
    return G.game.state === 'playing' && rounds.human?.alive && !rounds.modalOpen && !rounds.radioMenuOpen;
  }
  window.addEventListener('keydown', event => {
    if (!usable() || event.ctrlKey || event.metaKey || event.target?.matches?.('input,select,textarea')) return;
    const key = event.code;
    if (key === 'AltLeft' || key === 'AltRight') overview(key, true);
    else if (!event.altKey && key === 'KeyM') { if (!event.repeat) toggleMode(); }
    else if (!event.altKey && key === 'KeyU') { if (!event.repeat) scanDrone(); }
    else return;
    event.preventDefault();
  }, true);
  window.addEventListener('keyup', event => overview(event.code, false));
  window.addEventListener('blur', () => overviewKeys.clear());
  G.events.on('game:state', () => {
    if (G.game.state !== 'playing') overviewKeys.clear();
  });
  G.events.on('radio:message', ({sender}) => {
    if (sender?.alive && sender.team === rounds.human?.team) calls.set(sender.id, time);
  });
  G.events.on('match:roundEvent', event => {
    if (event.type !== 'death') return;
    const ally = rounds.state.players.find(p => p.id === event.player && p.team === rounds.human?.team);
    if (ally) losses.push({position: {...ally.position}, start: time});
  });

  const touch = document.createElement('div');
  touch.className = 'radar-controls';
  const french = () => window.CZMapLanguage?.language === 'fr';
  function button(label, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => { if (usable()) action(); });
    touch.append(b);
    return b;
  }
  const modeButton = button('Radar', toggleMode);
  const wideButton = button('Zoom', () => overview('touch', !overviewKeys.has('touch')));
  const droneButton = button('Drone', scanDrone);
  element.append(touch);

  function sees(observer, target) {
    const a = observer.position, b = target.position;
    if (observer.visionBlockedUntil > rounds.state.elapsed ||
        Math.hypot(b.x-a.x, b.y-a.y, b.z-a.z) > (observer.human ? 38 : 30)) return false;
    const inView = matchSightFrustum(observer, eyeHeight(observer), observer.yaw, observer.pitch || 0,
      observer.human ? 45 : 40);
    return !!visiblePoint(observer, target, inView);
  }
  function sample(human) {
    const allies = rounds.state.players.filter(p => p.alive && p.team === human.team);
    for (const enemy of rounds.state.players) {
      if (enemy.team === human.team) continue;
      const old = contacts.get(enemy.id);
      const p = enemy.position;
      const radius = pulse && Math.min(68, (time - pulse.start) * 38 + 2);
      // Restricted matches can supply a scoreboard row without a pose.
      // Age any existing contact normally, even during a drone sweep.
      const distance = pulse && p ? Math.hypot(p.x - pulse.origin.x, p.z - pulse.origin.z) : Infinity;
      const swept = pulse && distance <= 68 && Math.abs(distance - radius) <= 7.5;
      if (p && enemy.alive && (swept || allies.some(ally => sees(ally, enemy)))) {
        contacts.set(enemy.id, {position: {...p}, seen: time, current: true});
      } else if (old) {
        old.current = false;
        if (time - old.seen >= 2) contacts.delete(enemy.id);
      }
    }
  }

  function circle(x, y, radius, color, filled = false) {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (filled) { ctx.fillStyle = color; ctx.fill(); }
    else { ctx.strokeStyle = color; ctx.stroke(); }
  }
  function label(x, y, value, color) {
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  function arrow(x, y, angle, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0,-9); ctx.lineTo(3.5,-4); ctx.lineTo(-3.5,-4);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function terrain(human, scale) {
    // Quantize to half-metre floor slices. Moving doors and crates use live collision.
    const height = Math.round((human.position.y + 1) * 2) / 2;
    if (!staticSlices.has(height)) {
      if (staticSlices.size >= 12) staticSlices.delete(staticSlices.keys().next().value);
      const path = new Path2D();
      G.physics.radarWalls(height, false, path);
      staticSlices.set(height, path);
    }
    if (height !== sliceHeight || time >= nextMapUpdate) {
      movingWalls = new Path2D();
      G.physics.radarWalls(height, true, movingWalls);
      sliceHeight = height;
      nextMapUpdate = time + .2;
    }
    ctx.save();
    ctx.scale(scale, scale); ctx.rotate(human.yaw + Math.PI);
    ctx.translate(-human.position.x, -human.position.z);
    ctx.lineWidth = 1 / scale;
    ctx.strokeStyle = 'rgba(110,231,183,.49)';
    ctx.stroke(staticSlices.get(height)); ctx.stroke(movingWalls);
    ctx.fillStyle = 'rgba(52,211,153,.13)';
    for (const {min,max} of map.crates || []) {
      if (min && max && min.y <= height && max.y >= height)
        ctx.fillRect(min.x,min.z,max.x-min.x,max.z-min.z);
    }
    for (const zone of zones) {
      const {min,max} = zone;
      if (human.position.y < min.y - 2 || human.position.y > max.y + 2) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(min.x,min.z,max.x-min.x,max.z-min.z); ctx.clip();
      ctx.strokeStyle = 'rgba(244,201,107,.48)';
      ctx.beginPath();
      const depth = max.z-min.z;
      for (let x=min.x-depth; x<max.x; x+=2) {
        ctx.moveTo(x,min.z); ctx.lineTo(x+depth,max.z);
      }
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  const zones = [...Object.values(map.sites || {}), ...(map.rescueZones || [])];

  function update(dt) {
    const human = rounds.human;
    const hidden = !human?.alive || rounds.state.phase === 'matchEnd';
    if (element.hidden !== hidden) element.hidden = hidden;
    time += dt;
    if (pulse && time - pulse.start > 68 / 38) pulse = null;
    while (losses.length && time - losses[0].start >= 3) losses.shift();
    if (element.hidden) return;
    if (hybrid && time >= nextScan) { sample(human); nextScan = time + .1; }
    const overviewOn = overviewKeys.size > 0;
    zoom += ((overviewOn ? .56 : 1.25) - zoom) * Math.min(1, dt * 10);
    const mode = hybrid ? 'hybrid' : 'retro';
    const view = overviewOn ? 'overview' : 'tactical';
    const modeLabel = hybrid ? (french() ? 'Hybride' : 'Hybrid') : (french() ? 'Rétro' : 'Retro');
    if (element.dataset.mode !== mode) element.dataset.mode = mode;
    if (element.dataset.zoom !== view) {
      element.dataset.zoom = view;
      wideButton.setAttribute('aria-pressed', String(overviewOn));
    }
    if (modeButton.textContent !== modeLabel) modeButton.textContent = modeLabel;
    const hideDrone = !hybrid || human.team !== 'OPS', disableDrone = !!pulse || !rounds.canMove;
    if (droneButton.hidden !== hideDrone) droneButton.hidden = hideDrone;
    if (droneButton.disabled !== disableDrone) droneButton.disabled = disableDrone;

    // Paint in a 220-unit coordinate system regardless of phone size or pixel density.
    const pixels = Math.max(1, Math.round(diameter * (window.devicePixelRatio || 1)));
    if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
    ctx.setTransform(pixels/220, 0, 0, pixels/220, pixels/2, pixels/2);
    ctx.clearRect(-110,-110,220,220);
    ctx.save();
    ctx.beginPath(); ctx.arc(0,0,109,0,2*Math.PI); ctx.clip();
    ctx.fillStyle = 'rgba(5,25,15,.78)'; ctx.fillRect(-110,-110,220,220);
    ctx.lineWidth = 1;
    for (const r of [36,72]) circle(0,0,r,'rgba(52,211,153,.18)');
    const scale = 220/86 * zoom;
    const s = Math.sin(human.yaw), c = Math.cos(human.yaw);
    function project(p) {
      const dx = p.x-human.position.x, dz = p.z-human.position.z;
      return [(-c*dx+s*dz)*scale, (-s*dx-c*dz)*scale];
    }
    if (hybrid) {
      terrain(human, scale);
      ctx.fillStyle = 'rgba(52,211,153,.09)';
      ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0,108,-3*Math.PI/4,-Math.PI/4);
      ctx.closePath(); ctx.fill();
      if (pulse) circle(...project(pulse.origin), Math.min(68,(time-pulse.start)*38+2)*scale, '#22d3ee');
    }
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    function blip(position, color, yaw) {
      const [x,y] = project(position), height = position.y-human.position.y;
      const elevated = Math.abs(height) > 2;
      if (hybrid || !elevated) circle(x,y,3.6,color,true);
      if (hybrid && yaw != null) arrow(x,y,human.yaw-yaw,color);
      if (elevated) label(x,y-(hybrid?13:0),hybrid ? (height>0?'⌃':'⌄') : (height>0?'T':'⊥'),color);
    }
    const obj = rounds.state.objective;
    const carrier = human.team === 'MRC' && obj.carrier;
    for (const ally of rounds.state.players) {
      if (!ally.alive || ally.team !== human.team) continue;
      const age = time - (calls.get(ally.id) ?? -Infinity);
      const orange = age < 1.6 && Math.floor(time*8)%2 === 0;
      if (ally !== human) blip(ally.position, !hybrid && orange ? '#fb923c' : carrier === ally.id ? '#f43f5e' : '#34d399', ally.yaw);
      if (hybrid && age < 1.4) {
        ctx.globalAlpha = 1-age/1.4;
        circle(...project(ally.position),4+24*age/1.4,'#fb923c'); ctx.globalAlpha = 1;
      }
    }
    if (hybrid) {
      for (const mark of losses) {
        ctx.globalAlpha = 1-(time-mark.start)/3;
        label(...project(mark.position),'×','#f87171');
      }
      ctx.globalAlpha = 1;
      for (const contact of contacts.values()) {
        if (contact.current) blip(contact.position,'#ef4444');
        else {
          ctx.globalAlpha = Math.max(0,1-(time-contact.seen)/2);
          label(...project(contact.position),'?','#f87171'); ctx.globalAlpha = 1;
        }
      }
    }
    if (human.team === 'OPS') {
      ctx.globalAlpha = .7+.3*Math.sin(time*9);
      for (const h of obj.hostages || []) if (!h.rescued && h.health>0) {
        if (h.fear === 'panic') label(...project(h.position),'H!','#fbbf24');
        else circle(...project(h.position),4,'#38bdf8',true);
      }
      ctx.globalAlpha = 1;
    } else if (!obj.resolution && (obj.dropped || (obj.planted && obj.position))) {
      const [x,y] = project(obj.dropped || obj.position);
      const wave = (time*(obj.planted ? 2.8 : .8))%1;
      ctx.globalAlpha = 1-wave;
      circle(x,y,5+wave*13,'#f43f5e');
      ctx.globalAlpha = obj.planted && wave>.5 ? .4 : 1;
      ctx.fillStyle = '#f43f5e'; ctx.fillRect(x-4,y-4,8,8);
      ctx.globalAlpha = 1;
    }
    circle(0,0,8,carrier === human.id ? '#f43f5e' : 'rgba(255,255,255,.38)');
    circle(0,0,3,'white',true); arrow(0,0,0,'white');
    ctx.font = 'bold 10px monospace';
    label(-98*s,98*c,'N','#34d399');
    label(98*s,-98*c,'S','#a4b9ae');
    label(-98*c,-98*s,'E','#a4b9ae');
    label(98*c,98*s,french()?'O':'W','#a4b9ae');
    ctx.restore(); ctx.lineWidth = 1.8; circle(0,0,109,'rgba(52,211,153,.78)');
  }
  // The recorder reads the last scan, never the current pose of a hidden enemy.
  // Keep team/drone blips anonymous and distinct from direct optical contact.
  function readings() {
    const human = rounds.human, {players,objective} = rounds.state;
    const allies = [], radar = [], markers = [];
    const s = Math.sin(human.yaw), c = Math.cos(human.yaw);
    function blip(list,p,fields) {
      const x = p.x-human.position.x, z = p.z-human.position.z;
      if (Math.hypot(x,z)*220/86*zoom > 109) return;
      const y = p.y-human.position.y;
      list.push({...fields, right:Math.round((-c*x+s*z)*2)/2, forward:Math.round((s*x+c*z)*2)/2,
        level:y>2 ? 1 : y< -2 ? -1 : 0});
    }
    players.forEach((ally,slot) => {
      if (ally !== human && ally.alive && ally.team === human.team) blip(allies,ally.position,{slot});
    });
    if (hybrid) for (const contact of contacts.values())
      blip(radar,contact.position,{current:contact.current,age:Math.round((time-contact.seen)*1000)/1000});
    if (human.team === 'OPS') {
      for (const h of objective.hostages || []) if (!h.rescued && h.health>0)
        blip(markers,h.position,{kind:h.isVip ? 'vip' : 'hostage'});
    } else if (!objective.resolution && (objective.dropped || (objective.planted && objective.position))) {
      blip(markers,objective.dropped || objective.position,{kind:'c4'});
    }
    return {allies,radar,markers,hybrid};
  }
  return {element, update, reset, overview, readings};
}

export { createTacticalRadar };
