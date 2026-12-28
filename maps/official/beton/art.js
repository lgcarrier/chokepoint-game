import { court } from './court.js';
import { borders } from './borders.js';
import { galleries } from './gallery.js';
import { parking } from './parking.js';
import { duplex } from './duplex.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { habitat } from './habitat.js';
import { furnish } from './props.js';
import { finishes } from './finishes.js';
import { wayfinding } from './signs.js';

function architecture(layout,k,mesh,lids){
  const {box,beam,face}=mesh;
  for(const {id,x,z,X,Z,ya,yb,bottom,material,top,count} of layout.slabs){
    if(ya===yb) {
      box(k.concrete,x,bottom,z,X,ya,Z,{top:k[material]});
      if(ya>=3.5){
        const depth=ya>10?.14:.22;
        // Pale bands reveal the undersides and outline cantilevered decks.
        for(const [a,b,A,B] of [[x,z-.014,X,z],[x,Z,X,Z+.014],[x-.014,z,x,Z],[X,z,X+.014,Z]])
          box(k.pale,a,ya-depth,b,A,ya-.035,B);
      }
      continue;
    }
    if(id==='drive'){
      face(k.asphalt,top);
      for(const a of [x+.14,X-.14])beam(k.yellow,[a,ya+.008,z],[a,yb+.008,Z],.071,.009);
      for(let i=0;i<11;i++)for(const a of [x+.55,X-1.32]){
        const h=ya+(yb-ya)*i/11;
        box(k.dark,a,h,z+i*10/11,a+.77,h+.012,z+i*10/11+.028);
      }
      continue;
    }
    for(let i=0;i<count;i++){
      const y=ya+(yb-ya)*(i+.5)/count,start=z+(Z-z)*i/count,end=z+(Z-z)*(i+1)/count;
      box(k.concrete,x,y-.4,start,X,y,end,{top:k.paving});
      const lip=ya>yb?end-.035:start+.035;
      box(k.trim,x,y,lip-.032,X,y+.006,lip+.032);
      if(!i||i===count-1)box(k.yellow,x,y+.006,lip-.022,X,y+.009,lip+.022);
    }
    box(k.concrete,x,bottom,z,X,ya-.1,z+.02);
    for(const a of [x+.11,X-.11]){
      beam(k.silver,[a,ya+.91,z],[a,yb+.91,Z],.034,.034,8);
      for(let i=0;i<=4;i++){
        const t=i/4,y=ya+(yb-ya)*t,u=z+(Z-z)*t;
        beam(k.iron,[a,y+.88,u],[a,y+.80,u],.016);
        beam(k.iron,[a,y+.8,u],[a+(a===x+.11?-.15:.15),y+.8,u],.016);
      }
    }
  }
  for(const b of layout.boxes){
    if(!b.material||b.material==='rail')continue;
    const lid=layout.roofs.includes(b),cut=b.id==='duplex'||b.id.startsWith('park-');
    const m=lid&&cut?lids:mesh;
    m.box(k[b.material],...b.min,...b.max);
    if(lid){
      const [x,y,z]=b.min,[X,Y,Z]=b.max;
      m.box(k.concrete,x-.05,y+.12,z-.05,X+.05,Y+.04,Z+.05,{top:k.gravel});
      if(b.id==='bridge'||b.id==='north-link'||b.id==='rear'||b.id==='west-link'){
        const along=X-x>Z-z,n=Math.ceil((along?X-x:Z-z)/1.5);
        m.box(k.glass,x+.2,Y+.046,z+.2,X-.2,Y+.085,Z-.2);
        for(let i=0;i<=n;i++){
          const a=along?x+.17+(X-x-.34)*i/n:x+.13;
          const c=along?z+.13:z+.17+(Z-z-.34)*i/n;
          m.box(k.silver,a,Y+.08,c,along?a+.055:X-.13,Y+.13,along?Z-.13:c+.055);
        }
      }
      if(b.id==='duplex'||b.id==='canopy'){
        for(const [a,c,A,C] of [[x,z,X,z+.18],[x,Z-.18,X,Z],[x,z,x+.18,Z],[X-.18,z,X,Z]])
          m.box(k.concrete,a,Y+.04,c,A,Y+.49,C,{top:k.pale});
      }
    }
  }
  // Trim uses one opaque batch, including all graded stair returns.
  let trim=0;
  for(const {min:[x,y,z],max:[X,Y,Z],material,grade,top,base,id} of layout.walls){
    if(grade){
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face(k.concrete,[base[i],base[j],top[j],top[i]],[[ -1,0,0],[0,0,1],[1,0,0],[0,0,-1]][i]);
      }
      face(k.pale,top);
      for(const [s,a] of [[-1,x-.013],[1,X+.013]]){
        const outer=s<0?x<grade.x:X>grade.X;
        const flat=outer&&['inside','drive','garage-rise','sky-stair'].includes(grade.id);
        const low=grade.id==='drive'?0:grade.yb;
        const start=flat?low:y,end=flat?low:Y;
        face(k.trim,[[a,start-.08,z],[a,end-.08,Z],[a,end+.35,Z],[a,start+.35,z]],[s,0,0]);
      }
    }else{
      box(k.trim,x-.015,y,z-.015,X+.015,y+.35,Z+.015);
      if(material==='rail'){
        const along=X-x>Z-z,length=along?X-x:Z-z;
        const at=(s,h)=>[along?x+s:(x+X)/2,h,along?(z+Z)/2:z+s];
        for(const h of [y+.43,y+.68,Y-.04])beam(k.iron,at(0,h),at(length,h),.035);
        for(let i=0,n=Math.ceil(length/1.54);i<=n;i++)
          beam(k.iron,at(i*length/n,y+.34),at(i*length/n,Y),.032);
      }else if(id.startsWith('edge-')&&Y-y<1.8){
        box(k.pale,x-.036,Y-.08,z-.036,X+.036,Y+.024,Z+.036);
        box(k.trim,x-.016,Y-.111,z-.016,X+.016,Y-.08,Z+.016);
      }
    }
    trim++;
  }
  // Additional contacts where a wall meets a second floor or the face
  // of an elevated slab doubles as a retaining wall on the lower level.
  for(const [y,x,z,X,Z] of [
    [11,64.3,18.34,89.7,18.39],[11,64.29,18.36,64.34,27],[11,89.61,18.36,89.66,27],
    [3.5,35.99,35,36.02,46],[3.5,63.98,35,64.01,44],[3.5,49.8,41.98,54.2,42.01],
    [7.5,83.8,26.98,88.2,27.01]
  ]){
    box(k.trim,x,y,z,X,y+.35,Z);trim++;
  }
  return {height:.35,instances:trim,walls:layout.walls.length};
}

