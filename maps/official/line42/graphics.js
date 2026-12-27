// Les Forges. The panoramas, three destination prints, kiosk and dispatch
// instruments share one atlas. All dimensions here are in print pixels.
export function stationGraphics({G,world}) {
  const T=G.THREE,canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=2368;
  const c=canvas.getContext('2d'),panels=new Map();
  const navy='#10263c',sea='#126479',ice='#83ccd2',cream='#fff0cc',gold='#ffb345',rust='#d64e30';
  const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const disc=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const text=(t,x,y,h,color=cream,w=512)=>{
    c.fillStyle=color;c.font='bold '+h+'px Arial, sans-serif';c.fillText(t,x,y,w);
  };
  function shape(color,...points){
    c.beginPath();c.fillStyle=color;
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function panel(id,x,y,w,h,paint) {
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    paint();c.restore();
    panels.set(id,[x,y,w,h]);
  }
  let seed=420;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // A fired-glass frieze inspired by the neighbourhood's foundries.
  panel('forges',0,0,2048,640,()=>{
    box('#efa251',0,0,2048,640);
    for(let i=0;i<34;i++){
      const a=Math.PI*i/17,b=a+.093;
      shape('#f6ba5a',1302,284,1302+1600*Math.cos(a),284+1600*Math.sin(a),1302+1600*Math.cos(b),284+1600*Math.sin(b));
    }
    disc(cream,1302,284,197);
    for(let i=0;i<26;i++)box('#ffdf96',rand()*2048,rand()*245,30+rand()*260,4+rand()*7);
    for(let i=0;i<2;i++)for(let x=0;x<2048;){
      const w=34+rand()*84,h=60+rand()*163;
      const col=i?'#874034':'#d86a38',ground=i?424:347;
      box(col,x,ground-h,w,h);
      for(let v=ground-h+13;v<ground-19;v+=22)
        for(let u=x+7;u<x+w-7;u+=16)if(rand()>.52)box(gold,u,v,7,12);
      x+=w;
    }
    for(const [x,y] of [[130,87],[207,50],[283,106],[1750,58],[1824,88],[1898,118]]){
      shape(navy,x-19,420,x-6,y,x+12,y,x+28,420);
      box(rust,x-6,y,6,196);box(navy,x-12,y,30,10);
    }
    for(let i=0;i<5;i++){
      const x=250+i*76;
      shape(sea,x,313,x,240,x+76,193,x+76,313);
      shape(cream,x+16,240,x+67,209,x+67,240);
    }
    box(sea,0,410,2048,240);
    for(let i=0;i<170;i++)box([ice,cream,gold,navy][i%4],rand()*2048,420+rand()*218,18+rand()*168,2+rand()*7);
    // Riveted arch viaduct and three electric cars against the river.
    box(navy,0,341,2048,27);
    for(let x=-32;x<2050;x+=256){
      box(navy,x,365,33,208);box(navy,x-10,541,53,34);
      c.strokeStyle=navy;c.lineWidth=26;c.beginPath();c.arc(x+144,491,124,Math.PI,Math.PI*2);c.stroke();
    }
    for(let x=710;x<1610;x+=308){
      box(cream,x,267,301,64);box(sea,x,312,301,13);box(navy,x+18,331,265,10);
      for(let i=0;i<12;i++)box(navy,x+6+24*i,276,19,i%4?29:46);
    }
    shape(navy,0,306,430,430,625,640,0,640);
    shape(navy,2048,188,1774,400,1527,640,2048,640);
    text('LES FORGES',42,598,68,cream,397);
    for(let y=0;y<640;y+=16)for(let x=0;x<2048;x+=16){
      box(rand()>.5?'#ffffff16':'#12213719',x,y,15,15);
      box('#20243254',x,y,1,16);box('#20243254',x,y,16,1);
    }
  });
  panel('frimas',0,640,512,768,()=>{
    box(sea,0,0,512,768);disc(gold,363,263,103);
    shape(ice,0,383,155,152,255,319,320,279,512,411,512,768,0,768);
    shape(cream,0,380,155,152,127,273,158,252,94,400);
    shape('#34668b',0,444,391,309,512,277,512,768,0,768);
    shape(cream,0,514,264,460,512,343,512,768,0,768);
    for(let i=0;i<28;i++){
      const x=rand()*512,y=622-x*.32+rand()*105,h=30+rand()*167;
      shape(navy,x-21,y,x,y-h,x+21,y);
    }
    for(let i=0;i<180;i++)disc(cream,rand()*512,rand()*620,rand()*3);
    text('FRIMAS',23,111,114);box(navy,0,679,512,89);text('42     /     LA NUIT DES NEIGES',30,737,29);
  });
  panel('bastion',512,640,512,768,()=>{
    box('#fee6a5',0,0,512,768);disc(rust,205,309,156);
    box(sea,0,446,512,350);
    for(let i=0;i<19;i++)box(ice,rand()*450,454+rand()*160,96,6);
    shape(navy,0,410,268,484,404,605,0,690);
    shape(cream,76,459,107,202,162,202,191,459);
    box(rust,102,246,65,67);box(rust,91,367,87,53);
    box(navy,84,198,102,14);box(navy,101,162,67,36);
    shape(navy,89,162,134,126,181,162);box(gold,110,169,48,23);
    shape(cream,344,440,344,276,412,440);shape(navy,330,440,330,300,269,440);
    shape(navy,255,445,423,445,397,469,272,469);
    text('BASTION',24,96,100,navy,457);
    box(rust,0,648,512,120);text('LE FLEUVE EN VUE',26,723,48,cream,461);
  });
  panel('jazz',1024,640,512,768,()=>{
    box('#b43829',0,0,512,768);
    for(let i=0;i<7;i++)disc(i%2?rust:navy,450,370,385-i*49);
    for(let i=0;i<5;i++)box([gold,cream,sea][i%3],66+i*24,175,14,393-i*29);
    disc(gold,76,557,69);disc(cream,154,460,43);disc(navy,154,460,18);
    text('JAZZ',23,142,159);text('AUX FORGES',26,677,70,cream,460);text('DU 8 AU 17 JUIN     /     PLACE DU MARCHÉ',28,729,21);
  });
  panel('fares',1536,640,512,768,()=>{
    box(cream,0,0,512,768);box(navy,0,0,512,128);text('42   /   TITRES',31,88,60);
    const fares=['1 PASSAGE','2 PASSAGES','SOIRÉE','24 HEURES','WEEK-END','7 JOURS'];
    for(const [i,t] of fares.entries()){
      const y=166+i*84;box(i%2?'#efe4c6':'#dadac6',16,y,480,82);
      text(t,31,y+56,34,navy);text(['3,75','7,00','6,50','11,00','15,00','33,00'][i]+' $',343,y+56,30,sea);
    }
    box(sea,0,689,512,79);text('ZONE  1    /    MÉTRO  +  BUS',32,742,28);
  });
  for(let i=0;i<4;i++)panel('ops'+i,i*512,1408,512,320,()=>{
    box('#071b30',0,0,512,320);box('#0a3c52',0,0,512,52);
    text(['01   AIGUILLAGES','02   TRACTION','03   SIGNAUX','04   INTERVALLES'][i],18,35,24);
    text('●  EN LIGNE',384,33,17,'#52edbd');
    for(let x=20;x<512;x+=26)box('#133349',x,60,1,250);
    for(let y=60;y<320;y+=26)box('#133349',20,y,471,1);
    if(i%2){
      for(let n=0;n<3;n++)for(let k=0;k<105;k++){
        const h=Math.sin(k*.18+n)*9+rand()*13+Math.sin(k*.34+i)*12;
        box([ice,gold,'#5beeb4'][n],27+k*4,99+n*77+h,5,6);
      }
    }else{
      for(const y of [127,201]){
        box(ice,20,y,468,5);
        for(let j=0;j<6;j++){
          const x=38+j*82;
          disc(navy,x,y+2,12);disc((i+j+y)%4?ice:rust,x,y+2,9);
          text((i?'S':'V')+'0'+(j+1),x-11,y-22,15,cream);
        }
      }
      for(const x of [121,289]){
        shape(ice,x,127,x+8,127,x+78,201,x+70,201);
        box(gold,x+i*31,194,49,17);
      }
      text('7412    FRIMAS',20,273,22,gold);text('7816    BASTION',276,273,22,ice);
    }
  });
  panel('kiosk',0,1728,512,320,()=>{
    box('#d1eeed',0,0,512,320);box(navy,0,0,512,81);
    text('42   /   LES FORGES',29,54,36);text('Choisissez un titre',24,128,26,navy);
    for(let i=0;i<3;i++){
      box(i===0?sea:navy,21+i*158,156,148,101);
      text(['1 trajet','2 trajets','24 h'][i],47+i*158,218,25);
    }
    text('RECHARGER',22,298,22,navy);text('ENGLISH',385,298,20,sea);
  });
  panel('next',512,1728,1024,320,()=>{
    box('#071824',0,0,1024,320);box(sea,0,0,1024,62);
    text('42     PROCHAINS DÉPARTS',26,44,35);text('QUAI',655,44,29);text('ATTENTE',830,44,29);
    for(let i=0;i<2;i++){
      const y=161+122*i;
      text(i?'BASTION':'FRIMAS',28,y,76,gold);text(String(i+1),672,y,66);text(i?'6 min':'2 min',820,y,58,gold);
      box('#1e374b',23,y+24,978,3);
    }
    for(let y=64;y<320;y+=5)box('#00000044',0,y,1024,1);
  });
  panel('warning',1536,1728,512,320,()=>{
    box('#e9ac26',0,0,512,320);box(navy,9,9,494,302);box('#f6c652',16,16,480,288);
    shape(navy,81,246,216,54,180,144,256,144,109,280,145,188);
    text('750 V',254,146,68,navy,214);text('DANGER',254,212,44,navy,214);
  });
  // Directional friezes. The west stair descends past the firs of Frimas.
  // The east hall and its platform share the port's orange and indigo.
  panel('north',0,2048,1024,320,()=>{
    box('#155d71',0,0,1024,320);disc(cream,329,128,91);
    for(let i=0;i<320;i++)disc(cream,rand()*1024,rand()*222,1.5*rand());
    for(let i=-1;i<6;i++){
      const x=192*i,y=42+rand()*115;
      shape(ice,x-235,259,x,y,x+222,259);
      shape('#2a7b91',x-34,259,x,y,x+222,259);
      shape(cream,x-67,y+61,x,y,x+45,y+42,x+2,y+24,x-8,y+46,x-13,y+32);
    }
    shape(cream,0,192,553,269,1024,158,1024,320,0,320);
    for(let i=0;i<95;i++){
      const x=rand()*1024,h=rand()*(61+.27*Math.abs(x-536)),y=306-79*Math.cos(.003*x)**2;
      shape(navy,x-h*.146,y,x,y-h,x+h*.146,y);
    }
  });
  panel('port',1024,2048,1024,320,()=>{
    box('#e35c39',0,0,1024,320);disc(gold,628,130,104);
    for(let i=0;i<31;i++)box(gold,rand()*1024,rand()*147,32+rand()*104,3);
    for(let x=0;x<1024;x+=24)box('#893746',x,215,23,-20-rand()*70);
    box(sea,0,215,1024,110);
    for(let i=0;i<93;i++)box(i%3?ice:gold,rand()*1024,215+rand()*105,9+rand()*118,3);
    for(const x of [77,197,317,866,985]){
      box(navy,x,69,12,147);box(navy,x-39,85,142,10);
      shape(navy,x-39,85,x+5,32,x+111,85,x+95,85,x+5,42,x-28,85);
      box(navy,x+78,89,2,60);box(navy,x+69,142,21,13);
    }
    shape(navy,326,193,784,193,738,238,347,238);
    box(cream,387,130,59,66);box(navy,376,135,79,14);box(navy,410,81,4,57);
    for(let i=0;i<12;i++)box([rust,sea,cream,navy][i%4],465+(i%6)*44,170-22*(i%2),43,22);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const print=new T.MeshStandardMaterial({name:'line42-prints',map,roughness:.56,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.22});
  const display=new T.MeshBasicMaterial({name:'line42-displays',map});
  return (id,x,y,z,w,h,yaw=0,lit=false)=>{
    const [u,v,W,H]=panels.get(id),s=Math.sin(yaw),b=Math.cos(yaw);
    const quad=[[0,0],[1,0],[1,1],[0,1]];
    const corners=quad.map(([i,j])=>[x+(i-.5)*w*b,y+(j-.5)*h,z-(i-.5)*w*s]);
    world.face(lit?display:print,corners,[s,0,b],1,
      quad.map(([i,j])=>[(u+4+(W-8)*i)/canvas.width,1-(v+4+(H-8)*(1-j))/canvas.height]));
  };
}

// Place a lightbox by its supporting wall plane. All the pieces face into
// the room and stand less than 11 cm off the existing solid.
export function exhibition({graphic,part,fixture}) {
  const back=Math.PI,east=back/2,west=-east;
  function frame(id,x,y,z,yaw,w=1.06,h=1.55){
    const s=Math.sin(yaw),c=Math.cos(yaw);
    const rail=(m,lift,a,b,d,offset)=>part(m,x+s*offset,y+lift,z+c*offset,a,b,d,0,yaw);
    rail('dark',0,w+.123,h+.135,.072,.045);
    rail('silver',0,w+.055,h+.061,.021,.083);
    rail('light',h/2+.021,w,.013,.014,.096);
    graphic(id,x+s*.1,y,z+c*.1,w,h,yaw,id==='next');
  }
  for(const [id,x,y,z,yaw] of [
    ['fares',51.4,-2.54,30,0],['jazz',57.33,-2.54,30,0],
    ['frimas',33,-2.52,41.99,back],['bastion',34.44,-2.52,41.99,back],
    ['frimas',8.6,-2.51,52,back],['jazz',10.12,-2.51,52,back],['bastion',11.64,-2.51,52,back],
    ['bastion',86,-2.52,27.33,west],['frimas',86,-2.52,28.82,west],
    ['jazz',86,-2.52,30.31,west],['frimas',70,-2.52,41,back],
    ['jazz',52.5,-7.02,81.5,0],['bastion',54,-7.02,81.5,0],['frimas',55.5,-7.02,81.5,0],
    ['frimas',56,-7.04,68.13,east],['bastion',56,-7.04,75,east],
    ['bastion',92,-7.04,46.42,west],['jazz',92,-7.04,47.88,west],['frimas',92,-7.04,49.34,west],
    ['frimas',85,-7.03,78,back],['bastion',86.45,-7.03,78,back],
    ['jazz',24,-7.01,65.3,west],
  ])frame(id,x,y,z,yaw);
  // Panels above the lintels remain visible across each change of level.
  frame('forges',49.75,-3.39,57,back,10.58,3.28);
  frame('north',21.5,-2.75,62.8,back,4.68,1.51);
  frame('port',72.31,-2.47,25,0,8.39,1.77);
  frame('north',64,-2.96,78,back,10.13,2.55);
  frame('port',92,-3.52,62.5,west,9.68,3.01);
  frame('next',56.7,-2.42,42,back,4.54,1.37);
  frame('next',86.7,-3.92,78,back,6.2,1.87);
  frame('next',50,-6.85,75.2,west,4,1.23);
  fixture(49.75,-2.02,55.7,0xffb961,.45);
  fixture(72.31,-1.33,25.6,0xffb65d,.56);
}
