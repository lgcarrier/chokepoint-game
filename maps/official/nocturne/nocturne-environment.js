import { Mn, Pr, en, skySource } from '../../../engine/world.js';

// The moon direction drives the sky disk, world shadows and reflected sky.
function nocturneConfigure() {
  Mn.dir.set(-.45,.72,-.52).normalize(); Mn.color.set(0xa9c4e8); Mn.intensity=1.42;
  en.zenith.set(0x172940); en.horizon.set(0x4c6178); en.horizonAway.set(0x32465d); en.fog.set(0x26384c);
  for(const preset of Object.values(Pr))preset.rain=0;
  skySource.fragment=`precision highp float;
  varying vec3 vDir;
  uniform float uEnv;
  uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  float starHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  void main(){
    vec3 d=normalize(vDir);float h=max(0.,d.y),s=max(0.,dot(d,uSunDir));
    vec3 sky=mix(mix(uHorAway,uHor,.5+.5*dot(d.xz,uSunDir.xz)),uZen,pow(smoothstep(0.,.8,h),.54));
    // A thin layer of cirrus sits behind the stars near the moon.
    vec2 skyPlane=d.xz/(h+.16);
    float veil=0.;
    for(int i=0;i<3;i++){
      vec2 base=floor(skyPlane),t=fract(skyPlane);t=t*t*(3.-2.*t);
      float a=mix(starHash(vec3(base,7.)),starHash(vec3(base+vec2(1.,0.),7.)),t.x);
      float b=mix(starHash(vec3(base+vec2(0.,1.),7.)),starHash(vec3(base+1.,7.)),t.x);
      veil+=mix(a,b,t.y)/(2.+float(i)*2.);
      skyPlane=mat2(2.,.8,-.8,2.)*skyPlane+7.13;
    }
    sky+=smoothstep(.39,.76,veil)*vec3(.025,.033,.053)*smoothstep(.01,.23,h)*(.47+.53*s);
    vec3 cell=d*330.,f=fract(cell)-.5;
    float star=step(.971,starHash(floor(cell)))*exp(-dot(f,f)*34.)*smoothstep(.02,.33,h);
    float disk=smoothstep(.999862,.999899,s);
    float maria=.82+.11*sin(d.x*782.+sin(d.z*541.))+.07*cos(d.z*713.);
    sky+=uSunCol*(.056*pow(s,14.)+.27*pow(s,370.)+(1.-uEnv)*4.2*disk*maria);
    sky+=vec3(.48,.60,.82)*star*(1.-veil*.41)*(1.-uEnv);
    gl_FragColor=vec4(mix(sky,uHorAway,smoothstep(.01,.65,-d.y)),1.);
  }`;
}
function nocturneGround(G) {
  return {stub:false,kind:'night-village',wetnessAt:()=>0,isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'stone',
    update(){G.render.post.wet=0;G.mats.uniforms.wet.value=0;}};
}
function nocturneBackdrop(G) {
  const T=G.THREE,root=new T.Group();root.name='nocturne-provence-hills';G.scene.add(root);
  // Long low ridges and occasional cypress spires follow the horizon, clear of
  // the playable island. A cutaway capture can suppress the distant landscape.
  for(let layer=0;layer<2;layer++){
    const pos=[],ind=[],n=320;
    for(let j=0;j<=n;j++){
      const a=j/n*2*Math.PI,r=layer?124:175;
      const silhouette=(layer?2:5)+3.5*Math.sin(a*4+layer*.6)+2.8*Math.cos(a*7-.38)+1.4*Math.sin(a*13+layer);
      const x=50+r*Math.cos(a),z=50+r*Math.sin(a);
      pos.push(x,-14,z,x,silhouette,z);
      if(j)ind.push(j*2-2,j*2,j*2+1,j*2-2,j*2+1,j*2-1);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ind);
    root.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:layer?0x243345:0x354a60,side:T.DoubleSide,fog:false})));
  }
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}

