// Exterior light boxes, heat recovery grilles and the insulated observation
// strip. These are opaque sealed units against the existing site walls.
export function facadeAtlas(T,{face}){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d'),uv={};
  const white='#f1fcff',ink='#112534';
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const type=(col,s,x,y,h,w)=>{
    c.font='900 '+h+'px Arial, sans-serif';
    c.fillStyle=col;c.fillText(s,x,y,w);
  };
  let seed=608;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function plate(id,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    paint();
    for(let i=0;i<w*h/100;i++)fill(i%3?'#e7ffff1c':'#151e2e24',rand()*w,rand()*h,1+rand()*2,1+rand()*6);
    c.restore();
    const a=(x+3)/2048,b=(x+w-3)/2048,t=1-(y+3)/1024,d=1-(y+h-3)/1024;
    uv[id]=[[a,d],[b,d],[b,t],[a,t]];
  }
  for(const [i,id] of ['A','B'].entries()){
    const warm=i===1,stripe=warm?'#ff752d':'#28c5e8',tint=warm?'#cc401b':'#036894';
    plate(id,512*i,0,512,640,()=>{
      fill(ink,0,0,512,640);fill(tint,12,12,488,543);
      fill(stripe,12,12,488,14);
      type(white,'AURORA     /     78°17′ N',47,80,36,420);
      fill('#ffffff75',48,101,416,3);
      type(white,id,64,505,518,387);
      fill(tint,232,119,10,400);
      type(white,warm?'GEOTHERMAL':'CRYOGENICS',46,615,48,413);
      for(const x of [28,484])for(const y of [42,534])fill(ink,x-4,y-4,8,8);
    });
    plate('glass'+i,1024,320*i,1024,320,()=>{
      const g=c.createLinearGradient(0,0,0,320);
      const cols=warm?['#b68352','#fff6c7','#e7a455','#815339','#372c30']:
        ['#436687','#d9ffff','#73ccec','#3674a5','#132f47'];
      cols.forEach((col,j)=>g.addColorStop([0,.18,.43,.71,1][j],col));
      fill(g,0,0,1024,320);
      for(let y=80;y<320;y+=18)fill('#14233538',0,y,1024,3);
      for(let x=0;x<1024;){
        const y=188+rand()*110,w=rand()*102;
        fill('#09223985',x,y,w,320-y);x+=w+5;
      }
      for(let j=0;j<4;j++){
        const x=256*j;
        fill('#ffffffac',x+46,49,164,13);
        fill('#06162368',x+23,0,13,320);
        if(j===1||j===3){
          c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+73,100+86*rand(),x+180,115,x+241,0);
          c.lineWidth=5;c.strokeStyle='#1c36424f';c.stroke();
        }
        if(j===i)fill('#0724376c',x,0,256,320);
        fill(ink,x-5,0,12,320);
      }
      for(let j=0;j<1200;j++)fill('#ffffff23',rand()*1024,300-rand()**2*77,rand()*9,rand()*94);
    });
    plate('supply'+i,1024*i,640,1024,256,()=>{
      fill(ink,0,0,1024,256);fill(tint,6,6,1012,244);
      fill(white,17,17,220,222);
      c.fillStyle=tint;c.beginPath();
      for(const p of [[24,193],[109,65],[144,110],[167,76],[231,193],[188,193],[163,151],[145,168],[110,125],[64,193]])c.lineTo(...p);
      c.fill();
      type(white,'AURORA',271,147,149,699);
      fill(stripe,276,169,704,6);
      type(white,warm?'POLAR TRANSIT    /    E–12':'COLD CHAIN    /    E–07',275,224,42,692);
    });
  }
  plate('freight',0,896,512,128,()=>{
    fill('#fafae7',0,0,512,128);fill('#ffc333',0,0,142,128);
    type(ink,'↑↑',20,98,94,103);type(ink,'KEEP FROZEN',161,55,48,331);
    for(let i=0;i<55;i++)fill(ink,163+i*6,71,1+(i*37%4),35);
  });
  plate('serial',512,896,512,128,()=>{
    fill(ink,0,0,512,128);type(white,'AURU   361 084',16,96,89,475);
  });
  plate('span',1024,896,1024,128,()=>{
    fill(ink,0,0,1024,128);
    type(white,'A U R O R A',42,106,112,533);
    fill('#5acdf7',633,22,6,84);
    type(white,'78°17′ N',694,97,87,286);
  });
  const map=new T.CanvasTexture(sheet);
  map.name='aurora-facade';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const sign=new T.MeshStandardMaterial({name:'aurora-lightboxes',map,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:.86,roughness:.48,vertexColors:true});
  return (id,points,n,shade=1)=>face(sign,points,n,shade,uv[id]);
}

