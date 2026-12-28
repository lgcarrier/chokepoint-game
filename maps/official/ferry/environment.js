import { Mn, en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { bankProjection, ferryBanks } from './river-banks.js';
import { hull } from './layout.js';

const waterline=-2.3;
let climate;

// The renderer captures the sky for all the ship's metalwork before it loads
// the level. Apply the hour to the same cool maritime sky the river reflects.
export function ferryConfigure(){
  climate=basiliqueConfigure({snowfall:true,sun(key,sky){
    key.dir.set(-.58,.44,.69).normalize();
    key.color.setHex(0xffe5c9);
    key.intensity=3.8;
    sky.zenith.setRGB(.111,.237,.404);
    sky.horizon.setRGB(.96,.79,.636);
    sky.horizonAway.setRGB(.399,.536,.626);
    sky.fog.setHex(0xa4b2be);
  }});
  return climate;
}

export function ferryGround(G){
  return {...basiliqueGround(G),kind:'ferry'};
}

// Signed distance from the ship's plan in metres. The negative half keeps
// water out of the engine room. The positive half guides the foam and the
// dark strip of water under the gunwale, including the rounded bow.
function hullChart(T){
  const w=512,h=256,reach=8,data=new Uint8Array(w*h).fill(255);
  const edges=hull.map(([x,z],i)=>{
    const [X,Z]=hull[(i+1)%hull.length];
    return {x,z,X,Z,dx:X-x,dz:Z-z};
  });
  const pixel=v=>Math.floor((v+8)*4);
  const metres=i=>(i+.5)/4-8;
  for(const {x,z,X,Z,dx,dz} of edges){
    const norm=dx*dx+dz*dz;
    if(!norm)continue;
    const i0=Math.max(0,pixel(Math.min(x,X)-reach)),i1=Math.min(w-1,pixel(Math.max(x,X)+reach));
    const j0=Math.max(0,pixel(Math.min(z,Z)-reach)),j1=Math.min(h-1,pixel(Math.max(z,Z)+reach));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=metres(i)-x,b=metres(j)-z;
      const t=Math.min(1,Math.max(0,(a*dx+b*dz)/norm));
      const d=Math.sqrt((a-t*dx)**2+(b-t*dz)**2);
      data[i+w*j]=Math.min(data[i+w*j],Math.round(255*d/reach));
    }
  }
  for(let j=0;j<h;j++){
    const row=metres(j);
    const crossings=edges.filter(e=>(e.z>row)!==(e.Z>row))
      .map(e=>e.x+(row-e.z)*e.dx/e.dz).sort((a,b)=>a-b);
    let k=0;
    for(let i=0;i<w;i++){
      while(metres(i)>crossings[k])k++;
      data[i+w*j]=Math.round(127.5+(k%2?-.5:.5)*data[i+w*j]);
    }
  }
  const chart=new T.DataTexture(data,w,h,T.RedFormat);
  chart.name='ferry-waterline';
  chart.minFilter=chart.magFilter=T.LinearFilter;
  chart.needsUpdate=true;
  return chart;
}

