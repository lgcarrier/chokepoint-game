import { Mn, en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { riverboat, tug } from './riverboat.js';

// One surface around the four sides of the quay. Leave an actual hole
// under the complex so water can never intersect the underground garage.
function river(T,root,climate,quay) {
  const [x,z,X,Z]=quay,vertices=[],faces=[];
  for(const [a,b,A,B] of [[-300,-300,400,z],[-300,Z,400,400],[-300,z,x,Z],[X,z,400,Z]]){
    const i=vertices.length/3;
    vertices.push(a,-2.6,b,a,-2.6,B,A,-2.6,B,A,-2.6,b);
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  const time={value:0},day=climate.daylight;
  const rough=['rainstorm','snowstorm'].includes(climate.weather);
  const chop=bastionChop(T);
  const material=new T.MeshBasicMaterial({name:'beton-river'});
  material.customProgramCacheKey=()=>'beton-river-tug';
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{
      current:time,chop:{value:chop},sun:{value:Mn.dir},sunTint:{value:Mn.color},mooring:{value:new T.Vector3(...tug)},
      zenith:{value:en.zenith},horizon:{value:en.horizonAway},bank:{value:new T.Vector4(...quay)},
      day:{value:day},storm:{value:Number(rough)}
    });
    s.vertexShader='varying vec3 riverP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nriverP=position;');
    s.fragmentShader=`
      uniform sampler2D chop;
      uniform vec3 sun,sunTint,zenith,horizon,mooring;
      uniform vec4 bank;
      uniform float current,day,storm;
      varying vec3 riverP;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=riverP.xz;
      float quay=length(max(vec2(0.),max(bank.xy-p,p-bank.zw)));
      vec3 eye=normalize(cameraPosition-riverP);
      vec2 flow=vec2(.71,.12)*current*(1.+.34*storm);
      vec4 swell=texture2D(chop,(p-flow)*vec2(.023,.043));
      vec2 curl=p+.28*(swell.rg-.5);
      vec4 wave=texture2D(chop,mat2(.92,.39,-.39,.92)*(curl-flow*.74)*vec2(.12,.23));
      vec4 tiny=texture2D(chop,(curl-flow*.48)*vec2(.23,.54));
      vec2 slope=((swell.rg-.5)*.16+(wave.rg-.5)*.21+(tiny.rg-.5)*.14)*(.56+.56*storm);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 r=reflect(-eye,n);
      vec3 sky=mix(horizon,zenith,smoothstep(0.,.9,r.y));
      float hill=.065+.018*sin(48.*r.x)+.007*sin(43.*r.z);
      float ambient=.16+.84*day;
      float skyline=hill+.48*(1.-smoothstep(1.,13.,quay));
      vec3 reflected=mix(ambient*vec3(.052,.089,.088),sky,smoothstep(skyline-.03,skyline+.08,r.y));
      // Intersect the reflected ray with the hull and distant bridge
      // elevations. Use the same ripple normal as the sky reflection.
      if(r.z>.14 && p.y>96.){
        vec2 span=riverP.xy+r.xy*((172.-p.y)/r.z);
        float pier=min(abs(span.x-2.),abs(span.x-98.));
        float steel=max(1.-smoothstep(.85,1.84,abs(span.y-12.6)),
          (1.-smoothstep(1.,2.,pier))*step(span.y,12.6));
        reflected=mix(reflected,vec3(.075,.093,.097)*ambient,steel*.64);
        vec2 boat=riverP.xy-mooring.xy+r.xy*((mooring.z-3.-p.y)/r.z);
        float hull=(1.-smoothstep(9.,10.,abs(boat.x)))*step(0.,boat.y)*(1.-smoothstep(1.7,2.35,boat.y));
        float cabin=(1.-smoothstep(2.6,3.1,abs(boat.x+2.5)))*step(1.95,boat.y)*(1.-smoothstep(5.,7.,boat.y));
        reflected=mix(reflected,vec3(.018,.024,.027)*ambient,hull);
        reflected=mix(reflected,vec3(.66,.58,.47)*ambient,cabin*.8);
      }
      float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      vec3 base=ambient*vec3(.041,.089,.108)*(.48+.67*swell.b+.31*wave.b);
      vec3 color=mix(base,reflected,.05+.74*grazing);
      vec2 keel=max(abs(p-mooring.xz)-vec2(8.8,2.4),vec2(0.));
      color*=.32+.68*smoothstep(.1,3.,length(keel));
      float highlight=max(0.,dot(n,normalize(sun+eye)));
      color+=sunTint*(.14+1.85*day)*(1.-.79*storm)*(pow(highlight,520.)+.087*pow(highlight,55.));
      color*=.49+.51*smoothstep(.04,3.3,quay);
      float foam=(1.-smoothstep(.04,.35+.39*swell.b+.31*storm,quay))*(.21*wave.a+.38*tiny.a);
      diffuseColor.rgb=color+foam*ambient;
    `);
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name='beton-saint-laurent';root.add(mesh);
  return dt=>{if(Number.isFinite(dt))time.value+=dt;};
}