export function exteriorBay(beam,k,print,at,n,width,top,lab,index,marker){
  const tint=lab?k.ice:k.orange,lamp=lab?k.glow:k.warm;
  const r=width*.5-.23;
  const p=(x,y,d)=>at(x+width*.5,y,d);
  const bar=(mat,y,d,a,b,depth,h)=>beam(mat,p(a,y,d),p(b,y,d),depth,h);
  const image=(id,x,y,w,h,d,shade)=>print(id,[p(x,y,d),p(x+w,y,d),p(x+w,y+h,d),p(x,y+h,d)],n,shade);
  // Rolled roof nosing and the narrow reveal under the rain screen.
  bar(k.dark,top-.37,.09,-width*.5,width*.5,.102,.06);
  bar(k.steel,top-.4,.204,-width*.5,width*.5,.027,.028);
  bar(k.trim,.5,.04,-r,r,.04,.135);
  for(const y of [.415,.59])bar(k.hull,y,.086,-r,r,.014,.017);
  if(marker){
    const stair=!lab&&n[2]>0,w=stair?1.34:Math.min(r*1.64,1.87),h=w*1.25;
    const u=stair?-.38:0,y=3.65-h*.5;
    bar(k.dark,y,.072,u-w*.53,u+w*.53,.077,h*.526);
    image(lab?'A':'B',u-w/2,y-h/2,w,h,.158);
    bar(lamp,3.70,.15,u-w*.46,u+w*.46,.042,.021);
    bar(k.snow,3.775,.103,u-w*.56,u+w*.56,.15,.038);
  }else{
    // Captive, weather-sealed upper panes with a snow-catching mullion.
    bar(k.trim,3.2,.051,-r,r,.061,.525);
    const flip=index%2===1;
    image(lab?'glass0':'glass1',(flip?1:-1)*(r-.051),2.75,(flip?-1:1)*(2*r-.102),.89,.118,index%3===0?.65:1);
    for(const u of [-r*.5,0,r*.5])beam(k.dark,p(u,2.71,.14),p(u,3.68,.14),.026);
    bar(k.steel,2.69,.07,-r-.05,r+.05,.108,.043);
    bar(k.snow,2.741,.09,-r*.95,r*.84,.11,.027);
    if(index%2===0){
      const w=r*.79;
      bar(k.dark,1.75,.04,-w,w,.045,.517);
      for(let j=0;j<7;j++)bar(k.hull,1.36+.131*j,.102,-w+.05,w-.05,.05,.036);
      beam(k.steel,p(0,1.21,.16),p(0,2.29,.16),.029);
    }else{
      for(const u of [-.68,.58])beam(k.hull,p(r*u,.62,.044),p(r*u,2.6,.044),.034);
      image('freight',-r*.4,1.82,r*.78,r*.19,.047,.75);
    }
  }
  // Painted spandrel and fasteners in each upright.
  for(const s of [-1,1]){
    const u=s*(r+.09);
    for(const y of [1.26,3.66,top-.74])bar(k.hull,y,.149,u-.091,u+.091,.037,.103);
    bar(tint,4.33,.164,u-.072,u+.072,.029,.26);
  }
}

