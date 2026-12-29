import { venueGraphics } from './venue-graphics.js';

const blue=0x4cdfff,rose=0xff4e9e,honey=0xffb968;
const uv=[[0,0],[1,0],[1,1],[0,1]];

// Cabinets face one of the four aisles. Local +Z always points at the player,
// including on the two upper returns where the machines face inward.
function cabinetRow(ctx,prop,start){
  const {draw,kit:k,cuboid:c,graphics:g,trim,lamps,glow,shape,shadow}=ctx;
  const {position:[x,y,z],size:[w,h,d],facing:[nx,nz]}=prop;
  const length=nx?d:w,depth=nx?w:d,count=Math.max(1,Math.round(length/1.04));
  const step=length/count;
  shadow(x,y,z,w,d);
  for(let i=0;i<count;i++){
    const center=step*(i+.5)-length/2,id=(Math.floor(start/4)+i)%4;
    const panel=[trim.teal,trim.plum,k.yellow,k.paint][id],tube=[k.cyan,k.pink,k.amber,k.cyan][id];
    const tone=[blue,rose,honey,blue][id];
    const point=(u,v,t)=>[x+nz*(center+u*step)+nx*t*depth,y+h*v/1.85,z-nx*(center+u*step)+nz*t*depth];
    const block=(m,u,v,t,a,b,e,shade=1)=>c(m,...point(u,v,t),nx?e*depth:a*step,h*b/1.85,nx?a*step:e*depth,shade);
    const print=(m,key,a,b,v,V,t,T)=>draw.polygon(m,[point(a,v,t),point(b,v,t),point(b,V,T),point(a,V,T)],
      b>a?[nx,0,nz]:[-nx,0,-nz],1,g.charts[key+id]);
    block(k.rubber,0,0,-.06,.92,.12,.83);
    block(panel,0,.12,-.062,.955,.72,.819);
    block(k.iron,0,.84,-.179,.952,.99,.581);
    // The upper monitor cheeks overhang the recessed control panel.
    for(const s of [-1,1]){
      block(panel,s*.45,.83,-.132,.065,.99,.704);
      const side=(t,v)=>point(s*.484,v,t-.126);
      draw.polygon(g.vinyl,[side(s*.327,.856),side(-s*.327,.856),side(-s*.327,1.794),side(s*.327,1.794)],
        [s*nz,0,-s*nx],1,g.charts['wrap'+id]);
      block(tube,s*.447,.96,.224,.018,.62,.021);
      block(k.chrome,s*.401,.14,.352,.022,.658,.02);
    }
    block(k.rubber,0,.786,.219,.996,.13,.56);
    block(panel,0,.896,.221,.996,.039,.56);
    block(tube,0,.846,.502,.91,.018,.012);
    print(g.print,'coin',-.391,.391,.145,.763,.35,.35);
    block(k.iron,0,.213,.353,.273,.459,.018);
    for(const s of [-1,1]){
      block(k.chrome,s*.067,.47,.365,.083,.138,.018);
      block(k.rubber,s*.067,.499,.376,.021,.086,.011);
      block(k.red,s*.067,.311,.372,.089,.061,.012);
    }
    block(k.rubber,0,.933,.116,.832,.676,.063);
    // Bevel the CRT surround into the cheeks and angle the glass back
    // under the marquee. The front glass used to float above the bezel.
    for(const s of [-1,1]){
      const cheek=(v,t)=>point(s*.41,v,t);
      draw.polygon(k.rubber,[point(s*.369,.993,.217),cheek(.948,.227),cheek(1.61,.227),
        point(s*.369,1.555,.151)],[nx,0,nz]);
      block(k.iron,.285*s,1.571,.187,.169,.027,.022);
      block(k.chrome,.41*s,1.62,.301,.016,.22,.018);
    }
    print(g.lit,'screen',-.369,.369,1.002,1.55,.216,.151);
    block(k.rubber,0,.986,.186,.742,.016,.063);
    block(panel,0,1.608,-.089,.96,.242,.765);
    print(g.lit,'header',-.441,.441,1.633,1.826,.296,.296);
    block(k.chrome,0,1.829,.29,.954,.019,.032);
    print(g.vinyl,'instructions',-.378,.378,.956,1.004,.269,.213);
    print(g.vinyl,'wrap',.365,-.365,.506,1.499,-.475,-.475);
    for(let j=0;j<6;j++){
      const v=.254+.03*j;
      draw.polygon(k.iron,[point(-.23,v,-.476),point(.23,v,-.476),
        point(.23,v+.015,-.476),point(-.23,v+.015,-.476)],[-nx,0,-nz]);
    }
    for(const u of [-.203,.211]){
      block(k.iron,u+.113,.935,.361,.207,.006,.136);
      block(k.rubber,u-.086,.935,.376,.122,.009,.119);
      block(k.chrome,u-.086,.944,.376,.022,.088,.022);
      shape('ball',k.red,point(u-.086,1.04,.376),.04,.04,.04);
      for(let j=0;j<3;j++)shape('disc',j===1?k.red:k.yellow,point(u+.047+.067*j,.95,.385-j*.026),.028,.018,.028);
    }
    lamps.push([...point(0,1.4,.59),tone,.92,5.5]);
    glow(...point(0,1.69,.32),tone,.92);
  }
  return start+count;
}

