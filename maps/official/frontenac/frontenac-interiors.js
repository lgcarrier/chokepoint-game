
// Local travel prints and museum exhibits share a single sheet. The two
// paintings use the same valley seen in opposite seasons.
function frontenacPrints(T){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'),{sin,cos,PI}=Math;
  let seed=1894;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ink='#1e333b',gold='#d8ab61',cream='#ffedc0',red='#882c39',pine='#174446';
  const charts={};
  function print(id,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint(w,h);c.restore();
    const u=(x+3)/2048,v=1-(y+h-3)/2048,U=(x+w-3)/2048,V=1-(y+3)/2048;
    charts[id]=[[u,v],[U,v],[U,V],[u,V]];
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function shape(color,...points){
    c.beginPath();for(const p of points)c.lineTo(...p);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function line(color,width,...points){
    c.beginPath();for(const p of points)c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disc(color,x,y,r){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill();}
  function text(str,x,y,w,size,color=cream){
    c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=color;c.fillText(str,x,y,w);
  }
  function tree(x,y,h,snow){
    rect(ink,x-h*.01,y-h,h*.02,h);
    for(let i=2;i<12;i++){
      const v=y-h+i*h*.074,r=h*(.024+i*.016)*(.83+.25*rand());
      shape(i%2?pine:ink,[x,v-h*.22],[x+r,v],[x,v-h*.033],[x-r,v+h*.017]);
      if(snow)shape('#b0c6c8',[x,v-h*.20],[x-r,v],[x-r*.29,v-h*.037]);
    }
  }
  function valley(w,h,winter){
    const sky=c.createLinearGradient(0,0,0,h);
    const colors=winter?['#28435e','#c56d65','#ffc476','#b5c7c8','#42556d']:['#2f616d','#86b1ab','#fce09f','#59999b','#244960'];
    colors.forEach((v,i)=>sky.addColorStop(i/4,v));rect(sky,0,0,w,h);
    disc(cream,668,212,66);
    for(let i=0;i<440;i++)rect('#ffedcc33',rand()*w,rand()*265,7+rand()*107,1+rand()*3);
    for(let j=0;j<3;j++){
      const ridge=[];
      for(let x=-5;x<w+8;x+=5){
        const y=247+50*j+73*sin(x*.008+j*.53-3)+30*sin(x*.017+j)+17*sin(x*.037)+10*rand();
        ridge.push([x,y]);
        if(winter)shape('#e9cdbc',[x,y],[x+5,y+1],[x+21,y+31]);
      }
      shape(['#9e7275','#735c68','#374d59'][j],...ridge,[w,370+j*8],[0,370+j*8]);
    }
    for(let i=0;i<2200;i++){
      const x=rand()*w,y=368+rand()*280;
      rect(Math.abs(x-665)<rand()*160?'#ffe6aa9b':i%2?'#d5e3dc50':'#4657764f',x,y,1+rand()*48,rand()*3);
    }
    const shore=x=>525-130*sin(x*.0028)+23*sin(x*.012);
    for(let x=4;x<650;){
      const W=24+rand()*41,y=shore(x),h=20+rand()*34;
      rect([red,'#9e5c42','#c09969'][Math.floor(rand()*3)],x,y-h,W,h);
      shape(winter?'#f0dfcf':ink,[x-5,y-h],[x+W*.26,y-h-20],[x+W*.8,y-h-20],[x+W+4,y-h]);
      for(let u=5;u<W-4;u+=13)rect(rand()<.52?cream:ink,x+u,y-h+6,6,11);
      x+=W-3;
    }
    rect('#dab78b',395,266,28,150);
    shape(pine,[388,270],[409,162],[430,270]);
    shape(ink,[0,580],...Array.from({length:128},(_,i)=>[i*5,shore(i*5)-5+5*rand()]),[673,446],[0,598]);
    if(!winter){
      shape(ink,[710,480],[903,480],[860,502],[743,502]);
      rect(cream,747,447,119,33);rect(ink,740,442,131,7);rect(red,786,400,17,43);
      for(let j=0;j<7;j++)rect(pine,754+j*16,455,7,16);
      for(let j=0;j<24;j++)disc('#f6f1cb55',795+5*j,397-47*Math.sqrt(j/24),5+j*.55);
    }
    shape(winter?'#d9d6c7':pine,[0,500],[120,534],[298,526],[576,621],[1024,520],[1024,640],[0,640]);
    for(let j=0;j<18;j++)tree(j%3?rand()*218:962+rand()*80,535+rand()*86,80+rand()*316,winter);
  }
  print('winter',0,0,1024,640,(w,h)=>valley(w,h,true));
  print('summer',1024,0,1024,640,(w,h)=>valley(w,h,false));
  // The fort's elevation is a measured ink drawing on a linen backing.
  print('fort',0,640,1024,640,(w,h)=>{
    rect('#edd19e',0,0,w,h);
    for(let i=0;i<64;i++){
      rect('#9d784e47',i*16,0,1,h);rect('#9d784e47',0,i*16,w,1);
    }
    text('FORT  GIVRE',512,81,610,66,ink);
    text('ÉLÉVATION  DU  REMPART  •  1748',512,146,750,25,red);
    function wall(x,y,W,H){
      rect(ink,x-3,y-3,W+6,H+6);
      for(let j=0;j<H;j+=13)for(let i=-(j%2)*14;i<W;i+=28){
        const a=Math.max(0,i),b=Math.min(i+28,W);
        rect(rand()<.25?'#9e794e':'#c4a06c',x+a,y+j,b-a-1,12);
      }
    }
    wall(120,335,784,182);
    for(const x of [93,412,763]){
      wall(x,275,168,247);
      shape(ink,[x-16,277],[x+84,177],[x+184,277]);
      for(let j=0;j<11;j++)line(gold,2,[x+84,182],[x-9+18*j,271]);
      for(const u of [x+24,x+66,x+108]){
        rect(ink,u,307,33,44);rect(cream,u+15,307,3,44);rect(cream,u,320,33,3);
      }
      rect(red,x-6,276,180,8);rect(ink,x+42,436,84,88);disc(ink,x+84,436,42);
      for(let u=0;u<6;u++)rect(gold,x+50+u*14,430,2,86);
    }
    line(ink,5,[41,524],[982,524]);line(ink,2,[96,577],[927,577]);
    for(let i=0;i<11;i++)rect(ink,94+i*83,564,3,26);
  });
  print('railway',1024,640,1024,640,(w,h)=>{
    rect('#71a1a6',0,0,w,h);disc(cream,817,192,118);
    shape('#3e6470',[0,0],[w,h],[0,h]);shape('#d4ddce',[0,110],[w,534],[w,h],[0,h]);
    for(let i=0;i<17;i++)tree(53*i,327+i*15,110+rand()*134,true);
    for(const a of [20,127]){
      line(ink,10,[0,a+202],[811,a+503]);line(cream,4,[0,a+197],[811,a+498]);
    }
    shape(ink,[187,134],[479,241],[634,224],[634,448],[479,472],[187,364]);
    shape(red,[194,145],[474,248],[474,450],[194,346]);
    shape('#671c2d',[485,248],[626,232],[626,437],[485,452]);
    for(let j=0;j<5;j++){
      const x=205+j*54,y=165+j*20;
      shape(cream,[x,y],[x+39,y+14],[x+39,y+116],[x,y+102]);
      shape(pine,[x+3,y+6],[x+35,y+18],[x+35,y+110],[x+3,y+98]);
    }
    for(let j=0;j<3;j++)rect(cream,495+j*42,263,34,89);
    disc(gold,556,399,27);disc(cream,556,399,16);
    shape(ink,[171,132],[469,240],[650,225],[357,117]);
    rect(red,0,493,w,147);text('FUNICULAIRE',512,550,910,94);
    text('DU  P’TIT  GRELOT  AU  CHÂTEAU  FRIMAS',512,613,920,27);
  });
  for(const [i,label] of ['CAP CRISTAL','LE P’TIT GRELOT','BILLETS','FORT GIVRE'].entries())
    print(label,(i%2)*1024,1280+(i>>1)*192,1024,192,(w,h)=>{
      rect(i===2?red:pine,0,0,w,h);
      for(const d of [12,21]){
        c.lineWidth=d===12?5:2;c.strokeStyle=gold;c.strokeRect(d,d,w-2*d,h-2*d);
      }
      for(const x of [67,957])shape(gold,[x,58],[x+18,96],[x,134],[x-18,96]);
      text(label,512,101,810,92);
    });
  print('timetable',0,1664,1024,384,(w,h)=>{
    rect(ink,0,0,w,h);text('H O R A I R E',512,64,938,75,gold);
    for(const [j,[route,time]] of [['Premier départ','7 h 00'],['Dernier départ','22 h 30'],['Aller-retour','25 ¢']].entries()){
      const y=149+92*j;
      rect(gold,24,y-46,976,3);text(route,309,y,590,56);text(time,836,y,316,56);
    }
  });
  print('collection',1024,1664,1024,384,(w,h)=>{
    rect('#efe3c4',0,0,w,h);
    text('LA CRYPTE',512,92,878,114,ink);rect(red,43,174,938,6);
    text('MONNAIES  DU  FORT',512,257,880,61,red);
    text('1712    •    1759',512,329,400,41,ink);
  });
  const image=c.getImageData(0,0,2048,2048);
  for(let i=0;i<image.data.length;i+=4){
    const d=rand()*23-11.5;
    for(let j=0;j<3;j++)image.data[i+j]+=d;
  }
  c.putImageData(image,0,0);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'frimas-lithographs',map,emissiveMap:map,
    emissive:0xffddb3,emissiveIntensity:.31+.49*(1-window.CZFrontenacClimate.daylight),roughness:.62});
  return {charts,material};
}

function frontenacInteriors(layout,kit){
  const {T,k,draw,cub,lathe,frame,note}=kit;
  const {polygon,beam,box}=draw,{sin,cos,PI}=Math,tau=2*PI;
  const {brass:gold,stoneGreen:jade,iron,cedar,bronze,marble,lantern,wine}=k;
  const {charts,material}=frontenacPrints(T);
  // Local x points right when looking at the face. Depth is measured from
  // the finished wall, with only the upper mouldings projecting past 13 cm.
  const wall=(x,y,z,nx=0,nz=1)=>(u,v,d)=>[x+u*nz+d*nx,y+v,z-u*nx+d*nz];
  const facing=q=>q(0,0,1).map((v,i)=>v-q(0,0,0)[i]);
  function slab(q,m,l,r,b,t,a,d,shade=1){
    const p=q(l,b,a),s=q(r,t,d);
    box(m,p.map((v,i)=>Math.min(v,s[i])),p.map((v,i)=>Math.max(v,s[i])),shade);
  }
  function panel(q,m,l,r,b,t,d,uv){
    polygon(m,[q(l,b,d),q(r,b,d),q(r,t,d),q(l,t,d)],facing(q),1,uv);
  }
  function artwork(q,id,w,h,ornate=true){
    const a=w*.5,b=h*.5;
    slab(q,cedar,-a-.084,a+.084,-b-.084,b+.084,0,.077,.54);
    slab(q,gold,-a-.052,a+.052,-b-.052,b+.052,.072,.087);
    panel(q,material,-a,a,-b,b,.092,charts[id]);
    if(!ornate)return;
    for(const s of [-1,1]){
      const x=s*(a+.031),y=s*(b+.03);
      slab(q,gold,-a-.051,a+.051,y-.013,y+.013,.086,.116);
      slab(q,gold,x-.013,x+.013,-b-.051,b+.051,.086,.116);
      beam(bronze,q(s*w*.21,b+.105,0),q(s*w*.21,b+.105,.226),.037);
    }
    slab(q,gold,-w*.32,w*.32,b+.069,b+.15,.178,.274);
    slab(q,lantern,-w*.308,w*.308,b+.058,b+.068,.196,.256);
    note('framed-print');
  }
  function disc(q,m,r,d,n=32){
    const points=[],uv=[];
    for(let j=0;j<n;j++){
      const x=cos(tau*j/n),y=sin(tau*j/n);
      points.push(q(r*x,r*y,d));uv.push([.5+.5*x,.5+.5*y]);
    }
    polygon(m,points,facing(q),1,uv);
  }
  function roundel(q,r,clock=false){
    // A recessed boss behind each bezel closes the side view at the wall.
    const n=r<.25?12:32;
    const p=(j,d)=>q(1.125*r*cos(tau*j/n),1.125*r*sin(tau*j/n),d);
    for(let j=0;j<n;j++){
      const normal=p(j+.5,0).map((x,i)=>x-q(0,0,0)[i]);
      polygon(bronze,[p(j,-.057),p(j+1,-.057),p(j+1,.037),p(j,.037)],normal);
    }
    disc(q,bronze,r*1.15,.037);disc(q,gold,r*1.085,.044);
    disc(q,clock?k.dial:k.medallion,r,.061);
    if(!clock)return;
    const hour=window.CZFrontenacClimate.hour??16.25;
    for(const [t,l] of [[hour/12,.53],[hour%1,.8]]){
      const p=u=>q(r*u*sin(t*tau),r*u*cos(t*tau),.089);
      beam(gold,p(-.1),p(l),.032);
    }
    disc(q,gold,.062,.119,12);note('station-clock');
  }
  function cornice(q,w,h){
    const n=Math.round(w/1.02);
    slab(q,cedar,-w/2,w/2,h-.205,h+.205,0,.121,.73);
    panel(q,k.band,-w/2,w/2,h-.135,h+.135,.123,[[0,0],[n,0],[n,1],[0,1]]);
    for(const s of [-1,1]){
      const a=h+s*.154;
      slab(q,gold,-w/2,w/2,a-.021,a+.021,.116,.179);
      slab(q,jade,-w/2,w/2,a+s*.043-.021,a+s*.043+.021,.085,.166);
    }
  }
  // Draped swags gather above the existing velvet curtains. Each edge is
  // swept with the same curve as the pleats, including the two tiebacks.
  function swag(q,r,h){
    const p=(i,v)=>{
      const u=i/32,fold=cos(i*1.95);
      return q((2*u-1)*r,h-v*(.185+.51*sin(u*PI)+.071*fold),.28+.046*fold+.017*v);
    };
    for(let i=0;i<32;i++)for(const [m,a,b] of [[wine,0,.91],[gold,.91,1]]){
      polygon(m,[p(i,a),p(i+1,a),p(i+1,b),p(i,b)],facing(q),.96+.26*cos(i*1.95));
    }
    slab(q,cedar,-r-.19,r+.19,h-.046,h+.124,.01,.361,.74);
    slab(q,gold,-r-.21,r+.21,h+.05,h+.094,.352,.389);
    for(const s of [-1,1]){
      const x=s*(r-.163);
      lathe(gold,...q(x,h-3.49,.206),[[.093,0],[.038,.154],[.063,.213],[.026,.267],[.024,.408]],8);
      roundel((u,v,d)=>q(x+u,h-3.08+v,.248+d),.099);
    }
    note('velvet-swag');
  }
  for(const x of [71.5,76.3,81,86,91])swag(wall(x,6,14.28),1.375,4.79);
  for(const z of [17,21.5,26,30.5,35])swag(wall(93.72,6,z,-1,0),1.34,4.82);
  cornice(wall(81,6,14.27),25.35,5.29);
  cornice(wall(93.73,6,26,-1,0),23.36,5.32);
  cornice(wall(68.33,6,26,1,0),23.36,5.32);
  // Gilded starburst in the lunette. Keep the ends below the curved soffit.
  const sun=wall(81,12.14,14.27);
  for(let i=0;i<48;i++){
    const p=(j,r)=>sun(r*cos(tau*j/48)*1.94,r*sin(tau*j/48),.023);
    polygon(i%2?jade:gold,[p(i-.39,.31),p(i,i%2?.56:.751),p(i+.39,.31)],facing(sun));
  }
  roundel(sun,.551);
  // Slim carved piers, with pairs of opaline sconces between the windows.
  for(const q of [...[73.92,78.65,83.51,88.51].map(x=>wall(x,6,14.27)),
    ...[19.25,23.75,28.25,32.75].map(z=>wall(93.73,6,z,-1,0))]){
    slab(q,jade,-.206,.206,.35,5.07,0,.067);
    slab(q,marble,-.138,.138,.66,4.78,.057,.089);
    for(const h of [.54,4.89]){
      slab(q,marble,-.317,.317,h-.134,h+.134,0,.127);
      slab(q,gold,-.341,.341,h-.028,h+.028,.126,.163);
    }
    slab(q,bronze,-.044,.044,2.31,3.43,.077,.163);
    for(const s of [-1,1]){
      beam(gold,q(0,2.42,.13),q(.235*s,2.73,.31),.044);
      lathe(gold,...q(.235*s,2.69,.31),[[.044,0],[.14,.12],[.14,.146]],10);
      lathe(lantern,...q(.235*s,2.83,.31),[[.099,0],[.125,.209],[0,.263]],10);
    }
  }
  // Gold inset rails make the folding screen read as joined panels.
  for(const x of [83.77,84.23]){
    for(const h of [6.415,8.622])cub(gold,x,h,25.75,.046,.043,15.5);
    for(let i=0;i<=10;i++){
      const z=18+i*1.55;
      cub(cedar,x,6.36,z,.093,2.341,.088,.55);
      for(const h of [6.45,7.4,8.44])cub(gold,x,h,z,.108,.16,.101);
    }
  }
  // The gallery has a coffered oak ceiling, a pair of landscape paintings
  // and an inset compass rose in the marble, clear of the site graphics.
  for(const z of [16.27,25.73]){
    const sign=z<20?1:-1;
    cornice(wall(61,6,z,0,sign),13.36,3.52);
    for(const x of [58.65,63.17]){
      const q=wall(x,6,z,0,sign);
      slab(q,cedar,-.281,.281,.384,3.33,0,.093,.48);
      slab(q,jade,-.218,.218,.49,3.23,.091,.119);
      for(const s of [-1,1])slab(q,gold,.17*s-.015,.17*s+.015,.61,3.12,.113,.132);
      roundel(wall(x,7.83,z+.128*sign,0,sign),.194);
    }
  }
  // The end beams sit inboard of the arch keystones.
  for(const x of [54.61,67.39])cub(cedar,x,9.774,21,.142,.226,9.46,.72);
  for(const z of [17,19,23,25]){
    cub(cedar,61,9.79,z,12.81,.19,.216,.66);
    cub(gold,61,9.768,z,12.81,.024,.067);
  }
  for(const x of [56.5,61,65.5]){
    cub(gold,x,9.712,21,.065,.031,9.26);
    for(const z of [18,24]){
      cub(jade,x,9.709,z,.42,.138,.42);
      cub(gold,x,9.685,z,.32,.034,.32);
    }
  }
  artwork(wall(67.68,8.01,18.41,-1,0),'winter',2.92,1.82);
  artwork(wall(54.32,7.98,24.19,1,0),'summer',2.43,1.52);
  disc((u,v,d)=>[58.6+u,6+d,20.5-v],k.medallion,1.34,.012,48);
  // Crypt exhibition. The rear print hangs above the three original
  // lanterns. The two shallow coin displays occupy solid walls between them.
  artwork(wall(54,2.37,48.27),'fort',4.32,2.7);
  for(const x of [50.9,57.1]){
    const q=wall(x,-1.5,48.27);
    slab(q,k.darkStone,-.31,.31,.35,4.05,0,.113);
    slab(q,k.ochreStone,-.23,.23,.57,3.85,.11,.14);
    for(const h of [.52,3.91])slab(q,marble,-.37,.37,h-.12,h+.12,0,.187);
    roundel(wall(x,1.51,48.409),.245);
  }
  for(const [x,z,sign] of [[47.27,52.8,1],[60.73,52.8,-1]]){
    const q=wall(x,-1.5,z,sign,0);
    slab(q,cedar,-1.51,1.51,.61,2.32,0,.097,.53);
    panel(q,jade,-1.46,1.46,.68,2.26,.101);
    panel(q,material,-.743,.743,1.627,2.19,.105,charts.collection);
    for(const v of [.635,1.12,1.557,2.279]){
      slab(q,bronze,-1.54,1.54,v-.043,v+.043,.085,.169);
      slab(q,gold,-1.54,1.54,v-.014,v+.014,.152,.177);
    }
    for(let j=-3;j<=3;j++)for(const h of [.907,1.35]){
      const coin=(u,v,d)=>q(j*.391+u,h+v,d+.109);
      disc(coin,j%2?gold:k.pipe,.161,.008,16);
      disc(coin,k.medallion,.141,.016,16);
      slab(q,bronze,j*.391-.029,j*.391+.029,h-.194,h-.139,.099,.134);
    }
    note('coin-collection');
  }
  artwork(wall(56.16,.176,77.68,0,-1),'FORT GIVRE',3.6,.675,false);
  for(const x of [50,58]){
    cornice(wall(x+(x===50?.506:-.506),0,59.5,x===50?1:-1,0),22.33,2.975);
    for(const z of [52,60]){
      const a=x===50?-1:1;
      beam(k.ochreStone,[x,1.96,z],[x+1.13*a,2.83,z],.29,.26);
      beam(k.ochreStone,[x+1.12*a,2.83,z],[x+2.74*a,3.55,z],.29,.26);
      cub(k.ochreStone,x+2.697*a,3.3,z,.26,.548,.55);
    }
  }
  // Station clocks and destination boards on the two facing gables. Their
  // lower edges clear the full stair, even on the uphill side of the roof.
  for(const [z,y,sign,label] of [[65.35,4.16,1,'CAP CRISTAL'],[88.65,-2.34,-1,'LE P’TIT GRELOT']]){
    const q=wall(83,y,z,0,sign);
    for(const s of [-1,1]){
      beam(jade,q(s*4.44,0,.036),q(0,1.91,.036),.097,.155);
      beam(gold,q(s*4.16,.034,.098),q(0,1.841,.098),.048);
      for(let i=0;i<6;i++){
        const x=s*(.82+i*.49);
        beam(cedar,q(x,0,.048),q(x,1.87-Math.abs(x)*.43,.048),.089);
      }
    }
    slab(q,jade,-4.31,4.31,-.126,.039,-.52,.094);
    slab(q,gold,-4.32,4.32,-.082,-.037,.088,.137);
    // Recess the lower platform's name in the pediment. A suspended sign
    // there would show its blank back against the skyline on the ascent.
    const lower=sign<0;
    roundel(wall(83,y+(lower?1.159:.824),z+.034*sign,0,sign),lower?.408:.606,true);
    artwork(wall(83,y+(lower?.19:-.48),z+.073*sign,0,sign),label,lower?3.12:4.07,lower?.585:.764,false);
    if(!lower)for(const x of [-3.28,3.28]){
      slab(q,jade,x-.13,x+.13,-.77,-.11,-.401,.045);
      beam(gold,q(x,-.663,-.01),q(x*.82,-.117,-.01),.079);
    }
  }
  // Closed ticket window beside the bottom landing. A brass grille and
  // counter sit against the wall, between the existing sconce and portal.
  const booth=wall(86.73,-7,93.26,-1,0);
  slab(booth,cedar,-1.334,1.334,.417,2.789,0,.085,.63);
  panel(booth,k.darkGlass,-1.19,1.19,1.02,2.25,.091);
  for(let i=-6;i<=6;i++){
    const x=i*.176;
    beam(gold,booth(x,Math.abs(i)<2?1.44:1.04,.114),booth(x,2.246,.114),.027);
  }
  for(const h of [1.43,1.88,2.247])slab(booth,gold,-1.24,1.24,h-.017,h+.017,.1,.13);
  slab(booth,marble,-1.39,1.39,.947,1.024,0,.156);
  panel(booth,material,-1.17,1.17,2.289,2.724,.09,charts.BILLETS);
  note('guichet');
  artwork(wall(79.27,-5.48,93.32,1,0),'railway',2.52,1.575,false);
  artwork(wall(79.27,8.14,42.78,1,0),'timetable',2.64,.99,false);
  artwork(wall(86.73,7.64,42.93,-1,0),'railway',2.79,1.744,false);
  // Cast return sheave on the upper platform. The twin cables descend
  // along the roof beneath the shaft's timber trusses to a second sheave.
  function sheave(z,y){
    cub(iron,83,y+.246,z,7.5,.267,.32);
    lathe(bronze,83,y,z,[[.02,-.152],[.26,-.152],[.28,-.106],[.24,.306]],24);
    lathe(wine,83,y,z,[[.942,.112],[1.11,.112],[1.11,.074],[1.047,.033],[1.047,-.033],
      [1.11,-.074],[1.11,-.112],[.942,-.112],[.942,.112]],36);
    lathe(gold,83,y,z,[[1.088,-.116],[1.113,-.116],[1.113,-.076]],36);
    for(let j=0;j<12;j++){
      const a=j*tau/12,p=r=>[83+r*cos(a),y,z+r*sin(a)];
      beam(wine,p(.216),p(.972),.106,.127);
      lathe(gold,...p(.871),[[.048,-.09],[.048,-.053]],6);
    }
    note('return-sheave');
  }
  sheave(40.26,9.15);sheave(63.22,3.15);
  for(const x of [81.925,84.075]){
    const cable=[[x,9.15,40.26],[x,9.15,48.4],[x,3.15,59],[x,3.15,63.22]];
    for(let i=0;i<3;i++)beam(iron,cable[i],cable[i+1],.058);
    for(const [u,y,z] of cable.slice(1,3)){
      cub(iron,u,y+.032,z,.15,.472,.156);
      cub(gold,u,y-.041,z,.216,.115,.184);
    }
  }
  // The wall-mounted conduits and railings follow the actual centreline of
  // each stair. Stop short of the portal jambs and their projecting stones.
  for(const {id,a,b,depth} of layout.walls){
    if(!/^(service|incline|upper-track|ticket-hall|junction|station)-[xz][01]-/.test(id))continue;
    const {q,len}=frame(a,b),s=/-x0-|-z1-/.test(id)?1:-1;
    const point=(u,v,d)=>q(u,v,s*(d+depth*.5));
    const slope=a[1]!==b[1];
    for(const h of [2.87,3.031,...(slope?[1.05]:[])]){
      const rail=h<2;
      beam(rail?gold:bronze,point(.05,h,.094),point(len-.05,h,.094),rail?.076:.105);
      const segments=Math.ceil(len/1.8);
      for(let j=0;j<=segments;j++){
        const u=.127+(len-.254)*j/segments;
        beam(iron,point(u,h,-.01),point(u,h,.167),rail?.091:.139);
      }
    }
  }
  for(const f of layout.floors){
    if(f.surface!=='funicular_shaft_reverb')continue;
    const n=Math.ceil((f.z1-f.z0)/.44);
    for(let j=0;j<n;j++){
      const z=f.z0+(f.z1-f.z0)*(j+.5)/n,y=layout.grade(f,83,z);
      for(const s of [-1,1]){
        cub(iron,83+s*1.043,y+.085,z,.095,.024,.128);
        cub(gold,83+s*1.044,y+.109,z,.049,.025,.049);
      }
    }
  }
}

export { frontenacInteriors };
