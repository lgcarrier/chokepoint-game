
// Materials are local to the estate. All sampling coordinates are in metres
// except the framed prints and the woven pieces, which have their own UVs.
function switchbackParquet(T) {
  const size=512, n=size*size, albedo=new Uint8ClampedArray(n*4), normals=new Uint8ClampedArray(n*4);
  const orm=new Uint8ClampedArray(n*4),height=new Float32Array(n);
  const fract=x=>x-Math.floor(x), hash=x=>fract(Math.sin(x*137.17+41.2)*34667.51);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    // Mirrored cuts form a continuous chevron. Staves are 14 cm wide.
    const u=i/size*4,v=j/size*16,band=Math.floor(u),along=band%2?1-fract(u):fract(u);
    const across=(v+along*4),plank=Math.floor(across)%16,seed=hash(16*band+plank);
    const q=fract(across),edge=Math.min(q,1-q,along*4,4-along*4);
    const bevel=Math.min(1,edge*25),k=(i+j*size)*4;
    const grain=q+.039*Math.sin(6*along+seed*49+q*2)+.017*Math.cos(along*12+seed*33+q*3);
    const ring=Math.cos(grain*31+seed*9),fiber=Math.sin(grain*93+Math.sin(along*8+q*12)*.76);
    const d=(seed-.5)*38+ring*6+fiber*7+(hash(k)-.5)*23-42*(1-bevel);
    albedo.set([139+d,91+d*.86,54+d*.7,255],k);
    height[k/4]=bevel*.002+(ring+fiber)*.0002;
    orm.set([172+83*bevel,131+seed*33+fiber*8,0,255],k);
  }
  const at=(x,y)=>height[(x+size)%size+(y+size)%size*size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*size/4.48,dy=(at(x,y-1)-at(x,y+1))*size/4.48;
    const scale=127/Math.hypot(dx,dy,1);
    normals.set([128+dx*scale,128+dy*scale,128+scale,255],(x+y*size)*4);
  }
  function texture(data,srgb=false){
    const tex=new T.DataTexture(new Uint8Array(data.buffer),size,size,T.RGBAFormat);
    tex.repeat.setScalar(1/2.24);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true;tex.anisotropy=8;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    if(srgb)tex.colorSpace=T.SRGBColorSpace;
    tex.needsUpdate=true;return tex;
  }
  const packed=texture(orm);
  return new T.MeshStandardMaterial({map:texture(albedo,true),normalMap:texture(normals),aoMap:packed,
    roughnessMap:packed,roughness:1,vertexColors:true});
}

