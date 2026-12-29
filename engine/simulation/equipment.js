import { Vector3 } from '../../vendor/three/three.module.min.js';
import { FlashbangExposure } from './flashbang.js';

export const CPEquipmentRules={
  pullPinSeconds:.98,throwSeconds:.77,
  fuse:1.5,heDamage:100,heRadius:350*.0254,flashRadius:FlashbangExposure.radius,
  smokeDuration:21,smokeRadius:3,plantSeconds:3,bombSeconds:45,defuseKitSeconds:5,defuseSeconds:10,
  bombDamage:500,bombRadius:1750*.0254,slashRange:48*.0254,stabRange:32*.0254,
  ballisticShieldCompanion(held,owned){
    const pistols=['kron_p28','rh_45_covert','volk_9x19','falcon_50','arden_57'];
    if(held==='combat_knife' || (pistols.includes(held) && owned.includes(held)))return held;
    return pistols.find(id=>owned.includes(id)) || 'combat_knife';
  },
  throwPitch(pitchDegrees){return -10+pitchDegrees*(pitchDegrees<0?80/90:100/90);},
  throwSpeed(pitchDegrees){return Math.min(750,Math.max(0,(90-pitchDegrees)*6))*.0254;},
  blastVisible(type,lineOfSight){return type==='c4'||lineOfSight;},
  blast(damage,radius,distance){return damage*Math.max(0,1-Math.max(0,distance)/radius);},
  flash(distance,facing){return FlashbangExposure.curve(distance, typeof facing==='boolean' ? (facing ? 1 : -1) : facing);},
};

const R = CPEquipmentRules;
export const grenadeIds = new Set(['frag_grenade', 'stun_grenade', 'smoke_grenade']);

export function startGrenadeRecovery(actor, now) {
  actor.grenadeRecoveryUntil = now + R.throwSeconds;
  actor.drawUntil = Math.max(actor.drawUntil || 0, actor.grenadeRecoveryUntil);
}

// Sample the same body point for range and cover. The crouched hull is half
// as tall as the standing hull. Camera and animation easing do not move it.
export function fragTarget(feet, crouching, hostagePose) {
  return new Vector3(feet.x, feet.y + (crouching || hostagePose?.mode === 'cower' ? .4 : .8), feet.z);
}

export function blastAt(physics, position, point, damage, radius, type) {
  const distance = point.distanceTo(position);
  if (distance >= radius || !R.blastVisible(type, type === 'c4' || physics.lineOfSight(position, point))) return 0;
  return R.blast(damage, radius, distance);
}

// The native browser tracks temporary impairment on its enemy proxy and
// records an absolute match time on the actor. Headless seats own both.
export function flashTarget({ position, eye, yaw, pitch, clear, enemy, actor, state }) {
  // Use the current view, including recoil, even without an acquired target.
  yaw += (actor?.punch?.y || 0) * Math.PI / 180;
  pitch -= (actor?.punch?.x || 0) * Math.PI / 180;
  const forward = new Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
  const exposure = FlashbangExposure.sample(position, eye, forward, clear);
  const duration = FlashbangExposure.impairedDuration(exposure);
  if (duration > 0) {
    enemy.cpBlindRemaining = Math.max(enemy.cpBlindRemaining || 0, duration);
    if (actor && state) FlashbangExposure.record(actor, state.elapsed, exposure);
  }
  return exposure;
}

export function updateBlindness(enemies, dt) {
  for (const enemy of enemies) {
    if (enemy.cpBlindRemaining > 0) enemy.cpBlindRemaining = Math.max(0, enemy.cpBlindRemaining - dt);
  }
}