function lounge(ctx,p){
  const {draw,kit:k,trim,cuboid:c,shape,lamps,picture,shadow,graphics:g}=ctx;
  const [x,y,z]=p.position,[w,h,d]=p.size;
  const index=Math.floor((x-71)/6);
  const fabrics=[trim.jade,trim.velvet,trim.indigo,trim.oxblood];
  const lights=[0x69ffce,rose,blue,honey];
  shadow(x,y,z,w,d);
  if(p.kind==='booth'){
    c(k.rubber,x,y,z,w+.02,.35,d+.02);
    c(k.wood,x,y+.35,z,w,h-.35,d);
    for(const side of [-1,1]){
      const X=x+side*w*.5;
      for(let i=0;i<9;i++){
        const Z=z-d/2+d*(i+.5)/9;
        c(fabrics[index+(side>0?1:0)]||trim.walnut,X,y+.51,Z,.039,h-.72,d/9-.024,i%2?.84:1);
        c(trim.brass,X+side*.024,y+.42,Z,.027,.028,d/9);
      }
      c([k.cyan,k.pink,k.cyan,k.amber][index],X+side*.02,y+h-.159,z,.027,.023,d-.09);
      c(trim.brass,X+side*.024,y+.51,z,.02,.023,d-.09);
    }
    c(trim.brass,x,y+h-.08,z,w+.051,.08,d+.012);
    c(k.rubber,x,y+.35,z+d/2,w+.058,h-.35,.075);
    c(k.amber,x,y+.74,z+d/2+.049,.036,h-.96,.025);
    picture(draw,index%2?'microphone':'karaoke',x-w/2-.11,y+1.73,z+.62,-1,0,1.75,.88);
    lamps.push([x-.63,y+1.53,z+.68,lights[index],1.14,5.2]);
  }else if(p.kind==='boothSeat'){
    c(k.wood,x,y,z,w,.27,d);
    c(trim.brass,x,y+.23,z,w+.006,.036,d+.02);
    for(let j=0;j<6;j++){
      const X=x+w*((j+.5)/6-.5);
      if(j!==2&&j!==3)c(fabrics[index],X,y+.27,z,w/6-.012,.19,d);
      c(fabrics[index],X,y+.46,z-d*.36,w/6-.012,h-.46,d*.28);
      c(trim.brass,X,y+h-.08,z-d*.203,.026,.025,.029);
      for(const side of [-1,1]){
        c(trim.walnut,X+side*.368,y+.474,z-d*.217,.014,h-.505,.013);
        c(trim.brass,X+side*.213,y+.826,z-d*.218,.023,.023,.019);
      }
    }
    // A fold-down drinks table between the two seats stays inside the
    // surveyed banquette. The aisle and sightline to B stay clear.
    c(trim.walnut,x,y+.27,z,w/3,.33,d);
    c(trim.brass,x,y+.59,z,w/3,.032,d);
    c(k.stone,x,y+.62,z,w/3,.048,d);
    c(k.iron,x,y+.668,z+.241,.297,.044,.182);
    draw.polygon(g.print,uv.map(([u,v])=>[x+(u-.5)*.265,y+.714,z+.241+(.5-v)*.143]),[0,1,0],1,g.charts.deck);
    for(const s of [-1,1]){
      const X=x+s*.55;
      c(k.rubber,X,y+.668,z+.21,.16,.068,.18);
      c(k.cyan,X,y+.702,z+.301,.076,.009,.004);
      draw.beam(k.iron,[X,y+.7,z+.21],[X+s*.089,y+.936,z+.13],.055);
      shape('ball',k.steel,[X+s*.089,y+.936,z+.13],.049,.059,.049);
      shape('disc',trim.brass,[x+s*.285,y+.674,z+.31],.074,.012,.074);
      shape('disc',k.glass,[x+s*.285,y+.758,z+.31],.052,.156,.052);
      shape('disc',trim.frost,[x+s*.285,y+.838,z+.31],.049,.005,.049);
    }
    picture(draw,['microphone','karaoke','concert','wave'][index],x,y+1.82,12.34,0,1,2.7,1.35);
    for(const s of [-1,1]){
      const X=x+1.74*s;
      c(k.rubber,X,y+1.42,12.31,.41,.77,.24);
      c(trim.brass,X,y+1.437,12.432,.385,.018,.014);
      c(k.cyan,X+.14,y+2.134,12.432,.031,.015,.014);
      for(const v of [1.64,1.98]){
        const r=v>1.8?.089:.148;
        shape('cone',k.steel,[X,y+v,12.441],r,r,.025);
        shape('cone',k.iron,[X,y+v,12.458],r*.86,r*.86,.022);
        shape('ball',k.rubber,[X,y+v,12.472],r*.37,r*.37,.022);
      }
    }
    lamps.push([x,y+1.64,13.12,lights[index],1.7,6.9]);
  }else if(p.kind==='stool'){
    const r=w/2;
    shape('disc',k.iron,[x,y+.04,z],r,.08,r);
    shape('disc',k.chrome,[x,y+.4,z],.049,.69,.049);
    shape('ring',trim.brass,[x,y+.315,z],.169,.016,.169);
    shape('disc',trim.brass,[x,y+h-.152,z],r,.055,r);
    shape('pouf',trim.velvet,[x,y+h,z],r,.13,r);
    shape('disc',trim.brass,[x,y+.102,z],.093,.042,.093);
  }
}

