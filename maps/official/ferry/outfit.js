import { deckWeather } from './finishes.js';

// Fixtures are shared between the real-time light pool and deck-local bounce.
export function fitOut(ctx){
  const {lids,k,cub,layout,panel,lampSites}=ctx;
  markings(ctx);bulkheads(ctx);rigging(ctx);
  for(const {x,y,z,axis,width,to,back,h} of layout.doors){
    const dx=axis==='x'?1:0,dz=1-dx;
    const section=(m,u,v,w,H,d)=>cub(m,x+u*dz,y+v,z+u*dx,dx?d:w,H,dx?w:d);
    for(const sign of [-1,1]){
      const u=sign*(width/2+.075);
      section(k.navy,u,0,.164,h+.05,.403);
      section(k.stripe,u,.35,.17,1.05,.42);
      section(k.metal,u,h-.26,.207,.32,.451);
      panel(sign<0?to:back,x+sign*dx*.22,y+h+.044,z+sign*dz*.22,
        h>3?1.25:2.08,h>3?.31:.51,dx*sign,dz*sign);
    }
    section(k.navy,0,h,width+.28,.24,.4);
    section(k.yellow,0,0,width,.012,.23);
  }
  function light(x,y,z,deck,warm=false){
    const color=warm?0xffd8a1:0xc5e9ff;
    lampSites.push({x,y:y-.21,z,deck,color,power:warm?1.38:1.55});
    lids.box(k.steel,[x-1.14,y-.13,z-.235],[x+1.14,y,z+.235]);
    lids.box(k.dark,[x-1.105,y-.158,z-.19],[x+1.105,y-.125,z+.19]);
    for(const dz of [-.082,.082])
      lids.box(warm?k.glow:k.cool,[x-1.064,y-.185,z+dz-.054],[x+1.064,y-.154,z+dz+.054]);
  }
  for(const x of [33,39,45,49.9])for(const z of [15.4,21,26.6])light(x,7.15,z,3.8,true);
  for(const x of [31,38,45,52,59,66,73,80,87,94])light(x,3.5,x<66?35.4:33.4,0);
  for(const x of [59,66,73,80,87,94])for(const z of [12,16,24,30]){
    if(z===30&&(x===59||x===66))continue;
    light(x,3.5,z,0);
  }
  for(const x of [44,50,56,60])for(const z of [20,24,29,34]){
    if(z===34&&x===56)continue;
    light(x,-.3,z,-3.5,z===29);
  }
  for(const [x,y,z] of [[54,6.7,19],[85.54,11.09,19],[85.54,11.09,29]]){
    cub(k.navy,x,y,z,.37,.24,1.36);cub(k.glow,x-.04,y-.042,z,.27,.067,1.2);
    lampSites.push({x:x-.31,y:y-.14,z,deck:y<7?3.8:7.6,color:0xffe1aa,power:1.05});
  }
}

