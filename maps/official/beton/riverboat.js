// A harbour tug on a mooring south of the quay. Its waterline and the
// reflection proxy share one position. Everything is beyond the guardrail.
export const tug=[64,-2.6,139];

export function riverboat(k,mesh){
  const [x,y,z]=tug;
  const p=(u,v,w)=>[x+u,y+v,z+w];
  const cub=(m,a,b,c,A,B,C)=>mesh.box(m,...p(a,b,c),...p(A,B,C));
  const spar=(m,a,b,r,sides=4)=>mesh.beam(m,p(...a),p(...b),r,r,sides);
  const stations=[[-10.45,.16,2.59],[-9.3,1.86,2.36],[-6.57,3.22,2.09],
    [-2.45,3.52,1.83],[4.95,3.52,1.75],[8.41,3.05,1.79],[9.67,1.75,1.88]];
  for(const sign of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i],at=([u,w,h],f,d)=>p(u*f,h*d,w*sign*f);
      const q=(m,v,V,t,T)=>mesh.face(m,[at(a,t,v),at(b,t,v),at(b,T,V),at(a,T,V)],[0,0,sign]);
      q(k.red,-.51,.19,.91,.965);q(k.dark,.19,.85,.965,1);
      q(k.yellow,.85,.91,1,1);q(k.iron,.91,1,1,1);
      mesh.face(k.trim,[at(a,1,1),at(b,1,1),p(b[0],b[2],0),p(a[0],a[2],0)]);
      for(const [v,r] of [[1,.124],[.43,.092]])
        mesh.beam(k.iron,at(a,1,v),at(b,1,v),r);
    }
    for(const u of [-5.7,-3.4,-1.1,1.2,3.5,5.8]){
      const w=sign*3.51;
      spar(k.dark,[u,1.18,w-.22],[u,1.18,w+.22],.61,12);
      spar(k.iron,[u,1.18,w-.25],[u,1.18,w+.25],.285,12);
      spar(k.silver,[u,1.66,w],[u,1.95,sign*3.22],.042);
    }
    for(let j=0;j<=9;j++){
      const u=-6.3+j*1.44,w=sign*3.11;
      spar(k.white,[u,1.72,w],[u,2.85,w],.034);
      if(j)for(const h of [2.36,2.85])spar(k.white,[u-1.44,h,w],[u,h,w],.03);
    }
  }
  for(const [a,b,h] of [stations[0],stations.at(-1)])
    cub(k.dark,a-.012,-.6,-b,a+.012,h,b);
  cub(k.white,-5.7,1.78,-2.52,2.98,4.18,2.52);
  cub(k.red,-5.88,4.18,-2.82,3.17,4.41,2.82);
  cub(k.white,-5.02,4.41,-2.25,-.53,5.3,2.25);
  cub(k.glass,-5.12,5.3,-2.33,-.43,6.78,2.33);
  cub(k.white,-5.36,6.78,-2.58,-.17,7,2.58);
  cub(k.iron,-5.39,7,-2.61,-.14,7.12,2.61);
  for(const s of [-1,1]){
    for(let i=0;i<=4;i++){
      const a=-5.13+1.17*i,w=s*2.33;
      cub(k.white,a,5.3,w-.055,a+.1,6.78,w+.055);
      const end=s<0?-5.17:-.47;
      cub(k.white,end,5.3,-2.33+i*1.16,end+.09,6.78,-2.23+i*1.16);
    }
    for(let j=0;j<6;j++){
      const a=-5.29+1.33*j,w=s*2.53;
      cub(k.teal,a,2.55,w-.026,a+.97,3.81,w+.026);
      cub(k.glass,a+.07,2.63,w-.033,a+.9,3.73,w+.033);
    }
    for(const a of [-4.87,-.65])cub(k.lamp,a,6.88,s*2.6-.069,a+.38,7,s*2.6+.069);
    const w=1.66*s;
    spar(k.iron,[2.13,3.8,w],[3.68,8.14,w],.58,10);
    spar(k.red,[2.37,4.49,w],[3.39,7.33,w],.596,10);
    spar(k.white,[3.06,6.41,w],[3.21,6.84,w],.612,10);
    spar(k.iron,[-3.66,7.1,w],[-2.42,10.25,0],.028);
  }
  spar(k.white,[-2.42,7.03,0],[-2.42,11.03,0],.077);
  spar(k.white,[-2.42,9.15,-1.75],[-2.42,9.15,1.75],.048);
  cub(k.lamp,-2.53,10.93,-.11,-2.31,11.2,.11);
  cub(k.white,-4.38,7.12,-.52,-3.26,7.51,.52);
  cub(k.teal,4.1,1.75,-1.36,7.41,2.65,1.36);
  for(const u of [-14.2,13.6]){
    mesh.lathe(k.yellow,x+u,y,z,[[0,.69],[.47,.64],[.68,.24],[1.36,.19]],10);
    mesh.lathe(k.red,x+u,y+1.36,z,[[0,.27],[.39,.22]],10);
    spar(k.trim,[u,1.29,0],[u*.84,1.16,0],.051);
    spar(k.trim,[u*.84,1.16,0],[u<0?-10.36:9.65,u<0?2.46:1.8,0],.051);
  }
}
