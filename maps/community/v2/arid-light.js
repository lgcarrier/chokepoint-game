import {skySource} from '../../../engine/world.js';
import {configureDesertDaylight,tuneDesertDaylight} from '../../shared/desert-daylight.js';
import {installDesertStorm} from './desert-storm.js';

// All styles keep their authored sky for the main camera and environment probe.
const clearSky=`precision highp float;varying vec3 vDir;uniform float uTime,uEnv,uFlash;uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  void main(){vec3 d=normalize(vDir);float h=max(d.y,0.),mu=dot(d,uSunDir),s=max(mu,0.);float toward=pow(max(dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz)),0.),2.);
  vec3 horizon=mix(uHorAway,uHor,toward);vec3 col=mix(horizon,uZen,pow(smoothstep(0.,.85,h),.43));col+=uSunCol*(pow(s,10.)*.035+pow(s,90.)*.075+pow(s,900.)*.22);
  col+=uSunCol*smoothstep(.999953,.999972,mu)*65.*(1.-uEnv);if(d.y<0.)col=mix(horizon,vec3(.24,.205,.15),smoothstep(0.,.6,-d.y));gl_FragColor=vec4(mix(col,min(col,vec3(4.)),uEnv),1.);}`;
const wisps=clearSky.replace('void main(){', `
    #ifndef DESERT_DAYLIGHT
    #define DESERT_DAYLIGHT 1.0
    #endif
    float skyHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float skyNoise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(skyHash(a),skyHash(a+vec2(1.,0.)),f.x),mix(skyHash(a+vec2(0.,1.)),skyHash(a+1.),f.x),f.y);}
    void main(){`).replace('col+=uSunCol*smoothstep', `
    vec2 skyUV=d.xz/(.25+max(.02,d.y));
    float wisps=skyNoise(skyUV*vec2(2.1,7.5))*.64+skyNoise(skyUV*vec2(5.,19.)+3.)*.36;
    float veil=smoothstep(.57,.81,wisps)*smoothstep(.06,.32,d.y)*(.35+.65*skyNoise(skyUV*.83));
    col=mix(col,mix(uHor,vec3(.83,.82,.76),DESERT_DAYLIGHT),veil*.18);
    col+=vec3(.19,.115,.047)*exp(-8.*abs(d.y))*(.4+.6*toward)*DESERT_DAYLIGHT;
    col+=uSunCol*smoothstep`);

const cirrus=`
  precision highp float;
  varying vec3 vDir;
  uniform float uTime,uEnv,uFlash;
  uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  float cirrusHash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  float cirrus(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(cirrusHash(i),cirrusHash(i+vec2(1,0)),f.x),
               mix(cirrusHash(i+vec2(0,1)),cirrusHash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 d=normalize(vDir);float h=max(d.y,0.0),mu=dot(d,uSunDir),s=max(mu,0.0);
    float toward=pow(max(dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz)),0.0),2.0);
    vec3 horizon=mix(uHorAway,uHor,toward);
    vec3 col=mix(horizon,uZen,pow(smoothstep(0.0,.85,h),.43));
    // Wind-sheared streaks in the same angular space as the reflection probe.
    vec2 p=mat2(.8,.6,-.6,.8)*d.xz/(h+.055);
    p.y+=.12*cirrus(p*1.8);
    float cloud=.51*cirrus(p*vec2(.84,2.5))+.28*cirrus(p*vec2(2.,6.))
               +.14*cirrus(p*vec2(4.,19.))+.07*cirrus(p*vec2(9.,41.));
    float veil=smoothstep(.45,.78,cloud)*smoothstep(.02,.24,h);
    col=mix(col,uSunCol*.82+uHor*.26,veil*(.32+.18*toward));
    col+=uSunCol*(pow(s,10.0)*.035+pow(s,90.0)*.075+pow(s,900.0)*.22);
    float disk=smoothstep(.999953,.999972,mu);
    col+=uSunCol*disk*65.0*(1.0-uEnv);
    if(d.y<0.0)col=mix(horizon,vec3(.24,.205,.15),smoothstep(0.0,.6,-d.y));
    col=mix(col,min(col,vec3(4.0)),uEnv);
    gl_FragColor=vec4(col,1.0);
  }`;
