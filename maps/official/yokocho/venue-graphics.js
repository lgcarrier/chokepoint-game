// One atlas for the arcade's four original cabinet wraps, CRTs, headers,
// instruction cards and the karaoke lounge's lightboxes. All sizes in pixels.
export function venueGraphics(T){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  let c=sheet.getContext('2d');
  const charts={};
  let seed=17497;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function panel(key,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    paint();c.restore();
    const l=(x+3)/c.canvas.width,r=(x+w-3)/c.canvas.width,t=1-(y+3)/c.canvas.height,b=1-(y+h-3)/c.canvas.height;
    charts[key]=[[l,b],[r,b],[r,t],[l,t]];
  }
  function fade(height,...colors){
    const g=c.createLinearGradient(0,0,0,height);
    colors.forEach((rgb,i)=>g.addColorStop(i/(colors.length-1),rgb));
    return g;
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function type(text,x,y,size,color,width,font='italic 900'){
    c.font=font+' '+size+'px "Arial Black", "Hiragino Kaku Gothic ProN", Arial, sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y,width);
  }
  function stroke(d,hue,width){
    c.strokeStyle=hue;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function sun(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function skyline(w,h,y,tone){
    for(let x=0;x<w;){
      const d=18+Math.floor(46*random()),top=y-Math.round(h*(.18+.82*random()));
      rect('#111134',x,top,d,y-top);
      rect('#111134',x+d*.3,top-17,d*.25,19);
      for(let u=x+4;u<x+d-6;u+=10)for(let v=top+5;v<y-6;v+=12)
        if(random()>.52)rect(random()>.8?'#ffd5a6':tone,u,v,6,5);
      x+=d+.5;
    }
  }
  function wireGrid(y,tone){
    for(let i=-7;i<=7;i++)stroke('M'+(256+i*6)+' '+y+'L'+(256+i*112)+' 388',tone,2);
    for(let i=0;i<10;i++)rect(tone,0,y+i*i*1.82,512,1.8);
  }
  function playerShip(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    for(const s of [-1,1]){
      c.scale(s,1);
      rect('#38d0ff',0,-21,7,47);rect('#ee4a93',6,2,11,19);
      rect('#fff4dc',0,-25,4,34);rect('#fff4dc',11,11,18,9);
      rect('#ffd06b',4,26,6,13);rect('#fc4c80',4,39,6,7);
      c.scale(s,1);
    }
    c.restore();
  }
  const titles=['ORBIT 9','遠雷','NIGHT SHIFT','POLARIS'];
  const tones=['#54efff','#ff4b86','#ffc847','#80ffb6'];
  titles.forEach((name,i)=>{
    const accent=tones[i],second=tones[(i+1)%4];
    panel('screen'+i,i*512,0,512,384,()=>{
      rect(fade(240,'#130a3b','#421d7e',i%2?'#eb3c8f':'#145699'),0,0,512,384);
      for(let j=0;j<110;j++)rect('#fffbdf',Math.floor(random()*512),Math.floor(random()*242),3,3);
      if(i%2){
        sun(256,159,98,fade(192,'#fff18d','#ffcd5b','#f54847'));
        for(let j=0;j<8;j++)rect('#892c76',144,148+j*11,224,1+j);
        skyline(512,87,235,accent);
        rect('#230e43',0,232,512,152);wireGrid(232,accent);
        for(const s of [-1,1])for(let j=0;j<4;j++)
          rect('#fffee3',256+s*(20+9*j*j),240+13*j*j,4+2*j,8+3*j);
        if(i===1)playerShip(263,292,1.05);
        else {
          rect('#06294f',179,293,154,39);rect('#13142c',198,274,116,24);
          rect(accent,206,278,100,14);rect('#de3b84',177,296,158,19);
          rect('#fff4d5',185,303,43,7);rect('#fff4d5',284,303,43,7);
          rect('#071c41',192,330,21,9);rect('#071c41',300,330,21,9);
        }
      }else{
        sun(163,114,67,fade(166,second,'#662963','#27103e'));
        stroke('M56 168 Q349 47 235 64',accent,5);
        for(let j=0;j<13;j++){
          const x=22+random()*468,y=37+random()*170;
          rect(second,x,y,22,8);rect(accent,x+7,y-6,8,20);
        }
        playerShip(i===0?143:358,285,1.32);
        for(let j=0;j<5;j++)rect('#fffce5',i===0?140:355,220-j*32,6,15);
      }
      type('1P   023 700                 HI  089 200',256,30,21,'#ffffff',466,'bold');
      type('I N S E R T   C O I N',256,353,22,'#fff5d7',400,'bold');
      for(let y=0;y<384;y+=4)rect('#0111274d',0,y,512,1.4);
      const glass=c.createRadialGradient(256,190,95,256,190,283);
      glass.addColorStop(0,'#15123300');glass.addColorStop(.85,'#05091350');glass.addColorStop(1,'#05070f');
      rect(glass,0,0,512,384);
      c.fillStyle='#eaffff19';c.fill(new Path2D('M0 0 H467 L30 115 Z'));
    });
    panel('header'+i,i*512,384,512,128,()=>{
      rect(fade(128,'#151029','#351952','#151029'),0,0,512,128);
      for(let j=0;j<6;j++)rect(j<3?accent:second,0,10+j*20,512,3);
      type(name,254,70,81,'#0b092a',453);type(name,256,63,81,second,453);
      type(name,258,60,81,'#fff9d5',453);
    });
    panel('wrap'+i,i*512,512,512,512,()=>{
      rect(fade(512,'#120d30','#242354','#150d30'),0,0,512,512);
      sun(298,210,149,fade(314,accent,second));
      for(let j=0;j<8;j++)rect('#1b1940',146,195+15*j,301,2+j);
      skyline(512,165,412,accent);
      for(let j=0;j<4;j++)stroke('M-4 '+(483-j*16)+' L516 '+(252-j*16),j%2?accent:second,9);
      playerShip(94,175,2);
      type(name,256,106,90,'#18112e',461);type(name,256,99,90,'#fff0ce',461);
      type('横丁   •   GAME CENTER',308,451,29,second,340,'bold');
    });
    panel('instructions'+i,i*512,1024,512,128,()=>{
      rect('#e7dbbd',0,0,512,128);rect('#14172c',9,9,148,110);
      type('100 円',83,51,36,'#fff5ce',125,'bold');type('1 PLAY',83,87,23,accent,114,'bold');
      type('レバーで移動    ボタンで決定',330,39,20,'#302030',305,'bold');
      for(let j=0;j<4;j++){sun(219+j*71,84,23,j===0?'#242947':'#ae2246');type('↔ABC'[j],219+71*j,85,24,'#fff6dd',35,'bold');}
    });
  });
  panel('karaoke',0,1152,1024,512,()=>{
    rect(fade(512,'#0e0929','#650f62','#141838'),0,0,1024,512);
    for(let j=0;j<140;j++)rect('#ffe6d5',random()*1024,random()*370,3,3);
    sun(770,203,122,fade(316,'#ffa465','#ff575e','#e1127d'));
    skyline(1024,147,368,'#64ecff');
    for(let i=0;i<79;i++)for(let j=0;j<2+8*random();j++)rect(j>5?'#fa3573':'#2ef8ed',16+12.6*i,466-j*10,9,7);
    type('横 丁  カ ラ オ ケ',375,133,74,'#fff8c3',584,'bold');
    type('YOKOCHO',364,233,125,'#260928',594);type('YOKOCHO',368,221,125,'#54eeff',594);
  });
  panel('microphone',1024,1152,512,512,()=>{
    c.scale(.5,1);
    rect(fade(512,'#141332','#071229','#1c0e2a'),0,0,1024,512);
    for(let y=20;y<512;y+=26)rect('#090a1766',0,y,1024,6);
    const tube=(path,hue)=>{
      c.shadowBlur=26;c.shadowColor=hue;c.lineJoin='round';c.lineCap='round';
      stroke(path,hue,16);stroke(path,'#fffadd',4);
    };
    tube('M134 157 A82 82 0 0 1 298 157 V244 A82 82 0 0 1 134 244 Z M137 164 H294 M137 200 H294 M137 236 H294','#eb1971');
    tube('M92 230 V262 A124 118 0 0 0 340 262 V230 M216 380 V435 M148 435 H284','#23dfe7');
    type('歌い放題',688,192,116,'#ffffff',518,'bold');
    c.shadowColor='#ff347c';
    type('ALL NIGHT',683,316,83,'#ff739f',542);
    for(let j=0;j<20;j++)rect('#ffd87f',447+j*24,398,12,20);
  });
  // Two equalizer displays share the last column of the lounge prints.
  for(const [i,key] of ['concert','wave'].entries()){
    panel(key,1536,1152+i*256,512,256,()=>{
      c.scale(.5,256/252);
      rect(fade(252,'#13152d',i?'#742141':'#203973','#151531'),0,0,1024,252);
      c.translate(512,126);
      for(let j=-64;j<65;j++){
        const a=Math.abs(Math.sin(j*.19))*55+Math.abs(Math.cos(j*.078))*26+12;
        rect(i?'#fba759':'#67dafa',j*8-2,-a,4,a*2);
      }
      rect('#120e24cd',-307,-55,614,110);
      type(i?'歌の時間':'ナイト ライブ',0,0,63,'#fff2cd',556,'bold');
    });
  }
  for(const [i,text] of ['GAME CENTER','KARAOKE'].entries()){
    panel('venue'+i,i*1024,1664,1024,384,()=>{
      rect(fade(384,'#0b0a19','#280e34','#0b0a19'),0,0,1024,384);
      c.lineJoin='round';c.lineCap='round';c.shadowBlur=23;c.shadowColor=tones[i];
      for(const side of [0,1]){
        const path=side?'M25 150 V38 H999 V150':'M25 236 V345 H999 V236';
        stroke(path,tones[i],16);stroke(path,'#fef3d3',4);
      }
      type(text,512,168,148,tones[i],887);type(text,512,163,143,'#fff1d8',881);
      type(i?'横 丁   •   カ ラ オ ケ':'横 丁   •   ゲ ー ム セ ン タ ー',512,278,47,'#ffc66e',760,'bold');
    });
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const lit=new T.MeshBasicMaterial({name:'yokocho-crt',map,color:new T.Color(1.68,1.68,1.68)});
  const vinyl=new T.MeshStandardMaterial({name:'yokocho-wrap',map,roughness:.38,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.17});
  // Print the room-scale artwork and small equipment plates together.
  // The ink is less luminous than the CRT phosphor and the sign tubing.
  const decals=document.createElement('canvas');
  decals.width=2048;decals.height=1024;c=decals.getContext('2d');
  panel('orbit',0,0,1536,512,()=>{
    rect(fade(512,'#0c102d','#441664','#ce2870','#261735'),0,0,1536,512);
    for(let i=0;i<420;i++){
      const x=random()*1536,y=random()*310;
      rect('#fffde9',x,y,2+random()*2,3);
      if(i%23===0){rect('#fffbcc',x-6,y,15,2);rect('#fffbcc',x,y-6,2,15);}
    }
    sun(734,230,204,fade(360,'#ffffbc','#fa813b','#f90c7c'));
    for(let i=0;i<12;i++)rect('#491241',529,180+i*16,410,i+2);
    for(let row=0;row<3;row++){
      c.beginPath();c.moveTo(0,400);
      for(let i=0;i<=40;i++)c.lineTo(i*39,179+row*57+random()*77+48*Math.sin(i*.58+row));
      c.lineTo(1536,400);c.fillStyle=['#9a3282','#382962','#16254d'][row];c.fill();
      c.strokeStyle='#ff709a';c.lineWidth=2;c.stroke();
    }
    skyline(1536,137,390,'#4edef4');
    rect('#100f36',0,388,1536,124);
    for(let i=-16;i<=16;i++)stroke('M'+(768+i*23)+' 388 L'+(768+i*169)+' 512','#a22673',2);
    for(let i=0;i<8;i++)rect('#d92b80',0,388+i*i*2.2,1536,2.7);
    for(const [x,y,s] of [[251,205,1.84],[524,324,2.54],[1180,211,3.94]]){
      c.save();c.translate(x,y);c.rotate(.83);
      for(let i=-1;i<=1;i++)rect(i?'#e93996':'#55f5ff',i*14*s,31*s,5*s,184*s);
      playerShip(0,0,s);c.restore();
    }
  });
  panel('shell',1536,0,512,512,()=>{
    rect(fade(512,'#391736','#892b3a','#321728'),0,0,512,512);
    for(const side of [-1,1]){
      c.save();c.translate(256,0);c.scale(side,1);
      for(let j=1;j<12;j++){
        const r=15*j;
        stroke('M0 456 Q'+r+' 324 '+(r*1.35)+' 228 L'+r+' 101 Q'+(r*.7)+' 60 0 31','#e8a556',3);
      }
      stroke('M1 15 H236 V497 H0 M1 26 H224 V485 H0','#ffce7e',4);
      c.restore();
    }
    sun(256,197,76,'#ffd790');sun(256,197,68,'#b74844');sun(256,197,55,'#f6a862');
    for(let j=0;j<7;j++)stroke('M18 '+(324+17*j)+' Q110 '+(250+17*j)+' 256 '+(390+12*j)+' Q402 '+(250+17*j)+' 494 '+(324+17*j),'#ffbc66',3);
  });
  tones.forEach((accent,i)=>panel('coin'+i,i*256,512,256,256,()=>{
    rect(fade(256,'#121528','#16182f','#35244d'),0,0,256,256);
    for(const side of [-1,1]){
      c.save();c.translate(128,0);c.scale(side,1);
      for(let j=0;j<5;j++){
        const x=106-j*10;
        stroke('M'+x+' 0 V105 L'+(x-22)+' 147 V249',j%2?'#f89264':accent,3);
      }
      for(let j=0;j<6;j++)rect('#05081b',52,173+j*8,60,5);
      c.restore();
    }
    type('100 円',128,29,18,'#fff1d9',63,'bold');
    type('C O I N    R E T U R N',128,219,10,'#fffbe7',80,'bold');
    rect(accent,0,245,256,5);
  }));
  panel('ticker',1024,512,1024,256,()=>{
    rect('#130f2b',0,0,1024,256);
    for(let i=0;i<8;i++)rect('#443157',0,i*35,1024,2);
    type('H I G H   S C O R E',512,57,62,'#ffd36a',872);
    type('01     KOM     089200',512,131,52,'#58f2ec',917,'900');
    type('02     YUI     085100',512,197,52,'#ff80ce',917,'900');
  });
  panel('equalizer',0,768,1536,256,()=>{
    rect(fade(256,'#1c0b20','#41172c','#180b1b'),0,0,1536,256);
    for(let i=0;i<112;i++){
      const n=2+Math.floor(13*Math.abs(Math.sin(i*.18))*(.36+.64*random()));
      for(let j=0;j<n;j++)rect(j>11?'#ff4a93':j>8?'#ff8e55':'#ffc36b',13.5*i+13,233-j*15,10,11);
    }
    for(const y of [4,247])rect('#cc9347',0,y,1536,6);
  });
  panel('deck',1536,768,512,256,()=>{
    rect('#121325',0,0,512,256);rect('#154555',16,15,480,89);
    type('♪  横丁   213-04',243,57,47,'#73fff3',412,'bold');
    for(let j=0;j<3;j++)for(let i=0;i<10;i++)
      rect(i===9?'#f33173':j===0?'#f3af49':'#a3afac',17+i*49,121+j*42,38,28);
  });
  const ink=new T.CanvasTexture(decals);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=8;
  const print=new T.MeshStandardMaterial({name:'yokocho-ink',map:ink,emissiveMap:ink,
    emissive:0xffffff,emissiveIntensity:.55,roughness:.42,vertexColors:true});
  return {lit,vinyl,charts,print};
}
