import { createChasmMesher } from '../../shared/chasm-art.js';

const {sin,cos,PI}=Math;

// Cubic houses sit directly on selected vertices of the upper ash terrace.
// The deep lower courses close the uphill sides even at breaks in the rim.
function hillside(draw,k,stone,[x,y,z],i){
  const {box,face,lathe}=draw;
  const w=1.92+.58*cos(i*1.23),d=1.86+.52*sin(i*.48),h=y+3.51+.48*sin(i*4.9);
  box(stone,x-w-.28,y-8,z-d-.28,x+w+.28,y+.17,z+d+.28);
  box(i%7===2?k.ochre:k.plaster,x-w,y+.17,z-d,x+w,h,z+d,{shade:.73+.16*cos(i)});
  box(i%5===2?k.ochre:k.plaster,x-w-.13,h,z-d-.12,x+w+.13,h+.23,z+d+.12);
  if(i%4===0)box(k.ochre,x-.87,h+.23,z-.89,x-.48,h+1.07,z-.43);
  if(i%5===1)box(k.plaster,x-.72,h+.23,z-1,x+.86,h+2.04,z+1);
  if(i%4===2){
    box(stone,x+w-.04,y-7,z-.88,x+w+1.72,y-.63,z+1.06);
    lathe(k.foliage,x+w+.85,y-.63,z,[[0,.19],[1.59,.68],[3,.54],[4.92,.08]],7);
  }
  for(const [nx,nz] of [[Math.sign(50-x),0],[0,Math.sign(50-z)]]){
    // High casements clear the rising grade. Alternate narrow pairs with
    // broad openings and unbroken gables on the smaller service buildings.
    const width=nx?d:w,phase=i+2*nx+5*nz;
    if(phase%7===0)continue;
    const count=width>2.2&&phase%2===0?3:phase%4===1?2:1;
    for(let j=0;j<count;j++){
      const u=(j-(count-1)*.5)*width*.61+.21*sin(phase);
      const p=(v,t)=>[x+nx*(w+.035)+nz*(u+v),h+t,z+nz*(d+.035)-nx*(u+v)];
      const r=(count>1?.3:.47)+.08*cos(phase+j),sill=-1.37-.19*cos(i*.54),head=-.53+.09*sin(phase);
      const mat=(phase+j)%6===1?k.windowLit:(phase+j)%4===2?k.shutter:k.plaster;
      face(mat,[p(-r,sill),p(r,sill),p(r,head),p(-r,head)],[nx,0,nz],mat===k.plaster?.24:.78);
    }
  }
}

// Continuous folded escarpment on the opposite shore. The rock falls in
// ledges, with fresh pale tuff exposed between older, darker lava beds.
export function volcanicRim(draw,stone,rnd,k) {
  const levels=[[-9,-.3],[-7,.11],[-2,.26],[3,.47],[3.4,.61],[7,.66],[13,.84],[19,.91],[23,1],[42,.72],[53,-.4]];
  const outcrops=[];
  let last;
  for(let i=0;i<=460;i++){
    const a=2.94+4.12*i/460;
    const nx=cos(a),nz=sin(a),fold=cos(a*13)+.37*cos(a*38)+.18*sin(a*54);
    const crag=fold+.41*sin(a*64)+.22*cos(a*97)+.19*rnd();
    const taper=Math.min(1,i/43,(460-i)/53);
    const peak=18+6.4*sin(a*4)+4.1*cos(a*9)+3.7*crag;
    const rise=peak*taper;
    const reach=148+15*cos(a*4)+10*sin(a*6)-4*crag;
    const row=levels.map(([r,h],j)=>{
      const talus=(1-h)*crag,dist=reach+r-3.74*talus+2.01*sin(i*.52+j*.38)+1.05*rnd();
      const y=rise*(h+.054*rnd()+.05*sin(2*a+j*.3))-5.42;
      return [50+dist*nx,y,50+dist*nz];
    });
    // Thin undercut cornices fold in and out of the wall of the caldera.
    // Use the same rim samples to align each band with its scree slope.
    function lip(j){
      const p=row[j],q=row[j-1],r=1.19+.47*sin(i*.81+j)+.21*cos(i*2.7);
      return [p[0]-nx*r,.73*p[1]+.27*q[1],p[2]-nz*r];
    }
    const shelf=[...row.slice(0,2),lip(2),...row.slice(2,4),lip(4),...row.slice(4,6),lip(6),...row.slice(6)];
    if(last)for(let j=1;j<shelf.length;j++){
      const ledge=j===3||j===6||j===9;
      const normal=[-nx,1,-nz];
      const tone=ledge?.87+.24*sin(a*19+j):.61+.18*rnd()+.19*cos(a*23)+.13*sin(j);
      draw.face(stone,[last[j-1],last[j],shelf[j]],normal,tone);
      draw.face(stone,[last[j-1],shelf[j],shelf[j-1]],normal,tone+.05);
    }
    if(k&&i%3===0&&[47,99,198,286,375].some(c=>Math.abs(i-c)<13)){
      // The two narrow clefts in the rim have no flat upper terrace.
      if(i!==108&&i!==372)hillside(draw,k,stone,row[i%2?8:7],i);
      if(i%9===0)hillside(draw,k,stone,row[5],i+1);
    }
    if(taper>.15&&(i<108?i%3===0:i%15===0))outcrops.push(row[1]);
    last=shelf;
  }
  return outcrops;
}

