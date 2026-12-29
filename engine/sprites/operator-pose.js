export const isPole = angle => angle === 'top' || angle === 'bottom';

// Keep a level sheet legible even when viewed straight down or up.
export const operatorTilt = pitch => Math.sign(pitch) * Math.max(0, Math.abs(pitch) - 69 * Math.PI / 180);

// Hysteresis prevents repeatedly swapping sheets at the same camera angle.
// Above and below use the ordinary eight views except on studies that
// include separate intermediate drawings.
export function elevationBand(pitch, previous = 'level') {
  const degrees = Math.abs(pitch) * 180 / Math.PI;
  if (degrees < (previous === 'level' ? 35 : 30)) return 'level';
  if (degrees >= (isPole(previous) ? 62 : 69)) return pitch < 0 ? 'bottom' : 'top';
  return pitch < 0 ? 'below' : 'above';
}

export function operatorPivot(clip, tick) {
  if (clip === 'death') return [.81,.63,.32,.32][tick-1];
  return /crouch|kneeling/i.test(clip) || clip === 'objective' ? .63 : .92;
}

// The feet already include the physics tuck. Only subtract its change when
// estimating vertical speed from successive bot or spectator positions.
export function jumpStage(rec, mover, y, crouched, dt) {
  const air = rec.air ??= {y, crouched, stage: -1, landing: 0};
  const grounded = mover.onGround !== false;
  if (grounded) {
    if (air.stage >= 0) air.landing = .09;
    else air.landing = Math.max(0, air.landing - dt);
    air.stage = -1;
  } else {
    air.landing = 0;
    const tucked = air.stage >= 0 && crouched !== air.crouched;
    const rise = y - air.y - (tucked ? (crouched ? 1 : -1) * CZ.movement.tuck : 0);
    const speed = mover.vel?.y ?? (dt > 0 && rise !== 0 ? rise / dt : null);
    // Bots can enter freeze time with onGround=false before the first
    // physics tick. Wait for motion or a real transition off the ground.
    if (air.grounded || air.stage >= 0 || speed) {
      const stage = speed == null ? 0 : speed > 1.6 ? 0 : speed < -1.6 ? 2 : 1;
      air.stage = Math.max(air.stage, stage);
    }
  }
  air.y = y;
  air.crouched = crouched;
  air.grounded = grounded;
  return air.landing > 0 ? 3 : air.stage;
}

const actions = new Set(['fire', 'fireLeft', 'reload', 'prime', 'throw', 'hit']);
const moving = new Set(['walk', 'run', 'crouchWalk']);

// Each composite row block contains one complete gait per action stage.
// The action clock and the feet are independent across turns and item swaps.
export function operatorFrame(rec, clips, mode, gait, crouched, raised, jump, progress) {
  const action = actions.has(mode);
  const suffix = action && mode[0].toUpperCase() + mode.slice(1);
  const airborne = crouched ? (raised ? 'raisedCrouchJump' : 'crouchJump') :
    (raised ? 'raisedJump' : 'jump');
  const jumping = jump >= 0 && clips[airborne] && !mode.startsWith('objective') && mode !== 'death';
  const motion = jumping ? airborne : gait;
  const steps = jumping ? 4 : moving.has(gait) ? 8 : 1;
  const step = jumping ? jump : Math.floor(rec.stride.phase * steps);
  if (action) {
    const pose = crouched ? 'crouch' + suffix : mode;
    const composite = motion + suffix;
    const stages = clips[pose] || clips[mode];
    const combined = steps > 1 && stages && clips[composite]?.count === steps * stages.count;
    if (combined || (!jumping && clips[pose])) {
      const stage = progress == null ? rec.age * stages.fps : progress * stages.count;
      const index = Math.min(stages.count - 1, Math.max(0, Math.floor(stage)));
      return {clip: combined ? composite : pose, frame: combined ? index * steps + step : index, action: mode};
    }
    // Missing action art (e.g. while loading a held sheet) should report
    // the visible pose. Never substitute a standing shot for a crouched one.
    mode = gait;
  }
  if (jumping) return {clip: airborne, frame: jump, action: airborne};
  if (!clips[mode]) mode = clips[gait] ? gait : crouched && clips.crouch ? 'crouch' : 'idle';
  const clip = clips[mode];
  const elapsed = Math.floor(rec.age * clip.fps);
  const frame = mode === 'death' ? Math.min(clip.count - 1, elapsed) :
    (mode === gait || mode.startsWith('raised')) && moving.has(gait)
      ? Math.floor(rec.stride.phase * clip.count) : elapsed % clip.count;
  return {clip: mode, frame, action: mode};
}

// Distance is horizontal travel since the last simulation sample. Camera-only
// redraws and airborne travel keep the current foot phase.
export function advanceOperatorStride(stride, distance, dt, grounded, walking, crouched) {
  if (dt > 0 && distance > dt * 9 + .1) {
    // A spawn or position correction is not a step.
    stride.phase = 0;
    stride.speed = 0;
    stride.stillTime = 0;
  } else if (dt > 0 && grounded) {
    const speed = distance / dt;
    // A fixed-step host can render several times between position updates.
    stride.stillTime = speed > .12 ? 0 : stride.stillTime + dt;
    stride.speed += (speed - stride.speed) * -Math.expm1(-dt / .06);
    if (stride.stillTime >= .06) stride.speed = 0;
  }
  stride.running = !walking && stride.speed > (stride.running ? 3.4 : 3.7);
  if (stride.speed <= .12) return crouched ? 'crouch' : 'idle';
  if (dt > 0 && grounded) {
    // Metres between successive contacts of the same boot. Running matches
    // the 1.8 m spacing between alternating step sounds in the simulation.
    const cycleLength = crouched ? 1.6 : stride.running ? 3.6 : 2.2;
    stride.phase = (stride.phase + distance / cycleLength) % 1;
  }
  if (crouched) return 'crouchWalk';
  return stride.running ? 'run' : 'walk';
}

export const raisedPoses = {idle: 'raised', walk: 'raisedWalk', run: 'raisedRun',
    crouch: 'raisedCrouch', crouchWalk: 'raisedCrouchWalk'};

export function objectivePose(action, height, crouched) {
  if (action === 'plant') {
    if (crouched) {
      if (height > 1.18) return 'objectiveOverheadKneeling';
      return height > .55 ? 'objectiveRaisedKneeling' : 'objective';
    }
    if (height > 1.18) return 'objectiveRaisedStanding';
    if (height > .72) return 'objectiveShelfStanding';
  }
  if (action === 'defuse' && height > .55) return crouched ? 'objectiveRaisedKneeling' : 'objectiveRaisedStanding';
  if (crouched) return 'objective';
  return height < .4 ? 'objectiveLowStanding' : 'objectiveStanding';
}
