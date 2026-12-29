// One atlas contains the hand-stencilled site letters, ceramic lane signs
// and the cooperage's brass trade mark. All faces share one draw.
function enamel(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const g=canvas.getContext('2d');
  let seed=3811;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cells={};
  function cell(name,x,y,w,h,draw){
    g.save();g.translate(x,y);draw(w,h);g.restore();
    cells[name]=[[x+2,y+h-2],[x+w-2,y+h-2],[x+w-2,y+2],[x+2,y+2]].map(([a,b])=>[a/2048,1-b/2048]);
  }
  const lettering=(s,x,y,size,font='Arial')=>{
    g.font='bold '+size+'px '+font;
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  };
  for(const [i,site] of ['A','B'].entries())cell(site,1024*i,0,1024,1024,()=>{
    g.translate(512,512);g.rotate(-.082*i-.038);
    g.strokeStyle=g.fillStyle='#a33223';g.lineWidth=26;
    g.setLineDash([274,27,430,13]);
    g.beginPath();g.arc(0,0,442,0,Math.PI*2);g.stroke();
    lettering(site,0,38,770);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<28000;i++)g.fillRect((random()-.5)*990,(random()-.5)*990,random()**4*8,random()*5);
  });
  for(const [i,label] of ['A    CHAPEL','CELLAR    B','MID','HARBOR','A    LONG','B    TUNNEL'].entries()){
    cell(label,i%2*1024,1024+256*Math.floor(i/2),1024,256,()=>{
      g.fillStyle='#11446d';g.fillRect(0,0,1024,256);
      g.strokeStyle=g.fillStyle='#fdf2cb';g.lineWidth=7;g.strokeRect(17,17,990,222);
      const sign=i===2?0:i===0||i===4?-1:1;
      lettering(label,512-sign*91,139,120,'Georgia');
      if(sign){
        g.translate(512+365*sign,128);g.scale(sign,1);
        g.lineWidth=19;g.beginPath();g.moveTo(-73,0);g.lineTo(65,0);g.moveTo(6,-62);g.lineTo(68,0);g.lineTo(6,62);g.stroke();
      }
    });
  }
  cell('estate',0,1792,1536,256,()=>{
    g.fillStyle='#51251e';g.fillRect(0,0,1536,256);
    g.strokeStyle=g.fillStyle='#f1c881';g.lineWidth=4;g.strokeRect(15,15,1506,226);
    lettering('ΚΤΗΜΑ   ΚΑΛΔΕΡΑ',768,139,110,'Georgia');
    for(const x of [126,1410])for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){
      g.beginPath();g.arc(x+(i-(3-j)/2)*33,82+j*32,14,0,2*Math.PI);g.fill();
    }
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ink=new T.MeshStandardMaterial({name:'caldera-enamel-signs',map,vertexColors:true,roughness:.61,alphaTest:.28});
  return {ink,cells};
}

export function signs(T,l,k,{box,face}){
  const {ink,cells}=enamel(T);
  function sign(id,x,y,z,w,axis=2,s=1){
    const h=w/(id==='estate'?6:4);
    const point=(u,v,d)=>[x+(axis===2?u:d)*s,y+v,z+(axis===2?d:-u)*s];
    const n=axis===2?[0,0,s]:[s,0,0];
    const a=point(-w/2-.06,-h/2-.063,0),b=point(w/2+.06,h/2+.063,.082);
    box(id==='estate'?k.wood:k.limestone,...a.map((v,i)=>Math.min(v,b[i])),...a.map((v,i)=>Math.max(v,b[i])));
    face(ink,[point(-w/2,-h/2,.088),point(w/2,-h/2,.088),point(w/2,h/2,.088),point(-w/2,h/2,.088)],n,1,cells[id]);
    for(const u of [-1,1])for(const v of [-1,1]){
      const x=u*(w/2-.065),y=v*(h/2-.063);
      const head=Array.from({length:8},(_,i)=>point(x+.019*Math.cos(i*.7854),y+.019*Math.sin(i*.7854),.092));
      face(k.brass,head,n);
    }
  }
  sign('A    CHAPEL',44.7,3.8,47.36,2.46);
  sign('CELLAR    B',53.1,7.071,41.151,2.47);
  sign('A    LONG',42.6,3.66,84,2.62);
  sign('B    TUNNEL',57.2,4.43,84,2.82);
  sign('MID',48,4.39,84,1.72);
  sign('MID',48,1.48,42.55,1.83);
  sign('CELLAR    B',50.9,.42,42.55,2.27);
  sign('HARBOR',51.52,.45,75.4,2.17,2,-1);
  sign('MID',56,.5,58,2.5,2,-1);
  sign('estate',82,8.94,24.19,5.89);
  for(const x of [79.34,84.66])box(k.wood,x-.09,8.42,23.96,x+.09,9.39,24.21);
  sign('CELLAR    B',58.79,5.65,20.55,2.85);
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  if(variant==='hostage')return;
  for(const [id,{min,max}] of Object.entries(l.sites)){
    if(variant==='caldera_rooftop_watch'&&id==='A'||variant==='caldera_cliff_breach'&&id==='B')continue;
    const [x,y,z]=l.goals[id],r=2.06;
    face(ink,[[x-r,y+.009,z+r],[x+r,y+.009,z+r],[x+r,y+.009,z-r],[x-r,y+.009,z-r]],[0,1,0],1,cells[id]);
    for(const a of [min.x,max.x])for(const b of [min.z,max.z]){
      const u=a===min.x?1:-1,v=b===min.z?1:-1;
      for(const [w,d] of [[.108,1.46],[1.46,.108]]){
        face(k.wine,[[a,y+.007,b],[a+w*u,y+.007,b],[a+w*u,y+.007,b+d*v],[a,y+.007,b+d*v]],[0,1,0]);
      }
    }
  }
}
