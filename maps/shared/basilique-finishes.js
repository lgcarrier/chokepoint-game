
// Honed octagons and serpentine cabochons. A single cut supplies colour,
// relief in metres, ambient occlusion and the polish of the two stones.
function basiliquePavement(T){
  const size=1024,span=5.6,n=size*size;
  const color=new Uint8ClampedArray(n*4),normal=new Uint8Array(n*4),orm=new Uint8ClampedArray(n*4);
  const height=new Float32Array(n);
  let seed=817;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:65536},random);
  const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
  function noise(x,y,period){
    const a=x*period/size,b=y*period/size,i=Math.floor(a),j=Math.floor(b);
    const u=smooth(a-i),v=smooth(b-j),l=i&(period-1),r=(i+1)&(period-1);
    const top=(j&(period-1))*256,bot=((j+1)&(period-1))*256;
    return (field[top+l]*(1-u)+field[top+r]*u)*(1-v)+(field[bot+l]*(1-u)+field[bot+r]*u)*v;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,k=i*4,id=(x>>7)+8*(y>>7);
    const px=64-Math.abs((x&127)-63.5),py=64-Math.abs((y&127)-63.5);
    const cut=(px+py-23)*.7071,inset=cut<0;
    const grain=random(),salt=noise(x,y,128),cloud=noise(x,y,16);
    const edge=(inset?-cut:Math.min(cut,px,py))+.9*(grain-.5)-1.6*salt**6;
    const bevel=smooth((edge-.42)/1.42),top=smooth((edge-.7)/3.5);
    const strata=noise(x+cloud*48+salt*4,y+x+cloud*22,8);
    const line=1-smooth(Math.abs(strata-.5)*33);
    const grey=174+30*(field[id]-.5)+28*(cloud-.5)+14*(salt-.5)+12*(grain-.5)-40*line*salt;
    const value=inset?grey*.26:grey;
    color[k]=67+(value+(inset?-12:8)-67)*bevel;
    color[k+1]=66+(value+(inset?16:3)-66)*bevel;
    color[k+2]=64+(value+(inset?20:-6)-64)*bevel;
    color[k+3]=255;
    orm[k]=156+99*bevel;orm[k+1]=216-top*(117+(inset?18:0)+24*(field[id+64]-.5))+30*(cloud-.5);
    orm[k+3]=255;
    height[i]=.0019*bevel+.0011*top+.00021*grain+.00056*cloud-.00023*line;
  }
  const gain=size/(2*span),mask=size-1;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x);
    const dx=(height[y*size+((x-1)&mask)]-height[y*size+((x+1)&mask)])*gain;
    const dy=(height[((y-1)&mask)*size+x]-height[((y+1)&mask)*size+x])*gain;
    const scale=127.5/Math.hypot(dx,dy,1);
    normal[i]=128+scale*dx;normal[i+1]=128+scale*dy;normal[i+2]=127.5+scale;normal[i+3]=255;
  }
  function plate(bytes,srgb=false){
    const tex=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat);
    if(srgb)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.setScalar(1/span);tex.anisotropy=8;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  const packed=plate(orm);
  return new T.MeshStandardMaterial({name:'basilique-serpentine',map:plate(color,true),normalMap:plate(normal),
    aoMap:packed,roughnessMap:packed,roughness:1,vertexColors:true,side:T.DoubleSide});
}

