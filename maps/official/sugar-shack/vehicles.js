import { marqueeVan } from '../../shared/marquee-exterior.js';

const pane=[[0,0],[1,0],[1,1],[0,1]];
const plate=second=>pane.map(([u,v])=>[.006+u*.484+(second?.5:0),.008+v*.264]);
const sides = [-1, 1];
const tau = 2 * Math.PI;

// Reverse Marquee's long-axis van so the lower engine bay faces north.
// The new markings reuse the physical panel and tyre dimensions.
export function van(k, draw, {x,y,z,w,h,d}) {
  const turn = ([u,v,t]) => [x-u, y+v, z-t];
  const local = {
    face(m, points, [a,b,c], shade) {
      if (m) draw.face(m, points.map(turn), [-a,b,-c], shade,m===k.glass?pane:undefined);
    },
    box(m, a,b,c, A,B,C) { draw.box(m, x-A,y+b,z-C, x-a,y+B,z-c); },
    beam(m, a,b, ...args) { draw.beam(m, turn(a), turn(b), ...args); }
  };
  marqueeVan(local, {
    ...k, van:k.fleet, frame:k.iron, chassis:k.iron, ink:k.rubber, red:k.tomato,
    lamp:k.marble, windshield:k.glass, enamel:k.enamel, brass:k.brass,
    wheelBright:k.steel, sash:k.black, contact:null, streetChart(){}
  }, {position:[0,0,0],size:[w,h,d]});

  // The two delivery vans have matching hand-lettered panels, wheel
  // guards, reflective strips and a separate licence plate for each one.
  for(const s of sides){
    const at=(u,v,t=.482)=>[x+s*w*t,y+v*h,z-s*u+.188*d];
    draw.face(k.fleetSign,[at(-.996,.637),at(.996,.637),at(.996,.946),at(-.996,.946)],
      [s,0,0],1,[[0,.29],[1,.29],[1,1],[0,1]]);
    for(const u of [-.132,.087,.156,.224,.301]){
      const p=v=>[x+s*w*.479,y+h*v,z-u*d];
      draw.beam(k.iron,p(.316),p(.453),.006);
    }
    draw.box(k.rubber,x+s*w*.47-.033,y+.18,z+.414*d,x+s*w*.47+.033,y+.61,z+.423*d);
    draw.beam(k.steel,[x+s*w*.34,y+.789,z-.494*d],[x+s*w*.34,y+.76,z-.43*d],.049,.049,8);
    for(const u of [.264,.31,.355,.4]){
      const lamp=v=>[x+s*w*u,y+h*v,z-.4667*d];
      draw.beam(k.steel,lamp(.441),lamp(.518),.006);
    }
    draw.beam(k.lemon,[x+s*.96,1.108,z-.465*d],[x+s*.96,1.108,z-.47*d],.066,.066,12);
    for(let i=0;i<5;i++){
      const v=z+(.077*i-.319)*d;
      draw.beam(k.steel,[x+s*w*.477,y+1.063,v],[x+s*w*.477,y+1.063,v+.237],.012);
    }
  }
  for(const s of sides){
    const at=(u,v)=>[x+s*u,y+v,z+s*d*(s>0?.497:.491)];
    draw.face(k.fleetSign,[at(-.273,.634),at(.273,.634),at(.273,.792),at(-.273,.792)],
      [0,0,s],1,plate(x>65));
  }

  // Rear window guards, ribbed roof and twin rails.
  for (const s of sides) {
    for (let i=0; i<4; i++) {
      const v = y+h*(.695+i*.048);
      draw.beam(k.iron,[x+s*.06*w,v,z+.498*d],[x+s*.43*w,v,z+.498*d],.015);
    }
    draw.beam(k.iron,[x+s*.38*w,y+.985*h,z-.1*d],[x+s*.38*w,y+.985*h,z+.47*d],.038);
  }
  for (let i=-3; i<=3; i++) {
    draw.beam(k.black,[x+.091*i*w,y+.971*h,z-.07*d],[x+.091*i*w,y+.971*h,z+.45*d],.036,.016);
  }
}