// Reflectors on the truss line, insulated headers and a paired utility
// run held in saddles on the soffit. Keep the glass and both exits clear.
export function skybridgeExterior(k,{box,beam},fixtures){
  const {steel,dark,hull,glow,orange,ice,amber,fieldSign}=k;
  for(const s of [-1,1]){
    const z=35+2*s,at=(x,y,d=0)=>[x,y,z+s*d];
    const bar=(mat,a,b,y,d,r,h)=>beam(mat,at(a,y,d),at(b,y,d),r,h);
    bar(dark,36,64,4.17,-.042,.063,.177);
    bar(steel,36,64,4.05,.043,.04,.033);
    bar(hull,36,64,7.65,-.069,.064,.198);
    bar(steel,36,64,7.89,.024,.026,.042);
    for(let x=37;x<64;x+=2){
      bar(x<50?ice:orange,x-.94,x+.94,4.215,.027,.024,.052);
      bar(x%4===1?glow:steel,x-.47,x+.47,4.37,.028,.023,.024);
      bar(steel,x-.93,x+.93,7.63,.004,.013,.025);
      if(x%4===3)continue;
      const u=x+1;
      bar(dark,u-.12,u+.12,4.23,.034,.048,.19);
      bar(amber,u-.066,u+.066,4.24,.091,.017,.052);
      fixtures.light(...at(u,4.24,.132),0xff7931,0,.74);
      bar(dark,u-.14,u+.14,7.64,.04,.058,.218);
      bar(glow,u-.067,u+.067,7.62,.104,.024,.083);
      if(u!==50)fixtures.light(...at(u,7.62,.144),0x7accff,0,.42);
    }
    bar(dark,47.46,52.54,7.666,.086,.105,.354);
    const q=(a,b)=>at(50+a*s,7.666+b,.199);
    fieldSign('span',[q(-2.46,-.3),q(2.46,-.3),q(2.46,.3),q(-2.46,.3)],[0,0,s]);
    for(const dz of [.9,1.22]){
      const point=x=>[x,3.938,35+dz*s];
      beam(dz===.9?k.copper:hull,point(36),point(64),.093,.093,10);
      for(let x=38;x<64;x+=4)beam(steel,point(x-.079),point(x+.079),.126,.126,8);
    }
    for(const x of [40,60]){
      const pz=35+s*1.37;
      box(k.hull,x-.412,.788,pz-.377,x+.412,1.087,pz+.377);
      box(dark,x-.29,1.75,pz+s*.338-.035,x+.29,2.43,pz+s*.338+.035);
      box(x<50?ice:orange,x-.207,1.81,pz+s*.38-.02,x+.207,2.36,pz+s*.38+.02);
      box(glow,x-.155,2.209,pz+s*.414-.014,x+.155,2.271,pz+s*.414+.014);
      for(const dx of [-.31,.31])beam(steel,[x+dx,1.11,pz+s*.355],[x+dx,3.76,pz+s*.355],.037);
    }
  }
}

export function freightDetails({x,y,z,w,h,d},k,{beam,box}){
  const along=w>d;
  for(const s of [-1,1]){
    const n=along?[0,0,s]:[s,0,0];
    const p=(u,v,f=0)=>along?[x+s*u,y+v,z+s*(d/2+f)]:[x+s*(w/2+f),y+v,z-s*u];
    const plate=(id,u,v,W,H,shade)=>{
      const pt=(a,b)=>p(u+a,v+b,.036);
      k.fieldSign(id,[pt(0,0),pt(W,0),pt(W,H),pt(0,H)],n,shade);
    };
    const paint=z<55||z===69?k.orange:k.ice;
    beam(k.trim,p(-2.79,h-.12),p(2.79,h-.12),.04,.055);
    for(const u of [-2.84,2.84]){
      beam(k.dark,p(u,.08),p(u,h-.09),.063,.033);
      for(const v of [.17,h-.36])beam(paint,p(u,v,.024),p(u,v+.215,.024),.053);
      for(const v of [.52,2.01])beam(k.white,p(u,v,.026),p(u,v+.097,.026),.048);
    }
    for(const u of [-1.36,1.36])beam(k.trim,p(u,.10),p(u,h-.08),.034,.04);
    if(z!==69&&z!==87.8)plate(z<55?'supply1':'supply0',-1.23,1.06,2.46,.615,.49);
    plate('freight',1.73,.54,.78,.195,.7);
    plate('serial',-2.65,2.02,1.134,.284,.71);
    // Parallel stiles and locking cams on both short faces.
    const end=(u,v,f)=>along?[x+s*(w/2+f),y+v,z-s*u]:[x+s*u,y+v,z+s*(d/2+f)];
    for(const u of [-.87,-.21,.21,.87]){
      beam(k.steel,end(u,.12,.022),end(u,2.48,.022),.021,.021,6);
      for(const v of [.42,1.74,2.17])beam(k.hull,end(u,v,.04),end(u,v+.095,.04),.044);
      beam(paint,end(u,.85,.08),end(u-Math.sign(u)*.209,.85,.08),.028);
    }
  }
  // Windward lip follows the shoulder of the freight box.
  box(k.snow,x-w*.49,y+h-.031,z-d*.489,x+w*.49,y+h+.03,z+d*.489);
}

