import {skySource} from '../../../engine/world.js';

// Ridges and groves are drawn in direction space so the horizon remains
// continuous across the azimuth seam and from rooftop vantage points.
const hills=`precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    float grain(vec2 p){
      vec3 a=fract(p.xyx*.1031);
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float cloud(vec2 p){
      vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
      return mix(mix(grain(i),grain(i+vec2(1,0)),t.x),
                 mix(grain(i+vec2(0,1)),grain(i+1.),t.x),t.y);
    }
    void main(){
      vec3 d=normalize(vDir);
      float h=max(d.y,0.),s=max(dot(d,uSunDir),0.);
      vec3 col=mix(mix(uHorAway,uHor,s),uZen,pow(smoothstep(0.,.84,h),.43));
      vec2 p=d.xz/(h+.14)*vec2(1.95,3.1);
      float n=.5*cloud(p)+.28*cloud(p*2.15)+.15*cloud(p*4.2)+.07*cloud(p*9.);
      col=mix(col,vec3(.94,.89,.81),smoothstep(.51,.74,n)*.58*smoothstep(.03,.35,h));
      vec2 bearing=normalize(d.xz+vec2(.00001));
      float ridge=.047+.105*cloud(bearing*6.)+.018*cloud(bearing*29.);
      col=mix(col,vec3(.46,.54,.56),.77*(1.-smoothstep(ridge-.003,ridge+.002,h)));
      float nearHill=.024+.075*cloud(bearing*9.)+.012*cloud(bearing*67.);
      col=mix(col,vec3(.32,.417,.377),.78*(1.-smoothstep(nearHill-.003,nearHill+.002,h)));
      float grove=.027*cloud(bearing*14.)+.007*cloud(bearing*104.)-.018;
      col=mix(col,vec3(.225,.301,.206),.74*(1.-smoothstep(grove-.003,grove+.002,d.y)));
      col=mix(col,vec3(.24,.21,.17),smoothstep(.025,.6,-d.y));
      col+=uSunCol*(.058*pow(s,18.)+.28*pow(s,450.));
      gl_FragColor=vec4(col,1.);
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
  api.H6=hills;
  skySource.directSun=false;
  skySource.gain=2;
  skySource.interiorGain=1;
  for(const preset of Object.values(api.Pr))preset.rain=0;
}

export function installWeather(G,data,level) {
  const {sources,color,power,radius,fade}=data.weather;
  const lamps=level.root.children.filter(o=>o.isPointLight);
  if(lamps.length!==4)throw Error('Invalid hillside light pool');
  for(const lamp of lamps){
    lamp.position.set(0,0,0);
    lamp.color.setRGB(...color);
    lamp.intensity=0;
  }
  level.shedLights=lamps;
  G.render.post.wet=G.mats.uniforms.wet.value=0;

  // Fade each fixture near the fifth closest light, avoiding sudden changes
  // when the last two candidates trade places as the camera moves.
  const last=new G.THREE.Vector3(Infinity,0,0);
  function update(){
    const p=G.camera?.position;
    if(!p||last.distanceToSquared(p)<.0625)return;
    last.copy(p);
    const near=sources.map(([x,y,z])=>({x,y,z,d:Math.hypot(x-p.x,y-p.y,z-p.z)}));
    near.sort((a,b)=>a.d-b.d);
    const cutoff=Math.min(radius,near[lamps.length]?.d??radius);
    for(const [i,lamp] of lamps.entries()){
      const next=near[i];
      if(!next){lamp.intensity=0;continue;}
      lamp.position.set(next.x,next.y,next.z);
      lamp.intensity=power*Math.min(1,Math.max(0,(cutoff-next.d)/fade));
    }
  }

  // A spectator can move while simulation is paused. Probe cameras must
  // never overwrite the lamp selection for the main view.
  const before=G.scene.onBeforeRender;
  G.scene.onBeforeRender=function(renderer,scene,camera,...args){
    before.call(this,renderer,scene,camera,...args);
    if(camera===G.camera)update();
  };
  const tick=level.update;
  level.update=function(dt){
    update();
    G.render.post.wet=0;
    tick?.call(this,dt);
  };
}
