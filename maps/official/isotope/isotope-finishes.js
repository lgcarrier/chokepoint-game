
// Baked at load time, in metres. The same height field drives the material
// colour, pits, edge reflections and tangent normals. No source images.
function isotopeSheet(T,kind) {
  const size=512, mask=size-1, len=size*size;
  const plate=kind==='deck', wall=kind==='form', span=plate?2.4:wall?3.6:4;
  const pigment=new Uint8ClampedArray(len*4), orm=new Uint8ClampedArray(len*4);
  const normals=new Uint8ClampedArray(len*4), height=new Float32Array(len);
  const noise=new Float32Array(len);
  let seed=0x12af476;
  for(let i=0;i<len;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    noise[i]=seed/4294967296;
  }
  function field(u,v,w,h=w) {
    const x=u*w,y=v*h,i=x|0,j=y|0,a=x-i,b=y-j;
    const l=i%w,r=(i+1)%w,t=(j%h)*size,d=((j+1)%h)*size;
    const sx=a*a*(3-2*a),sy=b*b*(3-2*b);
    return (noise[l+t]*(1-sx)+noise[r+t]*sx)*(1-sy)+(noise[l+d]*(1-sx)+noise[r+d]*sx)*sy;
  }
  const limit=n=>Math.min(1,Math.max(0,n));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,k=i*4,u=(x+.5)/size,v=(y+.5)/size;
    const grain=noise[i]-.5,fleck=field(u,v,183)-.5;
    const stain=field(u,v,5)*.49+field(u,v,13)*.32+field(u,v,33)*.19-.5;
    const run=wall?field(u,v,91,5)-.5:plate?field(u,v,8,253)-.5:field(u,v,68)-.5;
    const a=Math.abs((u*2)%1-.5),b=Math.abs((v*2)%1-.5);
    const edge=(.5-Math.max(a,b))*span/2;
    const bevel=limit(1-edge/.022),joint=limit(1-edge/.010);
    const radial=Math.hypot(a-.451,b-.451);
    const stud=plate?limit((.022-radial)*260):0;
    const rim=plate?limit(1-Math.abs(radial-.022)*175):0;
    const pit=plate?0:limit((fleck+grain*.32-.39)*13);
    const wear=plate?limit((run*.6+fleck+grain*.38+stain-.49)*7):0;
    const value=(plate?123:wall?169:142)+stain*65+grain*(plate?11:24)+fleck*24+run*18
      -pit*53-bevel*14-joint*80+stud*44-rim*50-wear*32;
    pigment[k]=value+(wall?4:plate?-12:0)+wear*44;
    pigment[k+1]=value+(plate?1:0);
    pigment[k+2]=value+(wall?-9:plate?7:-3)-wear*17;
    pigment[k+3]=255;
    orm[k]=255-74*pit-92*joint-60*rim;
    orm[k+1]=(plate?145:wall?211:183)+grain*14+stain*57+bevel*35+wear*60-38*stud;
    orm[k+2]=plate?133+stud*97-wear*105:0;orm[k+3]=255;
    height[i]=(grain*.15+fleck*.25+run*.12)*(plate?.26:1)-pit*.55-bevel*.52-joint*.65+stud*.5-rim*.3;
  }
  for(let i=0;i<len;i++){
    const x=i&mask,row=i-x;
    const dx=height[row+((x-1)&mask)]-height[row+((x+1)&mask)];
    const dy=height[(i-size+len)%len]-height[(i+size)%len];
    const s=127/Math.sqrt(1+dx*dx+dy*dy);
    normals.set([128+s*dx,128+s*dy,128+s,255],i*4);
  }
  function texture(bytes,name) {
    const tex=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat);
    tex.name='isotope-'+kind+'-'+name;
    tex.wrapT=tex.wrapS=T.RepeatWrapping;tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=8; tex.repeat.setScalar(1/span);
    if(name==='pigment')tex.colorSpace=T.SRGBColorSpace;
    tex.needsUpdate=true;return tex;
  }
  const packed=texture(orm,'orm');
  return {map:texture(pigment,'pigment'),normalMap:texture(normals,'normal'),
    roughnessMap:packed,aoMap:packed,metalnessMap:packed};
}

