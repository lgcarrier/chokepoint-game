import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { Mn, Ng, Ug, en, skySource } from '../../../engine/world.js';
import { bastionChop, bastionMoorings } from '../../shared/bastion-sea.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';

// Fixed match hour, applied before the sky is captured for the steel surfaces.
function rig09Configure(){
  window.CZRig09Climate=basiliqueConfigure({sun(key,sky){
    key.dir.set(-.45,.58,.68).normalize();
    key.color.setHex(0xdce4ec);
    key.intensity=3.85;
    sky.zenith.setRGB(.185,.245,.308);
    sky.horizon.setRGB(.61,.721,.808);
    sky.horizonAway.setRGB(.423,.533,.618);
    sky.fog.setHex(0x9aa8b5);
  }});
  // Low, wind-sheared cloud banks. Look a little farther towards the key
  // through each bank to get the soft backlit edges of the thinner patches.
  const storm=window.CZRig09Climate.weather==='rainstorm';
  skySource.fragment=`// CHOKEPOINT_SKY — North Sea
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uTime,uBasiliqueSheet;
    ${Ug}
    ${Ng}
    void main(){
      vec3 d=normalize(vDir);
      float h=max(d.y,0.),sun=max(0.,dot(d,uSunDir));
      vec3 horizon=mix(uHorAway,uHor,pow(skyToSun(d),2.7));
      vec3 sky=mix(horizon,uZen,pow(smoothstep(0.,.89,h),.55));
      vec2 drift=vec2(-.012,.004)*uTime*${storm?'1.85':'1.'};
      vec2 uv=d.xz*vec2(1.32,1.78)/(.16+h)+vec2(9.6,13.1)+drift;
      float cloud=fbm5(uv);
      float scud=fbm3(uv*vec2(2.6,4.7)+drift+cloud*1.3);
      float depth=.76*cloud+.24*scud;
      float cover=smoothstep(${storm?'.13,.38':'.22,.49'},depth)*smoothstep(-.013,.095,d.y);
      float rim=clamp(.52+3.7*(cloud-fbm3(uv+uSunDir.xz*.23)),0.,1.);
      vec3 light=horizon*(.86+.36*rim);
      vec3 dense=uZen*(.43+.55*rim);
      vec3 vapor=mix(light,dense,smoothstep(${storm?'.24,.69':'.36,.74'},depth));
      sky=mix(sky,vapor,.96*cover);
      float scatter=pow(sun,11.)*.12+pow(sun,131.)*.46;
      float disk=smoothstep(.99990,.99996,sun);
      sky+=uSunCol*(1.-cover*.95)*(scatter+disk*2.3*(1.-uEnv));
      float sheet=pow(max(0.,dot(d,normalize(vec3(.68,.42,-.59)))),3.);
      sky+=vec3(.48,.65,.88)*uBasiliqueSheet*cover*sheet;
      sky=mix(sky,uHorAway*.52,smoothstep(.01,.55,-d.y));
      gl_FragColor=vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

function rig09Ground(G){return {...basiliqueGround(G),kind:'rig09'};}

// One quarter-metre chart replaces per-fragment loops over the platform.
// R is distance to a piling, G the deck overhang and B the projected shadow.
function rig09Waterline(T,layout,seaY){
  const size=512,span=128,origin=-14,rgba=new Uint8Array(4*size*size);
  const pixel=v=>Math.floor((v-origin)*size/span);
  const metre=i=>origin+(i+.5)*span/size;
  function stamp(x0,z0,x1,z1,reach,channel){
    const xMax=Math.min(size-1,pixel(x1+reach)),zMax=Math.min(size-1,pixel(z1+reach));
    for(let j=Math.max(0,pixel(z0-reach));j<=zMax;j++){
      const z=metre(j),dz=Math.max(z0-z,0,z-z1);
      for(let i=Math.max(0,pixel(x0-reach));i<=xMax;i++){
        const x=metre(i),dx=Math.max(x0-x,0,x-x1);
        const k=(i+j*size)*4+channel;
        rgba[k]=Math.max(rgba[k],Math.round(255*(1-Math.sqrt(dx*dx+dz*dz)/reach)));
      }
    }
  }
  for(const [x,z] of layout.legs)stamp(x,z,x,z,7,0);
  for(const {x0,z0,x1,z1,ya,yb} of layout.floors){
    const drop=(.5*(ya+yb)-seaY)/Math.max(.28,Mn.dir.y);
    const dx=Mn.dir.x*drop,dz=Mn.dir.z*drop;
    stamp(x0,z0,x1,z1,3.5,1);
    stamp(x0-dx,z0-dz,x1-dx,z1-dz,2.6,2);
  }
  const map=new T.DataTexture(rgba,size,size);
  map.name='rig09-piling-wash';
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,extent:new T.Vector2(origin,span)};
}

function rig09Backdrop(G){
  const T=G.THREE,climate=window.CZRig09Climate,storm=climate.weather==='rainstorm';
  const root=new T.Group(),seaY=-6,clock={value:0};
  root.name='rig09-offshore-backdrop';
  G.scene.add(root);
  // The Bastion lines and RIBs are authored as a pair 14 metres apart.
  // Translate their local quay to the two bollards on the south supply pier.
  const berth=new T.Group();
  berth.name='rig09-moorings';
  berth.position.set(1,-3.75,20.75);
  root.add(berth);
  const bands=[[.26,-.1,.245],[.13,.35,.125],[-.34,.44,.082],[.63,-.29,.065],
    [.83,.28,.047],[1.19,-.51,.034]]
    .map(([x,z,a])=>new T.Vector4(x,z,Math.sqrt(9.81*Math.hypot(x,z)),a*(storm?1.39:1)));
  const rock=bastionMoorings(T,berth,storm,seaY-berth.position.y,bands);
  rock(0);
  const chart=rig09Waterline(T,G.level.layout,seaY);
  // Keep a metre between vertices beside the platform. Stretch only the
  // outer band of the mesh, where detail fades into the sea horizon.
  const steps=G.quality?.name==='low'?112:176;
  const geo=new T.PlaneGeometry(2,2,steps,steps).rotateX(-Math.PI/2);
  const coords=geo.attributes.position;
  const stretch=v=>v*84+Math.sign(v)*Math.pow(Math.max(0,Math.abs(v)-.82)/.18,3)*970;
  for(let i=0;i<coords.count;i++)coords.setXYZ(i,stretch(coords.getX(i)),0,stretch(coords.getZ(i)));
  geo.computeBoundingSphere();
  const material=new T.ShaderMaterial({
    name:'rig09-north-sea',uniforms:{
      clock,bands:{value:bands},berth:{value:berth.position},storm:{value:Number(storm)},
      day:{value:climate.daylight},key:{value:Mn.dir},sunColor:{value:Mn.color},
      zenith:{value:en.zenith},sky:{value:en.horizonAway},horizon:{value:en.horizon},
      chopMap:{value:bastionChop(T)},shoreMap:{value:chart.map},extent:{value:chart.extent},
      sheet:G.render.sky.material.uniforms.uBasiliqueSheet
    },
    vertexShader:`
      uniform float clock;
      uniform vec4 bands[${bands.length}];
      uniform vec3 berth;
      varying vec3 vWorld,vWave;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        vWave=vec3(0.);
        // Match the phase and slope computed in the boats' local space.
        for(int i=0;i<${bands.length};i++){
          vec4 w=bands[i];
          float phase=dot(pos.xz-berth.xz,w.xy)-w.z*clock;
          vWave+=w.w*vec3(w.xy*cos(phase),sin(phase));
        }
        // Let the distant ocean use texture-filtered chop only. The sparse
        // horizon triangles cannot resolve metre-scale wave slopes.
        vWave*=1.-smoothstep(64.,84.,max(abs(position.x),abs(position.z)));
        pos.y+=vWave.z;
        vWorld=pos.xyz;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`
      uniform float clock,day,storm,sheet;
      uniform vec3 key,sunColor,sky,zenith,horizon;
      uniform vec2 extent;
      uniform sampler2D chopMap,shoreMap;
      varying vec3 vWorld,vWave;
      void main(){
        vec2 p=vWorld.xz;
        vec3 eye=cameraPosition-vWorld;
        float dist=length(eye);
        eye/=max(.01,dist);
        vec2 wind=vec2(.93,-.31)*clock*(1.+.55*storm);
        vec4 swell=texture2D(chopMap,(p-wind)*vec2(.044,.024));
        vec4 eddy=texture2D(chopMap,(p-wind*1.45)*vec2(.013,.019));
        vec2 trail=vec2(1.,-.32)*(.35+1.67*eddy.b)+vec2(.25,.94)*(swell.b-.5);
        vec2 shoreUV=(p-extent.x-trail*(.42+1.35*eddy.b))/extent.y;
        vec3 coast=texture2D(shoreMap,shoreUV).rgb;
        coast*=1.-smoothstep(.46,.5,max(abs(shoreUV.x-.5),abs(shoreUV.y-.5)));
        float piling=(1.-coast.r)*7.;
        float base=texture2D(shoreMap,(p-extent.x)/extent.y).r;
        // Three drifting scales, with streaks across the wind and a rotated
        // capillary layer. Each scale advects the finer pattern beneath it.
        vec2 warp=(swell.rg-.5)*.61;
        mat2 turn=mat2(.80,.60,-.60,.80);
        vec4 chop=texture2D(chopMap,turn*(p+warp-wind*.68)*vec2(.091,.065));
        vec4 fine=texture2D(chopMap,(p+warp*.27-wind*.39)*vec2(.31,.18));
        float local=1.-smoothstep(230.,410.,dist);
        vec2 slope=vWave.xy+local*(1.+.32*storm)*(
          .57*(swell.rg-.5)+.42*((chop.rg-.5)*turn)+.31*(fine.rg-.5)+.48*(eddy.rg-.5));
        vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float ripple=.54*swell.b+.31*chop.b+.15*fine.b;
        float crest=smoothstep(-.29,.45,vWave.z+.61*(ripple-.5));
        float toward=max(0.,dot(normalize(-eye.xz+vec2(.00001)),normalize(key.xz)));
        vec3 air=mix(sky,horizon,pow(toward,2.7));
        vec3 deep=mix(vec3(.003,.012,.026),mix(vec3(.012,.061,.074),vec3(.011,.042,.054),storm),day);
        vec3 water=deep*(.46+.85*crest+.72*(ripple-.5));
        vec3 reflection=mix(zenith,air,clamp(1.-reflect(-eye,n).y,0.,1.));
        water=mix(water,reflection,.027+.65*grazing);
        float spec=max(0.,dot(n,normalize(eye+key)));
        water+=sunColor*(.12+.65*day)*(1.-.81*storm)*(pow(spec,172.)+.15*pow(spec,32.));
        // Aerated water clings to each column and peels off in patches.
        float surge=.84*crest+2.27*swell.b+1.11*chop.b+.38*sin(clock*1.36+p.x*.51-p.y*.42);
        float broken=clamp(.04+.84*chop.a+.64*fine.a+.36*smoothstep(.51,.79,fine.b),0.,1.);
        float wake=1.-smoothstep(.26,1.34+surge+.75*storm,piling);
        float foam=broken*(wake*(.86+.57*swell.a)+1.46*smoothstep(.55,.89,base+.16*(ripple-.5)));
        float ridge=.49*crest+.79*swell.b+.55*chop.b+.42*fine.b+.68*slope.x-.12*eddy.b;
        foam+=smoothstep(1.56-.084*storm,1.79,ridge)*broken;
        vec2 delta=vec2(abs(p.x-51.)-7.,p.y-98.);
        float hull=length(vec2(max(abs(delta.x)-1.5,0.),delta.y))-.98;
        foam=foam*smoothstep(.03,.5,hull)+.28*broken*(1.-smoothstep(.01,.38,abs(hull)));
        water=mix(water,mix(sky*.7,vec3(.75,.82,.83),day),clamp(foam,0.,.95));
        water*=(1.-.52*coast.g)*(1.-.32*coast.b*day*(1.-.64*storm))*(.39+.61*smoothstep(-.18,.60,hull));
        water+=vec3(.19,.25,.34)*sheet*(.25+grazing)*(.67+.57*ripple);
        water=mix(water,air,smoothstep(119.,529.-190.*storm,dist));
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const sea=new T.Mesh(geo,material);
  sea.name=material.name;
  sea.position.set(50,seaY,50);
  root.add(sea);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,
    update(dt){
      if(Number.isFinite(dt)&&dt>0){
        clock.value+=Math.min(.25,dt);
        rock(clock.value);
      }
    }};
}

function createRig09Weather(G,root,layout,art){
  const T=G.THREE,climate=window.CZRig09Climate,storm=climate.weather==='rainstorm';
  const decks=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  const cover=isotopeRainCover(T,{boxes:layout.boxes,rainFaces:decks.concat(layout.rainFaces),ramps:[],glass:[]},
    {size:448,origin:-6,span:112,bottom:-7,range:32});
  // Place the motor sound just over the housing so its own collision box
  // doesn't low-pass the source from every listening position.
  function motor(kind,floor){
    const {position:[x,y,z],size}=layout.props.find(p=>{
      const [x,y,z]=p.position;
      return p.kind===kind&&layout.at(x,z,y).id===floor;
    });
    return [x,y+size[1]+.08,z];
  }
  const ambience=[
    {id:'maritime-wind',synth:storm?'alpine_blizzard':'wind',diffuse:true,position:[50,10,50],range:148,gain:storm?.096:.122},
    {id:'west-surf',synth:'sea',position:[9,-5,52],range:62,gain:.17},
    {id:'east-surf',synth:'sea',position:[91,-5,40],range:59,gain:.155},
    {id:'dock-surf',synth:'sea',position:[51,-5,98],range:39,gain:.21},
    {id:'generator',synth:'hum',position:motor('generator','process'),range:33,gain:.125,eqProfile:'stone_vault'},
    {id:'manifold',synth:'pipe',position:motor('pump','manifold'),range:29,gain:.09,eqProfile:'stone_vault'},
    {id:'gallery-pump',synth:'fan',position:motor('pump','pump'),range:26,gain:.08,eqProfile:'stone_vault'},
    {id:'derrick-tension',synth:'rope_creak',position:[20,13,30],range:31,gain:.14,triggered:true,interval:14.3}
  ];
  const fixtures={beaconSites:[],lampSites:art.lampSites.map(site=>({color:0xffebcb,...site}))};
  const weather=createBasiliqueWeather(G,root,layout,fixtures,{id:'rig09',climate,cover,ambience,
    fog:[55,190],particles:()=>null,gain(id,base,inside){
      if(id.endsWith('-surf'))return base*(storm?1.26:1)*(inside?.28:1);
      if(id==='generator'||id==='manifold'||id==='gallery-pump')return base*(inside?1:.22);
      return base*(inside?.30:1);
    }});
  for(const l of weather.lights){
    l.name=l.name.replace('basilique-lantern','rig09-worklight');
    l.distance=12;
  }
  // Preserve the blue edge of the open sea beyond the warm work lights.
  if(climate.daylight<1)root.add(new T.HemisphereLight(0xc7dcff,0x7b96b7,.52*(1-climate.daylight)));
  return weather;
}

export { createRig09Weather, rig09Backdrop, rig09Configure, rig09Ground };
