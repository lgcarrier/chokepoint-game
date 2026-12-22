
// Screen printed adverts for the concourse, enamel market signs and pressed
// metalwork. Keep the paper, dark hardware and dial on a single mipmapped sheet.
function kowloonHallPrints(T){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'),charts={};
  const ink='#0a2d37',blue='#167d86',ice='#98d7c6',cream='#ffedbf',red='#c83422',honey='#ffb02d';
  const rect=(color,...v)=>{c.fillStyle=color;c.fillRect(...v);};
  function dot(color,x,y,w,h=w,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
  }
  function path(color,...points){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.fill();
  }
  function text(label,x,y,size,color,width){
    c.font='800 '+size+'px "PingFang HK","Noto Sans CJK TC",sans-serif';
    c.fillStyle=color;c.textAlign='center';c.fillText(label,x,y,width);
  }
  function print(id,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint();c.restore();
    charts[id]=[[2,h-2],[w-2,h-2],[w-2,2],[2,2]].map(([u,v])=>[(x+u)/2048,1-(y+v)/2048]);
  }
  const posters=[
    ['渡海小輪','HARBOUR FERRY',blue,cream],
    ['香橙汽水','CITRUS SODA',red,cream],
    ['深海鮮魚','MORNING CATCH',ink,ice],
    ['高山烏龍','MOUNTAIN TEA',cream,ink]
  ];
  posters.forEach(([title,caption,base,type],i)=>print(i,i*512,0,512,768,()=>{
    rect(base,0,0,512,768);
    c.save();c.beginPath();c.rect(27,27,458,509);c.clip();
    rect([ice,honey,blue,ice][i],0,0,512,550);
    if(i===0){
      dot(cream,330,214,128);
      path(blue,0,300,73,229,92,238,142,192,291,327,404,267,512,320,512,550,0,550);
      for(let j=0;j<31;j++){
        const x=j*17,y=222+Math.sin(j*.76)*41+Math.sin(j*4.2)*42;
        rect(ink,x,y,15,144);
        for(let k=0;k<6;k++)rect((j+k)%3?blue:cream,x+4,y+6+k*9,5,4);
      }
      rect(blue,0,343,512,208);
      for(let j=0;j<19;j++)rect(j%3?ice:cream,(155*j)%450,352+j*11,52+(j*37)%170,3);
      path(ink,45,378,470,378,403,444,98,444);
      path(red,86,431,416,431,402,447,101,447);
      rect(ink,239,218,45,81);rect(red,239,230,45,19);
      for(const y of [291,338]){
        rect(cream,96,y,316,42);rect(ink,86,y,336,6);
        for(let j=0;j<14;j++)rect(blue,107+21*j,y+12,12,19);
      }
      for(const x of [147,360]){dot(red,x,362,18);dot(cream,x,362,9);}
    }else if(i===1){
      c.translate(242,265);
      for(let j=0;j<22;j++){
        c.rotate(Math.PI/11);path('#ffcd52',0,0,-18,-390,22,-390);
      }
      for(const [x,y,r] of [[-75,64,147],[141,-101,88],[153,194,103]]){
        c.save();c.translate(x,y);dot(red,0,0,r);dot(cream,0,0,r*.91);dot(honey,0,0,r*.84);
        for(let j=0;j<10;j++){
          c.rotate(Math.PI/5);path(cream,-5,0,5,0,3,-r*.85,-3,-r*.85);
          dot('#ffe180',-r*.17,-r*.57,r*.1,r*.2,-.3);
        }
        dot(cream,0,0,r*.125);c.restore();
      }
      for(const [x,y,a] of [[-120,-165,.6],[-115,-103,-.16],[44,52,-.72]]){
        dot('#15603e',x,y,115,42,a);dot('#659732',x,y,90,5,a);
      }
      for(let j=0;j<22;j++)dot(cream,-240+(j*273)%480,-235+(j*67)%510,3+j%7);
    }else if(i===2){
      dot(honey,182,211,127);
      for(let j=0;j<25;j++){
        const x=j*26%538,y=319+Math.floor(j/6)*45;
        dot(ink,x,y,90,35);dot(ice,x,y+6,84,34);dot(blue,x,y+12,80,34);
      }
      c.translate(280,264);c.rotate(-.65);
      path(ink,-122,0,-243,-99,-210,0,-243,99);
      path(red,-50,-38,-45,-136,78,-62);
      dot(cream,0,0,187,77);dot(ink,0,-18,178,58);dot(blue,8,-9,167,52);
      for(let j=0;j<11;j++)dot(ice,j*16-113,-12,5,31,-.4);
      path(red,90,7,0,80,54,-2);dot(cream,118,-14,23);dot(ink,124,-14,15);
      for(let j=0;j<6;j++)dot(cream,130+j*13,-94-21*j,9+j*2);
    }else{
      dot(red,340,168,85);
      for(let j=0;j<5;j++){
        const y=142+71*j;
        path([cream,'#7eb193',blue,'#22564e',ink][j],0,y+92,98,y,170,y+55,277,y-43,
          386,y+75,512,y+9,512,562,0,562);
      }
      dot(ink,252,439,167,35);dot(cream,252,437,155,23);
      path(cream,112,327,396,327,324,433,183,433);
      dot(cream,254,325,142,35);dot('#793821',254,325,122,23);
      for(const x of [216,253,290])dot(ice,x,383,10,32,.24);
      dot(ink,200,230,75,21,.64);dot(blue,284,219,66,22,-.61);
    }
    c.restore();
    text(title,256,650,102,type,429);rect(type,39,675,434,4);text(caption,256,728,34,type,421);
  }));
  // Air extractors, vintage dial and a shutter shared by the market lock-ups.
  print('fan',0,768,512,512,()=>{
    rect('#465753',0,0,512,512);c.translate(256,256);
    for(const [r,t] of [[237,'#acafa3'],[228,ink],[212,'#59605c'],[204,'#051622']])dot(t,0,0,r);
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);dot('#6f7d7e',100,40,98,51,.58);dot('#445958',109,54,87,37,.6);
    }
    c.lineWidth=4;c.strokeStyle='#98a7a1';
    for(let j=0;j<16;j++){
      c.rotate(Math.PI/8);rect('#92a09b',-2,0,4,212);
      c.beginPath();c.arc(0,0,25+12*j,0,Math.PI*2);c.stroke();
    }
    dot(ink,0,0,37);dot('#9da693',0,0,26);
    for(const x of [25,-25])for(const y of [25,-25])dot('#152729',8*x,8*y,7);
  });
  print('clock',512,768,512,512,()=>{
    rect(ink,0,0,512,512);c.translate(256,256);dot(honey,0,0,237);dot(ink,0,0,230);dot(cream,0,0,211);
    for(let i=0;i<60;i++){c.rotate(Math.PI/30);rect(ink,-(i%5?2:6),-202,i%5?4:12,i%5?15:31);}
    for(let i=1;i<=12;i++)text(''+i,141*Math.sin(i*Math.PI/6),16-141*Math.cos(i*Math.PI/6),42,ink,62);
    text('九龍',0,87,25,ink,84);c.rotate(-.94);rect(ink,-10,-112,20,137);
    c.rotate(2.05);rect(ink,-8,-164,16,183);dot(red,0,0,19);
  });
  print('shutter',1024,768,1024,512,()=>{
    for(let j=0;j<512;j+=16){
      rect('#334653',0,j,1024,16);rect('#60717a',0,j+4,1024,10);rect('#89999c',0,j+4,1024,2);
    }
    const shade=c.createLinearGradient(0,0,1024,0);
    shade.addColorStop(0,'#081a26cb');shade.addColorStop(.43,'#081a2600');shade.addColorStop(1,'#081a26cf');
    rect(shade,0,0,1024,512);
    for(let j=0;j<103;j++)rect('#381f1822',j*19%1024,(43*j)%342,4,55+j%72);
    rect('#18242acc',0,0,1024,30);rect('#18242a55',0,30,1024,26);
  });
  const stores=[['金洋海產','KAM YEUNG SEAFOOD',blue],['四季菜欄','FOUR SEASONS GREENS','#356349'],
    ['榮記果品','WING KEE FRUIT',red],['豐盛海味','FUNG SHING DRIED SEAFOOD',ink]];
  stores.forEach(([name,en,bg],i)=>{
    print('store'+i,i%2*1024,1280+Math.floor(i/2)*256,1024,256,()=>{
      rect(bg,0,0,1024,256);rect(cream,12,12,1000,232);rect(bg,18,18,988,220);
      for(const x of [79,945]){
        dot(cream,x,128,38);dot(bg,x,128,30);dot(honey,x,128,20);
      }
      text(name,512,151,136,cream,730);text(en,512,211,42,honey,766);
    });
    print('post'+i,i*512,1792,512,256,()=>{
      rect(bg,0,0,512,256);rect(cream,12,12,488,232);rect(bg,19,19,474,218);
      text(['海鮮','蔬菜','水果','九龍'][i],254,118,95,cream,387);
      text(['01','02','03','KOWLOON'][i],256,213,85,honey,391);
    });
  });
  let seed=1372;
  for(let i=0;i<72023;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    rect(i%2?'#00000016':'#fffdd51a',seed&2047,(seed>>>11)&2047,1+i%4,1);
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'kowloon-printed-enamel',map,emissiveMap:map,
    emissive:0xfff3de,emissiveIntensity:.19,roughness:.43,vertexColors:true});
  return {mat,charts};
}

