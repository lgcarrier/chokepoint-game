// Art-space landmarks in the operator rig. Origin is the palm of the firing
// hand, +Y points up and +Z down the barrel. The left hand cups the underside
// of a fore-end, or closes around a vertical grip on the compact weapons.
const at = (z, y) => [0, y, z];
function pistol(tip, y = 10) {
  return {pistol:true, support:null, stock:null, muzzle:at(tip,y), magazine:at(-2,-10)};
}
function longArm(stock, fore, tip, mag) {
  return {pistol:false, support:fore && at(...fore), stock:stock && at(...stock),
    muzzle:at(...tip), magazine:mag && at(...mag)};
}
export const firearms = {
  volk_9x19:pistol(21),
  rh_45_covert:pistol(24),
  rh_45_covert_suppressed:pistol(42),
  kron_p28:pistol(22),
  falcon_50:pistol(29,11),
  arden_57:pistol(23),
  moretti_twin_40:pistol(24),
  moretti_12g:longArm([-34,3],[37,5],[84,11],null),
  moretti_auto12:longArm([-34,3],[36,5],[81,12],null),
  m10_micro:longArm(null,null,[25,13],[-2,-14]),
  bauer_s9:longArm(null,[19,2],[43,12],[-2,-12]),
  rh_sub5:longArm([-11,11],[30,8],[53,13],[14,-9]),
  rh_u45:longArm([-30,10],[29,9],[54,14],[14,-9]),
  arden_r90:longArm([-43,10],[18,4],[34,13],[-9,18]),
  sentinel_556:longArm([-34,9],[35,7],[73,13],[15,-9]),
  rafale_556:longArm([-42,9],[21,7],[48,12],[-18,-6]),
  kz_47:longArm([-34,8],[35,7],[72,13],[17,-9]),
  kestrel_m4:longArm([-33,10],[34,8],[66,13],[14,-6]),
  kestrel_m4_suppressed:longArm([-33,10],[34,8],[87,13],[14,-6]),
  kron_552:longArm([-31,9],[31,8],[59,13],[14,-9]),
  bauer_a77:longArm([-40,8],[23,6],[52,12],[-17,-7]),
  bauer_recon:longArm([-39,2],[36,5],[90,12],[14,-1]),
  apex_338:longArm([-38,7],[35,6],[100,14],[14,-2]),
  rh_308_auto:longArm([-34,8],[36,7],[85,13],[14,-8]),
  kron_550_dmr:longArm([-34,8],[36,7],[87,13],[14,-9]),
  arden_saw249:longArm([-36,8],[42,8],[92,14],[21,-8])
};

// The hand animation can follow the same displacement as the artwork. A
// tube-fed shotgun has no detachable box, and the R90 feeds from above.
function withdrawal(id, reload) {
  if(id==='arden_r90')return reload*16;
  if(id==='arden_saw249')return -reload*18;
  if(firearms[id].pistol || id==='m10_micro' || id==='bauer_s9')return -reload*13;
  return -reload*15;
}
export function magazineAt(id,reload=0) {
  const mag=firearms[id].magazine;
  return mag && at(mag[2]-(firearms[id].pistol?2*reload:0),mag[1]+withdrawal(id,reload));
}

// Deliberately separate the edge lights from the shadows. An entire pistol
// slide is only five or six pixels high in the packed character sheet.
const black=0x151518, rubber=0x27272a, blue=0x464446, iron=0x615d5b;
const steel=0x8c8378, light=0xc9baa1, brass=0xb18e55, olive=0x585736;
const silver=0xcabda9, shine=0xf0dfbf, walnut=0x954926, darkWood=0x71361f;
const pistols = {
  volk_9x19:{frame:0x494739,slide:0x514d40,heel:7},
  rh_45_covert:{frame:0x393632,slide:0x5b5449,heel:8},
  kron_p28:{frame:0x494d42,slide:0x505449,heel:7},
  falcon_50:{frame:0x514c45,slide:0x958e89,heel:8},
  arden_57:{frame:0x39342e,slide:0x5a5045,heel:7},
  moretti_twin_40:{frame:0x8a7964,slide:silver,heel:7}
};

