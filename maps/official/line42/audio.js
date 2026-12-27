import { Vector3 } from '../../../vendor/three/three.module.min.js';

// The world mixer owns the loops, occlusion and round resets. Keep individual
// sources in their rooms so that a vent disappears around the next corner.
export const stationSources = [
  {id:'passing-traffic', synth:'flyby', position:[37,1,6], range:32, gain:.12, triggered:true, interval:11.7},
  {id:'ticket-vent', synth:'fan', position:[44,-.7,32], range:17, gain:.085},
  {id:'locker-ballast', synth:'hum', position:[18,-.8,39], range:17, gain:.052},
  {id:'escalator-drive', synth:'pipe', position:[47,-7.8,52], range:13, gain:.064},
  {id:'service-drip', synth:'drip', position:[38,-5.8,65], range:15, gain:.07, eqProfile:'stone_vault'},
  {id:'platform-vent', synth:'fan', position:[69,-2,60], range:30, gain:.105, eqProfile:'stone_vault'},
  {id:'east-ballast', synth:'hum', position:[85,-3.5,62], range:21, gain:.052},
  {id:'control-racks', synth:'fan', position:[42,-5.8,86], range:16, gain:.084},
];

// A car, its platform and the footbridge can all occupy one radar pixel.
// Pick the actor's actual support and compensate for the mixer's loudness
// multiplier so playback and bot hearing use the same distance in metres.
export function stationFootfalls(physics,layout) {
  const origin = new Vector3(), down = new Vector3(0,-1,0);
  const control = layout.slabs.find(s=>s.id==='control');
  const tube = layout.slabs.find(s=>s.id==='tube');
  const cars = layout.slabs.filter(s=>s.id.startsWith('train-'));
  return (event, emit) => {
    if (event.type !== 'step') return emit(event);
    if (event.walking) return;
    const {x,y,z} = event.position;
    const hit = physics.raycast(origin.set(x,y+.18,z),down,.65);
    const on = ({min,max}) => x>=min[0] && x<=max[0] && z>=min[2] && z<=max[2] &&
      Math.abs(hit.point.y-max[1])<.04;
    const contact = (range, audioMaterial, eqProfile) =>
      emit({...event, audioMaterial, eqProfile, range:range/(event.loudness || 1)});
    switch (hit?.surface) {
      case 'asphalt': return contact(18, event.surface === 'water' ? 'water' : 'asphalt');
      case 'tile':
        if (on(control)) return contact(20,'stone');
        return contact(26,'stone','stone_vault');
      case 'metal':
        if (cars.some(on)) return contact(25,'metal');
        return contact(28,'metal','stone_vault');
      case 'concrete':
        if (on(tube)) return contact(29,'concrete','stone_vault');
    }
    return emit(event);
  };
}
