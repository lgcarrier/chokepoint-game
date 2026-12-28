
// The service sheet uses one sRGB texture. Only the instrument faces and
// the interior glimpses behind the glass use the backlit material.
function rig09ServiceSheet(T,daylight=window.CZRig09Climate.daylight){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),charts={};
  const ink='#132431',paper='#ece7d6',ochre='#ffb828',red='#c34329',cyan='#5fe3df';
  let state=51903;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  function text(str,x,y,size,col=paper,width=960,align='left'){
    c.font='900 '+size+'px Arial, sans-serif';c.textAlign=align;c.fillStyle=col;c.fillText(str,x,y,width);
  }
  function circle(x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function line(col,width,...pts){
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=col;c.stroke();
  }
  function chart(name,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint();c.restore();
    const l=(x+5)/2048,r=(x+w-5)/2048,b=1-(y+h-5)/2048,t=1-(y+5)/2048;
    charts[name]=[[l,b],[r,b],[r,t],[l,t]];
  }
  // Mimic board and pump traces. Small versions are legible by colour
  // and silhouette from the stairs, the large ones carry the fine print.
  for(let j=0;j<2;j++)chart(j?'telemetry':'flow',1024*j,0,1024,512,()=>{
    rect(0,0,1024,512,ink);rect(0,0,1024,76,'#225368');
    text(j?'09   /   WELL CONTROL':'09   /   SEPARATION',25,56,47);
    text('●  ONLINE',990,51,30,cyan,190,'right');
    for(let i=0;i<32;i++)rect(20+i*32,86,1,354,'#23444e');
    for(let i=0;i<12;i++)rect(20,86+i*32,984,1,'#23444e');
    if(j){
      for(let a=0;a<3;a++){
        const y=147+a*115,col=[cyan,ochre,'#b1ee8f'][a];
        const trace=Array.from({length:300},(_,i)=>[30+2.38*i,y+Math.sin(i*.057+a)*21+rand()*9-18*Math.cos(.3*i)*Math.sin(.043*i)]);
        line(col,4,...trace);
        text(['48.6   bar','126    °C','8.92   m³'][a],750,y+21,50,col,237);
      }
    }else{
      for(const [v,col] of [[123,cyan],[380,ochre]]){
        line(col,7,[38,v],[982,v]);for(let i=0;i<5;i++){
          const x=100+i*205;line(col,7,[x,v],[x,248]);
          rect(x-18,v-11,36,22,ink);line(col,4,[x-18,v-12],[x+18,v+12],[x+18,v-12],[x-18,v+12],[x-18,v-12]);
          rect(x-7,161+(v>200?161:0),14,14,paper);
        }
      }
      for(let i=0;i<5;i++){
        const x=100+i*205;
        c.beginPath();c.roundRect(x-66,203,132,99,39);c.fillStyle='#31657b';c.fill();
        c.strokeStyle=paper;c.lineWidth=4;c.stroke();
        text('V-0'+(i+1),x,265,36,paper,107,'center');
      }
    }
    rect(0,443,1024,69,'#203a44');
    for(let i=0;i<6;i++){circle(39+164*i,478,10,i===2?ochre:cyan);text('PT  0'+(i+1),60+164*i,488,29);}
  });
  // Projected control-room interiors. Sloping panes carry the reflected sky.
  for(let j=0;j<4;j++)chart('cabin'+j,512*j,512,512,512,()=>{
    const warm=j===0||j===3;
    const g=c.createLinearGradient(0,0,0,512);
    g.addColorStop(0,'#14212c');g.addColorStop(.46,warm?'#99643a':'#355362');g.addColorStop(1,'#122530');
    rect(0,0,512,512,g);
    for(let x=-200;x<800;x+=132)line('#24353d',10,[x,0],[x*.63+80,139]);
    for(const i of [0,1]){
      const x=45+i*238+j*13;
      rect(x,66,142,16,warm?'#ffdead':'#c0f2ff');
      rect(x-4,68,150,6,paper);
    }
    for(let i=0;i<7;i++){
      const x=80*i-20;
      rect(x,163,73,154,'#162733');rect(x+5,170,61,139,warm?'#513d35':'#193845');
      if((i+j)%3===0)for(let a=0;a<6;a++)rect(x+9,185+a*12,50,4,ink);
      else for(let a=0;a<4;a++)rect(x+12+a*10,202,6,7,a%3?cyan:ochre);
    }
    rect(0,336,512,176,ink);
    for(let i=0;i<3;i++){
      const x=173*i+rand()*24,y=270+rand()*50;
      rect(x,y,136,94,'#0c1922');rect(x+8,y+8,120,75,'#174459');
      for(let a=0;a<6;a++)rect(x+16,y+14+a*11,22+rand()*68,4,a===2?ochre:cyan);
      rect(x+58,y+90,20,47,'#0c1922');
    }
    rect(0,406,512,20,'#091923');
    for(const x of [102,397])rect(x+j*7,0,7,402,'#1a2830');
    line('#a2cfe01c',56,[155,0],[10,512]);
  });
  chart('gauge',0,1024,256,256,()=>{
    circle(128,128,123,ink);circle(128,128,114,paper);
    text('BAR',128,187,24,ink,116,'center');
    c.translate(128,128);c.rotate(-2.26);
    for(let i=0;i<=40;i++){
      rect(-2,-105,4,i%5?10:20,i>32?red:ink);
      if(i%10===0)text(''+i*4,0,-62,18,ink,43,'center');
      c.rotate(4.52/40);
    }
    c.rotate(-1.6);rect(-3,-90,6,116,red);circle(0,0,12,ink);
  });
  // Recessed plates, drainage comb and tie-down eye.
  chart('hatch',256,1024,512,512,()=>{
    rect(0,0,512,512,'#3a4649');rect(14,14,484,484,'#9ea6a1');rect(23,23,466,466,ink);
    rect(34,34,444,444,'#535e61');
    for(let j=0;j<10;j++)for(let i=0;i<10;i++){
      const x=i*42+64,y=j*42+65,s=(i+j)%2?1:-1;
      line('#707c7e',5,[x-10,y-10*s],[x+10,y+10*s]);
    }
    for(const s of [-1,1]){
      for(const t of [-1,1]){circle(256+195*s,256+195*t,14,ink);circle(256+195*s,256+195*t,9,'#adb5ac');}
      rect(194,231+155*s,124,50,ink);rect(207,249+155*s,98,12,'#b4b7ae');
    }
    rect(140,210,232,92,'#394447');text('ACCESS',256,277,55,paper,205,'center');
  });
  chart('drain',768,1024,1024,128,()=>{
    rect(0,0,1024,128,'#20282d');rect(12,13,1000,102,'#778082');
    for(let i=0;i<30;i++)rect(24+i*33,24,23,80,'#192127');
    rect(15,59,994,10,'#586266');
  });
  chart('socket',1792,1024,256,256,()=>{
    for(const [r,color] of [[122,ink],[113,'#888e8c'],[92,'#39464f'],[80,'#141e21']])circle(128,128,r,color);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;circle(128+102*Math.cos(a),128+102*Math.sin(a),7,ink);
      if(i%2===0)line('#92999a',19,[128,128],[128+84*Math.cos(a),128+84*Math.sin(a)]);
    }
    circle(128,128,26,'#777b7c');circle(128,128,13,ink);
  });
  chart('ident',768,1152,1024,128,()=>text('NSRU    309  671   5    /    22G1',24,101,98,paper,975));
  const notices=[['HAZARD AREA','HEARING PROTECTION',ochre,ink],['FIRE MAIN','R 09     /     HYDRANT',red,paper],
    ['PUMP  02','RETURN    /    HP',ink,paper],['FUEL','NO SMOKING',red,paper],
    ['KEEP CLEAR','OVERHEAD LIFT',ochre,ink],['SEA WATER','COOLING    /   SW', '#157475',paper],
    ['WELL  09','ROTARY DRIVE',ink,paper],['PIER  01','SUPPLY    /    5 T',ink,paper]];
  notices.forEach(([label,sub,bg,fg],i)=>chart('notice'+i,768+(i%4)*320,1280+128*Math.floor(i/4),320,128,()=>{
    rect(0,0,320,128,paper);rect(9,9,302,110,bg);text(label,160,70,51,fg,281,'center');text(sub,160,104,23,fg,266,'center');
  }));
  chart('hose',0,1280,256,256,()=>{
    rect(0,0,256,256,red);circle(111,109,79,paper);circle(111,109,60,red);
    circle(111,109,40,paper);circle(111,109,21,red);
    rect(171,109,19,97,paper);rect(161,197,40,20,paper);rect(162,201,6,25,paper);
  });
  for(const [i,id] of ['A','B'].entries())chart('letter'+id,i*512,1536,512,512,()=>{
    text(id,256,437,506,paper,431,'center');
  });
  chart('quay',1024,1536,1024,256,()=>{
    text('SUPPLY   01',512,211,213,paper,985,'center');
  });
  chart('stop',1024,1792,1024,256,()=>{
    text('KEEP   CLEAR',512,197,187,ochre,978,'center');
  });
  // Rubbed-away paint and hairline scratches on the service plates.
  for(let i=0;i<29000;i++)c.clearRect(rand()*2048,1024+rand()*1024,rand()**4*12+1,rand()*3);
  const map=new T.CanvasTexture(canvas);map.name='rig09-service';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const paint=new T.MeshStandardMaterial({name:'rig09-details',vertexColors:true,map,alphaTest:.45,roughness:.66});
  const night=1-daylight;
  const lit=paint.clone();lit.name='rig09-instruments';lit.emissiveMap=map;lit.emissive.setHex(0xffffff);lit.emissiveIntensity=.84+.44*night;
  const windowGlass=lit.clone();windowGlass.name='rig09-windows';windowGlass.roughness=.16;
  windowGlass.color.setHex(0x597586);windowGlass.emissiveIntensity=.32+night*.57;windowGlass.envMapIntensity=1.38;
  return {paint,lit,windowGlass,charts};
}

