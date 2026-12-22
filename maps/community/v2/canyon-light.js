import { skySource } from '../../../engine/world.js';

// A dry, open sky above a horizon provided entirely by the scene.
const sky=`
  precision highp float;
  varying vec3 vDir;
  uniform float uTime,uEnv,uFlash;
  uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cloudNoise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cloudHash(a),cloudHash(a+vec2(1,0)),f.x),mix(cloudHash(a+vec2(0,1)),cloudHash(a+vec2(1,1)),f.x),f.y);}
  void main(){
    vec3 d=normalize(vDir);float h=max(d.y,0.),mu=dot(d,uSunDir),s=max(mu,0.);
    float toward=pow(max(dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz)),0.),2.);
    vec3 horizon=mix(uHorAway,uHor,toward),col=mix(horizon,uZen,pow(smoothstep(0.,.9,h),.48));
    vec2 p=d.xz/max(.14,d.y)*1.8;float cloud=cloudNoise(p)*.6+cloudNoise(p*2.1)*.27+cloudNoise(p*4.3)*.13;
    float density=smoothstep(.51,.77,cloud)*smoothstep(.045,.25,d.y)*.46;
    col=mix(col,vec3(.60,.63,.62)+uSunCol*pow(s,8.)*.07,density);
    col+=uSunCol*(pow(s,12.)*.025+pow(s,100.)*.045+pow(s,950.)*.13);
    col+=uSunCol*smoothstep(.999953,.999972,mu)*42.*(1.-uEnv);
    if(d.y<0.)col=mix(horizon,vec3(.17,.18,.145),smoothstep(0.,.6,-d.y));
    col=mix(col,min(col,vec3(3.)),uEnv);gl_FragColor=vec4(col,1.);
  }`;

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
  skySource.gain=2;
  for(const preset of Object.values(api.Pr))preset.rain=0;
}

// Each halo carries the position and linear colour of a local light. Use
// the nearest four and preserve the order of the sprites for ties.
export function startLights(G,_sources,root) {
  const bank=root.children.find(child=>child.isGroup && child.children.some(obj=>obj.isPointLight));
  const lamps=bank?.children.filter(obj=>obj.isPointLight);
  if(lamps?.length!==4)throw Error('Expected four canyon lights');
  const halos=bank.children.filter(obj=>obj.isSprite);
  let lastSelection=-Infinity,elapsed=0;
  function update(dt=0) {
    elapsed+=dt;
    if(elapsed-lastSelection<.18)return;
    lastSelection=elapsed;
    const origin=G.camera?.position;
    if(!origin)return;
    const nearby=halos.map(source=>({source,distance:source.position.distanceToSquared(origin)}))
      .filter(item=>item.distance<144).sort((a,b)=>a.distance-b.distance);
    for(const [index,lamp] of lamps.entries()) {
      const halo=nearby[index]?.source;
      if(halo) {
        lamp.position.copy(halo.position);
        lamp.color.copy(halo.material.color);
      }
      lamp.intensity=halo?4.5:0;
    }
  }
  update(.2);
  update.lamps=lamps;
  return update;
}
