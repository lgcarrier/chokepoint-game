// Local print shop. One atlas for worn crossing paint, recycling decals and
// the screen-printed broadsides stapled to the alley fences.
export function streetPrint({T,draw}){
  const page=document.createElement('canvas');
  page.width=page.height=1024;
  const ctx=page.getContext('2d');
  let seed=1948;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ellipse=(x,y,a,b,tint,angle=0)=>{
    ctx.fillStyle=tint;ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,Math.PI*2);ctx.fill();
  };
  const text=(s,x,y,size,max,tint,font='Arial')=>{
    ctx.fillStyle=tint;ctx.font='bold '+size+'px '+font;ctx.textAlign='center';ctx.fillText(s,x,y,max);
  };
  const paper='#ffeec7',navy='#173849',red='#bd3931',gold='#e99328',mint='#a8d2b3';
  for(let row=0;row<4;row++){
    ctx.save();ctx.translate(0,row*128);ctx.beginPath();ctx.rect(0,0,1024,128);ctx.clip();
    ctx.fillStyle=row===3?'#d8a43a':'#d6d2bf';ctx.fillRect(0,0,1024,128);
    // A pair of wheel tracks with chipped paint along both stencil edges.
    for(const x of [209+rand()*65,714+rand()*60]){
      const g=ctx.createLinearGradient(x-120,0,x+120,0);
      g.addColorStop(0,'#31343700');g.addColorStop(.5,'#31343758');g.addColorStop(1,'#31343700');
      ctx.fillStyle=g;ctx.fillRect(x-120,0,240,128);
    }
    ctx.globalCompositeOperation='destination-out';
    for(let i=0;i<970;i++){
      const chip=i<710;
      const y=chip?(i%2?128:0):128*rand();
      const r=rand()**4;
      ellipse(1024*rand(),y,1+r*(chip?9:2.8),1+r*(chip?6:3.5),'black',rand()*2);
    }
    ctx.restore();
  }
  for(let i=0;i<4;i++){
    ctx.save();ctx.translate(256*i,512);
    const base=[navy,paper,'#ece7cf','#264e41'][i];
    ctx.fillStyle=base;ctx.fillRect(0,0,256,512);
    ctx.strokeStyle=i===1?red:i===2?navy:paper;ctx.lineWidth=3;ctx.strokeRect(11,12,234,488);
    if(i===0){
      text('LA FÊTE',128,81,61,208,paper);
      text('DES RÉCOLTES',128,121,32,203,gold);
      ellipse(128,260,95,105,paper);
      for(const s of [-1,1])ellipse(128+s*27,207,37,14,'#4e7748',.45*s);
      for(let j=-2;j<=2;j++)ellipse(128+28*j,278,30,65-j*j*4,j%2?red:gold);
      text('AU MARCHÉ',128,419,42,202,paper);
      text('SAMEDI   •   9 h à 16 h',128,463,21,203,mint);
    }else if(i===1){
      text('VENTE',128,89,68,211,navy);
      text('DE GARAGE',128,143,46,207,red);
      ctx.strokeStyle=navy;ctx.lineWidth=8;
      for(const x of [70,186]){
        ctx.beginPath();ctx.arc(x,282,40,0,Math.PI*2);ctx.stroke();
      }
      ctx.strokeStyle=red;ctx.lineJoin='round';
      ctx.stroke(new Path2D('M70 282L110 222H166L130 282H70M130 282L104 204M186 282L160 197H184M91 204H119'));
      text('RUE DES ORMES',128,392,27,210,navy);
      text('DIMANCHE',128,452,43,206,red);
    }else if(i===2){
      text('CHAT PERDU',128,77,43,212,navy);
      ellipse(128,233,95,114,mint);
      ctx.fillStyle=navy;ctx.fill(new Path2D('M63 240L54 155L101 187H153L202 155L195 240Z'));
      ellipse(128,249,69,61,navy);
      for(const s of [-1,1]){
        ellipse(128+30*s,241,15,11,gold);ellipse(128+30*s,241,3,10,navy);
      }
      ellipse(128,262,7,5,paper);
      text('CHARLOT',128,403,42,204,navy);
      text('YEUX DORÉS',128,447,19,207,red);
      text('PATTES BLANCHES',128,475,19,207,red);
    }else{
      text('MONTRÉAL',128,61,29,207,paper);
      text('♻︎',128,263,199,198,paper);
      text('RECYCLAGE',128,328,37,209,paper);
      text('EN VRAC',128,365,23,201,mint);
      ctx.fillStyle=paper;ctx.fillRect(26,395,204,75);
      for(let j=0;j<180;j+=3+rand()*6){
        ctx.fillStyle=navy;ctx.fillRect(37+j,405,1+4*rand(),32);
      }
      text('R-240   •   03 17 08',128,461,20,180,navy);
    }
    ctx.restore();
  }
  const pixels=ctx.getImageData(0,0,1024,1024),data=pixels.data;
  for(let i=0;i<data.length;i+=4){
    const scale=i<1024*512*4?.65+.42*rand():.84+.23*rand();
    for(let j=0;j<3;j++)data[i+j]*=scale;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'ruelle-street-print',map,roughness:.87,alphaTest:.45,vertexColors:true});
  const print=(corners,n,x,y,w,h,shade=1)=>{
    const l=(x+2)/1024,r=(x+w-2)/1024,a=1-(y+h-2)/1024,b=1-(y+2)/1024;
    draw.polygon(material,corners,n,shade,[[l,a],[r,a],[r,b],[l,b]]);
  };
  function stripe(x,z,w,d,amber){
    const r=(x*17+z*39)|0;
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+s*w/2,.006,z+t*d/2]);
    if(d>w)corners.push(corners.shift());
    if(r%2)corners.push(...corners.splice(0,2));
    const start=r%67;
    print(corners,[0,1,0],start,128*(amber?3:r%3),1024-start-r%37,128,.85+.105*Math.cos(x*2+z));
  }
  function poster(index,x,y,z,w,h,side=1,tilt=0,shade=1){
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[
      x+side*(s*w-t*h*tilt)*.5,y+(t*h+s*w*tilt)*.5,z
    ]);
    print(corners,[0,0,side],index*256,512,256,512,shade);
  }
  return {stripe,poster};
}