// Use the local grade for the cable runs and the stair lights. Keep the
// vertical equipment panels plumb, including on the two inclined galleries.
function rig09Bulkhead({w,k,n,len,p,shell,panel,nbay,spill}){
  if(len<2.75)return;
  const h=w.height,ramp=w.a[1]!==w.b[1],tall=h>6;
  const inner=w.inward?Math.sign(w.inward[0]*n[0]+w.inward[2]*n[2]):0;
  const bay=len/nbay;
  for(const s of [-1,1]){
    const nx=s*n[0],nz=s*n[2],inside=!inner||inner===s;
    const at=(u,y,d)=>p(u,y,s*(w.depth/2+d));
    const beam=(m,u,U,y,d,r,depth=r)=>shell.beam(m,at(u,y,d),at(U,y,d),r,depth);
    // Paired pipes, retained by dropped stirrups at the panel joints.
    const high=tall?4.78:2.66;
    for(const [i,m] of [inside?k.red:k.rust,k.steel,k.iron].entries()){
      beam(m,.06,len-.06,high-.133*i,.126,.086,.084);
    }
    for(let j=0;j<nbay;j++){
      const u=j*bay+.23;
      shell.beam(k.dark,at(u,high-.4,.18),at(u,high+.12,.18),.059);
      beam(k.steel,u-.046,u+.046,high-.14,.104,.21,.073);
    }
    if(!inside)continue;
    // A shielded run on the lower wall, with inset amber step lights.
    beam(k.iron,.02,len-.02,.914,.079,.12,.095);
    for(let j=0;j<nbay;j++){
      const mid=(j+.5)*bay;
      const face=(m,u,v,d,width,height,depth)=>{
        const a=at(mid+u,v,d);
        shell.beam(m,[a[0]-nz*width/2,a[1],a[2]+nx*width/2],
          [a[0]+nz*width/2,a[1],a[2]-nx*width/2],depth,height);
      };
      const label=(id,u,v,d,width,height)=>panel(id,...at(mid+u,v,d),width,height,nx,nz,shell);
      if(ramp||j%2===0){
        beam(k.dark,mid-.42,mid+.42,.66,.065,.057,.187);
        beam(ramp?k.amber:k.cool,mid-.35,mid+.35,.654,.099,.021,.068);
      }
      if(bay<2.45)continue;
      // A few panels are deliberately quiet to leave space between stations.
      if(ramp){
        const isCargo=w.floor==='cargo';
        if(j===1){
          face(isCargo?k.blue:k.rust,0,1.92,.061,1.39,1.34,.061);
          label(isCargo?'notice2':'letterB',0,1.42,.098,isCargo?1.25:.96,isCargo?.54:.98);
        }
        for(const a of [-.76,.76]){
          const u=mid+a;
          shell.beam(k.iron,at(u,1,.074),at(u,1,.232),.062);
        }
        beam(k.yellow,mid-bay/2,mid+bay/2,1.06,.231,.081);
        continue;
      }
      const index=(j+Math.floor(w.a[0]+w.a[2]))%5;
      if(index===0||index===3&&tall){
        // Meter panel, local disconnects and flexible conduit.
        face(k.iron,0,1.724,.078,1.85,1.25,.134);
        face(k.white,0,1.724,.15,1.78,1.185,.026);
        face(k.dark,-.18,1.816,.174,1.3,.756,.04);
        label(tall?'flow':'telemetry',-.18,1.51,.202,1.223,.615);
        for(let a=0;a<3;a++){
          face(k.dark,.652,1.467+.247*a,.191,.19,.19,.069);
          face([k.red,k.amber,k.cool][a],.652,1.467+.247*a,.232,.092,.092,.033);
        }
        for(let i=0;i<10;i++)face(k.iron,-.702+i*.116,1.281,.177,.07,.118,.051);
        for(const u of [-.65,-.49,.58]){
          shell.beam(k.iron,at(mid+u,2.34,.099),at(mid+u,high-.29,.099),.058);
        }
        face(k.dark,0,2.37,.121,1.93,.063,.251);
      }else if(index===1){
        // Fire box with recessed hose symbol and a lever latch.
        face(k.dark,0,1.556,.08,.89,1.14,.138);
        face(k.red,0,1.553,.151,.817,1.08,.065);
        label('hose',-.028,1.325,.187,.51,.51);
        face(k.steel,.324,1.545,.213,.052,.258,.073);
        label('notice1',0,2.15,.052,.635,.25);
        shell.beam(k.red,at(mid-.54,.38,.094),at(mid-.54,high,.094),.099);
      }else if(index===2&&len>5){
        label(tall?'notice0':'notice5',0,1.662,.044,1.18,.465);
      }
      if(j%2===1||nbay===1){
        const v=tall?3.83:2.91;
        face(k.dark,0,v,.138,1.823,.197,.262);
        face(tall?k.glow:k.cool,0,v-.025,.28,1.62,.1,.047);
        for(const u of [-.66,.66])face(k.iron,u,v,.305,.034,.192,.04);
        const [x,deck,z]=at(mid,0,1.31);
        spill.push({x,deck,z,radius:3.65,strength:.69});
      }
    }
  }
}

