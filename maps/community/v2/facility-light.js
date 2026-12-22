import {skySource} from '../../../engine/world.js';
import {alpineSky} from './alpine-sky.js';

// The directional light and the sky copy their colours during construction.
export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=alpineSky(data.peaks);
  skySource.directSun=false;
  skySource.gain=2;
  for (const preset of Object.values(api.Pr)) preset.rain=0;
}

// Reuse the four existing lights. Stable sorting preserves source order when
// two fixtures are at the same distance from the player or spectator.
export function startLights(G,sources,root) {
  const lamps=root.children.filter(child=>child.isPointLight);
  if (lamps.length!==4) throw Error('Expected four mobile facility lights');
  let timer=0;
  return dt=>{
    timer-=dt;
    if (timer>0) return;
    timer=.35;
    if (!G.player?.pos) return;
    const p=G.spectator?.active ? G.camera.position : G.player.pos;
    const near=sources.map(pos=>({
      pos,distance:(pos[0]-p.x)**2+(pos[1]-p.y)**2+(pos[2]-p.z)**2,
    })).sort((a,b)=>a.distance-b.distance);
    for(let i=0;i<lamps.length;i++) {
      const fixture=near[i];
      lamps[i].intensity=fixture && fixture.distance<225 ? 4 : 0;
      if (fixture) lamps[i].position.set(...fixture.pos);
    }
  };
}
