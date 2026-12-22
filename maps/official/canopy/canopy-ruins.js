
// Cut stone and enamel belong to one river sanctuary. The tall stepped
// shrine is scenery beyond the terrace's solid north wall (z <= 16).
function buildCanopyRuins(G,layout,kit,draw) {
  const {box,beam,face,lathe}=draw;
  const {darkStone:dark,wall,paving:cap,iron,carving,frieze,gold}=kit;
  const cub=(m,x,y,z,w,h,d,shade=1)=>box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade});
  const band=(m,x,y,z,w,h,repeats=1,side=1)=>face(m,
    [[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],[0,0,side],1,
    [[0,0],[repeats,0],[repeats,1],[0,1]]);
  let seed=25967;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Leaves fold out from the actual climbing stem. A second, thinner stem
  // hangs at a different length so the end of the drape isn't a straight edge.
  function vine(x,y,z,length,side=1,acrossX=true) {
    const phase=rand()*6.28,sgn=rand()<.5?1:-1;
    const point=(u,v,d)=>acrossX?[x+u,y-v,z+d*side]:[x+d*side,y-v,z+u];
    const n=acrossX?[0,.4,side]:[side,.4,0];
    const count=Math.ceil(length/.115);
    let tip=point(0,0,-.08);
    for(let i=0;i<count;i++){
      const v=(i+1)*length/count,t=i/count;
      const u=.083*Math.sin(v*4+phase)+sgn*.17*t;
      const d=.105+.048*Math.sin(v*7+phase);
      const next=point(u,v,d);
      if(i%2===0||i===count-1){beam(kit.rope,tip,next,.012*(1-.66*t));tip=next;}
      const sign=i%2?1:-1,l=(.15+.18*rand())*(1-.55*t),w=l*sign;
      const start=point(u,v,d),a=point(u+w*.53,v+l*.29,d+l*.51),b=point(u+w,v+l*.74,d+l*.48);
      const shade=(.68+.83*rand())*(1-.2*t);
      face(kit.ivy,[start,point(u+w*.64,v-l*.11,d+l*.21),b,a],n,shade);
      face(kit.ivy,[start,a,b,point(u+w*.26,v+l*.60,d+l*.20)],n,shade*.72);
    }
  }
  function cascade(x,y,z,width,drop,side=1,alongX=true){
    const count=Math.ceil(width/.115);
    for(let i=0;i<count;i++){
      const t=(i+rand())/count,off=(t-.5)*width;
      const length=drop*(.18+(.35+.55*rand())*Math.sin(t*Math.PI));
      vine(x+(alongX?off:0),y,z+(alongX?0:off),length,side,alongX);
    }
  }
  function shrine(){
    // Tapered shoulders, recessed upper chamber and a broken roof comb.
    cub(dark,18,.5,11.45,18,7.29,8.08);
    for(let j=0;j<4;j++){
      const w=17.7-j*2.64,z=15.6-.51*j,y=7.79+j*1.14;
      cub(wall,18,y,11.5,w,1.05,2*(z-11.5));
      cub(dark,18,y+.79,11.5,w+.18,.17,2*(z-11.5)+.23);
      cub(cap,18,y+.96,11.5,w+.46,.18,2*(z-11.5)+.51);
      for(let sign of [-1,1]){
        const x=18+sign*(w*.5-.59);
        cub(cap,x,y,z,.97,.79,.33);
        band(carving,x,y+.045,z+.172,.69,.69);
        if(j<3)cascade(x,y+1.11,z+.22,.86,1.3+rand()*1.32);
      }
    }
    cub(dark,18,12.34,11.35,7.1,2.79,4.86);
    for(let i=-2;i<=2;i++){
      const x=18+1.55*i;
      cub(wall,x,12.34,13.85,.69,2.54,.59,.96);
      cub(cap,x,12.34,13.85,.89,.32,.85);
      cub(cap,x,14.43,13.85,.94,.44,.85);
      if(i!==-2)band(frieze,x-.775,13.10,13.787,.855,.29);
    }
    for(let i=0;i<3;i++){
      const w=[7.98,7.46,8.35][i];
      cub(i===1?dark:cap,18,14.81+.26*i,11.45,w,.26,5.9+.12*i);
    }
    for(let i=-4;i<=4;i++){
      const h=(5-Math.abs(i))*.43*(i===3?.45:1);
      cub(wall,18+i*.77,15.59,12.9,.76,h,1.46,.82+.18*rand());
      if(h>.7)band(carving,18+i*.77,15.66,13.64,.65,.65);
    }
    cascade(15.33,15.56,14.54,1.59,2.28);
    cascade(20.32,15.56,14.54,1.10,3.14);
    // The ledges meet the courtyard wall from behind. Only shallow
    // medallions and the edge of the drip moulding project into the court.
    for(let sign of [-1,1]){
      for(let j=0;j<3;j++){
        const x=18+sign*(3.26+j*2.93),h=5.46-j*.85;
        cub(wall,x,3.5,15.22,1.05,h,1.64);
        cub(dark,x,h+3.1,15.22,1.29,.19,1.80);
        cub(cap,x,h+3.29,15.22,1.46,.27,1.91);
        cub(dark,x,3.5,15.95,1.18,.89,.24);
        for(const y of [4.74,6.52])band(frieze,x,y,16.054,.95,.26);
        band(carving,x,5.28,16.054,.91,.91);
        for(const dx of [-.49,.49])cub(cap,x+dx,4.43,16.048,.075,2.48,.046);
      }
      band(frieze,18+sign*6,6.91,16.022,11.95,.55,6);
      for(const j of [1,4,7,10])cascade(18+sign*(j+.5),7.91,16.06,.79+rand()*.9,1.1+rand()*2.18);
    }
    cub(dark,18,7.5,15.75,24,.19,.66);
    cub(cap,18,7.69,15.75,24.17,.25,.78);
    for(let j=0;j<5;j++){
      const y=7.94+j*.72;
      cub(wall,18,y,15.24,5.74-j*.47,.72,1.17+j*.06);
    }
    // A fractured solar wheel, with real facets and an enamelled centre.
    const dial=(t,r,z)=>[18+r*Math.cos(t),8.99+r*Math.sin(t),z];
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20+.006,b=(i+1)*Math.PI/20-.006;
      const r=2.05+rand()*.06+(i%5===2?.19:0);
      const z=16.13+rand()*.06;
      const radii=[1.35,1.43,1.72,1.79,r];
      for(let j=0;j<4;j++){
        const u=radii[j],v=radii[j+1],m=[gold,dark,gold,cap][j];
        face(m,[dial(a,u,z),dial(a,v,z),dial(b,v,z),dial(b,u,z)],[0,0,1],.85+.20*rand());
      }
      for(const t of [a,b])face(dark,[dial(t,1.35,z),dial(t,r,z),dial(t,r,15.77),dial(t,1.35,15.77)],[-Math.sin(t),Math.cos(t),0]);
      for(const radius of [r,1.35])face(wall,[dial(a,radius,z),dial(b,radius,z),dial(b,radius,15.77),dial(a,radius,15.77)],[Math.cos(a),Math.sin(a),0]);
    }
    const centre=[18,8.99,16.108];
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
      const uv=t=>[.5+.37*Math.cos(t),.5+.37*Math.sin(t)];
      face(carving,[centre,dial(a,1.36,centre[2]),dial(b,1.36,centre[2])],[0,0,1],1,[[.5,.5],uv(a),uv(b)]);
    }
    // A single worn inlaid rosette is registered to the west court floor.
    for(let i=0;i<48;i++){
      const p=(n,r)=>[17+Math.cos(n*Math.PI/24)*r,3.507,26+Math.sin(n*Math.PI/24)*r];
      const a=i+.036,b=i+.964;
      face(i%4?frieze:carving,[p(a,3.37),p(b,3.37),p(b,3.95),p(a,3.95)],[0,1,0],.72+.36*rand(),[[0,0],[1,0],[1,1],[0,1]]);
      if(i%2===0)face(dark,[p(a,3.28),p(i+.5,2.5),p(b,3.28)],[0,1,0],1.45);
    }
  }
  shrine();
  for(const p of layout.props.filter(p=>p.kind==='pillar')){
    const [x,y,z]=p.position,h=p.size[1];
    for(const dy of [.54,h-1.06]){
      cub(dark,x,y+dy,z,1.006,.083,1.006);
      cub(cap,x,y+dy+.078,z,.987,.052,.987);
    }
    for(const sign of [-1,1]){
      band(frieze,x,y+.72,z+sign*.46,.90,.23,1,sign);
      const at=(u,v)=>[x+sign*.462,y+v,z+u];
      face(carving,[at(-.32,h-.925),at(.32,h-.925),at(.32,h-.46),at(-.32,h-.46)],[sign,0,0],1,
        [[0,0],[1,0],[1,1],[0,1]]);
      for(const u of [-.43,.43])cub(cap,x+sign*.43,y+.68,z+u,.118,h-1.74,.115);
    }
    if(h>3.4)cascade(x+.27,y+h-.035,z+.57,.51,2.05);
  }
  // Cap each exposed parapet along its own grade. The sloped soffit and
  // the upper tread meet at every joint, including the two stair returns.
  for(const w of layout.walls){
    if(w.material!=='wall'||w.height>3.8||w.id.includes('jamb'))continue;
    const dx=w.x1-w.x0,dz=w.z1-w.z0,len=Math.hypot(dx,dz),n=Math.ceil(len/.94);
    if(len<.35)continue;
    const at=(t,v,d)=>[w.x0+dx*t+dz/len*d,w.y0+(w.y1-w.y0)*t+w.height+v,w.z0+dz*t-dx/len*d];
    for(let i=0;i<n;i++){
      const a=(i+.009)/n,b=(i+.991)/n,r=w.depth/2+.045,h=.036+rand()*.018;
      const tint=.88+rand()*.27;
      face(cap,[at(a,h,-r),at(b,h,-r),at(b,h,r),at(a,h,r)],[0,1,0],tint);
      for(const s of [-1,1]){
        const pos=s<0?a:b;
        face(cap,[at(pos,-.134,-r),at(pos,h,-r),at(pos,h,r),at(pos,-.134,r)],[s*dx,0,s*dz],tint);
        face(cap,[at(a,h,s*r),at(b,h,s*r),at(b,-.134,s*r),at(a,-.134,s*r)],[dz*s,0,-dx*s],tint);
      }
    }
  }
  function gateway(x,y,z,span,acrossX){
    const radius=span*.5;
    const point=(t,r,d)=>{const u=(radius+r)*Math.cos(t),v=y+2.15+(1.04+r)*Math.sin(t);
      return acrossX?[x+u,v,z+d]:[x+d,v,z+u];};
    for(const side of [-1,1]){
      const xx=acrossX?x+side*(radius+.19):x,zz=acrossX?z:z+side*(radius+.19);
      const trim=(v,w,h,d,m)=>cub(m,xx,y+v,zz,acrossX?w:d,h,acrossX?d:w);
      trim(.32,.43,.12,.84,cap);trim(1.78,.43,.12,.82,dark);
      trim(1.9,.47,.20,.88,cap);trim(2.09,.49,.09,.90,dark);
      for(let j=0;j<13;j++){
        const a=Math.PI*(j+.018)/13,b=Math.PI*(j+.982)/13;
        const k=j===6;
        const lo=k?-.026:.013,hi=k?.53:.40,d=side*(k?.475:.416);
        const hint=acrossX?[0,0,side]:[side,0,0];
        face(k?carving:cap,[point(a,lo,d),point(b,lo,d),point(b,hi,d),point(a,hi,d)],hint,.91+.13*rand(),
          k?[[0,0],[1,0],[1,1],[0,1]]:null);
        if(side===1)for(const r of [lo,hi]){
          const c=Math.cos((a+b)*.5),v=Math.sin((a+b)*.5),s=r===hi?1:-1;
          face(wall,[point(a,r,-d),point(b,r,-d),point(b,r,d),point(a,r,d)],
            acrossX?[c*s,v*s,0]:[0,v*s,c*s],.83);
        }
      }
      for(const s of [-1,1]){
        const a=point(s<0?.58:2.52,.38,side*.39);
        cascade(...a,.56,1.32,side,acrossX);
      }
    }
  }
  gateway(41.5,1,22,4.05,true);gateway(38,0,87.5,4.5,false);

  // Lamps follow their sockets in the tunnel, the underpass and the two
  // bridge faces. Local falloff is evaluated on the stone in canopy-materials.
  for(const [x,y,z] of canopySconces(layout)){
    const transverse=x<59||x===73;
    const nx=transverse?0:x<83?1:-1,nz=transverse?1:0;
    const support=[x-nx*.33,y+.32,z-nz*.33];
    beam(iron,support,[x,y+.32,z],.046);
    beam(iron,[x,y+.32,z],[x,y+.19,z],.022);
    lathe(iron,x,y,z,[[-.24,.075],[-.20,.145],[-.15,.145],[-.14,.113]],10);
    lathe(kit.lens,x,y,z,[[-.15,.099],[-.07,.123],[.135,.12]],10);
    lathe(iron,x,y,z,[[.13,.174],[.15,.18],[.21,.11],[.25,.038]],10);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,dx=.121*Math.cos(a),dz=.121*Math.sin(a);
      beam(iron,[x+dx,y-.17,z+dz],[x+dx,y+.15,z+dz],.009);
    }
  }
  for(const side of [-1,1]){
    const z=side>0?46.42:37.58;
    band(frieze,54,2.24,z,8,.46,5,side);
    for(let j=-4;j<=4;j++){
      cub(dark,54+j,1.77,z,.29,.27,.29);
      cub(cap,54+j,1.99,z,.41,.13,.35);
    }
    for(const [u,w,h] of [[-4,1.8,2.43],[-2.4,.63,1.02],[1.48,1.21,1.53],[4.45,1.58,2.53]]){
      cascade(54+u,3.20,z,w,h,side);
    }
    const x=54+side*2.92;
    band(carving,x,.12,46.384,.84,.84);
    band(frieze,x,-1.06,46.35,1.9,.34);
  }
  for(const [z,sign,y] of [[36,-1,1],[84,1,0]]){
    for(let k=0;k<19;k++){
      const p=(t,r)=>[83+(4+r)*Math.cos(t),y+2.6+(1.25+r)*Math.sin(t),z+sign*.061];
      const a=(k+.023)*Math.PI/19,b=(k+.977)*Math.PI/19;
      face(k===9?carving:cap,[p(a,0),p(b,0),p(b,.37),p(a,.37)],[0,0,sign],.81+.25*rand(),
        k===9?[[0,0],[1,0],[1,1],[0,1]]:null);
    }
    for(const s of [-1,1]){
      cub(wall,83+s*4.22,y,z,.45,2.51,.34);
      cub(cap,83+s*4.22,y+2.45,z,.56,.17,.42);
      band(carving,83+s*4.22,y+1.82,z+sign*.18,.39,.42,1,sign);
      cascade(83+s*3.68,y+3.48,z+sign*.07,.89,1.45,sign);
    }
  }
  // The west return gets a lit recess at the actual bend. Keep the
  // intrados above the player hull at the highest point of the ramp.
  for(const x of [59.3,64.6,69.85]){
    const y=-2.5+(x-58)/24;
    cub(dark,x,y+2.44,34.5,.32,.17,5);
    for(const z of [32.06,36.94]){
      cub(wall,x,y-.02,z,.32,2.48,.14);
      cub(cap,x,y+2.28,z,.48,.19,.39);
    }
  }
  cub(dark,73,-1.54,32.058,2.32,1.99,.116);
  band(carving,73,-1.475,32.13,1.84,1.84);
  for(const x of [71.86,74.14])cub(cap,x,-1.72,32.11,.17,2.27,.15);
  cub(cap,73,.32,32.14,2.54,.18,.24);
  cub(dark,75.955,-.91,39.54,.09,.36,14.91);
  face(frieze,[[75.896,-.90,32.12],[75.896,-.90,47],[75.896,-.56,47],[75.896,-.56,32.12]],[-1,0,0],1,
    [[0,0],[10,0],[10,1],[0,1]]);
  // Ribbon on the east nave's two straight wall runs. Stop at the opening
  // to the undercroft and at each end of the level floor.
  for(const s of [-1,1]){
    const x=83+s*3.986,a=s<0?52:48;
    face(frieze,[[x,-.86,a],[x,-.86,71],[x,-.48,71],[x,-.48,a]],[-s,0,0],1,[[0,0],[12,0],[12,1],[0,1]]);
    for(const y of [-.92,-.48])cub(dark,x,y,(71+a)*.5,.09,.06,71-a);
  }
}

function canopySconces(layout) {
  const lights=[[51.13,.97,46.64],[56.87,.97,46.64],[70.27,-.09,41.5],[73,-.24,32.42]];
  for(const [i,z] of [38.6,45.4,53,60,67,74,81.7].entries()){
    const f=layout.floors.find(q=>q.x0===79&&z>=q.z0&&z<=q.z1);
    lights.push([i%2?86.72:79.28,layout.grade(f,83,z)+2.02,z]);
  }
  return lights;
}

export { buildCanopyRuins, canopySconces };
