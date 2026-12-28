// Two hand-cut winter landscapes for the dining-room screens. Shapes are
// layered like inks on cream paper, from distant ridgelines to the sap pails.
const cream='#ffe9bc',teal='#164447',red='#a63126',gold='#e4a852';

function print(c,dusk) {
  const sky=dusk?'#d58054':'#73b7c3',shade=dusk?'#736273':'#58939b';
  const paper=dusk?'#ffe0a6':'#fff4db',ink=dusk?'#352e41':'#143e48';
  const rect=(color,...bounds)=>{c.fillStyle=color;c.fillRect(...bounds);};
  const poly=(color,...pts)=>{
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.fill();
  };
  rect(sky,0,0,1344,448);
  c.fillStyle=paper;c.beginPath();c.arc(dusk?394:961,140,95,0,2*Math.PI);c.fill();
  for(let i=0;i<11;i++){
    const u=(352*i+81)%1344,v=39+(i*52)%139;
    poly(cream,u-159,v,u-42,v-2,u-22,v-7,u+74,v-4,u+143,v);
  }
  for(let j=0;j<3;j++){
    const ridge=[];
    for(let i=-1;i<=64;i++){
      const h=172+j*55+51*Math.cos(i*.16+j*2)+13*Math.cos(i*.31+j)+6*Math.sin(i*1.7);
      ridge.push(i*21,h);
      if(j===2)for(let m=0;m<6;m++)ridge.push(i*21+2+m*3,h-(m%2?0:32+16*Math.sin(i*3+m)));
    }
    poly([dusk?'#ad5054':'#90c2bf',shade,ink][j],...ridge,1344,448,0,448);
  }
  poly(paper,0,251,411,305,638,287,916,347,1344,258,1344,448,0,448);
  poly(shade,0,302,322,341,112,339,457,379,0,354);
  poly(shade,752,437,987,345,1188,311,1055,348,1150,339);
  function fir(x,y,h){
    for(let j=1;j<=4;j++){
      const d=h*(.11+j*.037),v=y-h+j*.25*h;
      poly(ink,x-d,v,x,v-h*.52,x+d,v,x,v-h*.047);
    }
  }
  for(let i=0;i<12;i++)fir(76+i*98,320+19*Math.sin(i*4),83+103*Math.sin(2.2*i)**2);
  function shack(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    poly(shade,0,0,-174,49,98,15,248,0);
    rect(red,0,-92,249,93);
    rect(ink,149,-135,19,47);
    poly(cream,153,-137,127,-147,104,-152,84,-171,36,-184,16,-196,88,-187,127,-162,168,-137);
    poly(ink,0,0,0,-78,62,-131,118,-78,118,0);
    poly(paper,-19,-72,54,-138,247,-138,324,-70,111,-70,54,-119);
    rect(red,23,-65,65,65);
    for(const u of [36,58,135,182,228])for(const v of [-60,-41])rect(gold,u,v,15,16);
    rect(ink,246,-71,68,71);
    c.restore();
  }
  if(dusk){shack(649,308,.66);shack(792,333,1.03);}
  else shack(303,337,1.24);
  for(const [x,y,s] of [[126,369,1.24],[212,341,.68],[1150,394,1],[1261,412,1.46]]){
    c.save();c.translate(x,y);c.scale(s,s);
    poly(shade,-21,0,19,0,224,18,152,18);
    poly(ink,-26,1,-12,-183,-44,-387,6,-294,12,-168,27,4);
    poly(ink,0,-138,-63,-225,-170,-281,-69,-243,-82,-348,-51,-245,3,-183);
    poly(ink,8,-100,101,-214,132,-324,113,-218,205,-295,113,-197,9,-69);
    poly(teal,12,-74,60,-74,52,-20,23,-20);
    poly(cream,17,-73,33,-73,37,-24,28,-24);
    poly(red,7,-72,40,-88,65,-72);
    c.restore();
  }
  c.strokeStyle=cream;c.lineWidth=6;c.strokeRect(13,13,1318,422);
}

function star(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,d=i%2?r*.42:r;
    c.lineTo(x+Math.sin(a)*d,y+Math.cos(a)*d);
  }
  c.fill();
}

