import { Mn, Ng, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { configureDesertDaylight } from '../../shared/desert-daylight.js';
import { bayouFirePits, bayouWeather, bayouWorkLights } from './bayou-weather.js';

// The sky and environment probe are made before the level. Apply the fixed
// match settings here so reflections, cloud cover and the directional key agree.
function bayouConfigure() {
  const query = new URLSearchParams(location.search);
  const raw = query.get('hour');
  const hour = /^(?:[01]?\d|2[0-3])$/.test(raw ?? '') ? Number(raw) : null;
  const storm = query.get('layer') === 'rainstorm';
  for (const preset of Object.values(Pr)) preset.rain = 0;
  Mn.dir.set(-.62,.42,.66).normalize();
  Mn.color.setHex(0xffefcc); Mn.intensity = 4.2;
  en.zenith.setHex(0x92bfce); en.horizon.setHex(0xffe7ac);
  en.horizonAway.setHex(0xc1ceba); en.fog.setHex(0xa3b294);
  let daylight = .78, body = 'sun', darkness = 0;
  if (hour === null) {
    // Rake the east-facing zinc and south-facing timber. The cool open
    // skylight remains visible beneath the mill and the covered bridge.
    Mn.dir.set(.8,.48,.38).normalize();
    Mn.color.setHex(0xffe1ad); Mn.intensity = 4.55;
    en.zenith.setHex(0x779eaf); en.horizon.setHex(0xffcf89);
    en.horizonAway.setHex(0xd1d1b9); en.fog.setHex(0xb2b9a5);
  } else {
    configureDesertDaylight(String(hour));
    ({daylight, body} = window.CZDesertDaylight);
    const elevation = .82 * Math.cos((hour-12)*Math.PI/12) + .09;
    darkness = Math.min(1,Math.max(0,(.22-elevation)/.27));
  }
  if (storm) {
    Mn.intensity *= body==='moon' ? .65 : .43;
    const level = body==='moon' ? .12 : .54+.46*daylight;
    en.zenith.setRGB(.19*level,.25*level,.28*level);
    en.horizon.setRGB(.53*level,.53*level,.43*level);
    en.horizonAway.setRGB(.32*level,.41*level,.43*level);
    en.fog.setRGB(.32*level,.39*level,.35*level);
  }
  window.CZBayouClimate = {hour, weather:storm?'rainstorm':'clear', daylight, darkness, body};
  skySource.fragment = `precision highp float;
    varying vec3 vDir; uniform float uTime,uEnv;
    ${Ug}
    ${Ng}
    void main() {
      vec3 d=normalize(vDir);
      float h=max(d.y,0.), toward=skyToSun(d);
      float alignment=max(dot(d,uSunDir),0.);
      vec3 horizon=mix(uHorAway,uHor,pow(toward,2.9));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(-.022,.92,h),.48));
      vec2 uv=d.xz/(.25+h)*1.8+vec2(7.1,19.4);
      vec2 wind=vec2(-.006,.002)*uTime;
      float deck=fbm5(uv+wind), fold=fbm3(uv*2.74+deck*1.65+wind*2.);
      float mass=.76*deck+.24*fold;
      float cloud=smoothstep(${storm?'.31,.58':'.54,.69'},mass)*smoothstep(-.065,.12,d.y);
      float light=clamp(.52+2.6*(deck-fbm3(uv+wind-uSunDir.xz*.17)),0.,1.);
      vec3 vapour=${storm?'mix(uZen*.24,horizon*.75,light)':'mix(horizon*.81,mix(horizon,vec3(1.),.27)*1.16,light)'};
      sky=mix(sky,vapour,cloud*.96);
      float disk=smoothstep(.99987,.99994,alignment);
      sky+=uSunCol*(1.-cloud*.98)*(${body==='moon'?'.030':'.115'}*pow(alignment,39.)
        +.19*pow(alignment,460.)+disk*(1.-uEnv)*${body==='moon'?'1.8':'7.0'});
      sky=mix(sky,uHorAway*.60,smoothstep(0.,.5,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

function bayouLighting(G,root,layout) {
  const T=G.THREE,climate=window.CZBayouClimate,storm=climate.weather==='rainstorm';
  G.scene.fog=new T.Fog(en.fog,storm?28:48,storm?118:170);
  G.scene.environmentIntensity=(.56+.59*climate.daylight)*(storm?.78:1);
  Object.assign(G.render.tune,{volSigma:storm?.0012:.00068,volFarHaze:storm?.105:.068,volInteriorDustDensity:.10,
    aoRadius:.43,aoStrength:.68,aoIntensity:.95,grain:.0015,ca:0,bloom:.043,
    vignette:.08,lookSat:1.02,agxMix:.13,flare:0,
    minExposure:.88,maxExposure:1.18+.55*climate.daylight});
  G.render.sun.shadow.normalBias=.037; G.render.sun.shadow.bias=-.00024;
  const moon=climate.body==='moon';
  root.add(new T.HemisphereLight(moon?0xb9d1ed:0xd9e6eb,moon?0x80909c:0x9a9984,
    .43+.85*climate.daylight+(moon&&storm?.31:0)));
  const practicals=bayouFirePits(T,root,layout.fixtures,climate.darkness);
  const workLights=bayouWorkLights(T,root,layout);
  const insects=climate.body==='moon'?'crickets':'cicadas';
  const ambientSources=[
    {id:'cypress-insects',synth:insects,position:[18,3,59],range:36,gain:storm?.028:.070},
    {id:'berm-insects',synth:insects,position:[68,2,22],range:31,gain:storm?.025:.055},
    {id:'landing-water',synth:'sea',position:[54,-1.55,83],range:30,gain:.078},
    {id:'mill-water',synth:'sea',position:[25,-1.55,37],range:19,gain:.075},
    {id:'mill-pilings',synth:'rope_creak',position:[23,1.8,28],range:23,gain:.090,triggered:true,interval:17},
    {id:'culvert-drip',synth:'drip',position:[81,.2,55],range:15,gain:.060}
  ];
  const spriteDaylightAt=p=>{
    let bounce=0;
    for(const lamp of lamps){
      const d=(p.x-lamp.position.x)**2+(p.y-lamp.position.y)**2+(p.z-lamp.position.z)**2;
      bounce=Math.max(bounce,.60*climate.darkness/(1+d*.15));
    }
    return Math.min(1,(.29+.71*(1-climate.darkness))*(storm?.86:1)+bounce);
  };
  const lamps=[...practicals.lamps,...workLights];
  G.bayouPracticals=practicals;
  G.bayouPracticals.workLights=workLights.length;
  return {...practicals,lamps,ambientSources,spriteDaylightAt};
}

function bayouBackdrop(G) {
  const T=G.THREE,root=new T.Group(),climate=window.CZBayouClimate;
  root.name='bayou-distant-wetlands'; G.scene.add(root);
  // Flat floodplain, with two distant slivers of treetop canopy on the horizon.
  const positions=[],colors=[],temp=new T.Color();
  for(const [radius,phase,ink] of [[202,.41,0x8c9a84],[152,2.7,0x5f745e]]){
    const base=new T.Color(ink).lerp(en.fog,.35);
    const upper=(i)=>{
      const a=2*Math.PI*i/720;
      const crown=1.3*Math.cos(77*a+1.9*Math.sin(14*a+phase));
      const y=8+2.1*Math.sin(8*a+phase)+1.3*Math.cos(23*a+phase)+crown+.62*Math.sin(189*a);
      return [50+radius*Math.cos(a),y,50+radius*Math.sin(a)];
    };
    for(let i=0;i<720;i++){
      const a=upper(i),b=upper(i+1);
      for(const [p,top] of [[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]]){
        positions.push(p[0],top?p[1]:-8,p[2]);
        temp.copy(base).multiplyScalar((.87+.13*top)*(.25+.75*climate.daylight));
        colors.push(temp.r,temp.g,temp.b);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  root.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  const storm=bayouWeather(G,root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,storm,
    update(dt){storm.update(dt);G.bayouPracticals.update(dt);}};
}

function bayouGround(G) {
  return {stub:false,kind:'swamp',isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'mud',
    wetnessAt:(x,z)=>G.backdrop.storm.surfaceWetness(x,z),
    update(){
      G.render.post.wet=G.backdrop.storm.wetnessAt(G.camera.position)*.16;
      // Exposed material wetness uses the roof mask in bayouWeather.
      G.mats.uniforms.wet.value=0;
    }};
}

export { bayouBackdrop, bayouConfigure, bayouGround, bayouLighting };