function switchbackTextile(T,print=false) {
  const canvas=document.createElement('canvas'),s=1024;
  canvas.width=s;canvas.height=print?640:s;
  const ctx=canvas.getContext('2d');
  let seed=601;
  function rand(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296;}
  function poly(color,points){
    ctx.fillStyle=color;ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  function diamond(x,y,r,color){
    poly(color,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]]);
  }
  if(print){
    // Screen-printed valley, with a cream paper margin and overlapping inks.
    ctx.fillStyle='#f8e1aa';ctx.fillRect(0,0,s,640);
    ctx.beginPath();ctx.rect(26,26,972,588);ctx.clip();
    ctx.fillStyle='#e59b61';ctx.fillRect(0,0,s,640);
    ctx.beginPath();ctx.arc(713,179,107,0,Math.PI*2);ctx.fillStyle='#ffe7a0';ctx.fill();
    for(let i=0;i<32;i++){
      const x=rand()*s,y=rand()*200+30;
      ctx.fillStyle='#f6c387';ctx.fillRect(x,y,45+rand()*125,2+rand()*5);
    }
    for(const [x,y,w,col] of [[215,165,365,'#717585'],[846,204,379,'#83565b'],[466,66,481,'#304961']]){
      poly(col,[[x-w,522],[x-w*.5,y+154],[x-w*.4,y+163],[x,y],[x+w*.35,y+173],[x+w*.52,y+202],[x+w,522]]);
      poly('#ffedcb',[[x-w*.4,y+163],[x,y],[x+w*.26,y+129],[x+w*.095,y+86],
        [x+w*.175,y+165],[x,y+48],[x-29,y+133],[x-58,y+93],[x-134,y+162],[x-95,y+104]]);
      poly('#ba7770',[[x,y+48],[x-96,482],[x-99,y+207],[x-156,y+266],[x-29,y+133]]);
    }
    for(const [j,ink] of ['#45676a','#244a4d','#112d35'].entries()){
      const level=x=>424+j*86+76*Math.sin(x*.005-j*2);
      const points=[[0,640]];
      for(let x=0;x<=1030;x+=5){
        const y=level(x),h=(j+1)*(12+rand()*33);
        points.push([x,y]);
        if(rand()<.5)poly(ink,[[x-h*.16,y+15],[x,y-h],[x+h*.16,y+15]]);
      }
      poly(ink,[...points,[1030,640]]);
    }
  }else{
    const wine='#962f25',navy='#17323b',gold='#e2ae61',ivory='#ffdda2',rust='#bd5532',jade='#48807b';
    for(const [i,col] of [navy,gold,wine,ivory,navy,jade,navy,wine,gold,navy,wine].entries()){
      const a=[0,8,12,27,31,36,42,99,113,119,129][i];
      ctx.fillStyle=col;ctx.fillRect(a,a,s-2*a,s-2*a);
    }
    function star(x,y,r,a,b){
      for(let i=0;i<8;i++){
        const u=Math.PI*i/4;
        poly(a,[[x,y],...[u-.39,u,u+.39].map((v,j)=>[x+Math.cos(v)*r*(j===1?1:.59),y+Math.sin(v)*r*(j===1?1:.59)])]);
      }
      diamond(x,y,r*.39,b);diamond(x,y,r*.17,a);
    }
    for(let i=0;i<17;i++){
      const t=70+i*55.25;
      for(const side of [70,954]){
        star(t,side,27,i%2?gold:ivory,rust);star(side,t,27,i%2?gold:ivory,rust);
      }
    }
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const x=512+i*83,y=512+j*83;
      diamond(x,y,39,(i+j)%2?'#71231d':'#853521');
      star(x,y,(i+j)%2?27:33,(i+j)%2?rust:gold,navy);
    }
    for(const [r,ink] of [[364,ivory],[353,navy],[324,rust],[314,navy],[279,jade],[271,navy]])diamond(512,512,r,ink);
    star(512,512,244,gold,wine);star(512,512,204,wine,navy);star(512,512,139,ivory,rust);star(512,512,89,jade,navy);
    for(let j=0;j<4;j++){
      ctx.translate(512,512);ctx.rotate(Math.PI/2);ctx.translate(-512,-512);
      for(let i=1;i<10;i++)star(512+i*29,222+i*29,13,ivory,wine);
    }
  }
  const img=ctx.getImageData(0,0,s,canvas.height);
  for(let i=0;i<img.data.length;i+=4){
    const dye=(rand()-.5)*(print?24:42)+(!print&&i%12===0?-14:0);
    for(let j=0;j<3;j++)img.data[i+j]+=dye;
  }
  ctx.putImageData(img,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,roughness:.91,vertexColors:true});
}

// Retain the authored rectangular cuts and all four reveals. Separate the
// roof membrane and slate from their interior faces, including the skylight.
function switchbackFinishBox(draw,k,b) {
  const [x,y,z]=b.min,[X,Y,Z]=b.max;
  if(b.id.startsWith('mountain-print-')||b.id==='hearth-embers')return;
  if(b.id==='duvet'||b.id.startsWith('suite-pillow-')){
    // Soft rounded corners within the existing mattress and pillow bounds.
    const cx=(x+X)/2,cz=(z+Z)/2,r=Math.min(.105,(Y-y)*.51);
    const ring=(h,t)=>Array.from({length:24},(_,j)=>{
      const a=(Math.floor(j/6)+j%6/5)*Math.PI/2;
      return [(j<6||j>=18?X-r:x+r)+t*r*Math.cos(a),h,(j<12?Z-r:z+r)+t*r*Math.sin(a)];
    });
    let last=ring(y,.45);
    for(const [h,t] of [[y+r*.48,1],[Y-r*.38,1],[Y,.54]]){
      const next=ring(h,t);
      for(let j=0;j<24;j++){
        const q=(j+1)%24;
        draw.face(k.white,[last[j],last[q],next[q],next[j]],[last[j][0]-cx,0,last[j][2]-cz],t===1?.87:1);
      }
      last=next;
    }
    draw.face(k.white,last,[0,1,0]);return;
  }
  if(b.id==='landscape-print-paper'){
    draw.face(k.print,[[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],[0,0,1],1,[[0,0],[1,0],[1,1],[0,1]]);
    return;
  }
  const upstairs=b.id.startsWith('maintenance-roof-');
  const floor=/^(lounge-slab-|suite-deck-|veranda-deck)/.test(b.id);
  const textile=['hall-runner','wool-throw'].includes(b.id);
  const frame=/door-.*-jamb|cross-timber|stair-guard|handrail/.test(b.id);
  const m=upstairs?k.plaster:frame?k.walnut:b.id.startsWith('grand-timber-flight-nosing')?k.brass:k[b.material];
  const top=upstairs?k.roof:floor?k.parquet:textile?k.rug:m;
  // The veranda wall head otherwise coincides with the suite floor.
  draw.box(m,x,y,z,X,floor?Y+.002:Y,Z,{shade:b.shade,top,topUV:textile?[[0,1],[1,1],[1,0],[0,0]]:undefined});
}

export { switchbackFinishBox, switchbackParquet, switchbackTextile };