function bar(ctx,p){
  const {kit:k,trim,cuboid:c,shape,shadow,lamps,glow,high,draw,graphics:g}=ctx;
  const [x,y,z]=p.position,[w,h,d]=p.size;
  c(trim.walnut,x,y,z,w-.1,h-.12,d-.12);
  c(k.rubber,x,y,z,w-.045,.15,d-.08);
  for(let i=0;i<54;i++)c(trim.brass,x-w/2+.036,y+.15,z+(i-26.5)*(d-.17)/54,.039,h-.34,.024,.64);
  c(k.amber,x-w/2+.018,y+h-.176,z,.035,.036,d-.15);
  c(k.stone,x,y+h-.13,z,w,.13,d,1.3);
  c(trim.brass,x,y+h-.12,z,w+.01,.024,d+.01);
  for(const s of [-1,1]){
    const Z=z+s*(d/2-.08);
    c(k.iron,x,y+.14,Z,w-.08,h-.28,.104);
    c(trim.brass,x,y+.184,Z+s*.052,w-.18,.028,.009);
    c(trim.brass,x,y+h-.263,Z+s*.052,w-.18,.028,.009);
  }
  for(let i=-2;i<=2;i++)c(trim.brass,x-.503,y+.217,z+i*1.166,.096,.079,.067,.71);
  c(trim.brass,x-.535,y+.237,z,.051,.052,d-.6,.73);
  shadow(x,y,z,w,d);
  const amber=trim.cognac;
  const bottle=(X,Y,Z,i)=>{
    const m=[k.green,amber,k.glass,amber,k.red,k.green][i%6];
    const H=.326+.064*Math.cos(i*71),r=.048+.006*Math.cos(i*31);
    shape('bottle',m,[X,Y,Z],r,H,r);
    shape('band',i%3?k.canvas:k.paint,[X,Y+H*.35,Z],r+.001,H*.34,r+.001);
    shape('disc',i%4?trim.brass:k.rubber,[X,Y+H-.011,Z],r*.44,.027,r*.44);
  };
  for(let i=0;i<3;i++){
    const Z=z+(i-1)*2.34;
    c(trim.walnut,93.66,y,Z,.17,3.03,2.27);
    c(trim.frost,93.557,y+1.05,Z,.036,1.78,2.13);
    for(const s of [-1,1])c(trim.walnut,93.59,y,Z+1.09*s,.35,3.03,.096);
    for(let j=0;j<4;j++){
      const Y=y+1.03+j*.58;
      c(trim.walnut,93.59,Y,Z,.38,.089,2.22);
      c(trim.brass,93.39,Y+.041,Z,.025,.023,2.15);
      if(j===3)break;
      for(let b=0;b<11;b++)if((b+i*3+j)%8)bottle(93.46,Y+.089,Z+(b-5)*.177,i*47+j*11+b);
      c(trim.brass,93.38,Y+.17,Z,.026,.014,2.16);
    }
    lamps.push([93.01,y+1.96,Z,honey,.95,6]);
    c(k.rubber,x-.043,y+h,Z,.521,.017,.724);
    bottle(x+.119,y+h+.017,Z+.063,i+3);
    for(const side of [-1,1]){
      const X=x-.13,Z1=Z+side*.232;
      shape('disc',trim.brass,[X,y+h+.021,Z1],.081,.008,.081);
      shape('disc',k.glass,[X,y+h+.084,Z1],.05,.118,.05);
      shape('disc',trim.frost,[X,y+h+.144,Z1],.046,.007,.046);
    }
    if(!i){
      c(k.rubber,x-.226,y+h+.017,Z,.115,.218,.234);
      draw.polygon(g.print,uv.map(([u,v])=>[x-.286,y+h+.126+(v-.5)*.118,Z+(u-.5)*.214]),[-1,0,0],1,g.charts.deck);
    }
  }
  for(let i=-2;i<=2;i++){
    const Z=z+i*1.24;
    high.beam(k.iron,[x,3.57,Z],[x,6.51,Z],.028);
    shape('shade',k.iron,[x,3.46,Z],.346,.29,.346,high);
    shape('rim',trim.brass,[x,3.311,Z],.356,.044,.356,high);
    shape('disc',trim.brass,[x,3.639,Z],.098,.123,.098,high);
    shape('ball',k.amber,[x,3.295,Z],.159,.162,.159,high);
    lamps.push([x,3.145,Z,honey,1.63,7.9]);
    glow(x,3.16,Z,honey,1.34);
  }
}