function isotopeFinishes(T,kit) {
  const start=performance.now();
  const finish=(name,maps,scale)=>new T.MeshStandardMaterial({
    name:'isotope-'+name,...maps,roughness:1,metalness:1,vertexColors:true,
    normalScale:new T.Vector2(scale,scale),aoMapIntensity:.63,
  });
  const cast=isotopeSheet(T,'form');
  kit.concrete=finish('formwork',cast,.52);
  kit.deck=finish('steel-panels',isotopeSheet(T,'deck'),.64);
  kit.deck.envMapIntensity=.54;
  // Rain, surface ripples and shelter still come from the playable storm.
  // The host scales horizontal UVs by 2.25. Compensate once for a 4 m chart.
  const slab=isotopeSheet(T,'slab');
  Object.assign(kit.paving,slab);
  kit.paving.userData.sl.uSlUv.value.x=kit.paving.userData.sl.uSlUv.value.y=1/2.25;
  kit.paving.normalScale.set(.56,.56);
  kit.paving.userData.sl.uSlMacro.value.x=.18;
  kit.paint=finish('enamel',cast,.29);
  kit.paint.color.setHex(0x418190);
  kit.paint.roughness=.70;
  kit.oxide=kit.paint.clone();kit.oxide.name='isotope-oxide';
  kit.oxide.color.setHex(0xde6734);
  kit.paint.metalnessMap=kit.oxide.metalnessMap=null;
  kit.paint.metalness=kit.oxide.metalness=.16;
  kit.copper=new T.MeshStandardMaterial({name:'isotope-copper',color:0xd57d45,
    metalness:.69,roughness:.37,vertexColors:true});
  kit.amber=new T.MeshBasicMaterial({name:'isotope-amber',color:new T.Color(2.8,.66,.085),vertexColors:true});
  kit.ice=new T.MeshBasicMaterial({name:'isotope-ice',color:new T.Color(.46,1.54,1.95),vertexColors:true});
  kit.finishStats={bakeMs:performance.now()-start,size:512,sets:3,anisotropy:8,
    bytesWithMips:9*4*(512*512*4-1)/3};
}

