// The storm renderer owns all GLSL. Maps provide bounded numeric values
// for the light samples, river exposure, puddles and sound triggers.
const wetSurfaces = ['stone','moss','wood','frieze','sun','panel','earth','pavers','river','puddle'];
const tuneLimits = {
  flare:1, volSunScale:2, volSigma:.1, volInteriorDustDensity:3, volFarHaze:1,
  grain:.1, ca:.01, bloom:.5, vignette:1, lookSat:2, aoRadius:2, aoIntensity:2, aoStrength:2,
};

function check(valid,label) {
  if (!valid) throw Error('Invalid cpmap/2 weather '+label);
}
function fields(value,keys,label) {
  check(value && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype &&
    Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)),label);
}
const number = (v,lo=0,hi=1) => Number.isFinite(v) && v>=lo && v<=hi;
const list = (a,max) => Array.isArray(a) && a.length<=max && Object.keys(a).length===a.length;
const vector = (a,n=3,lo=-512,hi=512) => list(a,n) && a.length===n && a.every(x=>number(x,lo,hi));
const ordered = a => a.every((v,i)=>!i || v-a[i-1]>=.001);

export function validateWeather(value) {
  fields(value,['sun','sky','tune','rainFloor','wetness','postWetness','lamps','accents',
    'river','puddles','thunder'],'fields');
  const {sun,sky,tune,river,puddles,thunder}=value;
  fields(sun,['direction','color','intensity'],'sun');
  check(vector(sun.direction,3,-1,1) && sun.direction[1]>.01 &&
    vector(sun.color,3,0,1) && number(sun.intensity,0,10),'sun parameters');
  fields(sky,['zenith','horizon','horizonAway','fog'],'sky');
  check(Object.values(sky).every(rgb=>vector(rgb,3,0,1)),'sky colors');
  fields(tune,Object.keys(tuneLimits),'tuning');
  check(Object.entries(tune).every(([k,v])=>number(v,0,tuneLimits[k])),'tuning range');
  check(number(value.rainFloor) && number(value.wetness) && number(value.postWetness),'rain');
  for (const lights of [value.lamps,value.accents]) {
    check(list(lights,16) && lights.every(p=>vector(p)),'lamps');
  }
  if (river!==null) {
    fields(river,['center','bank','crossing','shade'],'river');
    check(vector(river.center,2) && [river.bank,river.crossing].every(a=>vector(a,2,0,256) && ordered(a)) &&
      vector(river.shade,4) && ordered(river.shade),'river exposure');
  }
  check(list(puddles,8) && puddles.every(p=>vector(p,7) && vector(p.slice(2,4),2,.01,128) &&
    vector(p.slice(4,6),2,0,4) && p[5]-p[4]>=.001 && number(p[6])),'puddles');
  if (thunder!==null) {
    fields(thunder,['position','zones','cooldown'],'thunder');
    check(vector(thunder.position) && number(thunder.cooldown,1,3600) && list(thunder.zones,32) &&
      thunder.zones.every(zone=>vector(zone,6) && [0,1,2].every(i=>zone[i+3]-zone[i]>=.005)),'trigger');
  }
  return value;
}

const stormSky=`precision highp float;varying vec3 vDir;uniform float uTime,uEnv,uFlash;uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  float stormHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float stormNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(stormHash(i),stormHash(i+vec2(1.,0.)),f.x),mix(stormHash(i+vec2(0.,1.)),stormHash(i+vec2(1.)),f.x),f.y);}
  float stormField(vec2 p){float f=0.,a=.55;for(int i=0;i<5;i++){f+=a*stormNoise(p);p=mat2(1.67,-1.12,1.12,1.67)*p+vec2(7.1,3.8);a*=.48;}return f;}
  void main(){
    vec3 d=normalize(vDir);float h=max(d.y,0.);
    vec2 q=d.xz/max(.20,d.y+.42)*2.1+vec2(uTime*.001,-uTime*.0005);
    float billow=stormField(q),detail=stormField(q*2.7+vec2(12.,-4.));
    float mass=smoothstep(.37,.77,billow*.72+detail*.28);
    float hollow=smoothstep(.47,.69,stormField(q*.62+vec2(3.,19.)));
    vec3 dark=vec3(.105,.145,.17),mid=vec3(.29,.34,.36),lit=vec3(.47,.49,.46);
    vec3 cloud=mix(dark,mid,mass);cloud=mix(cloud,lit,hollow*.24*mass);
    cloud*=.90+.18*detail;
    vec3 horizon=mix(vec3(.30,.36,.35),vec3(.24,.29,.31),smoothstep(0.,.50,h));
    vec3 col=mix(horizon,cloud,smoothstep(.015,.29,h)*.91+.09);
    float sun=max(0.,dot(d,normalize(uSunDir)));
    col=mix(col,vec3(.72,.79,.86),.19+.22*h);
    col+=vec3(1.,.80,.55)*pow(sun,12.)*(.37+.61*mass);
    col+=vec3(.47,.51,.54)*uFlash*.11;
    if(d.y<0.)col=mix(horizon,vec3(.12,.16,.14),smoothstep(0.,.6,-d.y));
    gl_FragColor=vec4(col,1.);
  }`;

