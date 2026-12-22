import { Mn, Pr, en, skySource } from '../../../engine/world.js';
import { buildNightshiftPort } from './nightshift-port.js';
import { buildNightshiftDistrict } from './nightshift-district.js';

function nightshiftConfigure() {
  Mn.dir.set(-.4,.68,.61).normalize();Mn.color.setRGB(.49,.65,.96);Mn.intensity=1.40;
  en.zenith.setRGB(.014,.027,.061);en.horizon.setRGB(.09,.146,.225);
  en.horizonAway.setRGB(.059,.092,.156);en.fog.setRGB(.072,.106,.16);
  for(const p of Object.values(Pr))p.rain=0;
  skySource.fragment=`precision highp float;
    varying vec3 vDir;uniform float uEnv;uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    float starHash(vec2 p){return fract(sin(dot(p,vec2(91.17,347.23)))*4153.73);}
    void main(){
      vec3 d=normalize(vDir);float s=max(0.,dot(d,uSunDir));float h=max(0.,d.y);
      vec3 sky=mix(mix(uHorAway,uHor,clamp(.48+.5*dot(d.xz,uSunDir.xz),0.,1.)),uZen,pow(smoothstep(0.,.83,h),.54));
      vec2 sq=vec2(atan(d.z,d.x),asin(clamp(d.y,-.999,.999)))*215.;
      float star=starHash(floor(sq));
      float sparkle=max(0.,1.-length(fract(sq)-.5)*3.)*step(.986,star)*smoothstep(.08,.43,h);
      sky+=vec3(.65,.77,1.)*sparkle*(1.-uEnv)*.68;
      sky+=uSunCol*(.15*pow(s,60.)+.28*pow(s,550.)+1.9*(1.-uEnv)*smoothstep(.99985,.99996,s));
      gl_FragColor=vec4(mix(sky,uHorAway,smoothstep(.005,.48,-d.y)),1.);
    }`;
}
function nightshiftGround(G){
  return {stub:false,kind:'snowy-office',wetnessAt:()=>0,isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'snow',
    update(){G.render.post.wet=0;G.mats.uniforms.wet.value=0;}};
}
function nightshiftBackdrop(G) {
  const T=G.THREE,root=new T.Group();root.name='nightshift-waterfront';G.scene.add(root);
  const port=buildNightshiftPort(G);
  const district=buildNightshiftDistrict(G);
  root.add(port.root,district.root);
  // Snow is limited to the open southern plaza and western courtyard. The ceilinged garage is sheltered.
  const flakes=850,coords=new Float32Array(flakes*3);
  let seed=1834;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<flakes;i++){
    const court=rand()<.33;
    coords[3*i]=court?8+rand()*23:12+rand()*55;
    coords[3*i+1]=rand()*12;coords[3*i+2]=court?54+rand()*24:78+rand()*16;
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(coords,3));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`
    uniform float time;varying float alpha;
    void main(){vec3 p=position;p.y=mod(position.y-time*(.63+.22*sin(p.x)),12.);p.x+=.22*sin(.7*time+p.z+position.y);p.z+=.12*sin(time*.5+position.x);
      vec4 mv=modelViewMatrix*vec4(p,1.); alpha=(1.-smoothstep(8.,34.,-mv.z))*.55;
      gl_PointSize=clamp(36./max(1.,-mv.z),1.,2.6); gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.77,.87,1.,alpha*(1.-smoothstep(.12,.51,r)));}`});
  const particles=new T.Points(geometry,mat);particles.name='nightshift-snowflakes';root.add(particles);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,port:port.stats,district:district.stats,cutaway:port.cutaway,
    update(dt){mat.uniforms.time.value+=Math.min(.2,dt||0);port.update(dt);}};
}
function nightshiftLighting(G,root,fixtures){
  const T=G.THREE;
  Object.assign(G.render.tune,{volSigma:.00155,volInteriorDustDensity:.45,volFarHaze:.17,aoRadius:.45,aoIntensity:.88,aoStrength:.57,
    grain:.0035,ca:.00010,bloom:.030,flare:0,vignette:.10,lookSat:1.01,minExposure:.78,maxExposure:1.34});
  G.render.post.wet=0;G.mats.uniforms.wet.value=0;
  root.add(new T.HemisphereLight(0xafc2e0,0xb0a495,.47));
  const lamps=Array.from({length:3},()=>{
    const lamp=new T.PointLight(0xffe0b0,13,13,2);root.add(lamp);return lamp;
  });
  let lastX=Infinity,lastZ=Infinity;
  function update(){
    const pos=G.camera?.position||G.player?.pos;
    if(!pos||Math.abs(pos.x-lastX)+Math.abs(pos.z-lastZ)<1.5)return;
    lastX=pos.x;lastZ=pos.z;
    const nearest=fixtures.map(f=>({f,d2:(f.x-pos.x)**2+(f.z-pos.z)**2+(f.y-pos.y)**2})).sort((a,b)=>a.d2-b.d2);
    lamps.forEach((lamp,j)=>{
      const {f,d2}=nearest[j];lamp.position.set(f.x,f.y,f.z);
      lamp.intensity=d2<330?(f.y<1?3.7:18):0;
    });
  }
  update();return {lamps,update};
}

export { nightshiftBackdrop, nightshiftConfigure, nightshiftGround, nightshiftLighting };