// All steelwork is static and batched. Floor details are flush with the
// walkable surface. Hardware shares the collision of its host equipment.
function rig09DeckDetails({T,layout,draw,lids,k,cube,pipe,pad,panel,quad,lampSites,spill}){
  const {beam,polygon}=draw,side=[-1,1],tau=2*Math.PI;
  const mark=(id,x,y,z,w,d=w,turn=0)=>{
    const points=quad(x,y+.006,z,w,d);
    polygon(k.service.paint,points.map((_,i)=>points[(i+turn)%4]),[0,1,0],1,k.service.charts[id]);
  };
  function light(x,y,z,deck,power,radius=5,color=0xffd29a){
    lampSites.push({x,y,z,power,color});spill.push({x,z,deck,radius,strength:.84});
  }
  function ring(x,y,z,r,t,m,n=24){
    const path=i=>[x+r*Math.cos(tau*i/n),y,z+r*Math.sin(tau*i/n)];
    for(let i=0;i<n;i++)beam(m,path(i),path(i+1),t,.012);
  }
  function rope(x,y,z,r,nx,nz){
    // Four reflective bands interrupt the orange rubber of each life ring.
    const at=a=>[x+nz*r*Math.cos(a),y+r*Math.sin(a),z-nx*r*Math.cos(a)];
    for(let j=0;j<24;j++)beam(j%6<2?k.white:k.orange,at(j*tau/24),at((j+1)*tau/24),.092,.099);
    cube(k.iron,x-nx*.09,y-.18,z-nz*.09,nx?.135:.48,.36,nx?.48:.135);
    for(const a of [-.26,.26])cube(k.iron,x+a*nz,y-.23,z-a*nx,.059,.154,.065);
  }
  // Helideck perforations, landing-light bezels and tie-downs.
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=45+6.45*Math.cos(a),z=13.1+6.45*Math.sin(a);
    pipe(k.iron,[x,10,z],[x,10.022,z],.194,12);
    const b=a+tau/24;
    for(const r of [3.19,5.48])mark('socket',45+r*Math.cos(b),10,13.1+r*Math.sin(b),.326);
    spill.push({x,z,deck:10,radius:1.13,strength:.82});
  }
  for(const s of side){
    for(const a of [0,1,2])mark('drain',45+s*5.14,10,18.7+a*1.84,.21,1.78,1);
    mark('drain',55.5+s*1.44,10,14,2.65,.28);
  }
  mark('hatch',52.35,10,16.47,1.13);
  mark('stop',55.5,10,15.32,2.85,.69);
  // The four control tower doors face out from the same tapered cab.
  for(const [nx,nz] of [[-1,0],[0,1],[0,-1],[1,0]]){
    const at=(u,y,r)=>[55.5+nx*r+nz*u,y,10.8+nz*r-nx*u];
    const bar=(m,u,U,y,r,d,h)=>beam(m,at(u,y,r),at(U,y,r),d,h);
    bar(k.iron,-2.73,2.73,10.44,2.75,.14,.15);
    bar(k.stripe,-1.64,-.28,10.385,2.85,.094,.09);
    bar(k.iron,-1.81,-.09,12.71,2.91,.44,.13);
    bar(k.cool,-1.66,-.27,12.63,3.06,.098,.055);
    for(const u of [-1.28,-.64])beam(k.steel,at(u,11.59,2.895),at(u,12.28,2.895),.055);
    for(const y of [11.59,12.28])bar(k.steel,-1.3,-.62,y,2.895,.046,.067);
    for(const y of [10.7,11.28,12.19])bar(k.steel,-1.59,-1.49,y,2.874,.06,.16);
    bar(k.dark,-.596,-.42,11.25,2.866,.067,.36);
    bar(k.steel,-.74,-.49,11.31,2.936,.083,.057);
    for(const u of [2.094,2.323]){
      pipe(u<2.2?k.red:k.steel,at(u,10.35,2.83),at(u,14.32,2.83),.076);
      for(const y of [10.59,11.41,12.67,14.12])pipe(k.iron,at(u,y,2.83),at(u,y+.091,2.83),.107);
    }
    bar(k.dark,.172,1.187,10.974,2.765,.083,.44);
    panel('notice3',...at(.68,10.78,2.818),.96,.38,nx,nz);
    for(const u of [-2.4,2.4]){
      beam(k.iron,at(u,13.491,2.73),at(u,14.35,3.297),.101);
      bar(k.amber,u-.09,u+.09,14.41,3.391,.064,.092);
    }
    if(nx<0||nz>0)light(...at(-.96,12.39,3.52),10,.58,3.46,0xb6e9ff);
  }
  // Radar reflector, radomes and strip aerials above the control tower.
  for(const [x,z] of [[53.12,8.7],[57.72,12.88]]){
    pipe(k.iron,[x,17.47,z],[x,17.91,z],.274);
    const dome=new T.SphereGeometry(.499,16,10),part=new T.Mesh(dome,k.white);
    part.position.set(x,18.057,z);draw.model(part);dome.dispose();
    pipe(k.iron,[x,17.928,z],[x,18.014,z],.511,16);
  }
  beam(k.white,[52.11,20.56,10],[55.87,20.56,10],.283,.285);
  for(const x of [53.32,54.68])beam(k.steel,[54,19.9,10],[x,20.53,10],.073);

  // Derrick. A/B level identification stays above the fighting volume.
  for(const s of side){
    cube(k.iron,20,9.74,30+s*3.63,3.58,1.65,.18);
    cube(k.steel,20,11.37,30+s*3.63,3.85,.094,.38);
    panel('sectorA',20,9.76,30+s*3.73,1.62,1.62,0,s);
    for(const dx of [-1.31,1.31]){
      cube(k.stripe,20+dx,9.83,30+s*3.63,.733,.244,.193);
      for(let j=0;j<6;j++)cube(k.dark,20+dx,10.17+j*.17,30+s*3.63,.67,.074,.218);
    }
    for(const t of side){
      const x=20+t*3.684,z=30+s*3.693;
      cube(k.dark,x,10.81,z,1.27,.527,.443);
      for(const dx of [-.27,.27])cube(k.glow,x+dx,10.839,z+s*.236,.469,.323,.072);
      cube(k.cool,x,10.769,z,.931,.062,.29);
      cube(k.stripe,x,10.39,z,.469,.354,.49);
      light(x,10.18,z+.88*s,6,2.52,6.4,s===1?0xffd090:0xb2e7ff);
      const u=20+t*4,v=30+s*4;
      cube(k.stripe,u,7.449,v,.769,.259,.769);
      for(const a of side)for(const b of side)
        pipe(k.steel,[u+a*.429,6.24,v+b*.429],[u+a*.429,6.33,v+b*.429],.06,6);
    }
    for(let i=0;i<3;i++){
      const x=20+s*(.94+.2*i);
      pipe(i===1?k.red:k.steel,[x,9.11,30],[x,20.912,30],.078);
      for(const y of [11.3,16.65,20.8])cube(k.iron,x,y,30,.236,.153,.213);
    }
    beam(k.iron,[20+s*.89,9.192,30],[20+s*1.487,9.192,30],.233);
    beam(k.iron,[20+s*.89,20.92,30],[20+s*1.487,20.92,30],.248);
    // Floodlight and cable tray above the service platform.
    for(const y of [21.116,35.07]){
      const r=y>30?2.52:3.57;
      cube(k.glow,20,y-.157,30+s*r,3.69,.064,.126);
      for(const j of side)cube(k.amber,20+j*r,y+.58,30+s*r,.154,.255,.149);
    }
  }
  ring(20,9.024,30,2.09,.159,k.yellow,40);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    cube(k.steel,20+1.886*Math.cos(a),9,30+1.886*Math.sin(a),.117,.057,.117);
  }
  for(const [x,z] of [[14.5,42],[31.73,45],[29.5,31.37],[21.39,48.89],[66.09,30.78],[82.86,25.26],[89.75,39.98]])mark('hatch',x,6,z,1.09);
  for(const z of [25.57,49.71])for(let x=11.01;x<35;x+=2.5)mark('socket',x,6,z,.301);
  for(const [x,z] of [[20,38.13],[27.8,36.84],[23,67.77]]){
    const y=x===23?.5:6;
    mark('stop',x===27.8?26.68:x,y,z,2.32,.536);
    for(const s of side){
      pad(k.stripe,x+s*2.33,y+.008,z-2.23,.278,2.748);
      mark('drain',x+s*1.01,y,z-3.78,1.94,.243);
    }
  }
  // The west work lamp cantilevers from the service side of the toe board.
  pipe(k.iron,[25.82,-.1,63.86],[25.82,4.56,63.86],.083);
  beam(k.iron,[25.82,3.33,63.86],[25.82,4.52,64.98],.102);
  beam(k.iron,[25.82,4.52,63.86],[25.82,4.52,65.64],.121);
  cube(k.dark,25.82,4.24,65.44,1.331,.25,.486);
  cube(k.glow,25.82,4.186,65.44,1.142,.084,.365);
  light(25.82,3.95,65.44,.5,2.86,5.81);
  // Twin cable trays carried on the bridge portals. The crossing, hatch and
  // both end apertures stay open, including the 40 m line through the centre.
  for(const s of side){
    const z=40.5+s*3.568;
    for(const [i,m] of [k.rust,k.steel,k.blue].entries()){
      const v=z+i*.219*s;
      pipe(m,[36,9.518,v],[64,9.518,v],.091,10);
      for(let j=0;j<8;j++){
        const x=36.61+j*3.5;
        pipe(k.dark,[x,9.518,v],[x+.093,9.518,v],.117,10);
      }
    }
    for(let i=0;i<=8;i++){
      const x=36+3.5*i;
      cube(k.iron,x,9.33,z+s*.218,.11,.097,.91);
      for(const a of [-.181,.615])cube(k.iron,x,9.34,z+s*a,.065,.61,.066);
      if(i===0||i===8)continue;
      if(s<0)continue;
      cube(k.iron,x,9.59,40.53,.499,.39,9.12);
      cube(k.steel,x,9.54,40.53,.552,.059,9.16);
      for(const sideZ of [36.095,44.905]){
        const t=sideZ<40?1:-1;
        cube(k.iron,x,9.154,sideZ,.68,.726,.142);
        cube(k.stripe,x,9.245,sideZ+.083*t,.514,.42,.041);
        beam(k.iron,[x,9.06,sideZ],[x,9.746,sideZ+1.03*t],.13,.157);
      }
      cube(k.dark,x,9.422,40.54,.347,.111,3.46);
      for(const dx of [-.073,.073])cube(k.cool,x+dx,9.387,40.54,.067,.049,3.287);
      spill.push({x,z:40.54,deck:6,radius:3.78,strength:.74});
    }
    for(let i=0;i<20;i++)pad(k.yellow,37.39+1.322*i,6.013,40.21+s*1.096,.712,.083);
  }
  // Supply pier. A grated trench drains each side of the handling zone.
  mark('quay',50,-4,88.61,5.03,1.18);
  for(const s of side){
    for(let j=0;j<4;j++)mark('drain',50+s*4.429,-4,85.84+j*2.427,.277,2.37,1);
    for(let i=0;i<7;i++){
      const z=85.397+i*1.34;
      pad(k.yellow,50+s*3.387,-3.991,z,.122,.734);
      mark('socket',50+s*5.186,-4,z,.339);
    }
    for(let i=0;i<6;i++)pad(k.stripe,50+s*(6.42+i*.977),-3.989,94.492,.97,.296);
    const x=50+s*7.4;
    cube(k.iron,x,.798,80.239,8.62,.183,.543);
    for(const u of [-2.99,0,2.99]){
      cube(k.dark,x+u,.497,80.324,1.782,.328,.482);
      cube(k.glow,x+u,.452,80.39,1.53,.074,.282);
      cube(k.cool,x+u,.55,80.573,1.41,.103,.053);
    }
    light(x-s*2.69,.152,81.542,-4,1.23,5.61,0xbde2ff);
    for(const a of side){
      const X=x+a*3.944;
      pipe(k.red,[X,-4,80.09],[X,.74,80.09],.087);
      for(let j=0;j<4;j++)pipe(k.steel,[X,-3.58+j,80.09],[X,-3.45+j,80.09],.122);
    }
    for(const u of [-2.4,0,2.4]){
      for(const t of side)cube(k.steel,x+u+t*.809,1.27,78.071,.068,1.087,.107);
      cube(k.iron,x+u,2.52,75.9,1.64,.21,1.63);
      pipe(k.black,[x+u,2.734,75.9],[x+u,2.77,75.9],.74,16);
      for(let i=0;i<9;i++)cube(k.steel,x+u,2.778,75.9+(i-4)*.151,1.41,.058,.056);
    }
  }
  mark('hatch',41,-4,89.9,1.32);mark('hatch',58,-4,88.051,1.32);
  for(const [x,y,z,nx,nz] of [[42,-3.245,95.87,0,-1],[60,-3.245,95.87,0,-1],[39.1,-3.245,80.15,0,1],
    [8.141,6.761,41,1,0],[8.141,6.761,29,1,0],[25.3,1.235,69.84,0,-1],[75.79,6.741,12.156,0,1],
    [38.143,10.751,15.607,1,0]])rope(x,y,z,.346,nx,nz);
  rig09HallDetails({layout,k,draw,lids,cube,pipe,pad,mark,panel,light,spill});
}

