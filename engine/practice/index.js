import { CP_WEAPON_DATA } from '../combat/arsenal.js';
export { addPracticeLayout } from './layout.js';
export { installContacts } from './contacts.js';

const copy = {
  fr: {
    label: 'Pratique',
    course: 'Parcours',
    range: 'Stand',
    floors: 'Surfaces',
    retry: 'Recommencer',
    rearm: 'Réarmer',
    surface: 'Surface',
    airborne: 'En l’air',
    ready: 'Franchissez la ligne de départ en avançant.',
    next: 'Prochain passage',
    skipped: 'Passez d’abord par le repère indiqué.',
    finished: 'Parcours terminé',
    best: 'Meilleur',
    routeProgress: 'Points de passage',
    shots: 'Tirs',
    hits: 'Touches',
    accuracy: 'Précision',
    hit: 'Cible touchée',
    rearmed: 'Cibles et munitions réarmées.',
    aim: 'Touchez les cibles fixes et mobiles.',
    tested: 'Matières essayées',
    explore: 'Parcourez la grille des surfaces.',
    bars: 'Barreaux',
    nearRange: 'Pour activer les cibles, choisissez Stand ou appuyez sur Y.',
    leftBlock: 'Montez sur le bloc de gauche.',
    rightBlock: 'Montez sur le bloc de droite.',
  },
  en: {
    label: 'Practice',
    course: 'Time trial',
    range: 'Range',
    floors: 'Surfaces',
    retry: 'Restart',
    rearm: 'Rearm',
    surface: 'Surface',
    airborne: 'Airborne',
    ready: 'Move forward to cross the start line.',
    next: 'Next checkpoint',
    skipped: 'Go through the marked checkpoint first.',
    finished: 'Course complete',
    best: 'Best',
    routeProgress: 'Checkpoints',
    shots: 'Shots',
    hits: 'Hits',
    accuracy: 'Accuracy',
    hit: 'Target hit',
    rearmed: 'Targets and ammunition rearmed.',
    aim: 'Hit the static and moving targets.',
    tested: 'Surfaces tested',
    explore: 'Walk across the surface panels.',
    bars: 'Rungs',
    nearRange: 'Select Range or press Y to activate the targets.',
    leftBlock: 'Step onto the left block.',
    rightBlock: 'Step onto the right block.',
  },
};

const surfaces = {
  concrete: ['Béton', 'Concrete'],
  stone: ['Pierre', 'Stone'],
  asphalt: ['Asphalte', 'Asphalt'],
  sand: ['Sable', 'Sand'],
  dirt: ['Terre', 'Dirt'],
  gravel: ['Gravier', 'Gravel'],
  wood: ['Bois', 'Wood'],
  metal: ['Métal', 'Metal'],
  grate: ['Caillebotis', 'Grate'],
  vent: ['Conduit', 'Vent'],
  ladder: ['Échelle', 'Ladder'],
  snow: ['Neige', 'Snow'],
  glass: ['Verre', 'Glass'],
  water: ['Eau peu profonde', 'Shallow water'],
  water_deep: ['Eau profonde', 'Deep water'],
};

const shortcuts = { KeyH: 'course', KeyM: 'floors', KeyY: 'range', KeyU: 'reset' };

const colors = { next: 0x72e9e3, waiting: 0xbdcaca, passed: 0x728d84, fixed: 0xffab52, moving: 0x59dfdf };
const asVector = (T, p) => (Array.isArray(p) ? new T.Vector3(...p) : new T.Vector3(p.x, p.y, p.z));