// Local profile helpers. Coordinates in a drawn silhouette are (forward, up).
// Surface details have depth so they also read at the diagonal camera angles.
function pen(g) {
  const block=(z,y,length,height,width,color,x=0,pitch=0)=>
    g.box([x,y,z],[width,height,length],color,pitch?[pitch,0,0]:undefined);
  const shape=(zy,width,color,x=0)=>g.prism(zy.map(([z,y])=>[y,z]),width,color,x);
  const tube=(back,front,y,diameter,color,x=0)=>g.rod([x,y,back],[x,y,front],diameter,color);
  const pin=(z,y,width,color=steel,diameter=1.8)=>g.rod([-width/2,y,z],[width/2,y,z],diameter,color);
  function strut(z,y,endZ,endY,height,width,color,x=0) {
    const dz=endZ-z,dy=endY-y;
    block(z+dz/2,y+dy/2,Math.hypot(dz,dy),height,width,color,x,-Math.atan2(dy,dz)*180/Math.PI);
  }
  // Thin grooves extend past both sides of the housing. Leave the top rail
  // solid so the silhouette stays distinct when facing the camera.
  function grooves(start,y,count,pitch,height,width,color,slope=0) {
    for(let i=0;i<count;i++) block(start+i*pitch,y,.84,height,width,color,0,slope);
  }
  function bore(z,y,diameter,color=iron) {
    tube(z-1,z,y,diameter,color);
    tube(z-.1,z+.24,y,diameter*.67,black);
    tube(z-.1,z+.27,y+.35*diameter,diameter*.14,light);
  }
  function suppressor(rear,end,y,diameter) {
    tube(rear,end,y,diameter,0x413f3e);
    tube(rear-1,rear+2,y,diameter+.6,black);
    tube(rear+2,rear+3,y,diameter+.3,steel);
    for (const side of [-1,1])
      tube(rear+4,end-3,y+diameter*.31,.7,steel,side*diameter*.39);
    tube(end-2,end-1,y,diameter+.2,black);
    bore(end,y,diameter,iron);
  }
  function trigger(front=9,low=1.5,high=7,color=rubber) {
    const mid=(front+3)/2;
    strut(2,low,front-1,low,1.35,2.8,color);
    strut(front-1,low,front,high,1.5,2.8,color);
    strut(mid,high,mid-1.2,low+1.5,1.2,1.7,steel);
  }
  return {block,shape,tube,pin,strut,grooves,bore,suppressor,trigger};
}