export function finishDecks({T,k,layout,lampSites,climate,section},root){
  const w=1024,h=512,scale=8,field=new Uint8ClampedArray(4*w*h);
  function paint(x,z,dx,dz,deck,r,stamp){
    const row=[-3.5,0,3.8,7.6].indexOf(deck);
    if(row<0)return;
    for(let j=Math.max(0,Math.floor((z-dz-r)*scale));j<Math.min(h,(z+dz+r)*scale);j++)
      for(let i=Math.max(0,Math.floor((x-dx-r)*scale));i<Math.min(w,(x+dx+r)*scale);i++){
        const d=Math.hypot(Math.max(0,Math.abs((i+.5)/scale-x)-dx),Math.max(0,Math.abs((j+.5)/scale-z)-dz));
        if(d<r)stamp(4*(j*w+i)+row,d/r);
      }
  }
  const shadow=new Uint8ClampedArray(field.length);
  for(const {min:[x,y,z],max:[X,Y,Z]} of layout.boxes){
    paint((x+X)/2,(z+Z)/2,(X-x)/2,(Z-z)/2,y,.83,(a,d)=>shadow[a]=Math.max(shadow[a],197*(1-d)**2));
  }
  for(const {x,z,deck,power} of lampSites)paint(x,z,.87,.21,deck,4.6,(i,d)=>field[i]+=153*power*(1-d*d)**3);
  const map=data=>{
    const tex=new T.DataTexture(new Uint8Array(data.buffer),w,h);
    tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
    return tex;
  };
  const lit=map(field),contact=map(shadow),seen=new Set(),wear=deckWeather(T);
  const rain=climate.weather==='rainstorm';
  root.traverse(mesh=>{
    const m=mesh.material;
    if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m))return;
    seen.add(m);
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    const walking=[k.deck,k.tile,k.plate].includes(m);
    const lining=[k.bulkhead,k.cabin].includes(m);
    m.customProgramCacheKey=()=>key+'-ferry-light-'+(walking?(rain?'rain':'dry'):lining?'wall':'prop');
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      shader.uniforms.surveyCut=section;
      shader.uniforms.deckSpill={value:lit};
      shader.uniforms.deckContact={value:contact};
      shader.uniforms.ferryNight={value:1-climate.daylight};
      shader.vertexShader='varying vec3 vessel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvessel=position;');
      if(walking){
        shader.uniforms.ferryWear={value:wear};
        shader.fragmentShader='uniform sampler2D ferryWear;\n'+shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          {
          vec3 scuff=texture2D(ferryWear,vessel.xz*.098).rgb;
          float enamel=texture2D(ferryWear,vessel.xz*.231+.46).r;
          float lane=abs(abs(vessel.z-35.12+.16*sin(.4*vessel.x))-.91);
          float tyreWear=(1.-smoothstep(.09,.32,lane))*(1.-smoothstep(64.,75.,vessel.x))*
            (1.-smoothstep(.01,.2,abs(vessel.y)));
          diffuseColor.rgb*=(.79+.29*scuff.r+.13*enamel)*(1.-tyreWear*(.46-.34*scuff.b));
          roughnessFactor=clamp(roughnessFactor+.19*(scuff.r-.5)-.11*tyreWear,.21,.95);
          ${rain?`
          // applyMapRainWetness inserts the common roof and slope mask
          // immediately after the roughness chunk, before this topcoat.
          float wet=smoothstep(.12,.75,mapDamp);
          float puddle=smoothstep(.28,.7,scuff.g*.75+enamel*.25);
          diffuseColor.rgb*=1.-wet*(.09+.13*puddle);
          roughnessFactor=mix(roughnessFactor,.32-.20*puddle,wet);
          `:''}
          }
        `);
      }
      shader.fragmentShader='varying vec3 vessel;uniform sampler2D deckSpill,deckContact;uniform float ferryNight,surveyCut;\n'+
        shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        {
        // Survey only. Open a stepped starboard section into the truck bay
        // and a smaller hull window underneath the vehicle lane.
        if(surveyCut>.5){
          if(vessel.x>73.9 && vessel.x<79. && vessel.z>27.6 && vessel.z<29.8 && vessel.y>7.61)discard;
          if(vessel.x>41.98 && vessel.x<62.02 && vessel.z>33.1 && vessel.y>-.93 && vessel.y<3.49)discard;
          bool stair=vessel.x<74.99 && vessel.z>32. && vessel.z<35.45;
          if(!stair && vessel.x>69.9 && vessel.x<93.9 && vessel.z>18.7 && vessel.y>=3.46 && vessel.y<7.31)discard;
          if(vessel.x>75.0 && vessel.x<85.6 && vessel.z>20.5 && vessel.y>7.28)discard;
        }
        float yF=vessel.y;
        int level=yF<-.25?0:(yF<3.51?1:(yF<7.31?2:3));
        float base=level==0?-3.5:float(level-1)*3.8;
        vec2 fieldUv=vessel.xz/vec2(128.,64.);
        float edge=texture2D(deckContact,fieldUv)[level]*(1.-smoothstep(0.,.64,abs(yF-base)));
        float pool=texture2D(deckSpill,fieldUv)[level];
        vec3 wash=level>=2?vec3(1.,.71,.42):vec3(.58,.84,1.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.043+pool*(.73+ferryNight*.49))*wash;
        ${lining?`
        float baseGrime=1.-smoothstep(.35,.86,yF-base);
        reflectedLight.indirectDiffuse*=1.-baseGrime*.21;
        reflectedLight.directDiffuse*=1.-baseGrime*.13;
        `:''}
        reflectedLight.indirectDiffuse*=1.-.86*edge;
        reflectedLight.directDiffuse*=1.-.6*edge;
        }
      `);
    };
  });
}