export function installPractice(G, layout) {
  const root = window;
  const recordKey = 'chokepoint.' + window.__CHOKEPOINT_MAP.id + '.practice.best';
  G.game.run.cut = 0;
  if (!layout) return null;
  const T = G.THREE;
  const court = new T.Group();
  court.name = 'practice-feedback';
  G.scene.add(court);

  const routeMarkers = new T.Group(),
    rangeTargets = new T.Group();
  court.add(routeMarkers, rangeTargets);
  const pads = layout.surfaces || [];
  const firstPad = pads[0];
  const floorSpawn =
    layout.surfaceSpawn ??
    (firstPad
      ? {
          position: [(firstPad.min[0] + firstPad.max[0]) / 2, firstPad.min[1], firstPad.max[2] + 2],
          yaw: 0,
        }
      : layout.courseSpawn);
  const spawns = { course: layout.courseSpawn, floors: floorSpawn, range: layout.rangeSpawn };
  const firingLine = asVector(T, spawns.range.position);
  function markerAt(position, radius) {
    const marker = new T.Mesh(
      new T.RingGeometry(radius * 0.78, radius * 0.86, 40),
      new T.MeshBasicMaterial({
        color: colors.waiting,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.copy(position);
    marker.position.y += 0.045;
    routeMarkers.add(marker);
    return marker;
  }
  const checkpoints = layout.checkpoints.map((item) => {
    const position = asVector(T, item.position);
    return { ...item, position, marker: markerAt(position, item.radius) };
  });
  const steps = [];
  for (const side of ['left', 'right']) {
    const block = layout.stepBlocks?.find((item) => item.side === side);
    if (!block) continue;
    const { min, max } = block;
    const position = new T.Vector3((min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2);
    steps.push({ ...block, marker: markerAt(position, Math.min(max[0] - min[0], max[2] - min[2]) * 0.61) });
  }

  const targets = layout.targets.map((item) => {
    const center = asVector(T, item.position);
    const yaw = item.yaw ?? 0;
    const target = new T.Group();
    target.position.copy(center);
    target.rotation.y = yaw;
    const face = new T.Mesh(
      new T.CylinderGeometry(item.radius, item.radius, 0.06, 48),
      new T.MeshBasicMaterial({ color: 0x182833 }),
    );
    face.rotation.x = Math.PI / 2;
    target.add(face);
    const color = item.move ? colors.moving : colors.fixed;
    for (const [inner, outer, z] of [
      [0.76, 0.94, 0.032],
      [0.45, 0.56, 0.034],
      [0, 0.18, 0.035],
    ]) {
      const ring = new T.Mesh(
        new T.RingGeometry(item.radius * inner, item.radius * outer, 40),
        new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
      );
      ring.position.z = z;
      target.add(ring);
    }
    rangeTargets.add(target);
    return {
      id: item.id,
      object: target,
      center,
      radius: item.radius,
      normal: new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
      move: item.move,
      axis: item.move && asVector(T, item.move.axis).normalize(),
      downUntil: 0,
    };
  });

  const panel = document.createElement('section');
  panel.className = 'cp-practice';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="cp-practice-tabs">
      <button type="button" data-action="course"><span></span><kbd>H</kbd></button>
      <button type="button" data-action="floors"><span></span><kbd>M</kbd></button>
      <button type="button" data-action="range"><span></span><kbd>Y</kbd></button>
      <button type="button" data-action="reset"><span></span><kbd>U</kbd></button>
    </div>
    <div class="cp-practice-card">
      <div class="cp-practice-main"><strong data-field="metric"></strong><span data-field="detail"></span></div>
      <div class="cp-practice-track" aria-hidden="true"></div>
      <p class="cp-practice-context"><span data-field="place"></span><span data-field="surface"></span></p>
      <p class="cp-practice-hint" data-field="hint"></p>
      <p class="cp-practice-notice" role="status" aria-live="polite"></p>
    </div>`;
  const host = document.getElementById('app') || document.body;
  host.dataset.practiceArea = 'true';
  host.append(panel);
  const labels = Object.fromEntries(
    [...panel.querySelectorAll('button')].map((button) => [button.dataset.action, button]),
  );
  const fields = Object.fromEntries(
    [...panel.querySelectorAll('[data-field]')].map((field) => [field.dataset.field, field]),
  );
  const track = panel.querySelector('.cp-practice-track');
  const notice = panel.querySelector('.cp-practice-notice');
  const pips = checkpoints.map(() => track.appendChild(document.createElement('i')));

  let mode = 'course',
    progress = 0,
    stepBlockProgress = 0,
    best = null,
    final = null,
    start = null,
    pausedAt = null;
  let previous = null,
    wrong = null,
    flashUntil = 0,
    feedback = '',
    feedbackUntil = 0,
    rangeTime = 0;
  let shots = 0,
    hits = 0,
    hitSinceTrigger = false,
    lastTarget = null;
  let surface = null,
    splits = [],
    paintAt = 0,
    disposal = false;
  const visited = new Set();
  try {
    const previousBest = Number(root.sessionStorage.getItem(recordKey));
    if (Number.isFinite(previousBest) && previousBest > 0) best = previousBest;
  } catch {}
  const stamp = () => root.performance.now();
  const seconds = (now = stamp()) => final ?? (start === null ? 0 : Math.max(0, ((pausedAt ?? now) - start) / 1000));
  const locale = () => (document.documentElement.lang.toLowerCase().startsWith('fr') ? 'fr' : 'en');
  const put = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  const timer = (value) => {
    const hundredths = Math.floor(value * 100);
    const decimal = locale() === 'fr' ? ',' : '.';
    return `${Math.floor(hundredths / 6000)}:${String(Math.floor(hundredths / 100) % 60).padStart(2, '0')}${decimal}${String(hundredths % 100).padStart(2, '0')}`;
  };

  function checkpointLabel(checkpoint) {
    return checkpoint ? checkpoint.label?.[locale()] || checkpoint.id : '—';
  }

  function paint(now = stamp()) {
    panel.hidden = G.game.state !== 'playing';
    const t = copy[locale()];
    panel.setAttribute('aria-label', t.label);
    put(labels.course.firstElementChild, t.course);
    put(labels.floors.firstElementChild, t.floors);
    put(labels.range.firstElementChild, t.range);
    put(labels.reset.firstElementChild, mode === 'range' ? t.rearm : t.retry);
    labels.course.setAttribute('aria-pressed', String(mode === 'course'));
    labels.floors.setAttribute('aria-pressed', String(mode === 'floors'));
    labels.range.setAttribute('aria-pressed', String(mode === 'range'));
    const runner = mode === 'course';
    const exploring = mode === 'floors';
    const checkpoint = checkpoints[progress];
    const step = checkpoint?.id === 'steps' ? steps[stepBlockProgress] : null;
    const position = G.player.pos;
    const nearRange = mode !== 'range' && position.distanceToSquared(firingLine) <= 7.5 ** 2;
    track.hidden = !runner;
    panel.dataset.mode = mode;
    panel.dataset.hit = String(now < flashUntil);
    put(
      fields.metric,
      runner ? timer(seconds(now)) : exploring ? `${visited.size} / ${pads.length}` : `${hits} / ${shots}`,
    );
    put(
      fields.detail,
      runner
        ? `${progress}/${checkpoints.length} · ${t.routeProgress}${best === null ? '' : ' · ' + t.best + ' ' + timer(best)}`
        : exploring
          ? t.tested
          : `${t.hits} / ${t.shots} · ${t.accuracy} ${shots ? Math.round((100 * hits) / shots) + ' %' : '—'}`,
    );
    put(
      fields.place,
      runner
        ? final !== null
          ? t.finished
          : start === null
            ? t.ready
            : step
              ? t[step.side + 'Block']
              : `${t.next} · ${checkpointLabel(checkpoint)}`
        : exploring
          ? t.explore
          : t.aim,
    );
    const name =
      surface === 'ladder' && !G.level.onLadder
        ? t.bars
        : (surfaces[surface]?.[locale() === 'fr' ? 0 : 1] ?? (surface || t.airborne));
    put(fields.surface, `${t.surface} · ${name}`);
    put(fields.hint, nearRange ? t.nearRange : '');
    for (const [index, pip] of pips.entries()) {
      pip.dataset.state = index < progress ? 'passed' : index === progress ? 'next' : 'waiting';
    }
    put(notice, now < feedbackUntil ? t[feedback] || '' : '');
  }

  function resetWeapon() {
    const weapon = G.weapon;
    weapon?.reset?.();
    if (!weapon) return;
    const profile = weapon.profile;
    if (Number.isFinite(profile?.magSize ?? weapon.magSize)) weapon.ammo = profile?.magSize ?? weapon.magSize;
    if (Number.isFinite(profile?.reserveMax ?? weapon.reserveMax))
      weapon.reserve = profile?.reserveMax ?? weapon.reserveMax;
    if (G.cpEquipment?.active === 'ballistic_shield') {
      const sidearm = G.cpEquipment.ballisticShieldCompanion;
      const reserve = CP_WEAPON_DATA.guns[sidearm]?.reserveMax;
      if (Number.isFinite(reserve)) {
        G.inventory?.setReserveFor?.(sidearm, reserve);
        G.inventory?.reloadAmmoFor?.(sidearm);
        G.inventory?.setReserveFor?.(sidearm, reserve);
      }
    }
  }

  function reset(modeToSet, relocate = true) {
    mode = modeToSet;
    progress = 0;
    stepBlockProgress = 0;
    start = null;
    pausedAt = null;
    final = null;
    previous = null;
    wrong = null;
    shots = 0;
    hits = 0;
    lastTarget = null;
    hitSinceTrigger = false;
    splits = [];
    rangeTime = 0;
    flashUntil = 0;
    surface = null;
    visited.clear();
    feedbackUntil = 0;
    if (relocate) {
      const spawn = spawns[mode];
      G.player.reset({ pos: asVector(T, spawn.position), yaw: spawn.yaw ?? 0 });
      G.audio?.resetRound?.();
      resetWeapon();
    }
    court.visible = G.game.state === 'playing';
    routeMarkers.visible = mode === 'course';
    rangeTargets.visible = mode === 'range';
    for (const target of targets) {
      target.object.position.copy(target.center);
      target.object.visible = true;
      target.downUntil = 0;
    }
    paintMarkers();
    paint();
    G.events.emit('practice:reset', { mode });
  }

  function announce(key, now = stamp()) {
    feedback = key;
    feedbackUntil = now + 1550;
    paint(now);
  }

  function paintMarkers() {
    for (const [index, { id, marker }] of checkpoints.entries()) {
      const phase = index < progress ? 'passed' : index === progress ? 'next' : 'waiting';
      marker.visible = id !== 'steps' || !steps.length;
      marker.material.color.setHex(colors[phase]);
      marker.material.opacity = phase === 'next' ? 0.92 : phase === 'passed' ? 0.23 : 0.38;
    }
    for (const [index, step] of steps.entries()) {
      step.marker.visible = checkpoints[progress]?.id === 'steps' && index === stepBlockProgress;
      step.marker.material.color.setHex(colors.next);
      step.marker.material.opacity = 0.92;
    }
  }

  function choose(next) {
    if (G.game.state !== 'playing') return false;
    if (next === 'reset') {
      reset(mode);
      if (mode === 'range') announce('rearmed');
    } else if (Object.hasOwn(spawns, next) && next !== mode) reset(next);
    // HUD clicks return keyboard controls to the game canvas.
    document.getElementById('view')?.focus({ preventScroll: true });
    return true;
  }

  function keyboard(event) {
    const action = shortcuts[event.code];
    if (
      !action ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      G.cpEquipment?.menuOpen ||
      event.target?.closest?.('input,select,textarea,[contenteditable=true]')
    )
      return;
    if (choose(action)) event.preventDefault();
  }
  function click(event) {
    const action = event.target.closest('button')?.dataset.action;
    if (action) choose(action);
  }
  function gameState({ state, prev }) {
    if (state === 'paused' && start !== null && final === null) pausedAt = stamp();
    if (state === 'playing') {
      if (prev === 'paused' && pausedAt !== null) {
        start += stamp() - pausedAt;
        pausedAt = null;
      } else if (prev !== 'paused') reset('course');
    }
    court.visible = state === 'playing';
    paint();
  }

  function crosses(from, to, checkpoint) {
    const p = checkpoint.position,
      dx = to.x - from.x,
      dz = to.z - from.z;
    const gate = checkpoint.gate;
    if (gate) {
      if (from.z <= gate.z || to.z > gate.z || (gate.crouching && !G.player.crouching)) return false;
      const at = (gate.z - from.z) / dz,
        y = from.y + (to.y - from.y) * at;
      return (
        Math.abs(from.x + dx * at - p.x) <= (gate.halfWidth ?? checkpoint.radius) &&
        (gate.minY === undefined ? Math.abs(y - p.y) <= (checkpoint.height ?? 1.25) : y >= gate.minY)
      );
    }
    const length = dx * dx + dz * dz;
    const nearest = length ? Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.z - from.z) * dz) / length)) : 0;
    return (
      Math.hypot(from.x + dx * nearest - p.x, from.z + dz * nearest - p.z) <= checkpoint.radius &&
      Math.abs(from.y + (to.y - from.y) * nearest - p.y) <= (checkpoint.height ?? 1.25)
    );
  }

  function stepCourse(position, now) {
    if (final !== null) return;
    if (!previous) return;
    const expected = checkpoints[progress];
    if (!expected) return;
    const block = expected.id === 'steps' ? steps[stepBlockProgress] : null;
    let passed = false;
    if (block) {
      const { min, max } = block;
      const margin = 0.08;
      if (
        G.player.onGround &&
        position.x >= min[0] + margin &&
        position.x <= max[0] - margin &&
        position.z >= min[2] + margin &&
        position.z <= max[2] - margin &&
        Math.abs(position.y - max[1]) < 0.12
      ) {
        stepBlockProgress++;
        G.events.emit('practice:step-block', {
          id: block.id,
          side: block.side,
          index: stepBlockProgress,
          position: position.clone(),
        });
        passed = stepBlockProgress === steps.length;
        paintMarkers();
        paint(now);
      }
    } else passed = crosses(previous, position, expected);
    if (passed) {
      if (start === null) {
        start = now;
        G.events.emit('practice:start', { mode });
      }
      const split = seconds(now);
      progress++;
      splits.push({ id: expected.id, seconds: split });
      G.events.emit('practice:checkpoint', {
        id: expected.id,
        index: progress,
        total: checkpoints.length,
        seconds: split,
      });
      if (progress === checkpoints.length) {
        final = split;
        best = best === null ? final : Math.min(best, final);
        try {
          root.sessionStorage.setItem(recordKey, String(best));
        } catch {}
        G.events.emit('practice:finish', { seconds: final, best });
      }
      paintMarkers();
      paint(now);
      return;
    }
    const skipped = checkpoints.slice(progress + 1).find((item) => crosses(previous, position, item));
    if (skipped && skipped.id !== wrong) announce('skipped', now);
    wrong = skipped?.id ?? null;
  }

  function moveTargets(dt) {
    rangeTime += dt;
    for (const target of targets) {
      target.object.visible = rangeTime >= target.downUntil;
      if (!target.move) continue;
      const { amplitude, frequency, phase = 0 } = target.move;
      const swing = Math.sin(rangeTime * frequency * 2 * Math.PI + phase) * amplitude;
      target.object.position.copy(target.center).addScaledVector(target.axis, swing);
    }
  }

  const ballistics = G.combat.playerShot;
  const offset = new T.Vector3(),
    impactPoint = new T.Vector3();
  function playerShot(origin, dir, options = {}) {
    if (mode === 'range' && G.game.state === 'playing' && origin && dir) {
      let distance = options.range ?? 300,
        selected = null;
      for (const target of targets) {
        if (!target.object.visible) continue;
        const incidence = dir.dot(target.normal);
        if (incidence >= -0.001) continue;
        offset.copy(target.object.position).sub(origin);
        const along = offset.dot(target.normal) / incidence;
        if (along <= 0 || along >= distance) continue;
        impactPoint.copy(origin).addScaledVector(dir, along);
        if (impactPoint.distanceToSquared(target.object.position) > target.radius ** 2) continue;
        selected = target;
        distance = along;
      }
      if (selected) {
        const obstruction = G.physics.raycast(origin, dir, distance);
        if (!obstruction || obstruction.dist >= distance - 0.015) {
          const point = origin.clone().addScaledVector(dir, distance);
          const impact = {
            point,
            normal: selected.normal.clone(),
            dist: distance,
            surface: 'metal',
            enemy: null,
            dir,
            from: 'player',
            practiceTarget: selected.id,
          };
          selected.downUntil = rangeTime + 0.9;
          selected.object.visible = false;
          hitSinceTrigger = true;
          lastTarget = selected.id;
          G.events.emit('impact', impact);
          G.events.emit('practice:target', { id: selected.id, distance, position: point.clone() });
          return impact;
        }
      }
    }
    return ballistics.call(this, origin, dir, options);
  }
  G.combat.playerShot = playerShot;

  function shot() {
    if (mode !== 'range' || G.game.state !== 'playing') return;
    shots++;
    if (hitSinceTrigger) {
      hits++;
      flashUntil = stamp() + 260;
      G.hud?.hitmarker?.('hit');
      announce('hit');
    }
    hitSinceTrigger = false;
    paint();
  }

  function update(dt) {
    if (G.game.state !== 'playing') return;
    const player = G.player,
      position = player.pos,
      now = stamp();
    if (mode === 'course') stepCourse(position, now);
    else if (mode === 'range') moveTargets(dt);
    else if (player.onGround) {
      const pad = pads.find(
        ({ min, max, top }) =>
          position.x >= min[0] &&
          position.x <= max[0] &&
          position.z >= min[2] &&
          position.z <= max[2] &&
          Math.abs(position.y - (top ?? max[1])) <= 0.16,
      );
      if (pad && !visited.has(pad.id)) {
        visited.add(pad.id);
        G.events.emit('practice:surface', { material: pad.id, count: visited.size, total: pads.length });
      }
    }
    previous = previous ? previous.copy(position) : position.clone();
    if (now < paintAt) return;
    paintAt = now + 85;
    surface = G.level.onLadder
      ? 'ladder'
      : player.onGround
        ? G.audio?.audioMaterialAt?.(position) ||
          layout.audioMaterialAt?.(position) ||
          G.level.groundSurfaceAt?.(position.x, position.z)
        : null;
    paint(now);
  }

  const unsubscribe = [
    G.events.on('game:state', gameState),
    G.events.on('weapon:fire', shot),
    G.events.on('equipment:ballisticShieldFire', shot),
  ];
  const language = new MutationObserver(() => paint());
  language.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  panel.addEventListener('click', click);
  root.addEventListener('keydown', keyboard);
  reset('course', false);

  return {
    root: court,
    update,
    choose,
    diagnostics() {
      return {
        mode,
        progress,
        total: checkpoints.length,
        seconds: seconds(),
        best,
        completed: final !== null,
        running: start !== null && final === null,
        splits: splits.map((split) => ({ ...split })),
        surface,
        shots,
        hits,
        lastTarget,
        visited: [...visited],
        totalSurfaces: pads.length,
        stepBlockProgress,
        targets: targets.map((target) => ({
          id: target.id,
          moving: !!target.move,
          active: target.object.visible,
          position: target.object.position.toArray(),
        })),
      };
    },
    dispose() {
      if (disposal) return;
      disposal = true;
      for (const off of unsubscribe) off?.();
      language.disconnect();
      root.removeEventListener('keydown', keyboard);
      panel.remove();
      delete host.dataset.practiceArea;
      if (G.combat.playerShot === playerShot) G.combat.playerShot = ballistics;
      court.removeFromParent();
      court.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
    },
  };
}