function curtainWall(layout,k,mesh){
  const {box,face}=mesh;
  for(const {min:[x,y,z],max:[X,Y,Z]} of layout.glazing){
    const along=X-x>Z-z,w=along?X-x:Z-z,h=Y-y,n=Math.ceil(w/1.57);
    const p=(u,v,t)=>[along?x+u:(x+X)*.5+t,y+v,along?(z+Z)*.5+t:z+u];
    const strip=(mat,u,v,t,U,V,T)=>box(mat,...p(u,v,t),...p(U,V,T));
    strip(k.concrete,0,.35,-.109,w,.64,.109);
    strip(k.silver,0,.64,-.14,w,.68,.14);
    strip(k.concrete,0,h-.33,-.122,w,h,.122);
    for(let j=0;j<=n;j++){
      const u=w*j/n;
      strip(k.iron,u-.049,.68,-.092,u+.049,h-.33,.092);
      strip(k.silver,u-.02,.68,-.099,u+.02,h-.33,.099);
    }
    for(const v of [.68,1.05,h-.87,h-.36,...(h>4?[3.4,3.65,4.51]:[])])
      strip(k.iron,0,v,-.076,w,v+.044,.076);
    if(h>4)strip(k.pale,0,3.45,-.106,w,3.65,.106);
    face(k.pane,[p(0,.68,0),p(w,.68,0),p(w,h-.33,0),p(0,h-.33,0)],along?[0,0,1]:[1,0,0]);
    for(const t of [-.021,.021])strip(k.white,0,1.4,t,w,1.416,t+.004);
  }
}