// Build the tyre profile around the drive axle. Each agricultural lug is a
// pair of chevrons, with the cleats touching the earth at the bottom.
function tyre(k, {face,beam}, cx, r, cz, side, breadth, n) {
  const p = (i, radius, width) => {
    const a = i*tau/n;
    return [cx+r*radius*Math.sin(a),r-r*radius*Math.cos(a),cz+side*breadth*width];
  };
  const cross = [[-.48,.54],[-.51,.76],[-.41,.91],[-.31,.954],
    [.31,.954],[.41,.91],[.51,.76],[.48,.54]];
  for (let i=0; i<n; i++) {
    const a = (i+.5)*tau/n;
    for (let j=1; j<cross.length; j++) {
      const [t,v]=cross[j-1], [T,V]=cross[j];
      face(k.rubber, [p(i,v,t),p(i+1,v,t),p(i+1,V,T),p(i,V,T)],
        [Math.sin(a)*(T-t),-Math.cos(a)*(T-t),side*(v-V)],j===4?.69:1);
    }
    for (const s of sides) {
      const tread = (shift,rad) => [p(i+shift,rad,0),p(i+shift+.7,rad-.04,.43*s)];
      const [a,b] = tread(-.18,1), [c,d] = tread(.18,1);
      const [e,f] = tread(-.18,.93), [g,h] = tread(.18,.93);
      const radial = [Math.sin(i*tau/n),-Math.cos(i*tau/n),0];
      const tangent = [Math.cos(i*tau/n),Math.sin(i*tau/n),0];
      face(k.rubber,[a,b,d,c],radial,1.45);
      face(k.rubber,[a,b,f,e],tangent.map(t=>-t));
      face(k.rubber,[c,d,h,g],tangent);
      face(k.rubber,[b,d,h,f],[0,0,side*s]);
    }
  }
  const hub = (m,u,v,radius) => beam(m,p(0,0,u),p(0,0,v),r*radius,r*radius,n);
  hub(k.yellow,-.49,.44,.58);
  hub(k.brass,.44,.46,.52);
  hub(k.yellow,.46,.49,.387);
  hub(k.iron,.49,.55,.152);
  for(let j=0;j<8;j++) beam(k.steel,p(n*j/8,.245,.49),p(n*j/8,.245,.533),.024,.024,6);
}

