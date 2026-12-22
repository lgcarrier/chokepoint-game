import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { rig09Contact, rig09Materials } from './rig09-materials.js';
import { rig09Bulkhead, rig09DeckDetails, rig09SupplyVessel, rig09Windsock } from './rig09-detail.js';
import { addRig09Machinery } from './rig09-machinery.js';

// One shared static batch per finish. Roofs, their light trays and the front of B
// live in the removable cutaway group. Survey positions are in metres.
// The static rig batches use full precision for positions and metre-scaled
// UVs. Pack unit normals and in-range vertex tints into normalized shorts.
function rig09PackStatic(T,root){
  for(const mesh of root.children){
    if(!mesh.isMesh||mesh.material.name==='rig09-windsock')continue;
    const geo=mesh.geometry;
    for(const key of ['normal','color']){
      const src=geo.getAttribute(key).array;
      const normal=key==='normal';
      if(!normal&&src.some(x=>x<0||x>1))continue;
      const packed=normal?new Int16Array(src.length):new Uint16Array(src.length);
      const scale=normal?32767:65535;
      for(let i=0;i<src.length;i++)packed[i]=Math.round(src[i]*scale);
      geo.setAttribute(key,new T.BufferAttribute(packed,3,true));
    }
  }
}

function buildRig09Art(G,layout,root){
  const T=G.THREE,draw=createNocturneBatches(T),lids=createNocturneBatches(T),k=rig09Materials(T);
  const {box,beam,polygon}=draw,{lift}=layout,up=[0,1,0],down=[0,-1,0],sides=[-1,1];
  const wallBands=[],lampSites=[],spill=[],inventory={};
  const cube=(m,x,y,z,w,h,d,s=1)=>box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],s);
  const quad=(x,y,z,w,d)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
  const pad=(m,x,y,z,w,d,s=1)=>polygon(m,quad(x,y,z,w,d),up,s);
  function panel(id,x,y,z,w,h,nx,nz,group=draw){
    const q=(u,v)=>[x+nz*u,y+v,z-nx*u];
    const art=k.service.charts[id];
    const material=!art?k.signs.material:id.startsWith('cabin')?k.service.windowGlass:
      ['flow','telemetry'].includes(id)?k.service.lit:k.service.paint;
    group.polygon(material,[q(-w/2,0),q(w/2,0),q(w/2,h),q(-w/2,h)],[nx,0,nz],1,art||k.signs.charts[id]);
  }
  function pipe(m,a,b,r,n=10){
    const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p);
    const length=d.length(),g=new T.CylinderGeometry(r,r,length,n);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*r,uv.getY(i)*length);
    const part=new T.Mesh(g,m);part.position.copy(p.addScaledVector(d,.5));
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    draw.model(part);g.dispose();
  }
  // Grade is carried through the returns as well as the two long faces.
  function facade(w){
    const {a,b,ring,height:h,depth,kind}=w,dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    const rail=kind==='rail',top=rail?.35:h,n=[dz/len,0,-dx/len];
    const p=(u,v,t=0)=>[a[0]+u*dx/len+t*n[0],a[1]+v+(b[1]-a[1])*u/len,a[2]+u*dz/len+t*n[2]];
    const cut=w.id.startsWith('process-z1')||w.id==='process-x0-18';
    const shell=cut?lids:draw;
    const run=(m,v,width,height,t=0)=>shell.beam(m,p(0,v,t),p(len,v,t),width,height);
    for(let j=0;j<4;j++){
      const l=ring[j],r=ring[(j+1)%4],normal=[r[2]-l[2],0,l[0]-r[0]];
      const span=(m,y,Y,shade,group=draw)=>group.polygon(m,[lift(l,y),lift(r,y),lift(r,Y),lift(l,Y)],normal,shade);
      span(k.band,0,.35,1);
      wallBands.push({wall:w.id,edge:j,height:.35});
      if(!rail){
        const m=j%2?k.iron:k.zinc;
        if(cut)span(m,.35,.95,1);
        span(m,cut?.95:.35,h,1,shell);
      }
    }
    shell.polygon(k.iron,ring.map(v=>lift(v,top)),up);
    if(cut)polygon(k.steel,ring.map(v=>lift(v,.95)),up);
    if(rail){
      for(let j=0;j<=w.posts;j++){
        const u=j*len/w.posts;
        beam(k.yellow,p(u,.32),p(u,h),.061);
        beam(k.iron,p(u,.31),p(u,.48),.093);
      }
      run(k.yellow,h,.07,.065);run(k.yellow,.67,.044,.05);
      run(k.steel,.365,.145,.036);
      return;
    }
    run(k.iron,h-.078,.46,.19);
    const nbay=Math.max(1,Math.round(len/3.4)),d=depth/2;
    for(const side of sides){
      const t=side*(d+.02);
      run(k.steel,.368,.041,.049,t);
      run(k.blue,.642,.04,.46,t);
      run(k.iron,h-.36,.101,.15,t);
      for(let i=0;i<=nbay;i++){
        const u=len*i/nbay;
        shell.beam(k.iron,p(u,.35,t),p(u,h,t),.15,.14);
        shell.beam(k.steel,p(u,.4,t+.069*side),p(u,h,t+.069*side),.045,.04);
        if(i===nbay||len<4)continue;
        const mid=(i+.5)*len/nbay;
        if(h>6&&i%3!==1){
          const width=len/nbay-.63;
          for(const [m,y,wid,dep,z] of [[k.dark,h-1.46,width,1.14,.046],[k.glass,h-1.46,width-.14,.99,.084]])
            shell.beam(m,p(mid-wid/2,y,t+z*side),p(mid+wid/2,y,t+z*side),.072,dep);
          for(const j of [-1,0,1])shell.beam(k.steel,p(mid+j*width/4,h-2,t+.134*side),p(mid+j*width/4,h-.92,t+.134*side),.046);
          for(let j=0;j<4;j++)panel('cabin'+((j+i)%4),...p(mid+width*(j-1.5)/4,h-1.94,t+.124*side),
            width/4-.051,.951,n[0]*side,n[2]*side,shell);
        }else if(i%3===1){
          const at=(u,v)=>p(mid+u,v,t+.06*side);
          shell.beam(k.dark,at(-.69,h-1),at(.69,h-1),.09,.71);
          for(let j=0;j<6;j++)shell.beam(k.iron,at(-.63,h-1.25+j*.104),at(.63,h-1.25+j*.104),.16,.046);
        }
      }
      if(len>5){
        for(const [v,m] of [[1.43,k.yellow],[1.52,k.white]])run(m,v,.024,v===1.43?.056:.032,t);
        if(len>10&&!cut)for(const v of [h-2.55,h-2.24]){
          if(h<6)continue;
          const at=u=>p(u,v,t+.17*side);
          pipe(v<h-2.4?k.iron:k.steel,at(.1),at(len-.1),.116);
          for(let u=.45;u<len-.3;u+=3.2)pipe(k.rust,at(u-.07),at(u+.07),.146);
        }
      }
    }
    rig09Bulkhead({w,k,n,len,p,shell,panel,nbay,spill});
  }
  for(const w of layout.walls)facade(w);
  for(const {width,axis,y,center,q,label,back,min,max,height} of layout.gates){
    const lo=center-width/2,hi=center+width/2;
    box(height?k.zinc:k.iron,min,max);
    for(const u of [lo-.083,hi+.083]){
      beam(k.dark,q(u,.35),q(u,3.74),.17,.414);
      for(const s of sides){
        const post=(v,t=.222)=>q(u,v,s*t);
        beam(k.yellow,post(.35),post(3.28),.12);
        beam(k.stripe,post(.36,.28),post(1.17,.28),.134,.14);
        beam(k.steel,post(1.24,.26),post(2.66,.26),.081);
      }
    }
    for(const s of sides){
      const normal=axis==='x'?[s,0]:[0,s];
      beam(k.dark,q(lo-.19,3.46,s*.222),q(hi+.19,3.46,s*.222),.18,.59);
      panel(s<0?label:back,...q(center,3.209,s*.323),2.17,.52,...normal);
      beam(k.glow,q(lo+.25,3.144,s*.244),q(hi-.25,3.144,s*.244),.077,.05);
      for(const u of [lo+.18,hi-.18])beam(k.amber,q(u,3.345,s*.343),q(u,3.594,s*.343),.109);
    }
    beam(k.stripe,q(lo,.017),q(hi,.017),.29,.024);
    const [x,,z]=q(center);lampSites.push({x,y:y+2.9,z,power:1.45});
  }
  const header=layout.boxes.find(b=>b.id==='pump-head');
  box(k.zinc,header.min,header.max);
  panel('pump',50,3.42,58.96,3.56,.89,0,-1);
  panel('Truss',50,3.18,59.207,2.46,.61,0,1);
  function floor(f){
    const {top,x0,x1,z0,z1,ya,yb,id,ceiling}=f,w=x1-x0,d=z1-z0;
    const stairs=ya!==yb;
    const m=stairs||id==='truss'||id==='winch-deck'?k.grate:f.surface==='pipe_gallery_metal_reverb'?k.deck:k.plate;
    polygon(m,top,up);
    polygon(k.iron,top.map(p=>lift(p,-.55)),down,.62);
    for(let j=0;j<4;j++){
      const a=top[j],b=top[(j+1)%4];
      beam(k.iron,lift(a,-.27),lift(b,-.27),.12,.54);
      beam(k.steel,lift(a,-.54),lift(b,-.54),.17,.08);
    }
    if(stairs){
      const lat=f.axis==='x',length=lat?w:d,width=lat?d:w;
      const at=(u,v,h)=>lat?[x0+u,h,z0+v]:[x0+v,h,z0+u];
      const steps=Math.ceil(Math.abs(ya-yb)/.156),run=length/steps,rise=(yb-ya)/steps;
      for(let i=0;i<steps;i++){
        const a=i*run,b=a+run,y=ya+rise*i+Math.max(0,rise)+.007;
        const edge=rise>0?a:b;
        polygon(k.grate,[at(a,.095,y),at(b,.095,y),at(b,width-.095,y),at(a,width-.095,y)],up);
        const l=at(edge,.095,y),r=at(edge,width-.095,y);
        polygon(k.dark,[l,r,lift(r,-Math.abs(rise)),lift(l,-Math.abs(rise))],lat?[-Math.sign(rise),0,0]:[0,0,1]);
        beam(i%5?k.steel:k.yellow,l,r,.05,.022);
      }
      for(const v of [.08,width-.08]){
        const point=(u,h)=>at(u,v,ya+h+u/length*(yb-ya));
        beam(k.yellow,point(0,1.05),point(length,1.05),.082);
        beam(k.dark,point(0,.12),point(length,.12),.129,.26);
        for(let u=.3;u<length;u+=1.96)beam(k.yellow,point(u,0),point(u,1.05),.053);
      }
    }else{
      for(const s of sides){
        const x=(x0+x1+s*(w-1.5))/2,z=(z0+z1+s*(d-1.5))/2;
        pad(k.yellow,x,ya+.008,(z0+z1)/2,.074,d-1.45);
        pad(k.yellow,(x0+x1)/2,ya+.009,z,w-1.45,.074);
      }
    }
    if(!ceiling)return;
    const p=(x,z,v=0)=>[x,layout.grade(f,x,z)+ceiling+v,z];
    const nx=Math.max(1,Math.round(w/5.7)),nz=Math.max(1,Math.round(d/5.7));
    for(let iz=0;iz<nz;iz++){
      const z=z0+d*(iz+.5)/nz;
      lids.beam(k.iron,p(x0,z,-.1),p(x1,z,-.1),.16,.22);
      for(let ix=0;ix<nx;ix++){
        const x=x0+w*(ix+.5)/nx,span=Math.min(3,w/nx-.7);
        const light=(s,v,t=0)=>p(x+s*span/2,z+t,v);
        lids.beam(k.dark,light(-1,-.24),light(1,-.24),.44,.15);
        for(const t of [-.11,.11])lids.beam(k.glow,light(-1,-.33,t),light(1,-.33,t),.092,.04);
        lampSites.push({x,y:p(x,z,-.53)[1],z,power:ceiling>6?6:1.72});
      }
    }
    for(const dx of [.6,1.04,1.38]){
      const x=x0+dx;
      lids.beam(dx===.6?k.steel:dx===1.04?k.rust:k.blue,p(x,z0,-.38),p(x,z1,-.38),.193,.196);
      for(let z=z0+.4;z<z1;z+=2.7)lids.beam(k.iron,p(x,z,-.03),p(x,z,-.5),.087);
    }
  }
  for(const f of layout.floors)floor(f);
  for(const x of [88.1,91.2]){
    const face=[[x,6,28],[x,9.45,28],[x,6,37.5]];
    polygon(k.zinc,face,[x<90?-1:1,0,0]);
    beam(k.dark,[x,6.16,28],[x,6.16,36.55],.065,.32);
  }
  cube(k.iron,89.65,6,28,3.1,3.43,.07);
  cube(k.dark,89.65,6,27.95,3.1,.35,.09);
  for(let x=65;x<91;x+=4.2)beam(k.iron,[x,7.46,18.23],[x,8.96,20.82],.155);
  for(const x of [72,86]){
    cube(k.iron,x,10.66,18.307,2.17,2.17,.291);
    panel('sectorB',x,10.693,18.466,2.1,2.1,0,1);
  }
  for(const r of layout.roofs){
    lids.polygon(k.zinc,r.base,down,.82);lids.polygon(k.zinc,r.top,up);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,a=r.base[i],b=r.base[j];
      lids.polygon(k.white,[a,b,r.top[j],r.top[i]],[a[2]-b[2],0,b[0]-a[0]]);
    }
  }
  const kit={T,draw,lids,layout,k,cube,pipe,pad,panel,quad,lampSites,spill};
  rig09Structure(kit);
  rig09Utilities(kit);
  addRig09Machinery(kit);
  rig09Freight(G,kit,inventory);
  rig09DeckDetails(kit);
  rig09SupplyVessel(kit);
  const update=rig09Windsock(kit,root);
  rig09Contact(T,layout,k,spill);
  const roof=new T.Group();root.add(roof);
  const a=draw.build(root),b=lids.build(roof);
  rig09PackStatic(T,root);rig09PackStatic(T,roof);
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.name='rig09/'+o.material.name;
    if([k.glow,k.cool,k.amber,k.signs.material,k.glass,k.service.paint,k.service.lit,k.service.windowGlass].includes(o.material))o.castShadow=false;
  });
  return {staticDraws:a.draws+b.draws,triangles:a.triangles+b.triangles,wallBands,inventory,lampSites,update,
    cutaway(c){roof.visible=!c;}};
}

