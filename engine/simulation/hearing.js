import { Vector3 } from '../../vendor/three/three.module.min.js';
import { createCPFootsteps, surface, footstepSurface, gearEvent, observeGameplaySound } from './sounds.js';

// A bot's firing origin is the same point used by the shot trace and tracer.
// All other match cues originate at the actor or at an explicit world contact.
export function roundSound(event, who, aimHeight, includeHumanShots = false) {
  const { weapon, phase, empty } = event;
  const cue = (type, details) => ({
    type, source: who, position: event.position ?? who?.position, ...details,
  });
  switch (event.type) {
    case 'shot':
      if (!who || who.human && !includeHumanShots) return;
      if (weapon === 'combat_knife') return cue(event.contact === 'hit' ? 'combat_knife_flesh'
        : event.contact === 'world' ? 'combat_knife_wall' : 'combat_knife_air');
      return cue('shot', { weapon, silenced: !!event.silenced,
        position: event.origin ?? new Vector3(who.position.x, who.position.y + aimHeight(who), who.position.z) });
    case 'reloadStage':
      return cue(event.cue, { weapon, phase, empty });
    case 'damage':
      return cue(event.cause === 'fall' ? 'fall' : event.helmetHit ? 'hit_helmet'
        : event.hitgroup === 'head' ? 'hit_head' : event.armorHit ? 'hit_armor' : 'hit_flesh',
        { impactGroup: event.impactGroup });
    case 'death': return cue('death');
    case 'plantStarted': return cue('c4_plant');
    case 'defuseStarted': return cue('c4_defuse');
    case 'defused': return { type: 'c4_defused', source: null, position: event.position };
    case 'bombDropped': case 'weaponDropped': return cue('drop', { local: false });
    case 'bombPickedUp': case 'weaponPickedUp': case 'defuseKitPickedUp': return cue('pickup');
    case 'buy': case 'spawnGear':
      if (who && !event.atSpawn) return gearEvent(who, event.item);
  }
}

export function createRoundHearing({ match, map, physics, getAI, aimHeight }) {
  const probe = new Vector3();
  const down = new Vector3(0, -1, 0);
  const floor = p => physics.raycast(probe.set(p.x, p.y + .18, p.z), down, .65)?.surface;
  const surfaceAt = p => surface(floor(p));

  function emit(event) {
    if (!event) return;
    const position = event.position || event.source?.position;
    observeGameplaySound(getAI(), match.state.phase, event, position);
  }
  const footfalls = createCPFootsteps(
    event => map.playFootfall ? map.playFootfall(event, emit) : emit(event),
    surfaceAt, p => footstepSurface(floor(p)), map.audibleWalkAt,
  );

  return {
    emit, surfaceAt,
    sampleFootsteps(dt) {
      for (const player of match.state.players) footfalls.sample(player, dt);
      for (const civilian of match.state.objective?.hostages || []) footfalls.sample(civilian, dt);
    },
    onEvent(event) {
      emit(roundSound(event, match.getPlayer(event.player), aimHeight, true));
    },
    impact(event) {
      if (!event.point || event.enemy?.roundActor || event.melee || event.audioHandled || event.surface === 'ballistic_shield') return;
      emit({ type: event.enemy ? 'hit_flesh' : 'impact', source: event.source, position: event.point });
    },
    reset: footfalls.reset,
  };
}
