import {antenna} from './antenna.js';
import {siteFittings} from './site-fittings.js';

const both=[-1,1],tau=Math.PI*2;

// The square roof opening lands on the 45-degree seams. The two skins
// of the observatory meet at the lantern above the central test bench.
function dome(layout,k,{face,beam,lathe}) {
  const {dark,steel,snow,enamel,teal,glow}=k;
  const x=19.5,z=26.5,n=48;
  const point=(i,r,y)=>[x+r*Math.cos(tau*i/n),y,z+r*Math.sin(tau*i/n)];
  layout.canopies.push(Array.from({length:n},(_,i)=>point(i,1.94,14.94)));
  const square=(i,y=8.5)=>point(i,7/Math.max(Math.abs(Math.cos(tau*i/n)),Math.abs(Math.sin(tau*i/n))),y);
  function band(i,r,y,R,Y,mat,out=1,shade=1){
    const a=tau*(i+.5)/n;
    const corners=[point(i,r,y),point(i+1,r,y),point(i+1,R,Y),point(i,R,Y)];
    if(out===1&&y>=8.86)layout.canopies.push(corners);
    face(mat,corners,
      [out*Math.cos(a)*(Y-y),out*(r-R),out*Math.sin(a)*(Y-y)],shade);
  }
  for(let i=0;i<n;i++){
    face(k.service,[square(i),square(i+1),point(i+1,6.69,8.5),point(i,6.69,8.5)],[0,-1,0],.76);
    face(snow,[square(i,8.88),square(i+1,8.88),point(i+1,6.69,8.88),point(i,6.69,8.88)],[0,1,0]);
    band(i,6.69,8.5,6.61,8.72,teal,-1);
    band(i,6.67,8.467,6.92,8.467,steel);
    if(i%4===2)beam(steel,square(i,8.477),point(i,6.82,8.477),.037);
    band(i,6.61,8.72,6.58,9.02,glow,-1);
    band(i,7.89,8.86,7.78,9.23,dark);
    band(i,7.78,9.23,7.68,9.36,steel);
    const sec=(j,inside)=>{
      const t=1.342*j/9;
      return inside?[6.58*Math.cos(t),9.02+5.37*Math.sin(t)]:[7.68*Math.cos(t),9.36+5.31*Math.sin(t)];
    };
    for(let j=0;j<9;j++){
      for(const inside of [true,false]){
        const a=sec(j,inside),b=sec(j+1,inside);
        const mat=inside?(j===0||j===7?teal:j===8?k.hull:enamel):j>4?snow:k.white;
        const shade=inside?(i%8<4?1:.87)*(1.17-.064*j):(i%8<4?.97:.90);
        band(i,...a,...b,mat,inside?-1:1,shade);
        if(i%4===0)beam(inside?steel:dark,point(i,...a),point(i,...b),inside?.07:.107);
      }
    }
    for(const j of [2,5,8]){
      beam(steel,point(i,...sec(j,true)),point(i+1,...sec(j,true)),.048);
      beam(steel,point(i,...sec(j,false)),point(i+1,...sec(j,false)),.044);
    }
    // Inner baffles, radial locking shoes and small status lamps around
    // the rotating lantern. The exterior skirt and roof chart stay fixed.
    const inset=(j,f)=>{
      const a=sec(j,true),b=sec(j+1,true);
      return a.map((v,d)=>v+(b[d]-v)*f-.021);
    };
    for(const [j,mat] of [[0,i%4?steel:glow],[4,i%4?teal:glow],[7,i%2?glow:teal]])
      band(i,...inset(j,.58),...inset(j,.69),mat,-1);
    if(i%4===0){
      beam(steel,point(i,6.52,9.54),point(i,5.94,8.49),.089,.085);
      beam(teal,point(i,5.94,8.49),point(i,5.94,8.72),.171,.138);
      beam(steel,point(i,5.93,8.57),point(i,6.7,8.57),.085);
      beam(steel,point(i,5.14,7.06),point(i,5.54,7.06),.118,.151);
      beam(enamel,point(i,5.34,7.13),point(i,5.34,7.56),.074);
      beam(teal,point(i,5.34,7.16),point(i,5.34,7.26),.086);
    }
    // Suspended circular raceway and a continuous inward-facing light.
    for(const [r,y,R,Y,mat] of [[5.13,6.97,5.55,6.97,i%4?glow:enamel],
      [5.13,6.97,5.13,7.20,teal],[5.55,6.97,5.55,7.20,steel],[5.55,7.20,5.13,7.20,steel]]){
      band(i,r,y,R,Y,mat,r===5.13&&R===5.13?-1:1);
    }
    band(i,5.48,6.955,5.54,6.955,i%4?teal:steel);
    band(i,5.15,6.943,5.21,6.943,i%4?steel:teal);
    if(i%4===0)beam(steel,point(i,5.34,7.18),point(i,5.34,12.27),.023);
    if(i%8===3)layout.lamps.push([...point(i,5.34,6.79),0xe9faff,2.35]);
  }
  lathe(dark,x,14.04,z,[[0,1.73],[.65,1.89]],32);
  lathe(snow,x,14.68,z,[[0,1.94],[.19,1.73],[.30,.62]],32);
  lathe(glow,x,14.01,z,[[0,1.28],[.04,1.28]],32);
}

