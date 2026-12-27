import {faces} from './layout.js';

const raise=([x,y,z],h)=>[x,y+h,z];
const between=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
// Render a shallow stone nosing centred on the native continuous stair grade.
// Match the kickplate cuts to these same treads, including the sloping guards.
const risers=(a,b)=>Math.ceil(Math.abs(a[1]-b[1])/.185);
function stair(mesh,k,s){
  const {top:t,axis}=s, end=axis===2?1:3;
  const n=risers(t[0],t[end]);
  const drop=(t[0][1]-t[end][1])/n,sign=Math.sign(drop);
  for(let i=0;i<n;i++){
    const a=between(t[0],t[end],i/n),b=between(t[4-end],t[2],(i+1)/n);
    const y=(a[1]+b[1])/2;
    mesh.box(k.darkStone,a[0],y-.225,a[2],b[0],y-.048,b[2]);
    if(['town-stairs','church-grade','pier','yard-stairs'].includes(s.id)&&
      (sign>0?i<n-1:i>0)&&(n<=10||i%3===1)){
      const run=2-axis,normal=[0,0,0],h=Math.abs(drop)-.057;
      normal[axis]=sign;
      const count=Math.round((b[run]-a[run]-.42)/(8*h));
      function at(j,up){
        const v=[0,y-.051-h+up*h,0];
        v[axis]=(sign>0?b:a)[axis]+sign*.004;
        v[run]=a[run]+.21+(b[run]-a[run]-.42)*j/count;
        return v;
      }
      for(let j=0;j<count;j++)mesh.face(k.ceramics.art,
        [at(j,0),at(j+1,0),at(j+1,1),at(j,1)],normal,1,k.ceramics.border);
    }
    a[axis]-=.013;b[axis]+=.013;
    mesh.box(k.limestone,a[0],y-.048,a[2],b[0],y,b[2],{shade:1-.08*(i%3)});
  }
}

// Replace the slab's top face exactly. No second floor behind the joints.
function deck({top,id,material},k,{face}){
  const [x,y,z]=top[0],[X,,Z]=top[2],up=[0,1,0];
  function patch(m,a,b,c,d,tone=1,uv){
    if(a<c&&b<d)face(m,[[a,y,b],[a,y,d],[c,y,d],[c,y,b]],up,tone,uv);
  }
  function inlay(u,v,U,V){
    patch(k[material],x,z,X,v);
    patch(k[material],x,V,X,Z);
    patch(k[material],x,v,u,V);
    patch(k[material],U,v,X,V);
    patch(k.pavement,u,v,U,V);
  }
  if(id==='court')inlay(60.2,6.2,71.8,16.8);
  else if(id==='store')inlay(68.15,66.15,79.85,75);
  else if(material==='wood'){
    const count=Math.round((X-x)/.293);
    for(let i=0;i<count;i++){
      const a=x+(X-x)*i/count,b=x+(X-x)*(i+1)/count;
      const join=z+(Z-z)*(.5+.18*Math.sin(5.51*i));
      for(const [start,end] of [[z,join-.009],[join,Z]]){
        const u=i*.37+start,v=.74*i+start+1.8*Math.sin(i*23.032);
        const p=u+b-a-.009,q=v+(end-start)*(1+.14*Math.sin(i*13.17));
        patch(k.wood,a,start,b-.009,end,.84+.12*Math.sin(i*3.78+v),[[u,v],[u,q],[p,q],[p,v]]);
      }
      patch(k.shadow,a,join-.009,b-.009,join);
      patch(k.shadow,b-.009,z,b,Z);
      for(const v of [z+.31,Z-.31]){
        const u=a+.067;
        face(k.iron,[[u-.013,y+.003,v],[u,y+.003,v+.014],[u+.013,y+.003,v],[u,y+.003,v-.014]],up);
      }
    }
  }else if(id==='beach'){
    // A sunken border of old wharf setts. The sand laps across the
    // innermost course. Leave the stair and jetty thresholds clear.
    const path=[[x,z],[X,z],[X,Z],[38,Z],[34,Z],[x,Z],[x,86],[x,z]];
    const centre=[(x+X)/2,y,(z+Z)/2];
    for(let j=0;j<path.length-1;j++){
      const [a,b]=path[j],[c,d]=path[j+1];
      const count=Math.ceil(Math.hypot(a-c,b-d)/.36);
      const point=(i,inset)=>{
        const [u,v]=between(path[j],path[j+1],i/count);
        const drift=i===0||i===count?0:.152*Math.sin(i*1.72+j)+.072*Math.cos(4.64*i);
        return between([u,y,v],centre,inset?(.44+drift)/6:0);
      };
      for(let i=0;i<count;i++){
        const A=point(i,true),B=point(i+1,true);
        const stone=j!==3&&j!==6;
        face(stone?k.cobble:k.gravel,[point(i),point(i+1),B,A],up,stone?.84:1);
        face(k.gravel,[A,B,centre],up);
      }
    }
  }else if(id==='arch'||id==='low'){
    // Dark edge stones mark the walking lane on both spans.
    for(const v of [z,Z-.63]){
      patch(k.darkStone,x,v,X,v+.63);
    }
    patch(k[material],x,z+.63,X,Z-.63);
  }else face(k[material],top,up);
}