// The raised north walk at B carries the control bus. Its two readouts
// hang flush against the wall and leave both the stairs and gantry clear.
function rig09HallDetails({layout,k,draw,lids,cube,pipe,pad,mark,panel,light,spill}){
  const {beam}=draw;
  for(const x of [67.52,75.87,82.85,89.42]){
    cube(k.iron,x,10.02,18.35,3.36,1.94,.168);
    cube(k.black,x,10.15,18.446,3.22,1.675,.04);
    panel(x<72||x>80&&x<85?'flow':'telemetry',x,10.204,18.478,3.09,1.55,0,1);
    cube(k.yellow,x,12.014,18.49,3.58,.082,.394);
    for(const dx of [-1.55,1.55])cube(k.steel,x+dx,9.48,18.411,.066,.553,.112);
  }
  for(const y of [9.014,9.274])cube(k.yellow,76.441,y,21.282,23.283,.077,.098);
  for(let i=0;i<10;i++){
    const x=66.01+2.27*i;
    cube(k.iron,x,8.964,21.306,.067,.41,.093);
    if(i%2){
      cube(k.dark,x,8.74,20.995,1.968,.164,.361);
      cube(k.cool,x,8.706,21.049,1.814,.052,.173);
      spill.push({x,deck:6,z:21.04,radius:3.84,strength:.91});
    }
  }
  for(const x of [65,91]){
    for(let i=0;i<5;i++){
      const z=20+5.54*i;
      cube(k.iron,x,12.65,z,.252,1.755,.214);
      beam(k.iron,[x,12.93,z],[x+(x<70?1:-1)*2.14,14.389,z],.163);
    }
  }
  // Mark each separator's maintenance radius on the actual long axis.
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind==='separator'||kind==='pump'){
      for(const a of [-1,1])for(const b of [-1,1]){
        const X=x+a*(w/2+.119),Z=z+b*(d/2+.119);
        pad(k.yellow,X-.285*a,y+.013,Z,.63,.072);
        pad(k.yellow,X,y+.012,Z-.284*b,.072,.629);
      }
    }
    if(kind==='pump'){
      mark('drain',x,y,z+(z>65?-1.42:1.42),2.414,.272);
      const X=x+1.07;
      for(const s of [-1,1]){
        cube(k.dark,X,2.883,z+.136*s,.734,.309,.099);
        panel('notice2',X,2.907,z+.193*s,.672,.262,0,s);
      }
      for(const a of [2.29,2.769,3.249])pipe(k.steel,[X,a,z],[X,a+.091,z],.147);
    }
    if(kind==='container'){
      const along=w>d;
      for(const s of [-1,1]){
        const u=along?0:s,v=along?s:0;
        panel('ident',x+u*(w/2+.024),y+2.213,z+v*(d/2+.024),2.367,.266,u,v);
        for(const t of [-1,1]){
          const X=x+s*(w/2-.056),Z=z+t*(d/2-.056);
          for(const Y of [y+.027,y+2.391])cube(k.steel,X,Y,Z,.161,.168,.161);
          for(let j=0;j<3;j++){
            const a=along?X+.079*s:X,b=along?Z:Z+.079*t;
            cube(k.steel,a,y+.335+.901*j,b,along?.076:.33,.113,along?.33:.076);
          }
        }
        const pos=(o,y0,r)=>[x+v*(w/2+r)+u*o,y+y0,z+u*(d/2+r)+v*o];
        panel('notice4',...pos(.573,1.34,.017),.431,.176,v,u);
        for(const a of [-.54,.54]){
          beam(k.steel,pos(a-.267,.894,.062),pos(a+.276,.894,.062),.066);
          beam(k.dark,pos(a,.804,.049),pos(a,.978,.049),.091);
        }
      }
    }
  }
  for(const [x,z,dx] of [[40,67,1],[57,61,1],[73,62,1],[42,48,0],[58,48,0],[54,43,1]]){
    mark('hatch',x,.5,z,.896);
    for(let i=0;i<5;i++)pad(k.yellow,x+dx*(i-2)*1.38,.512,z+(1-dx)*(i-2)*1.38+dx*.781,
      dx?.728:.07,dx?.07:.728);
  }
  // Drop brackets, branch runs and valve wheels overhead. Supported from
  // the existing roofs, so they lift with the roof in the map inspector.
  for(const [x0,x1,z,v] of [[34.2,63.8,68.94,3.77],[64.2,85.8,68.94,3.77],[39.2,60.8,37.27,3.77],
    [64.3,91.7,44.34,11.024],[64.3,91.7,31.5,11.097]]){
    const top=v>8?14.49:4.79;
    for(const [j,m] of [k.blue,k.red,k.white].entries()){
      const u=z-.319*j;
      lids.beam(m,[x0,v,u],[x1,v,u],.203,.222);
      for(let x=x0+.64;x<x1-.3;x+=4.13)lids.beam(k.dark,[x,v,u],[x+.113,v,u],.245,.266);
    }
    for(let x=x0+1.31;x<x1;x+=4.13){
      lids.beam(k.iron,[x,v-.183,z-1],[x,v-.183,z+.292],.082,.096);
      for(const u of [z-.944,z+.221])lids.beam(k.steel,[x,v-.17,u],[x,top,u],.064);
    }
  }
  // Cool inspection fixtures in the pipe gallery and beneath the bridge.
  for(const [x,z] of [[38,64.44],[47,66.68],[55.71,65.68],[68.53,61.47],[79.65,65.35],[49.931,42.61],[58.43,52.62],[42.245,53.63]]){
    for(const s of [-1,1])lids.beam(k.iron,[x+s*.964,3.503,z],[x+s*.964,4.8,z],.046);
    lids.beam(k.dark,[x-1.11,3.483,z],[x+1.11,3.483,z],.393,.132);
    for(const d of [-.084,.084])lids.beam(k.cool,[x-1.033,3.391,z+d],[x+1.033,3.391,z+d],.094,.062);
    light(x,3.26,z,.5,1.49,4.72,0xb4e8ff);
  }
}

