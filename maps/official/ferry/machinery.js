import { outfitGarage } from './garage.js';

const sides=[-1,1], deck=-3.5;

// A single print pass for the ship-specific switchboard, tank labels and
// compartment numbers. Reuse the rig's pressure gauges and safety graphics.
function machineryPrint(T){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d'),charts={};
  const navy='#132c39',aqua='#6fe6c5',white='#efeadc',gold='#ffbd3f',red='#b53225';
  function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function text(str,col,x,y,size,w){
    c.font='900 '+size+'px Arial, sans-serif';c.fillStyle=col;c.fillText(str,x,y,w);
  }
  function frame(key,x,y,w,h,col){
    c.setTransform(1,0,0,1,x,y);rect(col,0,0,w,h);
    const u=(x+3)/2048,U=(x+w-3)/2048,v=1-(y+h-3)/1024,V=1-(y+3)/1024;
    charts[key]=[[u,v],[U,v],[U,V],[u,V]];
  }
  frame('board',0,0,1024,512,navy);
  rect('#2a5e68',0,0,1024,72);text('TRAVERSE    /    PROPULSION',white,20,50,41,700);
  text('●  EN SERVICE',aqua,785,47,25,220);
  for(let i=0;i<20;i++)rect('#1e414e',i*54,80,1,430);
  for(let i=0;i<9;i++)rect('#1e414e',0,80+i*54,1024,1);
  for(const [col,h] of [[aqua,145],[gold,382]])rect(col,40,h,944,6);
  for(let i=0;i<4;i++){
    const x=152+i*240;
    rect(aqua,x-3,123,6,122);rect(gold,x-3,261,6,132);
    for(const h of [148,385]){
      rect(navy,x-17,h-14,34,28);
      c.beginPath();c.moveTo(x-16,h-12);c.lineTo(x+16,h+12);
      c.lineTo(x+16,h-12);c.lineTo(x-16,h+12);c.closePath();c.strokeStyle=white;c.lineWidth=3;c.stroke();
    }
    rect('#286879',x-87,196,174,127);rect(navy,x-81,202,162,115);
    text('GE  0'+(i+1),white,x-62,249,35,140);
    text((74+3*i)+' °C',aqua,x-47,298,33,140);
    text(['BÂBORD','TRIBORD'][i%2],white,x-71,116,26,165);
    text((315-17*i)+' kW',gold,x-69,464,36,154);
  }
  frame('bay',1024,0,1024,512,navy);
  text('00',white,34,365,389,413);
  rect(gold,492,78,14,319);
  text('SALLE DES',white,543,194,88,430);text('MACHINES',white,543,310,88,430);
  text('N.M.   TRAVERSE',gold,547,389,50,422);
  for(const [i,label] of ['ATRIUM','POUPE','PONT-GARAGE','EAU DE MER','ATRIUM'].entries()){
    const w=i>2?512:1024;
    frame('route'+i,i===4?512:0,512+Math.min(i,3)*128,w,128,white);
    rect(i===3?'#116863':navy,8,8,w-16,112);
    if(i===3){
      text('EAU DE MER    /    RETOUR',white,23,89,68,465);
    }else{
      const s=w/1024;
      rect(i===2?red:'#237388',13,13,132*s,102);
      text(i===2?'B':i===1?'01':'02',white,(i===2?49:32)*s,95,84,102*s);
      text(label,white,188*s,96,88,642*s);
      text(i===0?'←':i===4?'→':'↑',gold,886*s,97,100,111*s);
    }
  }
  for(let i=0;i<4;i++){
    frame('ge'+i,1024+(i%2)*512,512+Math.floor(i/2)*160,512,160,navy);
    text('GE',gold,19,124,112,175);text('0'+(i+1),white,259,130,136,231);
    rect(white,211,24,8,112);
  }
  frame('warning',1024,832,1024,192,gold);
  rect(navy,12,11,1000,170);rect(gold,22,21,980,150);
  text('PROTECTION AUDITIVE OBLIGATOIRE',navy,41,123,76,936);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ink=new T.MeshStandardMaterial({name:'ferry-switchgear',map,roughness:.49,
    emissiveMap:map,emissive:0x879794,emissiveIntensity:.48});
  return (id,x,y,z,w,h,nx,nz,group)=>{
    const p=(u,v)=>[x+u*nz,y+v,z-u*nx];
    group.polygon(ink,[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],[nx,0,nz],1,charts[id]);
  };
}