// Courtyard portals have high service headers on the span side. The
// staircase markers must remain visible from the lower landing as well.
export function portalDetails(layout,k,{beam,box},fixtures){
  for(const {label,x,z,w,axis} of layout.doors){
    if(axis!==0||z!==39.5)continue;
    const lab=label==='A / LAB',s=lab?1:-1;
    const p=(u,y,d)=>[x+s*(.24+d),y,z-s*u];
    const line=(mat,y,d,r,h)=>beam(mat,p(-w/2,y,d),p(w/2,y,d),r,h);
    const accent=lab?k.ice:k.orange,top=lab?8.5:9;
    line(k.dark,top-.17,.04,.124,.173);
    line(k.snow,top+.032,.06,.215,.056);
    line(accent,5.68,.027,.027,.26);
    line(k.white,6.08,.024,.032,.037);
    for(const u of [-1.38,1.38]){
      beam(k.dark,p(u,5.28,.1),p(u,top-.16,.1),.086);
      beam(k.steel,p(u,5.28,.201),p(u,top-.16,.201),.038);
      for(const y of [5.49,6.41,7.61])beam(accent,p(u,y,.238),p(u,y+.18,.238),.057);
    }
    const y=lab?6.74:6.88;
    const at=(a,b)=>p(a,y+b,.198);
    beam(k.trim,p(-.99,y,.096),p(.99,y,.096),.093,1.18);
    k.fieldSign(lab?'A':'B',[at(-.878,-1.1),at(.878,-1.1),at(.878,1.1),at(-.878,1.1)],[s,0,0]);
    beam(lab?k.glow:k.warm,p(-.8,5.49,.08),p(.8,5.49,.08),.093,.034);
    fixtures.light(...p(0,5.49,.21),lab?0x5adfff:0xff8c30,0,.46);
    // Sloping snow at both airlocks catches a broad blue or amber pool.
    for(const {id,top} of layout.slabs){
      if(id!=='mid-door'||Math.abs(top[0][0]-x)>5)continue;
      const [[a,h,b],,[u,H,v]]=top;
      fixtures.pool(x+s*1.12,z,3.47,lab?0x76d7ff:0xffaa5e,.37,a,b,u,v,
        (_,px)=>h+(H-h)*(px-a)/(u-a));
    }
  }
  for(const s of [-1,1]){
    const x=50+s*3.24;
    for(const [z,h,sign] of [[52,.5,-1],[84,0,1]]){
      const point=(u,y,d)=>[x+u,h+y,z+sign*d];
      beam(k.trim,point(0,.04,.016),point(0,4.2,.016),.048,.245);
      beam(k.hull,point(0,.32,.059),point(0,3.89,.059),.027,.196);
      for(let j=0;j<11;j++){
        const a=.55+j*.28;
        const mat=j%2===0?k.orange:k.white;
        beam(mat,point(-.16,a,.094),point(j%2===0?.16:.026,a,.094),.014,.038);
      }
      beam(k.warm,point(0,3.68,.095),point(0,3.84,.095),.031,.133);
      fixtures.light(...point(0,3.78,.16),0xff9231,0,.41);
      box(k.snow,x-.293,h+4.2,z-.137,x+.293,h+4.307,z+.137);
      const end=sign>0?76:61;
      beam(k.snow,point(0,4.259,.025),[x,1.059,end],.27,.073);
      beam(k.dark,point(0,4.16,0),[x,.96,end],.28,.1);
    }
  }
}