// Keep light accumulation order and precision stable across GPU backends.
// Only bounded numeric vectors are formatted here, never user-provided GLSL.
const constants = values => 'vec'+values.length+'('+values.map(n=>n.toFixed(6)).join(',')+')';

function rainFinish(shader,kind,clock,weather) {
  const river=kind==='river',moss=kind==='moss',floor=kind==='pavers';
  if (river) shader.uniforms.riverTime=clock;
  shader.vertexShader='attribute float stoneBase; varying vec4 vRainSurface;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nvRainSurface=vec4(position,stoneBase);');
  shader.fragmentShader=`
    varying vec4 vRainSurface;
    ${river ? `
    uniform float riverTime;
    const vec2 riverCenter=${constants(weather.river.center)};
    const vec2 riverBank=${constants(weather.river.bank)};
    const vec2 riverCrossing=${constants(weather.river.crossing)};
    const vec4 riverShade=${constants(weather.river.shade)};` : ''}
    float lamplight(vec3 v){
      float d=max(0.,1.-dot(v,v)/32.);
      return d*d;
    }
    float rainNoise(vec2 uv){
      vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);
      vec4 q=fract(vec4(p.xx,p.xx+1.)*.1031+vec4(p.y,p.y+1.,p.y,p.y+1.)*.1279);
      q*=q+33.33;q*=q+q;vec4 f=fract(q);
      return mix(mix(f.x,f.y,t.y),mix(f.z,f.w,t.y),t.x);
    }
  `+shader.fragmentShader;
  if(river){
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 ruv=vNormalMapUv, tide=vec2(.021,.039)*riverTime;
      vec3 waveA=texture2D(normalMap,ruv+tide).xyz*2.-1.;
      vec3 waveB=texture2D(normalMap,ruv.yx*1.73-tide*.67).yxz*2.-1.;
      vec2 cell=vRainSurface.xz*1.9;
      float delay=rainNoise(floor(cell));
      vec2 delta=fract(cell)-.5;
      float age=fract(delay*103.+riverTime*.92),r=length(delta);
      float ring=sin((r-age*.44)*91.)*(1.-smoothstep(.0,.084,abs(r-age*.44)))*(1.-age);
      ring*=smoothstep(.43,.83,delay);
      normal=normalize(tbn*vec3((waveA.xy+waveB.xy)*.74+delta*ring*2.,1.));
    `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 sight=normalize(vViewPosition);
      float fresnel=pow(1.-max(0.,dot(sight,normal)),3.);
      vec3 reflection=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
      vec3 bank=vec3(.028,.075,.065);
      float openSky=smoothstep(.04,.6,reflection.y+.14*rainNoise(reflection.xz*9.));
      reflectedLight.indirectSpecular=mix(bank,vec3(.21,.35,.39),openSky)*(.09+.63*fresnel);
      vec2 river=vRainSurface.xz;
      float center=1.-smoothstep(riverBank.x,riverBank.y,abs(river.x-riverCenter.x)+waveB.x);
      float crossing=1.-smoothstep(riverCrossing.x,riverCrossing.y,abs(river.y-riverCenter.y+waveA.y*1.4));
      float skyLight=clamp(max(center,crossing)*.54+.46,0.,1.);
      float shadow=1.-.58*smoothstep(riverShade.x,riverShade.y,river.y)*(1.-smoothstep(riverShade.z,riverShade.w,river.y));
      reflectedLight.indirectDiffuse*=mix(.48,1.,skyLight)*shadow;
      reflectedLight.indirectSpecular*=skyLight*shadow;
      reflectedLight.directSpecular*=.35;
      reflectedLight.indirectSpecular+=vec3(.27,.42,.49)*max(ring,0.)*.62;
    `);
  }else{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 spot=vRainSurface.xyz;
      float amber=0.;
      ${weather.lamps.map(p=>'amber+=lamplight(spot-'+constants(p)+');').join('\n')}
      ${weather.accents.map(p=>'amber+=2.35*lamplight((spot-'+constants(p)+')*2.91);').join('\n')}
      vec2 planar=vec2(spot.x+spot.z,spot.y*.64+spot.z*.31);
      float cloud=rainNoise(planar*.31),leak=rainNoise(planar*vec2(3.7,.65));
      float vein=rainNoise(planar*14.);
      float foot=1.-smoothstep(.02,.62,vRainSurface.w+vein*.13);
      float stain=cloud*.46+leak*.29+vein*.25;
      float colony=smoothstep(${moss?'.37,.65':'.63,.81'},stain+.16*foot);
      float wet=smoothstep(.34,.72,stain+.13*foot);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.22,.78,.45),min(1.,amber));
      diffuseColor.rgb*=mix(1.13,.77,wet)*mix(1.,.72,foot);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.72,.28),colony*${kind==='wood'?'.35':'1.'});
    `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.indirectDiffuse+=vec3(.32,.109,.021)*amber*(diffuseColor.rgb+.07);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-wet*${floor?'.22':'.13'}+colony*.13,.19,.96);
    `);
  }
}