function roomDetail(ctx){
  const {draw,high,kit:k,cuboid:c,trim,picture,lamps,glow}=ctx;
  // Continuous panel returns stop at the actual entry gaps. Retain a
  // separate band above the north and east arcade gallery kickplate.
  function panel(x,z,nx,nz,width,y,H,arcade){
    const strip=(m,u,v,t,w,h,d,shade=1)=>c(m,x+nz*u+nx*t,y+v,z-nx*u+nz*t,nx?d:w,h,nx?w:d,shade);
    const count=Math.ceil(width/1.95);
    for(let i=0;i<count;i++){
      const u=width*((i+.5)/count-.5);
      strip(arcade?trim.indigo:trim.walnut,u,.012,.017,width/count-.015,H-.024,.042,.85+.15*(i%2));
      strip(arcade?k.iron:k.wood,u-width/count/2,0,.05,.051,H,.077);
    }
    strip(arcade?k.chrome:trim.brass,0,.079,.054,width,.022,.038);
    strip(arcade?k.iron:k.wood,0,H-.37,.043,width,.31,.084);
    strip(arcade?k.pink:k.amber,0,H-.317,.088,width,.048,.023);
    strip(arcade?k.cyan:trim.brass,0,H-.155,.088,width,.031,.023);
    for(let j=0;j<width-2;j+=4.6){
      const u=j+2-width/2;
      lamps.push([x+nz*u+nx*.54,y+H-.31,z-nx*u+nz*.54,arcade?rose:honey,1.12,7.2]);
    }
  }
  panel(20,16.2,0,1,23.6,.85,2.8,true);
  panel(20,16.2,0,1,23.6,4.35,3.11,true);
  panel(8.2,27,1,0,21.6,4.35,3.11,true);
  panel(31.8,23.2,-1,0,11.2,4.35,3.11,true);
  panel(31.8,35.2,-1,0,5.05,4.35,3.11,true);
  panel(31.8,29.4,-1,0,16.7,.85,2.8,true);
  for(const x of [13,27])panel(x,37.8,0,-1,9.46,.85,6.61,true);
  picture(draw,'venue0',20,6.477,16.39,0,1,4.08,1.121);
  picture(draw,'venue0',20,6.33,37.71,0,-1,5.44,2.045);
  for(const [x,z,nx,nz,label,tone] of [[8.43,26.4,1,0,'ARCADE','amber'],[31.57,24,-1,0,'ゲーム','pink']])
    picture(draw,ctx.sign(label,tone),x,5.84,z,nx,nz,4.1,1.24);
  for(const z of [18.75,21.65])for(const x of [11.5,17,23,28.5]){
    c(k.iron,x,3.481,z,3.38,.203,.31);
    c(k.white,x,3.457,z,3.12,.036,.185);
    lamps.push([x,3.39,z,0xffecd0,1.11,6.7]);
  }
  for(const z of [24,27,30]){
    c(k.iron,29.47,3.481,z,2.85,.203,.278);
    c(k.cyan,29.47,3.457,z,2.66,.036,.178);
    lamps.push([29.47,3.39,z,blue,1.15,6.7]);
  }
  const band=(x,z,w,d,y,H)=>high.box(k.iron,[x-w/2,y,z-d/2],[x+w/2,y+H,z+d/2]);
  for(let i=0;i<10;i++)band(9.2+i*2.4,27,.118,21.6,7.344,.155);
  for(let i=0;i<7;i++){
    const z=17.81+i*3.06;
    band(20,z,23.6,.165,7.264,.235);
    for(const x of [11,17,23,29]){
      high.box(i%3?k.cyan:k.pink,[x-2.33,7.224,z-.046],[x+2.33,7.269,z+.046]);
      lamps.push([x,7.06,z,i%3?blue:rose,1.26,8.1]);
    }
  }
  for(const z of [25.5,30.7])for(const x of [15.1,20,24.9]){
    const rgb=x===20?0xfff2d1:blue;
    high.beam(k.iron,[x,5.79,z],[x,7.5,z],.047);
    band(x,z,1.05,1.05,5.545,.25);
    high.box(x===20?k.white:k.cyan,[x-.46,5.48,z-.46],[x+.46,5.57,z+.46]);
    for(let i=-2;i<=2;i++)band(x+.168*i,z,.028,.923,5.451,.047);
    band(x,z,1.11,1.11,5.697,.052);
    band(x,z,.274,.274,7.354,.146);
    lamps.push([x,5.28,z,rgb,2.67,9.47]);glow(x,5.43,z,rgb,1.24);
  }

  panel(81,12.2,0,1,25.6,.85,5.62,false);
  panel(93.8,24,-1,0,23.6,.85,5.62,false);
  panel(68.2,15,1,0,5.56,.85,5.62,false);
  panel(68.2,28.94,1,0,13.68,.85,5.62,false);
  panel(73.5,35.8,0,-1,10.58,.85,5.62,false);
  panel(88.46,35.8,0,-1,10.62,.85,5.62,false);
  picture(draw,'venue1',81,4.63,12.43,0,1,5.98,2.239);
  picture(draw,'venue1',93.59,4.68,24,-1,0,5.72,2.141);
  picture(draw,'microphone',68.37,3.05,28,1,0,5.5,2.75);
  for(const [i,x] of [71,77,83,89].entries()){
    high.box(k.wood,[Math.max(x-3,68.2),3.3,12.2],[x+3,3.47,17.3]);
    high.box([k.cyan,k.pink,k.cyan,k.amber][i],[x-2.83,3.365,17.299],[x+2.83,3.414,17.319]);
    lamps.push([x,3.15,16.65,i%2?rose:blue,1.63,7]);
    picture(draw,ctx.sign('ROOM 0'+(i+1),['mint','pink','cyan','amber'][i]),x,3.302,17.417,0,1,1.85,.584);
  }
  for(let i=0;i<11;i++){
    const x=69.26+i*2.346;
    high.box(k.wood,[x-.121,6.19,12.2],[x+.121,6.505,35.8]);
    high.box(trim.brass,[x-.042,6.16,12.2],[x+.042,6.21,35.8]);
  }
  // Centre each diffuser between the ceiling ribs.
  for(const z of [14,20,26,32])for(const x of [70.433,75.125,79.817,86.855,91.547]){
    band(x,z,1.42,.61,6.24,.26);
    high.box(k.amber,[x-.59,6.212,z-.236],[x+.59,6.254,z+.236]);
    lamps.push([x,6,z,z===14?rose:0xffd7a6,2.98,11.1]);
  }
}

