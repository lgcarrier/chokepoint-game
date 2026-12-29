// Yokocho's backlit street prints are drawn once. Window displays, ribbed paper
// lanterns, split curtains and enamel signs share a chart and one sampler.
function page(w,h) {
  const sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=h;
  return sheet.getContext('2d');
}
function sampler(T,c,repeat=false) {
  const t=new T.CanvasTexture(c.canvas);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
function wash(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function ink(c){
  const fill=(color,...args)=>{c.fillStyle=color;c.fillRect(...args);};
  function type(label,x,y,h,color,max=1000){
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center';
    c.font='bold '+h+'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
    c.fillText(label,x,y,max);
  }
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  return {fill,type,oval};
}
export function shopPrint(T,random){
  const c=page(2048,3072),{fill,type,oval}=ink(c);
  const ivory='#ffdfad',lacquer='#241914',rust='#a72f1b',blue='#20344e',red='#cc432a';
  const tea=['焼酎','梅酒','純米','地酒','生酒','大吟醸'];
  const cell=(x,y,w,h,paint)=>{
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint();c.restore();
  };
  for(let i=0;i<4;i++){
    cell((i%2)*1024,(i>>1)*512,1024,512,()=>{
      const cold=i===3;
      fill(wash(c,0,0,0,512,...(cold?['#5a8199','#cedce5','#49738a']:['#77331e','#ffc66d','#e8803b','#62341e'])),0,0,1024,512);
      if(i===0||cold){
        // Sake bottles and cans on a shelf behind the glazing.
        for(const y of [209,404]){
          for(let x=6;x<1000;){
            const w=cold?40:38+21*random(),h=cold?94:110+64*random();
            const tint=['#346255','#75332d','#8d5624','#152934'][Math.floor(random()*4)];
            const glass=wash(c,x,0,x+w,0,'#141d22',tint,'#999d6185',tint,'#1d1814');
            if(!cold){
              fill(glass,x+w*.32,y-h,w*.36,h*.6);
              fill(random()>.5?ivory:blue,x+w*.3,y-h,w*.4,9);
              oval(x+w/2,y-h*.61,w/2,18,glass);
            }
            fill(glass,x,y-(cold?h:h*.61),w,cold?h:h*.61);
            const stock=tea[Math.floor(random()*tea.length)],light=random()<.73;
            fill(light?ivory:blue,x+2,y-h*.48,w-4,h*.37);
            type(stock,x+w/2,y-h*.31,20,light?lacquer:ivory,w*.91);
            fill('#fff5dc85',x+6,y-h*.58,3,h*.49);
            x+=w+2+random()*11;
          }
          fill(lacquer,0,y,1024,20);fill('#ab6c41',0,y+2,1024,4);
          for(let x=19;x<1000;x+=152){
            fill('#ece0b2',x,y+6,60,24);type('¥'+(180+10*(random()*32|0)),x+30,y+18,18,rust);
          }
        }
      }else if(i===1){
        // Round pendant lamps behind a timber grille.
        for(const x of [161,532,791]){
          fill('#451f16',x-4,0,8,153);
          const glow=c.createRadialGradient(x,177,48,x,177,147);
          glow.addColorStop(0,'#fffadd');glow.addColorStop(1,'#fff1ba00');
          oval(x,177,153,153,glow);oval(x,177,71,71,'#fffad4');
          fill('#542d1f',x-25,99,50,12);
          for(let y=126;y<237;y+=11)fill('#ae4b213e',x-69,y,138,2);
        }
        for(let x=5;x<1024;x+=43)fill('#3b190eda',x,0,9,512);
        for(let y=18;y<512;y+=106)fill('#361911c5',0,y,1024,8);
      }else{
        for(let x=32;x<997;x+=89){
          const n=(x-32)/89;
          const item=['串焼き','豚角煮','牛すじ','焼き鳥','鴨そば','枝豆','おでん','天ぷら','刺身','餃子','冷奴'][n];
          c.save();c.translate(x,20+22*random());c.rotate(random()*.09-.045);
          fill('#432519aa',5,9,78,281);fill(ivory,0,0,78,281);oval(39,12,5,5,lacquer);
          for(const [j,glyph] of Array.from(item).entries())type(glyph,39,55+j*52,47,lacquer);
          type('¥'+(230+20*n),39,247,26,rust);c.restore();
        }
        fill('#543222',0,356,1024,156);
        for(let j=0;j<46;j++){
          const x=random()*1024,y=424+57*random();
          oval(x,y,56,29,'#33160e');oval(x,y-6,55,26,'#d96d2a');oval(x,y-12,42,21,'#f3d2a1');
        }
      }
      fill(wash(c,0,0,0,512,'#0a071480','#0a071400','#0a071400','#0a0714aa'),0,0,1024,512);
      fill(wash(c,0,0,1024,0,'#25212c8c','#fee5ae0a','#addafa2b','#140d2458'),0,0,1024,512);
      for(let j=0;j<1200;j++){
        const x=random()*1024,y=random()*512;
        oval(x,y,.4+random()*1.5,2+random()*4,'#210d162b');
        fill('#feead45a',x,y,1,2);
      }
    });
    cell(i*512,1024,512,256,()=>{
      const hues=i===1?['#99331c','#ffdf8b','#fff9bd','#ffdf8b','#99331c']:
        ['#7a0c0a','#ff4325','#ffa245','#ff4325','#7a0c0a'];
      fill(wash(c,0,0,512,0,...hues),0,0,512,256);
      fill(wash(c,0,0,0,256,'#3a0d07ce','#ffd69400','#ffde9c4d','#ffd69400','#3a0d07ce'),0,0,512,256);
      const glyphs=['酒場','焼鳥','祭','横丁'][i];
      for(const [j,glyph] of Array.from(glyphs).entries()){
        type(glyph,256,glyphs.length===1?127:78+j*104,glyphs.length===1?168:97,'#30140e');
      }
      for(let y=0;y<256;y+=10){
        fill('#6c190869',0,y,512,3);fill('#ffe7a057',0,y+3,512,2);
      }
    });
    cell(i*512,1280,512,256,()=>{
      fill([blue,rust,'#274c4b','#75402b'][i],0,0,512,256);
      for(let x=0;x<512;x+=128){
        fill(wash(c,x,0,x+128,0,'#04030d62','#ffebcd23','#05051c24','#ffeda729','#190b084d'),x,0,128,256);
        for(const y of [34,39,214,219])fill('#e7ca93ae',x+3,y,122,2);
        type(['居酒屋','炭火焼','鮨処','そば処'][i][x/128]||'◆',x+64,132,84,ivory);
      }
      for(let j=0;j<2000;j++)fill('#0d102928',random()*512,random()*256,1+random()*4,2);
    });
    cell(i*512,1536,512,256,()=>{
      const pale=i===2;
      fill(pale?'#e7b87b':'#45251c',0,0,512,256);
      for(let j=0;j<530;j++)fill(j%2?'#ffeb9d17':'#1104051f',random()*512,random()*256,random()*207,random()*3);
      c.strokeStyle=pale?lacquer:'#c58656';c.lineWidth=5;c.strokeRect(13,13,486,230);
      type(['月見酒場','炭火焼 鳥松','鮨 みなと','手打ちそば'][i],240,117,91,pale?lacquer:ivory,404);
      type(['TSUKIMI','TORIMATSU','MINATO','SOBA'][i],256,204,23,pale?rust:'#f5bd68');
      fill(red,449,155,35,67);type('横',466,170,27,ivory);type('丁',466,200,27,ivory);
    });
  }
  cell(0,1792,512,256,()=>{
    fill('#abb6b5',0,0,512,256);
    oval(135,128,118,118,'#293237');
    c.save();c.translate(135,128);
    for(let i=0;i<6;i++){c.rotate(Math.PI/3);oval(23,61,28,58,'#526271');}
    oval(0,0,32,32,'#20242b');c.restore();
    c.strokeStyle='#a4aaac';c.lineWidth=3;
    for(let j=20;j<116;j+=10){c.beginPath();c.arc(135,128,j,0,2*Math.PI);c.stroke();}
    fill('#637681',274,5,5,246);fill('#34678a',393,27,102,38);
    type('空調',444,46,28,ivory);for(let j=0;j<11;j++)fill('#4b575b',302,134+j*9,186,4);
  });
  cell(512,1792,512,256,()=>{
    for(let i=0;i<32;i++)fill(wash(c,0,i*8,0,i*8+8,'#21242e','#646f7a','#89969e'),0,i*8,512,8);
    fill('#323542',19,0,9,256);fill('#323542',484,0,9,256);
    fill(ivory,334,54,112,119);type('本日休業',390,80,23,lacquer);
    fill(red,344,104,92,3);type('CLOSED',390,129,18,rust);
  });
  cell(1024,1792,128,256,()=>{
    fill('#221b1b',0,0,128,256);
    for(const [i,glyph] of Array.from('月宮').entries())type(glyph,64,72+i*106,86,'#f4c378');
  });
  cell(1152,1792,256,256,()=>{
    fill(wash(c,0,0,256,256,'#313347','#79869a','#313848'),0,0,256,256);
    for(let j=0;j<48;j++)fill('#20223148',0,j*5.43,256,2);
    fill('#7c2723',78,98,100,44);type('閉店',128,119,29,ivory);
  });
  // Split the rest into a record shop, a dispatch desk, a late café and a
  // wall of boxed stock. Vary the light level so each has a distinct read.
  const shades=['#dda444','#215372','#cf634f','#415149','#567989','#dec6a2'];
  cell(0,2048,1024,512,()=>{
    fill('#452b27',0,0,1024,512);
    for(let i=0;i<4;i++){
      const x=31+246*i;
      fill(shades[(3+i)%6],x,14,224,214);
      oval(x+148,111,76,76,lacquer);
      oval(x+148,111,29,29,shades[i]);oval(x+148,111,6,6,'#000');
      for(let j=0;j<6;j++)fill(shades[i+1],x+8,j*13+143,132-15*j,4);
      type(['MOON','SORA','BLUE','SUN'][i],x+62,56,34,ivory,115);
    }
    fill('#c88849',0,237,1024,12);
    for(let x=0;x<1024;){
      const w=9+random()*25,h=164+random()*86;
      fill(shades[random()*6|0],x,502-h,w,h);
      fill('#3b2726',x+3,523-h,w-7,8);
      fill(ivory,x+3,567-h,2,h/2);
      fill('#0004',x,502-h,4,h);
      x+=w+2;
    }
  });
  cell(1024,2048,1024,512,()=>{
    fill(wash(c,0,0,0,512,'#2f374c','#c4d1c5','#415566'),0,0,1024,512);
    fill('#242e37',0,119,1024,10);
    for(let j=0;j<3;j++){
      const x=28+j*264;
      fill('#f2eace',x,49,245,286);fill(blue,x,49,245,66);
      type(['ご案内','営業時間','お知らせ'][j],x+122,82,32,ivory);
      for(let i=0;i<8;i++){
        fill(i===1?red:blue,x+19,148+i*21,124+random()*49,6);
        fill(blue,x+196,148+i*21,30,6);
      }
    }
    oval(897,132,77,77,blue);oval(897,132,68,68,ivory);
    fill(blue,894,79,7,56);fill(blue,897,129,35,7);
    fill('#2c4a64',0,364,1024,148);fill('#abbaae',0,367,1024,12);
    type('INFORMATION',512,429,38,'#eef4e9');
  });
  cell(0,2560,1024,512,()=>{
    fill('#6b4024',0,0,1024,512);
    for(let i=0;i<3;i++){
      const x=23+i*334;
      fill('#223336',x,30,306,293);
      type(['COFFEE','TEA','DESSERT'][i],x+153,81,45,'#ffdda1');
      for(let j=0;j<6;j++){
        const y=145+j*27;
        fill('#f3ecdb',x+29,y,59+94*random(),5);
        type('¥'+(330+30*j),x+243,y+2,19,'#fff6da');
      }
    }
    fill('#d88239',0,352,1024,160);
    for(let j=0;j<12;j++){
      const x=j*85+34;
      oval(x+26,409,16,18,ivory);oval(x+26,409,9,13,'#b45126');
      oval(x,446,39,9,ivory);
      fill(wash(c,x-26,0,x+26,0,'#815338','#fff1c6','#a37043'),x-26,381,52,59);
      oval(x,381,26,7,lacquer);
    }
    fill(lacquer,0,461,1024,51);
  });
  cell(1024,2560,1024,512,()=>{
    fill('#516f79',0,0,1024,512);
    for(let i=0;i<3;i++){
      const y=161+i*167;
      for(let x=9;x<1024;){
        const w=38+random()*64,h=56+random()*86;
        fill('#d2e8dd',x,y-h,w,h);fill('#22344836',x,y-h,9,h);
        fill(shades[random()*6|0],x,y-h+11,w,26);
        for(let j=0;j<3;j++)fill(blue,x+12,y-h+47+8*j,w-23,4);
        x+=w+4;
      }
      fill('#35506a',0,y,1024,13);fill('#aecfc9',0,y+2,1024,6);
    }
  });
  for(const x of [0,1024])for(const y of [2048,2560]){
    fill(wash(c,x,y,x+1024,y,'#191a2466','#c2d3d300','#98cdd43d','#131b2477'),x,y,1024,512);
    fill(wash(c,x,y,x,y+512,'#100d2799','#fff2ac17','#1a223000','#16152589'),x,y,1024,512);
  }
  // Painted lanterns have a separate output level from shop glass and banners.
  const map=sampler(T,c);
  const surface=(name,power)=>new T.MeshStandardMaterial({name:'yokocho-'+name,map,roughness:.41,vertexColors:true,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:power});
  const point=(x,y)=>[x/c.canvas.width,1-y/c.canvas.height];
  const uv=(x,y,w,h)=>[[0,1],[1,1],[1,0],[0,0]].map(([u,v])=>point(x+3+u*(w-6),y+3+v*(h-6)));
  return {glass:surface('displays',.43),paper:surface('washilights',1.59),print:surface('noren',.075),uv,point};
}

// A façade tile spans eight rental bays and four floors. Pick a different
// starting bay on each building. The emission chart lights occupied rooms only.
export function upperPrint(T,random){
  const c=page(2048,1024),lights=page(2048,1024),{fill}=ink(c);
  lights.fillStyle='#000';lights.fillRect(0,0,2048,1024);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=i*256,y=j*256;
    fill('#848995',x,y,256,256);
    fill(wash(c,x,y,x,y+256,'#21253660','#a2a5a800','#0f122f57'),x,y,256,256);
    for(let k=0;k<79;k++)fill('#281f2525',x+random()*256,y+36+random()*173,1+random()*5,random()*36);
    for(const v of [1,245])fill('#323944',x,y+v,256,3);
    fill('#686c74',x,y,2,256);
    fill('#232636',x+18,y+52,220,140);
    for(let l=0;l<3;l++){
      const a=x+24+l*72;
      const lit=random()<.28;
      const tone=lit?(random()<.62?'#ffc677':'#a0d4e4'):'#385169';
      fill(wash(c,a,y+57,a,y+185,'#16202d',tone,tone,'#222c3b'),a,y+57,65,129);
      const blinds=random()<.47;
      if(blinds)for(let t=0;t<13;t++)fill('#352e3265',a,y+58+t*9,65,3);
      else for(let t=0;t<9;t++)fill('#15193346',a+7*t,y+58,2+random()*5,127);
      fill('#a9c8ea50',a-2,y+56,2,131);
      if(lit)lights.drawImage(c.canvas,a,y+57,65,129,a,y+57,65,129);
    }
    fill('#b4bec7',x+14,y+192,228,4);
    fill(wash(c,0,y+196,0,y+248,'#170f22a3','#140e1c00'),x+14,y+196,228,52);
  }
  return new T.MeshStandardMaterial({name:'yokocho-apartments',map:sampler(T,c,true),roughness:.72,
    emissiveMap:sampler(T,lights,true),emissive:0xfff8ee,emissiveIntensity:.64,vertexColors:true});
}