// Jacket, utility galleries and service steelwork. The support frames sit in
// the negative space between decks. No scenic floor is added to navigation.
function rig09Structure({T,layout,draw,lids,k,cube,pipe,pad,panel,quad,lampSites}){
  const {beam,polygon}=draw,sides=[-1,1];
  const post=(m,x,z,lo,hi,r)=>pipe(m,[x,lo,z],[x,hi,z],r,16);
  const stencil=(key,x,y,z,w,d=w)=>polygon(k.signs.material,quad(x,y,z,w,d),[0,1,0],1,k.signs.charts[key]);
  function rail(x,z,X,Z,y){
    const count=Math.ceil(Math.hypot(X-x,Z-z)/2.45);
    for(let i=0;i<=count;i++)cube(k.yellow,x+(X-x)*i/count,y,z+(Z-z)*i/count,.066,1.1,.066);
    for(const h of [.58,1.1])beam(k.yellow,[x,y+h,z],[X,y+h,Z],.066);
  }
  // Diagonal bays on the outside of each bank of trestles.
  function web([x,z],[X,Z],lo,hi,bays,m=k.iron,w=.28){
    const p=(i,y)=>[x+(X-x)*i/bays,y,z+(Z-z)*i/bays];
    for(const y of [lo,hi])beam(m,p(0,y),p(bays,y),w,w*1.3);
    for(let i=0;i<bays;i++){
      beam(m,p(i,lo),p(i,hi),w);
      const a=i%2?hi:lo,b=i%2?lo:hi;
      beam(m,p(i,a),p(i+1,b),w*.7);
    }
    beam(m,p(bays,lo),p(bays,hi),w);
  }
  for(const [x,z,y] of layout.legs){
    const r=y>0?.86:.5;
    post(k.rust,x,z,-8,-4.82,r);
    post(k.yellow,x,z,-4.82,y-.33,r);
    for(const h of [-4.9,y-.98])post(k.iron,x,z,h,h+.27,r+.12);
  }
  for(const [x,z,X,Z,y] of [[10,26,33,50,6],[66,20,90,44,6],[40,8,58,22,10],
    [36,38,63,56,.5],[36,60,84,68,.5],[14,65,32,69,.5]]){
    for(const t of [z,Z]){
      web([x,t],[X,t],-4.14,-.54,Math.ceil((X-x)/6),k.yellow,.355);
      if(y>1)web([x,t],[X,t],-.38,y-.6,5);
    }
    for(const u of [x,X]){
      web([u,z],[u,Z],-4.21,-.61,Math.ceil((Z-z)/5),k.yellow);
      if(y>1)web([u,z],[u,Z],-.45,y-.58,5);
    }
  }
  // The flight and production decks shelter two sealed accommodation and
  // power modules. Deck-edge maintenance balconies wrap the corrugated skins.
  function service(x,z,w,d,y,h,front=true){
    cube(k.zinc,x,y,z,w,h,d);
    for(const s of sides){
      const t=z+s*d/2;
      cube(k.dark,x,y,t,w,.35,.082);
      cube(k.iron,x,y+h-.22,t,w,.24,.25);
      cube(k.blue,x,y+.41,t,w,.28,.057);
      for(let u=x-w/2+.17;u<x+w/2;u+=3.7){
        cube(k.iron,u,y+.34,t,.154,h-.34,.245);
        if(u>x+w/2-2.3)continue;
        cube(k.dark,u+1.64,y+1.73,t+s*.07,1.95,1.22,.14);
        cube(k.glass,u+1.64,y+1.82,t+s*.157,1.8,1.04,.05);
        cube(k.steel,u+1.64,y+1.82,t+s*.193,.06,1.04,.04);
        cube(k.glow,u+1.64,y+2.77,t+s*.196,1.73,.048,.056);
      }
      const u=x+s*w/2;
      cube(k.dark,u,y,z,.08,.35,d);
      cube(k.blue,u,y+.42,z,.074,.28,d);
      for(let v=z-d/2;v<=z+d/2;v+=3.7)cube(k.iron,u,y+.35,v,.21,h-.35,.14);
      if(front){
        cube(k.iron,x,y-.21,t+.6*s,w+2.54,.23,1.4);
        rail(x-w/2-1.22,t+1.24*s,x+w/2+1.22,t+1.24*s,y);
        cube(k.iron,u+.64*s,y-.2,z,1.28,.2,d);
        rail(u+1.22*s,z-d/2-1.24,u+1.22*s,z+d/2+1.24,y);
      }
    }
  }
  service(49,15,16,13,5.16,4.25);
  service(49,15,16,13,.72,4.16);
  service(22,37,19,17,.64,4.65);
  service(78,32,19,20,.58,4.65);
  for(const [x,z,w,d] of [[22,38,27.7,27.7],[78,32,27.7,27.7],[49,15,21.7,17.7]]){
    cube(k.iron,x,-.02,z,w,.47,d);
    rail(x-w/2,z+d/2,x+w/2,z+d/2,.47);
  }
  for(const [x,z,X,Z] of [[12,64,12,70],[12,64,34,64],[34,59,86,59],[34,70,86,70],[86,59,86,70],
    [12,70,34,70],[39,36,61,36]])web([x,z],[X,Z],-3.84,-.13,Math.ceil(Math.hypot(x-X,z-Z)/5));
  // A second bank of cross-bracing supports the elevated bridge. Stop the
  // diagonal members at the three open stair mouths.
  for(const z of [35.87,45.13]){
    for(const [x,X] of z<40?[[36,45.9],[52.1,64]]:[[36,46.9],[53.1,64]])
      web([x,z],[X,z],5.8,9.94,4,k.steel,.226);
    beam(k.iron,[36,10.03,z],[64,10.03,z],.29,.26);
  }
  for(let i=0;i<=8;i++){
    const x=36+3.5*i;
    beam(k.iron,[x,10,35.9],[x,10,45.1],.18,.22);
    if(i<8)beam(k.steel,[x,10.03,i%2?36:45],[x+3.5,10.03,i%2?45:36],.131,.13);
    if(i%2===1){
      lampSites.push({x,y:9.21,z:40.54,power:1.5,color:0xc0e6ff});
    }
  }
  // Hydrocarbon mains and pipe shoes under the exposed upper stairs.
  for(const [x,z,X,Z,r] of [[22,50,22,62,.33],[34,51,34,59,.35],[77,45,77,59,.39],
    [83,45,83,59,.36],[36,26,64,26,.33],[36,31,64,31,.28],[36,34,64,34,.31]]){
    const along=x===X,len=along?Z-z:X-x;
    for(let j=0;j<3;j++){
      const p=t=>[x+(along?j*.96:t),2.86+j*.29,z+(along?t:j*.77)];
      pipe(j===1?k.iron:k.steel,p(0),p(len),r,12);
      for(let t=.6;t<len-.3;t+=3.9){
        pipe(k.dark,p(t),p(t+.133),r+.064,12);
        pipe(k.rust,p(t+.18),p(t+.27),r+.044,12);
      }
    }
    web([x,z],[X,Z],.53,2.29,Math.ceil(len/3.7),k.iron,.18);
    if(x===22)for(let j=0;j<3;j++){
      const a=x+j*.96;
      post(k.steel,a,Z,-1,2.86+j*.29,.33);post(k.iron,a,Z,1.21,1.43,.415);
      cube(k.iron,a,-1.3,Z,1.05,.48,1.31);
    }
  }
  for(const x of [32.5,65.88]){
    cube(k.iron,x,-.04,55,5.2,.43,8.2);rail(x-2.48,51,x-2.48,59,.39);
    for(const dx of [-1.38,0,1.38]){
      post(k.steel,x+dx,55,.39,4.9,.582);
      post(k.blue,x+dx,55,3.4,3.82,.59);
      post(k.iron,x+dx,55,4.82,5.12,.636);
      post(k.steel,x+dx,55,5.1,5.54,.19);
    }
    pipe(k.iron,[x-1.6,5.54,55],[x+1.6,5.54,55],.21);
  }

  // Quay buildings flank the central ramp. Leave the throat of A Long
  // completely open. Fender piles and cleats run down to the water.
  for(const x of [42.6,57.4]){
    service(x,75,8.64,9.92,-4,5.08,false);
    cube(k.iron,x,1.04,75,8.95,.21,10.18);
    for(const u of [-2.4,0,2.4]){
      cube(k.blue,x+u,1.24,75,1.89,1.13,6);
      cube(k.iron,x+u,2.36,75,2.05,.17,6.2);
      for(let j=0;j<8;j++)cube(k.dark,x+u,1.37+j*.108,78.02,1.56,.064,.08);
    }
    if(x>50){
      cube(k.dark,x,-.48,80.11,4.48,1.19,.093);
      panel('cargo',x,-.425,80.17,4.36,1.09,0,1);
    }else{
      for(let j=0;j<4;j++)cube(k.stripe,x-2.85+j*1.87,-.58,80.084,1.68,.27,.064);
    }
  }
  for(let i=0;i<=10;i++){
    const x=38+i*2.6;
    cube(k.rust,x,-6.8,96.08,.37,2.86,.44);
    cube(k.rubber,x,-6.47,96.32,.31,2.48,.21);
    cube(k.stripe,x,-4.38,96.336,.43,.39,.2);
  }
  for(const x of [39,44,58,63]){
    post(k.iron,x,95.6,-4,-3.88,.26);
    post(k.yellow,x,95.6,-3.88,-3.43,.146);
    post(k.black,x,95.6,-3.43,-3.36,.21);
  }
  // Flight operations and glazing. The outward flare of the cab gives
  // sloping reflection bands, with a separate physical base at deck level.
  const X=55.5,Z=10.8;
  cube(k.zinc,X,10,Z,5.4,4.8,5.4);
  cube(k.dark,X,10,Z,5.44,.35,5.44);
  cube(k.iron,X,14.3,Z,6.75,.31,6.75);
  for(const s of sides){
    for(const t of sides)cube(k.iron,X+s*2.68,10.35,Z+t*2.68,.19,4.52,.19);
    rail(X-3.32,Z+3.32*s,X+3.32,Z+3.32*s,14.62);
    rail(X+3.32*s,Z-3.32,X+3.32*s,Z+3.32,14.62);
  }
  for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const at=(u,h,r)=>[X+nx*r+nz*u,h,Z+nz*r-nx*u];
    const pt=(i,hi)=>at((i-2)*(hi?1.6:1.31),hi?17.25:15.09,hi?3.2:2.62);
    for(let i=0;i<4;i++){
      polygon(k.service.windowGlass,[pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1)],[nx,-.2,nz],1,k.service.charts['cabin'+i]);
      beam(k.white,pt(i,0),pt(i,1),.116);
      beam(k.glow,pt(i,0),pt(i+1,0),.037);
    }
    const n=at(0,13.02,2.74);panel('derrick',...n,3.9,.975,nx,nz);
    const door=at(-.96,10.35,2.747);
    cube(k.iron,...door,nx?.12:1.37,2.25,nx?1.37:.12);
    cube(k.blue,...at(-.96,10.37,2.821),nx?.052:1.2,2.14,nx?1.2:.052);
    cube(k.glass,...at(-.96,11.64,2.852),nx?.039:.56,.57,nx?.56:.039);
    panel('hazard',...at(.64,11.36,2.734),.61,.61,nx,nz);
  }
  cube(k.white,X,14.61,Z,5.39,.49,5.39);cube(k.white,X,17.24,Z,6.86,.26,6.86);
  for(const [x,z,h] of [[54,10,4.85],[57,11,2.8],[55,13,1.9]]){
    post(k.steel,x,z,17.48,17.5+h,.058);
    for(const v of [h*.5,h*.76])cube(k.iron,x,17.5+v,z,1.57,.057,.09);
    post(k.amber,x,z,17.5+h,17.69+h,.078);
  }
  stencil('flight',45,10.018,13.1,12.6);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    post(k.glow,45+6.45*Math.cos(a),13.1+6.45*Math.sin(a),10,10.031,.125);
  }
  // Site lines depict the actual plant rectangles. A small centre emblem
  // stays in a clear work aisle on each floor.
  for(const [letter,site] of Object.entries(layout.sites)){
    const {min:a,max:b}=site,w=b.x-a.x,d=b.z-a.z,cx=(a.x+b.x)/2,cz=(a.z+b.z)/2;
    for(const x of [a.x,b.x])pad(k.red,x,6.014,cz,.108,d);
    for(const z of [a.z,b.z])pad(k.red,cx,6.015,z,w,.108);
    stencil(letter,letter==='A'?24.4:79.6,6.021,letter==='A'?40.45:32.5,5.77);
  }
  panel('sectorB',64.445,8.87,27.25,2.54,2.54,1,0,lids);
  panel('sectorB',91.55,8.93,36.75,2.56,2.56,-1,0);
  panel('sectorB',82,9.13,46.46,3.32,3.32,0,1,lids);
  panel('pump',58,2.37,70.37,4.32,1.08,0,1);
  panel('egress',42,2.59,69.65,3.24,.81,0,-1);
  for(const [x,z,y] of [[12,49,6],[34,32,6],[39,8,10],[59,23,10],[39,95,-4],[63,95,-4],[13,65,.5]]){
    post(k.iron,x,z,y,y+4,.078);cube(k.dark,x,y+4,z,1.49,.33,.47);
    for(const dx of [-.39,.39])cube(k.glow,x+dx,y+3.96,z,.66,.26,.5);
    lampSites.push({x,y:y+3.8,z,power:3.95});
  }
}