function gable(layout,{dark,steel,snow,white,orange,glow},{beam,face,box,lathe}){
  const x=78,z=15.26,Z=42.74,eave=9.38,top=12.64;
  for(const s of both){
    const xx=x+s*14.61;
    const edge=(slope,depth)=>[x+slope*s*14.61,top-slope*(top-eave),depth];
    const pitch=[edge(1,z),edge(1,Z),edge(0,Z),edge(0,z)];
    face(snow,pitch,[0,1,0]);
    layout.canopies.push(pitch);
    box(dark,xx-.064,eave-.17,z,xx+.064,eave,Z);
    for(const depth of [z,Z]){
      const front=depth===z?-1:1;
      face(white,[[x,eave-.08,depth],[xx,eave-.08,depth],edge(0,depth)],[0,0,front]);
      beam(dark,[xx,eave-.11,depth],[x,eave-.11,depth],.139);
      beam(steel,[xx,eave-.06,depth],[x,top-.06,depth],.137);
      beam(snow,[xx,eave+.05,depth],[x,top+.05,depth],.153);
      for(let i=1;i<=5;i++){
        const [a,y]=edge(i/6,depth);
        beam(steel,[a,eave,depth],[a,y,depth],.07);
        beam(dark,[a,eave,depth],edge((i-1)/6,depth),.054);
      }
      const dz=depth+.056*front;
      box(dark,x-.96,10.16,dz-.08,x+.96,11.59,dz+.08);
      for(let i=0;i<7;i++)beam(steel,[x-.96,10.26+.2*i,dz],[x+.96,10.26+.2*i,dz],.135,.044);
    }
    for(let j=0;j<=8;j++){
      const depth=z+(Z-z)*j/8;
      beam(white,edge(0,depth),edge(1,depth),.053);
    }
  }
  beam(snow,[x,top,z],[x,top,Z],.161);
  for(const X of [84,86.2]){
    lathe(dark,X,10.32,20,[[0,.79],[1.47,.79],[1.58,.54],[4.28,.54]],20);
    for(const y of [11.87,13,14.52])
      lathe(steel,X,y,20,[[0,.58],[.12,.58]],20);
    lathe(orange,X,13.63,20,[[0,.552],[.42,.552]],20);
    lathe(glow,X,14.22,20,[[0,.552],[.057,.552]],20);
  }
}

function trusses(layout,{steel,dark,orange,brass},{box,beam}){
  for(const z of [17.2,22.8,28.4,34,39.6]){
    for(const y of [7.96,8.86]){
      box(steel,64.18,y-.104,z-.10,91.82,y+.104,z+.10);
      box(dark,64.18,y-.133,z-.17,91.82,y-.077,z+.17);
    }
    for(let j=0;j<20;j++){
      const x=64.2+j*1.38;
      beam(dark,[x,7.98+(j%2)*.86,z],[x+1.38,8.84-(j%2)*.86,z],.061);
    }
  }
  // Process steam follows the clear strip above the rear turbine wall.
  // The return line stays well above the racks and all stair thresholds.
  for(const [n,x] of [89.4,90.24,90.95].entries()){
    const y=6.24+n*.39,z=16.73+n*.67,r=.235;
    const m=n===1?orange:steel;
    const elbow=Array.from({length:7},(_,i)=>[x-1+Math.sin(i*tau/24),y,z+1-Math.cos(i*tau/24)]);
    const pipe=(a,b,mat=m,rad=r)=>beam(mat,a,b,rad,rad,12);
    pipe([64.21,y,z],elbow[0]);
    for(let i=1;i<elbow.length;i++)pipe(elbow[i-1],elbow[i]);
    pipe(elbow[6],[x,y,42]);
    for(let j=0;j<5;j++){
      const a=66+j*4.9,b=20+j*5;
      pipe([a,y,z],[a+.12,y,z],dark,r+.05);
      pipe([x,y,b],[x,y,b+.12],dark,r+.05);
      beam(dark,[x,y,b+.06],[x,8.99,b+.06],.056);
      beam(dark,[a+.06,y,z],[a+.06,8.99,z],.056);
    }
  }
  for(const p of layout.props.filter(p=>p.kind==='turbine')){
    // A pair of elbows return each overhead branch to the inlet valve
    // directly above the steam chest. All low pipework is over solid cover.
    const x=p.x-2.38,z=p.z,a=16.73;
    const nodes=[[x,6.24,a],[x,5.45,a],[x,5.17,a+.12],[x,5.05,a+.4],
      [x,5.05,z-.4],[x,4.93,z-.12],[x,4.65,z],[x,p.y+2.48,z]];
    for(let i=1;i<nodes.length;i++)beam(steel,nodes[i-1],nodes[i],.238,.238,16);
    for(const h of [5.51,5.71])beam(dark,[x,h,a],[x,h+.105,a],.321,.321,16);
    for(const h of [4.22,4.44])beam(brass,[x,h,z],[x,h+.12,z],.327,.327,16);
    for(const t of [a+.16,z-.16])beam(steel,[x,5.18,t],[x,4.92,t],.216,.216,12);
    for(const t of [18.2,18.36])beam(dark,[x,5.05,t],[x,5.05,t+.092],.308,.308,16);
  }
}