// The simulation owns the canister from launch through the last smoke puff.
// Each browser may attach props to these records without driving collisions.
export function createGrenadeSimulation({ physics, canThrow, ownerBlind, humanThrow, event, blast, stun, surfaceAt, effects = {} }) {
  const projectiles = [], clouds = [];
  let serial = 0;

  function grenadeLaunch(origin, direction, inheritedVelocity) {
    direction = direction.clone().normalize();
    const pitch = R.throwPitch(-Math.asin(Math.max(-1, Math.min(1, direction.y))) * 180 / Math.PI);
    const angle = pitch * Math.PI / 180;
    direction.y = 0;
    if (direction.lengthSq() < 1e-8) direction.set(0, 0, -1);
    direction.normalize().multiplyScalar(Math.cos(angle));
    direction.y = -Math.sin(angle);
    const velocity = direction.clone().multiplyScalar(R.throwSpeed(pitch));
    if (inheritedVelocity) velocity.add(inheritedVelocity);
    const obstacle = physics.raycast(origin, direction, 16 * .0254 + .045);
    const position = origin.clone().addScaledVector(direction, obstacle ? Math.max(0, obstacle.dist - .08) : 16 * .0254);
    return {position,velocity,bounces:0};
  }

  function spawnGrenade(type, origin, direction, inheritedVelocity, ownerId) {
    const p = {
      id: ++serial, type, ownerId, blind: ownerBlind(ownerId), remaining: R.fuse,
      ...grenadeLaunch(origin, direction, inheritedVelocity),
    };
    // The controller at detonation can differ from the one at release.
    if (humanThrow) p.humanThrow = humanThrow(ownerId);
    effects.spawn?.(p);
    projectiles.push(p);
    event('throw', { id: p.id, type, ownerId, position: p.position.clone(), velocity: p.velocity.clone() });
    return p;
  }

  function pin(owner, type, origin) {
    if (!grenadeIds.has(type) || !owner?.alive || !(owner.grenades?.[type] > 0) || !canThrow()) return false;
    event('pin', { type, ownerId: owner.id, position: origin.clone() });
    return true;
  }

  function release(owner, type, origin, direction, velocity = owner.vel) {
    if (!grenadeIds.has(type) || !owner?.alive || !(owner.grenades?.[type] > 0) || !canThrow()) return false;
    owner.grenades[type]--;
    spawnGrenade(type, origin, direction, velocity, owner.id);
    return true;
  }

  // A complete, already timed throw for isolated trajectory simulations.
  // Live controllers call pin and release separately, on different ticks.
  function throwRoundGrenade(type, owner, target) {
    if (!owner?.alive) return false;
    const origin = new Vector3(owner.position.x, owner.position.y + 1.35, owner.position.z);
    const direction = target.clone().sub(origin);
    if (direction.lengthSq() < .01) return false;
    return pin(owner, type, origin) && release(owner, type, origin, direction);
  }

  function bounce(p, surface) {
    event('bounce', { id: p.id, type: p.type, ownerId: p.ownerId, surface, position: p.position.clone() });
  }

  // Preview projectiles from the practice trajectory have no ID and stay silent.
  function moveProjectile(p, dt) {
    const n = Math.max(1, Math.ceil(dt / .02)), step = dt / n;
    const { position, velocity } = p;
    for (let i = 0; i < n; i++) {
      velocity.y -= 10.16 * step;
      const delta = velocity.clone().multiplyScalar(step), length = delta.length();
      if (length < 1e-8) continue;
      const direction = delta.multiplyScalar(1 / length);
      const hit = physics.raycast(position, direction, length + .045);
      if (hit) {
        position.copy(hit.point).addScaledVector(hit.normal, .05);
        const dot = velocity.dot(hit.normal);
        if (dot < 0) velocity.addScaledVector(hit.normal, -1.45 * dot);
        if (hit.normal.y > .65) {
          velocity.x *= .76;
          velocity.z *= .76;
          if (Math.abs(velocity.y) < .35) velocity.y = 0;
        }
        p.bounces++;
        if (p.id && p.bounces < 15 && dot < -.55) bounce(p, hit.surface);
      } else position.addScaledVector(direction, length);
      const floor = physics.groundHeight(position.x, position.z, position.y + .1);
      if (Number.isFinite(floor) && position.y < floor + .045) {
        position.y = floor + .045;
        if (velocity.y < 0) {
          if (p.id && !hit && p.bounces < 14 && velocity.y < -.55) bounce(p, surfaceAt(position));
          velocity.y *= -.45;
          velocity.x *= .76;
          velocity.z *= .76;
          p.bounces++;
        }
      }
    }
    if (p.id) effects.move?.(p, dt);
  }

  function detonate(p) {
    const { type, ownerId } = p;
    if (type === 'smoke_grenade') {
      const floor = physics.groundHeight(p.position.x, p.position.z, p.position.y + .1);
      if (p.position.y <= floor + .12 && p.velocity.lengthSq() < 1) {
        projectiles.splice(projectiles.indexOf(p), 1);
        const position = p.position.clone();
        position.y += .85;
        clouds.push({ canister: p, position, remaining: R.smokeDuration, age: 0, radius: R.smokeRadius, nextPuff: 0 });
        event('detonate', { id: p.id, type, ownerId, position: p.position.clone(),
          duration: R.smokeDuration, radius: R.smokeRadius, adapter: true });
      }
      return;
    }
    const position = p.position.clone();
    projectiles.splice(projectiles.indexOf(p), 1);
    effects.remove?.(p);
    if (type === 'frag_grenade') blast(position, R.heDamage, R.heRadius, type, ownerId, p.blind, p.humanThrow);
    else stun(position, ownerId);
  }

  function removeCloud(cloud) {
    clouds.splice(clouds.indexOf(cloud), 1);
    event('smokeEnd', { id: cloud.canister.id });
    effects.remove?.(cloud.canister);
  }

  function occludes(from, to) {
    if (!clouds.length) return false;
    const segment = to.clone().sub(from), lengthSq = segment.lengthSq();
    if (lengthSq < 1e-6) return false;
    return clouds.some(c => {
      const radius = c.radius * Math.min(1, c.age / 1.2);
      const t = Math.max(0, Math.min(1, c.position.clone().sub(from).dot(segment) / lengthSq));
      return from.clone().addScaledVector(segment, t).distanceTo(c.position) < radius * .92;
    });
  }

  function update(dt) {
    for (const p of [...projectiles]) {
      moveProjectile(p, dt);
      p.remaining -= dt;
      if (p.remaining <= 0) detonate(p);
    }
    for (const cloud of [...clouds]) {
      cloud.remaining -= dt;
      cloud.age += dt;
      if (cloud.remaining <= 0) removeCloud(cloud);
      else if (cloud.age >= cloud.nextPuff && cloud.remaining >= 2.5) {
        cloud.nextPuff = cloud.age + .12;
        effects.puff?.(cloud);
      }
    }
  }

  function reset() {
    for (const p of projectiles) effects.remove?.(p);
    projectiles.length = 0;
    for (const c of [...clouds]) removeCloud(c);
  }

  return { projectiles, clouds, grenadeLaunch, moveProjectile, spawnGrenade, pin, release, throwRoundGrenade, occludes, update, reset };
}