// Overhead trunks clear both the companionway and the existing rows of
// fluorescents. Hangers and elbows stay above 2.25 m in the walking aisles.
// A sweep continues the centreline around the bend. The duct ends meet
// tangent rings instead of showing a dead flat cap on a supposedly live pipe.
function elbow(draw,m,x,y,z,r,dir){
  const radius=r+.04,segments=5;
  const ring=(a,i)=>{
    const theta=i*Math.PI/6,reach=radius+r*Math.cos(theta);
    return [x+dir*reach*Math.sin(a),y+radius-reach*Math.cos(a),z+r*Math.sin(theta)];
  };
  for(let j=0;j<segments;j++){
    const a=j/segments*Math.PI/2,b=(j+1)/segments*Math.PI/2;
    const centre=[x+dir*radius*Math.sin(a),y+radius-radius*Math.cos(a),z];
    for(let i=0;i<12;i++){
      const p=ring(a,i);
      draw.polygon(m,[p,ring(a,i+1),ring(b,i+1),ring(b,i)],p.map((v,l)=>v-centre[l]));
    }
  }
}

function headers({draw,k,cub,pipe}){
  for(const x of [42.39,47.73,52.25,57.83,61.55]){
    const beam=(a,b)=>{
      cub(k.steel,x,-.424,(a+b)/2,.103,.13,b-a);
      cub(k.metal,x,-.45,(a+b)/2,.202,.033,b-a);
    };
    if(x<51){beam(18,24.94);beam(27.87,36.5);}
    else beam(18,36.5);
  }
  for(const [a,b,z,r,m,col] of [
    [42,62,18.45,.136,k.metal,k.blue],[42,62,18.84,.094,k.blue,k.white],
    [42,58.31,21.64,.167,k.metal,k.yellow],[42,62,23.19,.094,k.blue,k.white],
    [51,62,25.44,.156,k.metal,k.yellow],[38,62,28.36,.116,k.red,k.white],
    [46.38,62,31.16,.166,k.metal,k.yellow],[46.38,62,31.58,.102,k.blue,k.white],
    [42,62,35.14,.15,k.metal,k.yellow],[42,62,35.59,.122,k.blue,k.white]
  ]){
    const y=-.658;
    const bend=r+.04;
    pipe(m,[a+(a===46.38?bend:0),y,z],[b-(b===58.31?bend:0),y,z],r,12);
    // Turn into the overhead before the sightline to each hatch sign.
    if(a===46.38||b===58.31){
      const x=a===46.38?a:b,dir=x===a?-1:1;
      elbow(draw,m,x-dir*bend,y,z,r,dir);
      pipe(m,[x,y+bend,z],[x,-.302,z],r,12);
      pipe(k.steel,[x,-.39,z],[x,-.302,z],r+.048,12);
      pipe(k.dark,[x-dir*bend,y,z],[x-dir*(bend+.073),y,z],r+.018,12);
    }
    for(const x of [42.58,47.73,52.25,57.83,61.55]){
      if(x<a||x>b)continue;
      pipe(k.dark,[x-.065,y,z],[x+.065,y,z],r+.022,8);
      cub(k.iron,x,y,z,.064,-.3-y,.093);
      if(x<b-.42)pipe(col,[x+.16,y,z],[x+.344,y,z],r+.011,12);
    }
  }
  // Cross headers turn the two rows of machines into a single plant.
  for(const [x,m,r] of [[52.79,k.iron,.095],[53.13,k.blue,.08]]){
    pipe(m,[x,-.954,18],[x,-.954,36.5],r);
    for(const z of [18.45,21.64,25.44,31.16,35.14]){
      pipe(m,[x,-.954,z],[x,-.658,z],r*.81);
      pipe(k.metal,[x,-.954,z-.039],[x,-.954,z+.039],r+.025,8);
    }
  }
  // Parallel power lines on galvanized trapezes.
  for(let i=0;i<6;i++)draw.beam(i===0?k.yellow:k.rubber,[42.28,-.54,29.74+.064*i],[62,-.54,29.74+.064*i],.049);
  for(let x=42.3;x<62;x+=2.6){
    cub(k.metal,x,-.616,29.9,.1,.05,.567);
    for(const z of [29.64,30.16])cub(k.steel,x,-.565,z,.056,.27,.025);
  }
}

