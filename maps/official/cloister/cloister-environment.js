import { Mn, Ng, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { configureDesertDaylight, tuneDesertDaylight } from '../../shared/desert-daylight.js';
import { cloisterShoreline } from './cloister-coast.js';
import { isotopeRainCover, isotopeRainStreaks } from '../../shared/isotope-storm.js';
import { applyMapRainWetness, createMapFlames } from '../../shared/map-weather-effects.js';

// The abbey's authored afternoon is also the camera and reflection probe's
// lighting reference. Match hours use the same sun and moon orbit as Sediment.
function cloisterConfigure() {
  const query = new URLSearchParams(location.search);
  const value = query.get('hour') ?? query.get('timeOfDay');
  const hour = /^(?:[01]?\d|2[0-3])$/.test(value ?? '') ? Number(value) : null;
  const storm = (query.get('layer') ?? query.get('weather')) === 'rainstorm';
  Mn.dir.set(-.54,.66,.52).normalize();
  Mn.color.setHex(0xfff0d1);
  Mn.intensity = 4.45;
  en.zenith.setRGB(.12,.36,.64);
  en.horizon.setRGB(.94,.88,.75);
  en.horizonAway.setRGB(.56,.72,.81);
  en.fog.setHex(0xc9d9e6);
  for (const preset of Object.values(Pr)) preset.rain = 0;
  if (hour !== null) configureDesertDaylight(String(hour));
  const day = window.CZDesertDaylight?.daylight ?? 1;
  const body = window.CZDesertDaylight?.body ?? 'sun';
  if (storm) {
    const fill = .19 + .81*day;
    en.zenith.setRGB(.17*fill,.22*fill,.27*fill);
    en.horizon.setRGB(.59*fill,.62*fill,.60*fill);
    en.horizonAway.setRGB(.39*fill,.47*fill,.52*fill);
    en.fog.setRGB(.38*fill,.46*fill,.50*fill);
    Mn.intensity *= body === 'moon' ? .68 : .40;
  }
  window.CZCloisterClimate = {hour, daylight:day, body, weather:storm?'rainstorm':'coastal-wind'};
  skySource.fragment = `precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uTime;
    ${Ug}
    ${Ng}
    void main(){
      vec3 d=normalize(vDir);
      float h=max(0.,d.y),sun=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),3.));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.018,.91,h),.48));
      vec2 uv=d.xz/(.28+h)*2.1+vec2(23.2,37.4);
      vec2 motion=uTime*vec2(-.004,.0019);
      float body=fbm5(uv+motion);
      float strands=fbm3(uv*vec2(2.2,4.1)+.9*body+motion);
      float cloud=smoothstep(${storm?'.29,.54':'.57,.72'},.76*body+.24*strands)*smoothstep(-.025,.115,d.y);
      float rim=clamp(.51+3.3*(fbm3(uv+motion+.18*uSunDir.xz)-body),0.,1.);
      vec3 vapor=${storm?'mix(uZen*.49,horizon*.94,rim)':'mix(horizon*.88,horizon*1.20,rim)'};
      sky=mix(sky,vapor,cloud*.98);
      float disk=smoothstep(.99988,.99996,sun);
      sky+=uSunCol*(1.-cloud*.97)*(.050*pow(sun,33.)+.23*pow(sun,320.)+disk*(1.-uEnv)*${body==='moon'?'2.1':'9.'});
      sky=mix(sky,uHorAway*.65,smoothstep(.01,.55,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

// Store distance to each cliff segment in a small, linear-filtered chart.
// The surf can follow the eroded rock at fragment resolution in a single draw.
function cloisterSurfChart(T) {
  const shore=cloisterShoreline(),size=256,origin=-16,span=136,reach=7;
  const data=new Uint8Array(size*size).fill(255);
  const pixel=v=>Math.floor((v-origin)*size/span);
  for(let k=0;k<shore.length;k++){
    const [x,z]=shore[k],[u,v]=shore[(k+1)%shore.length],dx=u-x,dz=v-z;
    const lenSq=dx*dx+dz*dz;
    const left=Math.max(0,pixel(Math.min(x,u)-reach)),right=Math.min(size-1,pixel(Math.max(x,u)+reach));
    const far=Math.max(0,pixel(Math.min(z,v)-reach)),near=Math.min(size-1,pixel(Math.max(z,v)+reach));
    for(let j=far;j<=near;j++) for(let i=left;i<=right;i++){
      const a=origin+(i+.5)*span/size-x,b=origin+(j+.5)*span/size-z;
      const t=Math.min(1,Math.max(0,(a*dx+b*dz)/lenSq));
      const dist=Math.hypot(a-t*dx,b-t*dz);
      const n=i+j*size;
      data[n]=Math.min(data[n],Math.round(dist*255/reach));
    }
  }
  const map=new T.DataTexture(data,size,size,T.RedFormat);
  map.name='cloister-surf-waterline';
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,extent:new T.Vector3(origin,span,reach)};
}

// Tighter tessellation at the foot of the cliffs keeps the swell off the flat
// horizon. At distance the ripples fade to the same sky color as the probe.
function cloisterBackdrop(G) {
  const T=G.THREE, root=new T.Group(), climate=window.CZCloisterClimate;
  const storm=climate.weather==='rainstorm';
  const geometry=new T.PlaneGeometry(2,2,100,100);
  geometry.rotateX(-Math.PI/2);
  const coords=geometry.getAttribute('position');
  const stretch=v=>v*95+Math.sign(v)*Math.pow(Math.abs(v),6)*995;
  for(let i=0;i<coords.count;i++) coords.setXYZ(i,stretch(coords.getX(i)),0,stretch(coords.getZ(i)));
  geometry.computeBoundingSphere();
  const clock={value:0},shore=cloisterSurfChart(T);
  const material=new T.ShaderMaterial({
    uniforms:{clock,day:{value:climate.daylight},storm:{value:Number(storm)},key:{value:Mn.dir},sunColor:{value:Mn.color},
      sky:{value:en.horizonAway},zenith:{value:en.zenith},shoreMap:{value:shore.map},shoreExtent:{value:shore.extent}},
    vertexShader:`uniform float clock,storm;varying vec3 vWorld;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        float swell=.14*sin(dot(pos.xz,vec2(.19,.11))-clock*1.27)+.06*sin(dot(pos.xz,vec2(-.09,.31))-clock*.94);
        pos.y+=swell*(1.+storm*.9);
        vWorld=pos.xyz;gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`uniform float clock,day,storm;uniform vec3 key,sunColor,sky,zenith,shoreExtent;
      uniform sampler2D shoreMap;varying vec3 vWorld;
      void main(){
        vec2 p=vWorld.xz;
        vec3 eye=cameraPosition-vWorld;float dist=length(eye);eye/=max(.01,dist);
        float detail=1.-smoothstep(55.,234.,dist);
        // Break the regular swell with oblique capillaries and drifting
        // patches of crosswind, including the long view from the sea wall.
        float chop=sin(dot(p,vec2(.37,-.58))+.73*clock)+.61*cos(dot(p,vec2(-1.18,.25))-.32*clock);
        p+=vec2(.65*chop,.83*sin(.34*p.x+.76*p.y+chop));
        float w1=cos(dot(p,vec2(.19,.11))-clock*1.27);
        float w2=cos(dot(p,vec2(-.09,.31))-clock*.94);
        float ripples=sin(dot(p,vec2(.58,2.9))+clock*2.21+1.6*w1);
        float crosswind=sin(dot(p,vec2(2.6,-1.71))-clock*2.73+w2);
        vec2 slope=vec2(.032*w1-.018*w2,.031*w1+.042*w2);
        slope+=detail*(vec2(.038,.084)*ripples+vec2(.057,-.053)*crosswind);
        slope+=detail*.044*vec2(sin(dot(p,vec2(7.1,4.35))+clock*1.7),cos(dot(p,vec2(-3.8,6.19))+chop-clock));
        vec3 n=normalize(vec3(-slope.x*(1.+storm*.88),1.,-slope.y*(1.+storm*.88)));
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.2);
        vec3 deep=mix(vec3(.005,.027,.054),mix(vec3(.018,.157,.235),vec3(.032,.101,.143),storm),day);
        deep*=.91+.09*w1;
        vec3 water=mix(deep,sky*.69+zenith*.09,.12+.80*grazing);
        vec3 halfVec=normalize(eye+key);
        float glint=pow(max(0.,dot(n,halfVec)),mix(175.,87.,storm));
        water+=sunColor*glint*(.17+1.1*day)*(1.-.70*storm);
        float shore=texture2D(shoreMap,(vWorld.xz-shoreExtent.x)/shoreExtent.y).r*shoreExtent.z;
        float breaker=1.14+.32*chop+.57*w1+.30*w2+.49*sin(clock*.91+w2);
        float whitecap=1.-smoothstep(.15,1.03,abs(shore-breaker*(1.+storm*.5)));
        float lace=smoothstep(-.45,1.05,ripples+.82*crosswind+.29*sin(dot(p,vec2(7.1,4.3))+clock));
        water=mix(water,mix(sky*.70,vec3(.55,.70,.71),day),whitecap*(.22+.59*lace));
        water=mix(water,sky*.82,smoothstep(105.,570.,dist)*.90);
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const sea=new T.Mesh(geometry,material);
  sea.name='cloister-mediterranean-sea';
  sea.position.set(50,-7.8,50);
  root.name='cloister-coast';
  root.add(sea);G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,
    update(dt){if(Number.isFinite(dt))clock.value+=dt;}};
}

function cloisterGround(G) {
  return {stub:false,kind:'coastal-stone',isPuddle:()=>false,
    wetnessAt:(x,z)=>G.level?.weather?.groundWetnessAt(x,z) ?? 0,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z) || 'stone',
    update(){G.render.post.wet=(G.level?.weather?.wetnessAt(G.camera.position) ?? 0)*.18;}};
}

function cloisterRainCover(T,layout) {
  const rainFaces=layout.faces.filter(f=>Math.abs(f.normal[1])>.001).map(f=>f.points);
  rainFaces.push(...(layout.rainFaces || []));
  for(const {x0,z0,x1,z1,eave,ridge,axis} of layout.roofs) {
    const nw=[x0,eave,z0],ne=[x1,eave,z0],se=[x1,eave,z1],sw=[x0,eave,z1];
    if(axis==='x') {
      const west=[x0,ridge,(z0+z1)/2],east=[x1,ridge,(z0+z1)/2];
      rainFaces.push([nw,ne,east,west],[west,east,se,sw]);
    } else {
      const north=[(x0+x1)/2,ridge,z0],south=[(x0+x1)/2,ridge,z1];
      rainFaces.push([nw,north,south,sw],[north,ne,se,south]);
    }
  }
  return isotopeRainCover(T,{boxes:layout.boxes,glass:[],ramps:[],rainFaces});
}

function createCloisterWeather(G,root,layout,art) {
  const T=G.THREE, climate=window.CZCloisterClimate;
  const day=climate.daylight, storm=climate.weather==='rainstorm';
  const sites=art.beaconSites.map((s,i)=>({...s,tip:s.y,id:s.id || (s.fire?'barrel-':'flare-')+i}));
  const flames=createMapFlames(T,root,sites,1-day,'cloister');
  const cover=storm?cloisterRainCover(T,layout):null;
  const rain=storm?isotopeRainStreaks(T,cover,G.quality?.name,flames.lights,new T.Color(.36+.28*day,.47+.24*day,.65+.16*day)):null;
  if(rain){
    rain.mesh.name='cloister-coastal-downpour';
    root.add(rain.mesh);
    applyMapRainWetness(root,cover);
  }
  const moon=climate.body==='moon';
  const matchFog=new T.Fog(en.fog,storm?38:65,storm?135:180);
  const overviewFog=new T.Fog(en.fog,215,410);
  G.scene.fog=matchFog;
  G.scene.environmentIntensity=(.71+.14*day)*(storm?.81:1);
  root.add(new T.HemisphereLight(moon?0xb6cee9:0xd6e2e9,moon?0x768494:0x9c9687,.77-.14*day));
  G.render.sun.shadow.normalBias=.038;
  G.render.sun.shadow.intensity=.89;
  const tune=G.render.tune,baseKey=G.render.sun.intensity;
  Object.assign(tune,{volSigma:storm?.00155:.00070,volFarHaze:storm?.15:.080,volInteriorDustDensity:.17,
    aoRadius:.42,aoStrength:.81,aoIntensity:1.02,grain:.0016,ca:.0001,bloom:moon?.073:.043,
    vignette:.065,lookSat:1.01,agxMix:.13});
  tuneDesertDaylight(tune,climate);
  tune.flare*=storm?.08:.48;
  const matchHaze=tune.volFarHaze,matchDensity=tune.volSigma;
  const sources=[
    {id:'cliff-wind',synth:'wind',diffuse:true,position:[14,4,52],range:145,gain:storm?.14:.095},
    {id:'west-surf',synth:'sea',position:[1,-6.5,57],range:66,gain:.15},
    {id:'cellar-surf',synth:'sea',position:[101,-6.5,31],range:53,gain:.12},
    {id:'cistern-drip',synth:'drip',position:[51,-2.1,59],range:21,gain:.105,eqProfile:'stone_vault'},
    {id:'vault-drip',synth:'drip',position:[83,-2.5,55],range:19,gain:.085,eqProfile:'stone_vault'}
  ];
  if(storm)sources.push({id:'coastal-rain',synth:'rain',diffuse:true,position:[50,3,50],range:145,gain:.28});
  const wetPoint=new T.Vector3();
  let time=0,gust=0,flash=0,lastThunder=-1,cut=false;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function wetnessAt(p) {
    if(!p || !cover || p.y+.18<cover.heightAt(p.x,p.z))return 0;
    return .64+.19*gust;
  }
  function groundWetnessAt(x,z) {
    const surface=G.physics.groundHeight(x,z,(G.player?.pos?.y??0)+.48);
    return wetnessAt(wetPoint.set(x,surface+.06,z));
  }
  function spriteDaylightAt(p) {
    let brightness=.32+.68*day;
    for(const lamp of flames.lights){
      const distance=lamp.position.distanceToSquared(p);
      brightness=Math.max(brightness,1-distance/(lamp.distance*.58)**2);
    }
    return brightness;
  }
  function ambientGain(id,gain) {
    const p=G.camera.position;
    const inside=layout.shelters.some(({min,max})=>p.x>=min[0]&&p.x<=max[0]&&p.z>=min[2]&&p.z<=max[2]&&p.y>=min[1]-.10&&p.y<max[1]);
    if(id==='coastal-rain')return gain*(.83+.17*gust)*(wetnessAt(p)>.1?1:.22);
    if(id==='cliff-wind')return gain*(.76+.24*gust)*(inside?.20:1);
    if(id.endsWith('-surf'))return gain*(inside?.34:1);
    return gain;
  }
  function update(delta=0) {
    const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.25)):0;
    time+=dt;
    flames.update(dt);
    gust=.52+.28*Math.sin(time*.32)+.15*Math.cos(time*.153);
    if(!rain)return;
    const offset=((time+31.5)%57)-28.5;
    flash=Math.exp(-((offset/.49)**2))*(reduced?.18:1);
    rain.uniforms.t.value=time;rain.uniforms.flash.value=flash;
    rain.uniforms.wind.value.set(4.1+1.35*Math.sin(time*.32),-1.3+.60*Math.cos(time*.21));
    rain.uniforms.drift.value.set(4.1*time-1.35/.32*Math.cos(time*.32),-1.3*time+.60/.21*Math.sin(time*.21));
    G.render.sun.intensity=baseKey*(1+flash*.55);
    const cycle=Math.floor((time-56.2)/57);
    if(cycle>lastThunder){
      if(G.game?.state==='playing'&&G.audio?.audible)
        G.audio.emitGameplaySound?.({type:'thunder',position:{x:134,y:42,z:-28},range:255,bus:'world',hearing:null,
          gain:wetnessAt(G.camera.position)>.1?.41:.20});
      lastThunder=cycle;
    }
  }
  function cutaway(active) {
    cut=!!active;
    if(rain)rain.mesh.visible=!cut;
    G.scene.fog=cut?overviewFog:matchFog;
    tune.volFarHaze=cut?.024:matchHaze;
    tune.volSigma=cut?.00018:matchDensity;
  }
  function snapshot() {
    return {...climate,windGust:gust,flash,sun:Mn.dir.toArray(),rainInstances:rain?.capacity??0,
      burning:flames.active,fireBarrels:sites.filter(s=>s.fire).length,flares:sites.filter(s=>!s.fire).length,
      wetness:wetnessAt(G.camera.position),cutaway:cut,
      lights:flames.lights.map(l=>({name:l.name,position:l.position.toArray(),intensity:l.intensity}))};
  }
  update();
  return {lights:flames.lights,ambientSources:sources,ambientGain,spriteDaylightAt,wetnessAt,groundWetnessAt,update,cutaway,snapshot};
}

export { cloisterBackdrop, cloisterConfigure, cloisterGround, createCloisterWeather };
