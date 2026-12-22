
// A single local print run supplies the flip board, clocks, travel posters,
// rack stencils and enamel parking signs. No separate mesh per letter.
function nightshiftOperationsPrint(T) {
  const page=document.createElement('canvas'),regions={};
  page.width=2048;page.height=1024;
  const c=page.getContext('2d'),ink='#162e37',paper='#ffeecb',gold='#f4b65e',teal='#206367';
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function label(value,color,x,y,size,max,font='sans-serif'){
    c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(value,x,y,max);
  }
  function disc(color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function panel(id,x,y,w,h,background,paint){
    regions[id]=[(x+2)/page.width,1-(y+h-2)/page.height,(x+w-2)/page.width,1-(y+2)/page.height];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    rect(background,0,0,w,h);paint();c.restore();
  }
  panel('arrivals',0,0,1024,256,'#0e1d24',()=>{
    rect(teal,0,0,1024,52);
    label('ARRIVÉES    /    ARRIVALS',paper,24,38,32,460);
    label('PORT DE MONTRÉAL',paper,685,37,28,316);
    ['22:10   SAGUENAY     HALIFAX     Q2','22:45   ALBATROS     QUÉBEC      Q5','23:30   CALYPSO      ROTTERDAM   Q3'].forEach((line,i)=>{
      [...line].forEach((ch,j)=>{
        const x=24+28*j,y=60+63*i;
        rect('#26343b',x,y,25,58);
        label(ch,j<5||j>31?gold:paper,x+2,y+43,40,22,'monospace');
        rect('rgba(8,20,20,.54)',x,y+29,25,2);
      });
    });
  });
  panel('clocks',1024,0,1024,256,ink,()=>{
    ['MONTRÉAL','HALIFAX','LONDRES','ROTTERDAM'].forEach((city,i)=>{
      c.save();c.translate(i*256+128,106);
      disc('#bb925a',0,0,95);disc('#142128',0,0,89);disc(paper,0,0,83);
      for(let j=0;j<60;j++){
        const h=j%5?4:13;
        rect(ink,-h*.19,-79,h*.38,h);c.rotate(Math.PI/30);
      }
      // Local time is 21:45 on the executive and copy room clocks.
      for(const [t,w,h] of [[[9,10,2,3][i]+.75,8,48],[9,5,72]]){
        c.save();c.rotate(t*Math.PI/6);rect(ink,-w/2,-h,w,h+12);c.restore();
      }
      disc('#ab462d',0,0,7);c.textAlign='center';label(city,paper,0,131,24,225);c.restore();
    });
  });
  // Bicolour harbour travel prints on the exterior pinboards.
  ['GASPÉ','MONTRÉAL','HALIFAX','QUÉBEC'].forEach((city,i)=>{
    panel('print'+i,i*256,256,256,384,paper,()=>{
      const sky=['#528893','#d26e48','#293e56','#d5a953'][i];
      rect(sky,12,12,232,292);disc(i===3?paper:gold,72+i*31,86,42);
      rect(teal,12,239,232,65);
      for(let j=0;j<19;j++)rect(j%3?ink:paper,18+j*31%188,246+j*17%55,8+j%6*3,2);
      c.save();c.translate(i%2?250:6,0);c.scale(i%2?-1:1,1);
      rect(ink,65,139,23,68);rect('#ac482b',65,149,23,19);
      rect(ink,140,116,4,95);rect(ink,127,131,30,3);
      rect(paper,41,177,80,42);rect(paper,85,162,41,20);
      for(let j=0;j<6;j++)rect(ink,47+j*12,184,7,7);
      c.fillStyle=ink;c.beginPath();c.moveTo(24,204);c.lineTo(214,190);
      c.lineTo(184,240);c.lineTo(39,240);c.fill();c.restore();
      c.textAlign='center';label(city,ink,128,349,36,222,'Georgia');
      label('LIGNE DU SAINT-LAURENT',ink,128,371,14,224);
    });
  });
  for(let n=0;n<8;n++){
    panel('pod'+n,n%4*256,640+Math.floor(n/4)*128,256,128,n%2?teal:ink,()=>{
      label('EXPÉDITION',paper,15,36,27,222);rect(gold,15,48,226,3);
      label('D – 0'+(n+1),paper,15,108,54,222,'monospace');
    });
  }
  for(let n=0;n<15;n++){
    panel('bay'+n,1024+n%6*160,256+Math.floor(n/6)*160,160,160,n<12?teal:ink,()=>{
      label(n<12?'RÉSEAU':'GARAGE',gold,12,41,29,136);
      label(n<12?'R'+String(n+1).padStart(2,'0'):'P'+(n-11),paper,10,131,91,139,'monospace');
    });
  }
  panel('hazard',1504,576,160,160,'#27272a',()=>{
    c.scale(1,.5);c.rotate(-Math.PI/4);
    for(let n=-4;n<=2;n++)rect('#ffbe4b',n*64,-134,32,540);
  });
  panel('parking',0,896,1024,128,ink,()=>{
    rect(gold,10,10,108,108);label('P',ink,34,100,95,69);
    label('STATIONNEMENT',paper,147,87,67,564);
    label('PARKING',gold,752,83,49,245);
  });
  panel('grille',1024,736,512,288,'#273138',()=>{
    for(let j=0;j<27;j++)for(let i=0;i<50;i++)disc('#0b1319',8+i*10+j%2*5,13+j*10,3.8);
  });
  panel('height',1536,736,512,144,gold,()=>{
    label('MAX.    2,60 m',ink,24,106,94,464);
  });
  for(let i=0;i<3;i++)panel('plate'+i,1536+i*168,880,168,92,paper,()=>{
    c.textAlign='center';label('Québec',ink,84,24,21,138,'Georgia');
    label(['MQL 628','TGR 413','RVL 085'][i],ink,84,72,48,145,'monospace');
  });
  const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const enamel=new T.MeshStandardMaterial({name:'nightshift-operations-enamel',map,roughness:.49,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.14});
  return function print(draw,id,x,y,z,w,h,nx,nz){
    const [u,v,U,V]=regions[id];
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+nz*a*w/2,y+b*h/2,z-nx*a*w/2]);
    draw.face(enamel,corners,[nx,0,nz],1,[[u,v],[U,v],[U,V],[u,V]]);
  };
}

