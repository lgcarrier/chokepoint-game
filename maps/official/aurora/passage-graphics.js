// Station wayfinding, maintenance labels and the instruments on both routes
// share a metre-scaled sheet. Each inset leaves room for mip filtering.
const cells={
  lab:[0,0,768,128],hall:[0,128,768,128],probe:[768,0,256,256],
  survey:[0,256,1024,256],pressure:[0,512,512,256],heat:[512,512,512,256],
  supply:[0,768,512,128],return:[512,768,512,128],
  grille:[0,896,512,128],louvre:[512,896,512,128]
};

function atlas(T){
  const c=document.createElement('canvas');
  c.width=c.height=1024;
  const g=c.getContext('2d');
  const ink='#102331',ice='#76d9fb',blue='#087598',white='#ebfbff',amber='#ffb83f',red='#bf4125';
  const fill=(tone,x,y,w,h)=>{g.fillStyle=tone;g.fillRect(x,y,w,h);};
  const text=(tone,value,x,y,h,w)=>{
    g.fillStyle=tone;g.font='bold '+h+'px Arial, sans-serif';g.fillText(value,x,y,w);
  };
  const path=(tone,points,stroke)=>{
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x,y);
    if(stroke){g.strokeStyle=tone;g.lineWidth=stroke;g.stroke();}
    else{g.fillStyle=tone;g.fill();}
  };
  const disc=(tone,x,y,r)=>{
    g.fillStyle=tone;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const draw=(name,fn)=>{
    const [x,y,w,h]=cells[name];
    g.save();g.translate(x,y);fill(ink,0,0,w,h);g.beginPath();g.rect(0,0,w,h);g.clip();
    fn();
    g.restore();
  };
  for(const east of [false,true])draw(east?'hall':'lab',()=>{
    const accent=east?amber:ice;
    fill(accent,8,8,112,112);
    text(ink,east?'B':'A',31,100,96,72);
    text(white,east?'GEO HALL':'CRYO LAB',141,94,82,417);
    fill('#67808c',601,22,3,84);
    path(accent,[[651,68],[689,29],[727,68]],13);
    fill(accent,682,33,14,70);
  });
  draw('survey',()=>{
    fill(blue,6,6,1012,244);fill(ink,14,14,996,228);
    fill(amber,27,27,205,202);
    text(ink,'B',64,196,188,148);
    path(white,[[352,59],[283,128],[352,197]],24);
    fill(white,291,116,129,24);
    text(white,'GEOTHERMAL',455,134,91,521);
    fill(blue,458,151,513,3);
    text(ice,'ICE TUNNEL      /      LEVEL  −03',459,201,37,511);
  });
  draw('probe',()=>{
    fill(blue,5,5,246,52);
    text(white,'PZ   /   ICE',17,43,33,193);
    disc('#7dffce',225,31,8);
    text(ice,'−26.7°',16,134,77,226);
    for(let i=0;i<13;i++)fill('#225774',20+i*18,153,2,85);
    for(let i=0;i<5;i++)fill('#225774',20,153+i*21,216,2);
    path(ice,Array.from({length:73},(_,i)=>[20+i*3,199+12*Math.sin(i*.15)+7*Math.sin(i*.6)+4*Math.cos(i)]),3);
  });
  draw('pressure',()=>{
    for(const i of [0,1]){
      const x=134+244*i;
      disc('#536875',x,128,114);disc('#b4bfc6',x,125,108);disc(ink,x,129,103);disc(white,x,128,96);
      const pt=(a,r)=>[x-r*Math.cos(a),128-r*Math.sin(a)];
      for(let j=0;j<=40;j++){
        const a=j*Math.PI/30-Math.PI/6;
        path(j>33?red:ink,[pt(a,87),pt(a,j%5===0?67:77)],j%5===0?5:2);
      }
      text(ink,i?'°C':'bar',x-23,172,31,47);
      path(red,[[x-6,128],pt(i?1.85:1.27,77),[x+6,128]]);
      disc(ink,x,128,10);
    }
  });
  draw('heat',()=>{
    fill('#c5d1d4',5,5,502,246);fill(amber,11,11,490,234);
    path(ink,[[25,196],[112,41],[199,196]]);
    path(amber,[[49,182],[112,68],[175,182]]);
    fill(ink,79,165,66,7);
    for(const x of [96,112,128])path(ink,[[x,156],[x+4,144],[x-4,127],[x,115]],5);
    text(ink,'THERMAL',208,101,57,274);
    text(ink,'LOOP   /   02',210,155,43,274);
    fill(ink,211,173,271,4);
    text(ink,'7.2 bar      •      94 °C',212,211,30,270);
  });
  for(const hot of [false,true])draw(hot?'supply':'return',()=>{
    fill(hot?amber:ice,8,8,496,112);
    text(ink,hot?'HX  /  SUPPLY':'HX  /  RETURN',22,87,59,353);
    for(let i=0;i<2;i++){
      const x=hot?400+37*i:472-i*37;
      path(ink,[[x,30],[x+(hot?27:-27),64],[x,98]],14);
    }
  });
  draw('grille',()=>{
    for(let x=14;x<508;x+=22){
      fill('#020c11',x,14,15,96);
      fill('#435969',x+14,15,4,95);
    }
    for(const z of [8,114])fill('#6a8391',3,z,506,3);
  });
  draw('louvre',()=>{
    fill('#587283',3,3,506,122);
    for(let i=0;i<6;i++){
      fill('#243442',12,11+i*18,488,13);
      fill('#8c9ba5',13,23+i*18,486,4);
    }
    for(const x of [41,251,461])fill('#344956',x,8,9,112);
  });
  const map=new T.CanvasTexture(c);
  map.name='aurora-passage-graphics';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'aurora-field-plates',map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.62,roughness:.52});
}

