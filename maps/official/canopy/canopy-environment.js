import { Mn, Ng, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { configureDesertDaylight, tuneDesertDaylight } from '../../shared/desert-daylight.js';
import { isotopeRainCover, isotopeRainStreaks } from '../../shared/isotope-storm.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { applyMapRainWetness, createMapFlames } from '../../shared/map-weather-effects.js';

// Configure the sky before the host captures its environment probe. A fixed hour
// drives the sun, diffuse fill, sky reflection, camp lighting and actor brightness.
function canopyConfigure() {
  const query = new URLSearchParams(location.search);
  const selectedHour = query.get('hour') ?? query.get('timeOfDay');
  const hour = /^(?:[01]?\d|2[0-3])$/.test(selectedHour ?? '') ? Number(selectedHour) : 12;
  const layer = query.get('layer') ?? query.get('weather');
  const rain = ['rainstorm','tropical-rainstorm','tropical_rainstorm'].includes(layer);
  Mn.dir.set(-.50,.72,.48).normalize();
  Mn.color.setRGB(1,.908,.753);
  Mn.intensity = 4.55;
  en.zenith.setRGB(.105,.39,.64);
  en.horizon.setRGB(.88,.91,.78);
  en.horizonAway.setRGB(.56,.73,.74);
  en.fog.setRGB(.54,.70,.57);
  for (const preset of Object.values(Pr)) preset.rain = 0;
  configureDesertDaylight(String(hour));
  const profile = window.CZDesertDaylight, day = profile.daylight;
  // Preserve Canopy's midday key after applying the common fixed-hour orbit.
  Mn.dir.y *= (.72/Math.hypot(.5,.48))/(.91/.42);
  Mn.dir.normalize();
  profile.direction=Mn.dir.toArray();
  if (profile.body==='moon') {
    // Tropical storm cloud reflects moonlight diffusely over the whole forest.
    // Preserve silhouettes through the lanes beyond a single flare's reach.
    Mn.intensity *= 1.36;
    en.zenith.multiplyScalar(1.65);en.horizonAway.multiplyScalar(1.37);
  }
  if (rain) {
    Mn.intensity *= profile.body==='moon'?.65:.41;
    en.zenith.multiplyScalar(.53);
    en.horizon.multiplyScalar(.64);
    en.horizonAway.multiplyScalar(.64);
    en.fog.setRGB(.043+.235*day,.065+.32*day,.075+.315*day);
  }
  window.CZCanopyClimate = {hour,weather:rain?'rainstorm':'clear',body:profile.body,daylight:day};
  skySource.fragment = `precision highp float;
    varying vec3 vDir; uniform float uTime,uEnv,uCanopySheet,uCanopySection;
    ${Ug}
    ${Ng}
    void main(){
      if(uCanopySection>.5){gl_FragColor=vec4(.024,.035,.031,1.);return;}
      vec3 d=normalize(vDir);
      float h=max(d.y,0.),align=max(dot(uSunDir,d),0.);
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),2.3));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.018,.88,h),.49));
      vec2 p=d.xz/(.28+h)*2.8+vec2(uTime*.0035,-uTime*.0018);
      float mass=fbm5(p+vec2(24.,18.));
      float edge=fbm3(p*2.52+vec2(12.3,mass*2.2));
      float depth=.74*mass+.26*edge;
      float clouds=smoothstep(${rain?'.27,.57':'.54,.69'},depth)*smoothstep(-.045,.16,d.y);
      float rim=clamp(.53+3.8*(fbm3(p+.16*uSunDir.xz)-mass),0.,1.);
      vec3 vapor=${rain?'mix(horizon*.61,uZen*.30+horizon*.08,smoothstep(.34,.76,depth))':'mix(horizon*.85,horizon*1.38+uZen*.10,rim)'};
      sky=mix(sky,vapor,clouds*.96);
      sky+=vec3(.27,.39,.55)*uCanopySheet*clouds*pow(max(0.,dot(d,normalize(vec3(-.68,.43,-.51)))),2.);
      float disk=smoothstep(.99991,.99996,align);
      sky+=uSunCol*(1.-clouds*.96)*(${profile.body==='moon'?'.034':'0.082'}*pow(align,24.)+.19*pow(align,280.)+disk*(1.-uEnv)*${profile.body==='moon'?'1.7':'9.'});
      sky=mix(sky,uHorAway*.55,smoothstep(.0,.52,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

// The skyline is a pair of forested karst ridges beyond the playable rainforest.
function canopyBackdrop(G) {
  const T=G.THREE, root=new T.Group(), climate=window.CZCanopyClimate;
  root.name='canopy-karst-horizon';
  const pos=[],ink=[],color=new T.Color();
  function ridge(radius,phase,base,amplitude,wavelength,nearTint,farTint){
    const steps=440,rows=[];
    for(let j=0;j<=steps;j++){
      const a=j*2*Math.PI/steps;
      const broad=(.5+.5*Math.cos(5*a+phase))*(.62+.38*Math.cos(3*a-phase));
      const peak=Math.pow(Math.max(0,.5+.5*Math.sin(wavelength*a+phase+.88*Math.sin(5*a))),.52);
      const crest=base+amplitude*(.47*broad+.72*peak)+1.6*Math.cos(76*a+.5*Math.sin(11*a))+.95*Math.cos(119*a);
      const x=Math.sin(a),z=Math.cos(a);
      rows.push([[-25,radius-9],[crest*.28,radius-4],[crest*.66,radius+3],[crest,radius+9]].map(([y,r])=>[50+r*x,y,50+r*z]));
    }
    const near=new T.Color(nearTint),far=new T.Color(farTint);
    for(let j=0;j<steps;j++)for(let k=0;k<3;k++){
      for(const [i,r] of [[j,k],[j+1,k],[j+1,k+1],[j,k],[j+1,k+1],[j,k+1]]){
        const p=rows[i][r];
        const fleck=.5+.5*Math.sin(i*.66+.78*Math.cos(i*.35)+r*.22);
        color.copy(near).lerp(far,.18*r+.11*fleck);
        color.multiplyScalar((.27+.73*climate.daylight)*(climate.weather==='rainstorm'?.73:1));
        pos.push(...p);ink.push(color.r,color.g,color.b);
      }
    }
  }
  ridge(211,4.81,17,54,8,0x718b81,0xadbfaf);
  ridge(144,1.74,8,30,12,0x284b42,0x719282);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(ink,3));
  const ridgeMesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  root.add(ridgeMesh);G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}

function canopyGround(G) {
  return {stub:false,kind:'jungle',isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'dirt',
    wetnessAt:(x,z)=>G.level?.weather?.groundWetnessAt(x,z) ?? 0,
    update(){G.render.post.wet=(G.level?.weather?.wetnessAt(G.camera.position) ?? 0)*.19;}
  };
}

function canopyRainCover(T,layout) {
  // Rasterize the curved hangar skin, tunnel extrados and stacked bridge deck
  // at their actual grades. A shelter bounding box would stop drops in mid-air
  // beside each curved roof and leave the corrugations dry.
  const rainFaces=layout.faces.filter(f=>f.surface&&Math.abs(f.normal[1])>.001).map(f=>f.points);
  rainFaces.push(...(layout.canopyPanels||[]));
  return isotopeRainCover(T,{boxes:layout.boxes,ramps:[],glass:[],rainFaces});
}

function canopyBeaconSites(){
  return [
    ['north-fire',41,1,10],['extraction-fire',60,0,92.8],['terrace-fire',9,3.5,29],
    ['hangar-flare',75.5,1,33],['aqueduct-flare',39,2,40],['river-flare',56.5,-2.5,53],
    ['tunnel-flare',85.65,-2,57],['trail-flare',13.25,0,67]
  ].map(([id,x,y,z])=>({id,x,y,z,fire:id.endsWith('fire')}));
}

// The river flare stands above the water on a stake. Signal flares in the
// tunnels and campfires under open sky keep a distinct colour and silhouette.
function canopyCampLights(G,root,climate) {
  const T=G.THREE,sites=canopyBeaconSites(),night=1-climate.daylight;
  const draw=createChasmMesher(T,{}),lights=[];
  const mat=(name,color)=>new T.MeshStandardMaterial({name,color,roughness:.92,vertexColors:true});
  const char=mat('Canopy charred timber',0x3c3027),rock=mat('Canopy fire ring',0x797566);
  const flare=mat('Canopy rescue flare',0xb74b30),casing=mat('Canopy signal cap',0xc2ae8e);
  const glow=mat('Canopy floodlight lens',0xd8dbbe);
  glow.emissive.setHex(0xffe7b8);glow.emissiveIntensity=.44+night*2.0;
  for(const s of sites){
    const {x,y,z}=s;
    if(s.fire){
      draw.lathe(char,x,y+.016,z,[[0,.64],[.03,.68]],20);
      for(let i=0;i<11;i++){
        const a=i*2*Math.PI/11,px=x+.64*Math.cos(a),pz=z+.64*Math.sin(a);
        draw.lathe(rock,px,y+.01,pz,[[0,.12],[.08,.165],[.155+.025*Math.cos(a*4),.105]],6,a);
      }
      for(let i=0;i<5;i++){
        const a=i*1.67+.24,dx=.47*Math.cos(a),dz=.47*Math.sin(a);
        draw.beam(char,[x-dx,y+.10+i*.023,z-dz],[x+dx,y+.14+i*.023,z+dz],.094,.081,8);
      }
      s.tip=y+.18;
    }else{
      const stake=s.id==='river-flare'?.66:.07;
      draw.beam(char,[x,y-.06,z],[x,y+stake,z],.037,.038,7);
      draw.beam(casing,[x,y+stake-.04,z],[x+.02,y+stake+.11,z+.02],.049,.045,9);
      draw.beam(flare,[x+.02,y+stake+.11,z+.02],[x+.048,y+stake+.34,z+.04],.048,.045,9);
      s.tip=y+stake+.34;
    }
  }
  // One practical under the hangar canopy remains on during the day. It also
  // scatters passing rain in the mouth of the hangar at dusk.
  const hangarLamp=new T.SpotLight(0xffddb1,42+night*96,21,.92,.62,2);
  hangarLamp.name='canopy-hangar-work-light';
  hangarLamp.position.set(89.1,5.34,25.50);hangarLamp.target.position.set(84,1,32.5);
  draw.box(char,89.04,5.55,25.06,89.16,5.65,25.50);
  draw.box(char,88.79,5.42,25.32,89.41,5.64,25.71);
  draw.box(glow,88.87,5.38,25.38,89.33,5.42,25.66);
  root.add(hangarLamp,hangarLamp.target);lights.push(hangarLamp);
  // A suspended task light marks the radio desk and picks up the hostage
  // inside the hangar; the exterior work light faces the yard.
  const desk=new T.PointLight(0xffe6bb,22+night*76,13,2);
  desk.name='canopy-radio-desk-light';desk.position.set(84,4.78,21);
  draw.beam(char,[84,8.28,21],[84,5,21],.022,.022,6);
  draw.lathe(char,84,4.9,21,[[0,.32],[.12,.16],[.14,.05]],16);
  draw.lathe(glow,84,4.88,21,[[0,.23],[.025,.23]],16);
  root.add(desk);lights.push(desk);
  const staticArt=draw.build(root);
  const flames=createMapFlames(T,root,sites,night,'canopy');
  return {...flames,lights:lights.concat(flames.lights),staticArt};
}

function createCanopyWeather(G,root,layout) {
  const T=G.THREE,climate=window.CZCanopyClimate,storm=climate.weather==='rainstorm';
  const day=climate.daylight,beacons=canopyCampLights(G,root,climate),cover=storm?canopyRainCover(T,layout):null;
  const scatter=new T.Color(.38+.29*day,.48+.24*day,.68+.10*day);
  const rain=storm?isotopeRainStreaks(T,cover,G.quality?.name,beacons.lights,scatter):null;
  const tune=G.render.tune,baseKey=G.render.sun.intensity;
  const sky=G.scene.getObjectByName('sky').material.uniforms;
  if(rain){
    rain.mesh.name='canopy-tropical-downpour';root.add(rain.mesh);
    applyMapRainWetness(root,cover);
  }
  const fill=new T.HemisphereLight(0xcce0d3,0x687a51,.98-.26*day);
  const skyFill=new T.Color(0xaec9ee),groundFill=new T.Color(0x89959c);
  fill.color.lerp(skyFill,1-day);fill.groundColor.lerp(groundFill,1-day);
  root.add(fill);G.scene.environmentIntensity=(.68+.155*day)*(storm?.90:1);
  G.render.sun.shadow.intensity=.84;
  G.render.sun.shadow.normalBias=.038;
  Object.assign(tune,{volFarHaze:storm?.22:.13,volSigma:storm?.0025:.00117,volInteriorDustDensity:.23,
    aoRadius:.48,aoStrength:.75,aoIntensity:.94,grain:.002,ca:.0001,bloom:day>.5?.032:.063,
    lookSat:1.04,agxMix:.12,vignette:.065});
  tuneDesertDaylight(tune,climate);tune.flare*=storm?.08:.46;
  const haze=tune.volFarHaze,density=tune.volSigma;
  const wetPoint=new T.Vector3();
  let t=0,section=false,gust=0,flash=0,thunderCycle=-1;
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const sheltered=p=>layout.shelters.some(({min,max})=>p.x>=min[0]&&p.x<=max[0]&&p.z>=min[2]&&p.z<=max[2]&&p.y>=min[1]-.1&&p.y<max[1]-.025);
  function wetnessAt(p){
    if(!cover||!p)return 0;
    return p.y+.18>=cover.heightAt(p.x,p.z) ? .67+.15*gust : 0;
  }
  function groundWetnessAt(x,z){
    const y=G.player?.pos?.y ?? 0;
    const base=G.physics.groundHeight(x,z,y+.5);
    return wetnessAt(wetPoint.set(x,base+.06,z));
  }
  function spriteDaylightAt(p){
    let illumination=day;
    for(const light of beacons.lights){
      const r=Math.min(light.distance,7.5);
      const d=(light.position.x-p.x)**2+(light.position.y-p.y)**2+(light.position.z-p.z)**2;
      illumination=Math.max(illumination,1-d/(r*r));
    }
    return .25+.75*illumination;
  }
  const ambientSources=[
    {id:'terrace-birds',synth:'bird',position:[13,7,33],range:57,gain:.20,triggered:true,interval:13.1},
    {id:'gorge-birds',synth:'bird',position:[64,10,67],range:47,gain:.14,triggered:true,interval:19.7},
    {id:'forest-insects',synth:'crickets',position:[50,2,50],diffuse:true,range:145,gain:.095},
    {id:'river-current',synth:'fountain',position:[54,-2.3,59],range:39,gain:.25},
    {id:'stone-drips',synth:'drip',position:[83,-.9,55],range:20,gain:.135,eqProfile:'stone_vault'},
  ];
  if(storm){
    ambientSources.push({id:'canopy-rain',synth:'rain',position:[50,5,50],diffuse:true,range:145,gain:.38},
      {id:'tin-roof-runoff',synth:'rain',position:[84,4,22],range:18,gain:.25,eqProfile:'stone_vault'});
    // The backdrop probe has already baked the base sky. The following
    // uniform lights the visible rain deck independently of native gameplay FX.
    sky.uCanopySheet ??= {value:0};
  }
  function ambientGain(id,base){
    if(id.endsWith('birds'))return base*(.07+.93*day)*(storm?.36:1);
    if(id==='forest-insects')return base*(1-.75*day)*(storm?.43:1)*(sheltered(G.camera.position)?.32:1);
    if(id==='canopy-rain')return base*(.83+.17*gust)*(wetnessAt(G.camera.position)>.1?1:.26);
    return base;
  }
  function update(dt=0){
    dt=Number.isFinite(dt)?Math.max(0,Math.min(.25,dt)):0;
    beacons.update(dt);
    if(!rain)return;
    t+=dt;gust=.49+.31*Math.sin(t*.39)+.17*Math.cos(t*.17);
    const stormPhase=((t-24.4+60)%60+60)%60;
    const lightningDist=Math.min(stormPhase,60-stormPhase);
    flash=Math.exp(-((lightningDist/.65)**2))*(reducedMotion?.18:1);
    rain.uniforms.t.value=t;rain.uniforms.flash.value=flash;
    rain.uniforms.wind.value.set(2.9+1.25*Math.sin(t*.39),-.9+.54*Math.cos(t*.27));
    rain.uniforms.drift.value.set(2.9*t-1.25/.39*Math.cos(t*.39),-.9*t+.54/.27*Math.sin(t*.27));
    sky.uCanopySheet.value=flash;
    G.render.sun.intensity=baseKey*(1+flash*.58);
    const cycle=Math.floor((t-26.9)/60);
    if(cycle>thunderCycle){
      if(G.game?.state==='playing'&&G.audio?.audible)G.audio.emitGameplaySound?.({type:'thunder',position:{x:-42,y:55,z:-31},
        range:260,bus:'world',hearing:null,gain:sheltered(G.camera.position)?.20:.42});
      thunderCycle=cycle;
    }
  }
  function cutaway(active){
    section=!!active;
    if(rain)rain.mesh.visible=!section;
    if(G.backdrop?.root)G.backdrop.root.visible=!section;
    tune.volFarHaze=section?.025:haze;tune.volSigma=section?.00018:density;
  }
  function snapshot(){
    return {...climate,sun:Mn.dir.toArray(),rainInstances:rain?.capacity ?? 0,
      wetness:wetnessAt(G.camera.position),gust,flash,cutaway:section,
      campfires:beacons.sites.filter(s=>s.fire).length,flares:beacons.sites.filter(s=>!s.fire).length,
      burning:beacons.active,lights:beacons.lights.map(l=>({name:l.name,position:l.position.toArray(),intensity:l.intensity}))};
  }
  update();
  return {lights:beacons.lights,ambientSources,ambientGain,spriteDaylightAt,update,cutaway,snapshot,wetnessAt,groundWetnessAt};
}

export { canopyBackdrop, canopyConfigure, canopyGround, createCanopyWeather };
