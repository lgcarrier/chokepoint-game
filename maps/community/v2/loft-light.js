import {skySource} from '../../../engine/world.js';

const clouds=skySource.fragment;

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=clouds;
  skySource.directSun=false;
  skySource.gain=2;
  skySource.interiorGain=1;
  for(const preset of Object.values(api.Pr))preset.rain=0;
}

function ambience(G,ambient) {
  const loops=[];
  return ()=>{
    const playing=G.game?.state==='playing'&&G.audio?.ctx?.state==='running';
    // The gameplay mixer already handles the emitters during normal play.
    if(playing&&!G.audio.emitGameplaySound&&!loops.length&&typeof G.audio.loop==='function'){
      for(const [x,y,z,wind] of ambient){
        const handle=G.audio.loop(wind?'wind':'relay_hum',{
          pos:[x,y,z],gain:0,ref:wind?18:6,roll:1,fade:.8
        });
        loops.push({handle,gain:wind?.13:.12});
      }
    }
    for(const loop of loops)loop.handle.setGain(playing?loop.gain:0);
  };
}

export function installWeather(G,data,level) {
  const {fixtures,light,idle,ambient,bounce}=data.weather;
  const {root}=level;
  const lamps=root.children.filter(c=>c.isPointLight);
  if(lamps.length!==Math.min(4,Math.max(2,fixtures.length)))throw Error('Invalid interior light pool');
  // Add the initial bounce before the renderer calibrates it for the sky.
  const hemisphere=new G.THREE.HemisphereLight(...bounce);
  const slot=root.children.indexOf(lamps[0]);
  root.add(hemisphere);
  root.children.pop();
  root.children.splice(slot,0,hemisphere);
  for(const lamp of lamps){
    lamp.position.set(0,0,0);
    lamp.color.setHex(idle);
    lamp.intensity=0;
  }
  level.shedLights=lamps;
  G.render.post.wet=G.mats.uniforms.wet.value=0;
  const updateAmbience=ambience(G,ambient);
  let timer=0;
  function update(dt=0) {
    timer-=dt;
    if(timer>0||!G.player?.pos)return;
    timer=.25;
    updateAmbience();
    const p=G.spectator?.active?G.camera.position:G.player.pos;
    const candidates=fixtures.map(([x,y,z])=>({x,y,z,d:(x-p.x)**2+(y-p.y)**2+(z-p.z)**2}));
    candidates.sort((a,b)=>a.d-b.d);
    for(const [i,lamp] of lamps.entries()){
      const next=candidates[i];
      if(!next){lamp.intensity=0;continue;}
      lamp.position.set(next.x,next.y,next.z);
      lamp.color.setRGB(light[0],light[1],light[2]);
      lamp.intensity=next.d<175?light[3]:0;
    }
  }
  update(0);
  return update;
}