// One emissive atlas for wired clerestory glass, dial faces, local readouts,
// and the plant's enamel identification panels. Opaque backs remain solid.
function isotopeInstruments(T,kit) {
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d'),charts={};
  function cell(name,x,y,w,h,draw) {
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();
    charts[name]=[(x+2)/2048,1-(y+h-2)/1024,(x+w-2)/2048,1-(y+2)/1024];
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function text(color,s,x,y,size,max=490) {
    c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(s,x,y,max);
  }
  for(const [i,name,top,bottom,glow] of [
    [0,'sea','#132932','#529aa9','#b1f2fa'],[1,'honey','#423630','#c78c4d','#ffda95'],
    [2,'night','#0d171e','#243948','#477283']
  ])cell(name,i*512,0,512,256,(w,h)=>{
    const grad=c.createLinearGradient(0,0,54,h);
    grad.addColorStop(0,top);grad.addColorStop(.36,bottom);grad.addColorStop(1,top);
    rect(grad,0,0,w,h);
    for(let j=0;j<64;j++)rect('rgba(6,14,22,'+(.055+.055*Math.sin(j*31))+')',8*j,0,4,h);
    for(let k=0;k<2;k++){
      c.shadowColor=glow;c.shadowBlur=26;rect(glow,50+k*256,42,182,8);c.shadowBlur=0;
      rect('rgba(0,8,12,.33)',k*256+25,143,62,117);
      rect('rgba(12,16,21,.38)',k*256+124,185,117,71);
    }
    for(let y=0;y<h;y+=16)rect('rgba(10,23,27,.22)',0,y,w,2);
    for(let x=0;x<w;x+=16)rect('rgba(17,38,41,.20)',x,0,1,h);
    for(let i=0;i<2800;i++)rect('rgba(220,245,255,.13)',i*127.39%512,i*i*.417%256,1,1+i%8);
  });
  cell('scope',1536,0,512,256,()=>{
    rect('#0a202a',0,0,512,256);
    for(let i=0;i<512;i+=20)rect('#234346',i,30,1,194);
    for(let y=30;y<230;y+=20)rect('#234346',0,y,512,1);
    text('#86ffdd','GEO   /   P-04       04:18',16,25,19);
    for(let i=0;i<326;i++){
      rect('#71ffca',i+8,114+Math.sin(i*.035)*24+Math.sin(i*.16)*6,2,4);
      rect('#ffaa46',i+8,166+Math.cos(i*.042)*18,2,3);
    }
    for(let i=0;i<6;i++){
      rect('#184345',347+26*i,66,16,123);
      rect(i===4?'#ff9a33':'#6bddcf',347+26*i,95+i*23%61,16,94-i*23%61);
    }
    text('#98d3ce','P1    3.06 MPa       T2    184 °C',12,243,18);
  });
  for(const [i,key,title,sub] of [[0,'A','REACTOR','RÉACTEUR'],[1,'B','CORE','CONFINEMENT'],
    [2,'04','ISOTOPE','GÉOTHERMIE'],[3,'G','FREIGHT','EXPÉDITION']]){
    cell(key,i*512,256,512,256,()=>{
      rect('#15252a',0,0,512,256);rect(i===1||i===3?'#b44a1f':'#166276',6,6,500,244);
      rect('#f3da9f',18,18,476,6);rect('#f3da9f',18,232,476,6);
      text('#f7f0d7',key,19,196,189,176);
      text('#ffe6a5','ISO   /   0'+[1,2,4,6][i],218,69,26);
      text('#f3f2de',title,215,141,52,276);text('#f6dec0',sub,218,189,30,270);
    });
  }
  for(let i=0;i<3;i++)cell('tank'+(i+1),i*256,512,256,256,()=>{
    rect('#12313c',0,0,256,256);rect('#e7aa41',0,20,256,10);
    text('#f6e8c4','0'+(i+1),22,184,167,213);text('#f5d397','P   /   COOLING',35,223,24,198);
  });
  cell('dial',768,512,256,256,()=>{
    rect('#17292e',0,0,256,256);
    c.translate(128,128);c.beginPath();c.arc(0,0,117,0,2*Math.PI);c.fillStyle='#faf0cc';c.fill();
    text('#244049','MPa',-28,66,23);
    for(let i=0;i<=40;i++){
      c.save();c.rotate((i-20)*.115);rect(i<33?'#202730':'#d94124',-2,-109,4,i%5?12:26);c.restore();
    }
    c.rotate(.67);rect('#b8371c',-4,-91,8,115);rect('#1d2c30',-9,-9,18,18);
  });
  for(let i=0;i<4;i++)cell('bay'+i,1024+(i%2)*512,512+256*(i>>1),512,256,()=>{
    rect('#1b2e35',0,0,512,256);rect('#37464a',8,9,496,238);
    for(let k=0;k<3;k++){
      rect('#142327',22+k*124,26,106,65);text('#89d9bb','0'+(k+i)+'.'+(7-i),35+k*124,68,28);
      for(let j=0;j<4;j++){
        rect('#1c2c31',24+k*124,106+j*32,106,20);
        rect((j+k+i)%3?'#75c2a9':'#fa8e3b',30+k*124,110+j*32,19,12);
        rect('#798788',56+k*124,111+j*32,58,7);
      }
    }
    text('#ebc57d','C-'+(i+1),409,49,29);
    for(let j=0;j<17;j++)rect('#18242a',406,61+j*10,76,6);
  });
  cell('lift',0,768,1024,256,()=>{
    rect('#222729',0,0,1024,256);text('#f9ca67','ISOTOPE     /     25 t',65,181,128,896);
  });
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='isotope-instruments';
  kit.instruments=new T.MeshStandardMaterial({name:'isotope-instruments',map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.85,roughness:.42,metalness:.18,vertexColors:true});
  kit.charts=charts;
}

export { isotopeFinishes, isotopeInstruments };