function thermometer(c){
  c.fillStyle=cream;c.fillRect(0,0,384,384);
  c.save();c.translate(192,192);
  c.strokeStyle=red;c.lineWidth=13;c.beginPath();c.arc(0,0,146,-.46,.69);c.stroke();
  c.fillStyle=teal;c.font='bold 27px Arial';c.textAlign='center';
  for(let i=0;i<=40;i++){
    const a=(i-20)*.115;
    c.save();c.rotate(a);c.fillRect(-2,-164,i%5?3:6,i%5?13:32);c.restore();
    if(!(i%5))c.fillText(i*4,Math.sin(a)*109,-Math.cos(a)*109+9);
  }
  c.font='bold 36px Georgia, serif';c.fillText('°C',0,77);
  c.restore();
}

// All printed labels share a single atlas with inset charts. No artwork
// texture is sampled with the world-space coordinates of its backing.
export function sugarPrints(T){
  const canvas=document.createElement('canvas'),charts={};
  canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d');
  function chart(id,x,y,w,h,draw){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    draw();c.restore();
    charts[id]=[[4,h-4],[w-4,h-4],[w-4,4],[4,4]].map(([u,v])=>[(x+u)/2048,1-(y+v)/1024]);
  }
  chart('day',0,0,1344,448,()=>print(c,false));
  chart('dusk',0,448,1344,448,()=>print(c,true));
  chart('dial',1344,0,384,384,()=>thermometer(c));
  chart('quilt',1728,0,320,320,()=>{
    c.fillStyle=teal;c.fillRect(0,0,320,320);
    c.strokeStyle=gold;c.lineWidth=9;c.strokeRect(14,14,292,292);
    star(c,160,160,125,cream);star(c,160,160,99,red);star(c,160,160,55,gold);
  });
  const label=(id,text,x,y,w,h,base)=>chart(id,x,y,w,h,()=>{
    c.fillStyle=base;c.fillRect(0,0,w,h);
    c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(10,10,w-20,h-20);
    star(c,h*.46,h/2,h*.25,cream);star(c,w-h*.46,h/2,h*.25,cream);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=cream;
    c.font='bold '+Math.round(h*.47)+'px Georgia, serif';c.fillText(text,w/2,h*.53,w-h*1.65);
  });
  label('sap','EAU D’ÉRABLE',1344,384,704,160,teal);
  label('boil','ÉVAPORATEUR',1344,544,704,160,red);
  label('syrup','SIROP',1344,704,224,104,red);
  chart('roll',1568,704,480,320,()=>{
    c.fillStyle=teal;c.fillRect(0,0,480,320);
    c.strokeStyle=cream;c.lineWidth=3;c.strokeRect(12,12,456,296);
    c.textAlign='center';c.fillStyle=cream;
    c.font='bold italic 50px Georgia, serif';c.fillText('À vos bâtons !',240,77);
    c.strokeStyle=gold;c.lineCap='round';c.lineWidth=42;
    c.beginPath();c.moveTo(161,181);c.lineTo(284,139);c.stroke();
    c.strokeStyle=cream;c.lineWidth=13;
    c.beginPath();c.moveTo(278,141);c.lineTo(385,105);c.stroke();
    c.fillStyle=red;
    c.save();c.translate(161,181);c.rotate(-.33);
    for(let i=0;i<6;i++){
      c.beginPath();c.ellipse(i*24,0,17,38,-.12,0,Math.PI*2);c.fill();
      c.beginPath();c.ellipse(i*24,0,15,36,-.12,-2.66,-1.24);
      c.lineWidth=5;c.strokeStyle=gold;c.stroke();
    }
    c.restore();
    for(const u of [86,390])star(c,u,172,23,cream);
    c.font='italic 32px Georgia, serif';c.fillText('On roule tout doucement…',240,274);
  });
  label('taffy','TIRE D’ÉRABLE',0,896,1344,128,teal);
  let seed=274;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<27000;i++){
    c.fillStyle=i%2?'#54252025':'#ebc68945';
    c.fillRect(2048*next(),1024*next(),.7+7*next()**3,1.9*next());
  }
  const map=new T.CanvasTexture(canvas);map.name='sugar-illustrations';
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:map.name,map,vertexColors:true,roughness:.79,
    emissiveMap:map,emissive:0xffebbf,emissiveIntensity:.12});
  return {material,charts};
}
