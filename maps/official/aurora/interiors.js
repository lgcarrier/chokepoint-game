import {instruments} from './instruments.js';
import {canopies} from './canopies.js';

const both=[-1,1],tau=Math.PI*2;

// Axial sections are [offset, radius, finish, brightness]. Join annular
// shoulders directly instead of nesting capped cylinders at the couplings.
function shaft({face},x,y,z,profile,n,capped=true) {
  const point=(i,u,r)=>[x+u,y+r*Math.sin(tau*i/n),z+r*Math.cos(tau*i/n)];
  let prev;
  for(const [u,r,mat,shade=1] of profile){
    const ring=Array.from({length:n},(_,i)=>point(i,u,r));
    if(!prev){
      if(capped)face(mat,ring,[-1,0,0],.69);
    }else for(let i=0;i<n;i++){
      const j=(i+1)%n,t=tau*(i+.5)/n;
      // Soft fill from the roof strips and a contact falloff at the skirt.
      const tone=.82+.29*Math.sin(t)+.24*Math.max(0,Math.sin(t)*2-1);
      face(mat,[prev.ring[i],prev.ring[j],ring[j],ring[i]],
        [prev.r-r,Math.sin(t)*(u-prev.u),Math.cos(t)*(u-prev.u)],shade*tone);
    }
    prev={ring,u,r,mat};
  }
  if(capped)face(prev.mat,prev.ring,[1,0,0]);
}