function standingWater(shader) {
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPuddlePosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPuddlePosition=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vPuddlePosition;
    uniform vec4 poolShape[8];
    uniform vec3 poolEdge[8];
    uniform int poolCount;
    float poolHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float poolNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(poolHash(i),poolHash(i+vec2(1.,0.)),f.x),mix(poolHash(i+vec2(0.,1.)),poolHash(i+vec2(1.)),f.x),f.y);}
  `).replace('#include <color_fragment>',`#include <color_fragment>
    vec2 poolUV=vPuddlePosition.xz;
    float poolNoiseLow=poolNoise(poolUV*.75),poolFine=poolNoise(poolUV*2.3);
    float poolMask=0.;
    for (int i=0; i<poolCount; ++i) {
      vec4 shape=poolShape[i];
      vec3 edge=poolEdge[i];
      float d=length((poolUV-shape.xy)/shape.zw)+(poolNoiseLow-.5)*edge.z;
      poolMask=max(poolMask,1.-smoothstep(edge.x,edge.y,d));
    }
    poolMask*=smoothstep(.20,.48,poolNoiseLow*.75+poolFine*.25);
    diffuseColor.a*=poolMask*.84;diffuseColor.rgb*=.90+.10*poolFine;
  `).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    // The environment probe can be unavailable. A dim broken
    // sky/canopy reflection keeps standing water readable in shaded paving.
    float poolReflection=clamp(.62+.22*poolNoise(poolUV*.30)-.18*poolNoise(poolUV*1.1),.32,.88);
    reflectedLight.indirectSpecular+=vec3(.15,.20,.21)*poolMask*poolReflection;
  `);
}

// Flat uniform buffers have a fixed upper bound, independent of map size.
function buffer(rows,length) {
  const values=new Float32Array(length);
  values.set(rows.flat());
  return {value:values};
}

export function createWeather(api,data) {
  validateWeather(data);
  const {sun,sky,tune,river,puddles,thunder}=data;
  const pools={
    poolShape:buffer(puddles.map(p=>p.slice(0,4)),8*4),
    poolEdge:buffer(puddles.map(p=>p.slice(4)),8*3),
    poolCount:{value:puddles.length},
  };
  let elapsed=0, last=-Infinity;

  function configure() {
    api.Mn.dir.set(...sun.direction).normalize();
    api.Mn.color.setRGB(...sun.color);
    api.Mn.intensity=sun.intensity;
    for (const [name,rgb] of Object.entries(sky)) api.en[name].setRGB(...rgb);
    api.H6=stormSky;
    for (const preset of Object.values(api.Pr)) preset.rain=Math.max(data.rainFloor,preset.rain);
  }

  function apply(material,type,clock) {
    if (type===null) return;
    check(wetSurfaces.includes(type),'finish');
    check(type!=='river' || river,'missing river');
    const prior=material.onBeforeCompile;
    const key=material.customProgramCacheKey?.() ?? '';
    material.onBeforeCompile=function(shader,renderer) {
      prior?.call(this,shader,renderer);
      if (type==='puddle') {
        Object.assign(shader.uniforms,pools);
        standingWater(shader);
      } else {
        rainFinish(shader,type,clock,data);
      }
    };
    material.customProgramCacheKey=()=>key+'|storm/1/'+type;
    material.needsUpdate=true;
  }

  function wet(G) {
    const level=G.params.source==='1' ? 0 : data.wetness;
    G.render.post.wet=level;
    G.mats.uniforms.wet.value=level;
  }

  function ground(G) {
    const level=G.params.source==='1' ? 0 : data.wetness;
    return {
      stub:false, kind:'wet-terrain', wetnessAt:()=>level, isPuddle:()=>false,
      surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z) || 'concrete',
      update() { wet(G); },
    };
  }

  function setup(G) {
    wet(G);
    Object.assign(G.render.tune,tune);
  }

  function update(G,dt) {
    // Screen wetness and the surface wetness uniform are separate controls.
    G.render.post.wet=G.params.source==='1' ? 0 : data.postWetness;
    elapsed+=dt;
    if (!thunder || elapsed-last<thunder.cooldown) return;
    const touches=p=>thunder.zones.some(([x,y,z,X,Y,Z])=>
      p.x>=x && p.x<=X && p.y>=y-1.8 && p.y<=Y && p.z>=z && p.z<=Z);
    const inside=G.matchRounds ? G.matchRounds.state.players.some(actor=>actor.alive && touches(actor.position))
      : G.player?.alive && touches(G.player.pos);
    if (!inside) return;
    last=elapsed;
    if (G.audio?.emitGameplaySound) G.events.emit('world:ambient',{id:'thunder'});
    else G.audio?.play?.('thunder',{pos:new G.THREE.Vector3(...thunder.position),gain:.85,ref:18});
  }

  return {configure,apply,ground,setup,update};
}
