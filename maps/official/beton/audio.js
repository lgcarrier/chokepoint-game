import { Vector3 } from '../../../vendor/three/three.module.min.js';

// The roof chart attenuates the wind and rain independently. Keep machinery
// local to its bay, and let the world mixer handle occlusion and round resets.
export function riverAudio(G, climate) {
  const sources = [
    {id:'maritime-wind',synth:'wind',position:[50,9,51],range:150,diffuse:true,
      gain:climate.weather==='snowstorm'?.27:climate.weather==='rainstorm'?.17:.105},
    {id:'fleuve',synth:'sea',position:[42,0,102],range:46,gain:.17},
    {id:'passerelle',synth:'fan',position:[47,10,40],range:15,gain:.038,eqProfile:'glass_gallery'},
    {id:'parking',synth:'hum',position:[51,-.6,73],range:24,gain:.084,eqProfile:'parking_garage'},
    {id:'ventilation',synth:'fan',position:[63,-1,72],range:18,gain:.092},
    {id:'drain',synth:'drip',position:[42,-1,76],range:15,gain:.052,eqProfile:'parking_garage'},
  ];
  if(!climate.winter)sources.push({id:'bouleaux',synth:'cloth',position:[21,12,32],range:23,gain:.11});
  function gain(id,base,inside) {
    const exterior=id==='fleuve'||id==='bouleaux';
    return base*(exterior===inside?.20:1);
  }

  // Reuse the native port signal. It is a one-shot, never a gameplay cue.
  let nextHorn=14;
  function update(dt) {
    if(G.game?.state!=='playing'||!G.audio?.audible)return;
    nextHorn-=dt;
    if(nextHorn>0)return;
    nextHorn=49;
    G.audio.emitGameplaySound({type:'foghorn',native:true,bus:'world',hearing:null,
      position:{x:106,y:4,z:121},range:189,gain:.19});
  }
  return {sources,gain,update};
}

const contacts={
  asphalt:   ['asphalt',18],
  concrete:  ['concrete',19],
  gravel:    ['gravel',21],
  skybridge: ['stone',25,'glass_gallery'],
  stair:     ['stone',27,'stone_vault'],
  garage:    ['concrete',28,'parking_garage'],
};

// Mid has two floors at the same XZ. Probe the actor's support instead of
// the listener's room. Both AI perception and the mixer scale by loudness.
export function betonFootfalls({physics,level}) {
  const origin=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step'&&event.type!=='land')return emit(event);
    if(event.walking&&event.type==='step')return;
    const {x,y,z}=event.position;
    const surface=physics.raycast(origin.set(x,y+.18,z),down,.65)?.surface;
    const contact=contacts[surface];
    if(!contact)return emit(event);
    const [material,range,eqProfile]=contact;
    const audioMaterial=level.weather?.snowAt?.(event.position)?'snow':
      event.surface==='water'?'water':material;
    return emit({...event,audioMaterial,eqProfile,
      ...(event.type==='step'&&{range:range/(event.loudness||1)})});
  };
}
