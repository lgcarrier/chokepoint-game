import {frieze} from './joinery.js';

// The reception wall is part of the collision model. Project at most 5 cm
// from that face and keep its centre clear for the desk and hotel sign.
export function hotel(k,mesh){
  const {box,beam,face,lathe}=mesh;
  function wing(x,z,X,Z,y,h){
    box(k.limestone,x,-.1,z,X,y,Z);
    box(k.plaster,x,y,z,X,h,Z);
    box(k.darkStone,x-.017,y,z-.017,X+.017,y+.35,Z+.017,{shade:.64});
    box(k.marble,x-.031,y+.35,z-.031,X+.031,y+.43,Z+.031);
    box(k.wood,x-.047,h-.24,z-.047,X+.047,h-.085,Z+.047,{shade:.58});
    box(k.brass,x-.05,h-.085,z-.05,X+.05,h-.06,Z+.05);
  }
  function hip(x,z,X,Z,h,H){
    const mid=(z+Z)/2,run=Math.min((X-x)*.43,(Z-z)*.5);
    const slant=Math.hypot(H-h,mid-z);
    const a=[x,h,z],b=[X,h,z],c=[X,h,Z],d=[x,h,Z],l=[x+run,H,mid],r=[X-run,H,mid];
    box(k.wood,x,h-.155,z,X,h,Z,{shade:.67});
    for(const [p,q,s,t] of [[a,b,l,r],[d,c,l,r]]){
      face(k.terracotta,[p,q,t,s],[0,1,0],.72,[[0,0],[X-x,0],[X-x-run,slant],[run,slant]]);
      // Ridge covers stop at the hip instead of converging like spokes.
      const count=Math.round((X-x)/.48);
      for(let i=1;i<count;i++){
        const u=x+(X-x)*i/count,stop=Math.min(1,(u-x)/run,(X-u)/run);
        beam(k.tileEdge,[u,h,p[2]],[u,h+(H-h)*stop,p[2]+(mid-p[2])*stop],.044,.046,6);
      }
    }
    for(const [p,q,s] of [[a,d,l],[b,c,r]]){
      face(k.terracotta,[p,q,s],[0,1,0],.69,[[0,0],[Z-z,0],[mid-z,Math.hypot(run,H-h)]]);
    }
    for(const [p,q] of [[a,l],[d,l],[b,r],[c,r],[l,r]])beam(k.tileEdge,p,q,.088,.084,7);
    for(const [u,,v] of [l,r]){
      box(k.wood,u-.103,H-.08,v-.103,u+.103,H+.145,v+.103);
      box(k.brass,u-.119,H+.14,v-.119,u+.119,H+.18,v+.119);
      lathe(k.enamel,u,H,v,[[.17,.103],[.24,.162],[.34,.087]],8);
      lathe(k.brass,u,H,v,[[.33,.087],[.48,.118],[.67,.018]],8);
    }
    beam(k.wood,[x,h-.151,Z],[X,h-.151,Z],.084,.128);
    beam(k.brass,[x,h-.263,Z],[X,h-.263,Z],.097,.026);
    for(let u=x+.32;u<X-.16;u+=.62)
      beam(k.wood,[u,h-.152,Z-.48],[u,h-.152,Z+.153],.066,.078);
  }
  function bay(x,z,w,lit=false){
    const a=x-w/2,b=x+w/2;
    box(k.shadow,a,2.98,z,b,6.66,z+.011);
    box(lit?k.windowLit:k.glass,a+.066,3.08,z+.01,b-.066,6.49,z+.018);
    for(const u of [a,x,b]){
      const r=u===x?.035:.075;
      box(k.wood,u-r,3,z+.014,u+r,6.57,z+.039);
    }
    for(const y of [3.03,5.56,6.50])box(k.wood,a-.092,y,z+.011,b+.092,y+.081,z+.042);
    // Narrow crossed battens in the fanlight, clipped to the frame.
    for(let i=0;i<4;i++){
      const u=a+.04+i*(w-.08)/4,v=u+(w-.08)/4;
      for(const h of [5.66,6.08]){
        beam(k.wood,[u,h,z+.029],[v,h+.42,z+.029],.012,.023);
        beam(k.wood,[v,h,z+.033],[u,h+.42,z+.033],.011,.023);
      }
    }
    box(k.brass,a,6.06,z+.023,b,6.094,z+.048);
    for(const side of [-1,1]){
      const jamb=x+side*(w*.5-.065);
      const hem=(i,y,spread)=>[jamb-side*i*spread/10,y,z+.021+(i%2)*spread*.036];
      const folds=[[3.12,.299],[4.18,.105],[4.5,.16],[5.55,.52]];
      for(let j=1;j<folds.length;j++)for(let i=0;i<10;i++){
        const lo=folds[j-1],hi=folds[j];
        face(k.canvas,[hem(i,...lo),hem(i+1,...lo),hem(i+1,...hi),hem(i,...hi)],
          [0,0,1],.62+(i%2)*.22);
      }
      const u=jamb-side*.065;
      box(k.brass,u-.087,4.18,z+.019,u+.087,4.26,z+.049);
    }
    box(k.marble,a-.16,2.9,z-.016,b+.16,3.025,z+.049);
    box(k.marble,a-.13,6.59,z-.025,b+.13,6.73,z+.049);
  }
  function sconce(x,z){
    box(k.iron,x-.17,4.27,z,x+.17,5.13,z+.02);
    box(k.lantern,x-.108,4.38,z+.02,x+.108,5.015,z+.035);
    for(const y of [4.34,4.65,4.975])box(k.brass,x-.158,y,z+.032,x+.158,y+.059,z+.049);
    for(const u of [x-.069,x+.069])box(k.wood,u-.011,4.38,z+.028,u+.011,5.015,z+.043);
  }
  function reception(){
    // The sign itself is mounted at z=9.053 on the face of this relief.
    box(k.enamel,45.23,2.876,8.991,52.77,6.81,9.011);
    for(let i=0;i<51;i++){
      const u=45.36+i*.145;
      box(k.wood,u-.055,2.88,9.008,u+.055,6.808,9.036,{shade:.68+.14*Math.cos(3*i)});
    }
    for(const h of [3.16,4.16,6.63])
      box(k.brass,45.292,h,9.019,52.708,h+.048,9.05);
    for(const u of [45.34,52.66]){
      box(k.marble,u-.077,2.88,9.011,u+.077,6.81,9.045);
      box(k.brass,u-.025,3.19,9.04,u+.025,6.7,9.049);
    }
    frieze(k,mesh,[45.432,6.051,9.04],[52.568,6.051,9.04],.494,.77);
    frieze(k,mesh,[45.432,3.256,9.04],[52.568,3.256,9.04],.473,.77);
    // A warm ribbon picks out the line over the nameplate at night.
    box(k.wood,45.47,5.933,9.022,52.53,6.027,9.05);
    box(k.windowLit,45.52,5.903,9.025,52.48,5.935,9.048);
  }

  wing(38,-1.5,60,6,2.27,8);
  hip(37.49,-2.17,60.51,8.96,8.04,10.97);
  for(const x of [31,60]){
    wing(x,-.85,x+7,8.2,x===31?2.33:2.26,7.56);
    hip(x-.45,-1.42,x+7.45,8.72,7.6,9.76);
    for(const u of [1.84,5.16])bay(x+u,8.2,1.95,u===1.84);
    sconce(x+3.5,8.2);
    for(const z of [.55,3.55,6.55]){
      const u=x===31?31:67;
      box(k.wood,u-.095,3,z-.92,u+.095,6.34,z+.92);
      box(k.glass,u-.109,3.17,z-.75,u+.109,6.15,z+.75);
      box(k.marble,u-.21,2.99,z-1,u+.21,3.13,z+1);
      box(k.wood,u-.14,5.44,z-.82,u+.14,5.54,z+.82);
    }
    for(const u of [x+.16,x+6.84]){
      box(k.marble,u-.15,2.67,8.19,u+.15,7.32,8.35);
      box(k.wood,u-.19,7.16,8.19,u+.19,7.31,8.40);
    }
  }
  for(const x of [39.6,43.2,54.8,58.4])bay(x,9,2.1,x<41||x>57);
  reception();
  for(const x of [41.42,44.83,53.17,56.58])sconce(x,9);
  for(const x of [38.21,44.46,53.54,59.79]){
    box(k.marble,x-.144,2.86,8.97,x+.144,7.67,9.032);
    box(k.brass,x-.061,3.18,9.031,x+.061,6.67,9.042);
  }
  box(k.wood,38,6.81,8.99,60,6.99,9.041);
  box(k.marble,38,7.48,8.99,60,7.76,9.045);
  box(k.brass,38,7.47,9.02,60,7.51,9.049);
}