// Six-metre chassis with the hood facing east and the PTO to the west.
export function tractor(k, draw, {x,y,z,w,h,d}) {
  const point = (u,v,t) => [x+u*w/6,y+v*h/2.85,z+t*d/3.2];
  const beam = (m,a,b,...args) => draw.beam(m,point(...a),point(...b),...args);
  const face = (m,pts,...args) => draw.face(m,pts.map(p=>point(...p)),...args);
  const box = (m,u,v,t,W,H,D,shade=1) =>
    draw.box(m,...point(u-W/2,v-H/2,t-D/2),...point(u+W/2,v+H/2,t+D/2),{shade});
  const {green,yellow,iron,steel,rubber,black} = k;
  box(iron,0,.725,0,5.62,.53,1.13);
  box(green,-1.22,1.07,0,2.8,.87,1.77);
  box(iron,-2.79,.48,0,.42,.1,.53);
  box(steel,-2.86,.61,0,.075,.35,.075);
  box(black,-2.619,1.238,0,.192,.483,.91);
  beam(iron,[-2.705,1.255,0],[-2.847,1.255,0],.117,.117,12);
  beam(steel,[-2.842,1.255,0],[-2.93,1.255,0],.069,.069,10);
  for (const [u,r] of [[-1.64,.93],[1.92,.62]])
    beam(iron,[u,r,-1.18],[u,r,1.18],.155,.155,10);

  // Narrowed nose with a folded hood over a dark radiator.
  box(green,1.19,1.20,0,3.04,.68,1.53);
  box(green,1.24,1.605,0,2.97,.16,1.3);
  box(black,2.72,1.166,0,.064,.688,1.4);
  for(let i=-8;i<=8;i++) box(iron,2.762,1.14,i*.074,.034,.56,.026);
  box(yellow,2.78,1.348,0,.027,.15,.18);
  for(let i=-4;i<=4;i++) box(iron,2.862,.67,i*.136,.276,.31,.117);
  for (const s of sides) {
    const side = [0,0,s];
    face(green,[[-.27,1.536,.765*s],[2.705,1.536,.765*s],
      [2.72,1.686,.65*s],[-.27,1.686,.65*s]],side);
    box(yellow,1.28,1.456,.765*s,2.85,.082,.019);
    box(iron,1.48,1.167,.764*s,1.92,.427,.034);
    for(let j=0;j<15;j++) box(green,.61+j*.123,1.156,.792*s,.049,.374,.033);
    beam(iron,[2.74,1.41,.52*s],[2.836,1.41,.52*s],.134,.134,16);
    beam(k.marble,[2.836,1.41,.52*s],[2.85,1.41,.52*s],.103,.103,16);

    tyre(k,{face,beam},-1.64,.93,1.23*s,s,.65,28);
    tyre(k,{face,beam},1.92,.62,1.1*s,s,.49,20);
    // Rear mudguard shells and warning lights.
    const arc = (i,t,r) => [-1.64+r*Math.sin(i*.15),.93+r*Math.cos(i*.15),t*s];
    for(let i=-7;i<7;i++) {
      face(green,[arc(i,.79,1.03),arc(i,1.58,1.03),arc(i+1,1.58,1.03),arc(i+1,.79,1.03)],[0,1,0]);
      face(green,[arc(i,1.58,1.03),arc(i,1.58,.965),arc(i+1,1.58,.965),arc(i+1,1.58,1.03)],side);
      face(iron,[arc(i,.79,.965),arc(i,1.58,.965),arc(i+1,1.58,.965),arc(i+1,.79,.965)],[0,-1,0]);
    }
    box(iron,-2.441,1.641,1.34*s,.19,.172,.304);
    box(k.tomato,-2.546,1.644,1.34*s,.047,.135,.26);
    // Door stiles, windshield seal, side mirrors and grated steps.
    const a=[-2.465,1.49,.838*s], b=[-.09,1.49,.838*s];
    const c=[-.445,2.654,.771*s], e=[-2.39,2.654,.771*s];
    face(k.glass,[a,b,c,e],side,1,pane);
    for(const [u,v] of [[a,b],[b,c],[c,e],[e,a]]) beam(black,u,v,.063);
    beam(green,[-1.46,1.49,.84*s],[-1.46,2.654,.77*s],.045);
    beam(iron,[-1.349,1.87,.87*s],[-1.17,1.87,.87*s],.024);
    beam(black,[-.429,2.55,.79*s],[-.34,2.49,1.157*s],.023);
    box(iron,-.34,2.395,1.157*s,.092,.251,.143);
    for(const u of [-.477,.073]) beam(iron,[u,.38,1.08*s],[u,1.23,.807*s],.038);
    beam(iron,[-2.823,.46,.166*s],[-2.642,1.22,.328*s],.039);
    beam(steel,[-2.73,.866,.242*s],[-2.678,1.069,.295*s],.052,.052,8);
    beam(iron,[-.358,1.234,1.046*s],[-.358,1.449,.883*s],.021);
    beam(iron,[-.358,1.234,1.046*s],[-.358,.941,.868*s],.021);
    for(let i=0;i<3;i++) {
      box(iron,-.198,.44+i*.294,(1.052-.074*i)*s,.644,.054,.395);
      box(steel,-.198,.44+i*.294,(1.248-.074*i)*s,.644,.054,.018);
      for(let l=0;l<3;l++)box(rubber,-.198,.473+i*.294,(1.155-.074*i-.093*l)*s,.576,.013,.022);
    }
  }
  face(k.glass,[[-.09,1.49,-.838],[-.09,1.49,.838],[-.445,2.654,.771],[-.445,2.654,-.771]],[1,0,0],1,pane);
  face(k.glass,[[-2.465,1.49,-.838],[-2.465,1.49,.838],[-2.39,2.654,.771],[-2.39,2.654,-.771]],[-1,0,0],1,pane);
  beam(black,[-.13,1.76,0],[-.345,2.39,.504],.016);
  beam(black,[-.32,2.307,-.12],[-.37,2.446,.682],.019);
  box(iron,-1.41,2.65,0,2.178,.094,1.796);
  box(green,-1.41,2.732,0,2.253,.117,1.843);
  box(green,-1.41,2.816,0,2.027,.068,1.637);
  // Face of the pressed grille, rain gutter, front work lights and lenses.
  for(const s of sides){
    beam(steel,[2.775,.867,.692*s],[2.775,1.473,.692*s],.018);
    for(const u of [-.045,0,.045])
      beam(steel,[2.851,1.328,.52*s+u],[2.851,1.491,.52*s+u],.005);
    beam(steel,[2.785,1.41,.52*s],[2.833,1.41,.52*s],.149,.149,16);
    beam(iron,[-.306,2.68,.613*s],[-.257,2.68,.613*s],.105,.105,12);
    beam(k.marble,[-.257,2.68,.613*s],[-.247,2.68,.613*s],.083,.083,12);
    beam(iron,[-2.48,2.69,.905*s],[-.309,2.69,.905*s],.023);
    box(black,-1.405,2.453,.788*s,1.935,.03,.038);
    box(k.lemon,-2.483,2.672,.802*s,.14,.071,.146);
    beam(iron,[-.48,1.402,.857*s],[-.51,2.015,.904*s],.022,.022,8);
    for(const v of [1.435,2.015])beam(iron,[-.5,v,.91*s],[-.5,v,.78*s],.02);
    // Hydraulic block, ram and guard beneath the running board.
    beam(steel,[.34,.688,.634*s],[1.672,.67,.987*s],.028,.028,8);
    beam(iron,[.34,.688,.634*s],[.976,.677,.803*s],.062,.062,10);
    for(let i=0;i<4;i++)box(iron,.383,.98+i*.109,.781*s,.205,.061,.074);
    for(const u of [.38,.54,2.43,2.585])for(const v of [.92,1.397])
      beam(steel,[u,v,.76*s],[u,v,.786*s],.018,.018,6);
    for(const u of [-2.31,-1.67]){
      beam(black,[u,1.959,.795*s],[u,2.27,.798*s],.019);
      beam(iron,[u,2.26,.775*s],[u,2.26,.819*s],.034,.034,6);
    }
  }
  for(const v of [.87,1.075,1.26,1.493])beam(steel,[2.784,v,-.684],[2.784,v,.684],.012);
  box(iron,2.78,1.35,0,.052,.208,.212);
  box(yellow,2.816,1.35,0,.029,.132,.134);
  for(const t of [-.34,.34])beam(steel,[2.98,.56,t],[2.98,.815,t],.014);
  // Exhaust stack with heat shield, rain cap and clamp bands.
  const pipe = (m,lo,hi,r) => beam(m,[.77,lo,.453],[.77,hi,.453],r,r,12);
  pipe(iron,1.68,2.779,.074);
  pipe(black,1.748,2.27,.123);
  for(const t of [1.793,2.214]) pipe(steel,t,t+.033,.127);
  beam(iron,[.78,2.718,.453],[.95,2.827,.453],.058,.058,10);
}
