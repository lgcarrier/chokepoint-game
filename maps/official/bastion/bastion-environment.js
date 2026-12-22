import { Mn, Ng, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { configureDesertDaylight, tuneDesertDaylight } from '../../shared/desert-daylight.js';
import { applyMapRainWetness, createMapFlames } from '../../shared/map-weather-effects.js';
import { isotopeRainCover, isotopeRainStreaks } from '../../shared/isotope-storm.js';

// Configure both the visible sky and the reflection probe before level startup.
// The native match-hour orbit takes the authored Atlantic light as its meridian.
function bastionConfigure() {
  const q=new URLSearchParams(location.search);
  const value=q.get('hour') ?? q.get('timeOfDay');
  const hour=/^(?:[01]?\d|2[0-3])$/.test(value ?? '') ? Number(value) : null;
  const storm=(q.get('layer') ?? q.get('weather'))==='rainstorm';
  Mn.dir.set(-.52,.64,.56).normalize();
  Mn.color.setHex(0xf5efe0);
  Mn.intensity=4.6;
  en.zenith.setRGB(.12,.28,.46);
  en.horizon.setRGB(.90,.87,.82);
  en.horizonAway.setRGB(.49,.64,.74);
  en.fog.setHex(0xa8bac7);
  for(const preset of Object.values(Pr))preset.rain=0;
  if(hour!==null)configureDesertDaylight(String(hour));
  const {daylight:day,body}=hour===null ? {daylight:1,body:'sun'} : window.CZDesertDaylight;
  if(storm){
    const fill=.14+.86*day;
    en.zenith.setRGB(.12*fill,.18*fill,.24*fill);
    en.horizon.setRGB(.61*fill,.65*fill,.67*fill);
    en.horizonAway.setRGB(.37*fill,.47*fill,.54*fill);
    en.fog.setRGB(.34*fill,.42*fill,.49*fill);
    Mn.intensity*=body==='moon'?.73:.39;
  }
  window.CZBastionClimate={hour,daylight:day,body,weather:storm?'rainstorm':'coastal-wind'};
  skySource.fragment=`// CHOKEPOINT_SKY — Atlantic cloud banks
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uTime,uBastionSheet;
    ${Ug}
    ${Ng}
    void main(){
      vec3 d=normalize(vDir);
      float h=max(0.,d.y),sun=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),2.7));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.02,.90,h),.47));
      vec2 drift=uTime*vec2(-.007,.0022)*${storm?'1.9':'1.'};
      vec2 p=2.45*d.xz/(.29+h)+vec2(16.8,11.9)+drift;
      float cloud=fbm5(p);
      float scud=fbm3(p*vec2(1.9,4.6)+drift+cloud*.82);
      float depth=.72*cloud+.28*scud;
      float veil=smoothstep(${storm?'.24,.55':'.47,.68'},depth)*smoothstep(-.035,.14,d.y);
      float rim=clamp(.49+4.1*(cloud-fbm3(p+.16*uSunDir.xz)),0.,1.);
      vec3 vapor=${storm?'mix(uZen*.55,horizon*.79,rim)':'mix(horizon*.76,horizon*1.30+uZen*.15,rim)'};
      sky=mix(sky,vapor,veil*.98);
      float sheet=pow(max(0.,dot(d,normalize(vec3(.68,.42,-.59)))),3.);
      sky+=vec3(.48,.65,.88)*uBastionSheet*veil*sheet;
      float disk=smoothstep(.99990,.99996,sun);
      sky+=uSunCol*(1.-veil*.97)*(.05*pow(sun,28.)+.20*pow(sun,310.)+disk*(1.-uEnv)*${body==='moon'?'1.95':'9.'});
      sky=mix(sky,uHorAway*.65,smoothstep(.01,.55,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

function bastionGround(G) {
  return {stub:false,kind:'limestone',isPuddle:()=>false,
    wetnessAt:(x,z)=>G.level.weather.groundWetnessAt(x,z),
    surfaceAt:(x,z)=>G.level.groundSurfaceAt(x,z),
    update(){G.render.post.wet=G.level.weather.wetnessAt(G.camera.position)*.18;}};
}

// Only a few gallery lanterns need to illuminate nearby stone in real time.
// Fade to zero as another lantern takes the last slot, keeping the shader's
// light count fixed even while passing between storeys.
function bastionLanterns(T,root,points,day) {
  const lamps=points.map(({x,y,z})=>({pos:new T.Vector3(x,y,z),d:0}));
  const lights=Array.from({length:Math.min(4,lamps.length)},(_,i)=>{
    const l=new T.PointLight(0xffc488,0,8,2);
    l.name='bastion-gallery-lantern-'+i;
    root.add(l);
    return l;
  });
  function update(eye){
    if(lamps.length>lights.length){
      for(const lamp of lamps)lamp.d=lamp.pos.distanceTo(eye);
      lamps.sort((a,b)=>a.d-b.d);
    }
    const cutoff=lamps[lights.length]?.d ?? Infinity;
    for(let i=0;i<lights.length;i++){
      const {pos,d}=lamps[i];
      lights[i].position.copy(pos);
      lights[i].intensity=(24-13*day)*Math.min(1,(cutoff-d)*.5);
    }
  }
  return {lights,update};
}

function createBastionWeather(G,root,layout,art) {
  const T=G.THREE,climate=window.CZBastionClimate;
  const day=climate.daylight,storm=climate.weather==='rainstorm',moon=climate.body==='moon';
  const sites=art.beaconSites.map(s=>({...s,tip:s.y}));
  const flames=createMapFlames(T,root,sites,1-day,'bastion');
  const lanterns=bastionLanterns(T,root,art.lampSites || [],day);
  const lights=flames.lights.concat(lanterns.lights);
  // Use the actual roof, arch and bridge footprints. The same chart drives
  // the listener's exposure, wet materials and the ends of falling streaks.
  const rainFaces=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  rainFaces.push(...layout.rainFaces);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,glass:[],ramps:[],rainFaces});
  const scatter=new T.Color(.39+.32*day,.49+.26*day,.68+.16*day);
  const rain=storm?isotopeRainStreaks(T,cover,G.quality?.name,lights,scatter):null;
  const sheet={value:0};
  G.render.sky.material.uniforms.uBastionSheet=sheet;
  if(rain){
    rain.mesh.name='bastion-atlantic-downpour';
    root.add(rain.mesh);
    applyMapRainWetness(root,cover);
  }
  const matchFog=new T.Fog(en.fog,storm?38:81,storm?136:246);
  const overviewFog=new T.Fog(en.fog,208,410);
  G.scene.fog=matchFog;
  G.scene.environmentIntensity=(.64+.17*day)*(storm?.85:1);
  const fill=new T.HemisphereLight(moon?0xa8c6ec:0xd6e2ec,moon?0x6a7e91:0x9b998c,.65+.1*day);
  root.add(fill);
  G.render.sun.shadow.normalBias=.036;
  G.render.sun.shadow.intensity=.93;
  const tune=G.render.tune,baseKey=G.render.sun.intensity,baseFill=fill.intensity;
  Object.assign(tune,{volSigma:storm?.0016:.00029,volFarHaze:storm?.155:.044,volInteriorDustDensity:.16,
    aoRadius:.42,aoStrength:.66,aoIntensity:.90,grain:.0016,ca:.0001,bloom:moon?.071:.04,
    vignette:.065,lookSat:1.02,agxMix:.12});
  tuneDesertDaylight(tune,climate);
  tune.flare*=storm?.05:.48;
  const matchHaze=tune.volFarHaze,matchDensity=tune.volSigma;
  const ambientSources=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,8,31],range:148,gain:storm?.165:.10},
    {id:'west-surf',synth:'sea',position:[13,-2,48],range:59,gain:.16},
    {id:'east-surf',synth:'sea',position:[87,-2,48],range:60,gain:.13},
    {id:'dock-surf',synth:'sea',position:[49,-1,78],range:34,gain:.19},
    {id:'bridge-tension',synth:'rope_creak',position:[50,3,44],range:16,gain:.10,triggered:true,interval:13},
    {id:'cistern-drip',synth:'drip',position:[43,-.7,49],range:19,gain:.095,eqProfile:'stone_vault'},
    {id:'gallery-drip',synth:'drip',position:[78.7,1.6,55],range:16,gain:.075,eqProfile:'stone_vault'}
  ];
  if(storm)ambientSources.push({id:'coastal-rain',synth:'rain',diffuse:true,position:[50,3,50],range:145,gain:.28});
  const wetPoint=new T.Vector3();
  let time=0,gust=0,lastThunder=-1,cut=false;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const covered=p=>p.y+.18<cover.heightAt(p.x,p.z);
  function wetnessAt(p){
    return !p || !rain || covered(p) ? 0 : .64+.19*gust;
  }
  function groundWetnessAt(x,z){
    if(!rain)return 0;
    const surface=G.physics.groundHeight(x,z,(G.player?.pos?.y ?? 0)+.48);
    return wetnessAt(wetPoint.set(x,surface+.06,z));
  }
  function spriteDaylightAt(p){
    let brightness=.32+.68*day;
    for(const light of lights){
      const distance=light.position.distanceToSquared(p);
      brightness=Math.max(brightness,Math.min(1,light.intensity*.10)*(1-distance/(light.distance*.58)**2));
    }
    return brightness;
  }
  function ambientGain(id,base){
    const inside=covered(G.camera.position);
    if(id==='coastal-rain')return base*(.83+.17*gust)*(inside?.24:1);
    if(id==='maritime-wind')return base*(.72+.28*gust)*(inside?.24:1);
    if(id.endsWith('-surf'))return base*(storm?1.3:1)*(inside?.36:1);
    return base;
  }
  function update(delta=0){
    const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.25)):0;
    time+=dt;
    flames.update(dt);
    lanterns.update(G.camera.position);
    gust=.52+.28*Math.sin(time*.32)+.15*Math.cos(time*.153);
    if(!rain)return;
    // Integrate the velocity field so gusts bend drops without teleporting
    // the entire rain volume. A single broad lightning pulse precedes thunder.
    const u=rain.uniforms;
    u.t.value=time;
    u.wind.value.set(5.4+1.45*Math.sin(time*.32),-1.8+.67*Math.cos(time*.21));
    u.drift.value.set(5.4*time-1.45/.32*Math.cos(time*.32),-1.8*time+.67/.21*Math.sin(time*.21));
    const cycle=53,strike=21.5,offset=(time-strike+cycle/2)%cycle-cycle/2;
    const flash=Math.exp(-((offset/.55)**2))*(reduced?.18:1);
    sheet.value=u.flash.value=flash;
    G.render.sun.intensity=baseKey*(1+flash*.53);
    fill.intensity=baseFill+flash*.56;
    const thunder=Math.floor((time-strike-.85)/cycle);
    if(thunder>lastThunder){
      if(G.game?.state==='playing'&&G.audio?.audible)
        G.audio.emitGameplaySound?.({type:'thunder',position:{x:151,y:68,z:-38},range:260,bus:'world',hearing:null,
          gain:covered(G.camera.position)?.20:.43});
      lastThunder=thunder;
    }
  }
  function cutaway(active){
    cut=!!active;
    if(rain)rain.mesh.visible=!cut;
    G.scene.fog=cut?overviewFog:matchFog;
    tune.volFarHaze=cut?.018:matchHaze;
    tune.volSigma=cut?.00010:matchDensity;
  }
  function snapshot(){
    return {...climate,windGust:gust,flash:sheet.value,sun:Mn.dir.toArray(),rainInstances:rain?.capacity ?? 0,
      burning:flames.active,campfires:sites.filter(s=>s.fire).length,flares:sites.filter(s=>!s.fire).length,
      wetness:wetnessAt(G.camera.position),cutaway:cut,
      lights:lights.map(l=>({name:l.name,position:l.position.toArray(),intensity:l.intensity}))};
  }
  update();
  return {lights,ambientSources,ambientGain,spriteDaylightAt,wetnessAt,groundWetnessAt,update,cutaway,snapshot};
}

export { bastionConfigure, bastionGround, createBastionWeather };