export function masonry(layout,k,mesh){
  const {box,beam,face}=mesh,baseboards=[];
  for(const s of layout.slabs){
    const wall=s.kind==='wall',floor=s.kind==='floor';
    faces(s,(p,n,side)=>{
      const m=k[s.material];
      if(side==='top'&&floor){
        if(!s.stairs)deck(s,k,mesh);
        return;
      }
      const sideWall=floor&&side==='side';
      const finish=sideWall&&s.material!=='wood'?k.darkStone:m;
      face(finish,p,n,side==='bottom'?.62:sideWall?.79:1);
      if(side!=='side'||!wall)return;
      const normal=n.map(v=>v/Math.hypot(...n));
      const offset=v=>v.map((q,i)=>q+normal[i]*.009);
      const a=offset(p[0]),b=offset(p[1]);
      // Mitre the shallow projection so the substrate never shows through
      // a light-coloured line where two returns meet.
      if(s.id!=='parapet'){
        const along=n[0]?2:0,t=Math.sign(b[along]-a[along])*.009;
        a[along]-=t;b[along]+=t;
      }
      const stepped=s.stepped&&a[1]!==b[1];
      const count=stepped?risers(a,b):1;
      for(let i=0;i<count;i++){
        const l=between(a,b,i/count),r=between(a,b,(i+1)/count);
        if(stepped)l[1]=r[1]=(l[1]+r[1])/2;
        const strip=[l,r,raise(r,.35),raise(l,.35)];
        baseboards.push(strip);
        face(k.darkStone,strip,n,.67);
        face(k.darkStone,[raise(l,.318),raise(r,.318),strip[2],strip[3]].map(offset),n,1.23);
      }
    });
    if(s.stairs)stair(mesh,k,s);
    if(wall&&!['house','nave','store','parapet'].includes(s.id)){
      const [x,y,z]=s.top[0],[X,,Z]=s.top[2];
      box(k.limestone,x-.06,y-.135,z-.06,X+.06,y+.03,Z+.06);
    }
  }
  for(const {a,b,h,style} of layout.rails){
    const quay=style==='quay';
    const mat=style==='timber'||quay?k.wood:k.iron;
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.ceil(length/1.92);
    beam(style==='timber'?k.wood:k.limestone,raise(a,h),raise(b,h),style==='stone'?.22:.14,.05);
    for(const y of [(h+1.22)/2,1.22])beam(mat,raise(a,y),raise(b,y),.044,.042);
    for(let i=0;i<=n;i++){
      const p=between(a,b,i/n);
      if(quay){
        beam(k.wood,raise(p,h),raise(p,1.36),.089,.089,9);
        for(const y of [.58,1.14,1.28])beam(k.iron,raise(p,y),raise(p,y+.047),.098,.098,9);
      }else beam(mat,raise(p,h),raise(p,1.29),.056);
      if(style==='iron'||style==='quay'){
        const r=quay?.096:.065;
        beam(k.brass,raise(p,1.13),raise(p,1.177),r,r,quay?9:4);
        if(!quay)beam(k.enamel,raise(p,1.26),raise(p,1.34),.078);
      }
      if(style==='iron'&&i<n)for(let j=1;j<7;j++){
        const q=between(a,b,(i+j/7)/n);
        beam(mat,raise(q,h),raise(q,1.22),.014);
      }
    }
  }
  return baseboards;
}
