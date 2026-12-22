import { Mn, Ng, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { buildIsotopeHarbor } from './isotope-harbor.js';
import { createIsotopeStorm } from '../../shared/isotope-storm.js';
import { isotopeCoastCorners } from './isotope-art.js';
import { isotopeYardFloodlights } from './isotope-floodlights.js';

function isotopeConfigure() {
  // The last light sits in the west. A cooler key and the station's own
  // practical lights pick out silhouettes against the Atlantic shelf cloud.
  Mn.dir.set(-.78,.22,-.35).normalize();
  Mn.color.setRGB(.63,.75,1); Mn.intensity=1.5;
  en.zenith.setRGB(.022,.048,.13); en.horizon.setRGB(.52,.245,.13);
  en.horizonAway.setRGB(.078,.13,.245); en.fog.setRGB(.10,.15,.24);
  // The native rain volume belongs to Chokepoint's own ground mesh. The
  // storm here ray-masks each falling drop against Isotope's layered rooms.
  for(const preset of Object.values(Pr))preset.rain=0;
  skySource.fragment=`precision highp float;
    varying vec3 vDir;uniform float uEnv,uIsotopeTime,uIsotopeFlash;
    ${Ug}
    ${Ng}
    // Smoothly blend adjacent slices of the native noise atlas. Sampling a
    // volume on the sky dome keeps distant cloud banks from converging to a
    // projected vanishing point near the horizon.
    float vapor(vec3 p){
      vec3 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec2 uv=cell.xy+cell.z*vec2(37.,71.)+f.xy+.5;
      return mix(texture2D(tNoise,uv/256.).r,texture2D(tNoise,(uv+vec2(37.,71.))/256.).r,f.z);
    }
    float bank(vec3 p){
      float mass=.48*vapor(p);p=p.yzx*2.04+vec3(13.,31.,7.);
      mass+=.27*vapor(p);p=p.zxy*2.10+vec3(4.,19.,11.);
      mass+=.16*vapor(p);p=p.yzx*2.17+3.;
      return mass+.09*vapor(p);
    }
    void main(){
      vec3 d=normalize(vDir);
      float h=max(d.y,0.), west=skyToSun(d), toward=pow(west,5.);
      vec3 hc=mix(uHorAway,uHor,toward);
      vec3 sky=mix(hc,uZen,smoothstep(-.015,.46,h));
      vec3 wind=vec3(-.019,.001,.008)*uIsotopeTime;
      vec3 p=d*vec3(4.2,6.3,4.5)+vec3(19.7,8.3,5.1)+wind;
      vec3 warp=vec3(vapor(p*.72),vapor(p*.65+16.),vapor(p*.58+37.));
      vec3 lobes=p+(warp-.5)*1.40;
      float mass=bank(lobes);
      float farMass=bank(lobes+vec3(uSunDir.x,.3,uSunDir.z)*.32);
      float rim=clamp(.49+(mass-farMass)*3.8,0.,1.);
      float thickness=smoothstep(.36,.73,mass);
      float deck=smoothstep(.014+.082*toward,.12+.14*toward,h+(warp.y-.5)*.20);
      float shape=smoothstep(.31,.58,mass+.07*warp.z)*deck;
      vec3 moonlit=mix(vec3(.113,.167,.285),vec3(.010,.022,.056),thickness);
      moonlit*=.61+.70*rim;
      moonlit+=vec3(.29,.123,.048)*toward*pow(rim,2.7)*exp(-3.1*h);
      float bright=max(dot(d,normalize(vec3(.46,.26,-.84))),0.);
      float sheet=uIsotopeFlash*pow(bright,3.)*(.6+1.6*mass*mass);
      moonlit+=vec3(.34,.51,.87)*sheet;
      sky=mix(sky,moonlit,shape*.97);
      // A broken lower layer drifts faster and reveals pauses in the high deck.
      vec3 low=d*vec3(8.,10.1,7.5)+wind*2.4+vec3(3.,18.5,33.);
      float scud=smoothstep(.50,.70,bank(low+(warp-.5)*1.75));
      sky=mix(sky,mix(vec3(.012,.024,.057),vec3(.12,.094,.10),toward),
        scud*smoothstep(.018,.18,h)*(.62-.22*sheet));
      float gap=pow(max(0.,dot(d,normalize(vec3(uSunDir.x,.022,uSunDir.z)))),16.);
      sky+=vec3(.17,.065,.018)*gap*exp(-h*13.)*(1.-shape);
      if(d.y<0.)sky=mix(sky,mix(vec3(.018,.035,.061),uHorAway*.53,uEnv),smoothstep(0.,.38,-d.y));
      gl_FragColor=vec4(max(sky,vec3(.0002)),1.);
    }`;
}

function isotopeGround(G) {
  const storm=G.backdrop.storm;
  return {stub:false,kind:'coastal-plant',wetnessAt:(x,z)=>storm.wetnessAt({x,y:.10,z}),
    isPuddle:()=>false,surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'concrete',
    update(){
      const wet=storm.wetnessAt(G.camera.position);
      G.render.post.wet=.15*wet;
      G.mats.uniforms.wet.value=.48*wet;
    }};
}

// Centre the tessellation where real silhouettes, fenders and surf meet. The
// relatively empty outer ring stretches to the far clip without extra meshes.
function isotopeWaveGrid(T) {
  const g=new T.PlaneGeometry(2,2,128,128);
  g.rotateX(-Math.PI/2);
  const a=g.attributes.position;
  function axis(n) {
    const x=Math.abs(n);
    return Math.sign(n)*(x<.78?x*245:191.1+Math.pow((x-.78)/.22,2)*2809);
  }
  for(let k=0;k<a.count;k++)a.setXYZ(k,axis(a.getX(k)),0,axis(a.getZ(k)));
  a.needsUpdate=true;g.computeBoundingSphere();
  return g;
}

function isotopeBackdrop(G) {
  const T=G.THREE,root=new T.Group();
  root.name='isotope-coast';G.scene.add(root);
  const harbor=buildIsotopeHarbor(G),storm=createIsotopeStorm(G,root);
  root.add(harbor.root);
  const sourceLights=(harbor.reflectionLights||[]).slice(0,8);
  const lamps=Array.from({length:8},(_,i)=>{
    const lamp=sourceLights[i];
    return lamp?new T.Vector4(...lamp.position,lamp.intensity??1):new T.Vector4(0,0,0,0);
  });
  const lampColors=Array.from({length:8},(_,i)=>new T.Vector3(...(sourceLights[i]?.color||[0,0,0])));
  const water=new T.MeshBasicMaterial({color:0xffffff,fog:false});
  water.customProgramCacheKey=()=>'isotope-night-swell';
  function contour(points,name) {
    const vec=v=>'vec2('+v.map(n=>n.toFixed(2)).join(',')+')';
    return points.map((p,i)=>name+'=min('+name+',isoSegment(p,'+vec(p)+','+vec(points[(i+1)%points.length])+'));').join('\n');
  }
  const coastSegments=contour(isotopeCoastCorners(),'shore');
  const hullSegments=contour(harbor.waterline,'hull');
  const wharfSegments=contour([[164,-10],[224,-10],[224,114],[164,114]],'wharf');
  const waves=`
    float seaHash(vec2 p){p=fract(p*vec2(.1031,.1379));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float seaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(seaHash(i),seaHash(i+vec2(1.,0.)),f.x),mix(seaHash(i+vec2(0.,1.)),seaHash(i+1.),f.x),f.y);}
    // Two crossing swell fields change phase and strength across the roadstead.
    // Carry their analytic slopes to the fragment shader with the displacement.
    vec3 swellBand(vec2 p,vec2 k,float phase,float amplitude){
      float a=dot(p,k)+phase;return vec3(sin(a),k*cos(a))*amplitude;
    }
    vec3 oceanSwell(vec2 p,float t){
      vec2 front=vec2(seaNoise(p*.027+vec2(-.012,.009)*t),seaNoise(p*.034+vec2(.014,-.006)*t+17.4));
      vec2 q=p+(front-.5)*16.;
      return swellBand(q,vec2(.118,.182),-.94*t,.18+.12*front.x)+
        swellBand(q,vec2(-.202,.119),-.76*t,.08+.10*front.y)+
        swellBand(p+front.yx*8.,vec2(.294,-.219),-1.11*t,.10-.06*front.x)+
        swellBand(p-front*7.,vec2(-.104,-.358),-.91*t,.04+.04*front.y);
    }`;
  water.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{isoPhase:storm.seaTime,isoFlash:storm.sheet,
      isoLights:{value:lamps},isoColors:{value:lampColors}});
    s.vertexShader='varying vec3 isoSea;uniform float isoPhase;\n'+waves+'\n'+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 xz=(modelMatrix*vec4(transformed,1.)).xz;
        transformed.y+=oceanSwell(xz,isoPhase).x*(1.-smoothstep(230.,425.,distance(xz,vec2(100.,42.))));
        isoSea=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=`varying vec3 isoSea;uniform float isoPhase,isoFlash;
      uniform vec4 isoLights[8];uniform vec3 isoColors[8];
      float isoSegment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));}
      `+waves+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=isoSea.xz;
      float dist=distance(cameraPosition,isoSea);
      vec3 swell=oceanSwell(p,isoPhase);
      float disturbance=seaNoise(p*.075+vec2(-.05,.021)*isoPhase);
      // Fade features narrower than a screen pixel, including grazing angles.
      float footprintM=max(length(dFdx(p)),length(dFdy(p)));
      // Resolve waves by their footprint. The overview uses a long lens and
      // can still resolve wind patches at the far side of the harbor.
      float rippleMask=(1.-smoothstep(.32,1.85,footprintM))*(1.-smoothstep(300.,680.,dist));
      float swellMask=(1.-smoothstep(1.7,9.,footprintM))*(1.-smoothstep(400.,800.,dist));
      vec2 rip=p+vec2(disturbance,seaNoise(p*.114+6.3))*4.7;
      vec2 scroll=vec2(.68,-.31)*isoPhase;
      float r1=seaNoise(rip*vec2(.78,.42)-scroll);
      vec2 oblique=mat2(.56,.83,-.83,.56)*rip;
      float r2=seaNoise(oblique*vec2(.72,1.24)+scroll.yx);
      float capillary=clamp(.55*r1+.45*r2,0.,1.);
      vec2 detail=vec2(r1-.5,r2-.5)*.21*rippleMask;
      vec3 nrm=normalize(vec3(-swell.y*swellMask-detail.x,1.,-swell.z*swellMask-detail.y));
      vec3 view=normalize(cameraPosition-isoSea);
      float fres=pow(1.-max(0.,dot(view,nrm)),2.4);
      vec2 bearing=normalize(p-cameraPosition.xz+vec2(.001));
      float west=pow(.5+.5*dot(bearing,normalize(vec2(-.78,-.35))),5.);
      vec3 horizon=mix(vec3(.078,.13,.245),vec3(.52,.245,.13),west);
      float chop=(.25*swell.x+.34*(disturbance-.5))*swellMask+(capillary-.5)*.31*rippleMask;
      vec3 sea=mix(vec3(.011,.028,.051),vec3(.042,.087,.132),.51+chop);
      sea=mix(sea,horizon*.65+.018,fres*.55);
      sea*=1.+(.46*disturbance+.54*capillary-.50)*.78*rippleMask;
      float shore=1000.;
      if(p.x>-15. && p.x<103. && p.y>-7. && p.y<109.){
        ${coastSegments}
        float band=shore-1.25-disturbance*1.57-sin(isoPhase*1.35+p.y*.21)*.51;
        float foam=(1.-smoothstep(.24,1.87,abs(band)))*(.22+.60*seaNoise(p*1.09));
        sea=mix(sea,vec3(.37,.50,.60),foam);
      }
      if(p.x>130. && p.x<239. && p.y>-26. && p.y<125.){
        float hull=1000.,wharf=1000.;
        ${hullSegments}
        ${wharfSegments}
        float contact=min(wharf,hull);
        float wash=.5+.5*sin(3.9*contact+3.3*disturbance+isoPhase*1.2);
        sea*=mix(.63,1.,smoothstep(0.,7.,contact));
        sea=mix(sea,vec3(.25,.38,.48),(1.-smoothstep(.20,1.8,contact))*wash*.45);
      }
      for(int k=0;k<8;k++){
        vec4 lamp=isoLights[k];
        float height=max(1.,lamp.y+13.3),viewer=max(1.,cameraPosition.y+13.3);
        vec2 toCam=cameraPosition.xz-lamp.xz;
        float run=max(1.,length(toCam));vec2 along=toCam/run;
        vec2 center=lamp.xz+toCam*height/(viewer+height);
        vec2 delta=p-center;
        float crosswind=dot(delta,vec2(-along.y,along.x))+(disturbance-.5)*2.4;
        float axial=dot(delta,along);
        float stretch=clamp(run*.135,3.,24.);
        float width=clamp(.016*run,.72,3.2)*(.74+.34*disturbance);
        float footprint=exp(-1.8*(crosswind*crosswind/(width*width)+axial*axial/(stretch*stretch)));
        float shimmer=seaNoise(vec2(dot(rip,along)*.81,crosswind*.57)+scroll*.85);
        float crestLight=.54*shimmer+.46*capillary;
        float facets=.08+smoothstep(.35,.79,crestLight)*(.62+.30*r2);
        sea+=isoColors[k]*clamp(lamp.w,0.,2.)*footprint*mix(.28,facets,rippleMask)*.54;
      }
      sea+=vec3(.085,.13,.23)*isoFlash*(.3+.9*fres)*(.65+.55*capillary);
      float grazingHaze=1.-smoothstep(.10,.53,view.y);
      diffuseColor.rgb=mix(sea,horizon*.76,smoothstep(150.,580.,dist)*(.45+.42*grazingHaze));
    `);
  };
  const sea=new T.Mesh(isotopeWaveGrid(T),water);
  sea.name='isotope-tidewater';sea.position.set(90,-13.3,50);root.add(sea);
  window.__isotopeHarbor=harbor;
  return {stub:false,root,harbor,storm,skyline:root,boat:null,crane:harbor.crane,ship:harbor.ship,gulls:null,
    update(dt){storm.update(dt);harbor.update(dt);}};
}

function isotopeLighting(G,root) {
  const T=G.THREE;
  G.scene.environmentIntensity*=.52;
  Object.assign(G.render.tune,{volSigma:.0015,volInteriorDustDensity:.30,volFarHaze:.22,
    aoRadius:.52,aoIntensity:1.03,aoStrength:.73,grain:.0025,ca:.0001,bloom:.095,
    vignette:.13,lookPower:1.08,lookSat:1.10,agxMix:.12,flare:0});
  root.add(new T.HemisphereLight(0xadbfda,0x696767,.73));
  const lamps=[];
  for(const [x,y,z,color,power,radius] of [
    [41,-1.0,31,0xd8e9eb,82,20],[52.5,-1.0,45.6,0xffd299,71,16],
    [65,-1.0,32.3,0xc2e2e7,90,20],[77,-1.05,32.3,0xffdeb0,47,13],
    [38,8.85,31,0xffd49c,251,24],[54,8.85,46,0xc8e1ef,215,24],
    [36,5.15,68,0xffddb3,102,19],[50,5.15,69,0xd5e8e8,115,20],
    [77,4.40,18,0xd9e9ee,105,16],
    [47,4.63,44.7,0xffc384,69,9],[45.9,-1.29,43.53,0x96eaff,44,8],
    [44.09,2.68,58,0xc7eaf1,16,6],
  ]){
    const lamp=new T.PointLight(color,power,radius,2);lamp.position.set(x,y,z);
    root.add(lamp);lamps.push(lamp);
  }
  return lamps.concat(isotopeYardFloodlights(G,root));
}

export { isotopeBackdrop, isotopeConfigure, isotopeGround, isotopeLighting };
