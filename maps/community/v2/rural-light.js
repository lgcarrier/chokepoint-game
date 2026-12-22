import {skySource} from '../../../engine/world.js';

const sky=`
  precision highp float;
  varying vec3 vDir;
  uniform float uTime,uEnv,uFlash;
  uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  float ruralHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ruralNoise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ruralHash(a),ruralHash(a+vec2(1,0)),f.x),mix(ruralHash(a+vec2(0,1)),ruralHash(a+vec2(1,1)),f.x),f.y);}
  void main(){
    vec3 d=normalize(vDir);float h=max(d.y,0.),mu=dot(d,uSunDir),s=max(mu,0.);
    float toward=pow(max(dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz)),0.),2.);
    vec3 horizon=mix(uHorAway,uHor,toward),col=mix(horizon,uZen,pow(smoothstep(0.,.9,h),.48));
    vec2 p=d.xz/max(.14,d.y)*1.4;
    float cloud=ruralNoise(p)*.6+ruralNoise(p*2.1)*.27+ruralNoise(p*4.3)*.13;
    float density=smoothstep(.50,.78,cloud)*smoothstep(.045,.25,d.y)*.38;
    col=mix(col,vec3(.65,.68,.68)+uSunCol*pow(s,8.)*.07,density);
    col+=uSunCol*(pow(s,12.)*.025+pow(s,100.)*.045+pow(s,950.)*.13);
    col+=uSunCol*smoothstep(.999953,.999972,mu)*42.*(1.-uEnv);
    if(d.y<0.)col=mix(horizon,vec3(.16,.15,.13),smoothstep(0.,.6,-d.y));
    col=mix(col,min(col,vec3(3.)),uEnv);gl_FragColor=vec4(col,1.);
  }`;
const clearVolume=skySource.volume;

function heightMist([datum,falloff]) {
  const height='float shape(float h){ return 0.30 + 0.70 * exp(-max(h, 0.0) / 5.5); }';
  const extinction='float ext = uSigma * shape(p.y) * (1.0 + uBoxDustDensity * inb);';
  if(!clearVolume.includes(height)||!clearVolume.includes(extinction))throw Error('Unexpected volumetric shader');
  // Keep shader generation restricted to these validated numeric literals.
  if(!Number.isFinite(datum)||!Number.isFinite(falloff)||Math.abs(datum)>512||falloff<.1||falloff>64)
    throw Error('Invalid mist height');
  return clearVolume.replace(height,`
    float shape(float h){return .20+.80*exp(-max(h+(${(-datum).toFixed(6)}),0.)/${falloff.toFixed(6)});}
    float mistPocket(vec3 p){
      vec2 q=p.xz*vec2(.071,.093)+p.y*vec2(.013,.021);
      float broad=.5+.25*sin(q.x+sin(q.y*.67))+.25*sin(q.y-q.x*.37);
      return mix(.68,1.24,smoothstep(.22,.78,broad));
    }
  `).replace(extinction,`
    float nearClearance=mix(.36,1.,smoothstep(.8,6.5,tPrev+ds*j));
    float pocket=mix(mistPocket(p),.72,inb);
    float ext=uSigma*shape(p.y)*pocket*nearClearance*(1.+uBoxDustDensity*inb);
  `);
}

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=sky;
  skySource.directSun=false;
  skySource.gain=data.weather.exterior;
  skySource.interiorGain=data.weather.interior;
  skySource.volume=data.weather.mist ? heightMist(data.weather.mist) : clearVolume;
  for(const preset of Object.values(api.Pr))preset.rain=0;
}

// The four nearby lamps must follow the camera across storeys. A closed
// ceiling blocks a source even when it is the closest in Euclidean distance.
function nearbyLights(G,rows,lamps) {
  const T=G.THREE;
  const sources=rows.map(([x,y,z,r,g,b,strength,range])=>({
    pos:new T.Vector3(x,y,z),color:new T.Color(r,g,b),strength,range
  }));
  let lastSelection=-Infinity,elapsed=0;
  const lastCamera=new T.Vector3(Infinity,Infinity,Infinity),ray=new T.Vector3();
  function update(dt=0) {
    elapsed+=dt;
    const origin=G.camera?.position;
    if(!origin || (elapsed-lastSelection<.18&&origin.distanceToSquared(lastCamera)<.0625))return;
    lastSelection=elapsed;
    lastCamera.copy(origin);
    const candidates=sources.map(source=>({source,distance:source.pos.distanceToSquared(origin)}))
      .filter(item=>item.distance<100).sort((a,b)=>a.distance-b.distance);
    let used=0;
    for(const candidate of candidates) {
      const distance=Math.sqrt(candidate.distance),light=candidate.source;
      ray.copy(light.pos).sub(origin).multiplyScalar(1/Math.max(distance,.001));
      if(distance>.08&&G.physics?.raycast?.(origin,ray,distance-.04))continue;
      const lamp=lamps[used++];
      lamp.position.copy(light.pos);
      lamp.color.copy(light.color);
      lamp.intensity=3.4*light.strength;
      lamp.distance=light.range;
      if(used===lamps.length)break;
    }
    for(;used<lamps.length;used++)lamps[used].intensity=0;
  }
  update(.2);
  return update;
}