function turbine(p,num,k,mesh,{plate,cap}) {
  const {x,y,z,w,h,d}=p;
  const {dark,steel,brass,orange,glow}=k;
  const {box,beam}=mesh;
  const cy=y+h-1.25;
  const block=(mat,a,b,c,e,f,g)=>box(mat,x+a,y+b,z+Math.min(c,g),x+e,y+f,z+Math.max(c,g));
  block(dark,-w/2,0,-d/2,w/2,.28,d/2);
  block(steel,-4.18,.27,-1.52,4.18,.42,1.52);
  block(dark,-4.05,.42,-1.05,4.05,1.02,1.05);
  // Steam chest, bolted split flanges, coupling and alternator.
  shaft(mesh,x,cy,z,[
    [-4.2,.81,dark],[-4.14,.91,steel],[-3.9,.91,steel],[-3.86,.79,dark],
    [-3.64,.79,brass],[-3.61,1.09,brass],[-3.51,1.17,brass],[-3.07,1.17,brass],
    [-3.07,1.24,brass],[-2.96,1.24,brass],[-2.96,1.18,dark],[-2.88,1.18,dark],
    [-2.88,1.24,brass],[-2.77,1.24,brass],[-2.77,1.17,brass],[-2.06,1.17,brass],
    [-1.81,1.11,brass],[-1.18,.86,brass],[-.88,.86,brass],[-.86,.91,brass],
    [-.72,.91,brass],[-.72,.61,brass],[-.65,.58,dark],[.25,.58,steel],
    [.25,.74,dark],[.38,.74,dark],[.38,1.16,brass],[.45,1.22,brass],
    [.72,1.22,brass],[.72,1.09,brass],[2.9,1.09,brass,.78],[2.9,1.22,brass],
    [3.15,1.22,brass],[3.22,1.15,brass],[3.22,.81,brass],[3.44,.81,steel],
    [3.54,.88,dark],[4.1,.88,steel],[4.2,.78,steel]
  ],32);
  for(let j=0;j<20;j++){
    const t=(j+.5)*tau/20,at=(a,r)=>[x+a,cy+Math.sin(t)*r,z+Math.cos(t)*r];
    for(const a of [-3.07,.38,3.22]){
      const s=a<2?-1:1,r=a<0?1.19:1.04;
      beam(dark,at(a-s*.01,r),at(a+s*.067,r),.044,.044,6);
    }
    beam(brass,at(.71,1.117),at(2.91,1.117),.059,.059,8);
  }
  for(const s of both){
    // Each end cap sits proud of its split bearing pedestal.
    const end=(a,b,r,m)=>beam(m,[x+s*a,cy,z],[x+s*b,cy,z],r,r,24);
    end(4.19,4.22,.71,dark);end(4.22,4.24,.66,steel);
    cap('pump',x+s*4.246,cy,z,s,.65,32);
    for(const ox of [-3.91,-1.28,3.76]){
      const a=ox-.185,b=ox+.185;
      block(steel,a,.42,s*1.18-.1,b,1.67,s*1.18+.1);
      beam(dark,[x+ox,y+.52,z+s*1.42],[x+ox,cy+.4,z+s*.63],.14);
      block(steel,a,1.44,s*.85-.44,b,1.67,s*.85+.44);
    }
    const side=(a,b,c,e,f,g)=>block(dark,a,b,s*c,e,f,s*g);
    side(-3.56,1.49,.75,-1.99,1.62,1.32);
    side(-.79,.48,.69,.19,1.84,1.49);
    side(1,1.17,1,2.68,2.04,1.29);
    side(-2.85,.48,.81,-1.68,1.33,1.36);
    plate('dial',x-.51,y+1.54,z+s*1.496,0,s,.35,.35);
    plate('dial',x-.09,y+1.54,z+s*1.496,0,s,.35,.35);
    plate('scope',x-.3,y+1.04,z+s*1.496,0,s,.85);
    plate(num===1?'04':'G',x+1.84,y+1.61,z+s*1.30,0,s,1.57,.775);
    plate('honey',x-2.265,y+1.04,z+s*1.37,0,s,.93);
    // The bearing oil circuit hugs the lower half of the casing. Keep
    // all new pipework and gauges inside the existing plinth outline.
    for(const [elevation,mat,tap] of [[.51,k.copper,-3.73],[.68,steel,-3.56]]){
      const at=(a,b=elevation)=>[x+a,y+b,z+s*1.373];
      beam(mat,at(tap),at(-.79),.044,.044,8);
      beam(mat,at(tap),at(tap,1.52),.044,.044,8);
      beam(mat,at(tap,1.52),[x+tap,y+1.52,z+s*.74],.044,.044,8);
      for(const a of [-3.36,-1.35])beam(dark,at(a),at(a+.09),.068,.068,8);
    }
    for(let i=0;i<9;i++){
      const a=-3.53+.18*i;
      block(steel,a,1.594,s*1.265-.043,a+.077,1.69,s*1.265+.043);
    }
    for(const a of [-3.81,-1.09,.63,3.4]){
      const foot=z+s*1.4;
      beam(dark,[x+a,y+.4,foot],[x+a,y+.5,foot],.074,.074,6);
    }
    const anchor=[x-.29,cy,z+s*1.44];
    const tip=[x-.29,cy+.53,z+s*1.44];
    beam(steel,anchor,tip,.043,.043,8);
    beam(dark,tip,[x-.29,cy+.53,z+s*1.53],.22,.22,16);
    plate('dial',x-.29,cy+.53,z+s*1.537,0,s,.31,.31);
    plate('stripe',x,y+.145,z+s*(d/2+.004),0,s,1.46,.16);
    for(const a of [-.57,-.36,-.15,.06])block(a>0?orange:glow,a,.62,s*1.49-.015,a+.096,.68,s*1.49+.015);
    for(const [yy,mat] of [[.63,steel],[.89,orange]]){
      const at=a=>[x+a,y+yy,z+s*1.19];
      beam(mat,at(.23),at(3.18),.084,.084,10);
      for(const a of [.29,1.49,2.98])beam(dark,at(a),at(a+.086),.118,.118,10);
      for(const a of [.25,3.16])beam(mat,at(a),[x+a,y+yy,z+s*.81],.084,.084,10);
    }
  }
}