export function passageGraphics(T,k,face){
  k.fieldPlates??=atlas(T);
  const print=(name,points,n)=>{
    const [x,y,w,h]=cells[name];
    const l=(x+4)/1024,r=(x+w-4)/1024,t=1-(y+4)/1024,b=1-(y+h-4)/1024;
    face(k.fieldPlates,points,n,1,[[l,b],[r,b],[r,t],[l,t]]);
  };
  function plate(name,[x,y,z],[nx,nz],w,h){
    const p=(u,v)=>[x+nz*u*w/2,y+v*h/2,z-nx*u*w/2];
    print(name,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[nx,0,nz]);
  }
  return {print,plate};
}

// Dendrites grow from the window gasket. Restrict the transparent overlay
// to the reveals so the running silhouette across the span stays clear.
export function windowRime(T,face){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256;
  const g=canvas.getContext('2d');
  let seed=40961;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const haze=g.createLinearGradient(0,256,0,0);
  for(const [h,a] of [[0,.63],[.11,.3],[.52,.04],[1,0]])haze.addColorStop(h,'rgba(195,234,255,'+a+')');
  g.fillStyle=haze;g.fillRect(0,0,1024,256);
  function twig(x,y,len,a,width){
    const dx=len*Math.sin(a),dy=-len*Math.cos(a);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.lineWidth=width;g.stroke();
    if(width<1)return;
    for(let i=1;i<6;i++){
      const u=i/6;
      for(const side of [-1,1])
        twig(x+dx*u,y+dy*u,len*(1-u)*(.15+.41*rand()),a+side*.84,width*.48);
    }
  }
  g.strokeStyle='#d5f5ff94';
  for(let i=0;i<270;i++){
    const x=1024*rand(),scale=rand()**2*(.7+.2*Math.cos(.017*x)+.1*Math.sin(.057*x));
    twig(x,257,17+200*scale,rand()*1.5-.65,.7+1.62*scale);
  }
  g.fillStyle='#e0faff59';
  for(let i=0;i<5200;i++)g.fillRect(rand()*1024,256-244*rand()**3,rand()*3,rand()*4);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const frost=new T.MeshBasicMaterial({name:'aurora-window-rime',map,transparent:true,depthWrite:false,opacity:.88});
  for(const s of [-1,1])for(let j=0;j<14;j++){
    const z=35+s*1.69,x=36+j*2;
    for(const top of [false,true]){
      const y=top?7.32:5.05,h=(top?-.28:.38)*(.76+.35*rand());
      const a=x+.061,b=x+1.939,flip=rand()>.5?1:0;
      face(frost,[[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z]],[0,0,-s],1,
        [[flip,0],[1-flip,0],[1-flip,1],[flip,1]]);
    }
  }
}