// Paint follows the bays and the open ramp, never spanning a stairwell.
function markings({draw,k,layout,cub}){
  const {beam,polygon}=draw;
  const line=(x,z,X,Z,w=.092,m=k.yellow,y=.016)=>beam(m,[x,y,z],[X,y,Z],w,.009);
  function arrow(x,y,z,dx,dz,m){
    const at=(u,v)=>[x+u*dx+v*dz,y+.018,z+u*dz-v*dx];
    polygon(m,[at(.2,-.58),at(1.21,0),at(.2,.58)],[0,1,0]);
    beam(m,at(-1.09,0),at(.21,0),.31,.009);
  }
  for(const {x,z,w,d,kind} of layout.props){
    if(!['van','truck','sedan'].includes(kind))continue;
    const W=w/2+.36,D=d/2+.26;
    for(const s of [-1,1]){
      line(x-W,z+s*D,x+W,z+s*D,.087);
      line(x+s*W,z-D,x+s*W,z+D,.084);
    }
  }
  for(const [a,b,z] of [[6,26,20.7],[6,25,26.4],[6,26,33.8],[27,62,35.48],[64,74,34.4],
    [65,95,15.42],[80.64,95,26.54],[76,94,30.2]]){
    for(let x=a;x<b-1;x+=2.82)line(x,z,x+1.56,z,.128);
  }
  for(const x of [6,11,16,21])line(x,20.65,x,26.42,.083);
  arrow(12,0,30,1,0,k.yellow);arrow(22,0,22,0,-1,k.yellow);
  arrow(24.3,0,35.4,1,0,k.yellow);arrow(61,0,35.45,1,0,k.yellow);
  arrow(28.99,3.8,10.1,1,0,k.white);arrow(62,3.8,37.42,1,0,k.yellow);
  for(const z of [14,24,33.73])arrow(76.19,7.6,z,-1,0,k.white);
  for(const [x,z,len,d] of [[19.4,32.18,7.6,1.06],[72.9,32.03,6.3,1.36],[77.2,18.26,8.2,1.11],[83,23.02,6.5,1.04]]){
    for(const edge of [0,d])line(x,z+edge,x+len,z+edge);
    for(let u=0;u<len-d;u+=.56)line(x+u,z,x+u+d,z+d,.131);
  }
  for(const r of layout.ramps){
    const x=r.ya>r.yb?r.x-.29:r.X+.29,y=Math.max(r.ya,r.yb);
    cub(k.stripe,x,y+.009,(r.z+r.Z)/2,.34,.01,r.Z-r.z);
  }
  // Flush slotted wheel drains and tie-down plates.
  for(const z of [19.82,28.43,33.36])for(let x=6.5;x<27;x+=2.2){
    cub(k.steel,x,.002,z,2.18,.012,.16);
    for(let j=-8;j<=8;j++)cub(k.dark,x+.12*j,.014,z,.052,.006,.099);
  }
}