// Capture a small HDR reflection once, before the rest of the outdoor scene
// and the generic room probe are added. The reflective model excludes itself.
function captureRoom(G,level,lamps,probe) {
  const {THREE:T,scene,renderer}=G;
  const {root,objectives=[]}=level;
  const subject=root.children[probe.subject],rig=root.children[probe.group];
  if(!subject?.isGroup||!rig?.isGroup)throw Error('Invalid reflection group');
  const lights=rig.children.filter(o=>o.isSpotLight);
  if(lights.length!==2)throw Error('Expected a pair of shadowed fixtures');
  for(const light of lights) {
    const {shadow}=light;
    shadow.mapSize.set(512,512);
    shadow.camera.near=.08;
    shadow.camera.far=light.distance;
    Object.assign(shadow,{bias:-.00008,normalBias:.006,radius:1,intensity:1,autoUpdate:false,needsUpdate:true});
  }
  const target=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,format:T.RGBAFormat,
    generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const camera=new T.CubeCamera(.08,30,target);
  camera.position.fromArray(probe.center);
  const output=renderer.getRenderTarget(),tone=renderer.toneMapping,visible=subject.visible;
  const powers=lamps.map(lamp=>lamp.intensity);
  // Bake the furnished room before applying the rules of the current mode.
  const hidden=objectives.map(o=>o.object).filter(o=>!o.visible);
  try {
    for(const object of hidden)object.visible=true;
    subject.visible=false;
    scene.updateMatrixWorld(true);
    renderer.toneMapping=T.NoToneMapping;
    for(const lamp of lamps)lamp.intensity=0;
    camera.update(renderer,scene);
    const generator=new T.PMREMGenerator(renderer);
    let environment;
    try{environment=generator.fromCubemap(target.texture);}
    finally{generator.dispose();}
    rig.userData.localProbe=environment;
    const seen=new Set();
    root.traverse(o=>{
      if(!o.material)return;
      for(const mat of Array.isArray(o.material)?o.material:[o.material]){
        if(!mat.userData.localProbe||seen.has(mat))continue;
        seen.add(mat);
        mat.envMap=environment.texture;
        mat.userData.interior=false;
        mat.userData.keepEnvIntensity=true;
        mat.needsUpdate=true;
      }
    });
  }finally{
    for(const object of hidden)object.visible=false;
    lamps.forEach((lamp,i)=>lamp.intensity=powers[i]);
    subject.visible=visible;
    renderer.toneMapping=tone;
    renderer.setRenderTarget(output);
    target.dispose();
    for(const light of lights)light.shadow.needsUpdate=true;
  }
  const [x0,y0,z0,x1,y1,z1]=probe.refresh;
  let elapsed=0;
  return dt=>{
    elapsed+=dt;
    if(elapsed<.125)return;
    elapsed%=.125;
    const {x,y,z}=G.camera.position;
    if(x>x0&&x<x1&&y>y0&&y<y1&&z>z0&&z<z1)
      for(const light of lights)light.shadow.needsUpdate=true;
  };
}

export function installWeather(G,data,level) {
  const {root}=level,{weather}=data;
  const lamps=root.children[weather.lampGroup]?.children.filter(o=>o.isPointLight);
  if(lamps?.length!==4)throw Error('Expected four local lights');
  // A saved scene can contain the last positions selected by a moving camera.
  for(const lamp of lamps){
    lamp.position.set(0,0,0);
    lamp.color.setRGB(1,1,1);
    lamp.distance=5.2;
    lamp.intensity=0;
  }
  level.shedLights=lamps;
  G.render.post.wet=G.mats.uniforms.wet.value=0;
  const select=nearbyLights(G,weather.lamps,lamps);
  G.scene.environmentIntensity=weather.exterior;
  const shadows=weather.probe?captureRoom(G,level,lamps,weather.probe):null;
  const update=level.update;
  level.update=function(dt=0) {
    select(dt);
    shadows?.(dt);
    G.render.post.wet=0;
    update?.call(this,dt);
  };
  return level;
}
