// Cold Front's C+ costume study. Reuse the C cloth, planted boots, cuff-to-palm
// IK and the two painted landing keys. All dimensions are native sprite pixels.
import {sweep,tailoring} from './tailoring.mjs';
import {add,mix,scale,sub} from './movement.mjs';
import {align,rotate} from './studio.mjs';

function pose(state){
  const p=tailoring.pose(state);
  if(p.fall)return p;
  // Carry the hood over the forward shoulder and tuck the chin. The gun and
  // both hands follow the same head transform as they do in C.
  const tuck=p.low&&!p.reach;
  p.crown=rotate([0,1,0],[tuck?6:p.run?5:2,0,0]);
  if(tuck){
    p.head[2]+=9;
    p.chest[0]-=3;
    p.hem=5;
    p.stagger=4+p.swing*1.5;
  }
  return p;
}

function armLength(shoulder,palm){
  // Reach forward under the barrel with a little flex left in the elbow.
  return Math.min(42,Math.max(37,Math.hypot(...sub(shoulder,palm))*.5+3));
}
const gloves={palette:[0x623f36,0x71483d,0x422d24],size:1.12};
const crease=x=>Math.max(0,1-Math.abs(x));
const sleeveCut={
  radii:[14.4,15.2,14.8,13.5,13.3,13.7,13,12.2,13.2,12.9,12.1,11.1,10],
  fold(s,u,v,nz,a,b){
    const elbow=(a-.75)*17+u*1.8;
    const wrist=(b-.74)*21-v*1.8;
    return 1+nz*((.18*crease(elbow+.97)-.34*crease(elbow))*crease((s-.42)*4)
      +(.13*crease(wrist+.96)-.31*crease(wrist))*crease((s-.88)*5));
  }
};
function sleeve(g,m,s,shoulder,elbow,back,palette,bare,near,cut=sleeveCut,binding=gloves.palette){
  sweep(g,shoulder,elbow,back(17),'sleeve',m[8],m[9],s<0,near?1:.89,cut);
  // A wide ribbed binding continues into the heel of the leather glove.
  g.oval(back(5),[15,15,15],binding[0]);
  g.group(back(9),align(sub(back(1),back(0))),()=>{
    g.rod([0,-3,0],[0,4,0],16.2,binding[2]);
    g.rod([0,-2,0],[0,2,0],16.6,binding[0]);
    g.rod([0,-1,0],[0,0,0],16.8,binding[3]??0x9f7566);
  });
}
const snowPants={
  radii:[13,16.4,17.8,16.7,16.1,16.6,15.9,14.4,15.1,15.3,14.9,16.1,13],
  hem:.23,sole:5,flap:5,offset:21,depth:14,
  // Keep the outer knee round with a tighter turn than the long C seam.
  seam(center,hinge,k){
    return mix(center,hinge,.63*crease((k-6)/2));
  },
  // The outer cargo pocket hangs under gravity even in a deep crouch.
  pocket(socket,knee){
    return add([0,-9,0],scale(sub(knee,socket),.07));
  },
  fold(s,u,v,nz,a,b){
    // Draw short, opposing valleys that converge on the outside of the knee.
    // Project them using the fabric coordinates through foreshortened views.
    const thigh=(a-.68)*16+u*1.7;
    const knee=(b-.41)*17-v*2.9+v*v;
    const calf=(b-.64)*20+v*2;
    const under=(b-.75)*23-v*1.7;
    return 1+nz*((.18*crease(thigh+.98)-.41*crease(thigh))*crease((s-.35)*4)
      +(.15*crease(knee+.97)-.46*crease(knee))*crease((s-.58)*4)
      +(.17*crease(calf+1)-.37*crease(calf))*crease((s-.74)*4)
      +(.1*crease(under+1)-.31*crease(under))*crease((s-.88)*5));
  }
};
function trousers(g,skin,m,p,dir,cut=snowPants){
  if(p.fall)return tailoring.trousers(g,skin,m,p,dir);
  tailoring.trousers(g,skin,m,p,dir,cut);
  if(skin!=='cold_front')return; // Other uniforms already have a back panel.
  // Back panel pulled away from the belt, with a snowy collar above it.
  const d=Math.min(dir,8-dir),flip=dir>4;
  const a=p.joint([0,p.low?42:50,-24]),b=p.joint([0,11,-24]);
  g.cloth(a,b,d===2?24:45,20,m[7],{rounded:true,flip,cap:.36,light:.86,region:[.05,.03,.9,.78]});
}
function finish(pass){
  const image=tailoring.finish(pass);
  const {data,z,w,h,scale}=pass;
  const r=Math.round(1.1*scale);
  // Warm reflected light in the shadows, soft cream highlights and a darker
  // outer stroke, using only the actual figure silhouette.
  for(let y=r;y<h-r;y++)for(let i=y*w+r,end=(y+1)*w-r;i<end;i++){
    if(z[i]===-Infinity)continue;
    const edge=Math.min(z[i-r],z[i+r],z[i-w*r],z[i+w*r])===-Infinity;
    const light=edge?.61:1.04;
    data[i*4]=data[i*4]*light+3;
    data[i*4+1]=data[i*4+1]*light+1;
    data[i*4+2]=data[i*4+2]*light-1;
  }
  return image;
}
export const plusArt={...tailoring,pose,armLength,gloves,sleeve,trousers,finish};

// C++ changes the overlap at the ankle only. Keep the gait, boot rotation,
// sole contact and the original painted landing shared with C+.
const overBoots={...snowPants,coveredBoot:true,
  // The cuff follows the top of the boot as the heel lifts, but the shin
  // keeps part of its pull on the fabric during the push off.
  hemPoint(local,ankle,knee){return mix(local([0,16,-1]),mix(ankle,knee,.34),.28)},
  fold(s,u,v,nz,a,b){
    const seam=(b-.785)*24-.9*v*v+.35*v;
    const hem=1+(.11*crease(seam+.96)-.34*crease(seam))*nz*crease((s-.95)*7);
    return snowPants.fold(s,u,v,nz,a,b)*hem;
  }
};
export const cppArt={...plusArt,
  trousers(g,skin,m,p,dir){trousers(g,skin,m,p,dir,overBoots)}
};

// Keep each uniform's own binding, gloves and pack on both sides of the study.
export function fittedSuit(skin,radii){
  const tactical=skin!=='cold_front';
  if(!tactical&&!radii)return cppArt;
  const cut=radii?{...sleeveCut,radii}:sleeveCut;
  return {...cppArt,gloves:tactical?{size:1.12}:gloves,
    sleeve(g,m,s,shoulder,elbow,back,palette,bare,near){
      if(bare)return sweep(g,shoulder,elbow,back(9),'rolled',m[8],bare,s<0,near?1:.88,{radii});
      sleeve(g,m,s,shoulder,elbow,back,palette,bare,near,cut,tactical?palette:gloves.palette);
    }
  };
}
