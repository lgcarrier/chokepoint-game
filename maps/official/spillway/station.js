// The upper control room looks out over the hydro gates from a cantilevered
// eight-sided bay. All fittings at street height stay on the old wall plane.
export function buildStation(k,{box,beam,face,lathe}){
  const {wall,trim,concrete,steel,dark,yellow,red,glass,black,lamp}=k;
  const up=[0,1,0],tau=2*Math.PI;
  const centre=[57.35,4.45],start=Math.PI/8;
  const point=(j,r,y)=>[centre[0]+Math.sin(start+j*tau/8)*r,y,centre[1]+Math.cos(start+j*tau/8)*r*.81];
  dispatch(k,{beam,box,face});
  // Tapered apron, canted glass and the stepped roof coping.
  const ring=(material,low,high,a,b)=>{
    for(let j=0;j<8;j++){
      const theta=start+(j+.5)*tau/8;
      const n=[Math.sin(theta),a-b,Math.cos(theta)];
      face(material,[point(j,a,low),point(j+1,a,low),point(j+1,b,high),point(j,b,high)],n);
    }
  };
  for(const [mat,y,Y,a,b] of [
    [wall,17.96,18.4,3.19,4.34],[wall,18.4,21.18,4.34,4.34],
    [trim,21.18,21.49,4.34,4.36],[concrete,21.49,21.65,4.47,4.47],
    [glass,21.65,23.75,4.36,4.91],[steel,23.75,23.91,5.1,5.1],
    [wall,23.91,24.34,5.1,5.1],[concrete,24.34,24.43,5.22,5.22]
  ])ring(mat,y,Y,a,b);
  ring(k.teal,23.93,24.3,5.12,5.12);
  ring(k.yellow,24.21,24.27,5.137,5.137);
  for(const [y,r,mat] of [[24.43,5.22,concrete],[23.75,5.1,dark],[21.65,4.47,dark]]){
    face(mat,Array.from({length:8},(_,i)=>point(i,r,y)),[0,y>24?1:-1,0]);
  }
  const along=(i,f,r,y)=>{
    const a=point(i,r,y),b=point(i+1,r,y);return a.map((u,k)=>u+f*(b[k]-u));
  };
  for(let i=0;i<8;i++){
    for(const t of [0,.333,.666])beam(steel,along(i,t,4.37,21.64),along(i,t,4.92,23.77),t?.036:.074);
    beam(steel,point(i,4.84,23.37),point(i+1,4.84,23.37),.042);
    beam(steel,point(i,4.96,24.46),point(i+1,4.96,24.46),.048);
    beam(dark,point(i,4.37,18.41),point(i,4.37,21.18),.041);
  }
  // Maintenance ladder, relay antenna and VHF dipoles.
  for(const dx of [-.31,.31])beam(steel,[49+dx,16.9,6.28],[49+dx,21.73,6.28],.034);
  for(let j=0;j<15;j++)beam(steel,[48.69,17.16+.31*j,6.28],[49.31,17.16+.31*j,6.28],.024);
  for(const x of [55.1,57.6,59.45]) {
    const h=x===57.6?5.94:3;
    lathe(steel,x,24.43,4,[[0,.18],[.28,.18],[.34,.068],[h,.028]],10);
    if(h>4){
      for(let i=0;i<5;i++)beam(dark,[56.94,27.68+i*.38,4],[58.26,27.68+i*.38,4],.028);
      for(const dx of [-2.25,2.25])beam(dark,[57.6+dx,24.46,5.8],[57.6,27.09,4],.008);
      lathe(red,x,24.43+h,4,[[0,.098],[.18,.092],[.23,.04]],8);
    }
  }
  // Punched window bands lie behind a continuous rain hood.
  box(wall,46,20.84,1.78,70,21.28,2.08);
  for(const x of [46.04,69.94])box(wall,x-.14,20.75,2,x+.14,21.28,6.34);
  for(const [l,r] of [[46,53.65],[61.08,70]]){
    box(concrete,l,19.98,6.05,r,20.1,6.47);
    box(steel,l,18.24,6.06,r,18.36,6.39);
    box(dark,l,19.58,6.09,r,19.63,6.19);
    for(let i=0;i<6;i++){
      const x=l+(r-l)*i/6;
      box(steel,x-.06,18.2,6.09,x+.047,19.99,6.24);
    }
  }
  for(const x of [51.32,54.87,61.82,67.92,69.68]){
    box(steel,x-.065,14.13,6.004,x+.065,18.23,6.11);
    box(dark,x-.09,14,6.01,x+.09,14.49,6.133);
    for(let j=0;j<4;j++)box(dark,x-.08,14.76+j*.87,6,x+.08,14.81+j*.87,6.13);
  }
  // An analogue station clock is readable above the dispatch sign.
  const clock=(mat,z,r)=>beam(mat,[57.35,19.64,z],[57.35,19.64,z+.06],r,r,40);
  clock(dark,7.71,.79);clock(k.white,7.77,.7);
  for(let i=0;i<12;i++){
    const p=r=>[57.35+r*Math.sin(tau*i/12),19.64+r*Math.cos(tau*i/12),7.85];
    beam(dark,p(.56),p(.67),.026);
  }
  beam(dark,[57.35,19.64,7.87],[57.09,19.85,7.87],.039);
  beam(red,[57.35,19.64,7.89],[57.83,19.93,7.89],.024);
  // Ground-floor structure, coded door lights and recessed vision panels.
  for(const [x,z,w,y] of [[53.1,6,2.65,14],[65,6,4.7,14],[48.7,9,3.8,14],[35,90.4,4.7,-8]]){
    for(const side of [-1,1]){
      const a=x+side*(w/2+.07);
      box(concrete,a-.13,y,z,a+.13,y+2.88,z+.20);
      box(trim,a-.16,y,z,a+.16,y+.34,z+.22);
      box(steel,a-.04,y+.54,z+.20,a+.04,y+2.77,z+.22);
      box(yellow,a-.13,y+.11,z+.22,a+.13,y+.26,z+.235);
      beam(dark,[a,y+2.37,z+.21],[a,y+2.78,z+.83],.039);
    }
    for(let j=-1;j<=1;j++){
      const t=x+j*w*.224;
      box(black,t-w*.087,y+1.57,z+.12,t+w*.087,y+1.94,z+.14);
      box(glass,t-w*.08,y+1.61,z+.14,t+w*.08,y+1.90,z+.152);
    }
    box(steel,x-w/2-.26,y+2.97,z+.12,x+w/2+.26,y+2.99,z+1.03);
    lathe(dark,x+w/2-.16,y+3,z+.48,[[0,.14],[.1,.14]],10);
    lathe(red,x+w/2-.16,y+3.1,z+.48,[[0,.095],[.17,.095]],10);
  }
  for(const [x,z,y] of [[61.1,6,14],[44.15,90.4,-8],[20.8,44,12]]){
    box(dark,x-.32,y+.78,z,x+.32,y+1.53,z+.12);
    box(red,x-.29,y+.81,z+.12,x+.29,y+1.49,z+.152);
    box(k.white,x-.08,y+1.09,z+.154,x+.08,y+1.37,z+.16);
    box(steel,x+.19,y+1.07,z+.153,x+.222,y+1.22,z+.18);
    beam(dark,[x,y+1.53,z+.074],[x,y+2.36,z+.074],.025);
    box(black,x-.19,y+2.27,z,x+.19,y+2.46,z+.19);
    box(lamp,x-.145,y+2.31,z+.191,x+.145,y+2.4,z+.201);
  }
  // A pair of louvred emergency generator sheds set behind the east road.
  for(let i=0;i<2;i++){
    const x=70.2+i*5.8;
    box(wall,x,9,4.2,x+5.7,17.75,10.68);
    box(concrete,x-.08,17.75,4,x+5.78,18.02,10.84);
    box(trim,x,14,10.68,x+5.7,14.35,10.76);
    box(dark,x+.48,14.77,10.675,x+5.22,17.1,10.71);
    for(let j=0;j<18;j++)box(steel,x+.55,14.84+.122*j,10.71,x+5.15,14.90+.122*j,10.79);
    for(const a of [.55,2.84,5.12])box(concrete,x+a-.068,14.75,10.71,x+a+.068,17.16,10.81);
    for(let j=0;j<2;j++){
      const t=x+1.52+j*2.6;
      lathe(steel,t,18,7.6,[[0,.84],[.49,.84],[.56,.74]],16);
      lathe(dark,t,18.56,7.6,[[0,.69],[.025,.69]],16);
      for(let h=-2;h<=2;h++)beam(steel,[t+h*.19,18.6,7.09],[t+h*.19,18.6,8.11],.027);
    }
  }
}