function bulkheads({k,draw,lids,cub,panel}){
  // Local tangent and normal axes keep door hardware flush on either side.
  function bay(x,y,z,nx,nz,group=draw){
    const at=(u,v,t)=>[x+u*nz+nx*t,y+v,z-u*nx+nz*t];
    const part=(m,u,v,t,w,h,d)=>{
      const [a,b,c]=at(u,v,t+.5*d),W=nx?d:w,D=nx?w:d;
      group.box(m,[a-W/2,b,c-D/2],[a+W/2,b+h,c+D/2]);
    };
    const sign=(id,u,v,t,w,h)=>panel(id,...at(u,v,t),w,h,nx,nz,group);
    function hatch(u){
      part(k.navy,u,.354,0,1.47,2.18,.05);
      part(k.metal,u,.38,.05,1.364,2.115,.04);
      part(k.cream,u,.42,.09,1.27,2.03,.036);
      // Recess the portlight in a concentric cast lip. The back of the
      // hatch is still opaque, as is the solid bulkhead in the controller.
      const rim=(a,r,t)=>at(u+r*Math.cos(a),1.745+r*Math.sin(a),t);
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,b=a+Math.PI/10;
        for(const [m,r,R,t,T] of [[k.steel,.301,.283,.126,.159],[k.metal,.283,.229,.159,.159],
          [k.rubber,.229,.212,.159,.141]]){
          group.polygon(m,[rim(a,r,t),rim(b,r,t),rim(b,R,T),rim(a,R,T)],[nx,0,nz]);
        }
        if(i%2===0)part(k.iron,u+.255*Math.cos(a),1.734+.255*Math.sin(a),.159,.021,.022,.008);
      }
      group.polygon(k.glass,Array.from({length:20},(_,i)=>rim(i*Math.PI/10,.212,.141)),[nx,0,nz]);
      for(const j of [-1,0,1,2])part(k.metal,u,.573+.069*j,.123,.821,.035,.039);
      for(const v of [.66,1.25,2.01])part(k.steel,u-.586,v,.124,.135,.176,.066);
      part(k.dark,u+.47,.944,.126,.116,.274,.038);
      part(k.metal,u+.36,1.099,.17,.3,.048,.066);
      part(k.rust,u,1.064,.13,.44,.128,.017);
      part(k.white,u,1.112,.148,.271,.029,.012);
    }
    function window(u,w=1.3){
      part(k.steel,u,1.145,0,w+.18,1.32,.026);part(k.rubber,u,1.19,.026,w+.072,1.215,.024);
      part(k.glass,u,1.227,.05,w,1.14,.012);
      part(k.metal,u,1.106,.02,w+.228,.051,.097);
    }
    function hose(u){
      part(k.steel,u,.528,0,.85,1.42,.09);part(k.red,u,.56,.09,.764,1.36,.086);
      sign('hose',u,1.047,.179,.644,.644);
      part(k.white,u,.785,.18,.37,.075,.021);
    }
    function vent(u){
      part(k.steel,u,1.41,0,1.94,.866,.074);
      part(k.dark,u,1.45,.075,1.85,.78,.024);
      for(let i=0;i<9;i++)part(k.metal,u,1.458+.086*i,.091,1.803,.042,.051);
    }
    function rib(u,h=3.5){
      part(k.metal,u,.35,.001,.086,h-.35,.053);
      part(k.white,u,.36,.04,.042,h-.36,.039);
    }
    return {sign,hatch,window,hose,vent,rib,part};
  }

  const stern=bay(28,0,19,-1,0);
  for(const u of [-8.55,-4.2,.38,5.38,9.5])stern.rib(u);
  stern.hatch(-2.5);stern.hose(-.99);stern.hatch(7.9);
  stern.window(-6.44);stern.window(6.49,.92);
  stern.part(k.navy,2.75,1.013,.002,4.29,1.79,.051);
  stern.sign('port-arrow',2.75,1.927,.063,4.1,.794);
  stern.sign('bay-arrow',2.75,1.13,.063,4.1,.794);
  stern.sign('clearance',11.4,2.31,.145,2.37,.64);
  for(const [z,nx] of [[29,1],[38.75,-1]]){
    const ga=bay(28,0,z,0,nx,nx<0?lids:draw);
    for(let i=1;i<=(nx>0?6:8);i++)ga.rib(i*4.1*nx);
    for(let i=0;i<4;i++){
      const u=nx*(2.19+i*8.2);
      if(i>2&&nx>0)break;
      ga.vent(u);ga.hose(u+nx*1.563);
      ga.hatch(u+nx*4.04);
    }
  }
  const end=bay(95.7,0,20,-1,0);
  for(let i=-2;i<=4;i++)end.rib(4*i);
  end.vent(-5.92);end.hatch(0);end.hose(1.57);end.hatch(10);
  end.sign('B',5.89,1.248,.02,3.66,.91);end.sign('bridge',13.6,1.6,.018,3.46,.86);
  for(const [x,z,w,n] of [[51,9.3,44.7,1],[62.1,17.84,16.3,1],[62.1,17.6,16.3,-1],[57,26.75,10.2,-1]]){
    const b=bay(x,0,z,0,n);
    for(let t=1.75;t<w;t+=3.83)b.rib(n*t);
    b.vent(n*3.35);b.hose(n*5.17);
    if(w>13)b.hatch(n*11);
    if(w>24){b.vent(n*19);b.hatch(n*24);b.vent(n*31);b.sign('garage',n*38,1.17,.02,3.4,.85);}
  }
  // Funnel intake, forward deck cabins and safety stores.
  for(const [z,n] of [[18,-1],[21.5,1]]){
    const b=bay(59,3.8,z,0,n);
    for(const u of [-4.7,-1.77,1.77,4.7])b.rib(u,3.65);
    b.hatch(-3.24);b.vent(3.14);b.sign(n===1?'atrium':'short',0,1.47,.013,3.15,.78);
  }
  const gallery=bay(85,3.8,32,0,1);
  for(const u of [-8,-5,4,7])gallery.window(u);
  gallery.hatch(0);gallery.hose(1.36);gallery.vent(9.36);
  const locker=bay(76.4,7.6,29.5,0,1);
  for(let j=-2;j<=2;j++){
    locker.part(k.metal,j*.92,.389,.012,.899,1.315,.047);
    locker.part(k.white,j*.92,.412,.062,.831,1.249,.026);
    locker.part(k.steel,j*.92+.285,.89,.091,.109,.249,.048);
    for(let i=0;i<5;i++)locker.part(k.steel,j*.92,1.27+i*.058,.102,.594,.018,.017);
  }
  locker.part(k.navy,0,1.737,-1.52,4.926,.078,1.61);
  panel('bay-arrow',76.4,8.18,27.768,3.42,.84,0,-1);
  cub(k.metal,27.939,2.807,21.73,.137,.584,5.607);
  panel('riverline',27.864,2.835,21.73,5.54,.53,-1,0);
  const cabins=bay(30,0,39,0,1,lids);
  for(let i=0;i<10;i++)cabins.window(1.65+i*2.97,1.77);
}