// Tactical match adapter. The offline host also has a local eye, practice
// targets and a flash renderer. A headless round needs only operator poses.
export function createRoundEquipment({ match, physics, getAI, eyeHeight, resolveDamage, hearing, onEquipment, humanAim }) {
  const state = match.state;
  const clear = (from, to) => physics.lineOfSight(from, to);
  function event(name, data) {
    onEquipment?.(name, data);
    if (name === 'smokeEnd') return;
    const source = match.getPlayer(data.ownerId);
    const type = name === 'detonate'
      ? { stun_grenade: 'flash', smoke_grenade: 'smoke_pop', frag_grenade: 'grenade_he' }[data.type]
      : 'grenade_' + name;
    hearing.emit({ type, source, position: data.position });
    if (name === 'detonate' && data.ownerId) getAI().grenadeDetonated(data.ownerId, data.type, data.position);
  }

  function blast(position, damage, radius, type, ownerId, blind) {
    const targets = state.objective?.kind === 'hostage'
      ? state.players.concat(state.objective.hostages) : state.players;
    for (const actor of targets) {
      if (actor.rescued || !(actor.alive ?? actor.health > 0)) continue;
      const point = fragTarget(actor.position, actor.crouching, actor.hostagePose);
      const amount = blastAt(physics, position, point, damage, radius, type);
      if (amount > 0) resolveDamage(actor, amount, ownerId, { armorRatio: .5, hitgroup: 'generic', type, ownerId, blind, blastOrigin:position });
    }
    event('detonate', { type, ownerId, position, damage, radius });
  }

  function stun(position, ownerId) {
    for (const actor of state.players) {
      if (!actor.alive) continue;
      const { x, y, z } = actor.position;
      flashTarget({ position, eye: new Vector3(x, y + eyeHeight(actor), z), yaw: actor.yaw || 0,
        pitch: actor.pitch || 0, clear, enemy: actor, actor, state });
    }
    event('detonate', { type: 'stun_grenade', ownerId, position, radius: R.flashRadius });
  }

  const simulation = createGrenadeSimulation({
    physics, event, blast, stun, surfaceAt: hearing.surfaceAt,
    canThrow: () => state.phase === 'live' || state.phase === 'planted',
    ownerBlind: id => match.getPlayer(id)?.blindedUntil > state.elapsed,
  });
  return {
    projectiles: simulation.projectiles, clouds: simulation.clouds,
    throwRoundGrenade: simulation.throwRoundGrenade, occludes: simulation.occludes,
    pin: simulation.pin,
    release(actor, type, eye, direction = humanAim(actor), velocity = actor.vel) {
      return simulation.release(actor, type, eye, direction, velocity);
    },
    enemyBlinded: actor => actor?.cpBlindRemaining > 0,
    update(dt) {
      updateBlindness(state.players, dt);
      simulation.update(dt);
    },
    reset() {
      simulation.reset();
      for (const actor of state.players) actor.cpBlindRemaining = actor.blindedUntil = actor.visionBlockedUntil = 0;
    },
  };
}