function drawPistol(p,id,{muzzle},reload,recoil) {
  const {block,shape,tube,pin,strut,grooves,bore,suppressor,trigger}=p;
  const [,,end]=muzzle, y=muzzle[1], silenced=id.endsWith('_suppressed');
  const base=id.replace(/_suppressed$/,'');
  const twin=base==='moretti_twin_40', falcon=base==='falcon_50', covert=base==='rh_45_covert';
  const {slide,frame,heel}=pistols[base], top=falcon?silver:light;
  const front=covert?21:end-.7, rear=-heel, bottom=y-3.5;
  const kick=-recoil*(falcon?4:5);
  shape([[rear+1,bottom],[front-.8,bottom+1],[front-1,5.2],[6,5],[3,-10],[-6.5,-10],[-4,3],[rear-1,4.5]],6.8,frame);
  shape([[-3.5,3.5],[4,3.5],[1,-9],[-6,-9]],7.55,base==='volk_9x19'?0x393834:rubber);
  for(const h of [-6,1])pin(h===1?.8:-2.6,h,8.1,steel,1.25);
  if (twin || falcon) strut(-5.5,4,-8.7,7.5,1.7,3,blue);
  trigger(falcon?13:11,-.7,5.5,frame);
  pin(5,5.4,8.1,twin?brass:iron,1.7);
  // A withdrawing magazine exposes its dark face below the gloved palm.
  const travel=withdrawal(id,reload);
  if(reload)block(-2.5-2*reload,-4+travel,6.6,12,5.6,blue,0,10);
  block(-2.8-2*reload,-10.4+travel,8.9,1.6,7.3,twin?light:black,0,6);

  // The bore and front attachment stay aligned during the recoil key.
  tube(3,covert?24:end,y,4.5,twin?blue:rubber);
  const back=rear+kick, nose=front+kick;
  if(twin) {
    // Open upper, exposed blued barrel and champagne rails.
    shape([[back,y+1],[back+1,y+3],[back+9,y+3],[back+10,y+1],[nose,y],[nose,y-3.6],[back,y-3.6]],7.5,slide);
    tube(back+6,nose-1,y+.9,4.1,blue);
    block((back+nose)/2,y-1,nose-back,1.35,7.8,shine);
    block(nose-1,y,2.2,6,7.6,slide);
    block(back+8,y+.8,4.5,1.5,7.8,iron);
    strut(back+2,y-1,back+4,y+.25,1.6,8.7,light);
  } else {
    shape([[back,y-3.25],[back+1,y+3.1],[nose-(falcon?2:1),y+3.1],[nose,y+1.5],[nose,y-3.25]],falcon?8.5:7.45,slide);
    block((back+nose)/2,y+1.85,nose-back-1.8,.8,falcon?8.7:7.8,top);
    block(back+14,y+1.3,5.2,2.3,1.15,black,-3.65);
    block(back+14,y+2.75,5.3,1,5,iron,-.8);
    block(back+14,y+.2,5,.45,1.1,light,-3.75);
    if(falcon) {
      strut(back+9,y-2,nose-2,y-2,1.1,8.7,blue);
      block(back+4,y+.8,5.5,1.65,9.3,iron);
      pin(back+3,y+1,9.7,black,2.75);
      pin(back+3,y+1,9.9,steel,1.2);
    }
    if(base==='arden_57') {
      grooves(nose-6,y-1,3,1.35,2,7.8,black,20);
      block(7,5.9,5.6,1,8.5,steel);
    }
    if(covert) {
      block(13,5.3,11,1.35,7.4,black);
      block(13,5.9,10,.6,7.6,steel);
      strut(back+4,y+1.6,back+7,y+1.6,2,8.1,black);
    }
    if(base==='kron_p28') {
      strut(back+3,y-.7,back+8,y-.7,1.2,8.65,black);
      block(back+17,y-1.7,11,.95,7.65,rubber);
    }
    if(base==='volk_9x19')block(back+10,y,3,1.3,8,black);
  }
  grooves(back+2,y-.25,twin?3:5,1.12,twin?3.5:4.5,falcon?8.9:7.85,twin?0x6b6156:black,base==='volk_9x19'?0:16);
  block(back+2.3,y+3.5,2.5,1.7,5.5,black);
  block(back+2.3,y+3.8,1.7,1.2,2.1,steel);
  block(nose-1.8,y+3.4,1.7,1.5,1.7,twin?brass:iron);
  pin(nose-1.8,y+3.6,1.95,light,.85);
  block((back+nose)/2,y-3.2,nose-back-2,.7,falcon?8.6:7.65,twin?0x735943:rubber);
  if(base==='kron_p28'||twin||falcon)pin(back+1.5,y-.9,8.9,iron);
  bore(end-(silenced?18:0),y,4.2);
  if(silenced)suppressor(24,end,y,7.4);
}

export function drawFirearm(g,id,{reload=0,recoil=0}={}) {
  const p=pen(g), spec=firearms[id];
  if(!spec)throw Error('Unregistered operator firearm '+id);
  if(spec.pistol)drawPistol(p,id,spec,reload,recoil);
  else drawLongArm(p,id,spec,reload,recoil);
}