function arcadeGallery(ctx){
  const {draw,kit:k,trim,graphics:g,cuboid:c,picture,lamps}=ctx;
  // Keep posters on the returns beside the entrance and at the top and
  // bottom of the flight, away from the low landing and rear door.
  picture(draw,'instructions1',8.329,2.21,34.74,1,0,4.75,1.193,g.vinyl);
  picture(draw,'ticker',8.33,5.727,20.13,1,0,5.47,1.58,g.print);
  for(let i=0;i<3;i++){
    const z=33.674+(i-1)*2.472;
    picture(draw,'screen'+[0,3,1][i],8.334,5.75,z,1,0,2.273,1.817,g.vinyl);
    c(i===1?k.pink:k.cyan,8.309,4.617,z,.042,.036,2.319);
  }
  picture(draw,'ticker',27.33,3.228,37.652,0,-1,5.99,1.61,g.print);
  picture(draw,'orbit',12.94,3.614,37.652,0,-1,7.24,2.4,g.print);
  for(const x of [13,27]){
    for(let i=0;i<4;i++){
      picture(draw,'wrap'+(x===13?i:3-i),x+(i-1.5)*1.764,5.916,37.659,0,-1,1.546,1.763,g.vinyl);
    }
    for(const s of [-1,1]){
      const X=x+s*4.11;
      c(k.iron,X,.92,37.692,.251,6.012,.135);
      for(let j=0;j<5;j++)c(s<0?k.pink:k.cyan,X,1.197+1.111*j,37.614,.064,.925,.032);
    }
    c(k.steel,x,1.099,37.683,7.78,.109,.128);
    lamps.push([x,2.732,36.95,x===13?rose:blue,1.73,6.7]);
  }
  for(const [x,nx] of [[17.4,-1],[22.6,1]]){
    c(k.iron,x,.52,37.674,.23,4.76,.231);
    c(k.cyan,x,.85,37.551,.076,4.22,.036);
    c(k.pink,x+nx*.14,1.08,37.641,.037,3.83,.124);
  }
  c(k.iron,20,5.16,37.673,5.48,.15,.231);
  c(k.cyan,20,5.188,37.55,5.174,.061,.038);
  // Illuminated outer fascia. The upper guard stays see-through.
  for(const [x,z,nx,nz,width] of [[19.5,22,0,1,15],[27,27.5,-1,0,11],[29.5,33,0,1,5]]){
    const strip=(m,u,y,t,w,h,d)=>c(m,x+nz*u+nx*t,y,z-nx*u+nz*t,nx?d:w,h,nx?w:d);
    const count=Math.round(width/1.87),pitch=width/count;
    strip(k.steel,0,3.691,.039,width,.292,.086);
    strip(k.chrome,0,3.69,.093,width,.028,.041);
    strip(k.iron,0,4.057,.088,width,.166,.044);
    strip(k.cyan,0,4.175,.114,width,.022,.025);
    for(let i=0;i<count;i++){
      const u=pitch*(i+.5)-width/2;
      strip(k.iron,u,3.738,.086,pitch-.04,.198,.026);
      strip(i%3?k.cyan:k.pink,u,3.811,.105,pitch-.25,.055,.028);
      strip(k.steel,u,4.077,-.088,pitch-.04,.074,.024);
      for(const s of [-1,1])strip(k.chrome,u+pitch*.45*s,4.079,-.105,.036,.041,.014);
    }
  }
  for(const [i,prop] of ctx.layout.props.filter(p=>p.kind==='pillar').entries()){
    const [x,y,z]=prop.position;
    for(const side of [-1,1]){
      const X=x+side*.359;
      c(k.steel,X,y+.399,z,.096,2.352,.821);
      for(const s of [-1,1])c(i%2?k.pink:k.cyan,X,y+.52,z+.414*s,.023,2.054,.013);
    }
    c(trim.indigo,x,y+1.91,z,.838,.649,.837);
    c(k.iron,x,y+1.87,z,.86,.046,.862);
    c(k.chrome,x,y+2.56,z,.86,.052,.862);
    picture(draw,'header'+i%4,x,y+2.24,z+.446,0,1,.677,.202,g.vinyl);
  }
  // Follow the real stair pitch beneath the wall light at z=28.
  const edge=(v,z,x)=>[x,4+v-(z-22)*.35,z];
  draw.beam(k.iron,edge(.891,22,8.295),edge(.891,32,8.295),.109,.107);
  draw.beam(k.cyan,edge(.891,22,8.351),edge(.891,32,8.351),.026,.035);
  for(let j=0;j<8;j++){
    const z=22.28+j*1.34;
    draw.beam(k.steel,edge(.774,z,8.19),edge(.892,z,8.295),.043);
    const x=8.244;
    c(k.iron,x,edge(.331,z,x)[1],z,.089,.192,.367);
    c(k.pink,x+.051,edge(.401,z,x)[1],z,.027,.055,.243);
  }
}