function rack({x,y,z,w,h,d},idx,k,mesh,{plate,cap}) {
  const {dark,steel,iceCore,white,glow}=k;
  const {box,beam}=mesh;
  const half=w/2,depth=d/2,rows=4,cols=10,pitch=(h-.24)/rows;
  for(let j=0;j<=rows;j++){
    const yy=y+.08+j*pitch;
    box(dark,x-half+.068,yy,z-depth,x+half-.068,j===rows?y+h:yy+.064,z+depth);
    if(j===rows)break;
    for(const s of both){
      const edge=x+s*(half-.061),tag=z+s*1.77;
      box(k.orange,edge-.012,yy+.013,tag-.17,edge+.012,yy+.052,tag+.17);
      for(let t=0;t<=j;t++)box(white,edge-.012,yy+.013,z-.24+t*.086,edge+.012,yy+.052,z-.18+t*.086);
    }
    // Sleeves run east-west in the long racks. The exposed ice ends and
    // alternating witness stripes identify this aisle from either direction.
    for(let i=0;i<cols;i++){
      const zz=z+(i-(cols-1)/2)*(d-.27)/cols;
      const c=(i+2*j+idx)%4===0?white:steel;
      // The machined lip is in the cap chart, saving two annular faces
      // per sleeve and allowing a rounder profile for the same cost.
      const axial=yy+.247;
      shaft(mesh,x,axial,zz,[
        [-half+.02,.185,c],[-half+.13,.185,c],
        [half-.13,.185,iceCore],[half-.02,.185,c]
      ],12,false);
      for(const s of both)cap('lens'+((i*5+idx+3*j)%4),x+s*(half-.02),axial,zz,s,.185,12);
    }
  }
  for(const s of both){
    const xx=x+s*(half-.047),zz=z+s*(depth-.066);
    for(const a of [z-depth+.065,z,z+depth-.065])
      box(steel,xx-.047,y,a-.057,xx+.047,y+h,a+.057);
    for(const t of both)beam(dark,[x+t*(half-.1),y+.16,zz],[x-t*(half-.1),y+h-.1,zz],.038);
    box(dark,x-.46,y+h-.76,zz-.065,x+.46,y+h-.26,zz+.065);
    plate('rack'+idx,x,y+h-.51,zz+s*.073,0,s,.88,.44);
    plate('stripe',x,y+.112,zz+s*.071,0,s,1.155,.056);
    for(const a of [z-depth+.065,z,z+depth-.065]){
      box(k.yellow,xx-.053,y+.1,a-.062,xx+.053,y+.41,a+.062);
    }
    box(glow,xx-.042,y+h-.073,z-depth+.12,xx+.042,y+h-.051,z+depth-.12);
  }
}

// Recess the twin displays into the console so a line over the bright
// counter is also a clear shot. The reverse side is a bank of drawers.
function workstation({x,y,z,w,h,d,kind},idx,k,mesh,{plate,worktop}) {
  const {dark,steel,enamel,teal,glow}=k;
  const {box}=mesh;
  const a=w/2,b=d/2,console=kind==='console';
  function block(m,l,u,v,r,U,V){box(m,x+l,y+u,z+Math.min(v,V),x+r,y+U,z+Math.max(v,V));}
  block(dark,-a+.09,0,-b+.08,a-.09,.17,b-.08);
  block(steel,-a+.03,.14,-b+.08,a-.03,h-.09,b-.078);
  block(dark,-a,h-.099,-b,a,h-.055,b);
  block(enamel,-a,h-.055,-b,a,h,b);
  for(const s of both){
    const end=s*(a-.025);
    block(enamel,end-.024,.16,-b+.04,end+.024,h-.108,b-.04);
    plate('night',x+s*a,y+.42,z,s,0,1.07,.27);
    block(teal,end-.026,h-.27,-b+.04,end+.026,h-.18,b-.04);
  }
  const drawers=(s,n)=>{
    const pitch=(w-.126)/n;
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*pitch;
      for(let i=0;i<3;i++){
        const height=(h-.32)/3,lo=.176+i*height;
        block(enamel,u-pitch/2+.012,lo,s*(b-.084),u+pitch/2-.012,lo+height-.012,s*(b-.033));
        block(dark,u-.155,lo+height-.085,s*(b-.036),u+.155,lo+height-.041,s*(b-.003));
        plate('pod'+((j+idx)%6),x+u,y+lo+.075,z+s*(b-.025),0,s,.207,.092);
      }
    }
  };
  drawers(-1,4);
  if(console){
    // Flush light table with a stainless surround, capacitive controls
    // and a digitised section. The top remains a playable landing.
    block(steel,-1.74,h,-.63,1.74,h+.009,.63);
    block(dark,-1.69,h+.009,-.58,1.69,h+.016,.58);
    worktop(idx%2?'B':'survey',x-.35,y+h+.021,z,2.44,.98);
    worktop('bay'+(idx%4),x+1.25,y+h+.021,z-.24,.66,.44);
    worktop('A',x+1.25,y+h+.021,z+.25,.66,.41);
    block(dark,-a+.095,.46,b-.098,a-.095,h-.116,b-.013);
    for(const s of both){
      const u=.737*s;
      plate(s<0?'A':'B',x+u,y+.788,z+b-.007,0,1,1.272,.599);
      block(glow,u-.62,.386,b-.08,u+.62,.405,b-.011);
      for(let j=0;j<3;j++)plate('bay'+j,x+s*1.566,y+.602+j*.204,z+b-.006,0,1,.296,.18);
    }
    plate('lift',x,y+.309,z+b-.07,0,1,.89,.206);
  }else{
    drawers(1,5);
    // Flush sample hatch and stainless working surface.
    block(steel,-1.5,h,-.45,-.12,h+.006,.45);
    block(dark,-1.46,h+.006,-.41,-.16,h+.009,.41);
    block(enamel,-1.44,h+.009,-.39,-.18,h+.011,.39);
    worktop('chiller',x-.81,y+h+.015,z,1.22,.735);
    worktop('pod'+(idx%6),x+.178,y+h+.009,z,.452,.23);
    for(let i=0;i<5;i++)block(steel,.53+i*.18,h,-.35,.559+i*.18,h+.006,.35);
  }
}

