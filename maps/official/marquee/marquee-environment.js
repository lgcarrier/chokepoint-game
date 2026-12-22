import { Mn, Pr, en, skySource } from '../../../engine/world.js';

// The auditorium and lobby are warm pools of light in a blue evening street.
function marqueeConfigure() {
  Mn.dir.set(-.50,.65,-.57).normalize();
  Mn.color.set(0x9bb8de);
  Mn.intensity=2.1;
  en.zenith.set(0x19253e);
  en.horizon.set(0x6d7a93);
  en.horizonAway.set(0x495c77);
  en.fog.set(0x353f55);
  for (const preset of Object.values(Pr)) preset.rain=0;
  skySource.fragment=`precision highp float;
    varying vec3 vDir;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol; uniform float uEnv;
    void main(){
      vec3 d=normalize(vDir);
      float moon=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,clamp(.5+.5*dot(d.xz,uSunDir.xz),0.,1.));
      vec3 sky=mix(horizon,uZen,pow(clamp(d.y,0.,1.),.48));
      sky+=uSunCol*(.12*pow(moon,42.)+.48*pow(moon,970.)+2.*(1.-uEnv)*smoothstep(.99984,.99998,moon));
      gl_FragColor=vec4(sky,1.);
    }`;
}

function marqueeBackdrop(G) {
  // City façades share static batches with the opera's exterior.
  const root=new G.THREE.Group();
  root.name='marquee-opera-district';
  G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}

function marqueeGround(G) {
  function street(x,z) {
    const zones=G.level?.layout?.rescueZones;
    return !!zones?.some(({min,max})=> x>=min.x-3 && x<=max.x+3 && z>=min.z-4 && z<=max.z+4);
  }
  return {stub:false,kind:'opera-district',wetnessAt:(x,z)=>street(x,z) ? .42 : 0,
    isPuddle:()=>false,surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'concrete',
    update(){G.render.post.wet=0;G.mats.uniforms.wet.value=0;}};
}

function marqueeLighting(G,root,fixtures) {
  const T=G.THREE;
  Object.assign(G.render.tune,{volSigma:.0018,volInteriorDustDensity:.31,volFarHaze:.135,
    aoRadius:.53,aoIntensity:.86,aoStrength:.53,grain:.002,ca:.00006,bloom:.055,flare:0,
    vignette:.085,lookSat:1.04,minExposure:.85,maxExposure:1.30});
  G.scene.fog=new T.Fog(0x354255,55,160);
  root.add(new T.HemisphereLight(0xffe8d5,0xc9b19e,.68));
  const lamps=Array.from({length:3},()=>{
    const light=new T.PointLight(0xffcf8a,0,16,2);
    root.add(light);
    return light;
  });
  const previous=new T.Vector3(Infinity,Infinity,Infinity);
  function update(){
    const p=G.camera.position;
    if(previous.distanceToSquared(p)<1) return;
    previous.copy(p);
    const nearest=fixtures.map(f=>({f,d:(p.x-f.x)**2+(p.y-f.y)**2+(p.z-f.z)**2}))
      .sort((a,b)=>a.d-b.d);
    lamps.forEach((lamp,i)=>{
      const item=nearest[i];
      if(!item || item.d>=256){lamp.intensity=0;return;}
      const {f}=item;
      lamp.position.set(f.x,f.y,f.z);
      lamp.color.set(f.tint??0xffca7a);
      lamp.intensity=22*(f.gain??1);
    });
  }
  return {lamps,update};
}

function createMarqueeFootfalls(G) {
  const origin=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const ranges={carpet:16,tile:22,marble:22,wood:26,metal:28,grate:28};
  return (event,emit)=>{
    if(event.type!=='step') return emit(event);
    const {x,y,z}=event.position;
    const hit=G.physics.raycast(origin.set(x,y+.24,z),down,.78);
    const surface=hit?.surface;
    if(!Object.hasOwn(ranges,surface)) return emit(event);
    const contact={...event,range:ranges[surface]/(event.loudness||1)};
    if(surface==='tile'||surface==='marble') contact.audioMaterial='stone';
    if(surface==='carpet') Object.assign(contact,{gain:.38,eqProfile:'muffled_wall'});
    else if(surface==='wood'||surface==='marble'||surface==='tile') contact.eqProfile='stone_vault';
    return emit(contact);
  };
}

export { createMarqueeFootfalls, marqueeBackdrop, marqueeConfigure, marqueeGround, marqueeLighting };
