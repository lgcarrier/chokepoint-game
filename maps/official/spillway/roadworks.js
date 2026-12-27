// Maintenance paint and cast iron fittings on the surveyed decks.
// Elevations on the outer strips interpolate the two neighbouring stations.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const span=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]);
const up=[0,1,0];
const lift=([x,y,z],dy)=>[x,y+dy,z];
export function roadworks(k,m,layout){
  pavementPaint(k,m,layout);
  const {box,beam,face,lathe}=m;
  const {black,steel,dark,white,yellow,red,concrete}=k;
  function strip(mat,a,b,c,d,h,shade=1){
    face(mat,[a,b,d,c].map(p=>lift(p,h)),up,shade);
  }
  const at=(point,d)=>[point.x+d*point.nx,12,point.z+d*point.nz];
  // Continue the road from the south gate around the transformer plinths.
  // The surface is still the A yard's concrete, with a sealed service lane.
  const bends=[[17.04,44,1.98],[17.04,43.6,1.97]];
  function arc(x,z,r,a,b,w,W){
    for(let i=1;i<=14;i++){
      const t=i/14,u=(a+(b-a)*t)*Math.PI/2;
      bends.push([x+r*Math.cos(u),z+r*Math.sin(u),w+(W-w)*t]);
    }
  }
  arc(19.29,43.6,2.25,2,3,1.97,1.66);
  bends.push([24.3,41.35,1.66]);
  arc(24.3,38.05,3.3,1,0,1.66,1.59);
  bends.push([27.6,24.4,1.8]);
  arc(30,24.4,2.4,2,3,1.8,2.36);
  let prev;
  for(const [i,[x,z,w]] of bends.entries()){
    const a=bends[Math.max(0,i-1)],b=bends[Math.min(bends.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    const p={x,z,w,nx:-dz/l,nz:dx/l};
    if(!i){p.nx=1;p.nz=0;}
    if(i===bends.length-1){p.nx=0;p.nz=1;}
    if(prev){
      strip(concrete,at(prev,-prev.w),at(prev,prev.w),at(p,-w),at(p,w),.008,.57);
      for(const s of [-1,1]){
        strip(white,at(prev,s*(prev.w-.22)),at(prev,s*(prev.w-.14)),
          at(p,s*(w-.22)),at(p,s*(w-.14)),.016,.63);
      }
    }
    prev=p;
  }
  for(let i=0;i<8;i++)box(white,26.26+.36*i,12.012,26.63,26.47+.36*i,12.018,28.23,{shade:.81});
  for(const [idx,run] of layout.roads.entries()){
    for(let i=1;i<run.length;i++){
      const [a,edge]=run[i-1],[c,d]=run[i],length=span(a,c);
      const b=idx===1&&a[0]===32?[32,4,56]:edge;
      const at=(u,w)=>mix(mix(a,b,w),mix(c,d,w),u);
      if(i%2===0){
        const joint=(t,u,mat,h)=>strip(mat,at(t/length,.04),at(t/length,.96),at(u/length,.04),at(u/length,.96),h);
        joint(.048,.16,dark,.009);joint(.063,.078,steel,.016);joint(.116,.142,steel,.016);
      }
      for(const s of [-1,1]){
        if((idx===0&&s===1&&i===3)||(idx===1&&(s===-1&&i===7||s===1&&i===4)))continue;
        const loc=(t,offset)=>at(t,s<0?offset:1-offset);
        strip(k.trim,loc(0,.01),loc(0,.047),loc(1,.01),loc(1,.047),.017,.74);
        for(let j=0;j<Math.floor(length/3.8);j++){
          const p=.18+j*3.8/length;
          const grate=(t,u,w,W,mat,h)=>strip(mat,loc(p+t/length,w),loc(p+t/length,W),loc(p+u/length,w),loc(p+u/length,W),h);
          grate(0,.78,.021,.047,black,.026);
          for(let a=0;a<13;a++)grate(.06*a,.06*a+.028,.022,.046,steel,.031);
        }
      }
    }
  }
  // Fitted circular utility lids, with a gravel-dark gasket and lifting eyes.
  for(const [x,y,z] of [[54.7,14,10.55],[37.3,4,50.2],[63.1,4,53.3],[56.8,14,21],
    [16,12,25.3],[27.8,12,32],[44.6,-8,99],[49.8,-8,94.3],[84.4,0,57.75],[78.6,0,38]]){
    lathe(dark,x,y+.017,z,[[0,.423],[.009,.418]],24);
    lathe(steel,x,y+.026,z,[[0,.392],[.003,.388]],24);
    lathe(dark,x,y+.029,z,[[0,.333],[.002,.329]],20);
    for(let j=-4;j<=4;j++){
      const d=Math.sqrt(.103-(.067*j)**2);
      box(steel,x+j*.067-.009,y+.031,z-d,x+j*.067+.009,y+.036,z+d);
    }
    for(const s of [-1,1])box(black,x-.05,y+.036,z+s*.224-.022,x+.05,y+.04,z+s*.224+.022);
  }
  for(const [x,y,z,X] of [[46,14,10,50.6],[62,14,7.69,67.8],[49.07,-8,90.26,53.34],[83.4,0,35,86.68],[49.2,-2,56.39,52.85],[53,14,17.4,56.64]]){
    box(dark,x,y+.009,z,X,y+.012,z+.22);
    for(let a=x;a<X;a+=.063)box(steel,a,y+.013,z+.018,a+.029,y+.018,z+.202);
  }
  // Two-tone loading zones on the apron and station service doors.
  for(const [x,y,z,w] of [[53.1,14,6.56,2.7],[65,14,6.56,4.7],[35,-8,91,4.76],[48.7,14,9.51,3.8]]){
    for(const s of [-1,1]){
      const a=x+s*w/2;
      box(yellow,a-.05,y+.009,z,a+.05,y+.013,z+2.18);
      box(yellow,Math.min(a,a-s*.64),y+.009,z+2.18,Math.max(a,a-s*.64),y+.013,z+2.28);
    }
    for(let a=x-w/2+.11;a<x+w/2-.65;a+=.44){
      strip(yellow,[a,y,z],[a+.22,y,z],[a+.39,y,z+.6],[a+.61,y,z+.6],.015,.78);
    }
  }
  // Drain stacks and marker plates at the expansion bays.
  for(const [l,r,z,y] of [[6.55,14.68,44,12],[19.86,29.53,44,12],[30.4,45.69,90.4,-8],
    [56.23,69.5,17.58,14],[6.5,29.48,18.47,12]]){
    const sign=z===17.58?-1:1;
    const Z=t=>z+t*sign;
    for(let a=l+.52;a<r-.3;a+=3.88){
      beam(steel,[a,y+.08,Z(.068)],[a,y+2.29,Z(.068)],.052,.052,8);
      for(const h of [.42,1.98])lathe(dark,a,y+h,Z(.068),[[0,.073],[.082,.073]],8);
    }
  }
  // The north gate is a narrow personnel checkpoint, with a rolling grille
  // parked in the lintel, paired tracks and paired status lights.
  for(const x of [51.89,57.11]){
    box(steel,x-.11,14,17.29,x+.11,17.56,18.23);
    for(let j=0;j<4;j++)box(yellow,x-.115,14.26+j*.3,17.28,x+.115,14.39+j*.3,18.24);
    for(const z of [17.22,18.31]){
      box(dark,x-.146,16,z-.076,x+.146,16.85,z+.076);
      for(let j=0;j<3;j++)beam([k.teal,yellow,red][j],[x,16.2+j*.23,z-.091],[x,16.2+j*.23,z+.091],.087,.087,12);
    }
  }
  beam(steel,[51.76,17.51,18.09],[57.23,17.51,18.09],.25,.25,14);
  // Switchgear buswork, fenced insulator rows and an overhead line to the
  // far bank. All the exposed cables are above the playable headroom.
  const cable=(a,b,drop,r)=>{
    let p=a;
    for(let j=1;j<=16;j++){
      const q=mix(a,b,j/16);q[1]-=4*drop*(j/16)*(1-j/16);
      beam(dark,p,q,r);p=q;
    }
  };
  for(const [z,X,Z] of [[24,-18,-7],[39,-19,48]]){
    for(const side of [-1,1]){
      beam(steel,[X+side*1.26,14,Z],[X+side*.16,42,Z],.096);
      for(let j=0;j<8;j++){
        const lo=X+side*(1.26-j*.136),hi=X-side*(1.26-(j+1)*.136);
        beam(dark,[lo,14+j*3.46,Z],[hi,17.46+j*3.46,Z],.075);
      }
    }
    for(let i=0;i<3;i++){
      const h=[18.62,20.78,22.83][i],x=9-[2.87,3.66,2.87][i];
      const end=[X,h+17,Z];
      beam(dark,[X-1.5,h+17,Z],[X+1.5,h+17,Z],.085);
      cable([x,h,z],end,6.8,.032);
    }
  }
  for(const z of [18.33,43.84]){
    const rows=z<20?[[6.24,29.73]]:[[6.24,14.88],[19.67,29.88]];
    for(const [l,r] of rows){
      const y=z<20?14.33:14.52,n=Math.ceil((r-l)/2.5);
      for(let j=0;j<=n;j++){
        const a=l+(r-l)*j/n;
        beam(dark,[a,y,z],[a,y+.98,z],.04);
        beam(steel,[a,y+.98,z],[a,y+1.24,z-.19],.035);
      }
      for(let i=0;i<3;i++)beam(dark,[l,y+.85+i*.16,z-i*.094],[r,y+.85+i*.16,z-i*.094],.016);
      for(const s of [-1,1]){
        const p=[[l,y,z],[r,y,z],[r,y+.85,z],[l,y+.85,z]];
        m.face(k.meshFence,p,[0,0,s],.74);
      }
    }
  }
}

// Follow the measured road stations for the tyre guides. Keep the stencils
// clear of the centre line, drains, expansion joints and cross traffic.
function pavementPaint(k,{face,box},layout) {
  for(const [i,j,side,way] of [[0,1,.652,-1],[0,4,.285,1],[0,6,.68,-1]]){
    const path=layout.roads[i];
    const [a,b]=path[j-1],[c,d]=path[j];
    const point=(u,v)=>lift(mix(mix(a,b,side+u),mix(c,d,side+u),.5+v*way),.024);
    for(const s of [-1,1]){
      const p=(u,v)=>point(s*u,v);
      face(k.white,[p(0,.23),p(.081,-.037),p(.045,-.037),p(0,.103)],up,.75);
    }
    face(k.white,[point(-.012,-.23),point(.012,-.23),point(.012,.139),point(-.012,.139)],up,.75);
  }
  // Steel cable trench on the high side of the substation, behind the
  // transformer cabinets. Join the plinths to the service building feed.
  for(const [x,X,z] of [[8.9,23.25,21.64],[9,13.7,40.68]]) {
    box(k.dark,x,12.003,z,X,12.01,z+.48);
    for(let j=x;j<X-.08;j+=.68){
      const r=Math.min(j+.662,X);
      box(k.grate,j,12.01,z+.016,r,12.022,z+.464);
      for(const edge of [z+.034,z+.404])box(k.steel,j+.04,12.022,edge,r-.04,12.031,edge+.033);
    }
  }
  for(const [x,z,Z] of [[13,21.65,23.98],[23,21.65,23.98],[13.57,40.12,40.69]]){
    box(k.grate,x-.227,12.004,z,x+.227,12.017,Z);
  }
  for(const p of layout.props.filter(p=>p.kind==='transformer')){
    const {x,y,z}=p;
    for(const s of [-1,1])for(const t of [-1,1]){
      const a=x+s*1.92,b=z+t*1.54;
      box(k.yellow,a-.045,y+.01,Math.min(b,b-.61*t),a+.045,y+.015,Math.max(b,b-.61*t));
      box(k.yellow,Math.min(a,a-.66*s),y+.01,b-.046,Math.max(a,a-.66*s),y+.015,b+.046);
    }
  }
}