function fittings(T,layout,k,mesh,lids){
  const {box,beam}=mesh;
  const lamps=[];
  function light(x,y,z,length=1.95,color=0xffdfaf,power=1,lid=false){
    const m=lid?lids:mesh,w=length/2;
    m.box(k.iron,x-w-.04,y-.093,z-.16,x+w+.04,y,z+.16);
    m.box(k.lamp,x-w,y-.14,z-.111,x+w,y-.093,z+.111);
    for(const a of [x-w+.12,x+w-.12])m.box(k.silver,a,y-.145,z-.12,a+.025,y-.076,z+.12);
    lamps.push({x,y:y-.33,z,color,power});
  }
  for(const {kind,x,y,z,h} of layout.props)if(kind==='lamp')
    lamps.push({x,y:y+h-.2,z,color:0xffd392,power:1.24});
  for(const x of [38,43,48,53,58,63]){
    light(x,10.7,40,1.56,0xfff4da,.61);
    for(const z of [38.32,41.68])box(k.silver,x-.045,10.51,z-.12,x+.045,10.7,z+.12);
  }
  for(const [x,z] of [[53.4,26],[53.4,31],[53.4,36],[30,20],[35,20],[61,21]])light(x,10.7,z);
  for(const x of [68,75,83,87]){
    light(x,10.69,22,2.23,0xffcf91,.83);
    for(const z of [22,30,39])light(x,14.5,z,2.23,0xffdfb1,1.44,true);
  }
  for(const x of [33,41,50,59,66])light(x,4.2,83,2.6,0xffe3b4,1.5);
  for(const [x,y,z] of [[78,3.35,67],[82,6.85,56],[78,3.35,61.5]])light(x,y,z);
  // Light rails in the stair coping guide the turns at night.
  const spill=new T.MeshBasicMaterial({name:'beton-sconce-wash',color:0xffb45a,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  spill.customProgramCacheKey=()=>'beton-sconce';
  spill.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 wash;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwash=uv;');
    s.fragmentShader='varying vec2 wash;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float spill=1.-smoothstep(.01,1.,length(wash));
      diffuseColor.a=.36*spill*spill;
      #include <opaque_fragment>`);
  };
  for(const {x,z,X,Z,ya,yb,id} of layout.ramps){
    for(const a of [x,X])for(const t of [.18,.51,.84]){
      const v=ya+(yb-ya)*t,u=z+(Z-z)*t;
      box(k.iron,a-.032,v+.48,u-.25,a+.032,v+.61,u+.25);
      box(k.lamp,a-.036,v+.5,u-.22,a+.036,v+.542,u+.22);
      const s=a===x?1:-1;
      const pts=[[-1,-1],[1,-1],[1,1],[-1,1]];
      mesh.face(spill,pts.map(([du,dh])=>[a+s*.026,v+.54+.39*dh+.75*du*(yb-ya)/(Z-z),u+.75*du]),
        [s,0,0],1,pts);
      if(a===x&&t===.51)lamps.push({x:(x+X)/2,y:v+1.36,z:u,color:0xffcf93,power:id==='garage-rise'?.78:.35});
    }
  }
  // Split garage services at the stair opening. The mains sit entirely
  // above the 2.1 m clearance plane, suspended on paired threaded rods.
  for(const x of [46,54,62])for(const z of [60,66,72]){
    light(x,0,z,2.51,0xffda9d,1.6,true);
  }
  for(const x of [67,73,79])light(x,0,73,2.24,0xffe6c5,1.28,true);
  for(const z of [62.4,69.7,76.6]){
    for(const [off,rad,mat] of [[0,.112,k.red],[.36,.092,k.silver],[.71,.06,k.yellow]]){
      const q=z+off;
      lids.beam(mat,[44.26,-.39,q],[63.97,-.39,q],rad,rad,12);
      for(let x=45;x<64;x+=3.6)lids.beam(k.iron,[x,-.39,q],[x+.072,-.39,q],rad+.025,rad+.025,12);
    }
    for(let x=45;x<64;x+=3.6){
      for(const q of [z-.24,z+.91])lids.beam(k.silver,[x,-.6,q],[x,0,q],.015);
      lids.box(k.iron,x-.042,-.62,z-.28,x+.042,-.54,z+.94);
    }
  }
  for(const {id,min:[x,y,z],max:[X,,Z]} of layout.walls){
    if(!id.startsWith('pier-')&&!id.startsWith('colonnade-'))continue;
    const bay=id.startsWith('pier-');
    for(const [h,H,mat] of [[.35,.49,k.iron],[.49,1.24,k.yellow],[1.24,1.32,k.iron],[1.42,1.46,k.yellow],[2.46,2.56,bay?k.teal:k.red]])
      box(mat,x-.019,y+h,z-.019,X+.019,y+H,Z+.019);
    for(const a of [x,X])for(const b of [z,Z])box(k.iron,a-.03,y+.36,b-.03,a+.03,y+1.32,b+.03);
  }
  for(const z of [58.9,64.8,70.5,77.55]){
    for(const x of [45.1,48,52.1,55.2,58.5,61.7])box(k.yellow,x,-3.5,z- (z===77.55?3:0),x+.095,-3.488,z+(z===77.55?0:2.87));
  }
  for(const z of [59.3,66.9,74.2])lids.box(k.silver,44.26,-.55,z-.32,64,-.012,z+.32);
  for(const x of [32,39,57,64]){
    box(k.white,x,0,82,x+.116,.012,89.65);
    box(k.yellow,x,0,89.65,x+3.5,.012,89.78);
  }
  for(let x=15;x<67;x+=4.3)box(k.yellow,x,0,92.5,x+1.86,.012,92.62);
  for(const x of [18,47])for(let i=0;i<6;i++)box(k.white,x,0,89+i*.86,x+4.3,.013,89.4+i*.86);
  for(const z of [88.5,94.7])for(const x of [17,34.5,44,53.5,62]){
    box(k.iron,x,0,z,x+.8,.014,z+.46);
    for(let i=0;i<10;i++)box(k.silver,x+.06+i*.072,.014,z+.02,x+.078+i*.072,.021,z+.44);
  }
  return lamps;
}

export function buildArt(G,root,layout,climate){
  const T=G.THREE,k=finishes(G,layout,climate);
  const mesh=createChasmMesher(T),lids=createChasmMesher(T),cap=new T.Group();
  cap.name='beton-cutaway';root.add(cap);
  const trim=architecture(layout,k,mesh,lids);
  curtainWall(layout,k,mesh);
  const lampSites=fittings(T,layout,k,mesh,lids);
  wayfinding(T,k,mesh);
  galleries(layout,k,mesh);
  court(T,layout,k,mesh);
  borders(T,layout.props,k,mesh,climate);
  duplex(G,layout,k,mesh,climate,lids);
  parking(G,layout,k,mesh,lids,climate);
  const wind=furnish(G,root,layout,k,mesh,climate);
  const river=habitat(G,root,layout,k,mesh,climate);
  mesh.build(root);lids.build(cap);
  let triangles=0,draws=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material?.transparent)o.castShadow=false;
    const geo=o.geometry;
    triangles+=(geo.index?.count??geo.attributes.position.count)*(o.count??1)/3;
    draws++;
  });
  return {trim,triangles,draws,beaconSites:[],lampSites,cutaway:active=>{cap.visible=!active;},
    update(dt){wind(dt);river(dt);}};
}