function loungeFittings(ctx){
  const {draw,high,kit:k,trim,graphics:g,cuboid:c,picture,lamps,glow}=ctx;
  // Fan motifs, sconces and lower panelling on each of the long returns.
  for(const [x,z,nx,nz,width] of [
    [93.8,16.25,-1,0,7.94],[93.8,31.75,-1,0,7.94],
    [73.56,35.8,0,-1,10.47],[88.42,35.8,0,-1,10.47]
  ]){
    const band=(mat,u,y,t,w,h,d)=>c(mat,x+nz*u+nx*t,y,z-nx*u+nz*t,nx?d:w,h,nx?w:d);
    band(trim.brass,0,1.51,.091,width,.05,.04);
    band(k.wood,0,1.57,.066,width,.129,.094);
    band(trim.brass,0,4.896,.091,width,.057,.04);
    const count=width<8?3:4;
    for(let j=0;j<count;j++){
      const u=width*((j+.5)/count-.5);
      if(j!==0&&j!==count-1){
        picture(draw,'shell',x+nz*u+nx*.168,3.291,z-nx*u+nz*.168,nx,nz,1.995,2.62,g.print);
        continue;
      }
      band(k.iron,u,2.462,.093,.411,1.506,.108);
      band(trim.frost,u,2.668,.156,.291,1.111,.115);
      for(const side of [-1,1]){
        band(trim.brass,u+.175*side,2.539,.15,.036,1.338,.163);
        band(trim.brass,u,3.206+.544*side,.152,.514,.069,.175);
      }
      for(let i=-2;i<=2;i++)band(trim.walnut,u,3.208+i*.152,.219,.344,.022,.028);
      const X=x+nz*u+nx*.393,Z=z-nx*u+nz*.393;
      lamps.push([X,3.13,Z,honey,1.65,6.9]);glow(X,3.24,Z,honey,1.115);
    }
  }
  for(const x of [72.932,89.069])picture(draw,'equalizer',x,4.692,12.391,0,1,8.153,1.365,g.print);
  // Recessed valances, downlights and acoustic slots above the banquettes.
  for(const [i,x] of [71,77,83,89].entries()){
    const tone=[k.cyan,k.pink,k.cyan,k.amber][i];
    const soffit=(m,u,y,z,w,h,d)=>high.box(m,[x+u-w/2,y,z-d/2],[x+u+w/2,y+h,z+d/2]);
    soffit(k.iron,0,3.243,17.184,5.62,.298,.272);
    soffit(trim.brass,0,3.479,17.327,5.634,.041,.042);
    soffit(tone,0,3.342,17.327,5.581,.04,.028);
    for(const side of [-1,1]){
      soffit(k.wood,2.41*side,3.17,14.714,.466,.133,4.901);
      soffit(tone,2.182*side,3.16,14.721,.049,.036,4.787);
      for(const z of [13.447,14.664,15.881]){
        soffit(k.iron,2.429*side,3.114,z,.308,.061,.308);
        soffit(k.amber,2.429*side,3.091,z,.209,.029,.209);
      }
      for(let j=0;j<5;j++)soffit(k.iron,1.334*side,3.234,13.43+j*.123,1.046,.07,.073);
    }
    c(trim.brass,x,.502,17.118,5.62,.003,.059);
    c(trim.brass,x,.502,16.964,5.62,.003,.031);
  }
  // Nested brass and opaline rings over the clear centre of the lounge.
  // Eight suspension points run all the way to the roof slab.
  const q=(angle,r,y)=>[81+r*Math.cos(angle),y,24+r*Math.sin(angle)];
  for(let i=0;i<32;i++){
    const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
    for(const [r,y] of [[2.43,5.471],[1.864,5.152],[1.293,4.844]]){
      high.beam(trim.brass,q(a,r,y),q(b,r,y),.154,.169);
      high.beam(k.amber,q(a,r,y-.111),q(b,r,y-.111),.108,.063);
      if(i%4===0){
        high.beam(k.iron,q(a,r,y+.062),q(a,r,6.5),.031);
        high.beam(trim.brass,q(a,r,y-.165),q(a,r,y+.126),.092);
      }
    }
  }
  lamps.push([81,4.725,24,0xffc297,3.65,9.4]);
}

