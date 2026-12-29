import { CPWeaponRules, stepAim, aimWeight as ease } from '../combat/firearms.js';

// The weapon clock runs independently of sprite decoding and frame rate.
// An unattached transform supplies the depth of the muzzle flash and the
// ejection point when the current illustration has no ejection anchor.
async function dm(i) {
  const {Group, Vector3} = i.THREE;
  const root = new Group();
  root.name = 'First person anchors';
  const origin = new Vector3(), direction = new Vector3(), end = new Vector3();
  const muzzle = new Vector3(), eject = new Vector3(), velocity = new Vector3();
  const random = i.rng?.fork?.() || Math.random;
  const state = { t: 0, bobPhase: 0, bobAmt: 0, wasGround: true, lastVy: 0 };
  // A holstered gun finishes its cycle while another gun can fire independently.
  const nextShotAt = new Map();
  const spring = (k, c) => ({k, c, x: 0, v: 0});
  const yaw = spring(110, 15), pitch = spring(110, 15);
  const lift = spring(140, 13), tilt = spring(140, 13), roll = spring(300, 20);
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = (x,min=0,max=1) => Math.min(max, Math.max(min, x));
  const damp = (x,target,speed,dt) => target + (x-target)*Math.exp(-speed*dt);
  const profile = () => weapon.cpEffectiveProfile || weapon.profile;
  const weapon = {
    root, name: '', magSize: 30, damage: 26, rpm: 720, spread: .0125,
    debug: {noFire: false, freeze: false},
    reset, cancelAction, cycleReady, startCycle, update, muzzleWorld, reloadNow, cpFireRound: fire,
    get reloadProgress() { return state.reload ? state.reload.t / state.reload.T : null; },
    get reloadElapsed() { return state.reload?.t || 0; },
    get secondsSinceShot() { return state.t - state.lastShot; },
    setVisible(on) { root.visible = !!on; },
    addAmmo(count) {
      const before = weapon.reserve;
      weapon.reserve = Math.min(weapon.profile?.reserveMax ?? Infinity, before + count);
      if (weapon.reserve > before) i.audio.emitGameplaySound({type:'buy_ammo', local:true, source:i.player});
    },
    snap() {
      state.adsLin = i.input.ads ? 1 : 0;
      state.sprintT = i.player.sprinting ? 1 : 0;
      resetSprings();
    }
  };

  function resetSprings() {
    for (const s of [yaw,pitch,lift,tilt,roll]) s.x = s.v = 0;
  }

  function reset() {
    nextShotAt.clear();
    Object.assign(weapon, {ammo:30, reserve:150});
    cancelAction();
  }

  function cancelAction() {
    i.cpModes?.resetAction();
    Object.assign(weapon, {state:'idle', ads:0});
    Object.assign(state, {
      soloBurst:false, prevFire:false, dryDone:false, autoReload:-1, reload:null,
      lastShot:-9, adsLin:0, sprintT:0, reloadW:0, idleT:0, inspect:-1
    });
    resetSprings();
  }

  // Fire modes advance before both the shield and the ordinary weapon.
  // A sidearm therefore uses the same clock with or without the shield.
  function cycleReady(id) {
    return i.cpModes.time + 1e-9 >= (nextShotAt.get(id) ?? -Infinity);
  }

  function startCycle(profile, heldDt = 0) {
    const now = i.cpModes.time, due = nextShotAt.get(profile.id);
    // Carry only the fractional tick of a held trigger. A fresh press
    // or a long interruption cannot turn idle time into extra rounds.
    const start = heldDt > 0 && due > now - heldDt ? due : now;
    nextShotAt.set(profile.id, start + profile.cycleTime);
  }

  function anchor(out, x, y, z) {
    const camera = i.camera;
    const scale = Math.tan(camera.fov * Math.PI/360) / Math.tan((i.viewCamera?.fov || camera.fov) * Math.PI/360);
    root.updateMatrix();
    out.set(x,y,z).applyMatrix4(root.matrix);
    out.x *= scale;
    out.y *= scale;
    return out.applyQuaternion(camera.quaternion).add(camera.position);
  }

  function muzzleWorld(out = new Vector3()) {
    return weapon.visualMuzzleWorld ? weapon.visualMuzzleWorld(out) : anchor(out, 0, 0, -.531);
  }

  function reloadNow() {
    if (!weapon.profile || (i.inventory && !i.inventory.canReload) || i.cpModes?.pendingBurst) return false;
    const started = CPWeaponRules.startReload(weapon, state, i.events);
    if (started) i.cpModes?.reloading();
    return started;
  }

  function fire() {
    const {player, camera, fx, cpModes:modes} = i;
    modes.prepareShot();
    weapon.ammo--;
    state.lastShot = state.t;
    origin.copy(player.eye || camera.position);
    const hit = CPWeaponRules.firePellets(weapon, origin, camera.quaternion, Vector3,
      modes.random, i.combat, direction, i.matchRounds);
    if (hit?.point) end.copy(hit.point);
    else end.copy(origin).addScaledVector(direction, weapon.profile.maxDistance || 300);
    muzzleWorld(muzzle);
    if (fx?.tracer) i.vintageAssets.queueTracer(muzzle, end);
    if (fx?.shell) {
      if (weapon.visualEjectWorld) weapon.visualEjectWorld(eject);
      else anchor(eject, .023, .004, -.028);
      if (weapon.visualEjectVelocity) weapon.visualEjectVelocity(velocity, random);
      else velocity.set(2+random()*1.2, 1.2+random()*.8, .5-random()*.6).applyQuaternion(camera.quaternion);
      if (player.vel) velocity.add(player.vel);
      fx.shell(eject, velocity);
    }
    const shot = profile();
    if (!shot.silenced) i.render?.lightPool?.flash(muzzle, 0xffb060, 45, 9, .05);
    i.events.emit('weapon:fire', {
      origin, dir:direction, muzzle, ads:weapon.ads, weaponId:weapon.profile.id,
      silenced:!!shot.silenced, damage:shot.damage, rangeModifier:shot.rangeModifier
    });
    // Apply camera punch and schedule any follow-ups only after the first ray.
    modes.fired();
    if (i.level?.solo || i.level?.training) {
      // The solo ejection stream uses ten samples per shot. Three drive
      // velocity. Reserve the recoil sample and six flash variations even
      // with a pre-painted flash, so the next casing follows the same arc.
      for (let slot=3;slot<10;slot++) random();
      state.soloBurst=true;
    }
  }

  function update(dt, substep = 0) {
    const {input, player, cpModes:modes} = i;
    state.t += dt;
    modes?.flushBurst();
    if (!player?.alive || !input || !weapon.profile) {
      state.prevFire = false;
      return;
    }
    // Press and release can both land between two samples, in either order.
    const pressed = substep === 0 && !!input.pressed?.('fire');
    const trigger = (pressed || !!input.fire) && (!i.matchRounds || i.matchRounds.canFight) &&
      root.visible && !weapon.debug.noFire && (!i.inventory || i.inventory.canFire);
    const edge = trigger && (pressed || !state.prevFire);
    state.prevFire = trigger && !!input.fire;
    if (!trigger) state.dryDone = false;
    const sprinting = player.sprinting && !trigger && !input.ads && !state.reload;
    state.sprintT = damp(state.sprintT, sprinting ? 1 : 0, 9, dt);
    if (substep === 0 && input.pressed?.('reload')) reloadNow();
    if (state.autoReload >= 0) {
      state.autoReload -= dt;
      if (state.autoReload < 0) reloadNow();
    }
    const requested = trigger && (profile().trigger !== 'semi' || edge);
    CPWeaponRules.updateReload(weapon, state, i.events, dt, requested);
    if (requested && !state.reload && state.sprintT < .45) {
      if (weapon.ammo > 0) {
        if (cycleReady(weapon.profile.id)) {
          fire();
          startCycle(profile(), edge ? 0 : dt);
        }
      } else if (!state.dryDone) {
        state.dryDone = true;
        i.events.emit('weapon:dry', {});
        if (weapon.reserve > 0) state.autoReload = .32;
      }
    }
    if (state.soloBurst && state.t-state.lastShot>.24) {
      random(); // end-of-burst recoil phase on the same cosmetic stream
      state.soloBurst=false;
    }

    const aiming = input.ads && i.inventory?.canAim !== false && !modes?.hasSecondary &&
      modes?.canFire !== false && !i.cpEquipment?.active && !state.reload && state.sprintT < .35;
    state.adsLin = stepAim(state.adsLin,aiming,dt);
    weapon.ads = ease(state.adsLin);
    const speed = player.speed || 0;
    if (trigger || input.ads || state.reload || speed > .2 || state.sprintT > .1 ||
      (input.look && Math.abs(input.look.dx)+Math.abs(input.look.dy) > .002)) {
      state.idleT = 0;
      if (state.inspect >= 0) state.inspect = Math.max(state.inspect, 2.9);
    } else state.idleT += dt;
    if (state.inspect < 0 && state.idleT > 24) state.inspect = 0;
    if (state.inspect >= 0 && (state.inspect += dt) > 3.5) {
      state.inspect = -1;
      state.idleT = 0;
    }
    weapon.state = state.reload ? 'reloading' : state.inspect >= 0 ? 'inspect' :
      state.sprintT > .5 ? 'sprinting' : weapon.secondsSinceShot < .14 ? 'firing' : 'idle';
    if (!weapon.debug.freeze) moveAnchors(dt, player, input, speed, substep);
  }

  function step(s, target, dt) {
    const count = dt > .012 ? Math.ceil(dt / .008) : 1;
    const h = dt / count;
    for (let j = 0; j < count; j++) {
      s.v += ((target-s.x)*s.k - s.v*s.c)*h;
      s.x += s.v*h;
    }
  }

  function moveAnchors(dt, player, input, speed, substep) {
    const grounded = player.onGround !== false, vy = player.vel?.y || 0;
    const aim = weapon.ads, free = 1-aim, sprint = state.sprintT;
    const t = state.t, bob = mix(1,.3,aim);
    state.bobAmt = damp(state.bobAmt, grounded ? clamp(speed/3.6) : 0, 8, dt);
    if (speed > .3 && grounded) state.bobPhase += dt*(5.2+speed*1.55);
    const phase = state.bobPhase, weight = state.bobAmt * mix(1,.12,aim) * (1+sprint*1.4);
    const strideX = Math.sin(phase)*.006*weight;
    const strideY = (Math.sin(2*phase)*.0042-Math.pow(.5+.5*Math.cos(2*phase+.6),4)*.0048)*weight;
    if (substep === 0) {
      yaw.v += clamp(input.look?.dx || 0,-.2,.2)*3.2*mix(1,.4,aim);
      pitch.v += clamp(input.look?.dy || 0,-.2,.2)*2.6*mix(1,.4,aim);
    }
    step(yaw,0,dt);
    step(pitch,0,dt);
    yaw.x = clamp(yaw.x,-.09,.09);
    pitch.x = clamp(pitch.x,-.07,.07);
    if (state.wasGround && !grounded && vy > 1) {
      lift.v -= .22;
      tilt.v += .7;
    }
    if (!state.wasGround && grounded) {
      const impact = clamp(-state.lastVy*.06,0,.6);
      lift.v -= impact;
      tilt.v -= impact*3.2;
      roll.v += (random()-.5)*impact*2;
    }
    state.wasGround = grounded;
    if (!grounded) state.lastVy = vy;
    step(lift, grounded ? 0 : clamp(-vy*.0045,-.02,.024), dt);
    step(tilt, grounded ? 0 : clamp(vy*.012,-.06,.06), dt);
    step(roll,0,dt);
    const x = input.move?.x || 0, y = input.move?.y || 0, reload = state.reloadW;
    const look = state.inspect, ramp = a => ease(clamp(a/.5));
    const left = ramp(look)*(1-ramp(look-1.4));
    const right = ramp(look-1.5)*(1-ramp(look-2.8));
    const raise = ramp(look)*(1-ramp(look-2.9));
    root.position.set(
      mix(.118,0,aim)-.035*sprint-.03*reload+strideX+Math.sin(t*.85+1)*.0012*bob-yaw.x*.06-x*.004*free-.035*raise,
      mix(-.122,-.069,aim)+.004*sprint+.1*reload+strideY+Math.sin(t*1.7)*.0016*bob+pitch.x*.05+lift.x+.045*raise,
      mix(-.275,-.135,aim)+.03*sprint-.02*reload+y*.004*free*(1-sprint)
    );
    root.rotation.set(
      .034*free-.04*sprint+.46*reload+Math.sin(t*1.7+.8)*.0035*bob+Math.sin(2*phase+.5)*.008*weight+pitch.x+tilt.x+.3*raise,
      .085*free+.62*sprint+.22*reload+Math.sin(t*.6)*.002*bob+Math.sin(phase)*.01*weight+yaw.x+.18*raise+.25*right,
      -.03*free+.26*sprint-.8*reload+Math.sin(phase)*.014*weight+yaw.x*.7-x*.035*free+roll.x-.75*left+.55*right+Math.sin(t*.5)*.004*bob,
      'YXZ'
    );
  }

  reset();
  return weapon;
}

export { dm };