// The ship moves towards +X. Keep the hull and gameplay coordinates fixed,
// move the wave field aft and feed two expanding propeller trails at the stern.
export function ferryBackdrop(G){
  const T=G.THREE,root=new T.Group(),clock={value:0};
  const storm=['rainstorm','snowstorm'].includes(climate.weather);
  const uniforms={
    clock,day:{value:climate.daylight},storm:{value:Number(storm)},
    sheet:G.render.sky.material.uniforms.uBasiliqueSheet,
    key:{value:Mn.dir},sun:{value:Mn.color},
    sky:{value:en.horizonAway},horizon:{value:en.horizon},zenith:{value:en.zenith},
    chop:{value:bastionChop(T)},chart:{value:hullChart(T)}
  };
  const skyline=ferryBanks(T,uniforms,waterline,climate.winter);
  // Sub-metre sampling beside the bow, increasingly long triangles offshore.
  const low=G.quality.name==='low',geo=new T.PlaneGeometry(2,2,low?112:188,low?72:112);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  const stretch=(t,r)=>t*r+Math.sign(t)*970*Math.pow(Math.max(0,Math.abs(t)-.8)*5,3);
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,stretch(pos.getX(i),91),0,stretch(pos.getZ(i),54));
  geo.computeBoundingSphere();
  const mat=new T.ShaderMaterial({name:'ferry-st-lawrence',uniforms,
    vertexShader:`
      uniform float clock,storm;
      varying vec3 point,waves;
      void band(vec2 p,vec2 k,float h){
        float phase=dot(k,p)-clock*sqrt(9.81*length(k));
        waves+=h*vec3(k*cos(phase),sin(phase));
      }
      void main(){
        vec2 p=position.xz+vec2(3.2*clock,0.);
        waves=vec3(0.);
        band(p,vec2(.28,-.16),.147);
        band(p,vec2(.19,.45),.080);
        band(p,vec2(-.51,.26),.049);
        band(p,vec2(.62,-.48),.034);
        band(p,vec2(.89,.31),.025);
        float edge=max(abs(position.x)/91.,abs(position.z)/54.);
        waves*=(1.+.41*storm)*(1.-smoothstep(.68,.93,edge));
        point=(modelMatrix*vec4(position,1.)).xyz;
        point.y+=waves.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform float clock,storm,day,sheet;
      uniform vec3 key,sun,sky,horizon,zenith;
      uniform sampler2D chart,chop,shore;
      varying vec3 point,waves;
      ${bankProjection}

      // Project the view across the wave surface onto each bank and the
      // channel light. Wind fragments their images into narrow dark streaks
      // and amber glints without paying for another full scene render.
      vec3 bankLight(vec3 eye,vec2 p,vec2 slope,vec3 air){
        float side=sign(p.y-24.);
        float across=max(.06,-side*eye.z);
        vec2 v=vec2(-eye.x,eye.y)/across;
        vec2 bank=vec2(p.x,0.)+v*(quay-abs(p.y-24.));
        vec2 local=vec2(bank.x-55.+riverMile(clock),bank.y);
        vec4 profile=texture2D(shore,vec2((local.x+slope.x*72.)/period,.5));
        vec2 coast=mix(profile.rg,profile.ba,step(0.,side));
        float lit=(1.-smoothstep(.15,.95,day));
        float height=local.y+slope.y*128.;
        float reflection=1.-smoothstep(coast.x*63.-6.,coast.x*63.+6.,height);
        float light=lit*coast.y*(1.-smoothstep(2.,21.,height));
        float water=abs(p.y-24.);
        vec3 reflected=(-air*.50*reflection+vec3(1.56,.65,.18)*light)*
          visibility(bank.x)*(1.-smoothstep(quay-8.,quay,water));
        vec2 image=vec2(p.x,0.)+v*(beacon.y-water);
        vec2 delta=vec2(image.x-55.+riverMile(clock)-beacon.x,image.y);
        delta.x-=period*floor(delta.x/period+.5);
        float span=abs(delta.x+22.*slope.x);
        float tower=(1.-smoothstep(1.,4.6,span))*(1.-smoothstep(20.,31.,delta.y+69.*slope.y));
        float flash=1.-smoothstep(1.,13.,abs(delta.y-27.+99.*slope.y));
        reflected+=step(0.,side)*visibility(image.x)*(1.-smoothstep(114.,beacon.y,water))*
          tower*(.18*air+lit*flash*vec3(4.5,2.7,.84));
        return reflected*(1.-.81*storm)*smoothstep(.06,.26,across);
      }

      void main(){
        vec2 p=point.xz;
        float hull=16.*texture2D(chart,(p+8.)/vec2(128.,64.)).r-8.;
        if(hull<-.4)discard;
        vec3 eye=cameraPosition-point;
        float d=length(eye);
        eye/=max(.001,d);
        // Different flow rates and directions keep capillaries independent
        // of the larger crossing swells. The same texture holds foam cells.
        vec2 flow=vec2(3.2,.29)*clock;
        vec4 swell=texture2D(chop,(p+flow)*vec2(.025,.018));
        vec2 warp=.49*(swell.rg-.5);
        mat2 turn=mat2(.8,.6,-.6,.8);
        vec4 ripples=texture2D(chop,turn*(p+warp+flow*1.13)*vec2(.071,.044));
        vec4 grain=texture2D(chop,(p+.4*warp+flow*.85)*vec2(.24,.19));
        float fleck=dot(vec3(.55,.31,.14),vec3(swell.b,ripples.b,grain.b));
        vec2 slope=waves.xy+(.84+.38*storm)*(1.-smoothstep(145.,375.,d))*
          (.70*(swell.rg-.5)+.50*((ripples.rg-.5)*turn)+.36*(grain.rg-.5));
        vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
        float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float toward=.5+.5*dot(normalize(-eye.xz+.00001),normalize(key.xz));
        vec3 air=mix(sky,horizon,pow(max(toward,0.),2.7));
        vec3 deep=mix(vec3(.003,.012,.021),vec3(.021,.073,.082),day);
        vec3 reflection=mix(zenith,air,clamp(1.-reflect(-eye,n).y,0.,1.));
        reflection+=bankLight(eye,p,slope,air);
        vec3 water=mix(deep*(.58+.85*fleck+.54*waves.z),reflection,.047+.68*fresnel);
        float light=max(0.,dot(n,normalize(eye+key)));
        water+=sun*(.085+.83*day)*(1.-.84*storm)*(pow(light,196.)+.093*pow(light,25.));

        float side=abs(p.y-24.);
        float aft=max(0.,-p.x);
        float crest=waves.z+.72*fleck+.30*slope.x;
        float wash=1.-smoothstep(.36,1.6+3.3*fleck+.7*storm,hull);
        float wake=abs(side-6.-.064*aft+4.5*(swell.b-.5));
        float screws=(1.-smoothstep(1.,5.+.22*aft,wake))*(1.-smoothstep(0.,4.,p.x));
        // The bow pressure wave spreads out from the shoulders. The
        // propellers and transom feed separate turbulent trails astern.
        float wave=abs(side-15.-.26*aft+2.1*(ripples.b-.5));
        float drag=(1.-smoothstep(0.,3.+.13*aft,wave))*(1.-smoothstep(0.,15.,p.x));
        float shoulder=max(0.,102.-p.x);
        float crestLine=side-15.-.26*shoulder+3.5*(swell.b-.5)+1.4*(ripples.b-.5);
        float bow=(1.-smoothstep(0.,1.7+shoulder*.10,abs(crestLine)))*
          (1.-smoothstep(1.,108.,shoulder))*smoothstep(0.,5.,shoulder);
        float turb=smoothstep(.26,.77,swell.b+.24*(grain.b-.5));
        float froth=clamp(.81*screws+.44*drag+.62*bow,0.,1.);
        water=mix(water,water*.62+vec3(.065,.244,.223)*(.08+.92*day),
          froth*(.28+.72*turb)*(1.-smoothstep(6.,142.,aft)));
        float bubbles=.81*ripples.a+.54*grain.a+.32*swell.a+.21*smoothstep(.49,.72,grain.b);
        float foam=(1.06*wash+froth*(.93+.65*turb))*bubbles;
        foam+=.41*(1.-smoothstep(.1,1.3,hull))+.28*froth*turb;
        foam*=1.-smoothstep(6.,148.,aft);
        foam+=smoothstep(.69-.07*storm,1.12,crest)*bubbles;
        foam*=.32+1.2*fleck;
        water=mix(water,mix(sky*.77,vec3(.71,.807,.82),day),clamp(foam,0.,.98));
        water*=.54+.46*smoothstep(-.13,2.6,hull);
        water+=vec3(.19,.25,.34)*sheet*(.25+fresnel)*(.6+.63*fleck);
        vec2 trawler=vec2(p.x-55.+riverMile(clock)+31.,p.y-24.+126.);
        trawler.x-=period*floor(trawler.x/period+.5);
        float mooring=length(vec2(max(0.,abs(trawler.x)-7.),trawler.y));
        water*=.51+.49*smoothstep(2.,7.8,mooring+1.22*(fleck-.5));
        water=mix(water,air,smoothstep(135.-74.*storm,545.-273.*storm,d));
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const river=new T.Mesh(geo,mat);
  river.position.set(55,waterline,24);
  river.name=mat.name;
  root.name='ferry-backdrop';
  root.add(river,skyline);
  G.scene.add(root);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {root,skyline,stub:false,boat:null,ship:null,crane:null,gulls:null,
    update(dt){if(Number.isFinite(dt)&&dt>0&&!reduced)clock.value+=Math.min(.25,dt);}};
}

// Accumulation and actual falling snow see the same overhead steel. Let tyres
// clear two tracks over the stern apron and footsteps wear down A Long.
const snowSurface={id:'ferry',accumulation:`
  float roof=uSnowBounds.z+texture2D(uSnowRoof,snowUv).r*uSnowBounds.w;
  float exposed=smoothstep(-.30,-.11,snowPoint.y-roof);
  float tyre=abs(abs(snowPoint.z-35.+.3*sin(snowPoint.x*.19))-.92);
  float tracks=(1.-smoothstep(.1,.35,tyre))*(1.-smoothstep(19.,30.,snowPoint.x));
  float foot=abs(snowPoint.z-9.+.28*sin(snowPoint.x*.5));
  float path=(1.-smoothstep(.4,1.3,foot))*(1.-smoothstep(3.9,4.4,snowPoint.y));
  float buildUp=fleck+uSnowDepth-.16-.38*tracks-.28*path;
`};

export function createFerryWeather(G,root,layout,art){
  const T=G.THREE,storm=climate.weather==='rainstorm',squall=climate.weather==='snowstorm';
  const cover=isotopeRainCover(T,{boxes:[...layout.boxes,...layout.slabs],glass:[],ramps:[],
    rainFaces:layout.ramps.map(r=>r.top)}, {size:512,origin:-8,span:128,bottom:-6,range:32});
  const fixtures={beaconSites:[],lampSites:art.lampSites.map(s=>({color:0xffebcb,power:1.2,...s}))};
  function above(id){
    const {x,y,z,h}=layout.props.find(p=>p.id===id);
    return [x,y+h+.08,z];
  }
  const ambience=[
    {id:'maritime-wind',synth:storm||squall?'alpine_blizzard':'wind',diffuse:true,
      position:[55,8,24],range:148,gain:squall?.19:storm?.117:.095},
    {id:'propeller-wash',synth:'sea',position:[-4,waterline,24],range:43,gain:.21},
    {id:'bow-wave',synth:'sea',position:[110,waterline,24],range:49,gain:.17},
    {id:'port-wake',synth:'sea',position:[48,waterline,4],range:45,gain:.135},
    {id:'starboard-wake',synth:'sea',position:[51,waterline,44],range:48,gain:.145},
    {id:'diesel',synth:'pipe',position:above('diesel-0'),range:44,gain:.15,eqProfile:'stone_vault'},
    {id:'alternator',synth:'hum',position:above('diesel-2'),range:26,gain:.105,eqProfile:'stone_vault'},
    {id:'extraction',synth:'fan',position:[73,2.9,28],range:23,gain:.072,eqProfile:'stone_vault'},
    {id:'bulkhead',synth:'ice_groan',position:[43,.6,33],range:29,gain:.13,triggered:true,interval:19.6},
    {id:'rigging',synth:'rope_creak',position:[84,10,17],range:30,gain:.14,triggered:true,interval:14.1}
  ];
  const weather=createBasiliqueWeather(G,root,layout,fixtures,{id:'ferry',climate,cover,ambience,
    fog:[75,230],snowSurface,particles:()=>null,gain(id,base,inside){
      if(id==='diesel'||id==='alternator')return base*(G.camera.position.y<0?1:inside?.34:.12);
      if(id==='extraction'||id==='bulkhead')return base*(inside?1:.21);
      return base*(inside?.24:storm||squall?1.25:1);
    }});
  for(const light of weather.lights){
    light.name=light.name.replace('basilique-lantern','ferry-worklight');
    light.distance=11;
  }
  if(climate.daylight<1)root.add(new T.HemisphereLight(0xc7dcff,0x7b96b7,.51*(1-climate.daylight)));
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const update=weather.update;
  weather.update=dt=>{
    update(dt);
    if(!reduced&&dt>0)art.signals.value+=Math.min(dt,.25)*(storm||squall?1.65:1);
  };
  return weather;
}