function cryostat({x,y,z,w,h,d},index,k,mesh,{plate,coldWell}) {
  const {dark,steel,enamel,teal,glow}=k;
  const {box,beam,lathe}=mesh;
  const a=w/2,b=d/2;
  const block=(m,l,u,v,r,U,V)=>box(m,x+l,y+u,z+v,x+r,y+U,z+V);
  block(dark,-a+.05,0,-b+.03,a-.05,.18,b-.03);
  block(enamel,-a+.04,.15,-b+.08,a-.04,h-.08,b-.61);
  block(dark,-a+.044,.19,b-.612,a-.044,h-.095,b-.509);
  block(enamel,-a,.16,-b+.044,a,.65,b);
  block(enamel,-a,h-.396,-b+.044,a,h,b-.024);
  block(teal,-a,.53,b-.047,a,.622,b+.002);
  block(steel,-a+.031,h-.341,b-.026,a-.031,h-.295,b-.011);
  plate('pod'+index,x-.393,y+h-.18,z+b-.017,0,1,.51,.236);
  plate('lift',x+.25,y+h-.18,z+b-.017,0,1,.71,.167);
  plate('night',x-.25,y+.343,z+b+.005,0,1,.87,.233);
  plate('bay'+(index%4),x+.469,y+.343,z+b+.005,0,1,.436,.249);
  // Opaque seals close both ends. The back of the half cylinder is
  // recessed into the cabinet, inside the same footprint as the shell.
  const cz=z+b-.48;
  coldWell(x,y,cz,.45,.782,2.122);
  for(const base of [.65,2.11]){
    lathe(steel,x,y+base,cz,[[0,.433],[.04,.474],[.12,.474],[.146,.417]],20);
    lathe(glow,x,y+base,cz,[[.066,.478],[.085,.478]],20);
  }
  for(const s of both){
    const e=s*(a-.101);
    block(enamel,e-.1,.64,-b+.074,e+.1,h-.39,b-.006);
    block(teal,e-.067,.834,b-.013,e+.067,h-.599,b);
    block(glow,e-.019,1.018,b-.001,e+.019,1.947,b+.006);
    block(dark,e-.02,.884,-b+.022,e+.02,2.12,-b+.134);
    for(const v of [.33,2.41]){
      const u=s*(a-.078);
      block(steel,u-.080,v,-b+.026,u+.080,v+.065,b-.08);
    }
    plate('bay'+(index%4),x+s*a,y+1.53,z,s,0,.56,.32);
    plate('filter',x+s*a,y+.955,z,s,0,.525,.525);
    plate('pod'+index,x+s*a,y+1.98,z,s,0,.603,.3);
    const clamp=s*.68;
    for(const v of [.725,2.047]){
      block(steel,clamp-.074,v,b-.023,clamp+.074,v+.078,b+.008);
      block(teal,clamp-.036,v+.012,b+.005,clamp+.036,v+.065,b+.012);
    }
    const tx=x+s*.549;
    beam(steel,[tx,y+.68,z+b-.048],[tx,y+2.23,z+b-.048],.031,.031,8);
  }
  block(dark,-.696,.28,-b+.012,.696,h-.255,-b+.12);
  plate('night',x,y+.696,z-b+.005,0,-1,1.14,.67);
  plate('night',x,y+2.08,z-b+.005,0,-1,1.14,.44);
  plate('tank'+(index%3+1),x,y+1.435,z-b+.005,0,-1,.6,.6);
}

export function interiors(G,layout,kit,mesh) {
  const gauges=instruments(G.THREE,mesh),{plate}=gauges;
  const k={...kit,enamel:kit.white,teal:kit.glass,brass:kit.yellow};
  let turbines=0,pods=0,racks=0,desks=0;
  for(const p of layout.props){
    switch(p.kind){
      case 'turbine':turbine(p,++turbines,k,mesh,gauges);break;
      case 'rack':rack(p,racks++,k,mesh,gauges);break;
      case 'console':case 'bench':workstation(p,desks++,k,mesh,gauges);break;
      case 'cryo':cryostat(p,pods++,k,mesh,gauges);break;
    }
  }
  canopies(layout,k,mesh,plate);
}