function dressKowloonInteriors({T,kit:k,draw,high,layout,lamps}){
  const {mat,charts}=kowloonHallPrints(T);
  // Work in the local face basis, with zero depth at the finished tile.
  function face(batch,x,z,nx,nz){
    const q=(u,y,d)=>[x+u*nz+d*nx,y,z-u*nx+d*nz];
    function box(material,u,y,d,w,h,t,shade=1){
      const [X,,Z]=q(u,y,d),a=.5*(nx?t:w),b=.5*(nx?w:t);
      batch.box(material,[X-a,y,Z-b],[X+a,y+h,Z+b],shade);
    }
    function board(id,u,y,d,w,h){
      box(k.iron,u,y-.045,d/2,w+.09,h+.09,d);
      batch.polygon(mat,[q(u-w/2,y,d+.004),q(u+w/2,y,d+.004),q(u+w/2,y+h,d+.004),
        q(u-w/2,y+h,d+.004)],[nx,0,nz],1,charts[id]);
    }
    return {box,board};
  }
  // Poster runs stop short of the network maps, exit boards and fare office.
  function posters(x,z,nx,nz,ids,y=-3.49,w=1.19,batch=draw){
    const {box,board}=face(batch,x,z,nx,nz);
    ids.forEach((id,i)=>{
      const a=(i-(ids.length-1)*.5)*(w+.29),h=w*1.5;
      board(id,a,y,.056,w,h);
      for(const s of [-1,1])box(k.chrome,a+s*(w/2+.027),y-.019,.056,.027,h+.038,.02);
      box(k.steel,a,y+h+.05,.036,w+.11,.066,.076);
      box(k.white,a,y+h+.036,.069,w-.06,.014,.021);
    });
  }
  posters(47.23,67.85,1,0,[3,0,1]);
  posters(48.51,62.23,0,1,[2]);
  posters(67.77,64.6,-1,0,[0,1]);
  posters(70.08,72.77,0,-1,[3]);
  posters(75.38,72.77,0,-1,[0,1]);
  posters(83.52,72.77,0,-1,[2,3]);
  posters(74.26,67.23,0,1,[2]);
  posters(84.08,67.23,0,1,[1,0]);
  // In the stair wells the notices follow the rising handrail on either side.
  for(const f of layout.floors.filter(f=>['entry','escalators','lower-exit'].includes(f.id))){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const t=.23+.263*i,x=s>0?f.x0+.195:f.x1-.195;
      posters(x,f.z0+t*(f.z1-f.z0),s,0,[(i+(s>0?1:3))%4],f.ya+(f.yb-f.ya)*t+1.46,1.24);
    }
  }
  // Exposed services clear all headers. The short runs break at the gate.
  for(const [l,r,z] of [[47.23,67.77,62.91],[47.23,67.77,70.42],[68.23,85.77,70.22]]){
    const {box}=face(high,(l+r)*.5,z,0,1);
    const len=r-l;
    box(k.steel,0,-.714,-.24,len,.213,.48);
    for(const [v,t] of [[.09,k.red],[.237,k.chrome],[.361,k.iron]])box(t,0,-.68,v,len,.087,.088);
    for(let u=.68;u<len;u+=2.5){
      box(k.iron,u-len/2,-.743,-.045,.047,.05,.985);
      for(const t of [-.53,.43])box(k.chrome,u-len/2,-.734,t,.035,.235,.035);
      if(u+1.63<len){
        const i=u+.91-len/2;
        box(k.iron,i,-.726,-.239,1.254,.02,.377);
        for(let p=-2;p<=2;p++)box(k.steel,i,-.744,-.239+p*.064,1.204,.035,.022);
      }
    }
  }

  // North and south walls are the backs of shuttered lock-ups. Enamel
  // fascias and the numbered signs on each pier identify the three aisles.
  function lockup(x,z,nx,nz,id,w){
    const {box,board}=face(high,x,z,nx,nz);
    board('shutter',0,4.4,.038,w,2.17);
    board('store'+id,0,6.65,.067,w+.08,.77);
    box(k.iron,0,6.49,.059,w+.22,.11,.079);
    box(k.amber,0,6.478,.091,w*.74,.023,.024);
    for(const s of [-1,1]){
      box(k.steel,s*(w/2+.04),4.37,.033,.1,2.21,.091);
      box(k.chrome,s*w*.3,4.99,.065,.28,.035,.044);
      box(k.iron,s*w*.3,4.965,.048,.31,.08,.031);
    }
  }
  for(const [i,x] of [67.26,72.27,77.48,82.65].entries())lockup(x,16.23,0,1,[0,3,1,2][i],4.36);
  for(const x of [71.2,85.45])lockup(x,43.77,0,-1,x<79?0:2,4.2);
  for(const [i,z] of [19.56,25.15,39.76].entries())lockup(90.77,z,-1,0,[1,2,3][i],4.41);
  posters(87.87,16.23,0,1,[3,1],5.13,1.21,high);
  posters(64.23,31.47,1,0,[0,2],5.13,1.21,high);
  posters(90.77,32.67,-1,0,[1,3,0],5.15,1.2,high);
  for(const p of layout.props.filter(p=>p.kind==='pillar')){
    const [x,y,z]=p.position,station=y<0;
    for(const s of [-1,1]){
      const {board}=face(draw,x,z+.5*s,0,s);
      board('post'+(station?3:(x-70)/8),0,y+1.79,.044,.83,.46);
      for(const axis of [-1,1]){
        const X=x+axis*.489,Z=z+s*.489;
        draw.box(k.steel,[X-.026,y+.35,Z-.026],[X+.026,y+1.49,Z+.026]);
      }
    }
  }
  // Clock sits between extractor pairs above the shutter rails.
  face(high,77.5,16.23,0,1).board('clock',0,7.98,.14,2.09,2.09);
  for(const [z,n] of [[16.23,1],[43.77,-1]]){
    for(const x of [68.3,73.17,81.83,86.7]){
      const {box,board}=face(high,x,z,0,n);
      box(k.steel,0,8.12,.066,3.68,1.81,.145);
      for(const s of [-1,1])board('fan',s*.853,8.25,.162,1.55,1.55);
    }
  }
  // Cold water lines and drainage grilles, inset along each counter row.
  for(const x of [71.32,79.43,89.06]){
    for(const [off,m] of [[0,k.red],[.16,k.steel]])high.beam(m,[x+off,9.44,16.22],[x+off,9.44,43.78],.089);
    for(const z of [19.4,22.8,27.15,31.5,35.85,40.2]){
      high.beam(k.chrome,[x+.08,9.34,z],[x+.08,10.51,z],.045);
      high.beam(k.iron,[x-.13,9.34,z],[x+.29,9.34,z],.07);
    }
  }
  for(const x of [68.85,79.17,87.17]){
    for(const z of [19.8,25.6,34.38]){
      draw.box(k.iron,[x-.098,4,z-1.81],[x+.098,4.008,z+1.81]);
      for(let j=0;j<28;j++){
        const Z=z-1.79+j*.129;
        draw.polygon(k.steel,[[x-.093,4.012,Z],[x+.093,4.012,Z],[x+.093,4.012,Z+.053],[x-.093,4.012,Z+.053]],[0,1,0]);
      }
    }
  }

  // Deep louvres and rolled steel cornices face the streets. Keep the full
  // 3.46 m gate heads and both jambs clear, including the loading entrance.
  function facade(x,z,nx,nz,w,bays){
    const {box,board}=face(high,x,z,nx,nz);
    box(k.iron,0,10.16,.115,w,.24,.26);
    box(k.green,0,10.37,.23,w+.12,.18,.29);
    box(k.chrome,0,10.29,.323,w,.04,.063);
    for(const [u,W,fan] of bays){
      box(k.iron,u,7.94,.072,W,1.97,.148);
      for(const s of [-1,1]){
        box(k.steel,u+s*W/2,7.82,.135,.114,2.24,.26);
        box(k.chrome,u,8.86+s*1.012,.146,W,.091,.276);
      }
      const span=fan?W-1.85:W;
      for(let i=0;i<9;i++)box(k.steel,u-(W-span)/2,8.019+i*.203,.191,span-.12,.079,.146,.74+i*.067);
      if(fan)board('fan',u+W/2-.929,8.084,.207,1.67,1.67);
    }
  }
  const flanks=[[-11.39,3.53,1],[-7.39,3.95,0],[-3.43,3.55,1]];
  facade(63.77,30,-1,0,28,[[-5.7,3.6,1],[-1.69,3.96,0],[2.27,3.51,1],[11.72,3.71,1]]);
  facade(91.23,30,1,0,28,flanks.concat([[1.05,4.88,0],[6.04,4.72,1],[11.13,4.96,0]]));
  facade(77.5,44.23,0,1,27,flanks.concat([[6.37,4.12,1],[10.95,4.13,0]]));
  posters(74.35,44.23,0,1,[0,2],5.11,1.32,high);
  posters(83.65,44.23,0,1,[1,3],5.11,1.32,high);
  posters(63.77,32,-1,0,[3,2],5.12,1.25,high);
  posters(63.77,41.77,-1,0,[1,0],5.12,1.25,high);
  for(const [x,z,nx,nz] of [[63.77,37,-1,0],[63.77,19.5,-1,0],[79,44.23,0,1]]){
    const {box}=face(high,x,z,nx,nz);
    box(k.green,0,9.42,.21,5.35,.187,.47);
    box(k.iron,0,9.34,.317,5.41,.112,.31);
    box(k.pink,0,9.328,.467,5.24,.048,.033);
    for(const s of [-1,1]){
      box(k.iron,s*2.51,4.34,.042,.206,5.097,.093);
      box(k.steel,s*2.51,4.44,.079,.135,4.893,.044);
      box(k.cyan,s*2.51,6.59,.105,.053,2.55,.026);
    }
    lamps.push([x+nx*.51,9.13,z+nz*.51,0xff3768,.82,6]);
  }
}

export { dressKowloonInteriors };