// A supply vessel holding off the west side, well outside the play envelope.
// The deep waterline lets the existing swells hide and reveal its boot stripe.
function rig09SupplyVessel({draw,k,cube,pipe,panel}){
  const x=-48,z=77,{beam,polygon}=draw;
  const stations=[[-21,.14,1.23],[-17,4.21,.78],[-11,5.44,0],[8,5.44,0],[17,5.26,0],[19,4.88,0]];
  for(const s of [-1,1]){
    for(let i=1;i<stations.length;i++){
      const p=([u,r,b],h,f)=>[x+r*s*f,h+b,z+u];
      const a=stations[i-1],b=stations[i];
      for(const [m,lo,hi,f,F] of [[k.rust,-10,-5.19,.74,.94],[k.black,-5.19,-4.81,.94,.96],
        [k.blue,-4.81,-2.26,.96,1],[k.white,-2.26,-1.96,1,1],[k.iron,-1.96,-1.61,1,1]]){
        polygon(m,[p(a,lo,f),p(b,lo,f),p(b,hi,F),p(a,hi,F)],[s,0,0]);
      }
      polygon(k.iron,[p(a,-1.61,0),p(b,-1.61,0),p(b,-1.61,1),p(a,-1.61,1)],[0,1,0]);
      beam(k.yellow,p(a,-.631,1),p(b,-.631,1),.078);
      beam(k.yellow,p(a,-1.61,1),p(a,-.631,1),.078);
    }
    for(let j=-5;j<18;j+=3){
      cube(k.iron,x+5.39*s,-5.12,z+j,.338,3.39,.428);
      beam(k.yellow,[x+5.38*s,-1.71,z+j],[x+5.38*s,-.631,z+j],.09);
    }
    for(const t of [-.5,5.8,12.1]){
      cube(t===5.8?k.rust:k.blue,x+s*2,-1.61,z+t,2.36,2.56,6);
      for(let j=0;j<10;j++)cube(k.iron,x+s*3.182,-1.61,z+t-2.76+j*.609,.063,2.56,.085);
    }
    for(const t of [-11,-8,-5])cube(k.glass,x+s*4.185,.196,z+t,.112,1.22,1.71);
    for(let j=0;j<6;j++)panel('cabin'+j%4,x+s*4.707,3.54,z-13.91+1.529*j,1.356,1.625,s,0);
    cube(k.dark,x+s*3.65,-1.61,z-3,1.13,7.78,1.339);
    cube(k.rust,x+s*3.65,5.223,z-3,1.18,.477,1.389);
    cube(k.glow,x+s*4.68,5.314,z-13.93,.14,.31,.72);
  }
  cube(k.blue,x,-8.91,z+18.91,9.619,7.28,.194);
  cube(k.white,x,-1.61,z-9.14,8.337,4.74,10.625);
  cube(k.white,x,3.128,z-10.12,9.371,2.34,9.56);
  cube(k.iron,x,5.453,z-10.12,9.73,.327,9.83);
  for(const s of [-1,1])for(let j=-2;j<=2;j++)cube(k.glass,x+j*1.69,3.54,z-10.12+s*4.783,1.44,1.625,.075);
  pipe(k.white,[x,5.59,z-11],[x,13.241,z-11],.128);
  for(const h of [7.14,9.73,11.55]){
    cube(k.white,x,h,z-11,4.08,.159,.218);
    for(const t of [-2,2])cube(k.iron,x+t,h,z-11,.079,1.253,.079);
  }
  cube(k.amber,x,13.235,z-11,.246,.255,.246);
}