// Bake the overlapping amber pools once into a metre-resolution irradiance
// volume. Every wall, ground patch and stair samples this same field, using
// two bilinear lookups regardless of the village's number of streetlights.
function nocturneLighting(G,root,kit,positions,propFinishes) {
  const T=G.THREE, width=112,height=18, distance=14, data=new Uint8Array(width*width*height*4);
  for(const [x,y,z,power=1] of positions){
    for(let k=Math.max(0,Math.floor(y-distance+4));k<=Math.min(height-1,Math.ceil(y+distance+4));k++){
      const yy=k-4;
      // A cellar light stays below the apartment slab.
      if(y<0&&yy>=0||y>2&&yy<-.9)continue;
      for(let iz=Math.max(0,Math.floor(z+4-distance));iz<=Math.min(width-1,Math.ceil(z+4+distance));iz++)
        for(let ix=Math.max(0,Math.floor(x+4-distance));ix<=Math.min(width-1,Math.ceil(x+4+distance));ix++){
          const dx=ix-4-x,dy=yy-y,dz=iz-4-z,distSq=dx*dx+dy*dy+dz*dz;
          if(distSq>=distance*distance)continue;
          const fade=Math.pow(1-distSq/(distance*distance),2);
          const irr=power*fade*1.12/(1+.19*distSq);
          const i=4*((k*width+iz)*width+ix);
          data[i]=Math.min(255,data[i]+Math.round(irr*140));data[i+3]=255;
        }
    }
  }
  const tex=new T.DataTexture(data,width,width*height,T.RGBAFormat);
  tex.name='nocturne-lantern-irradiance';tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  for(const mat of [...Object.values(kit),...propFinishes]){
    const previous=mat.onBeforeCompile, cache=mat.customProgramCacheKey();
    mat.onBeforeCompile=function(shader,...args){
      previous.call(this,shader,...args);
      shader.uniforms.villageBounce={value:tex};
      shader.vertexShader='varying vec3 villagePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvillagePosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=`varying vec3 villagePosition;uniform sampler2D villageBounce;
        float villageIrradiance(float layer,vec2 grid){return texture2D(villageBounce,vec2(grid.x/112.,(grid.y+112.*layer)/2016.)).r;}
        `+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float villageLevel=clamp(villagePosition.y+4.,0.,17.);
        vec2 villageGrid=clamp(villagePosition.xz+4.5,vec2(.5),vec2(111.5));
        float villagePool=mix(villageIrradiance(floor(villageLevel),villageGrid),villageIrradiance(min(17.,ceil(villageLevel)),villageGrid),fract(villageLevel));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.66,.61,.175)*villagePool;`);
    };
    mat.customProgramCacheKey=()=>cache+'|nocturne-irradiance';
  }
  Object.assign(G.render.tune,{volSigma:.0009,volInteriorDustDensity:.16,volFarHaze:.10,
    aoRadius:.32,aoIntensity:.90,aoStrength:.64,key:.095,minExposure:.94,maxExposure:1.30,bloom:.105,
    bloomMix:.58,flare:0,ca:0,grain:.002,lookSat:1.055,vignette:.11});
  G.scene.fog=new T.Fog(0x233247,45,135);
  G.mats.uniforms.wet.value=0;G.render.post.wet=0;
  root.add(new T.HemisphereLight(0xafcbf7,0x928578,.76));
  // Actual point lights follow the closest fittings, giving actors, guns, and
  // modeled props local light without uploading every automatic streetlight.
  const lamps=Array.from({length:4},()=>{
    const lamp=new T.PointLight(0xffae52,23,distance,2);root.add(lamp);return lamp;
  });
  let previousCheck=-1000,cutaway=false;
  function update(now=performance.now()){
    if(now-previousCheck<220) return;
    previousCheck=now;
    const camera=G.camera?.position||G.player?.pos||{x:50,y:1.6,z:60};
    const chosen=(cutaway?positions.filter(p=>p[1]>=0):positions)
      .map(p=>({p,d:(camera.x-p[0])**2+(camera.y-p[1])**2+(camera.z-p[2])**2}))
      .sort((a,b)=>a.d-b.d).slice(0,4);
    lamps.forEach((lamp,i)=>{if(chosen[i]){
      lamp.position.fromArray(chosen[i].p);lamp.intensity=23*(chosen[i].p[3]??1);
    }});
  }
  update();
  return {lamps,update,setCutaway(enabled){cutaway=enabled;previousCheck=-1000;}};
}