function rigging({k,draw,lids,cub,panel}){
  const run=(m,a,b,w,d=w,g=lids)=>g.beam(m,a,b,w,d);
  // Standing seams and two weatherproof exhaust housings on the saloon.
  for(let x=30.3;x<54;x+=1.52)run(k.metal,[x,7.498,11.84],[x,7.498,30.14],.046,.045);
  for(const z of [12,30])run(k.white,[29.86,7.55,z],[54.12,7.55,z],.15,.17);
  for(const x of [34,47.6]){
    lids.box(k.navy,[x-.08,7.48,18.52],[x+3.08,7.68,20.48]);
    lids.box(k.white,[x,7.68,18.6],[x+3,8.36,20.4]);
    for(const a of [x+.81,x+2.19]){
      lids.box(k.steel,[a-.56,8.36,18.94],[a+.56,8.42,20.06]);
      for(let i=-5;i<=5;i++)run(k.metal,[a-.55,8.44,19.5+i*.099],[a+.55,8.44,19.5+i*.099],.039);
    }
    for(const d of [18.59,20.41])for(let j=0;j<5;j++)
      run(k.steel,[x+.13,7.815+j*.103,d],[x+2.86,7.815+j*.103,d],.06);
  }
  // The gallery runs along the lounge windows above the starboard ramp.
  lids.box(k.deck,[28.03,3.8,30.18],[59.98,3.83,38.98]);
  for(const [x,X,z] of [[28,60,38.94],[28,53.8,30.32]]){
    for(let i=x;i<X;i+=1.6)run(k.white,[i,3.8,z],[i,4.91,z],.072);
    for(const h of [4.16,4.54,4.92])run(k.white,[x,h,z],[X,h,z],.062,.061);
  }
  for(let i=0;i<6;i++)run(k.white,[28,3.8+i*.22,30.32],[28,3.8+i*.22,38.97],.043);
  // The raised return is borne by paired brackets set outside the stair run.
  for(const x of [10.19,13.7,19.3,24.3]){
    cub(k.white,x,0,16.15,.132,3.51,.145);
    cub(k.navy,x,0,16.15,.188,.35,.193);
    run(k.steel,[x,2.52,16.16],[x,3.47,14.76],.122,.13,draw);
  }
  for(const z of [12.32,16.17])run(k.steel,[10,3.43,z],[28,3.43,z],.145,.177,draw);
  for(const x of [30.4,36,42,48,53.6])
    run(k.metal,[x,7.087,12.13],[x,7.087,29.85],.112,.126);
  for(const z of [12.3,15.2,18.2,21.2,24.2,27.2,29.8])
    run(k.cream,[30.13,7.052,z],[53.91,7.052,z],.098,.105);
  for(const z of [13.3,18.2,24.4,29.3])for(const x of [33,39,45,49.9]){
    lids.box(k.metal,[x-1.33,6.985,z-.195],[x+1.33,7.15,z+.195]);
    lids.box(k.dark,[x-1.29,6.967,z-.155],[x+1.29,6.985,z+.155]);
    for(let j=-2;j<=2;j++)run(k.cream,[x-1.295,6.958,z+j*.063],[x+1.295,6.958,z+j*.063],.028,.033);
  }

  // Structural frames and insulated mains leave the loading gauge open.
  for(let x=30;x<96;x+=4.8){
    const span=(z,Z)=>{
      run(k.steel,[x,3.39,z],[x,3.39,Z],.128,.18);
      run(k.metal,[x,3.293,z],[x,3.293,Z],.28,.037);
    };
    if(x<51)span(29,38.8);
    else if(x>=56&&x<68){span(9.2,26.8);span(30.8,38.8);}
    else if(x>=67&&x<77)span(9.3,35.3);
    else span(9.3,38.8);
  }
  for(const [z,a,b] of [[29.34,28.1,51],[38.18,28,66.75],[9.9,51,95.7],[34.87,77.4,95.6]]){
    for(let i=0;i<3;i++)run([k.metal,k.red,k.navy][i],[a,3.13,z+.218*i],[b,3.13,z+.218*i],.179);
    for(let i=a+1;i<b;i+=2.96)run(k.steel,[i,3,z-.124],[i,3,z+.551],.046,.052);
  }
  for(const [x,y,z] of [[33,3.8,9.5],[50,3.8,9.5],[61,3.8,13.4],[78,7.6,16.8],[81,7.6,33.2],[64,3.8,38]]){
    for(const s of [-1,1])cub(k.yellow,x+s*.29,y+.016,z,.065,.014,.88);
  }
}