function objectiveMarks(ctx){
  const {draw,kit:k,T}=ctx,variant=window.__CHOKEPOINT_MAP?.variant;
  if(variant==='hostage')return;
  for(const [id,x,z] of [['A',20,27],['B',81,24]]){
    if(variant===(id==='A'?'yokocho_rain_sweep':'yokocho_neon_breach'))continue;
    const {min,max}=ctx.layout.sites[id],canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');
    c.font='900 452px Arial';c.fillStyle='#e3402c';c.textAlign='center';c.fillText(id,256,404);
    let seed=937;
    for(let i=0;i<3200;i++){
      seed=Math.imul(seed,1664525)+1013904223>>>0;
      c.clearRect(seed&511,(seed>>>10)&511,1+(seed>>>26)*.063,1);
    }
    const map=new T.CanvasTexture(canvas);
    map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshStandardMaterial({name:'yokocho-site-'+id,map,alphaTest:.45,roughness:.71,emissive:0x400706});
    draw.polygon(mat,uv.map(([u,v])=>[x+(u-.5)*4.36,.513,z+(.5-v)*4.36]),[0,1,0],1,uv);
    for(const X of [min.x,max.x])for(const Z of [min.z,max.z]){
      const a=X===min.x?1:-1,b=Z===min.z?1:-1;
      draw.beam(k.red,[X,.511,Z],[X+.96*a,.511,Z],.119,.006);
      draw.beam(k.red,[X,.511,Z],[X,.511,Z+.96*b],.119,.006);
    }
  }
}

