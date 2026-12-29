import {isotopeInstruments} from '../isotope/isotope-finishes.js';

// Isotope's pressure gauges, control banks and oscilloscope are shared.
// Overprint the identification and glazing cells on our own copy of the
// sheet so the complete station instrumentation stays in one material.
export function instruments(T,{face}) {
  const atlas={};
  isotopeInstruments(T,atlas);
  const {charts,instruments:material}=atlas;
  material.name='aurora-instruments';
  // The upper half keeps the original instrument cells, the lower half
  // holds the calibrated bench, rack and wall displays. One static batch.
  const original=material.map.image,sheet=document.createElement('canvas');
  sheet.width=original.width;sheet.height=2*original.height;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(original,0,0);
  material.map.image=sheet;
  material.map.needsUpdate=true;
  for(const uv of Object.values(charts)){
    uv[1]=(1+uv[1])/2;uv[3]=(1+uv[3])/2;
  }
  const ink='#102736',blue='#117696',sky='#88e5ff',mint='#7affcd',white='#edfcff',gold='#ffc04f';
  function cell(name,paint){
    const [l,b,r,t]=charts[name],w=(r-l)*sheet.width+4,h=(t-b)*sheet.height+4;
    ctx.save();ctx.translate(l*sheet.width-2,(1-t)*sheet.height-2);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    paint(w,h);
    ctx.restore();
  }
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function text(color,str,x,y,size,width){
    ctx.font='bold '+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.fillText(str,x,y,width);
  }
  function path(color,points,width){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    else{ctx.fillStyle=color;ctx.fill();}
  }
  for(const [i,cellId] of ['A','B'].entries())cell(cellId,(w,h)=>{
    rect(ink,0,0,w,h);
    rect(blue,8,8,w-16,38);
    text(white,i?'AURORA    /    δ¹⁸O':'AURORA    /    CRYO',22,35,24,260);
    text(mint,'●   78° 17′ N',356,35,21,143);
    for(let j=0;j<14;j++)rect('#245165',20+21*j,60,1,177);
    for(let j=0;j<9;j++)rect('#245165',20,60+21*j,274,1);
    if(i){
      for(let j=0;j<10;j++){
        const ridge=Array.from({length:92},(_,k)=>[20+3*k,91+14*j+13*Math.sin(k*.102+.12*j)
          -16*Math.cos(.28*j-k*.066)+3.2*Math.cos(.31*k+.18*j)+1.4*Math.sin(1.57*k+j*.3)]);
        path(j===7?gold:sky,ridge,2.5);
      }
    }else{
      for(let j=0;j<6;j++){
        const x=33+j*42;
        rect('#175078',x,66,32,154);
        rect(j===2?gold:sky,x,70+17*j,32,150-17*j);
        for(let k=0;k<10;k++)rect(ink,x,71+15*k,32,2);
      }
    }
    for(let j=0;j<3;j++){
      rect('#154357',310,59+62*j,184,55);
      text(white,(i?['−38.6 ‰','3.15 km','39.0 ka']:['−86.3 °C','19.0 kPa','36.5 %'])[j],324,99+62*j,33,155);
    }
  });
  for(const [i,id] of ['04','G'].entries())cell(id,(w,h)=>{
    rect(ink,0,0,w,h);rect(gold,7,7,w-14,h-14);
    rect(ink,212,26,6,204);
    text(ink,'0'+(i+1),17,192,166,180);
    text(ink,'AURORA',242,64,36,240);
    text(ink,'TURBINE',240,132,55,240);
    text(ink,'12.5 MW',240,211,56,240);
  });
  cell('lift',(w,h)=>{
    rect(white,0,0,w,h);
    rect(blue,9,9,246,238);
    path(white,[[27,191],[124,57],[150,97],[175,65],[239,191]]);
    path(blue,[[66,191],[123,118],[137,144],[153,130],[186,191]]);
    text(ink,'AURORA',285,151,145,708);
    rect(blue,293,166,694,6);
    text(blue,'78°17′ N     /     POLAR RESEARCH     /     CRYO',295,218,33,692);
  });
  cell('night',(w,h)=>{
    rect('#16242d',0,0,w,h);
    for(let j=0;j<14;j++){
      rect('#344659',9,11+j*17,494,11);
      rect('#91a4ac',9,18+j*17,494,4);
    }
    for(const x of [7,127,249,371,493])rect('#21313d',x,10,9,236);
  });
  cell('honey',(w,h)=>{
    rect(white,0,0,w,h);rect('#cc4629',9,8,494,66);
    text(white,'DANGER',24,61,57,464);
    text(ink,'HIGH PRESSURE',21,136,52,468);
    text(ink,'HAUTE PRESSION',21,193,52,468);
    for(let i=0;i<97;i++)rect(ink,22+4.82*i,205,1+i*43%4,34);
  });
  cell('sea',(w,h)=>{
    // Frosted insulated vessel. The slot is unwrapped round the cylinder
    // so both glass edges stay dark even from an oblique angle.
    const cold=ctx.createLinearGradient(0,0,w,0);
    for(const [p,c] of [[0,'#143851'],[.11,'#468da7'],[.49,'#84d5e2'],[.9,'#44849d'],[1,'#123753']])cold.addColorStop(p,c);
    rect(cold,0,0,w,h);
    for(let i=0;i<3;i++){
      const x=171+i*67;
      for(const [offset,width,color] of [[0,47,'#448695'],[4,39,'#8bd3dc'],[9,7,'#e5fcff'],[32,9,'#64b6cc']])
        rect(color,x+offset,27,width,202);
      for(const y of [14,219]){
        rect('#225264',x-1,y,49,24);rect('#487988',x-3,y+3,53,5);
        rect('#c8fffd',x-1,y+16,49,2);
      }
      for(let j=0;j<8;j++)rect('#e4ffff80',x+2,55+18*j,42,3);
    }
    for(let i=0;i<2300;i++)rect('#f0ffff52',i*i*.657%512,i*134.75%256,i%3+1,1+i%4);
    const rim=ctx.createLinearGradient(0,0,0,h);
    for(const [p,c] of [[0,'#234865a1'],[.09,'#dfffffac'],[.6,'#b6f4ff31'],[.93,'#cdffff96'],[1,'#1c446b8d']])rim.addColorStop(p,c);
    rect(rim,0,0,w,h);
    for(const [x,span] of [[49,9],[60,34],[406,14],[432,5]])rect('#e2fdff96',x,7,span,234);
    for(let i=0;i<16;i++)rect('#133b54cb',113,41+11*i,i%4?10:24,2);
    rect('#123447e6',171,152,176,54);
    text(white,'−86 °C',185,194,40,150);
  });
  function tile(name,x,y,w,h,draw){
    const edge=v=>v/sheet.width;
    charts[name]=[edge(x+2),1-edge(y+h-2),edge(x+w-2),1-edge(y+2)];
    cell(name,draw);
  }
  const tau=2*Math.PI;
  function circle(color,x,y,r,line=0){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
    else{ctx.fillStyle=color;ctx.fill();}
  }
  function barcode(x,y,w,h){
    for(let j=0;j<64;j++)rect(ink,x+w*j/64,y,(j*23%19+3)*w/1370,h);
  }
  tile('survey',0,1024,1152,384,(w,h)=>{
    const dark='#092539',ice='#40dae4';
    rect(dark,0,0,w,h);
    rect(blue,9,9,w-18,56);
    text(white,'AURORA    /    ICE SURVEY',27,52,40,550);
    text(sky,'78°17′ N    •    TRANSECT  06',725,48,27,392);
    // Drawn as a section through the ice cap. Deposited layers pinch
    // out at the edge and drape over the same bedrock profile.
    for(let j=0;j<22;j++)rect('#245165',34+34*j,83,1,249);
    for(let j=0;j<8;j++)rect('#245165',34,87+34*j,715,1);
    for(let j=0;j<=27;j++){
      const t=j/27;
      const line=Array.from({length:179},(_,i)=>{
        const roof=123+24*Math.sin(.034*i+2.1)+10*Math.sin(i*.092)+5*Math.cos(.26*i);
        const bed=263+27*Math.sin(i*.084)-12*Math.cos(i*.184)+8*Math.sin(i*.42);
        return [34+4*i,roof+t*(bed-roof)+Math.sin(t*Math.PI)*Math.sin(t*8+i*.085)*12];
      });
      if(!j)path('#133f5c',[...line,[746,327],[34,327]]);
      path(j===19?gold:j%5?'#318fa6':sky,line,j%5?2:3);
    }
    for(const x of [142,338,490,666]){
      rect(x===490?gold:ice,x,98,3,217);
      circle(x===490?gold:ice,x+1,97,7);
    }
    text(sky,'0 m',32,363,19,56);text(ice,'4.2 km',678,363,19,72);
    for(const [i,label] of ['DEPTH','δ¹⁸O','AGE'].entries()){
      const top=84+i*95;
      rect('#164358',784,top,342,82);
      rect(i===0?gold:ice,784,top,6,82);
      text(sky,label,803,top+48,22,93);
      text(white,['3150 m','−38.6 ‰','39.0 ka'][i],913,top+55,43,196);
    }
  });
  for(const [i,label] of ['CRYO','GEO'].entries())tile('zone'+i,1152,1024+i*192,512,192,(w,h)=>{
    rect(ink,0,0,w,h);rect(i?gold:blue,6,6,172,180);
    text(i?ink:white,i?'B':'A',28,159,178,132);
    text(i?gold:sky,'AURORA   /   0'+(i+1),202,56,31,277);
    text(white,label,198,136,72,294);
    for(let j=0;j<20;j++)rect(i?gold:sky,201+j*15,154,10,10);
  });
  // Each core has a sealed viewing port. Radial UVs on its cap preserve
  // the thin steel lips and the label, including from the opposite aisle.
  for(let i=0;i<4;i++)tile('lens'+i,1664+(i%2)*192,1024+Math.floor(i/2)*192,192,192,(w,h)=>{
    rect('#122130',0,0,w,h);
    circle('#647989',96,96,92);circle('#c5d7d9',96,96,88,4);circle(ink,96,96,84);
    const tint=ctx.createRadialGradient(74,70,3,94,92,87);
    tint.addColorStop(0,'#dcfaff');tint.addColorStop(.54,['#80dacd','#72bced','#67d1e1','#9bb9ea'][i]);
    tint.addColorStop(.83,'#408aaa');tint.addColorStop(1,'#123458');
    circle(tint,96,96,75);ctx.clip();
    for(let j=0;j<550;j++)rect('#dfffff69',j*2.999%192,j*j*.7%192,1+j%3,2);
    for(let j=0;j<9;j++)path('#ddffff4f',Array.from({length:16},(_,v)=>[12*v,18*j+12*Math.sin(v*.4+i)+i*v]),2);
    path('#e9ffff74',[[47,37],[73,11],[162,21],[121,38]]);
    rect(ink,28,101,136,47);rect(white,31,104,130,41);
    rect([blue,'#358968','#db8931','#c64535'][i],31,104,20,41);
    text(ink,'IC–0'+(i+1),54,132,22,60);barcode(118,112,37,23);
  });
  tile('exchange',0,1408,768,384,(w,h)=>{
    rect('#152832',0,0,w,h);rect('#aa441d',8,8,w-16,58);
    text(white,'GEOTHERMAL    /    25 MW',25,52,42,630);
    for(let j=0;j<=17;j++)rect('#25404b',27+j*41,83,1,255);
    for(let j=0;j<=6;j++)rect('#25404b',27,83+j*41,705,1);
    for(const i of [0,1]){
      const x=76+i*340;
      path('#eb8341',[[x+33,147],[x+33,107],[x+235,107],[x+235,147]],7);
      path(sky,[[x+33,217],[x+33,248],[x+235,248],[x+235,217]],7);
      for(const a of [x+33,x+235]){
        circle(ink,a,181,39);circle(gold,a,181,39,4);
        path(white,[[a-14,160],[a+20,181],[a-14,202]]);
      }
      rect('#8a4936',x+92,148,84,67);
      for(let n=0;n<5;n++)rect(gold,x+102+14*n,153,7,57);
      for(const a of [x+72,x+176])rect(gold,a,178,20,6);
      text(gold,'G–0'+(i+1),x-12,321,43,118);
      text(white,['182.4 °C','186.3 °C'][i],x+114,321,39,165);
    }
  });
  tile('filter',768,1408,384,384,(w,h)=>{
    rect(ink,0,0,w,h);rect('#748990',6,6,w-12,h-12);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const x=11+121*col,y=11+121*row;
      rect('#3d535f',x,y,119,119);
      circle('#162837',x+60,y+60,54);
      ctx.save();ctx.translate(x+60,y+60);
      for(let j=0;j<9;j++){
        ctx.rotate(tau/9);
        path('#748c99',[[0,0],[1,42],[17,45],[22,34]]);
      }
      for(let r=15;r<=50;r+=7)circle('#182732',0,0,r,3);
      circle('#91a5ac',0,0,14);circle(ink,0,0,9);
      ctx.restore();
    }
  });
  tile('chiller',1152,1408,512,384,(w,h)=>{
    rect('#28445b',0,0,w,h);
    for(let j=0;j<5;j++){
      const y=12+j*73;
      rect('#b4c8cd',8,y,w-16,68);rect(white,10,y,w-20,4);
      rect('#305e7a',16,y+8,64,52);text(white,'0'+(j+1),24,y+47,32,47);
      rect(ink,95,y+23,208,21);rect('#eef6fa',99,y+30,200,6);
      barcode(328,y+13,100,42);
      circle(ink,470,y+35,17);circle(j===4?gold:mint,470,y+35,10);
    }
  });
  tile('pump',1664,1408,384,384,(w,h)=>{
    rect('#142939',0,0,w,h);
    circle('#55697b',192,192,180);circle('#112028',192,192,163);
    ctx.translate(192,192);
    for(let j=0;j<48;j++){
      ctx.rotate(tau/48);
      rect('#62727a',-4,-154,8,88);
      rect('#c9cfd2',-4,-154,3,88);
      if(j%4===0)circle('#193241',0,-171,8);
    }
    circle('#283841',0,0,81);circle(gold,0,0,69);circle(ink,0,0,56);
    text(gold,'GT',-42,20,63,84);
  });
  for(let j=0;j<6;j++)for(const rack of [false,true]){
    tile((rack?'rack':'pod')+j,(rack?768:0)+j%3*256,1792+Math.floor(j/3)*128,256,128,(w,h)=>{
      rect(ink,0,0,w,h);rect(rack?gold:blue,4,4,122,120);
      text(rack?ink:white,'0'+(j+1),12,102,100,106);
      text(white,rack?'ICE':'CRYO',133,51,34,113);
      rect(white,135,62,109,53);barcode(142,70,94,38);
    });
  }
  tile('hoist',1536,1792,512,128,(w,h)=>{
    rect(ink,0,0,w,h);
    for(let j=0;j<11;j++)path(gold,[[j*50,0],[j*50+25,0],[j*50-31,h],[j*50-56,h]]);
    rect(ink,154,0,204,h);text(white,'25 t',170,99,98,177);
  });
  tile('stripe',1536,1920,512,128,(w,h)=>{
    rect(ink,0,0,w,h);
    for(let j=0;j<9;j++)path(gold,[[j*64,0],[j*64+32,0],[j*64-32,h],[j*64-64,h]]);
  });
  function plate(id,x,y,z,nx,nz,w,h=w*.5){
    const [l,b,r,t]=charts[id];
    const at=(u,v)=>[x+nz*u*w,y+v*h,z-nx*u*w];
    face(material,[at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5)],[nx,0,nz],1,
      [[l,b],[r,b],[r,t],[l,t]]);
  }
  function coldWell(x,y,z,r,lo,hi){
    const [l,b,R,t]=charts.sea;
    const u=i=>l+(R-l)*i/10;
    const angle=i=>(i-5)*Math.PI/10;
    const at=(i,h)=>[x+r*Math.sin(angle(i)),y+h,z+r*Math.cos(angle(i))];
    for(let i=0;i<10;i++){
      const normal=[Math.sin(angle(i+.5)),0,Math.cos(angle(i+.5))];
      face(material,[at(i,lo),at(i+1,lo),at(i+1,hi),at(i,hi)],normal,1,
        [[u(i),b],[u(i+1),b],[u(i+1),t],[u(i),t]]);
    }
  }
  function cap(id,x,y,z,s,radius,segments){
    const [l,b,r,t]=charts[id],uv=[],ring=[];
    for(let i=0;i<segments;i++){
      const a=tau*i/segments,u=-s*Math.cos(a),v=Math.sin(a);
      ring.push([x,y+radius*v,z+radius*Math.cos(a)]);
      uv.push([l+(u+1)*(r-l)/2,b+(v+1)*(t-b)/2]);
    }
    face(material,ring,[s,0,0],1,uv);
  }
  function worktop(id,x,y,z,w,d){
    const [l,b,r,t]=charts[id];
    face(material,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],
      [0,1,0],1,[[l,b],[r,b],[r,t],[l,t]]);
  }
  return {plate,coldWell,cap,worktop};
}