// Riverbank poplars, broad maples, low boxwood and a trailing Virginia
// creeper share one cutout atlas. Render the sprays in back-to-front layers
// here, then use depth-tested crossed sections in the world.
function planting(T,k,mesh,winter) {
  let seed=108;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=512;
  const c=canvas.getContext('2d');
  function stem(x,y,X,Y,w){
    c.lineWidth=w;c.strokeStyle='#504438';
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function leaves(x,y,w,h,l,n) {
    for(let i=0;i<n;i++){
      const a=rnd()*6.28,t=Math.sqrt(rnd()),u=Math.cos(a)*t,v=Math.sin(a)*t;
      const f=l*(.87-.27*v+rnd()*.31);
      c.fillStyle=winter?'rgb('+[167,179,185].map(v=>Math.round(v*f)).join(',')+')':
        'rgb('+[110,135,66].map(v=>Math.round(v*f)).join(',')+')';
      const size=2+3.6*rnd();
      c.beginPath();c.ellipse(x+w*u,y+h*v,size*.69,size,a,0,6.29);c.fill();
    }
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(512*i,0);
    c.beginPath();c.rect(2,3,508,509);c.clip();
    if(i<=1){
      stem(256,512,252,305,17);stem(252,307,264,78,9);
      for(let j=0;j<86;j++){
        const a=j*2.4,t=(j+.5)/86;
        const y=347-282*t+rnd()*20,x=256+Math.cos(a)*Math.sin(.79+2.23*t)*(110+90*rnd());
        stem(255,y+57,x,y,.7+rnd()*2.2);
        for(const s of [-1,1]){
          const u=x+s*rnd()*26,v=y-31*rnd();
          stem(x,y,u,v,1.8);
          if(!winter)leaves(u,v,27+rnd()*23,19+rnd()*20,.41+.32*t+.25*rnd()+i*.075,135);
        }
      }
    }else if(i===2){
      for(let j=0;j<167;j++){
        const X=rnd()*466+23,h=Math.sin(Math.PI*X/512),t=j/167;
        leaves(X,490-t*(315+130*h),32,38,.31+.48*t+rnd()*.18,137);
      }
    }else{
      for(let j=0;j<38;j++){
        const x=17+475*rnd(),h=Math.pow(Math.sin(Math.PI*x/512),2);
        const n=Math.floor((4+13*h)*(.31+.69*rnd()));
        for(let d=n;d>=0;d--)leaves(x+Math.sin(d*.8+j)*18,d*29+5,13+15*(1-d/n),27,.41+.26*(1-d/n)+.26*rnd(),37);
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.name='beton-gardens';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const canopy=new T.MeshLambertMaterial({name:'beton-canopy',map,vertexColors:true,side:T.DoubleSide,alphaTest:.33});
  // The two faces of each leaf spray receive a common skylight component.
  // A planar side normal otherwise puts a dark fold down the whole crown.
  canopy.customProgramCacheKey=()=>'beton-bank-foliage';
  canopy.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(.32*normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
    `);
  };
  function spray(tile,x,y,z,dx,dz,h,s=1,reach=0,clip=0,rootV=.001) {
    const u=(tile+.004+clip)/4,U=(tile+.996)/4;
    const a=x-dz*reach,b=z+dx*reach;
    mesh.face(canopy,[[x-dx,y,z-dz],[x+dx,y,z+dz],[a+dx,y+h,b+dz],[a-dx,y+h,b-dz]],
      [-dz,.14,dx],s,[[u,rootV],[U,rootV],[U,.999],[u,.999]]);
  }
  function tree(x,y,z,h) {
    const width=h*(.26+.17*rnd()),s=.93+.67*rnd();
    if(x>4&&x<96&&z>0&&z<96){
      // Three-dimensional, staggered sprays around a tapered trunk on the
      // near banks. The larger riverfront stands keep the cheaper cards.
      mesh.lathe(k.trim,x,y,z,[[0,h*.022],[h*.36,h*.014],[h*.72,h*.004]],6);
      for(let i=0;i<10;i++){
        const a=x+z+i*2.4,t=i/10,r=width*(.49-.32*t);
        const X=x+r*Math.sin(a),Z=z+r*Math.cos(a),Y=y+h*(.24+t*.45);
        const w=width*(.56-.26*t),H=h*(.43-.09*t);
        // These branches replace the lower trunk painted on the distant
        // trees. Start each fan at the fork, just below the first twigs.
        const fork=Y+H*.17;
        mesh.beam(k.trim,[x,Y-h*.065,z],[X,fork,Z],h*(.007-.004*t));
        for(const b of [a+.34,a+1.87])
          spray(i%2,X,fork,Z,w*Math.cos(b),w*Math.sin(b),H*.83,s*(.72+.34*t),.15,0,.17);
      }
      return;
    }
    for(let j=0;j<3;j++){
      const a=x-z+j*Math.PI/3;
      spray(j%2,x,y,z,width*Math.cos(a),width*Math.sin(a),h*(1-.027*j),s);
    }
  }
  function bush(x,y,z,r,h) {
    for(let j=0;j<4;j++){
      const a=x+z+j*1.39;
      spray(2,x,y,z,r*Math.cos(a),r*Math.sin(a),h*(1-.077*j),.92+rnd()*.28,.44);
    }
  }
  function vines(x,y,z,dx,dz,h,overhang=0) {
    if(winter)return;
    const length=Math.hypot(dx,dz),nudge=overhang/length;
    const variety=.5+.5*Math.sin(x*4.5+y*3.71+z*1.3);
    const drop=h*(.51+.49*variety);
    spray(3,x-dz*nudge,y-drop,z+dx*nudge,dx,dz,drop+.11,1.18,-.025-nudge,.35*variety);
  }
  return {tree,bush,vines};
}

// Southern horizon. The high steel span and its stepped towers visually
// anchor the far bank without putting a false walkway near the playable edge.
function span(k,{box,beam}) {
  const z=172;
  box(k.dark,-154,11.8,z,251,12.72,z+8);
  box(k.pale,-154,12.73,z,251,13.43,z+8);
  for(const x of [-124,-82,-40,2,98,140,182,224]){
    box(k.trim,x-2,-3,z,x+2,-.35,z+8);
    box(k.concrete,x-1.24,-.35,z+.76,x+1.24,10.95,z+7.24);
    box(k.concrete,x-1.91,10.95,z-.27,x+1.91,11.8,z+8.27);
  }
  // Two cantilever arms rise above the channel piers and meet at a
  // suspended centre section. The bridge tapers into its shore approaches.
  for(const b of [z,z+8]){
    const crown=x=>13.3+Math.max(0,1-Math.abs(Math.abs(x-50)-48)/48)**1.34*16.4+
      6*Math.min(1,Math.max(0,(96-Math.abs(x-50))/48));
    for(let x=-46;x<146;x+=4){
      const y=crown(x),Y=crown(x+4);
      beam(k.iron,[x,y,b],[x+4,Y,b],.41);
      beam(k.iron,[x,13,b],[x,y,b],.18);
      beam(k.iron,[(x-2)%8?x:x+4,13,b],(x-2)%8?[x+4,Y,b]:[x,y,b],.19);
      if((x-2)%12===0)beam(k.iron,[x,y,z],[x,y,z+8],.25);
    }
    for(const x of [2,98])box(k.lamp,x-.36,crown(x),b-.36,x+.36,crown(x)+.6,b+.36);
  }
}

export function horizon(T,root,k,mesh,climate,random) {
  const {box}=mesh;
  const gardens=planting(T,k,mesh,climate.winter);
  const quay=[-8,-12,108,97];
  const [x,z,X,Z]=quay;
  // The central mass stays below the lowest parking slab. Perimeter fills
  // terminate at the quay and leave the respective stair and garage cuts open.
  box(k.trim,x,-5,z,X,-4.3,Z);
  for(const [a,b,A,B] of [[x,z,4,96],[96,z,X,96],[4,z,96,0],[x,96,X,Z]]){
    box(k.concrete,a,-4.3,b,A,-.02,B,{top:k.paving});
  }
  for(const [a,b,A,B] of [[x,96.7,X,Z],[x,z,X,z+.3],[x,z+.3,x+.3,96.7],[X-.3,z+.3,X,96.7]]){
    box(k.dark,a-.08,-2.8,b-.08,A+.08,-2.23,B+.08);
    box(k.pale,a-.06,-.32,b-.06,A+.06,0,B+.06);
  }
  for(const s of [1,-1]){
    const a=s===1?105:-4;
    for(let i=0;i<21;i++)gardens.tree(a+(random()-.5)*4,-.03,-5+i*4.88,5.5+6*random());
    for(let i=0;i<46;i++)gardens.bush(a+random()*2,-.04,-7+i*2.13,1.7,1.91*random()+.69);
  }
  for(let i=0;i<27;i++)gardens.tree(-5+i*4.18,-.08,-9+3*random(),6+7*random());
  oppositeShore(k,mesh,gardens,random);
  span(k,mesh);
  riverboat(k,mesh);
  return {...gardens,update:river(T,root,climate,quay)};
}

// Continuous riprap all the way around the far bend. The same survey
// points support the crown vegetation, avoiding floating banks at corners.
function oppositeShore(k,{face,box},{tree,bush},rnd){
  const steps=640,pi=Math.PI;
  const sections=[];
  for(let i=0;i<steps;i++){
    const a=2*pi*i/steps,dx=Math.cos(a),dz=Math.sin(a);
    const r=161+10*Math.cos(7*a)+14*Math.sin(3*a)+2.3*Math.cos(23*a)+.53*rnd();
    const point=(distance,y)=>[50+(r+distance)*dx,y,46+(r+distance)*dz];
    const h=.6+.37*Math.cos(17*a)+.18*rnd();
    const row=[point(-8,-3.38),point(-6+rnd(),-2.19+.56*rnd()),
      point(-4+rnd(),-1.84+.68*rnd()),point(-2+rnd(),-.66+.56*rnd()),
      point(0,h),point(6,h+.54),point(16,1.39),point(36,4.2+2*Math.sin(19*a)),point(440,8)];
    sections.push(row);
    // Leave the approach road clear where the bridge touches the far bank.
    for(const j of [4,5,6,7]){
      const [x,y,z]=row[j];
      if(z>169&&z<183)continue;
      if(j===4||j===5)bush(x,y-.14,z,1.14+1.47*rnd(),.75+1.77*rnd()+(j===5?2.1:0));
      if(j>4&&rnd()>.3)tree(x,y-.13,z,3+9.4*rnd()+2.15*Math.cos(a*13)+(j-5)*1.9);
    }
  }
  for(let i=0;i<steps;i++){
    const a=sections[i],b=sections[(i+1)%steps];
    for(let l=0;l<a.length-1;l++){
      const m=l<3?k.gravel:k.foliage,shade=l<3?.41+rnd()*.21:.71+rnd()*.23;
      face(m,[a[l],b[l],b[l+1]],[0,1,0],shade);
      face(m,[a[l],a[l+1],b[l+1]],[0,1,0],shade*.94);
    }
  }
  // Sparse, receding commercial blocks with a stepped roofline on the
  // city side only. The St Lawrence remains open behind the complex.
  for(const [x,z,w,h] of [[-121,-124,17,17],[-103,-141,11,23],[-91,-156,15,32],
    [139,-150,23,18],[168,-159,16,31],[192,-142,10,41],[220,-131,15,22]]){
    const m=w>14?k.trim:k.glass;
    box(m,x,0,z,x+w,h,z+11);
    box(k.dark,x+2,h,z+2,x+w-2,h+1.1,z+9);
    if(w<15)box(k.glass,x+1,h+1,z+1,x+w-1,h+5,z+10);
    for(let j=8;j<h-2;j+=3.35)box(k.glass,x-.04,j,z-.04,x+w+.04,j+1.74,z+11.04);
    for(let u=x+.5;u<x+w;u+=w>14?3.35:1.58)box(k.trim,u,2,z-.09,u+.27,h,z+11.09);
  }
}
