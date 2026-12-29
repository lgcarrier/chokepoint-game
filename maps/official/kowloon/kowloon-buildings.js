import { kowloonFrame } from './kowloon-art.js';

// The near shop windows and the distant housing blocks share one set of
// curtain / shop display prints. The street-facing frames and sills are 3D.
// Daylight still shades the shop walls; only the occupied rooms emit light.
function kowloonStreetPrints(T,random){
  function sheet(width,height){
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    return canvas.getContext('2d');
  }
  function texture(c,repeat=false){
    const map=new T.CanvasTexture(c.canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=6;
    if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  function rect(c,color,x,y,w,h){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function fade(c,x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  // Keep decoration on its own stream. The street layout seed also selects
  // awning sizes and rain shelter polygons, which must stay in sync.
  let seed=0x4fa9;
  const detail=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function oval(c,ink,x,y,w,h,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=ink;c.fill();
  }
  function stroke(c,ink,width,...points){
    c.beginPath();for(const point of points)c.lineTo(...point);
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  const flats=sheet(2048,1536);
  for(let cell=0;cell<16;cell++){
    const c=flats,cool=cell===12||cell===13,lit=cell>=8,shop=cell>13;
    c.save();c.translate(cell%4*512,Math.floor(cell/4)*256);
    c.beginPath();c.rect(0,0,512,256);c.clip();
    const hue=lit?(cool?185:32+random()*6):196+random()*28;
    const saturation=lit?(cool?24:65):17;
    const light=lit?68+random()*10:15+random()*11;
    // Curtains collect more light at the rounded edges of their folds.
    for(let x=0;x<512;x+=2){
      const fold=Math.sin(x*.19+cell+Math.sin(x*.1))+.43*Math.cos(x*.35);
      const l=light+fold*(lit?6:2)+4*Math.sin(x*.043+cell)-9*Math.pow((x-256)/256,2);
      rect(c,'hsl('+hue+','+saturation+'%,'+l+'%)',x,0,2,256);
    }
    if(shop){
      // Apothecary jars and bottles on timber shelves, with hanging tags.
      for(let y=98;y<256;y+=72){
        rect(c,'#30271e',0,y,512,7);
        rect(c,'#d69b58',0,y+1,512,1);
        rect(c,fade(c,0,y+7,0,y+23,'#1a0f0790','#25150e00'),0,y+7,512,16);
        for(let x=14;x<481;x+=26){
          const bottle=random()>.58,h=(bottle?43:23)+random()*14;
          const glass=['#365951','#9c4d2a','#683638','#cb7a30','#725938'][Math.floor(random()*5)];
          rect(c,fade(c,x,0,x+19,0,'#211712',glass,glass,'#36271c'),x,y-h,19,h);
          rect(c,'#442c22',x+(bottle?4:0),y-h-6,bottle?11:19,6);
          rect(c,'#c6a350',x+(bottle?4:0),y-h-2,bottle?11:19,1);
          rect(c,'#f1ce93',x,y-h*.68,19,h*.49);
          rect(c,'#5b2820',x+4,y-h*.46,11,1);
          rect(c,'#5b2820',x+4,y-h*.46+2,9,1);
          oval(c,'#962817',x+9,y-h*.58,3,2);
          rect(c,'#fff7db77',x+2,y-h+2,2,h-5);
        }
      }
      c.font='bold 21px sans-serif';c.textAlign='center';
      for(const [i,name] of (cell===14?['花茶','烏龍','普洱']:['海味','蝦米','乾貝']).entries()){
        const x=30+174*i;
        rect(c,'#ad352c',x,0,32,69);rect(c,'#e8c492',x,63,32,3);
        c.fillStyle='#fff3d4';
        [...name].forEach((ch,j)=>c.fillText(ch,x+16,29+24*j));
      }
    }else{
      if(cell%3===1){
        const base=58+random()*139;
        for(let y=0;y<base;y+=7)rect(c,'#08162566',0,y,512,3.5);
        rect(c,'#0a111abb',0,base,512,5);
      }
      const closed=cell%4;
      rect(c,'#16232f88',closed*128,0,128,256);
      if(cell%3===2){
        // Leave a few silhouettes in front of the light.
        const x=75+random()*307;
        rect(c,'#1a2028b8',x,190,49,66);
        for(let k=0;k<13;k++){
          c.beginPath();c.ellipse(x+24+(random()-.5)*60,188-random()*28,7,29,random()*3,0,Math.PI*2);
          c.fillStyle='#12222ba5';c.fill();
        }
      }
    }
    for(const x of [42,73,364]){
      c.beginPath();c.moveTo(x,0);c.lineTo(x+15,0);c.lineTo(x+99,256);c.lineTo(x+84,256);
      c.fillStyle='#ccebff13';c.fill();
    }
    rect(c,fade(c,0,0,0,256,'#070911ae','#080c1400','#080c140a','#02050973'),0,0,512,256);
    for(const x of [0,128,256,384,505]){
      rect(c,'#14202a',x,0,7,256);rect(c,'#7d8782',x+6,0,1,256);
    }
    for(const y of [0,shop?77:60,248]){
      rect(c,'#182229',0,y,512,8);rect(c,'#5e706e',0,y+7,512,1);
    }
    c.restore();
  }
  // Shop windows at street level and four deeper interiors higher up.
  // Keep these inside their own cells so distant windows never sample them.
  for(let i=0;i<8;i++){
    const c=flats;
    c.save();c.translate(i%4*512,1024+Math.floor(i/4)*256);
    c.beginPath();c.rect(0,0,512,256);c.clip();
    const cafe=i<4,cool=i===3||i===5;
    const light=cool?'#c5fbff':'#fff0af',ink=cool?'#192d39':'#352121';
    rect(c,fade(c,0,0,0,255,ink,cool?'#75abb2':'#d08443',light,ink),0,0,512,256);
    // Receding beam grid, ceiling lamps, and shapes behind the glass.
    for(let x=-292;x<900;x+=96)
      stroke(c,'#11090870',5,[x,0],[x*.48+133,64]);
    for(let x=5;x<512;x+=31)rect(c,'#10172240',x,72,4,170);
    rect(c,ink,0,189,512,67);
    for(let x=0;x<512;x+=47){
      const h=8+detail()*34;
      rect(c,ink,x,191-h,27,h);
      rect(c,ink,x+9,182-h,9,10);
    }
    for(const x of cafe?[86,268,426]:[176,366]){
      const y=cafe?47:51+detail()*41;
      rect(c,ink,x-1,0,2,y);oval(c,light,x,y+6,10,12);
      oval(c,i%2?'#8f3624':ink,x,y-2,22,10);
      oval(c,light,x,y+3,22,4);
      const halo=c.createRadialGradient(x,y,2,x,y,65);
      halo.addColorStop(0,'#ffe79191');halo.addColorStop(1,'#fff2b900');
      rect(c,halo,x-65,y-65,130,130);
    }
    if(i===0||i===3){
      // Trays of buns or stacks of ceramic bowls.
      for(const y of [119,180,236]){
        rect(c,'#1f1814',0,y,512,10);rect(c,light,0,y+9,512,3);
        for(let x=29;x<512;x+=55){
          if(i===0){
            for(const dx of [-10,8,0]){
              const Y=y-(dx?12:30);
              oval(c,'#703316',x+dx,Y+2,16,12);oval(c,'#f2a550',x+dx,Y,16,11);
              for(let j=0;j<8;j++)oval(c,light,x+dx-9+detail()*18,Y-detail()*9,2,1,.7);
            }
          }else for(let d=0;d<5;d++){
            const Y=y-11-d*6;
            oval(c,'#88acb5',x,Y,21,12);oval(c,'#143553',x,Y-4,21,8);
          }
        }
      }
    }else if(cafe){
      rect(c,i===1?'#841d15':'#123a37',0,105,512,73);
      for(const y of [109,171])rect(c,'#f1cd80',0,y,512,3);
      c.fillStyle=light;c.font='bold 40px "PingFang HK", sans-serif';c.textAlign='center';
      [...(i===1?'港式奶茶':'龍井香片')].forEach((ch,j)=>c.fillText(ch,64+j*128,155));
    }else{
      const left=35+detail()*127,right=330+detail()*147;
      for(let x=0;x<512;x+=4)if(x<left||x>right)
        rect(c,'rgba(23,26,36,'+(.52+.19*Math.cos(x*.21))+')',x,0,4,256);
      for(let j=0;j<18;j++)oval(c,ink,left+detail()*96,189-detail()*41,7,27,detail()*3);
    }
    for(const x of [0,128,256,384,504])rect(c,'#101d23',x,0,8,256);
    for(const y of [0,60,248])rect(c,'#16222a',0,y,512,8);
    rect(c,fade(c,0,0,0,256,'#061222ac','#17071000','#0d213222','#02091097'),0,0,512,256);
    for(const x of [21,306,329])stroke(c,'#ceffff16',17,[x,0],[x+100,256]);
    c.restore();
  }
  const glazing=texture(flats);
  const windows=new T.MeshStandardMaterial({name:'kowloon-tenement-glazing',map:glazing,emissiveMap:glazing,
    emissive:0xffffff,emissiveIntensity:1.24,roughness:.32,metalness:.12,vertexColors:true});
  const city=sheet(2048,2048),light=sheet(2048,2048);
  rect(light,'black',0,0,2048,2048);
  // Each atlas cell is one 4.1 × 3.1 m apartment, repeated whole so there
  // are no chopped-off windows at tower corners or on the last storey.
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=i*256,y=j*256,lit=random()<.24,k=lit?8+Math.floor(random()*6):Math.floor(random()*8);
    rect(city,'hsl('+(180+random()*35)+',10%,'+(39+random()*10)+'%)',x,y,256,256);
    rect(city,fade(city,0,y,0,y+256,'#0a121780','#15212610','#17202346'),x,y,256,256);
    rect(city,'#15222d',x+26,y+48,204,133);
    rect(city,'#8d948c',x+21,y+181,214,6);
    rect(city,'#313c49',x,y,8,256);
    rect(city,'#303d47',x+13,y,3,256);
    for(const c of lit?[city,light]:[city])
      c.drawImage(flats.canvas,k%4*512,Math.floor(k/4)*256,512,256,x+31,y+59,194,118);
    // Shadowed spandrels, drain pipes and small screened service balconies
    // stay inside a whole apartment chart on distant towers.
    rect(city,'#1e2e36',x,y+246,256,10);
    rect(city,'#869184',x,y+246,256,2);
    for(let p=0;p<17;p++)rect(city,'#24171330',x+22+detail()*193,y+187,1+detail()*5,detail()*46);
    if((i+j*3)%5<2)for(const c of lit?[city,light]:[city]){
      for(let u=28;u<230;u+=13)rect(c,'#1a2a33',x+u,y+137,3,45);
      rect(c,'#121c23',x+23,y+134,209,6);
      rect(c,'#6f8684',x+23,y+134,209,2);
    }
    if(random()>.5){
      rect(city,'#26313a',x+39,y+195,59,47);
      rect(city,'#94a0a0',x+39,y+192,57,40);
      rect(city,'#273236',x+46,y+200,31,24);
    }
  }
  const towers=new T.MeshStandardMaterial({name:'kowloon-housing-estates',map:texture(city,true),emissiveMap:texture(light,true),
    emissive:0xffeace,emissiveIntensity:.85,roughness:.82,vertexColors:true});
  // Corrugated shop shutters, condenser fascia and paper notices share
  // the same weathered sheet. Scratches are concentrated at the tracks.
  const metal=sheet(1024,1024);
  rect(metal,'#6b7069',0,0,1024,1024);
  for(let y=0;y<768;y+=24){
    rect(metal,fade(metal,0,y,0,y+24,'#313d46','#93a09e','#727f85','#68747a','#263540'),0,y,1024,24);
    rect(metal,'#dce7dc9c',0,y+4,1024,1);
  }
  for(let i=0;i<5800;i++){
    const x=random()*1024,y=random()*768;
    rect(metal,i%2?'#18282d23':'#cdcfb623',x,y,random()*9,random()*3);
    if(x<65||x>959||y>660)rect(metal,'#6630192b',x,y,random()*6,random()*42);
  }
  rect(metal,fade(metal,0,0,0,768,'#060d1dbb','#080e1a00','#15203111','#0d151d62'),0,0,1024,768);
  for(const side of [0,1024])rect(metal,fade(metal,side,0,512,0,'#0f1824bd','#12213520','#12213500'),0,0,1024,768);
  rect(metal,'#c6c5b6',0,768,448,256);
  for(let y=793;y<990;y+=6)rect(metal,'#566269',268,y,149,3);
  metal.save();metal.translate(132,895);
  for(const r of [112,104]){
    metal.beginPath();metal.arc(0,0,r,0,Math.PI*2);
    metal.fillStyle=r===112?'#939593':'#13212a';metal.fill();
  }
  for(let i=0;i<5;i++){
    metal.rotate(Math.PI*2/5);
    metal.beginPath();metal.ellipse(14,49,28,52,-.51,0,2*Math.PI);
    metal.fillStyle='#435259';metal.fill();
  }
  metal.lineWidth=2.5;metal.strokeStyle='#959e9d';
  for(let r=16;r<104;r+=9){
    metal.beginPath();metal.arc(0,0,r,0,2*Math.PI);metal.stroke();
  }
  for(let i=0;i<8;i++){
    metal.rotate(Math.PI/4);rect(metal,'#798486',0,0,3,104);
  }
  metal.restore();
  for(const [i,title] of ['招租','洗衣','鮮貨','招工'].entries()){
    const x=456+i*142;
    rect(metal,['#e2cc97','#b1cccb','#fbce7c','#dcc0aa'][i],x,775,135,235);
    metal.fillStyle=i%2?'#234451':'#8b2623';metal.textAlign='center';metal.font='bold 53px sans-serif';
    metal.fillText(title,x+68,843);
    rect(metal,'#684d3b',x+10,855,115,4);
    for(let y=870;y<990;y+=14)rect(metal,'#543f38',x+12,y,70+random()*39,4);
  }
  const hardware=new T.MeshStandardMaterial({name:'kowloon-shop-hardware',map:texture(metal),roughness:.64,
    metalness:.27,vertexColors:true});
  const enamel=sheet(2048,1024);
  for(let i=0;i<4;i++){
    const c=enamel;
    c.save();c.translate(i*512,0);c.beginPath();c.rect(0,0,512,1024);c.clip();
    // Hand-painted lettering, a leaping carp, and rising sun over the harbour.
    rect(c,['#357b77','#842e2b','#4e708c','#737462'][i],0,0,512,512);
    const gold='#ffd59c';
    if(i===0||i===3){
      for(const y of [134,148,332,346])rect(c,gold,0,y,512,5);
      c.font='bold 87px "PingFang HK", sans-serif';c.fillStyle=gold;c.textAlign='center';
      c.fillText(i?'歡迎光臨':'本地鮮貨',256,265);
      c.font='bold 27px sans-serif';c.fillText(i?'W E L C O M E':'K O W L O O N',256,311);
    }else if(i===1){
      c.save();c.translate(256,239);c.scale(1,1.65);c.rotate(-.35);
      oval(c,gold,5,0,121,47);oval(c,'#af4b34',80,-11,12,12);
      stroke(c,gold,19,[-91,0],[-162,-36],[-149,0],[-162,36],[-91,0]);
      for(const x of [-57,-32,-7,18,43])for(const y of [-20,0,20]){
        c.beginPath();c.arc(x+Math.abs(y)*.55,y,12,-.9,.9);c.strokeStyle='#b84b37';c.lineWidth=4;c.stroke();
      }
      c.restore();
    }else{
      oval(c,'#ffba67',269,228,96,157);
      for(let x=0;x<512;){
        const w=8+18*detail(),h=detail()*143;
        rect(c,'#253f52',x,324-h,w,152+h);
        for(let y=333-h;y<322;y+=14)rect(c,'#e19658',x+2,y,w*.44,4);
        x+=w-.5;
      }
      for(let j=0;j<97;j++)rect(c,gold,detail()*512,345+detail()*91,8+detail()*71,2);
    }
    // Composite the shared corrugation only after the paintwork.
    c.globalCompositeOperation='multiply';
    c.drawImage(metal.canvas,0,0,1024,768,0,0,512,512);
    c.globalCompositeOperation='source-over';
    for(let y=3;y<512;y+=16)rect(c,'#e3e1db56',0,y,512,2);
    // One weathered panel per bay. Runoff starts at sills and pipe clips.
    rect(c,['#c99683','#b4bab2','#799e94','#c6af7e'][i],0,512,512,512);
    if(i===1||i===2){
      for(let y=512;y<1024;y+=22)for(let x=0;x<512;x+=12){
        rect(c,'#1b212735',x,y,12,1);rect(c,'#2625213c',x,y,1,22);
        rect(c,detail()>.52?'#230e100d':'#f3ecc710',x+1,y+1,11,21);
      }
    }
    for(let j=0;j<114;j++){
      const x=detail()*512,y=detail()>.23?859:512;
      const h=28+detail()*137;
      rect(c,fade(c,0,y,0,y+h,'#2a1a1236','#3a311300'),x,y,detail()*13,h);
    }
    for(let j=0;j<9000;j++)rect(c,j%2?'#1f120f23':'#ffeecc29',detail()*512,512+detail()*512,1+detail()*3,1+detail()*3);
    rect(c,fade(c,0,512,512,512,'#120e1374','#18142a09','#27101700','#17151959'),0,512,512,512);
    rect(c,fade(c,0,858,0,980,'#0b1c286a','#26221100'),57,858,398,122);
    c.restore();
  }
  const facade=new T.MeshStandardMaterial({name:'kowloon-enamel',map:texture(enamel),roughness:.74,vertexColors:true});
  // Railings and window-box ferns share a cutout chart. Pair the foliage
  // planes at different angles and depths to keep the silhouettes in motion.
  const rail=sheet(1024,512);
  for(let x=2;x<1024;x+=32){
    rect(rail,'#303937',x,0,7,256);rect(rail,'#98a696',x,0,2,256);
    stroke(rail,'#596958',5,[x,36],[x+32,91],[x,157],[x+32,212]);
  }
  for(const y of [3,36,209,249])rect(rail,'#46515a',0,y,1024,7);
  for(let j=0;j<2;j++)for(let i=0;i<45;i++){
    const x=j*512+90+detail()*330,y=491-detail()*108;
    const end=x+(detail()-.5)*160,h=277+detail()*120;
    stroke(rail,'#567637',3,[x,512],[x,y],[end,h]);
    for(let k=0;k<7;k++){
      const u=k/7;
      oval(rail,['#5b8d51','#9dac45','#276248','#90bb71'][i%4],
        x+(end-x)*u+15*(k%2?1:-1),y+(h-y)*u,10+detail()*8,22,k%2?.99:-.99);
    }
    if(j&&i%3===2)oval(rail,'#e5625e',end,h,9,9);
  }
  const fretwork=new T.MeshStandardMaterial({name:'kowloon-balcony-detail',map:texture(rail),
    side:T.DoubleSide,alphaTest:.39,vertexColors:true});
  return {windows,towers,hardware,facade,fretwork};
}

function dressKowloonBuildings({G,T,draw:main,high,kit,layout,lamps,glow:emit,sign},lids){
  let seed=0x168abc;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(random()*list.length)];
  const {windows,towers,hardware,facade,fretwork}=kowloonStreetPrints(T,random);
  function paint(name,color,cloth=false){
    const mat=cloth?kit.canvas.clone():kit.concrete.clone();
    mat.name='kowloon-'+name;mat.vertexColors=true;
    mat.color.multiply(new T.Color(color));
    return mat;
  }
  const peach=paint('rose-render',0xffc1aa),jade=paint('jade-render',0xb4ffdf);
  const ochre=paint('saffron',0xffc271,true);
  const fabrics=[kit.green,kit.red,kit.canvas,ochre];
  const neon={pink:0xff3b9a,cyan:0x33e6ff,amber:0xffad4c,white:0xc3ebff};
  // Keep the original number of glyphs per tube and advertise the trade.
  const blades=[['客房出租','pink'],['港式奶茶','cyan'],['典當舖','amber'],['港式點心','pink'],
    ['茶葉批發','cyan'],['電影放映','pink'],['明爐燒味','amber'],['手打魚蛋','cyan'],
    ['海味乾貨','pink'],['中西藥房','cyan'],['男士理髮','amber'],['旅客住宿','cyan']];
  const shopNames=[['鮮魚','pink'],['雜貨舖','amber'],['凍檸檬茶','cyan'],['粥品','amber'],
    ['港式茶餐廳','pink'],['冰飲','cyan'],['蛋撻酥餅','white']];
  let bladeNo=0,signNo=0;
  const uv=(u=0,v=0,U=1,V=1)=>[[u,v],[U,v],[U,V],[u,V]];
  const chart=(x,y,w,h,size=1024)=>uv((x+2)/size,1-(y+h-2)/size,(x+w-2)/size,1-(y+2)/size);
  const paneUV=i=>uv((i%4+.006)/4,(5-Math.floor(i/4)+.01)/6,(i%4+.994)/4,(6-Math.floor(i/4)-.01)/6);
  const enamelUV=(i,panel=false)=>uv((i+.005)/4,panel?.003:.503,(i+.995)/4,panel?.497:.997);
  // The street above the station continues behind the transit parapet.
  // Keep its entire structure in the upper batch for the cutaway.
  const rear=[
    {a:[57.7,0,46.8],b:[57.7,0,72.9],depth:.46,height:17.4,inward:[-1,0,0]},
    {a:[62,0,73.2],b:[62,0,82],depth:.46,height:15.6,inward:[-1,0,0]},
    {a:[9,0,54.8],b:[16.2,0,54.8],depth:.46,height:15.2,inward:[0,0,1]},
    {a:[22,0,54.8],b:[33,0,54.8],depth:.46,height:18.35,inward:[0,0,1]},
  ];
  const streets=[...layout.walls.filter(w=>w.kind==='shop'),...rear];
  for(const wall of streets){
    const {a,b,height,inward}=wall,[nx,,nz]=inward;
    const background=rear.includes(wall),draw=background?high:main,glow=background?()=>{}:emit;
    if(background){
      const {len,slab}=kowloonFrame(a,b,high);
      slab(kit.concrete,0,len,-.08,height,-.23,.23);
      slab(kit.stone,0,len,0,.35,-.26,.26);
    }
    const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
    if(length<.68)continue;
    // 'u' always reads left to right as seen from the pavement.
    const origin=nz-nx>0?a:b;
    const corner=p=>streets.some(other=>other!==wall&&other.inward[0]!==nx&&
      [other.a,other.b].some(end=>Math.hypot(p[0]-end[0],p[2]-end[2])<.1));
    const leftTurn=corner(origin),rightTurn=corner(origin===a?b:a);
    const pos=(u,y,d)=>[origin[0]+u*nz+(d+wall.depth*.5)*nx,a[1]+y,origin[2]-u*nx+(d+wall.depth*.5)*nz];
    function box(batch,mat,u,y,d,w,h,t,shade=1){
      const [x,Y,z]=pos(u,y,d),rx=(nx?t:w)*.5,rz=(nx?w:t)*.5;
      batch.box(mat,[x-rx,Y,z-rz],[x+rx,Y+h,z+rz],shade);
    }
    const plate=(batch,mat,u,y,d,w,h,coords,shade=1)=>batch.polygon(mat,[
      pos(u-w/2,y,d),pos(u+w/2,y,d),pos(u+w/2,y+h,d),pos(u-w/2,y+h,d)],inward,shade,coords);
    const street=(...args)=>box(draw,...args),upper=(...args)=>box(high,...args);
    const lintel=4.15;
    // The underside remains visible under the fabric. Each folded section
    // uses the same ridge and outer hem as the rain cover surface.
    function awning(u,width){
      const mat=pick(fabrics),striped=random()<.48,span=1.03+random()*.54;
      const edge=2.77+random()*.11;
      const left=u-width*.5,right=u+width*.5;
      const roof=[pos(left,3.22,.05),pos(right,3.22,.05),pos(right,edge,span),pos(left,edge,span)];
      // The freestanding stalls supply their own canopy where they run
      // directly up against a storefront recessed into the market lane.
      const [x,,z]=pos(u,0,span/2),rx=(nx?span:width)/2,rz=(nx?width:span)/2;
      if(layout.props.some(p=>p.kind==='stall'&&Math.abs(p.position[0]-x)<rx+1.12&&
        Math.abs(p.position[2]-z)<rz+2))return;
      layout.rainFaces.push(roof);
      const n=Math.ceil(width/.3);
      for(let j=0;j<n;j++){
        const l=left+width*j/n,r=left+width*(j+1)/n;
        const paint=striped&&j%2===0?(mat===kit.canvas?kit.green:kit.canvas):mat;
        const sides=paint.side===T.DoubleSide?[1]:[1,-1];
        for(const side of sides)draw.polygon(paint,[
          pos(l,3.22,.05),pos(r,3.22,.05),pos(r,edge,span),pos(l,edge,span)],
          [0,side,0],side>0?.91+.07*(j%2):.69);
        const mid=(l+r)*.5;
        draw.polygon(paint,[pos(l,edge,span),pos(r,edge,span),pos(r,edge-.164,span+.016),
          pos(mid,edge-.224,span+.02),pos(l,edge-.164,span+.016)],inward);
        // The canvas rolls around the outside cord. Split the piping at
        // each notch rather than stretching a straight line across the hem.
        for(const end of [l,r])draw.polygon(kit.canvas,[pos(end,edge-.164,span+.019),
          pos(mid,edge-.224,span+.023),pos(mid,edge-.242,span+.023),pos(end,edge-.182,span+.019)],inward);
      }
      for(const j of [left+.045,right-.045]){
        draw.beam(kit.steel,pos(j,2.51,.09),pos(j,edge-.045,span-.05),.042);
        draw.beam(kit.iron,pos(j,3.18,.06),pos(j,edge-.03,span-.06),.036);
      }
      street(kit.iron,u,edge-.05,span-.05,width,.048,.044);
      if(random()>.32){
        street(kit.iron,u,2.68,.24,width*.52,.083,.31);
        street(kit.white,u,2.655,.29,width*.48,.045,.062);
        lamps.push([...pos(u,2.55,.67),0xffcf90,.52,5]);
      }
    }
    function shop(u,width,number){
      const open=number%4===1;
      const w=width-.6;
      street(kit.iron,u,.355,.044,w+.14,2.4,.085);
      if(open){
        const jars=pick([14,15]);
        const shop=number%3===0?jars:[15,19,17,14,17,18,16][signNo%shopNames.length];
        plate(draw,windows,u,.56,.095,w,1.94,paneUV(shop));
        for(const offset of [-1,0,1])street(kit.steel,u+offset*w*.25,.54,.117,.039,2,.06);
        street(kit.wood,u,.358,.085,w,.21,.15);
        for(const y of [.55,1.99,2.48])street(kit.chrome,u,y,.109,w,.033,.041);
        street(kit.wood,u-w*.125,.58,.133,w*.25,.126,.046);
        street(kit.chrome,u-.08,1.1,.142,.029,.49,.049);
        street(kit.steel,u+w*.125,.561,.109,.43,.33,.04);
        plate(draw,hardware,u+w*.125,1.37,.136,.27,.47,chart(456+(number%2?3:2)*142,775,135,235),1.24);
      }else{
        const plain=number%3===0,roller=plain?hardware:facade;
        const colors=plain?chart(0,0,1024,768):enamelUV((number+signNo)%4);
        plate(draw,roller,u,.38,.09,w,2.21,colors,(plain?.68:1.03)+random()*.5);
        street(kit.steel,u,.356,.118,w,.082,.074);
        for(const side of [-1,1]){
          const x=u+side*w*.32;
          street(kit.iron,x,.86,.12,.214,.032,.063);
          for(const i of [-1,1])street(kit.iron,x+i*.097,.85,.121,.026,.064,.055);
        }
        if(random()>.31){
          const x=u+(random()-.5)*w*.65;
          const side=x>u?1:-1;
          plate(draw,hardware,plain?x:u+side*w*.39,1.26,.097,.236,.39,chart(456+Math.floor(random()*4)*142,775,135,235),1.5);
        }
        if(plain){
          // A concertina screen on the lightless service entrances.
          const sections=Math.max(1,Math.round(w/1.66)),step=w/sections;
          for(let j=0;j<sections;j++){
            const X=u-w/2+step*(j+.5);
            for(const y of [.45,1.46])
              plate(draw,fretwork,X,y,.155,step,1.01,uv(.003,.505,.36,.995),.83);
            street(kit.iron,X-step*.5,.42,.159,.048,2.12,.05);
          }
          for(const y of [.447,1.43,2.47])street(kit.steel,u,y,.157,w,.058,.045);
        }
      }
      for(const side of [-1,1])street(kit.steel,u+side*w*.5,.355,.098,.084,2.32,.127,.84);
      street(kit.iron,u,2.56,.127,w+.16,.15,.123);
      if(number%4!==3)awning(u,w+.27);
      if(number%3!==0){
        const [name,color]=shopNames[signNo++%shopNames.length];
        const y=number%4===3?2.77:3.28,W=Math.min(w+.1,2.54+random()*.59);
        street(kit.iron,u,y-.048,.135,W+.11,.86,.27);
        plate(draw,sign(name,color),u,y,.28,W,.76,uv());
        lamps.push([...pos(u,y+.23,.62),neon[color],.78,7.5]);
        glow(...pos(u,y+.38,.31),neon[color],1.9);
      }else{
        for(let j=0;j<6;j++)street(kit.steel,u,3.36+j*.092,.17,w,.044,.23,.74);
      }
      const x=u-width*.5+.198;
      street(kit.steel,x,1.06,.094,.25,.39,.16);
      street(kit.rubber,x,1.21,.18,.167,.079,.015);
      street(kit.iron,x,1.45,.089,.043,1.26,.046);
    }
    function blade(u){
      const [name,color]=blades[bladeNo++%blades.length];
      const foot=4.26+random()*1.7,w=1.02+random()*.48,h=w*3.51,d=.68+w*.5;
      for(const y of [foot+.34,foot+h-.39]){
        upper(kit.iron,u,y,.36,.115,.094,.7);
        high.beam(kit.iron,pos(u,y+.46,.018),pos(u,y+.05,.63),.051);
        upper(kit.steel,u,y-.07,.065,.168,.61,.078);
      }
      upper(kit.iron,u,foot,d,.167,h,w);
      for(const side of [-1,1]){
        const face=(y,s)=>pos(u+side*.097,y,d-side*s*(w/2-.044));
        high.polygon(sign(name,color,true),[face(foot+.055,-1),face(foot+.055,1),
          face(foot+h-.055,1),face(foot+h-.055,-1)],[side*nz,0,-side*nx],1,uv());
      }
      upper(kit[color],u,foot+.055,d+w*.5+.002,.039,h-.11,.014);
      lamps.push([...pos(u,foot+.74,d),neon[color],1.5,10]);
    }
    function compressor(u,y,d,outlet){
      upper(kit.concrete,u,y,d+.205,.88,.51,.395,1.35);
      plate(high,hardware,u,y+.008,d+.409,.865,.49,chart(0,768,448,256),1.28);
      for(const side of [-1,1]){
        const x=u+side*.31;
        upper(kit.steel,x,y-.044,d+.21,.048,.046,.46);
        high.beam(kit.steel,pos(x,y-.27,d),pos(x,y-.023,d+.33),.038);
      }
      // Return the drain line to this bay's paired risers.
      high.beam(kit.steel,pos(u-.43,y+.197,d+.08),pos(outlet,y+.123,d+.08),.051);
    }
    function dryingRack(u,y,w,d){
      for(const s of [-1,1])upper(kit.steel,u+s*w*.49,y,d*.5,.052,.05,d);
      upper(kit.chrome,u,y,d,w,.039,.039);
      // Garment count follows the original bay pitch, even when a grille
      // narrows the visible opening.
      const n=Math.max(3,Math.floor(width*.69/.54)),step=w/n;
      for(let i=0;i<n;i++){
        const x=u-w*.5+(i+.5)*step,H=.44+random()*.42,dy=random()*.06;
        const mat=pick(fabrics),W=step*.396;
        for(let k=0;k<4;k++){
          const a=x-W+k*.5*W,b=a+W*.5;
          const p=j=>d+.033+.037*(j%2);
          // Short sleeves between longer hanging towels.
          const shirt=(i+Math.floor(u))%3===0,hem=shirt&&(k===0||k===3)?H*.39:H;
          const taper=j=>shirt?(2-j)*W*.11:0;
          high.polygon(mat,[pos(a,y+.043,p(k)),pos(b,y+.043,p(k+1)),
            pos(b+dy+taper(k+1),y-hem+.021*(k%2),p(k+1)+.09),
            pos(a+dy+taper(k),y-hem+.021*((k+1)%2),p(k)+.09)],inward,k%2?.91:.78);
        }
      }
    }
    function balcony(u,y,w,d,pattern){
      const deck=d+.76,top=y+.78;
      upper(kit.concrete,u,y-.14,deck*.5,w+.13,.153,deck+.09,.79);
      upper(kit.stone,u,y-.142,deck+.04,w+.15,.042,.042);
      upper(kit.steel,u,top,deck,w+.085,.06,.072);
      plate(high,fretwork,u,y,deck,w,.79,uv(.002,.505,.998,.995));
      for(const s of [-1,1]){
        const x=u+s*w*.5;
        upper(kit.iron,x,y,deck,.051,.79,.052);
        upper(kit.steel,x,top,deck*.5,.054,.06,deck);
        high.polygon(fretwork,[pos(x,y,0),pos(x,y,deck),pos(x,top,deck),pos(x,top,0)],
          [s*nz,0,-s*nx],1,uv(.002,.505,.24,.995));
        high.beam(kit.iron,pos(x,y-.55,.018),pos(x,y-.14,deck-.055),.052);
      }
      // Leaf tips sit just over the handrail. Keep the planter off the
      // side where the neighbour's projecting shop sign hangs.
      const x=u-w*.17,z=deck-.22,W=Math.min(1.22,w*.51),H=.59+.09*(pattern%4);
      upper(pattern%2?kit.wood:kit.glaze,x,y,z,W,.33,.285);
      upper(kit.iron,x,y+.31,z,W+.061,.055,.32);
      if(G?.visual?.foliage){
        G.visual.foliage.plant(lids,'box',pos(x,y+.33,z),W,H,Math.atan2(nx,nz),.52);
      }else for(const s of [-1,1]){
        const a=pattern%2?.503:.003,b=a+.494;
        const coords=uv(s>0?a:b,.005,s>0?b:a,.495);
        high.polygon(fretwork,[pos(x-W*.5,y+.32,z-.12*s),pos(x+W*.5,y+.32,z+.12*s),
          pos(x+W*.63,y+.32+H,z+.16*s),pos(x-W*.63,y+.32+H,z-.16*s)],inward,1,coords);
      }
      return deck;
    }
    function windowBay(u,y,width,popped,screened,number,floor){
      const pattern=number*3+floor;
      const w=width*(popped?.694:pattern%3===0?.59:.68),d=popped?.48:.08,lit=random()<.38;
      const cell=lit?pick([8,9,10,11,12,13]):Math.floor(random()*8);
      const cornerBay=(leftTurn&&u<width)||(rightTurn&&u>length-width);
      const gallery=!cornerBay&&width>=3.3&&floor<4&&(number%4===1||pattern%5===0);
      upper(kit.iron,u,y,d*.5,w+.11,1.69,d,.66);
      plate(high,windows,u,y+.07,d+.009,w,1.55,paneUV(lit&&pattern%3!==1?20+pattern%4:cell));
      upper(kit.steel,u,y+.063,d+.033,.044,1.57,.046);
      upper(kit.steel,u,y+1.24,d+.034,w,.042,.054);
      if(!gallery)upper(kit.concrete,u,y-.096,d*.5+.073,w+.29,.11,d+.156,1.09);
      upper(kit.steel,u,y+1.664,d*.5+.155,w+.38,.095,d+.327,.85);
      if(popped){
        for(const s of [-1,1])upper(kit.concrete,u+s*(w/2+.064),y,d*.5,.104,1.665,d+.055);
      }
      if(!gallery&&(screened||pattern%5===2)){
        for(const h of [.11,.83])upper(kit.steel,u,y+h,d+.116,w,.038,.041);
        plate(high,fretwork,u,y+.12,d+.117,w,.73,uv(.002,.505,.998,.995));
        for(const s of [-1,1])upper(kit.steel,u+s*(w/2-.03),y+.11,d+.066,.033,.74,.135);
      }
      const deck=gallery?balcony(u,y,w+.154,d,pattern):null;
      const choice=random();
      if(choice<.42)compressor(u+w*.27,y-.66,.013,u-width*.5+.18);
      else if(choice<.61)dryingRack(u,gallery?y+.785:y-.07,w,gallery?deck+.07:d+(cornerBay?.22:.74));
    }
    const count=Math.max(1,Math.round(length/4.64)),width=length/count;
    const floors=Math.max(0,Math.floor((height-lintel)/2.87));
    const stride=(height-lintel)/Math.max(1,floors);
    for(let i=0;i<count;i++){
      const u=width*(i+.5),surface=pick([peach,kit.concrete,jade,kit.concrete]);
      const number=i+Math.floor(length+a[0]*2+a[2]);
      if(width>=2.2)shop(u,width,number);
      if(width>=3.35&&number%2===0&&height>10)
        blade(u+width*(rightTurn&&i===count-1?-.41:.41));
      const finish=surface===peach?0:surface===jade?2:number%2?1:3;
      const wallShade=.77+random()*.26;
      upper(kit.concrete,u,lintel,.105,width-.013,.13,.22,.85);
      upper(kit.stone,u,height-.15,.08,width,.164,.32);
      if(width>=1.9){
        for(let k=0;k<floors;k++){
          const y=lintel+k*stride+.985;
          plate(high,facade,u,lintel+k*stride,.023,width-.045,stride,enamelUV(finish,true),wallShade);
          windowBay(u,y,width,number%3===1||random()<.16,number%4===2&&k<3,number,k);
        }
      }
      // Pairs of conduits turn into the service box alongside each shutter.
      const x=u-width*.5+.078;
      for(const j of [0,.103]){
        const mat=j?kit.steel:kit.iron,w=j?.051:.105;
        street(mat,x+j,.358,.092,w,lintel-.358,w);
        upper(mat,x+j,lintel,.092,w,height-lintel,w);
      }
      for(let k=0;k<floors;k++)upper(kit.iron,x+.053,lintel+k*stride+.55,.117,.209,.055,.096);
      for(let j=0;j<2;j++){
        const p=t=>pos(u+(t-.5)*width,lintel+.29+j*.17-.21*Math.sin(t*Math.PI),.195);
        for(let k=0;k<4;k++)high.beam(kit.rubber,p(k/4),p((k+1)/4),.019);
      }
      // Roof returns stop before a neighbouring playable space. The mast
      // and service box stand on the same slab rather than over an alley.
      const blocked=d=>{
        const [x,,z]=pos(u,0,-d);
        const rx=nx?.05:width*.495,rz=nx?width*.495:.05;
        return layout.floors.some(f=>x+rx>f.x0&&x-rx<f.x1&&z+rz>f.z0&&z-rz<f.z1);
      };
      let depth=wall.depth;
      // Stop halfway across a shared block to avoid interpenetrating the
      // rear of another shop. Keep a closed, textured return under the roof.
      while(depth+.25<=4&&!blocked(2*(depth+.25)))depth+=.25;
      if(depth>.69){
        const back=(depth+wall.depth-.02)*.5;
        upper(surface,u,-1,-back,width,height+.63,depth-wall.depth+.02,.78);
        upper(kit.concrete,u,height-.37,-depth*.5,width,.25,depth);
        // The two end walls flank the west steps. Fit side windows to the
        // actual return, with the drain on the downhill edge of each sill.
        const west=wall===rear[2]&&i===count-1,east=wall===rear[3]&&!i;
        if((west||east)&&depth>2.1){
          const side=west?1:-1,edge=west?length:0,span=depth-wall.depth-.69;
          const face=(t,y,offset)=>pos(edge+side*offset,y,-back-side*t);
          for(let v=2.25,j=0;v+1.9<height;v+=3.05,j++){
            const corner=(s,h)=>face(s*span/2,v+h,.032);
            high.polygon(windows,[corner(-1,0),corner(1,0),corner(1,1.46),corner(-1,1.46)],
              [side,0,0],1,paneUV((west?[10,3,12,2,9]:[4,13,8,5,1])[j%5]));
            for(const h of [-.08,1.51])
              high.beam(kit.steel,face(-span/2-.14,v+h,.114),face(span/2+.14,v+h,.114),.26,.118);
            for(const s of [-1,0,1])
              high.beam(kit.iron,face(s*span/2,v,.054),face(s*span/2,v+1.5,.054),.063);
          }
          for(const t of [.11,.24])upper(kit.steel,edge+side*.065,0,-wall.depth-t,.092,height-.39,.09);
        }
        if(depth>1.5&&random()>.47)upper(kit.steel,u,height-.12,-1.03,1.33,.79,.88);
      }
      if(random()<.34){
        const y=height+random()*.85+1;
        upper(kit.iron,u,height,-.164,.05,y-height+.34,.05);
        for(const d of [-.21,.19])upper(kit.iron,u,y+d,-.164,1.5,.038,.051);
      }
    }
  }
  kowloonSkyline(high,kit,towers,random);
}

// Two belts of buildings kept outside the 100 m playable district. Step the
// second row back and vary the roof profiles to break up the skyline.
function kowloonSkyline(batch,kit,towers,random){
  function tower(x,z,n,m,levels,far){
    const w=n*4.1,d=m*4.1,y=levels*3.1-6;
    const shade=(far?.54:.77)+.21*random();
    const roof=(mat,X,Z,W,D,Y,H)=>batch.box(mat,[X-W*.5,Y,Z-D*.5],[X+W*.5,Y+H,Z+D*.5],shade);
    for(const side of [1,-1])for(const axis of [0,2]){
      const normal=[0,0,0];normal[axis]=side;
      const across=axis? w:d;
      const at=(u,h)=>axis?[x+u*w,h,z+side*d/2]:[x+side*w/2,h,z+u*d];
      const a=Math.floor(8*random())/8,b=Math.floor(8*random())/8;
      const A=a+(axis?n:m)/8,B=b+levels/8;
      batch.polygon(towers,[at(-.5,-6),at(.5,-6),at(.5,y),at(-.5,y)],normal,shade,
        [[a,b],[A,b],[A,B],[a,B]]);
      if(far)continue;
      for(let i=0;i<=Math.round(across/4.1);i+=2){
        const [X,,Z]=at(i*4.1/across-.5,y);
        roof(kit.concrete,X,Z,.32,.32,-6,y+6.45);
      }
    }
    roof(kit.concrete,x,z,w+.37,d+.37,y-.06,.58);
    roof(kit.stone,x-w*.19,z,w*.5,d*.62,y+.44,2.78);
    roof(kit.concrete,x+w*.23,z-d*.19,2.73,3.55,y+.44,1.52);
    if(!far&&levels%3!==0){
      // Header tank on the lift house. Radial bands keep the silhouette
      // legible from the bridge at a fraction of a full cylinder mesh.
      const X=x-w*.24,Z=z+d*.15,Y=y+3.22,R=levels%2?1.11:1.37;
      const ring=(i,r,h)=>[X+r*Math.cos(i*Math.PI/6),Y+h,Z+r*Math.sin(i*Math.PI/6)];
      for(let i=0;i<12;i++){
        const dir=[Math.cos((i+.5)*Math.PI/6),0,Math.sin((i+.5)*Math.PI/6)];
        const band=(mat,r,h,t,H)=>batch.polygon(mat,[ring(i,r,h),ring(i+1,r,h),ring(i+1,t,H),ring(i,t,H)],dir,shade);
        band(kit.iron,R,0,R,1.94);
        for(const h of [.18,1.71])band(kit.steel,R+.037,h,R+.037,h+.098);
        band(kit.steel,R,1.94,.03,2.32);
      }
      roof(kit.steel,X,Z,.31,.31,Y+2.27,.15);
      roof(kit.steel,X+R+.12,Z,.105,.102,Y,1.97);
      roof(kit.steel,X+R-.036,Z,.52,.102,Y+1.9,.11);
    }
    if(random()<.43){
      const h=3.7+random()*5;
      roof(kit.steel,x,z,.154,.154,y+3.15,h);
      roof(kit.steel,x,z,2,.07,y+2.47+h,.09);
      if(far)roof(kit.pink,x,z,.23,.23,y+3.15+h,.22);
    }
  }
  tower(67,57,2,4,6,false);
  tower(91.5,62,2,6,8,false);
  for(const far of [false,true])for(const side of [1,-1])for(const axis of [0,2]){
    const radius=far?79:51;
    let u=50-radius+(axis?-16:0);
    while(u<50+radius+(axis?13:0)){
      const n=(far?4:2)+Math.floor(random()*3),m=3+Math.floor(random()*2);
      const p=50+side*(radius+m*2.05+random()*4),q=u+n*2.05;
      const levels=far?12+Math.floor(random()*16):7+Math.floor(random()*8);
      if(axis)tower(q,p,n,m,levels,far);
      else tower(p,q,m,n,levels,far);
      u+=n*4.1+.6+random()*(far?6:2);
    }
  }
}

// A single backlit print atlas holds the interchange diagram, fare windows
// and exit signs. The network shown here belongs to the fictional district.
function kowloonStationPrint(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),ink='#102238',paper='#ecf1ec';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function text(label,x,y,size,color=ink,align='center'){
    c.fillStyle=color;c.font='600 '+size+'px "PingFang HK", "Noto Sans CJK TC", sans-serif';
    c.textAlign=align;c.fillText(label,x,y);
  }
  function line(color,width,pts){
    c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();
    for(const [x,y] of pts)c.lineTo(x,y);
    c.stroke();
  }
  const red='#dd413a',teal='#008c7e',blue='#1564ad',sand='#ffcc48';
  rect(paper,0,0,2048,2048);rect(ink,0,0,2048,164);
  text('九龍站',62,106,84,paper,'left');text('Kowloon Station',360,104,64,paper,'left');
  text('路綫圖   Network map',1980,99,46,paper,'right');
  // A meandering channel and three coloured lines with transfer circles.
  line('#a7d6e4',115,[[-15,747],[423,747],[668,502],[898,502],[1182,786],[1650,786],[2048,627]]);
  line(teal,23,[[122,828],[457,828],[704,581],[1105,581],[1446,240],[1900,240]]);
  line(blue,23,[[243,261],[643,261],[963,581],[1291,581],[1516,806],[1900,806]]);
  line(red,23,[[105,431],[1781,431],[1900,550]]);
  function stop(x,y,cn,en,dy=-65){
    for(const [r,fill] of [[18,ink],[12,paper]]){
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
    }
    text(cn,x,y+dy,35);
    text(en,x,y+dy+30,24);
  }
  stop(105,431,'西堤','West Pier');stop(369,431,'福安','Fuk On',56);stop(606,431,'西市','West Market');
  stop(813,431,'九龍','Kowloon');stop(1255,431,'東市','East Market');stop(1608,431,'城門','City Gate');
  stop(1900,550,'海門','Harbour Gate');
  c.beginPath();c.arc(813,431,28,0,Math.PI*2);c.strokeStyle=red;c.lineWidth=6;c.stroke();
  text('你在此處   You are here',747,490,26,red);
  stop(243,261,'北園','North Park',56);stop(643,261,'翠屏','Green Ridge',-43);
  stop(963,581,'中碼頭','Central Ferry',58);stop(1516,806,'石灣','Stone Bay',58);stop(1900,806,'燈塔','Lighthouse');
  stop(122,828,'新港','New Port',58);stop(457,828,'白沙','Pak Sha',58);
  stop(1446,240,'茶山','Tea Hill',60);stop(1900,240,'東角','East Point',60);
  for(const [i,[color,name]] of [[teal,'海岸綫   Coastal Line'],[red,'東西綫   East–West Line'],[blue,'港灣綫   Harbour Line']].entries()){
    const x=i*653;
    rect(color,x+90,960,90,15);text(name,x+215,980,32,ink,'left');
  }
  const exits=[
    ['A','夜市','Night Market','↑'],['B','街市','Wet Market','↑'],['C','霓虹街','Neon Street','↑'],
    ['A','夜市','Night Market','→'],['A','夜市','Night Market','←'],['B','街市','Wet Market','→'],
    ['B','街市','Wet Market','←'],['C','霓虹街','Neon Street','→']
  ];
  for(const [i,[code,cn,en,arrow]] of exits.entries()){
    const x=i%2*1024,y=1024+Math.floor(i/2)*176;
    rect(ink,x,y,1024,176);rect(sand,x+29,y+22,132,132);
    text(code,x+95,y+130,116);
    text(cn,x+196,y+82,68,paper,'left');text(en,x+197,y+144,47,paper,'left');
    text(arrow,x+896,y+128,132,sand);
  }
  rect(ink,0,1728,2048,320);
  for(const [i,[title,en]] of [['售票處','Tickets'],['客務中心','Customer Service'],['九龍','Kowloon']].entries()){
    const x=i*682;
    rect(i===2?teal:'#174660',x,1728,682,320);
    rect(sand,x,1728,682,13);
    text(title,x+341,1894,112,paper);text(en,x+341,1990,59,paper);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'kowloon-railway-directory',map,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:.77,roughness:.47,vertexColors:true});
}

function dressKowloonStation({T,draw,high,kit,lamps,glow,cuboid}){
  const print=kowloonStationPrint(T),floor=-4.5;
  // Face the directory towards the pedestrian with a consistent left-to-right
  // basis on both sides of each suspended sign.
  function panel(x,y,z,nx,nz,w,h,u,v,U,V){
    const point=(s,t)=>[x+nz*s*w*.5,y+t*h,z-nx*s*w*.5];
    const uv=(i,j)=>[(u+3+i*(U-6))/2048,1-(v+3+j*(V-6))/2048];
    draw.polygon(print,[point(-1,0),point(1,0),point(1,1),point(-1,1)],[nx,0,nz],1,
      [uv(0,1),uv(1,1),uv(1,0),uv(0,0)]);
  }
  function suspended(x,z,nx,nz,front,back){
    const width=Math.max(front.length,back.length)===2?4.23:3.02;
    cuboid(kit.iron,x,-1.69,z,nx?.16:width,.632,nz?.16:width);
    for(const s of [-1,1]){
      cuboid(kit.chrome,x+s*nz*width*.378,-1.06,z-s*nx*width*.378,.041,.56,.041);
      const exits=s===1?front:back,w=(width-.094)/exits.length;
      exits.forEach((index,i)=>{
        const u=(i-(exits.length-1)*.5)*w;
        panel(x+s*(nx*.086+nz*u),-1.654,z+s*(nz*.086-nx*u),s*nx,s*nz,w-.012,.56,
          index%2*1024,1024+Math.floor(index/2)*176,1024,176);
      });
    }
  }
  // A, B and C lead up to the night market, wet market and intersection.
  suspended(58.5,71.24,0,1,[4,5],[2]);
  suspended(52.5,63.45,0,1,[0],[6,2]);
  suspended(66.76,70,-1,0,[1],[0]);
  suspended(79,68.39,0,1,[1],[3,7]);
  for(const [x,z,s] of [[58.55,62,1],[79,73,-1],[51.3,73,-1]]){
    cuboid(kit.iron,x,-3.71,z+s*.271,3.75,1.91,.092);
    cuboid(kit.chrome,x,-3.681,z+s*.317,3.68,1.854,.022);
    panel(x,-3.642,z+s*.335,0,s,3.60,1.78,0,0,2048,1024);
    lamps.push([x,-2.7,z+s*.67,0xb3e1f7,.27,4]);
  }
  for(const [x,z,s] of [[71.3,67,1],[72.1,73,-1],[65,73,-1]]){
    cuboid(kit.iron,x,-3.44,z+s*.26,2.59,1.27,.084);
    panel(x,-3.4,z+s*.311,0,s,2.51,1.19,1364,1728,682,320);
  }
  panel(85.754,-3.42,70,-1,0,2.76,1.28,1364,1728,682,320);
  // Ticket office behind glass, with a speaking grille, paper slot, brushed
  // steel frame and a built-in worktop only 14 cm deep on the public side.
  for(const [i,x] of [62.85,65.58].entries()){
    cuboid(kit.iron,x,-3.65,62.255,2.67,2.08,.078);
    cuboid(kit.glass,x,-3.58,62.297,2.53,1.23,.03);
    for(const offset of [-.63,.63]){
      cuboid(kit.chrome,x+offset,-3.57,62.321,.033,1.23,.045);
      cuboid(kit.steel,x+offset*1.37,-3.53,62.316,.26,.39,.011);
      for(let j=0;j<5;j++)cuboid(kit.iron,x+offset*1.37,-3.47+.046*j,62.326,.185,.011,.009);
    }
    panel(x,-2.298,62.31,0,1,2.53,.648,i*682,1728,682,320);
    cuboid(kit.chrome,x,-3.605,62.294,2.71,.088,.147);
    cuboid(kit.rubber,x,-3.52,62.326,.72,.145,.025);
    cuboid(kit.chrome,x,-3.09,62.32,.245,.224,.031);
    for(let j=0;j<9;j++)cuboid(kit.iron,x,-3.065+.021*j,62.339,.182,.009,.011);
    lamps.push([x,-1.98,62.62,0xcce8ff,.39,4]);
  }
  // Two rows of continuous electrical trunking. Fit short sections around
  // the east gate header and leave the three stair wells open to the sky.
  function lid(mat,x,z,w,h,d,top=-.501){
    high.box(mat,[x-w/2,top-h,z-d/2],[x+w/2,top,z+d/2]);
  }
  for(const [l,r,z] of [[47.25,67.68,64.42],[47.25,67.68,68.35],[47.25,67.68,71.9],
    [68.33,85.75,68.82],[68.33,85.75,71.53]]){
    lid(kit.steel,(l+r)/2,z,r-l,.063,.12);
    for(let x=l+(z===71.9?1.58:1.98);x<r-1.13;x+=4.12){
      lid(kit.iron,x,z,2.18,.147,.417);
      lid(kit.chrome,x,z,2.125,.045,.36,-.633);
      for(const s of [-1,1])lid(kit.white,x,z+s*.084,2.035,.044,.084,-.675);
      for(const s of [-1,1])lid(kit.steel,x+s*1.027,z,.076,.137,.363,-.59);
      if(Math.abs(x-67)>.86){
        lamps.push([x,-.857,z,0xd8f0f5,.71,6.5]);
        glow(x,-.764,z,0xc8f4ff,1.04);
      }
    }
  }
  // Raised directional ribs lead between the centre fare gate and each
  // landing. Tile joints and warning studs change at bends and branches.
  const junctions=[[57.875,72.46],[57.875,67.62],[52.5,67.62],[52.5,62.5],[65.35,67.62],
    [65.35,70],[79,70],[79,67.49]];
  for(const [a,b] of [[0,1],[1,2],[2,3],[1,4],[4,5],[5,6],[6,7]]){
    const [x,z]=junctions[a],[X,Z]=junctions[b],dx=X-x,dz=Z-z,length=Math.hypot(dx,dz);
    const count=Math.ceil((length-.41)/.41),size=(length-.41)/count;
    for(let j=0;j<count;j++){
      const t=(.205+size*(j+.5))/length,u=x+t*dx,v=z+t*dz;
      cuboid(kit.yellow,u,floor+.003,v,dx?size-.007:.38,.009,dz?size-.007:.38,.76);
      for(let k=-1;k<=1;k++)cuboid(kit.yellow,u+(dz?k*.109:0),floor+.012,v+(dx?k*.109:0),
        dx?size-.048:.044,.009,dz?size-.048:.044,1.18);
    }
  }
  for(const [x,z] of junctions){
    cuboid(kit.yellow,x,floor+.003,z,.4,.009,.4,.76);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)cuboid(kit.yellow,x+i*.074,floor+.012,z+j*.074,.031,.012,.031,1.31);
  }
}

export { dressKowloonBuildings, dressKowloonStation };