function feeders({draw,k,cub,pipe,layout,panel},print){
  const {beam}=draw;
  for(const [i,{x,z,w,d}] of layout.props.filter(p=>p.kind==='diesel').entries()){
    // The branch centres are the two six-cylinder headers in genset().
    for(const s of sides){
      const X=x+(s>0?.925:.311),Z=z+s*.64,y=deck+(s>0?1.811:1.582);
      const r=s>0?.112:.078,m=s>0?k.metal:k.blue;
      pipe(m,[X,y,Z],[X,-.658,Z],r,12);
      for(const v of [y+.173,-.973]){
        pipe(k.iron,[X,v-.053,Z],[X,v+.053,Z],r+.039,12);
        pipe(k.metal,[X,v-.017,Z],[X,v+.017,Z],r+.045,12);
      }
      if(s<0){
        const trunk=i===0?18.84:i===2?23.19:35.59;
        pipe(k.blue,[X,-.658,Z],[X,-.658,trunk],r);
      }
    }
    const X=x+.925,Z=z+.64,Y=-1.225;
    pipe(k.dark,[X,Y-.136,Z],[X,Y+.136,Z],.137,12);
    pipe(k.metal,[X,Y,Z],[X,Y,Z+.219],.051);
    const turn=t=>[X+.16*Math.cos(t),Y+.16*Math.sin(t),Z+.216];
    for(let j=0;j<16;j++){
      const a=turn(j*Math.PI/8);
      beam(k.red,a,turn((j+1)*Math.PI/8),.032);
      if(j%4===0)beam(k.red,[X,Y,Z+.216],a,.031);
    }
    const plate=x-.31;
    pipe(k.dark,[plate,-1.67,Z],[plate,-1.29,Z],.027,8);
    pipe(k.metal,[plate,-1.29,Z-.056],[plate,-1.29,Z+.054],.142,16);
    panel('gauge',plate,-1.428,Z+.058,.276,.276,0,1);
    pipe(k.steel,[plate,-1.29,Z-.087],[plate,-1.29,Z-.056],.106,12);
    pipe(k.metal,[plate,-1.29,Z-.119],[plate,-1.29,Z-.081],.061,8);
    // Retaining dogs and a centre nut on each line's isolation valve.
    for(const h of [-1.495,-.973])for(const sign of sides){
      cub(k.metal,X+sign*.111,h-.026,Z+.092,.041,.052,.073);
    }
    pipe(k.steel,[X,Y,Z+.176],[X,Y,Z+.239],.062,8);
    // A thin painted maintenance exclusion around the real collision box.
    for(const s of sides){
      cub(k.yellow,x,deck+.009,z+s*(d/2+.137),w+.355,.009,.069,.83);
      cub(k.yellow,x+s*(w/2+.145),deck+.009,z,.068,.009,d+.22,.83);
      print('ge'+i,x,deck+.088,z+s*.852,.55,.16,0,s,draw);
    }
  }
}