function drawLongArm(p,id,spec,reload,recoil) {
  const {block,shape,tube,pin,strut,grooves,bore,suppressor,trigger}=p;
  const [,y,tip]=spec.muzzle;
  const rear=spec.stock?.[2];
  const stockY=spec.stock?.[1];
  const travel=withdrawal(id,reload);

  function grip(color=rubber) {
    shape([[-4,8],[6,8],[2,-5],[1,-10],[-7,-9],[-5,-3]],7.8,color);
    strut(-6.6,-8.8,1.2,-9.9,1.4,8.3,black);
    strut(3.4,5,-.6,-7,1,8.1,color===walnut?0xc36b36:blue);
    trigger(10,1.5,y-3);
  }

  function fixedStock(stop,color=blue,wrapped=false) {
    const neck=stop-6;
    shape([[rear,stockY+8],[neck,y+3],[stop,y+3],[stop,y-4],[neck,y-4],[rear,stockY-8]],10.4,color);
    block(rear,stockY,2,16.4,11,black);
    block(rear+1.5,stockY,1.1,16,10.9,iron);
    strut(rear+2,stockY+7,neck,y+2,.8,10.9,wrapped?0x93804b:steel);
    if (wrapped) {
      for (let z=rear+4;z<=neck;z+=2.4) {
        const t=(z-rear)/(neck-rear);
        block(z,stockY+t*(y-stockY),1,15-8*t,10.9,0x786b3b,0,8);
      }
    } else if(color===walnut) {
      strut(rear+4,stockY+5,neck-1,y+1,.95,10.7,0xe08b48);
      strut(rear+4,stockY,neck-3,y-1,.85,10.7,darkWood);
      strut(rear+3,stockY-3,neck-4,y-2.5,.8,10.8,0xb5602f);
    } else {
      strut(rear+4,stockY+1,neck,y-2,1.4,10.8,rubber);
      block(rear+8,stockY+5,10,2.8,11,iron);
    }
  }
  function foldingStock(stop,color=iron) {
    block(rear,stockY,2.8,16,9,black);
    strut(rear+1,stockY-5,stop,y-3,2.6,5.6,color);
    strut(rear+1,stockY+6,stop,y+2,3.3,7,color);
    strut(rear+1,stockY+7.4,stop,y+3.2,.7,7.4,steel);
    block(stop,y,4,9,8,color);
    pin(stop,y+2,9);
  }
  function lower(back,end,color=blue) {
    const length=end-back,mid=(end+back)/2;
    shape([[back,y+4],[end,y+4],[end,y-6],[end-2,y-8],[9,y-8],[7,y-5],[back,y-5]],10,color);
    strut(back,y+3.25,end,y+3.25,1.15,10.1,steel);
    strut(back+1,y+2.9,mid-3,y+2.9,.6,10.3,light);
    block(mid,y-3,length,.9,10.35,rubber);
    block(end-4.4,y-7.3,7.9,1.6,10.5,0x353636);
    block(end-5,y-6.7,7,.65,10.7,steel);
    block(mid,y,10,2.7,1,black,-5);
    block(mid-5*recoil,y+.25,7,1.46,1.6,steel,-5);
    pin(1,8,10.8,black);
    pin(end-4,y-5,10.8,brass,1.3);
    strut(-3,y,4,y+1.8,1.7,1.5,rubber,5.3);
    strut(-3,y+.6,4,y+2,.68,1.6,steel,5.3);
    pin(-3,y,12.6,iron,2.5);
    pin(-3,y,13,black,1.1);
    pin(end-3,y+1.5,10.7,black);
  }
  function clip(z,length,w=9,curve=2,color=0x49484a) {
    const top=6.7+travel, mid=top-length*.55, end=top-length;
    const l=z-w*.5, r=z+w*.5;
    shape([[l,top],[r,top],[r+.16*curve,mid],[r+.46*curve,mid*.5+end*.5+curve*.1],
      [r+curve,end+curve*.44],[l+curve,end],[l+.46*curve,mid*.5+end*.5-.8],
      [l+.16*curve,mid-1]],7.4,color);
    for(const [start,line] of [[l+2,rubber],[l+3.1,steel],[r-2,rubber]]) {
      strut(start,top,start+.16*curve,mid,.82,7.7,line);
      strut(start+.16*curve,mid,start+curve,end+curve*(start-l)/w*.44,.82,7.7,line);
    }
    strut(l+curve,end,r+curve,end+curve*.44,1.5,8.3,rubber);
  }
  function rail(back,end,top) {
    block((back+end)/2,top,end-back,1.9,5.4,iron);
    for(let z=back;z<end;z+=3.5)block(z,top+1,2,1.1,6,steel);
  }
  function scope(z,axis,length=34,diameter=8) {
    const back=z-length*.5,end=z+length*.5;
    block(z,axis-4,16,6,7,rubber);
    tube(back,end,axis,diameter*.62,iron);
    tube(back,back+length*.23,axis,diameter*.92,blue);
    tube(end-length*.25,end,axis,diameter,rubber);
    tube(end-length*.26,end-length*.18,axis,diameter*.87,iron);
    for(const side of [-1,1])block(z+side*6,axis-1.5,2,diameter*.94,diameter*.85,black);
    tube(back-.6,back+.8,axis,diameter,steel);
    tube(back-1,back-.5,axis,diameter*.76,0x335568);
    tube(end-1.5,end,axis,diameter,steel);
    tube(end-.2,end+.6,axis,diameter*.83,0x1f3939);
    tube(end+.5,end+1,axis+1,diameter*.35,0x89b2ae,-1);
    pin(z,axis,diameter+2,rubber,diameter*.63);
    pin(z,axis,diameter+2.6,steel,diameter*.36);
    block(z,axis+diameter*.42,4,4,5,rubber);
    block(z,axis+diameter*.66,5,1.4,6,steel);
    for (const side of [-1,1]) {
      tube(z-4,z+4,axis+diameter*.24,.8,steel,side*diameter*.22);
      tube(end-length*.24,end-3,axis+diameter*.31,1,iron,side*diameter*.4);
    }
  }
  function post(z,height=9) {
    block(z,y,3,7,7,iron);
    block(z,y+height*.5,1.8,height,2.5,blue);
    strut(z-5,y+2,z,y+height-2,1.7,3.2,blue);
    block(z,y+height,1.65,1.1,2.7,light);
  }
  function fore(back,end,color=rubber) {
    tube(back,end,y,10,color);
    for(let z=back+2;z<end;z+=2.6)tube(z,z+.9,y,10.5,iron);
    tube(end-2,end,y,10.6,black);
  }
  function barrel(back,diameter=4) {
    tube(back,tip,y,diameter,blue);
    for(const side of [-1,1])tube(back,tip-9,y+diameter*.37,.65,steel,side*diameter*.34);
    tube(tip-8,tip-6,y,diameter+.9,iron);
    tube(tip-6,tip,y,diameter+1.65,rubber);
    grooves(tip-5,y,3,1.7,1.5,diameter+1.85,black);
    bore(tip,y,diameter+1.7);
  }
  function handle(start,stop,rise) {
    const base=y+4;
    strut(start,base,start+2,base+rise,2.5,7.5,blue);
    block(stop-1,base+rise*.5,3.8,rise,7.5,blue);
    block((start+stop)/2+1,base+rise,stop-start,2.2,7,blue);
    block((start+stop)/2+1,base+rise+.55,stop-start,.85,7.2,steel);
    pin(start+2,base+rise,9,iron,3.2);
    pin(start+2,base+rise,9.3,black,1.6);
  }
  if (id.startsWith('kestrel_m4')) {
    fixedStock(-5,olive,true);
    grip();
    lower(-6,20);
    tube(-7,21,y,7.4,0x4d5155);
    block(8,y,13,3,1.6,black,-5);
    block(7-recoil*4,y+.45,8,1.5,1.8,iron,-5);
    block(10,y+.6,3,.9,2,brass,-5);
    block(14,y,2.8,5,1,0x3c3b3a,5.2);
    strut(4,y-1,12,y-1,1,1,steel,5.3);
    block(-4,y+4,3.7,2.4,9.6,blue);
    handle(-5,17,6.5);
    fore(20,44);
    post(48);
    if(id.endsWith('_suppressed')) {
      tube(44,60,y,4,blue);
      suppressor(60,tip,y,8.6);
    } else barrel(44);
    clip(13.6,22,9,2.6,iron);
  } else if (id==='kz_47'||id==='sentinel_556') {
    const wood=id==='kz_47';
    const color=wood?walnut:blue;
    if(wood) fixedStock(-4,walnut);
    else foldingStock(-6);
    grip(wood?darkWood:rubber);
    lower(-5,24,0x48474a);
    tube(-5,24,y+3.5,5,iron);
    strut(0,y-2,19,y+3,1.7,1.4,steel,-5.6);
    pin(0,y-2,11.5,iron,2.3);
    block(23,y+4,6,4,7,rubber);
    shape([[24,y+3.3],[42,y+3.5],[42,y-3],[39,y-5],[24,y-5]],10,color);
    tube(24,43,y+3.5,5,color);
    if(wood) {
      for(let z of [29,36])block(z,y+1,4,1.4,10.3,0x352323);
      strut(25,y+4,41,y+4,1,8.7,0xc77037);
      strut(26,y+2.75,40,y+2.75,.9,10.5,0xea9754);
      strut(25,y-2.3,39,y-2.5,.9,10.4,darkWood);
    } else grooves(25,y,8,2,6,10.4,black);
    barrel(42);
    tube(43,53,y+4,3,iron);
    strut(53,y+4,55,y,3,4,blue);
    post(tip-6,8);
    clip(14.6,25,9.4,7,0x444346);
  } else if(id==='kron_552'||id==='kron_550_dmr'||id==='rh_308_auto') {
    const compact=id==='kron_552', fixed=id==='rh_308_auto', front=compact?42:51;
    if(fixed)fixedStock(-5.5,0x485345);
    else foldingStock(-7);
    grip();
    lower(-6,21,0x4c5146);
    rail(-6,19,y+5);
    scope(5,y+11,compact?21:37,compact?6.7:8.7);
    block((20+front)/2,y,front-20,10.1,10.6,0x434a3c);
    grooves(22,y-1,compact?9:13,2.2,6,11,0x272b26);
    for(let z=21;z<front-2;z+=4.5)block(z+1.5,y+3,3,1.6,11,black);
    barrel(front);
    post(front+2,7);
    clip(13,24,9,compact?5:3,0x4a5143);
    if(!compact&&!fixed)for(const x of [-4,4]) {
      tube(35,64,y-6,2.6,blue,x);
      block(38,y-6,2,4.8,3.2,rubber,x);
    }
  } else if (id==='moretti_12g'||id==='moretti_auto12') {
    const pump=id==='moretti_12g';
    shape([[rear,9],[-12,11],[-5,y+3],[2,y+3],[2,y-5],[-4,y-6],[-8,3],[-4,-5],[-11,-3],[-14,0],[rear,-6]],9.8,0x484644);
    block(rear,2,2,16,10.5,black);
    strut(rear+1,7,-12,9,.95,10.5,steel);
    strut(rear+2,1,-14,4,1,10.5,0x3c3531);
    strut(-12,9,-4,y+1,.95,10.5,steel);
    trigger(11,1,8);
    strut(-6,3,4,2,2.25,2.8,rubber);
    block(10,y-1,24,9,10,0x4c4846);
    block(10,y+2.5,24,.9,10.1,steel);
    block(10,y-4.1,23,1.4,10.2,rubber);
    block(15,y+1,11.5,3.4,10.3,black);
    block(15-4*recoil,y+1,9.7,1.9,10.5,steel);
    block(17-4*recoil,y+1.6,5.3,.9,10.6,light);
    if(!pump) {
      rail(0,21,y+4.6);
      block(4,y+6,3,4,6,black);
    }
    pin(4,y-2,10.4,black);
    tube(22,tip,y,4.4,iron);
    bore(tip,y,4.6);
    tube(22,55,y-4.7,4.4,blue);
    const z=(pump?42-9*recoil:40);
    block(z,y-4,23,7.3,10.2,rubber);
    grooves(z-10,y-4,10,2.05,6,10.5,iron);
    block(z,y-2.3,21,.95,10.7,steel);
    block(tip-4,y+3.1,2,2.5,3,brass);
    if(reload)tube(10,17,2-6*reload,3.7,0xac3f2d);
  } else if(id==='rh_u45'||id==='rh_sub5') {
    const sub=id==='rh_sub5';
    if(sub)block(rear,y-2,2,15,9,rubber);
    else foldingStock(-7);
    grip();
    lower(sub?-10:-7,20);
    tube(sub?-10:-7,21,y+2,6.1,iron);
    if(sub){
      tube(9,43,y+5,3,blue);
      tube(19,42,y-1,10.4,rubber);
      strut(19,y-5,41,y-3,1.4,9.5,iron);
      pin(27-recoil*6,y+5,12,steel);
    } else {
      block(31,y,23,10,10,blue);
      grooves(21,y-1,10,2.1,6,10.5,rubber);
      rail(-5,19,y+5.3);
    }
    barrel(41);
    post(42,sub?8:7);
    block(-4,y+6,4,4.2,5,iron);
    clip(13,24,sub?7.3:8.2,sub?5:2);
  } else if(id==='bauer_s9'||id==='m10_micro') {
    const mini=id==='m10_micro';
    grip();
    const back=mini?-11:-9, stop=mini?18:24;
    block((back+stop)/2,y-1,stop-back,mini?10:9.4,9.4,blue);
    block((back+stop)/2,y+2.7,stop-back,.95,9.8,steel);
    block((back+stop)/2,y-4,stop-back-1,1.25,9.8,black);
    pin(-4,y,10.2,black,2.5);
    pin(-4,y,10.6,steel,1.1);
    block(5,y,10,3,9.8,rubber);
    block(6-recoil*4,y+.6,6,1,10,iron);
    for(let z of [back+2,stop-2])block(z,y+5,2,2.8,4,iron);
    if(mini) {
      block(back-1,y-1,2,11,10,iron);
      block(4,y+5,3,1.7,3,black);
      block(10,y-1,1,10,10,black);
      tube(stop,tip,y,4.5,blue);
      bore(tip,y,4.7);
    } else {
      rail(back+3,stop-4,y+4);
      grooves(13,y,4,2.7,4.6,9.9,black,12);
      suppressor(stop,tip,y,6.8);
      block(19,2,5.5,15,6.7,rubber);
      for(let i=0;i<4;i++)block(19,4-2.6*i,6,1,7,iron);
    }
    block(-2,-12+travel,6.2,mini?19:12,6.5,blue,0,6);
    block(-2.8,-(mini?21:18)+travel,7.5,1.6,7.2,black);
  } else if(id==='arden_r90') {
    // Both thumb holes remain open through the bullpup chassis.
    block(-23,y-2,40,12,10.5,0x484e46);
    block(-39,10,8,18,11,rubber);
    block(-2,12,51,7,11,blue);
    shape([[-38,8],[-14,8],[-19,5],[-19,1],[-14,-2],[-9,-3],[-4,-1],[-1,2],[1,-3],[-7,-7],[-15,-7],[-26,0],[-39,.8]],9.5,0x484e46);
    strut(-4,-4,2,11,8,9.4,0x4e5047);
    trigger(9,4,9);
    strut(6,10,10,0,5.6,10,0x4e5047);
    strut(8,-2,15,-2,4.4,9.5,0x4e5047);
    strut(15,-2,19,10,6.8,10,0x4e5047);
    block(22,9,4,11,11,rubber);
    block(-3,12,49,.95,11.2,iron);
    block(-3,9.5,49,1.1,11.3,black);
    pin(-29,9,11.4,rubber,2);
    pin(-3,10,11.4,black,1.6);
    const magHeight=18+travel;
    block(-4,magHeight,39,4.4,9,0x756044);
    grooves(-21,magHeight,15,2.45,3,9.7,brass);
    block(13,magHeight,9,5,10,rubber);
    handle(0,22,7);
    block(12,26,15,3,8,black);
    block(18,29,3,5,8,blue);
    barrel(23);
  } else if (id==='rafale_556'||id==='bauer_a77') {
    const rafale=id==='rafale_556', front=rafale?31:32, color=rafale?0x41454c:0x506675;
    shape([[rear,17],[front,17],[front,9],[16,9],[8,7],[-26,7],[-32,1],[rear,1]],11.5,color);
    block(rear,stockY,2,17,12,black);
    block((front+rear)/2,15,front-rear-1,1.1,11.9,steel);
    block((front+rear)/2,9,front-rear-3,1.35,11.9,rafale?rubber:0x354c52);
    strut(-4,-6,2,9,8.4,9.2,color);
    strut(0,-7,10,-7,2.4,7.4,color);
    strut(10,-7,16,9,3.3,7.4,color);
    trigger(10,2,7);
    clip(-20,19,8.2,1);
    block(-23,13,10,2.7,11.7,rubber);
    if(rafale) {
      handle(-13,32,8);
      fore(15,32);
      grooves(15,11.5,7,2.4,6.8,12,rubber);
      pin(-7,10,11.8,black,1.6);
    } else {
      block(6,17,13,4,8,black);
      scope(5,23,23,7);
      strut(-35,2,-27,9,1,11.7,iron);
      pin(27,13,12,black,1.7);
      strut(-10,11,17,11,.8,11.8,0x44606b);
    }
    barrel(front);
  } else if(id==='apex_338'||id==='bauer_recon') {
    const apex=id==='apex_338', front=apex?57:55, color=apex?0x768249:0x514a3d;
    if(apex) {
      block(-35,7,7,14,11,black);
      shape([[-32,14],[-1,14],[0,10],[-8,8],[-13,8],[-16,5],[-14,2],[-10,2],[-7,6],[-5,0],[-15,-1],[-24,3],[-32,2]],10.7,color);
      block(-25,12,14,6,11,0x656e40);
      strut(-4,-3,2,10,8.5,8,color);
      pin(-25,9,11.5,rubber,2.6);
      tube(86,95,y,5.1,rubber);
    } else {
      shape([[rear,8],[-16,10],[0,14],[0,8],[-9,5],[-12,1],[rear,-6]],10.6,color);
      block(rear,2,2.6,15,11,rubber);
      strut(-6,0,2,9,9,9.5,color);
    }
    trigger(10,1,8);
    shape([[-5,y+1],[front,y],[front,y-4],[21,y-6],[4,y-6],[-6,y-3]],10.2,color);
    strut(22,y-.8,front-1,y-1,.95,10.7,apex?0x96a36b:steel);
    strut(21,y-4.8,front-2,y-3,1.3,10.5,apex?0x515f2f:0x42352b);
    tube(-5,tip,y,4,blue);
    if(apex)grooves(87,y,3,3,2.2,5.5,black);
    pin(21,y-3,10.8,rubber,1.9);
    pin(52,y-2,10.8,rubber,1.4);
    block(9,y+2,22,5,8,rubber);
    block(11,y+1.9,12,3.5,8.5,iron);
    const bolt=4-recoil*8;
    strut(bolt,y+2,bolt-3,y-2,2.2,2.6,iron,-6);
    pin(bolt,y+2,13,iron);
    pin(bolt-3,y-2,13.5,black,3);
    clip(14,9,10,.3);
    scope(10,y+10,43,9.1);
    bore(tip,y,apex?5.2:4.5);
  } else if(id==='arden_saw249') {
    foldingStock(-7);
    strut(-22,stockY-5,-15,y+2,3.3,7,iron);
    grip();
    lower(-7,26,0x636155);
    block(10,y+5,31,4,10.7,0x53513f);
    block(16,y,9,8,11,black);
    block(39,y,26,11,12,0x4b5045);
    grooves(28,y+1.4,6,4.5,3.6,12.3,black,16);
    block(42,y-4.7,29,2,12.4,black);
    block(21,y-7,10,5,10.3,rubber);
    block(20,y,5,10,13.7,0x5c452c);
    for(let z=18;z<23;z+=2)block(z,y,1.45,9,14,brass);
    const b=-5+travel;
    block(22,b,14.5,19,14,0x80704f);
    block(22,b,10,14,14.5,0x665d47);
    block(22,b,8,12,15,0x81765e);
    block(22,b+9,15,2.2,15,rubber);
    for(let i=0;i<7;i++)tube(17,23,y+3-2.15*i,1.65,brass,7.2);
    // Rigid top carry handle. The twin legs fold beneath the fore-end while
    // carried, unlike the deployed support visible on the purchase card.
    block(24,y+8,2.2,10,4.7,blue);
    tube(13,25,y+12,3.5,rubber);
    grooves(14,y+12,4,2.5,2.6,3.8,iron);
    barrel(52,5);
    post(82);
    tube(51,67,y-3.5,4,iron);
    for(const side of [-1,1]) {
      strut(64,y-3,42,y-8,2,2.6,iron,5*side);
      block(43,y-8,2,5,3.3,black,5*side);
    }
  } else throw Error('Missing weapon profile '+id);
}
