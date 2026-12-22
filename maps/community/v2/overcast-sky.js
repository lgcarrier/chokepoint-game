// A source stores x, y, z, linear red, green, blue and intensity.
// Positions are world coordinates. A small camera-relative pool is reused.
const bounded=(v,min,max)=>Number.isFinite(v) && v>=min && v<=max;

export function validateLighting(data) {
  const lamps=data?.lamps;
  if (data?.climate!=='overcast' || !Array.isArray(lamps) || lamps.length<4 || lamps.length>256 ||
      Object.keys(lamps).length!==lamps.length || !lamps.every(row=>
        Array.isArray(row) && row.length===7 && Object.keys(row).length===7 &&
        row.every((v,i)=>i<3 ? bounded(v,-512,512) : i<6 ? bounded(v,0,1) : bounded(v,0,8)))) {
    throw Error('Invalid cpmap/2 industrial light bank');
  }
  return data;
}

// Cloud coverage attenuates the solar disc and highlights the cloud edges.
export const overcastSky=`
precision highp float;
varying vec3 vDir;
uniform float uEnv;
uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1137,.0973));q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float cloud(vec2 p){return .52*noise2(p)+.27*noise2(p*2.04+5.)+.14*noise2(p*4.17)+.07*noise2(p*8.3-3.);}
void main(){
 vec3 d=normalize(vDir);float h=max(.0,d.y),sun=max(dot(d,uSunDir),0.);
 vec3 col=mix(mix(uHorAway,uHor,smoothstep(-1.,1.,dot(d.xz,uSunDir.xz))),uZen*vec3(.46,.68,1.04),pow(smoothstep(0.,.82,h),.41));
 vec2 p=d.xz*vec2(1.8,2.6)/(.15+h);
 float density=cloud(p),cover=smoothstep(.45,.71,density)*smoothstep(.012,.15,h);
 float edge=clamp(.5+5.*(density-cloud(p+uSunDir.xz*.16)),0.,1.);
 col=mix(col,mix(vec3(.28,.35,.45),vec3(1.07,.95,.75),edge),cover*.88);
 col+=uSunCol*(.09*pow(sun,18.)+.4*pow(sun,650.))*(1.-cover*.8);
 gl_FragColor=vec4(col,1.);
}`;