// Reuse the port's supply inventory. Measure the complete model before
// fitting it to the collider, including the runners below each pallet.
function rig09Freight(G,{T,layout,draw,k,cube,panel,pad},inventory){
  const catalog=new Map(window.portProps.map(p=>[p.id,p])),models=new Map(),finishes=new Map();
  function fit(id,x,y,z,w,h,d){
    if(!models.has(id)){
      const obj=window.buildPortInventoryProp(G,catalog.get(id),'industrial');
      const bounds=new T.Box3().setFromObject(obj);
      models.set(id,{obj,center:bounds.getCenter(new T.Vector3()),size:bounds.getSize(new T.Vector3()),base:bounds.min.y});
    }
    const {obj,center,size,base}=models.get(id),sx=w/size.x,sy=h/size.y,sz=d/size.z;
    obj.scale.set(sx,sy,sz);obj.position.set(x-center.x*sx,y-base*sy,z-center.z*sz);
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial)return m;
      if(!finishes.has(m)){
        const local=m.clone();local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'rig09-freight';
        finishes.set(m,local);
      }
      return finishes.get(m);
    });
    inventory[id]=(inventory[id]||0)+1;
  }
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    const sides=[-1,1];
    if(kind==='crate'){
      fit('crate_wood',x,y,z,w,h,d);
      for(const s of sides){
        panel('load',x,y+h*.47,z+s*(d/2+.011),.53,.265,0,s);
        for(const j of sides)cube(k.iron,x+j*w*.285,y+.004,z+s*d*.5,.046,h,.026);
        pad(k.iron,x+s*w*.285,y+h+.01,z,.046,d);
      }
    }else if(kind==='container'){
      const mat=x>55||x===32?k.blue:k.rust;
      cube(mat,x,y,z,w-.08,h,d-.08);
      for(const s of sides){
        for(const j of sides)cube(k.iron,x+j*(w/2-.056),y,z+s*(d/2-.056),.128,h,.128);
        for(const v of [y,y+h-.14]){
          cube(mat,x,v,z+s*(d/2-.045),w-.11,.14,.108);
          cube(mat,x+s*(w/2-.046),v,z,.105,.14,d-.1);
        }
        for(let u=-2.74;u<2.8;u+=.242){
          if(w>d)cube(mat,x+u,y+.12,z+s*(d/2-.043),.118,h-.24,.089,.89);
          else cube(mat,x+s*(w/2-.043),y+.12,z+u,.089,h-.24,.118,.89);
        }
        for(const u of [-.86,-.28,.28,.86]){
          const dx=w>d?s*(w/2+.005):u,dz=w>d?u:s*(d/2+.005);
          cube(k.steel,x+dx,y+.23,z+dz,.051,h-.46,.051);
          for(const v of [.38,1.91])cube(k.dark,x+dx,y+v,z+dz,.083,.122,.083);
        }
        if(w>d)panel('cargo',x,y+1.02,z+s*(d/2+.015),3.17,.79,0,s);
        else panel('cargo',x+s*(w/2+.015),y+1.02,z,3.17,.79,s,0);
      }
    }else if(['barrel','barrel-red','pallet_stack','generator'].includes(kind)){
      fit(kind,x,y,z,w,h,d);
    }
  }
}