// Tapered fabric sleeve with rings bending along the same gust direction
// as the rain. Position changes are confined to this single small mesh.
function rig09Windsock({T,k,draw,pipe},root){
  const base=[59.885,15.06,22.534];
  pipe(k.iron,[base[0],9.6,base[2]],base,.062);
  pipe(k.amber,base,[base[0],15.3,base[2]],.093);
  const geo=new T.BufferGeometry(),indices=[],colors=[],sections=10,around=12;
  const positions=new T.BufferAttribute(new Float32Array(sections*2*around*3),3);
  for(let i=0;i<sections;i++){
    const c=new T.Color((i>>1)%2?0xffeedc:0xff4115);
    for(let j=0;j<around;j++){
      const a=2*(i*around+j),b=2*(i*around+(j+1)%around);
      indices.push(a,b,a+1,b,b+1,a+1);
      colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
    }
  }
  geo.setAttribute('position',positions);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const material=new T.MeshStandardMaterial({name:'rig09-windsock',vertexColors:true,side:T.DoubleSide,roughness:.85});
  const mesh=new T.Mesh(geo,material);
  mesh.name=material.name;mesh.position.set(...base);mesh.receiveShadow=true;root.add(mesh);
  const storm=window.CZRig09Climate.weather==='rainstorm',still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  geo.boundingSphere=new T.Sphere(new T.Vector3(),3.9);
  let time=0;
  function update(dt){
    if(still&&dt>0)return;
    time+=dt;
    const a=Math.atan2(-1.8+.67*Math.cos(time*.21),5.4+1.45*Math.sin(time*.32));
    const cos=Math.cos(a),sin=Math.sin(a);
    for(let i=0;i<=sections;i++){
      const t=i/sections,l=.37+t*2.529,r=.343-.193*t;
      const bend=t*t*.16*Math.sin(time*3.8-6*t);
      const fall=(storm?.25:.68)*t*t+t*.1*Math.sin(time*6-7*t);
      for(let j=0;j<around;j++){
        const angle=Math.PI*2*j/around,d=bend+r*Math.sin(angle);
        const x=cos*l-sin*d,y=-.514-fall+r*Math.cos(angle),z=sin*l+cos*d;
        if(i>0)positions.setXYZ(2*((i-1)*around+j)+1,x,y,z);
        if(i<sections)positions.setXYZ(2*(i*around+j),x,y,z);
      }
    }
    positions.needsUpdate=true;geo.computeVertexNormals();
  }
  for(const y of [-.179,-.853])draw.beam(k.black,[59.885,14.546,22.534],[60.25,base[1]+y,22.443],.029);
  update(0);
  return update;
}

export { rig09Bulkhead, rig09DeckDetails, rig09ServiceSheet, rig09SupplyVessel, rig09Windsock };