// A tileable field shared by worn limestone, wheel-polished paving and water.
// Red holds broad damp patches. Green and blue are the two water slopes.
function nocturneSurfaceResponse(T,kit){
  const n=256, pixels=new Uint8Array(n*n*4),clock={value:0};
  const grid=new Float32Array(n*n);
  let state=1357;
  for(let i=0;i<grid.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    grid[i]=state/4294967296;
  }
  const smooth=t=>t*t*(3-2*t), mix=(a,b,t)=>a+(b-a)*t;
  function field(x,y,m){
    const u=x*m/n,v=y*m/n,i=Math.floor(u),j=Math.floor(v);
    const at=(a,b)=>grid[(a%m)+n*(b%m)];
    return mix(mix(at(i,j),at(i+1,j),smooth(u-i)),mix(at(i,j+1),at(i+1,j+1),smooth(u-i)),smooth(v-j));
  }
  const wave=(x,y)=>field(x,y,11)*.54+field(x,y,27)*.31+field(x,y,59)*.15;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=wave(x,y);
    pixels.set([255*(field(x,y,4)*.48+a*.41+.11*grid[x+y*n]),
      128+475*(wave(x+1,y)-a),128+475*(wave(x,y+1)-a),255],4*(x+n*y));
  }
  const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  texture.name='nocturne-mineral-clouds';texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
  for(const material of [kit.limestone,kit.marble,kit.cobble,kit.plaster,kit.gravel,kit.water,kit.enamel]){
    const water=material===kit.water,ground=material===kit.cobble||material===kit.gravel;
    material.customProgramCacheKey=()=>water?'nocturne-stream':ground?'nocturne-street':'nocturne-wall';
    material.onBeforeCompile=shader=>{
      shader.uniforms.quarterField={value:texture};
      shader.uniforms.quarterClock=clock;
      shader.fragmentShader='uniform sampler2D quarterField; uniform float quarterClock;\n'+shader.fragmentShader;
      if(!water){
        const pos=ground?'villagePosition.xz':'vec2(dot(villagePosition.xz,vec2(.89,.74)),villagePosition.y)';
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          vec2 quarterUv=${pos};
          float mineral=texture2D(quarterField,quarterUv*.069).r;
          float grit=texture2D(quarterField,quarterUv*.378).r;
          float polish=smoothstep(.25,.71,mineral*.74+grit*.26);
          ${ground?`diffuseColor.rgb*=mix(vec3(.61,.64,.69),vec3(1.14,1.11,1.05),polish);
          roughnessFactor*=mix(.67,1.07,polish);`:`diffuseColor.rgb*=.70+.36*polish+.21*(grit-.42);
          roughnessFactor*=.91+.12*mineral;`}`);
        return;
      }
      // The stream is below the walkable streets. The upper sheet receives
      // concentric wavelets where the fountain's six jets land.
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 site=villagePosition.xz;
        vec2 flow=texture2D(quarterField,site*vec2(.21,.47)+vec2(-.038,.016)*quarterClock).gb-.5;
        flow+=texture2D(quarterField,site.yx*vec2(.67,.38)+vec2(.026,-.015)*quarterClock).bg-.5;
        float river=1.-step(-2.,villagePosition.y);
        vec2 basin=site-vec2(50.,56.);
        float radius=max(length(basin),.001);
        flow+=(1.-river)*.105*sin(44.*radius-4.1*quarterClock)*basin/radius;
        normal=normalize(normal+mat3(viewMatrix)*vec3(flow.x,0.,flow.y)*.78);
        vec3 reflected=reflect(normalize(-vViewPosition),normal)*mat3(viewMatrix);
        float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float ripple=.5+.5*sin(site.y*5.3+flow.y*14.+flow.x*7.);
        float reach=smoothstep(.0,.95,abs(reflected.x)+flow.x*.22);
        float gold=pow(max(0.,cos(reflected.z*17.+flow.y*8.)),12.)*smoothstep(.57,.96,ripple);
        float tunnel=1.-smoothstep(2.5,5.6,abs(site.x-50.));
        float bank=smoothstep(1.,3.95,abs(site.y-77.25));
        float skyLight=mix(.58,(1.-.61*tunnel)*(1.-.66*bank)*.35,river);
        vec3 sheen=mix(vec3(.008,.056,.071),vec3(.082,.19,.28),ripple*.59+fresnel*.36);
        totalEmissiveRadiance+=(sheen*(.49+reach)+vec3(.80,.39,.104)*gold*(.19+fresnel*.63))*skyLight;`);
    };
  }
  return clock;
}

export { nocturneBackdrop, nocturneConfigure, nocturneGround, nocturneLighting, nocturneSurfaceResponse };
