
// The bridge and the gorge share map coordinates. Resolve ice at the actor's
// boots so a player crossing the bridge hears planks directly above the ice.
function createChasmContactAudio(G) {
  const probe = new G.THREE.Vector3();
  const down = new G.THREE.Vector3(0, -1, 0);
  function onIce(feet) {
    if (feet.y >= 0) return false;
    probe.set(feet.x, feet.y + .18, feet.z);
    return G.physics.raycast(probe, down, .65)?.surface === 'ice';
  }

  function playFootfall(event, emit) {
    if (event.type !== 'step') return emit(event);
    const ice = onIce(event.position);
    const material = event.audioMaterial;
    const range = ice ? 28 : material === 'wood' ? 24 :
      ['snow', 'stone', 'concrete'].includes(material) ? 16 : undefined;
    emit({...event, range});
    if (ice) emit({...event, type:'ice_crackle', range, gain:.33, hearing:null});
  }
  return {onIce, playFootfall};
}

export { createChasmContactAudio };