// A white retaining wall, cypress screens and the miller's store link the
// two working terraces. The foundations run down into the submerged rock.
function millIsland(k,{box,lathe}){
  box(k.ochre,-65,-4,58,-56,5.93,66);
  box(k.plaster,-65,5.93,58,-55.93,6.19,66);
  box(k.plaster,-62,6.19,60,-58,9.19,65);
  box(k.ochre,-62.17,9.19,59.91,-57.88,9.45,65.16);
  box(k.shutter,-58,6.19,63,-57.9,8.25,64.1);
  box(k.shadow,-58,7.15,60.64,-57.9,8.35,61.81);
  for(const [x,z,h] of [[-64,59,4.85],[-61.8,59.16,3.23],[-59,65.42,3.76],[-57.5,60.15,2.65]]){
    lathe(k.foliage,x,6.19,z,[[0,.11],[.72,.21],[1.15,.58],[h*.83,.37],[h,.07]],8);
  }
  // End at the upper rock shelf, before the broken edge of the cliff.
  for(let j=0;j<9;j++){
    const x=-55.93+j*.34;
    box(k.plaster,x,2.3,62.61,x+.34,6.19-j*.21,64.13);
  }
  box(k.ochre,-52.87,2.3,62.53,-51.62,4.3,64.21,{top:k.plaster});
}

// A channel light on the outermost skerry gives the harbor a bearing.
// Its glass uses the village lamp response, including during coastal rain.
function channelLight(k,{lathe,beam,box}){
  const x=-48,z=122;
  lathe(k.ochre,x,-5,z,[[0,3.38],[6.23,2.87]],14);
  lathe(k.plaster,x,1.23,z,[[0,1.63],[.44,1.68],[.61,1.37],[7,1.04],[7.32,1.39]],16);
  lathe(k.shutter,x,4.11,z,[[0,1.27],[1.47,1.21]],16);
  lathe(k.shadow,x,8.55,z,[[0,1.48],[.19,1.48],[.21,.86],[.53,.86]],16);
  lathe(k.lantern,x,9.08,z,[[0,.74],[1.19,.74]],12);
  lathe(k.shadow,x,10.27,z,[[0,.98],[.14,1],[.77,.18],[1.31,.05]],12);
  box(k.shutter,x+1.29,1.84,z-.42,x+1.41,3.81,z+.42);
  for(let i=0;i<10;i++){
    const p=(i,h,r)=>[x+r*cos(i*PI/5),h,z+r*sin(i*PI/5)];
    beam(k.shadow,p(i,9,.75),p(i,10.31,.75),.047);
    beam(k.shadow,p(i,8.7,1.34),p(i,9.5,1.34),.035);
    beam(k.shadow,p(i,9.5,1.34),p(i+1,9.5,1.34),.034);
  }
}