// The same eight-point star appears in the vault coffers, glass and door bosses.
function basiliqueWorkshop(T,k,daylight,place=['BASILIQUE','M O N T   R O Y A L']){
  let seed=913;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI,sin=Math.sin,cos=Math.cos;
  function paint(name,w,h,draw,options={}){
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
    const c=sheet.getContext('2d');
    draw(c,w,h);
    const pixels=c.getImageData(0,0,w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const tone=.88+random()*.22;
      for(let j=0;j<3;j++)pixels.data[i+j]*=tone;
    }
    c.putImageData(pixels,0,0);
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='basilique-'+name;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return new T.MeshStandardMaterial({name:map.name,map,side:T.DoubleSide,vertexColors:true,roughness:.69,...options});
  }
  function circle(c,x,y,r,color,line=0){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke();}
    else{c.fillStyle=color;c.fill();}
  }
  function star(c,x,y,r,color){
    c.beginPath();
    for(let j=0;j<16;j++){
      const a=j*tau/16,R=r*(j%2?.29:j%4?.71:1);
      c.lineTo(x+R*cos(a),y+R*sin(a));
    }
    c.closePath();c.fillStyle=color;c.fill();
  }
  const lily=new Path2D('M0 -94 Q-32 -54 -14 -20 L-5 18 H-13 C-16 -62 -92 -41 -54 3 C-56 -19 -24 -12 -23 18 H-29 V27 H-19 Q-20 46 -41 50 Q-15 55 -10 27 H-6 L-11 51 L0 73 L11 51 L6 27 H10 Q15 55 41 50 Q20 46 19 27 H29 V18 H23 C24 -12 56 -19 54 3 C92 -41 16 -62 13 18 H5 L14 -20 Q32 -54 0 -94Z');
  function lys(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle='#efc479';c.fill(lily);
    c.strokeStyle='#ffebaa';c.lineWidth=2;c.stroke(lily);c.restore();
  }
  const gilt='#e2b568',ivory='#fee5a0',ink='#102135';
  k.pavement=basiliquePavement(T);
  k.skyVault=paint('ciel-etoile',512,512,c=>{
    c.fillStyle='#214060';c.fillRect(0,0,512,512);
    for(let i=0;i<360;i++)circle(c,random()*512,random()*512,1+random()*1.9,'#a7c2cb88');
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=i*128+64,y=j*128+64;
      star(c,x,y,17,gilt);circle(c,x,y,5,ivory);
    }
    for(const [inset,color,w] of [[4,ink,8],[13,gilt,5],[28,'#78949a',3],[33,ink,3]]){
      c.strokeStyle=color;c.lineWidth=w;c.strokeRect(inset,inset,512-2*inset,512-2*inset);
    }
    c.translate(256,256);c.rotate(Math.PI/4);
    c.strokeStyle=gilt;c.lineWidth=6;c.strokeRect(-139,-139,278,278);
    c.strokeStyle='#78a09e';c.lineWidth=11;c.strokeRect(-123,-123,246,246);
    circle(c,0,0,108,ink);circle(c,0,0,103,gilt,6);
    for(let i=0;i<16;i++){c.rotate(tau/16);circle(c,0,86,5,ivory);}
    star(c,0,0,80,gilt);circle(c,0,0,16,ivory);circle(c,0,0,9,'#a55137');
  });
  k.banner=paint('banniere',256,768,c=>{
    c.fillStyle='#731d31';c.fillRect(0,0,256,768);
    for(let i=0;i<256;i++){
      c.fillStyle='rgba(255,178,95,'+(.045+.034*sin(i*.19)+.04*random())+')';c.fillRect(i,0,1,768);
    }
    for(const d of [9,18]){c.strokeStyle=gilt;c.lineWidth=d===9?6:2;c.strokeRect(d,d,256-2*d,768-2*d);}
    for(const y of [62,640,691]){
      for(let i=0;i<5;i++)star(c,49+i*39,y,i===2?22:13,gilt);
    }
    circle(c,128,279,98,ink);circle(c,128,279,95,gilt,5);circle(c,128,279,87,ivory,2);
    lys(c,128,291,1.01);
    for(const y of [137,438,536])star(c,128,y,y===438?39:17,gilt);
    for(let i=0;i<14;i++)for(const x of [31,225])circle(c,x,92+i*39,3,gilt);
    for(let i=0;i<256;i+=4){c.fillStyle='#d59943';c.fillRect(i,739,2,29);}
  });
  k.panes=paint('diamonds',256,512,c=>{
    const bg=c.createLinearGradient(0,0,0,512);
    for(const [t,color] of [[0,'#142838'],[.37,'#5a9194'],[.60,'#385969'],[1,'#1f3136']])bg.addColorStop(t,color);
    c.fillStyle=bg;c.fillRect(0,0,256,512);
    for(let y=0;y<=16;y++)for(let x=-1;x<=4;x++){
      const a=x*64+32*(y%2),b=y*32;
      c.beginPath();c.moveTo(a-32,b);c.lineTo(a,b+32);c.lineTo(a+32,b);c.lineTo(a,b-32);c.closePath();
      c.fillStyle=random()<.13?'#f7b46a66':random()<.5?'#07192836':'#f2e5d125';
      c.fill();c.strokeStyle='#132730';c.lineWidth=3;c.stroke();
      c.fillStyle='#d4ad6c';c.fillRect(a-3,b-3,6,6);
    }
  },{metalness:.26,roughness:.3});
  const night=1-daylight;
  k.panes.emissiveMap=k.panes.map;k.panes.emissive.setHex(0xffac69);k.panes.emissiveIntensity=.95*night;
  k.skyVault.emissiveMap=k.skyVault.map;k.skyVault.emissive.setHex(0xcedafb);k.skyVault.emissiveIntensity=.29*night;
  k.dial=paint('horloge',512,512,c=>{
    c.translate(256,256);circle(c,0,0,256,ink);
    for(const r of [241,230,167,157])circle(c,0,0,r,gilt,r===241?10:3);
    for(let i=0;i<60;i++){
      c.rotate(tau/60);c.fillStyle=ivory;c.fillRect(-2,220,4,i%5?6:12);
    }
    c.font='bold 41px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    for(const s of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
      c.fillText(s,0,-194);c.rotate(tau/12);
    }
    star(c,0,0,140,'#355773');circle(c,0,0,95,'#597580',3);
    for(let i=0;i<12;i++){star(c,0,133,12,gilt);c.rotate(tau/12);}
  });
  k.dial.emissiveMap=k.dial.map;k.dial.emissive.setHex(0x92806a);
  k.medallion=paint('marqueterie',512,512,c=>{
    c.translate(256,256);circle(c,0,0,256,'#162f3a');
    for(const [r,w,col] of [[248,9,ivory],[218,31,'#963e36'],[190,8,gilt],[135,8,gilt],[85,10,'#366d73']])circle(c,0,0,r,col,w);
    for(let i=0;i<24;i++){
      c.rotate(tau/24);star(c,0,218,17,ivory);
      c.fillStyle=i%2?'#387575':'#e9c886';c.beginPath();c.moveTo(-21,181);c.lineTo(0,96);c.lineTo(21,181);c.fill();
    }
    star(c,0,0,100,ivory);circle(c,0,0,23,'#a04937');circle(c,0,0,15,gilt,4);
  },{roughness:.39});
  k.band=paint('frise',512,128,c=>{
    c.fillStyle='#193541';c.fillRect(0,0,512,128);
    for(const y of [6,118]){c.fillStyle=gilt;c.fillRect(0,y,512,5);}
    for(let i=0;i<4;i++){
      const x=i*128+64;
      c.beginPath();c.moveTo(x-62,64);c.lineTo(x,15);c.lineTo(x+62,64);c.lineTo(x,113);c.closePath();
      c.fillStyle=i%2?'#2e6769':'#833c36';c.fill();c.lineWidth=4;c.strokeStyle=gilt;c.stroke();star(c,x,64,36,ivory);
    }
  });
  k.seal=paint('atelier',384,240,c=>{
    c.fillStyle='#dfc28d';c.fillRect(0,0,384,240);
    c.strokeStyle='#542e26';c.lineWidth=5;c.strokeRect(9,9,366,222);
    c.lineWidth=2;c.strokeRect(16,16,352,208);
    circle(c,192,72,47,'#244347');lys(c,192,76,.52);
    c.fillStyle='#372621';c.font='bold 44px Georgia,serif';c.textAlign='center';c.fillText(place[0],192,165);
    c.font='bold 23px Arial';c.fillText(place[1],192,204);
    for(const x of [62,322])star(c,x,72,24,'#944c32');
  });
  k.ochreStone=k.limestone.clone();k.ochreStone.name='basilique-grès';k.ochreStone.color.setRGB(1.02,.74,.48);
  k.stoneGreen=k.marble.clone();k.stoneGreen.name='basilique-vert';k.stoneGreen.color.setRGB(.071,.19,.19);
  k.cedar=k.wood.clone();k.cedar.name='basilique-cedar';k.cedar.color.setHex(0xffe7bf);
  k.pipe=k.brass.clone();k.pipe.name='basilique-organ-metal';k.pipe.color.setHex(0xb5c2c7);k.pipe.roughness=.26;k.pipe.metalness=.68;
}

export { basiliqueWorkshop };