// Process manifolds and the pump-house return line. Branches descend only
// within the respective machine footprints, never into an adjacent aisle.
function rig09Utilities({layout,k,pipe,cube,lampSites,draw}){
  function run(x,X,z,h,r,material=k.steel){
    const p=u=>[u,h,z];
    pipe(material,p(x),p(X),r,14);
    for(let u=x+.8;u<X-.25;u+=3.6){
      pipe(k.iron,p(u-.11),p(u+.025),r+.047,14);
      pipe(k.rust,p(u+.04),p(u+.105),r+.032,14);
    }
  }
  for(const z of [22.7,35.8,42.5]){
    run(64.1,91.84,z,9.92,.174);
    run(64.1,91.84,z+.47,10.23,.128,k.iron);
    for(let x=66;x<91;x+=5.68){
      cube(k.dark,x,9.66,z+.19,.072,.092,1.01);
      for(const s of [-.26,.72])cube(k.iron,x,9.73,z+s,.042,4.76,.042);
    }
  }
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind==='separator'){
      const u=w>d?x-.86:x,v=w>d?z:z-.86;
      pipe(k.iron,[u,8.43,v],[u,9.92,v],.118,14);
      if(w<d){
        const dest=z<37?35.8:42.5;
        pipe(k.iron,[u,9.92,v],[u,9.92,dest],.131,12);
      }
      for(const h of [8.87,9.67])pipe(k.steel,[u,h,v],[u,h+.083,v],.167,14);
    }
    if(kind==='pump'){
      const u=x+1.07;
      pipe(k.iron,[u,y+.93,z],[u,3.68,z],.105);
      pipe(k.red,[u,2.46,z],[u,2.68,z],.125);
      if(z!==40)run(x<64?34.15:64.15,x<64?63.85:85.85,z,3.68,.129);
      else if(x===46)run(39.15,60.85,z,3.68,.129);
      for(const side of [-1,1]){
        const xx=u+side*1.76;
        cube(k.iron,xx,3.47,z,.074,1.31,.082);
        cube(k.steel,xx,3.47,z,.19,.07,.41);
      }
    }
  }
  for(const x of [42,58]){
    for(const [i,m] of [k.iron,k.steel,k.red].entries()){
      const u=x-2.24+.42*i;
      pipe(m,[u,3.91,36.2],[u,3.91,69.8],.139,12);
      for(let z=37;z<69;z+=3.55)pipe(k.dark,[u,3.91,z],[u,3.91,z+.09],.181,12);
    }
    for(let z=37;z<69;z+=5.5){
      cube(k.iron,x-1.78,3.66,z,1.63,.088,.13);
      for(const t of [-2.49,-1.05])cube(k.steel,x+t,3.68,z,.07,1.09,.09);
    }
  }
  for(const x of [65.6,72,78,87]){
    for(const z of [23.9,34.5]){
      cube(k.dark,x,10.02,z,2.27,.16,.36);cube(k.glow,x,9.97,z,2.07,.059,.164);
      for(const u of [-.92,.92])cube(k.iron,x+u,10.16,z,.04,4.33,.04);
      lampSites.push({x,y:9.74,z,power:2.05});
    }
  }
  // The exhausts and return headers above the processing hall stay outside
  // the fighting volume, with painted collars and a turned rain cap.
  for(const z of [35,37]){
    pipe(k.iron,[92.64,4,z],[92.64,17.42,z],.31,18);
    pipe(k.steel,[92.64,17.39,z],[93.24,18.03,z],.31,18);
    for(let h=6;h<17;h+=2.18){
      pipe(k.dark,[92.64,h,z],[92.64,h+.12,z],.37,18);
      if(h<14)cube(k.iron,92.28,h,z,.71,.146,.169);
    }
  }
  for(const [x,z] of [[17,49.6],[28,68],[50,62.4],[72,56]]){
    const f=layout.at(x,z),y=layout.grade(f,x,z);
    if(f.ya===f.yb){
      for(const i of [-1,0,1])draw.beam(k.yellow,[x-.39,y+.026,z+i*.57+.31],[x,y+.026,z+i*.57],.096,.02);
      for(const i of [-1,0,1])draw.beam(k.yellow,[x+.39,y+.026,z+i*.57+.31],[x,y+.026,z+i*.57],.096,.02);
    }
  }
}

export { buildRig09Art };