// A pair of whitewashed mills stands on the neighboring islet. Share one
// rigged sail assembly, rotating about the axle according to the wind.
export function windmills(T,root,k,far,climate) {
  millIsland(k,far);
  channelLight(k,far);
  const draw=createChasmMesher(T,k),wheels=[];
  const canvas=new T.MeshStandardMaterial({name:'caldera-sailcloth',color:0xfff5ce,
    side:T.DoubleSide,vertexColors:true,roughness:.9});
  for(let j=0;j<10;j++){
    const a=j*PI/5;
    const p=(r,t=0,x=0)=>[x,r*cos(a)-t*sin(a),r*sin(a)+t*cos(a)];
    draw.beam(k.wood,p(.04),p(4.56),.054);
    // The leech bows away from the stay, with a folded return at the clew.
    const rib=t=>[p(.64+t*3.73),p(.64+t*3.66,t*.54,t*.21),p(.64+t*3.49,t*1.17,t*.1)];
    let last=rib(0);
    for(let i=1;i<=4;i++){
      const next=rib(i/4);
      for(let s=0;s<2;s++){
        const strip=[next[s],next[s+1],last[s+1]];
        if(i>1)strip.push(last[s]);
        draw.face(canvas,strip,[1,0,0],.93+.19*s+.09*cos(j*1.6));
      }
      last=next;
    }
    draw.beam(k.wood,last[2],p(4.37*cos(PI/5),4.37*sin(PI/5)),.022);
    draw.beam(k.wood,p(4.48),p(.09,0,1.18),.021);
  }
  draw.beam(k.iron,[-1.04,0,0],[.42,0,0],.27,.27,12);
  draw.beam(k.wood,[.42,0,0],[1.24,0,0],.115,.115,8);
  const prototype=new T.Group();
  draw.build(prototype);
  for(const mesh of prototype.children)mesh.castShadow=false;
  for(const [x,y,z,angle,scale] of [[-64,7.29,53.8,.08,.87],[-59.2,5.84,70,.56,1]]) {
    far.lathe(k.ochre,x,-5,z,[[0,5.23],[y+4.67,4.27]],16);
    far.lathe(k.plaster,x,y-.33,z,[[0,4.31],[.33,4.27]],16);
    far.lathe(k.plaster,x,y,z,[[0,2.61],[.25,2.61],[.27,2.49],[6.3,2.05],[6.51,2.17]],20);
    far.lathe(k.shadow,x,y+6.28,z,[[0,2.18],[.22,2.38]],20);
    far.lathe(k.ochre,x,y+6.5,z,[[0,2.4],[.21,2.41],[2.33,.12]],20);
    far.lathe(k.ochre,x,y+8.82,z,[[0,.17],[.73,.07]],8);
    far.box(k.shutter,x+2.22,y,z-.46,x+2.64,y+2.35,z+.46);
    far.box(k.ochre,x+2.27,y+2.35,z-.63,x+2.61,y+2.51,z+.63);
    far.box(k.shadow,x+2.01,y+3.22,z-.34,x+2.28,y+4.35,z+.34);
    for(const s of [-1,1])far.box(k.shutter,x-.32,y+3.29,z+s*2.21-.12,x+.32,y+4.31,z+s*2.21+.12);
    const bearing=new T.Group(),wheel=prototype.clone();
    bearing.position.set(x,y+6.12,z);
    bearing.rotation.y=angle;
    wheel.scale.setScalar(scale);
    wheel.position.x=2.83;
    bearing.add(wheel);root.add(bearing);
    wheels.push(wheel);
  }
  const speed=climate.weather==='rainstorm'?.59:climate.weather==='summer'?.067:.38;
  return time=>wheels.forEach((wheel,i)=>{wheel.rotation.x=i*.31-time*speed*(1-.13*i);});
}