function cooling(layout,{steel,teal,enamel,glow,dark},{box,beam},plate){
  // Feed each cold well from two insulated headers on the back wall.
  for(const s of both){
    const y=4.52+s*.115;
    beam(steel,[10.24,y,18.43],[27.65,y,18.43],.079,.079,10);
    for(const pod of layout.props.filter(p=>p.kind==='cryo')){
      const x=pod.x+s*.31;
      beam(teal,[x,y,18.43],[x,y,pod.z],.06,.06,8);
      beam(steel,[x,y+.05,pod.z],[x,pod.y+pod.h-.01,pod.z],.068,.068,8);
      beam(dark,[x,4.15,pod.z],[x,4.25,pod.z],.109,.109,10);
    }
  }
  for(const x of [10.97,14,19.5,23,27.58]){
    box(steel,x-.077,4.23,18,x+.077,4.81,18.55);
    box(enamel,x-.16,4.29,18,x+.16,4.75,18.15);
  }
  // The three stepped return grilles stay on the west wall, above the
  // player envelope and clear of the partition doorway and bridge stairs.
  for(const z of [20.46,23.75,27.04]){
    box(steel,10.21,4.79,z-1.56,10.51,6.36,z+1.56);
    box(enamel,10.43,4.87,z-1.51,10.64,6.31,z+1.51);
    box(teal,10.61,4.95,z-1.46,10.72,5.73,z+1.46);
    plate('night',10.73,5.35,z,1,0,2.74,.695);
    box(dark,10.59,5.91,z-1.41,10.78,6.15,z+1.41);
    box(glow,10.77,5.97,z-1.36,10.80,6.09,z+1.36);
    for(const s of both)beam(steel,[10.47,6.29,z+s*1.33],[10.47,8.5,z+s*1.33],.08);
  }
}

export function canopies(layout,k,mesh,plate) {
  const {box,beam}=mesh;
  layout.canopies??=[];
  dome(layout,k,mesh);
  box(k.steel,10.29,8.86,35.9,15.75,9.12,41.48);
  box(k.snow,10.27,9.12,35.88,15.77,9.23,41.5);
  antenna(k,mesh,13,9.23,38.7,2.49);
  for(const z of [35.98,41.37]){
    for(const x of [10.47,12.21,13.95,15.69])beam(k.dark,[x,9.12,z],[x,10.12,z],.034);
    for(const y of [9.67,10.12])beam(k.steel,[10.47,y,z],[15.69,y,z],.042);
  }
  gable(layout,k,mesh);
  trusses(layout,k,mesh);
  cooling(layout,k,mesh,plate);
  siteFittings(k,mesh,plate);
  // Cleanroom panel joints stop at the opening in the dome's collar.
  for(let x=11;x<36;x+=2.4)for(const [z,Z] of x>12.5&&x<26.5?[[18,19.5],[33.5,42]]:[[18,42]])
    beam(k.steel,[x,8.488,z],[x,8.488,Z],.027);
  for(let z=19;z<42;z+=2.4)for(const [x,X] of z>19.5&&z<33.5?[[10.2,12.5],[26.5,35.8]]:[[10.2,35.8]])
    beam(k.steel,[x,8.494,z],[X,8.494,z],.023);
  box(k.dark,16.16,5.17,18,22.84,6.91,18.09);
  plate('lift',19.5,6.04,18.11,0,1,6.46,1.58);
  function light(x,z,y,lab){
    const top=lab?8.5:9,frame=lab?k.enamel:k.steel;
    box(k.dark,x-1.58,y,z-.255,x+1.58,y+.185,z+.255);
    for(const s of both){
      const a=x+s*1.41;
      beam(k.dark,[a,y+.17,z],[a,top,z],.021);
      box(frame,a-.184,y-.018,z-.27,a+.184,y+.193,z+.27);
      box(k.glow,x-1.23,y-.037,z+s*.11-.071,x+1.23,y,z+s*.11+.071);
    }
    layout.lamps.push([x,y-.18,z,lab?0xe9faff:0xffedcb,lab?2.15:2.72]);
  }
  for(const z of [20.6,26,31.4,36.8,40.6])light(31.72,z,z>33&&z<38?7.92:6.43,true);
  for(const x of [13.08,19,24.6])for(const z of [35.62,40.08])light(x,z,6.15,true);
  for(const x of [68.5,74.8,81.4,87.2])for(const z of [20,25.6,31.2,36.8,40.85])
    light(x,z,x===68.5&&z===36.8?7.72:6.73,false);
}
