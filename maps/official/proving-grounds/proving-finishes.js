
// Veneer, laminated decking and powder coat. The timber grain swirls locally
// around knots and changes direction across staggered board ends.
function provingTimber(T){
  const n=1024,bytes=new Uint8ClampedArray(n*n*4),slope=new Uint8ClampedArray(bytes.length);
  const height=new Float32Array(n*n);
  let seed=3851;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,cos,min,abs,exp}=Math;
  for(let row=0;row<16;row++){
    const shift=rand(),tone=rand()*23,knot=rand(),tilt=rand()*19;
    for(let y=row*64;y<row*64+64;y++)for(let x=0;x<n;x++){
      const idx=x+y*n,j=idx*4,v=y%64,d=(x/n+shift)%1,t=d*6.2832;
      const dx=Math.min(abs(d-knot),1-abs(d-knot))*365,dy=v-31-tilt*.54;
      const r=Math.sqrt(dx*dx+dy*dy);
      const g=v+.86*sin(t*3+v*.13)+1.14*sin(t*2+v*.04)+11*exp(-r*r*.003)*sin(dy*.12);
      const grain=sin(g*2.23+sin(g*.36)*2)+.42*sin(g*5.1+t*3);
      const speck=rand()-.5,ring=exp(-r*r*.006)*(sin(1.66*r)*16-31);
      const edge=min(v,63-v,min(d,1-d)*1024);
      const joint=edge<.95?.57:edge<2?.86:1;
      const value=(164+tone+5*grain+6*cos(g*.37)+13*speck+ring+5*sin(6*t+v*.27))*joint;
      bytes[j]=value;bytes[j+1]=.765*value;bytes[j+2]=.532*value;bytes[j+3]=255;
      height[idx]=.00019*grain+.00025*speck+.003*joint;
      slope[j+3]=130+grain*8+speck*16+68*(1-joint);
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4;
    slope[i]=128+16100*(height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n]);
    slope[i+1]=128+16100*(height[(y+n-1)%n*n+x]-height[(y+1)%n*n+x]);
    slope[i+2]=255;
  }
  function tile(data,rgb){
    const texture=new T.DataTexture(new Uint8Array(data.buffer),n,n);
    texture.name=rgb?'pg-ash-colour':'pg-ash-normal-gloss';
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.colorSpace=rgb?T.SRGBColorSpace:T.NoColorSpace;
    texture.repeat.setScalar(.25);texture.generateMipmaps=true;texture.anisotropy=8;
    texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  const wood=new T.MeshStandardMaterial({name:'proving-ash',vertexColors:true,roughness:1,
    map:tile(bytes,true),normalMap:tile(slope,false)});
  wood.customProgramCacheKey=()=>'proving-ash';
  wood.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=texture2D(normalMap,vNormalMapUv).a;
    `);
  };
  return wood;
}

// Technical prints on powder-coated plates and backlit monitors. All
// illustrations and labels share one atlas. The plan uses the actual survey.
function provingGraphics(kit,layout){
  const {T,draw}=kit,fr=window.CZMapLanguage.language==='fr';
  const paper=document.createElement('canvas');paper.width=paper.height=2048;
  const c=paper.getContext('2d'),map=new T.CanvasTexture(paper);
  const atlas={},ink='#112532',ice='#7aebf3',bone='#fcf2da',gold='#ffb644',red='#ff7042';
  const pigments=[ice,gold,'#83dabe',red,'#f6bb5c'];
  const names=fr?['CHAMP DE TIR','PARCOURS','VILLAGE','FOSSE','CANYON']:['RANGE','COURSE','VILLAGE','PIT','CANYON'];
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const type=(text,x,y,size,max,color=bone)=>{
    c.font='900 '+size+'px Arial, sans-serif';c.fillStyle=color;c.fillText(text,x,y,max);
  };
  function cell(name,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    rect(0,0,w,h,ink);paint();c.restore();
    atlas[name]=[[x+4,y+h-4],[x+w-4,y+h-4],[x+w-4,y+4],[x+4,y+4]].map(([a,b])=>[a/2048,1-b/2048]);
  }
  function contours(x,y,color){
    c.strokeStyle=color;
    for(let j=0;j<31;j++){
      c.lineWidth=j%5?1.6:3.8;c.beginPath();
      for(let i=0;i<=160;i++){
        const a=i*Math.PI/80,r=(.94+.15*Math.sin(3*a+.066*j)+.10*Math.sin(7*a)+.05*Math.cos(13*a+.1*j))*(98+j*17);
        c.lineTo(x+r*Math.cos(a),y+.64*r*Math.sin(a));
      }
      c.stroke();
    }
  }
  function insignia(x,y,s,color){
    c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);c.beginPath();c.moveTo(4,-3);c.lineTo(48,-21);
      c.lineTo(38,-6);c.lineTo(4,4);c.closePath();c.fill();
    }
    c.restore();
  }
  for(let i=0;i<5;i++)cell('route'+i,i%4*512,Math.floor(i/4)*512,512,512,()=>{
    const hue=pigments[i];
    rect(0,0,512,512,['#10576c','#954a1d','#146057','#902d29','#935220'][i]);
    contours(490,70,'#ffffff20');
    rect(0,0,512,16,hue);rect(0,403,512,109,ink);
    type('0'+(i+1),24,343,384,455);

    for(let j=0;j<12;j++)rect(34+j*38,371,26,8,hue);
    type(names[i],32,477,62,440,hue);
  });
  function plan(){
    for(let i=0;i<40;i++){
      rect(12+26*i,0,1,512,'#2e4954');rect(0,12+26*i,1024,1,'#2e4954');
    }
    contours(47,268,'#74d3da35');
    // Floor-plate silhouette and north-up numbered destinations.
    c.save();c.translate(208,28);c.scale(3.9,3.9);
    for(const [i,{min:[x,z],max:[X,Z]}] of layout.zones.entries()){
      const hue=pigments[i-1]||bone;
      rect(x,z,X-x,Z-z,ink);rect(x,z,X-x,Z-z,hue+'5c');
      c.strokeStyle=hue;c.lineWidth=.67;c.strokeRect(x,z,X-x,Z-z);
      if(i)type('0'+i,(X+x)*.5-6,(Z+z)*.5+4,11,13,hue);else insignia(70,60,.23,ice);
    }
    for(const g of layout.doors)rect(g.x-1,g.z-1,2,2,bone);
    c.restore();
    type('PG',32,84,66,145,ice);
    type('N   ↑',36,157,39,158);
    for(let i=0;i<5;i++){
      rect(777,67+78*i,12,49,pigments[i]);type(names[i],806,105+78*i,31,189);
    }
  }
  cell('plan',512,512,1024,512,plan);
  cell('rotor',1536,512,512,512,()=>{
    for(let i=0;i<64;i++)for(let j=0;j<49;j++)rect(4+i*8,j*11,5,6,'#070d11');
    insignia(256,256,3.8,ice);
  });
  cell('identity',0,1024,1024,256,()=>{
    contours(670,135,'#7dd8de2f');insignia(140,127,2,ice);
    type('PROVING GROUNDS',282,150,86,701);
    for(let j=0;j<13;j++)rect(288+j*54,187,40,7,ice);
  });
  cell('tape',1024,1024,1024,256,()=>{
    for(let j=-1;j<9;j++){c.save();c.translate(128*j,0);c.transform(1,0,-.5,1,0,0);rect(0,0,64,256,gold);c.restore();}
    for(let i=0;i<4000;i++)rect(i*317%1024,i*179%256,3+i%7,2,'#14222955');
  });
  for(let i=0;i<2;i++)cell('scope'+i,1024*i,1280,1024,512,()=>{
    const hue=i?gold:ice;
    type(i?(fr?'ACOUSTIQUE':'ACOUSTICS'):'STATIONS',32,62,45,700,hue);
    insignia(958,50,.62,bone);
    for(let j=0;j<5;j++){
      const y=92+80*j;
      rect(27,y,965,68,'#254351');type('0'+(j+1),44,y+48,39,64,pigments[j]);
      for(let l=0;l<76;l++){
        const h=i?4+47*Math.abs(Math.cos(l*.22+j)*Math.sin(l*1.419)):35;
        rect(140+l*9,y+34-h*.5,6,h,i||l<(27+13*j)?hue:'#40626d');
      }
      type(i?'dB':names[j],849,y+45,29,124);
    }
  });
  cell('tag',0,1792,512,256,()=>{
    rect(0,0,512,256,'#d9d4b8');type('PG   /   0742',29,81,65,450,ink);
    for(let i=0;i<86;i++)rect(30+i*5.22,110,1+i*i%5,108,ink);
  });
  cell('vent',512,1792,1024,256,()=>{
    rect(0,0,1024,256,'#35434a');
    for(let j=0;j<12;j++)for(let i=0;i<46;i++){
      rect(6+22*i,9+20*j,14,14,'#12191d');rect(6+22*i,22+20*j,14,2,'#687379');
    }
  });
  cell('keyboard',1536,1792,512,256,()=>{
    for(let j=0;j<6;j++)for(let i=0;i<15;i++){
      rect(8+i*33,13+j*39,28,31,'#47606a');rect(13+i*33,17+j*39,10,4,j===0?ice:bone);
    }
    rect(140,207,172,32,'#7498a5');
  });
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'proving-graphics',map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.53,roughness:.47,vertexColors:true});
  return (id,p,n,batch=draw,shade=1)=>batch.polygon(mat,p,n,shade,atlas[id]);
}

export { provingGraphics, provingTimber };