export function dressVenues(ctx){
  const {T,draw,cuboid:c,layout,kit:k,place,shadow}=ctx;
  const graphics=venueGraphics(T);
  const trim={};
  for(const [name,src,color] of [['teal',k.paint,0x2aabbb],['plum',k.paint,0xcb3372],
      ['walnut',k.wood,0x774944],['jade',k.canvas,0x295652],['oxblood',k.canvas,0x803632],['frost',k.amber,0xd29157],
      ['indigo',k.canvas,0x434374],['brass',k.chrome,0xc99251],['velvet',k.canvas,0x703350],['cognac',k.glass,0xa05121]]){
    const m=src.clone();m.name='yokocho-'+name;m.color.setHex(color);trim[name]=m;
  }
  trim.frost.emissiveIntensity=.25;
  const profile=(segments,points)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),segments);
  const shapes={
    cone:new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2),
    disc:new T.CylinderGeometry(1,1,1,8),ball:new T.SphereGeometry(1,8,5),
    rim:new T.CylinderGeometry(1,1,1,16),
    ring:new T.TorusGeometry(1,.085,5,14).rotateX(Math.PI/2),shade:new T.CylinderGeometry(.31,1,1,16),
    pouf:profile(20,[[.81,-1],[.96,-.93],[1,-.57],[.94,-.2],[.79,-.07],[0,0]]),
    bottle:profile(8,[[.91,0],[1,.05],[1,.63],[.41,.76],[.41,.95]]),
    band:new T.CylinderGeometry(1,1,1,8,1,true)
  };
  function shape(id,mat,position,w,h,d,batch=draw){
    const obj=new T.Mesh(shapes[id],mat);obj.position.set(...position);
    obj.scale.set(w,id==='ring'?w:h,d);batch.model(obj);
  }
  function picture(batch,key,x,y,z,nx,nz,w,h,stock=graphics.lit){
    const p=(u,v,t=0)=>[x+nz*u+nx*t,y+v,z-nx*u+nz*t];
    batch.beam(k.iron,p(-w/2-.054,0,-.064),p(w/2+.054,0,-.064),.113,h+.108);
    batch.polygon(graphics.charts[key]?stock:key,uv.map(([u,v])=>p((u-.5)*w,(v-.5)*h)),[nx,0,nz],1,graphics.charts[key]||uv);
  }
  const local={...ctx,trim,graphics,shape,picture};
  roomDetail(local);
  arcadeGallery(local);
  loungeFittings(local);
  let unit=0;
  for(const item of layout.props){
    const [x,y,z]=item.position,[w,h,d]=item.size;
    switch(item.kind){
      case 'cabinet':unit=cabinetRow(local,item,unit);break;
      case 'bar':bar(local,item);break;
      case 'stool':case 'booth':case 'boothSeat':lounge(local,item);break;
      case 'pillar':
        c(k.stone,x,y,z,w+.04,.35,d+.04);
        c(k.concrete,x,y+.35,z,w,h-.35,d);
        c(k.iron,x,y+h-.45,z,w+.09,.45,d+.09);
        c(k.pink,x,y+h-.39,z,w+.11,.035,d+.11);
        c(k.chrome,x,y+.35,z,w+.05,.055,d+.05);
        shadow(x,y,z,w,d);break;
      case 'crate':
        if(y!==.5||z>38)break;
        place('crate_wood',x,y,z,0,item.size);
        shadow(x,y,z,w,d);break;
    }
  }
  objectiveMarks(local);
  for(const geo of Object.values(shapes))geo.dispose();
}