const lightFinishes=new WeakMap();

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=data.weather.sky==='cirrus'?cirrus:data.weather.sky==='wisps'?wisps:clearSky;
  skySource.directSun=false;
  skySource.gain=2;
  for(const preset of Object.values(api.Pr))preset.rain=0;
  const hour=new URLSearchParams(location.search).get('hour');
  configureDesertDaylight(hour);
}

function createDust(T,root,weather){
  const sectors=[];
  const sandLight=window.CZDesertDaylight?.sandLight || [1,1,1];
  const tint={value:new T.Color(.97*sandLight[0],.80*sandLight[1],.53*sandLight[2])};
  // Only at sunlit thresholds. Each sector has its own culling bounds.
  const portals=weather.dust;
  for(const [x,y,z,rx,ry,rz] of portals){
    const time={value:0};
    sectors.push({time,x,z});
    const positions=[],phases=[];
    for(let i=0;i<28;i++){
      positions.push(((i*.61803)%1*2-1)*rx,((i*.41421+.2)%1*2-1)*ry,((i*.73205+.4)%1*2-1)*rz);
      phases.push(i*2.39996);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('phase',new T.Float32BufferAttribute(phases,1));
    geo.computeBoundingSphere();geo.boundingSphere.radius+=.45;
    const material=new T.ShaderMaterial({uniforms:{time,tint},transparent:true,depthWrite:false,
      vertexShader:`attribute float phase;uniform float time;varying float opacity;
        void main(){vec3 p=position+vec3(.24*sin(phase+time*.32),.11*sin(phase*2.+time*.27),.19*cos(phase+time*.21));
        vec4 mv=modelViewMatrix*vec4(p,1.);float depth=-mv.z;gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((6.+2.*sin(phase))/max(.1,depth),1.,2.2);
        opacity=.19*smoothstep(.5,2.,depth)*(1.-smoothstep(5.,13.,depth))*(.65+.35*sin(phase+time*.68));}`,
      fragmentShader:`uniform vec3 tint;varying float opacity;void main(){float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,(1.-smoothstep(.15,1.,r))*opacity);
        #include <colorspace_fragment>
      }`});
    const points=new T.Points(geo,material);points.position.set(x,y,z);points.name=weather.label;
    root.add(points);
  }
  const b=weather.volume;
  const volumes=b?[{min:new T.Vector3().fromArray(b),max:new T.Vector3().fromArray(b,3)}]:[];
  return {volumes, update(dt,storm){
    for(const {time,x,z} of sectors) {
      time.value=(time.value+dt*(1+2*(storm?.intensityAt(x,z)??0)))%3600;
    }
  }};
}

export function installWeather(G,data,level) {
  const {weather}=data;
  const available=[];
  level.root.traverse(node=>{if(node.isPointLight)available.push(node)});
  level.shedLights=weather.lamps.map(index=>{
    const light=available[index];
    if(!light)throw Error('Invalid arid light reference');
    return light;
  });
  const air=createDust(G.THREE,level.root,weather);
  // Some scenes define several corridors in the terrain instead of a
  // single dust volume. Preserve them for the sky probe and sprite lights.
  if(air.volumes.length||!level.interiorBoxes)level.interiorBoxes=air.volumes;
  if(weather.initial){
    const final=level.shedLights.map(lamp=>[lamp,lamp.intensity,lamp.distance]);
    level.shedLights.forEach((lamp,i)=>{
      [lamp.intensity,lamp.distance]=weather.initial[i];
    });
    lightFinishes.set(G,final);
  }
  const update=level.update;
  level.update=function(dt){
    G.render.post.wet=0;
    air.update(dt,level.desertStorm);
    update?.call(this,dt);
  };
  // The shared storm adapter also applies the local lamp brightness to sprites
  // and first-person gear when a fixed hour has been selected.
  return installDesertStorm(G,level,data.terrain);
}

// Restore the chosen hour after the scene's fixed exposure settings.
export function finish(G) {
  // Local reflections bake the base fixtures before the detail pass.
  for(const [lamp,intensity,distance] of lightFinishes.get(G)||[]){
    lamp.intensity=intensity;
    lamp.distance=distance;
  }
  lightFinishes.delete(G);
  if(window.CZDesertDaylight){
    tuneDesertDaylight(G.render.tune,window.CZDesertDaylight);
    G.visual?.post?.quality(G.quality);
  }
}