// Folded copper brows, the original analogue clock and a paired wing
// motif carried across from the river facade of the turbine hall.
function dispatch(k,{beam,box,face}) {
  const {teal,dark,steel,yellow,lamp,white}=k;
  const cx=57.35,cy=19.64;
  for(const s of [-1,1]){
    const X=u=>cx+s*u;
    for(let i=0;i<3;i++){
      const y=cy+.32-i*.32, u=1.49-.16*i;
      const a=Math.min(X(.66),X(u)),b=Math.max(X(.66),X(u));
      box(teal,a,y-.109,7.69,b,y+.12,7.781);
      box(yellow,a,y+.052,7.78,b,y+.108,7.804);
    }
    // Following the octagonal return makes the reveal read from both ends.
    for(const [u,v] of [[1.66,7.71],[4.01,5.8]]) {
      const x=X(u);
      box(teal,x-.062,18.42,v-.12,x+.062,21.165,v+.062);
      box(yellow,x-.026,18.84,v+.062,x+.026,20.82,v+.079);
    }
    for(const y of [18.53,21.06])beam(teal,[X(1.635),y,7.727],[X(4.027),y,5.79],.069);
  }
  const ring=(i,r,z)=>[cx+Math.sin(i*Math.PI/24)*r,cy+Math.cos(i*Math.PI/24)*r,z];
  for(let i=0;i<48;i++) {
    face(yellow,[ring(i,.733,7.837),ring(i+1,.733,7.837),ring(i+1,.766,7.837),ring(i,.766,7.837)],[0,0,1]);
    if(i%4)beam(dark,ring(i,.615,7.837),ring(i,.667,7.837),.009);
  }
  beam(yellow,[cx,cy,7.88],[cx,cy,7.936],.079,.067,16);
  for(const [l,r] of [[46,53.44],[61.26,70]]){
    for(const [a,b] of [[17.68,17.87],[20.11,20.5]]){
      box(teal,l,a,6,r,b,6.29);
      box(yellow,l,b-.063,6.285,r,b-.019,6.315);
    }
    for(let i=0;i<=6;i++){
      const x=l+(r-l)*i/6;
      box(steel,x-.04,17.67,6.29,x+.04,18.29,6.355);
    }
  }
  // Discrete dock lanterns illuminate the central service notice.
  box(dark,55.11,16.17,6,60.68,17.61,6.046);
  for(const x of [55.08,60.71]){
    box(teal,x-.081,14.35,6,x+.081,18,6.16);
    box(dark,x-.14,16.23,6.16,x+.14,17.55,6.25);
    box(lamp,x-.063,16.32,6.25,x+.063,17.45,6.268);
    for(const y of [16.19,16.51,17.21,17.48])box(steel,x-.16,y,6.155,x+.16,y+.086,6.28);
  }
  // Recessed service plinth and brass kick rails below the notice.
  box(teal,55.12,14.35,6,60.69,15.05,6.047);
  for(const y of [14.87,15.075])box(y>15?yellow:white,55.12,y,6.035,60.69,y+.035,6.091);
  for(const x of [55.47,57.01,58.56,60.11]) {
    box(dark,x-.53,14.47,6.048,x+.53,14.79,6.061);
    for(let j=0;j<4;j++)beam(steel,[x-.5,14.53+j*.066,6.075],[x+.5,14.53+j*.066,6.075],.026,.018);
  }
}