// A small wall-local coordinate system keeps service doors and their handles
// within 18 cm of the solid face. The hull-side panels lift out in review.
function bulkhead({draw,k,panel},print,x,z,nx,nz,group=draw){
  const at=(u,v,t)=>[x+nz*u+nx*t,deck+v,z-nx*u+nz*t];
  function block(m,u,v,w,h,t,d){
    const [a,b,c]=at(u,v,t+d/2),l=nx?d:w,r=nx?w:d;
    group.box(m,[a-l/2,b,c-r/2],[a+l/2,b+h,c+r/2]);
  }
  const sign=(key,u,v,w,h,t)=>print(key,...at(u,v,t),w,h,nx,nz,group);
  const label=(key,u,v,w,h,t)=>panel(key,...at(u,v,t),w,h,nx,nz,group);
  function panelBay(u,width,mode){
    block(k.dark,u,.483,width,1.85,.032,.055);
    block(k.steel,u,.529,width-.094,1.758,.084,.025);
    block(k.cream,u,.55,width-.148,1.712,.107,.016);
    for(const side of sides){
      const e=u+side*(width*.5-.157);
      for(const y of [.698,2.021])block(k.metal,e,y,.081,.116,.122,.037);
    }
    if(mode==='power'){
      block(k.navy,u,1.05,1.94,1.03,.123,.041);
      sign('board',u,1.098,1.83,.916,.17);
      for(let j=-4;j<=4;j++){
        block(k.dark,u+j*.181,.708,.115,.213,.124,.022);
        block(j===-3?k.amber:j===2?k.cool:k.metal,u+j*.181,.832,.072,.037,.146,.01);
      }
    }else if(mode==='fire'){
      block(k.red,u,.62,width-.278,1.56,.122,.012);
      label('hose',u,1.063,.69,.69,.139);
      block(k.white,u,.831,.63,.038,.135,.009);
      block(k.metal,u+.318,1.239,.049,.248,.14,.038);
    }else{
      block(k.dark,u,.689,width-.51,.467,.122,.022);
      for(let i=0;i<6;i++)block(k.metal,u,.723+i*.071,width-.52,.035,.14,.028);
      sign('access',u,1.304,.79,.79,.13);
      for(const y of [1.392,1.963]){
        block(k.dark,u,y,.292,.073,.131,.016);
        block(k.metal,u,y+.023,.232,.028,.145,.029);
      }
    }
  }
  function plate(width,count){
    block(k.blue,0,.35,width,.477,.005,.024);
    block(k.yellow,0,.879,width,.037,.004,.016);
    block(k.iron,0,2.985,width,.176,.018,.053);
    for(let i=0;i<=count;i++){
      const u=(i/count-.5)*(width-.12);
      block(k.steel,u,.35,.067,2.79,.029,.047);
      block(k.metal,u,.356,.103,2.778,.076,.016);
      block(k.navy,u,.35,.126,.494,.09,.027);
    }
  }
  function gate(labelId){
    for(const s of sides){
      block(k.navy,1.45*s,.35,.154,2.77,-.023,.165);
      block(k.stripe,1.45*s,.45,.16,1.52,.14,.018);
      block(k.steel,1.45*s,2.03,.157,.061,.144,.024);
      block(k.glow,1.45*s,2.349,.067,.304,.142,.021);
    }
    block(k.steel,0,2.692,3.05,.49,-.087,.177);
    block(k.yellow,0,2.671,2.82,.04,-.01,.125);
    block(k.navy,0,2.746,2.48,.391,.09,.055);
    sign(labelId,0,2.771,2.36,.342,.149);
  }
  return {block,sign,label,panelBay,plate,gate};
}