function nightshiftOperations(T,layout,body,roof,kit,fixtures) {
  const print=nightshiftOperationsPrint(T);
  function block(draw,m,x,y,z,w,h,d){
    draw.box(m,x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2);
  }
  const paint=new T.MeshStandardMaterial({name:'nightshift-safety-ochre',color:0xe9a33d,roughness:.55});
  const petrol=kit.enamel;
  const box=(...args)=>block(body,...args),over=(...args)=>block(roof,...args);

  // Dispatch. Slatted acoustic rafts sit above each paired bank, clear of
  // the stock ceiling panels and the desk-level sightline across the pods.
  const pods=layout.props.filter(p=>p.kind==='cubicle'&&p.size[0]>p.size[2]);
  for(const [i,{position:[x,,z]}] of pods.entries()){
    for(const dx of [-2,2])over(kit.frame,x+dx,3.75,z,.042,.5,.042);
    over(kit.frame,x,3.52,z,5.12,.13,.76);
    for(let j=-3;j<=3;j++)over(kit.wood,x,3.424,z+j*.108,5.18,.09,.065);
    for(const s of [-1,1]){
      over(kit.brass,x,3.48,z+s*.405,5.25,.15,.06);
      over(kit.lamp,x,3.395,z+s*.405,4.93,.035,.055);
      // The end boards already carry pinned forms near their upper edge.
      // Keep the travel posters in the unoccupied lower fabric band.
      const end=x+s*2.4;
      box(kit.wood,end,.38,z,.038,.075,4.6);
      box(kit.brass,end+s*.011,1.19,z,.035,.293,.564);
      print(body,'pod'+i,end+s*.032,1.19,z,.54,.27,s,0);
      print(body,'print'+(i+(s>0?2:0))%4,end+s*.007,.66,z+s*1.65,.29,.42,s,0);
      for(const dz of [-2.18,2.18])box(kit.brass,end+s*.012,1.27,z+dz,.024,.33,.032);
    }
    fixtures.push({x,y:3.28,z,gain:.71,radius:3.96});
  }
  for(const [z,front,rear] of [[42.1,'arrivals','clocks'],[62,'clocks','arrivals']]){
    const x=79;
    for(const sign of [-1,1]){
      over(kit.frame,x+sign*1.86,3.82,z,.046,.36,.046);
      over(kit.brass,x,3.12+sign*.558,z,4.55,.044,.19);
      print(roof,sign>0?front:rear,x,3.12,z+sign*.091,4.31,1.05,0,sign);
    }
    over(kit.wood,x,3.12,z,4.5,1.09,.17);
  }
  // Server wing. The air supply follows the spaces between the cable
  // ladders, with banded duct joints and return vents near the cabinet feet.
  for(const x of [71.95,77.55,86.18]){
    over(kit.chassis,x,3.77,27,.77,.37,17.72);
    for(let z=18.45;z<36;z+=1.58)over(kit.frame,x,3.78,z,.804,.44,.045);
    for(const z of [21,27.25,33.5]){
      over(kit.frame,x,3.576,z,.64,.034,1.12);
      for(let i=-5;i<=5;i++)over(kit.chassis,x,3.55,z+i*.09,.6,.03,.043);
    }
  }
  const racks=layout.props.filter(p=>p.kind==='rack');
  for(const [i,{position:[x,,z],size:[w,h,d]}] of racks.entries()){
    for(const s of [-1,1]){
      const end=x+s*w/2;
      box(petrol,end-s*.012,1.15,z,.028,h-.22,d-.14);
      print(body,'bay'+i,end+s*.005,1.68,z,.64,.64,s,0);
      print(body,'grille',end+s*.005,.76,z,.71,.73,s,0);
      for(const dy of [.29,1.23,2.10])box(kit.chassis,end,dy,z,.025,.027,.81);
      box(kit.cyan,x,h-.055,z+s*(d/2+.007),w-.14,.032,.016);
      const strip=z+s*(d/2+.34);
      box(kit.frame,x,.005,strip,w,.01,.32);
      for(let row=-3;row<=3;row++)box(kit.chassis,x,.011,strip+.039*row,w-.04,.005,.017);
      for(const dx of [-1,0,1])box(kit.rack,x+dx*w*.34,.012,strip,.033,.006,.31);
      box(kit.cableTeal,x,.004,strip+s*.22,w,.008,.049);
    }
  }

  // The covered garage keeps its soffit in the cutaway. All pipe runs and
  // fascia cap details are attached to the garage's permanent mesh.
  for(const [i,x] of [68.45,80,91.55].entries()){
    const support=x===80?81.14:x; // The centre bay already has a run of inset lights.
    box(kit.concrete,support,3.34,83.55,.5,.33,10.8);
    box(kit.frame,support,3.168,83.55,.55,.052,10.82);
    if(support!==x)box(kit.frame,(support+x)/2,3.34,88.55,support-x+.65,.4,.64);
    box(petrol,x,2.60,88.55,.676,1.11,.676);
    box(kit.rubber,x,.954,88.55,.684,1.21,.684);
    for(const y of [1.57,2.06,3.08])box(paint,x,y,88.55,.69,.048,.69);
    for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      print(body,'bay'+(i+12),x+nx*.342,2.54,88.55+nz*.342,.57,.57,nx,nz);
      print(body,'hazard',x+nx*.345,.965,88.55+nz*.345,.58,1.10,nx,nz);
    }
  }
  box(kit.frame,80,3.45,89.018,24,.525,.108);
  box(petrol,80,3.45,89.08,23.98,.36,.044);
  box(kit.brass,80,3.249,89.086,24,.037,.045);
  for(let i=0;i<12;i++)box(kit.chassis,69+i*2,3.45,89.108,.035,.37,.033);
  box(kit.frame,74.5,3.424,89.13,4.87,.655,.13);
  print(body,'parking',74.5,3.424,89.201,4.78,.587,0,1);
  box(kit.frame,77,3.055,78.18,2.83,.734,.059);
  print(body,'height',77,3.055,78.214,2.79,.691,0,1);
  for(const z of [80,87.48]){
    const level=z===80?3.35:3.02;
    for(const [m,dz,r] of [[kit.red,0,.086],[kit.chassis,.26,.049]]){
      body.beam(m,[68.45,level,z+dz],[91.55,level,z+dz],r,r,8);
      for(const x of [68.45,91.55]){
        body.beam(m,[x,level,z+dz],[x,3.49,z+dz],r,r,8);
        body.beam(kit.frame,[x,level+.07,z+dz],[x,level+.118,z+dz],r+.025,r+.025,8);
      }
      for(let x=69;x<92;x+=2.3){
        body.beam(kit.frame,[x-.047,level,z+dz],[x+.047,level,z+dz],r+.016,r+.016,8);
        box(kit.frame,x,(level+3.5)/2,z+dz,.033,3.5-level,.032);
      }
    }
  }
  for(const x of [71,76.9,83.9,89.25]){
    box(kit.frame,x,3.415,85.53,.4,.17,2.46);
    for(const side of [-1,1])box(kit.lamp,x+side*.09,3.322,85.53,.091,.058,2.28);
    fixtures.push({x,y:3.15,z:85.53,radius:4.8,gain:1.43});
  }
  for(const x of [74.62,79.38]){
    box(paint,x,.004,83.96,.092,.008,11.55);
    for(let i=0;i<13;i++)box(paint,x+(x<77?-.235:.235),.004,78.33+i*.91,.39,.008,.123);
  }
  for(const [i,car] of layout.props.filter(p=>p.kind==='car').entries()){
    const [x,,z]=car.position,[l,h,w]=car.size;
    const v=(u,y,t)=>[x+u*l,y*h,z+t*w];
    for(const s of [-1,1]){
      const zSide=z+s*.49*w;
      box(kit.chassis,x,.565*h,zSide,l*.84,.028,.028);
      for(const [u,t] of [[-.24,-.11],[.30,.155]]){
        body.beam(kit.chassis,v(u,.58,s*.484),v(t,.942,s*.393),.021);
        box(kit.metal,x+u*l*.63,.50*h,zSide,.18,.036,.032);
      }
      box(kit.frame,x+.04*l,.388*h,zSide,.021,.41,.015);
      for(const u of [-.32,.32]){
        const cx=x+u*l;
        body.beam(kit.frame,[cx,.24*h,zSide],[cx,.24*h,zSide+s*.009],.137,.137,12);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          body.beam(kit.chassis,[cx,.24*h,zSide+s*.011],
            [cx+Math.cos(a)*.157,.24*h+Math.sin(a)*.157,zSide+s*.011],.008,.016);
        }
      }
      const end=x+s*.49*l;
      box(kit.rubber,end,.333*h,z,.052,.071,1.84);
      box(kit.chassis,end,.488*h,z,.019,.038,1.72);
      box(kit.frame,end,.42*h,z,.028,.189,.81);
      print(body,'plate'+i,end+s*.02,.42*h,z,.299,.154,s,0);
      for(const dz of [-.868,.868])box(paint,end+s*.007,.417*h,z+dz,.019,.11,.053);
    }
  }
}

export { nightshiftOperations };
