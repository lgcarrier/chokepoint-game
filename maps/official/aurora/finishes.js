import {trackPrinter,snowEdges} from './tracks.js';

// Station graphics are drawn once at load. The wall joints, fasteners,
// anti-slip inserts, service legends and door identifiers have physical scale.
export function graphics(T,layout,k,{face}){
  const canvas=(w,h=w)=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d');
  };
  const texture=(ctx,name,span=1)=>{
    const t=new T.CanvasTexture(ctx.canvas);
    t.name='aurora-'+name;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/span);
    return t;
  };
  const paint=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const type=(c,col,label,x,y,h,width)=>{
    c.font='900 '+h+'px Arial, sans-serif';c.fillStyle=col;c.fillText(label,x,y,width);
  };
  let seed=54078;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // A separate packed trail sheet keeps the snow under the road and
  // the adjacent berms continuous through the two changes of heading.
  const tread=trackPrinter(T,layout,face,random);
  snowEdges(layout,{face},k.snow);
  const tire=canvas(2048);
  tire.scale(20.48,20.48);
  const track=(path,width,opacity)=>{
    tire.beginPath();tire.moveTo(...path[0]);
    for(const [x,z] of path.slice(1))tire.lineTo(x,z);
    tire.strokeStyle='rgba(24,39,57,'+opacity+')';tire.lineCap='butt';tire.lineJoin='round';
    tire.lineWidth=width;tire.stroke();
  };
  for(const path of [
    [[12.9,42],[12.4,51],[11.6,57],[10.5,61],[9,69],[9.1,73],[10.5,76],[13.4,78],[19,80],[25,83.5],[35,84.5],[48,86],[56,89],[64,89]],
    [[46,15],[48,23],[47.5,32],[49,38],[52,44],[55,46],[60,47]]]){
    const main=path[0][0]<20;
    for(let j=0;j<35;j++)track(path.map(([x,z])=>[x+random()-.5,z+random()-.5]),random()*(main?5.35:3.6),main?.024:.009);
    for(const s of [-1,1]){
      const p=path.map(([x,z],i)=>{
        const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
        const dx=b[0]-a[0],dz=b[1]-a[1],r=s*.94/Math.hypot(dx,dz);
        return [x+dz*r,z-dx*r];
      });
      track(p,.61,.16);
      tread(p);
    }
  }
  // Boots leaving the airlocks compress the snow between the lugs.
  for(const path of [
    [[36,24],[40,24.4],[40.6,17],[46,13],[47,10]],
    [[48,10],[51,15],[56,18],[56,25.8],[64,25]],
    [[36,39.5],[40.7,39.6],[42.3,44.6],[46,45.6],[50,51.9]],
    [[64,39.3],[58,39.5],[51,38.8],[49,34],[48,28]],
    [[50,84],[48.1,87],[45,89.3],[44.9,91]],
    [[66.4,90.2],[66.9,86.3],[63.4,85.5],[63.5,84]],
    [[59,84.7],[55,86.1],[50,87],[49.7,84]],
    [[13.8,42],[14.1,47],[12.9,54],[11.3,62],[9.7,71],[12,76],[18.7,78.4],[28,82],[44,86]]
  ]){
    track(path,.78,.042);
    let step=0;
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z;
      const len=Math.hypot(dx,dz);
      for(let t=.18;t<len;t+=.59+random()*.13){
        const s=step++%2?1:-1;
        tire.save();tire.translate(x+dx*t/len,z+dz*t/len);
        tire.rotate(Math.atan2(-dx,dz)+random()*.2-.1);
        tire.translate(s*(.1+random()*.06),0);
        tire.globalAlpha=.39+random()*.5;
        paint(tire,'#203448ca',-.073,-.15,.146,.092);
        paint(tire,'#354c62d4',-.083,-.025,.166,.197);
        for(let j=0;j<3;j++)paint(tire,'#adc0cf82',-.078,.012+j*.05,.154,.02);
        tire.restore();
      }
    }
  }
  for(const {a,b} of layout.rails){
    for(const w of [1.1,.84,.63,.51])track([[a[0],a[2]],[b[0],b[2]]],w,.083);
  }
  tire.globalCompositeOperation='destination-out';
  for(let i=0;i<65000;i++)paint(tire,'#ffffff88',random()*66,10+random()*86,random()*.19,.04+random()*.1);
  const trail=new T.MeshBasicMaterial({name:'aurora-spoor',map:texture(tire,'tread'),opacity:.82,depthWrite:false,transparent:true});
  for(const s of layout.slabs)if(s.material==='snow'&&s.kind==='floor'){
    face(trail,s.top.map(([x,y,z])=>[x,y+.013,z]),[0,1,0],1,s.top.map(([x,,z])=>[x/100,1-z/100]));
  }
  const ctx=canvas(2048),uv={};
  const ink='#132936',white='#f0faff',amber='#ffb23c',teal='#1686a3';
  function cell(id,x,y,w,h,draw){
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();draw();ctx.restore();
    const a=(x+2)/2048,b=(x+w-2)/2048,c=1-(y+h-2)/2048,d=1-(y+2)/2048;
    uv[id]=[[a,c],[b,c],[b,d],[a,d]];
  }
  const names=[...new Set(layout.doors.map(d=>d.label)),'A  /  01','B  /  02','←   B  /  GEO','ICE  CORES','VENT  /  02'];
  names.forEach((label,i)=>cell(label,i%2*1024,Math.floor(i/2)*128,1024,128,()=>{
    const warm=/^B|PIPE|GEO/.test(label);
    paint(ctx,ink,0,0,1024,128);paint(ctx,warm?amber:teal,7,7,173,114);
    type(ctx,warm?ink:white,'0'+(warm?2:1),34,100,97,125);
    type(ctx,white,label,211,97,86,755);
    for(const y of [12,104])paint(ctx,white,988,y,12,12);
  }));
  for(const [i,id] of ['A','B'].entries())cell(id,i*768,1024,768,768,()=>{
    ctx.textAlign='center';type(ctx,'#cb372c',id,384,671,858,664);
    ctx.clearRect(380,0,10,768);
    for(let i=0;i<12000;i++)ctx.clearRect(random()*768,random()*768,random()*4,random()*4);
  });
  cell('hazard',0,1810,2048,96,()=>{
    paint(ctx,amber,0,0,2048,96);
    for(let x=-128;x<2050;x+=128){
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+64,0);
      ctx.lineTo(x+160,96);ctx.lineTo(x+96,96);ctx.fill();
    }
  });
  const atlas=texture(ctx,'signage');
  const sign=new T.MeshStandardMaterial({name:'aurora-signage',map:atlas,emissiveMap:atlas,emissive:0xffffff,
    emissiveIntensity:.43,roughness:.57,alphaTest:.48});
  const label=(id,v,n)=>face(sign,v,n,1,uv[id]);
  for(const [letter,x,z] of [['A',25.4,35.25],['B',77.4,31.9]]){
    const p=(a,b)=>[x+2.25*a,1.525,z+2.25*b];
    label(letter,[p(-1,1),p(1,1),p(1,-1),p(-1,-1)],[0,1,0]);
  }
  // Blurred, footprint-shaped contact shadows stay attached to the
  // supporting slab. Stacked crates do not shade the space below twice.
  const shade=canvas(256);
  shade.filter='blur(16px)';paint(shade,'#172333b0',44,44,168,168);
  const shadow=new T.MeshBasicMaterial({name:'aurora-contact',map:texture(shade,'contact'),transparent:true,depthWrite:false});
  for(const {x,y,z,w,d} of layout.props){
    if(y>2)continue;
    const p=(a,b)=>[x+a*w*.775,y+.029,z+b*d*.775];
    face(shadow,[p(-1,1),p(1,1),p(1,-1),p(-1,-1)],[0,1,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  return label;
}

// Layered air bubbles and inclusions in a single repeating ice sheet.
// The normal and roughness maps follow the same surface as the colour.
export function glacier(T,k){
  const size=1024,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  let seed=87;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI;
  const band=(x,t)=>15*Math.sin(x*tau/size+t*.021)+8*Math.sin(x*tau*3/size+2.3)+3*Math.sin(x*tau*7/size+t*.01);
  ctx.fillStyle='#63add6';ctx.fillRect(0,0,size,size);
  // Varying pressure in the ice forms dark rifts with a thin milky
  // fracture edge. Wrap the same branches horizontally and vertically.
  for(let j=0;j<32;j++){
    let x=rand()*size,y=rand()*size;
    const angle=rand()*tau,points=[[x,y]];
    for(let i=0;i<10;i++){
      const a=angle+(rand()-.5)*1.24,r=rand()*52;
      x+=Math.cos(a)*r;y+=Math.sin(a)*r;points.push([x,y]);
    }
    for(const u of [-size,0,size])for(const v of [-size,0,size]){
      ctx.beginPath();
      for(const [a,b] of points)ctx.lineTo(a+u,b+v);
      for(const [w,tone] of [[14,'#19568825'],[6,'#0a608b45'],[2.1,'#d3f9ffba']]){
        ctx.lineWidth=w;ctx.strokeStyle=tone;ctx.stroke();
      }
      ctx.lineTo(x+u-11,y+v+8);
      for(let i=points.length-1;i>=0;i--)ctx.lineTo(points[i][0]+u-8,points[i][1]+v+10);
      ctx.fillStyle='#b7e8ff4d';ctx.fill();
    }
  }
  for(let j=0;j<150;j++){
    const t=rand()*size;
    const thickness=rand()**3*49+1;
    ctx.strokeStyle=j%3?'rgba(240,255,255,.075)':'rgba(27,91,134,.18)';
    ctx.lineWidth=thickness;
    for(const offset of [-size,0,size]){
      ctx.beginPath();
      for(let x=-16;x<=size+16;x+=4)ctx.lineTo(x,t+offset+band(x,t));
      ctx.stroke();
    }
  }
  for(let j=0;j<100;j++){
    let x=rand()*size,y=rand()*size;
    const r=54+rand()*180;
    const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,'rgba(223,255,255,.36)');cloud.addColorStop(1,'rgba(180,229,250,0)');
    ctx.fillStyle=cloud;ctx.fillRect(0,0,size,size);
    ctx.beginPath();ctx.moveTo(x,y);
    const angle=rand()*tau;
    for(let n=0;n<22;n++){
      const a=angle+rand()*1.6-.8,len=rand()*13;
      x+=Math.cos(a)*len;y+=Math.sin(a)*len;ctx.lineTo(x,y);
      if(n===11){ctx.lineTo(x+17,y-27);ctx.moveTo(x,y);}
    }
    ctx.strokeStyle='rgba(33,113,160,.34)';ctx.lineWidth=1.8;ctx.stroke();
    ctx.strokeStyle='#eaffffad';ctx.lineWidth=.86;ctx.stroke();
  }
  for(let j=0;j<34000;j++){
    ctx.fillStyle=j%3?'#ebffff88':'#3184ab55';
    const x=rand()*size,y=rand()*size;
    ctx.fillRect(x,y,rand()*2,rand()*2.8);
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(.16);
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;map.name='aurora-ice-inclusions';
  k.iceWall=new T.MeshStandardMaterial({name:'aurora-glacier',map,bumpMap:map,bumpScale:.072,roughness:.33,
    emissiveMap:map,emissive:0x85cbff,emissiveIntensity:.26,vertexColors:true});
  k.iceCore=k.iceWall.clone();
  k.iceCore.name='aurora-sample';
  k.iceCore.emissiveIntensity=.52;
  const lens=map.clone();lens.repeat.setScalar(1.27);lens.needsUpdate=true;
  k.iceCore.map=k.iceCore.emissiveMap=k.iceCore.bumpMap=lens;
}
