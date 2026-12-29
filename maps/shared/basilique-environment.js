import { Mn, Ng, Pr, Ug, en, skySource } from '../../engine/world.js';
import { configureDesertDaylight, tuneDesertDaylight } from './desert-daylight.js';
import { isotopeRainCover, isotopeRainStreaks } from './isotope-storm.js';
import { applyMapRainWetness, createMapFlames } from './map-weather-effects.js';
import { basiliqueWinter } from './basilique-winter.js';

// Authored afternoon or a fixed match hour. The host captures its reflection
// probe immediately after this step, so the sky and key must change together.
function basiliqueConfigure(profile) {
  const query=new URLSearchParams(location.search);
  const selected=query.get('hour') ?? query.get('timeOfDay');
  const hour=/^(?:[01]?\d|2[0-3])$/.test(selected ?? '') ? Number(selected) : null;
  const requested=query.get('layer') ?? query.get('weather');
  const layer=profile?.layer?.(requested) ?? requested;
  const storm=layer==='rainstorm';
  // Some hosts share the sky without bundling the snow renderer.
  const winter=(!profile||profile.snowfall)&&['winter','snow','snowstorm'].includes(layer);
  const blizzard=winter&&layer==='snowstorm';
  const overcast=storm||blizzard;
  Mn.dir.set(-.52,.56,.64).normalize();
  Mn.color.setHex(0xffeac4);
  Mn.intensity=4.45;
  en.zenith.setRGB(.118,.32,.57);
  en.horizon.setRGB(.95,.84,.69);
  en.horizonAway.setRGB(.53,.69,.81);
  en.fog.setHex(0xd4d9de);
  profile?.sun(Mn,en,layer);
  for(const preset of Object.values(Pr))preset.rain=0;
  const skyHour=hour ?? profile?.authoredHour ?? null;
  if(skyHour!==null)configureDesertDaylight(String(skyHour));
  const {daylight:day,body}=skyHour===null ? {daylight:1,body:'sun'} : window.CZDesertDaylight;
  if(winter){
    const fill=.14+.86*day;
    Mn.intensity*=blizzard?.44:.83;
    if(hour===null){
      Mn.dir.set(-.58,.36,.69).normalize();
      Mn.color.setHex(0xffe1bc);
      en.zenith.setRGB(.105,.234,.446);
      en.horizon.setRGB(1.06,.84,.71);
      en.horizonAway.setRGB(.65,.78,.92);
    }
    en.fog.setRGB(.62*fill,.74*fill,.87*fill);
    if(blizzard){
      en.zenith.setRGB(.21*fill,.30*fill,.43*fill);
      en.horizon.setRGB(.68*fill,.76*fill,.87*fill);
      en.horizonAway.copy(en.fog);
    }
  }else if(storm){
    const fill=.15+.85*day;
    en.zenith.setRGB(.125*fill,.18*fill,.26*fill);
    en.horizon.setRGB(.65*fill,.66*fill,.67*fill);
    en.horizonAway.setRGB(.36*fill,.45*fill,.55*fill);
    en.fog.setRGB(.34*fill,.42*fill,.49*fill);
    Mn.intensity*=body==='moon'?.72:.40;
  }
  const climate={hour,daylight:day,body,weather:storm?'rainstorm':'coastal-wind'};
  if(profile?.seasons?.includes(layer))climate.weather=layer;
  if(winter)Object.assign(climate,{winter:true,weather:blizzard?'snowstorm':'winter'});
  if(!profile)window.CZBasiliqueClimate=climate;
  skySource.fragment=`// CHOKEPOINT_SKY — broken clouds over Mount Royal
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uTime,uBasiliqueSheet;
    ${Ug}
    ${Ng}
    void main(){
      vec3 d=normalize(vDir);
      float h=max(0.,d.y),sun=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),2.7));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.02,.90,h),.47));
      vec2 drift=uTime*vec2(-.005,.0018)*${blizzard?'3.4':storm?'2.1':'1.'};
      vec2 p=2.2*d.xz/(.26+h)+vec2(9.6,13.1)+drift;
      float cloud=fbm5(p);
      float scud=fbm3(p*vec2(1.8,4.5)+drift+cloud*.79);
      float depth=.72*cloud+.28*scud;
      float veil=smoothstep(${overcast?'.24,.56':'.52,.70'},depth)*smoothstep(-.035,.14,d.y);
      float rim=clamp(.49+4.1*(cloud-fbm3(p+.16*uSunDir.xz)),0.,1.);
      vec3 vapor=${overcast?'mix(uZen*.55,horizon*.79,rim)':'mix(horizon*.84,horizon*1.31+uZen*.13,rim)'};
      sky=mix(sky,vapor,veil*.98);
      float sheet=pow(max(0.,dot(d,normalize(vec3(.68,.42,-.59)))),3.);
      sky+=vec3(.48,.65,.88)*uBasiliqueSheet*veil*sheet;
      float disk=smoothstep(.99990,.99996,sun);
      sky+=uSunCol*(1.-veil*.97)*(.05*pow(sun,28.)+.20*pow(sun,310.)+disk*(1.-uEnv)*${body==='moon'?'1.95':'9.'});
      sky=mix(sky,uHorAway*.65,smoothstep(.01,.55,-d.y));
      ${blizzard?'sky=mix(uHorAway,sky,.76*smoothstep(.035,.72,h));':''}
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
  return climate;
}

function basiliqueGround(G) {
  return {stub:false,kind:'granite',isPuddle:()=>false,
    wetnessAt:(x,z)=>G.level.weather.groundWetnessAt(x,z),
    surfaceAt:(x,z)=>G.level.groundSurfaceAt(x,z),
    update(){G.render.post.wet=G.level.weather.wetnessAt(G.camera.position)*.18;}};
}

// Translate the shared half-metre weather chart to span the full 116 m hill
// and the nave roof, retaining the original texel and height precision.
function basiliqueRoofChart(T,layout) {
  const shifted=([x,y,z])=>[x-6,y-7,z-6];
  const boxes=layout.boxes.map(b=>({min:shifted(b.min),max:shifted(b.max)}));
  const tops=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  const rainFaces=tops.concat(layout.rainFaces).map(points=>points.map(shifted));
  const chart=isotopeRainCover(T,{boxes,rainFaces,ramps:[],glass:[]});
  chart.bounds.x+=6;
  chart.bounds.z+=7;
  return {...chart,heightAt:(x,z)=>chart.heightAt(x-6,z-6)+7};
}

// Each leaf tumbles around its folded midrib, sharing the rain drift and
// shelter chart. A single instanced pass keeps the flutter out of the crypt.
function basiliqueLeaves(T,root,cover,climate,drift) {
  const geo=new T.InstancedBufferGeometry();
  const shape=[[0,1],[-.26,.44],[-.43,.57],[-.36,.11],[-.96,.44],[-.81,.06],
    [-1,-.12],[-.52,-.37],[-.6,-.61],[-.046,-.46],[-.025,-1]];
  const outline=shape.concat(shape.slice(1).reverse().map(([x,y])=>[-x,y]));
  const vertices=[0,0,.13],indices=[];
  outline.forEach(([x,y],i)=>{
    vertices.push(x,y,.24*Math.abs(x)+.15*y*y);
    indices.push(0,i+1,(i+1)%outline.length+1);
  });
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.instanceCount=420;
  const seeds=new Float32Array(geo.instanceCount*4);
  let seed=0xceb1;
  for(let i=0;i<seeds.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    seeds[i]=seed/4294967296;
  }
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const time={value:0};
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{time,drift,cover:{value:cover.texture},bounds:{value:cover.bounds},
      ambient:{value:(.18+climate.daylight)*(climate.weather==='rainstorm'?.64:1)}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time,ambient;
      uniform vec2 drift;
      uniform vec4 bounds;
      uniform sampler2D cover;
      varying vec3 tint;
      void main(){
        float phase=time*(1.68+seed.w)+seed.y*87.;
        float fall=mod(seed.y*24.-time*(.82+.55*seed.w),24.);
        vec2 at=mod(seed.xz*vec2(110.,120.)+drift*(.55+.18*seed.w)+
          vec2(.48*sin(phase),.55*cos(phase*.67)),vec2(110.,120.))-vec2(5.,2.);
        vec3 p=vec3(at.x,fall-7.+.17*sin(2.*phase),at.y);
        float top=bounds.z+texture2D(cover,(at-bounds.x)/bounds.y).r*bounds.w;
        float d=length(cameraPosition-p);
        float scale=(.051+.043*seed.x)*smoothstep(.09,.35,p.y-top)*
          smoothstep(1.4,3.2,d)*(1.-smoothstep(29.,43.,d))*(1.-smoothstep(22.,24.,fall));
        if(scale<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        float pitch=1.05+.86*sin(phase*1.47);
        vec3 u=vec3(cos(phase),0.,sin(phase));
        vec3 v=vec3(-u.z*sin(pitch),cos(pitch),u.x*sin(pitch));
        p+=mat3(u,v,cross(u,v))*position*scale;
        tint=mix(vec3(.60,.047,.011),vec3(.92,.45,.045),fract(seed.w*17.))*
          (.64+.36*abs(sin(pitch))+.15*position.y)*ambient;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name='basilique-maple-leaves';
  mesh.frustumCulled=false;
  root.add(mesh);
  return {mesh,time};
}

// Four real lights follow the nearest permanent fixtures. Fade the last
// slot out as its replacement approaches to avoid popping on the stairs.
function basiliqueLanterns(T,root,points,day) {
  const lamps=points.map(({x,y,z,color,power=1})=>({pos:new T.Vector3(x,y,z),color,power,d:0}));
  const lights=Array.from({length:Math.min(4,lamps.length)},(_,i)=>{
    const l=new T.PointLight(0xffc488,0,9,2);
    l.name='basilique-lantern-'+i;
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
      const {pos,d,color,power}=lamps[i];
      if(color!=null)lights[i].color.setHex(color);
      lights[i].position.copy(pos);
      lights[i].intensity=power*(29-16*day)*Math.min(1,(cutoff-d)*.7);
    }
  }
  return {lights,update};
}

function createBasiliqueWeather(G,root,layout,art,options={}) {
  const {climate=window.CZBasiliqueClimate,id='basilique',particles=basiliqueLeaves,
    fog=[65,190]}=options;
  const T=G.THREE;
  const day=climate.daylight,storm=climate.weather==='rainstorm',moon=climate.body==='moon';
  const winter=!!climate.winter,blizzard=climate.weather==='snowstorm';
  const sites=art.beaconSites.map(s=>({...s,tip:s.y}));
  const flames=createMapFlames(T,root,sites,1-day,id);
  const lanterns=basiliqueLanterns(T,root,art.lampSites,day);
  const lights=flames.lights.concat(lanterns.lights);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const cover=options.cover ?? basiliqueRoofChart(T,layout);
  const scatter=new T.Color(.39+.32*day,.49+.26*day,.68+.16*day);
  // A lighter shower can share the downpour's shelter chart without a
  // lightning cycle. Existing storm maps retain the full particle budget.
  const rainScale=options.rainScale ?? (storm?1:0);
  const rain=rainScale>0?isotopeRainStreaks(T,cover,G.quality?.name,lights,scatter,options.rainDensity ?? rainScale):null;
  const drift=rain?.uniforms.drift ?? {value:new T.Vector2()};
  const leaves=reduced||winter?null:particles(T,root,cover,climate,drift);
  const snow=winter?basiliqueWinter(G,root,cover,climate,drift,reduced,options.snowSurface):null;
  const sheet={value:0};
  G.render.sky.material.uniforms.uBasiliqueSheet=sheet;
  if(rain){
    rain.mesh.name=id+'-downpour';
    root.add(rain.mesh);
    applyMapRainWetness(root,cover,rainScale);
  }
  const matchFog=new T.Fog(en.fog,storm?38:winter?49:fog[0],storm?140:winter?166:fog[1]);
  const overviewFog=new T.Fog(en.fog,205,405);
  G.scene.fog=matchFog;
  G.scene.environmentIntensity=(.64+.17*day)*(storm?.85:1);
  const fill=new T.HemisphereLight(moon?0xa8c6ec:0xd6e2ec,moon?0x6a7e91:0x9d9487,.74+.06*day);
  if(winter)fill.groundColor.setHex(moon?0x7e96bb:0xbacfe8);
  root.add(fill);
  G.render.sun.shadow.normalBias=.036;
  G.render.sun.shadow.intensity=.92;
  const tune=G.render.tune,baseKey=G.render.sun.intensity,baseFill=fill.intensity;
  Object.assign(tune,{volSigma:storm?.0015:.00033,volFarHaze:storm?.145:.049,volInteriorDustDensity:.17,
    aoRadius:.42,aoStrength:.70,aoIntensity:.92,grain:.0016,ca:.0001,bloom:moon?.071:.04,
    vignette:.065,lookSat:1.025,agxMix:.12});
  tuneDesertDaylight(tune,climate);
  tune.flare*=(storm||blizzard)?.05:.48;
  if(blizzard)Object.assign(tune,{volSigma:.0024,volFarHaze:.22});
  const matchHaze=tune.volFarHaze,matchDensity=tune.volSigma;
  const ambientSources=options.ambience||[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,8,58],range:148,gain:blizzard?.27:storm?.165:winter?.073:.10},
    ...(winter?[]:[{id:'maple-rustle',synth:'cloth',position:[13,11,53],range:47,gain:.105}]),
    {id:'city-boulevard',synth:'hum',position:[50,-4,120],range:74,gain:.068},
    {id:'passing-traffic',synth:'flyby',position:[72,-5,118],range:51,gain:.085,triggered:true,interval:17.4},
    {id:'crypt-echo',synth:'drip',position:[52,1.7,53],range:18,gain:.073,eqProfile:'stone_vault'},
    {id:'nave-air',synth:'pipe',position:[81,10,25],range:21,gain:.044,eqProfile:'stone_vault'}
  ];
  if(rain)ambientSources.push({id:'mount-royal-rain',synth:'rain',diffuse:true,position:[50,3,58],range:145,gain:.28*rainScale});
  else if(!options.ambience&&!winter&&day>.3)ambientSources.push({id:'garden-birds',synth:'bird',position:[37,10,11],range:42,gain:.12,triggered:true,interval:20.5});
  const wetPoint=new T.Vector3();
  let time=0,gust=0,lastThunder=-1,cut=false;
  const covered=p=>p.y+.18<cover.heightAt(p.x,p.z);
  function wetnessAt(p){
    return !p || !rain || covered(p) ? 0 : (.64+.19*gust)*rainScale;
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
    if(id==='mount-royal-rain')return base*(.83+.17*gust)*(inside?.24:1);
    if(id==='maritime-wind'||id==='maple-rustle')return base*(.72+.28*gust)*(inside?.24:1);
    if(id==='crypt-echo'||id==='nave-air')return base*(inside?1:.13);
    if(id==='city-boulevard'||id==='passing-traffic')return base*(inside?.32:1)*(.63+.37*day);
    return options.gain?.(id,base,inside) ?? base;
  }
  function update(delta=0){
    const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.25)):0;
    time+=dt;
    flames.update(dt);
    lanterns.update(G.camera.position);
    gust=.52+.28*Math.sin(time*.32)+.15*Math.cos(time*.153);
    // Integrate the gusts once for both winter layers and the autumn leaves.
    const speed=blizzard?1.42:winter?.15:storm?1:.47;
    drift.value.set(speed*(5.4*time-1.45/.32*Math.cos(time*.32)),speed*(-1.8*time+.67/.21*Math.sin(time*.21)));
    if(leaves)leaves.time.value=time;
    if(snow)snow.update(time,dt,gust,matchFog,speed);
    if(!rain)return;
    const u=rain.uniforms;
    u.t.value=time;
    u.wind.value.set(5.4+1.45*Math.sin(time*.32),-1.8+.67*Math.cos(time*.21)).multiplyScalar(speed);
    if(!storm)return;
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
    if(leaves)leaves.mesh.visible=!cut;
    if(snow?.mesh)snow.mesh.visible=!cut;
    G.scene.fog=cut?overviewFog:matchFog;
    tune.volFarHaze=cut?.018:matchHaze;
    tune.volSigma=cut?.00010:matchDensity;
  }
  function snapshot(){
    return {...climate,windGust:gust,flash:sheet.value,sun:Mn.dir.toArray(),rainInstances:rain?.capacity ?? 0,
      leaves:leaves?.powder?0:leaves?.mesh.geometry.instanceCount ?? 0,
      snowInstances:leaves?.powder?leaves.mesh.geometry.instanceCount:snow?.mesh?.geometry.instanceCount ?? 0,
      snowMaterials:snow?.materials ?? 0,
      burning:flames.active,campfires:sites.filter(s=>s.fire).length,flares:sites.filter(s=>!s.fire).length,
      wetness:wetnessAt(G.camera.position),cutaway:cut,
      lights:lights.map(l=>({name:l.name,position:l.position.toArray(),intensity:l.intensity}))};
  }
  update();
  const snowAt=p=>winter&&!!p&&!covered(p);
  return {lights,ambientSources,ambientGain,spriteDaylightAt,wetnessAt,groundWetnessAt,snowAt,update,cutaway,snapshot};
}

export { basiliqueConfigure, basiliqueGround, basiliqueLeaves, createBasiliqueWeather };
