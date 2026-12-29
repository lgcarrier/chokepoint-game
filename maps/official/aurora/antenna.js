export function antenna(k,m,cx,base,z,r=2.043){
  // Parabolic reflector, edge ring, radial stiffeners and feed horn.
  const {dark,steel,white}=k,{lathe,beam,face}=m;
  lathe(dark,cx,base,z,[[0,.88],[.186,.846],[.234,.3],[1.712,.27]],16);
  const origin=[cx,base+1.679,z],axis=[.36,.60,.8],u=[.8,0,-.36],v=[-.216,.7696,-.48];
  const place=(a,t,l)=>origin.map((p,i)=>p+r*(axis[i]*l+t*(u[i]*Math.cos(a)+v[i]*Math.sin(a))));
  const pt=(a,t)=>place(a,t,.31*t*t);
  for(let j=0;j<36;j++){
    const a=j*Math.PI/18,b=a+Math.PI/18;
    for(let t=0;t<4;t++){
      const lo=t/4,hi=(t+1)/4;
      const panel=t===0?[origin,pt(a,hi),pt(b,hi)]:[pt(a,lo),pt(a,hi),pt(b,hi),pt(b,lo)];
      face(white,panel,axis,1-(j%3)*.043);
      face(steel,panel,axis.map(n=>-n),.8);
      if(j%3===0)beam(dark,pt(a,lo),pt(a,hi),.024);
    }
    beam(dark,pt(a,1),pt(b,1),.041);
    if(j%12===0)beam(dark,pt(a,.95),place(0,0,.742),.033);
  }
  beam(steel,place(0,0,.68),place(0,0,.87),.125,.1,8);
}
