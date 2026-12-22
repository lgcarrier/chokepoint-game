
// Sample at the moving actor's feet. The glass bridge and marble lobby share
// X/Z, and the regular contact bank folds office carpet into concrete.
function createNightshiftFootfalls(G) {
  const origin = new G.THREE.Vector3(), down = new G.THREE.Vector3(0,-1,0);
  const ranges = {carpet:15, tile:22, marble:22, snow:18, concrete:18, metal:26, glass:26};
  return (event, emit) => {
    if (event.type !== 'step') return emit(event);
    const {x,y,z} = event.position;
    const surface = G.physics.raycast(origin.set(x,y+.18,z),down,.65)?.surface;
    if (!Object.hasOwn(ranges,surface)) return emit(event);
    // The movement sampler adjusts metal loudness. Set the reach in metres
    // here so both positional playback and bot hearing use the same radius.
    const contact = {...event,range:ranges[surface]/(event.loudness || 1)};
    if (surface === 'carpet') Object.assign(contact,{gain:.40,eqProfile:'muffled_wall'});
    if (surface === 'tile' || surface === 'marble') contact.audioMaterial = 'stone';
    return emit(contact);
  };
}

function createNightshiftProjector(G, position) {
  const lamp = new G.THREE.Vector3(...position);
  return () => {
    const player = G.player;
    if (!player?.alive || !G.matchRounds?.canFight || !G.input.pressed?.('interact')) return;
    if (CZ.distance(player.eye,lamp) > 2.15 || !G.physics.lineOfSight(player.eye,lamp)) return;
    G.events.emit('world:ambient',{id:'conference-projector'});
  };
}

export { createNightshiftFootfalls, createNightshiftProjector };
