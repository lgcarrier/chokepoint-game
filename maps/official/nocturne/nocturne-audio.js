
// The cellar's floor sits below the apartment floor. Resolve contact at the
// actor's feet so two actors in the same horizontal cell can sound different.
function playNocturneFootfall(event, emit) {
  if (event.type !== 'step') return emit(event);
  const material = event.audioMaterial;
  if (material === 'wood') return emit({...event, range:24});
  if (!['stone', 'concrete'].includes(material)) return emit(event);
  const inCellar = event.position.y < -.45;
  return emit({...event, range:inCellar ? 28 : 20, eqProfile:inCellar ? 'stone_vault' : undefined});
}

export { playNocturneFootfall };
