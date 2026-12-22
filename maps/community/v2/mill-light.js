import {skySource} from '../../../engine/world.js';
import {overcastSky} from './overcast-sky.js';

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=overcastSky;
  skySource.directSun=false;
  skySource.gain=2;
  for (const preset of Object.values(api.Pr)) preset.rain=0;
}

export function startLights(G,sources,root) {
  const lamps=root.children.filter(child=>child.isPointLight);
  if (lamps.length!==4) throw Error('Expected four industrial lights');
  // Stable sorting in place preserves the last ordering when distances tie.
  const candidates=sources.map(row=>({row,distance:0}));
  let timer=0;
  function update(dt) {
    timer-=dt;
    if (timer>0) return;
    timer=.2;
    const p=G.camera.position;
    for (const item of candidates) {
      const [x,y,z]=item.row;
      item.distance=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    for (let i=0;i<lamps.length;i++) {
      const [x,y,z,r,g,b,intensity]=candidates[i].row;
      const lamp=lamps[i];
      lamp.position.set(x,y,z);
      lamp.color.setRGB(r,g,b);
      lamp.intensity=intensity;
    }
  }
  update(0);
  return update;
}