function stations(ctx,print){
  const {k,cub,pipe,lids,draw}=ctx;
  const face=(...args)=>bulkhead(ctx,print,...args);
  const port=face(52,18,0,1),near=face(52,36.5,0,-1,lids);
  port.plate(20,8);near.plate(20,8);
  port.panelBay(-8.75,1.86,'access');port.panelBay(-3.75,1.35,'fire');
  port.panelBay(-1.25,2.38,'power');port.panelBay(8.75,1.73,'access');
  port.sign('bay',3.75,1.16,2.16,1.08,.046);
  port.sign('warning',1.25,1.61,2.13,.396,.044);
  port.sign('route3',6.25,1.62,2.1,.32,.044);
  near.panelBay(-1.25,2.38,'power');near.panelBay(1.25,1.35,'fire');
  near.sign('bay',8.75,1.21,2.16,1.08,.046);
  near.sign('warning',-3.75,1.61,2.13,.396,.044);
  const fore=face(62,29.65,-1,0);
  fore.plate(13.7,5);
  fore.panelBay(-5.41,1.16,'fire');fore.panelBay(-2.73,2.37,'power');
  fore.panelBay(2.71,1.77,'access');
  fore.sign('bay',0,1.59,2.09,1.045,.05);
  fore.sign('route3',5.39,1.4,2.18,.33,.04);
  const turn=face(38,26.38,1,0);
  turn.plate(6.7,3);
  turn.panelBay(-2.21,1.7,'access');
  turn.sign('bay',0,1.28,1.95,.975,.05);
  turn.panelBay(2.21,1.13,'fire');
  const aft=face(42,20.5,1,0);
  aft.plate(5,2);aft.panelBay(-1.23,1.52,'access');
  aft.sign('warning',1.23,1.52,2.14,.41,.042);
  const aftReturn=face(42,34.65,1,0);
  aftReturn.plate(3.7,2);aftReturn.panelBay(-.92,1.17,'fire');
  aftReturn.sign('route3',.94,1.52,1.56,.29,.04);
  const recess=face(40,29.75,0,-1);
  recess.plate(4,1);recess.panelBay(0,2.49,'power');
  face(40,23,0,1).plate(4,2);
  const forward=face(62,19,-1,0);
  forward.plate(2,1);forward.panelBay(-.04,1.53,'access');
  face(62,21.4,-1,0).gate('route2');
  face(42,31.4,1,0).gate('route1');
  for(const [x,z] of [[61.82,21.4],[42.18,31.4]])cub(k.yellow,x,deck+.007,z,.163,.008,2.69);
  // Local shutoffs below the cooling line in the back corner.
  for(const x of [45.07,45.42,45.77,46.12]){
    pipe(k.blue,[x,deck,18.13],[x,-.66,18.13],.067);
    pipe(k.blue,[x,-.66,18.13],[x,-.66,18.84],.067);
    for(const y of [-2.85,-1.33])pipe(k.metal,[x,y,18.13],[x,y+.107,18.13],.084);
    pipe(k.red,[x,-1.87,18.13],[x,-1.87,18.226],.062,8);
    cub(k.red,x,-1.897,18.219,.228,.06,.037);
  }
  // Steel stair stringer and louvres back the atrium's inclined stair flight.
  const wedge=face(51,26.4,1,0);
  wedge.plate(2.8,1);
  wedge.sign('bay',0,1.179,2.24,1.12,.044);
  for(const s of sides){
    const z=s===1?27.8:25;
    const wall=face(48.65,z,0,s);
    wall.block(k.navy,0,.369,4.24,.458,.01,.031);
    wall.block(k.yellow,0,.828,4.24,.036,.02,.029);
    wall.block(k.dark,0,1.134,2.351,.672,.004,.032);
    for(let i=0;i<9;i++)wall.block(k.metal,0,1.171+i*.069,2.194,.032,.03,.051);
    for(let i=0;i<6;i++){
      const x=43.86+i*1.37;
      cub(k.iron,x,deck,z+.04*s,.086,(x-42)*3.5/9-.225,.082);
    }
    draw.beam(k.yellow,[42.37,deck+.038,z+.045*s],[50.91,-.166,z+.045*s],.084,.076);
    draw.beam(k.navy,[43,deck+.104,z+.061*s],[50.92,deck+.104,z+.061*s],.092,.2);
    wall.sign(s===1?'route0':'route4',s*.73,2.061,2.24,.3,.119);
    for(const u of [-.91,.91])wall.block(k.dark,s*.73+u,1.971,.046,.5,.046,.069);
  }
}

function serviceAisles({k,draw}){
  const pad=(m,x,z,w,d,h=.008,uv)=>draw.polygon(m,
    [[x-w/2,deck+h,z+d/2],[x+w/2,deck+h,z+d/2],[x+w/2,deck+h,z-d/2],[x-w/2,deck+h,z-d/2]],
    [0,1,0],.87,uv);
  for(const [x,z,dx] of [[42.89,31.4,-1],[60.96,21.4,1],[41.22,26.4,1]]){
    for(const s of sides){
      pad(k.yellow,x,z+1.11*s,1.13,.064);
      for(let i=0;i<2;i++){
        const u=x+dx*(i-.5)*.47;
        draw.polygon(k.yellow,[[u,deck+.01,z],[u-.34*dx,deck+.01,z+.54*s],
          [u-.51*dx,deck+.01,z+.54*s],[u-.17*dx,deck+.01,z]],[0,1,0],.94);
      }
    }
  }
  for(const [x,z] of [[51,18.59],[56,18.59],[51,35.92],[40.7,24.27],[53.25,28.48],[56,31.88]]){
    pad(k.service.paint,x,z,2.27,.285,.012,k.service.charts.drain);
  }
  for(const x of [43.37,48.52,58.63])for(const z of [19.16,32.57])
    pad(k.service.paint,x,z,.3,.3,.015,k.service.charts.socket);
}

export function drawMachinery(ctx){
  const equipment=outfitGarage(ctx),switchboard=machineryPrint(ctx.T);
  const print=(id,...args)=>(id==='access'?equipment:switchboard)(id,...args);
  headers(ctx);
  feeders(ctx,print);
  stations(ctx,print);
  serviceAisles(ctx);
}
