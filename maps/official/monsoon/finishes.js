// Tileable, metre-scaled colour, relief and roughness. The limestone is cut
// across a vein. The reed bundles run down the local slope of each hip.
function finish(T,name,metres,n=1024){
  const straw=name==='palm-thatch',timber=name==='oiled-teak',linen=name==='cotton',utility=name==='quarry-tile';
  const rgba=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n);
  const normal=new Uint8ClampedArray(rgba.length),orm=new Uint8ClampedArray(rgba.length);
  const hash=(x,y)=>{
    let t=Math.imul(x+193,1597334677)^Math.imul(y+461,3812015801);
    t=Math.imul(t^(t>>>16),2246822519);
    return ((t^(t>>>13))>>>0)/4294967296;
  };
  const frac=x=>x-Math.floor(x);
  function noise(x,y,w,h){
    const i=Math.floor(x*=w),j=Math.floor(y*=h),u=frac(x),v=frac(y);
    const a=(i%w+w)%w,b=(j%h+h)%h,c=(a+1)%w,d=(b+1)%h;
    return (1-v)*((1-u)*hash(a,b)+u*hash(c,b))+v*((1-u)*hash(a,d)+u*hash(c,d));
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i),speck=hash(i,j)-.5;
    if(linen){
      const over=((i>>2)^(j>>2))&1;
      const thread=([.34,1,.91,.38])[(over?i:j)%4];
      const c=212+thread*31+14*noise(u,v,13,13)+speck*14;
      rgba[k]=c;rgba[k+1]=.952*c;rgba[k+2]=.856*c;
      height[k/4]=.18*thread+.051*speck;
      orm[k]=224+31*thread;orm[k+1]=238-16*thread;
    }else if(timber){
      // Wavy earlywood, close parenchyma lines and intermittent dark pores.
      // The deck builder maps V along each cut board.
      const arc=noise(u,v,7,4),growth=noise(u,v,16,6);
      const x=u+.048*arc+.009*growth+.0015*noise(u,v,69,18);
      const ring=Math.sin(6.283185*(55*x+1.9*noise(x,v,14,3)));
      const line=noise(x,v,447,11),fibre=noise(x,v,175,6);
      const pore=Math.max(0,noise(x,v,410,112)-.74)*3;
      const c=74+34*growth+17*arc+35*line+19*fibre+8*ring-34*pore+speck*15;
      rgba[k]=1.10*c+10;rgba[k+1]=.77*c;rgba[k+2]=.48*c;
      height[k/4]=.07*line+.12*fibre+.022*ring-.17*pore+.009*speck;
      orm[k]=250-61*pore;orm[k+1]=163+48*arc-44*line+57*pore;
    }else if(straw){
      const row=Math.floor(v*6),x=u+.002*noise(u,v,18,7);
      const seam=frac(6*v+.23*noise(u,v,31,6)+.08*noise(u,v,112,9));
      const fiber=noise(x,v,299,9),strand=noise(x,v,108,5);
      const volume=(.7*strand+.3*noise(x,v,25,8))*(.39+.61*Math.min(1,seam*5));
      const c=36+volume*119+fiber*51+speck*29+hash(row,7)*11;
      rgba[k]=c+27;rgba[k+1]=c;rgba[k+2]=.67*c;
      height[k/4]=volume*2.7+fiber*.39;
      orm[k]=158+97*volume;orm[k+1]=203+46*strand;
    }else{
      const cut=(utility?8:6)*v,course=Math.floor(cut),across=utility?8*u:4*u+(course%2)*.5;
      const grain=noise(u,v,8,16),cloud=noise(u,v,19,38);
      const vein=noise(u,v+grain*.067+cloud*.011,12,93);
      const pore=Math.max(0,noise(u,v,332,390)-.76)*3;
      const joint=Math.min(.24*Math.min(frac(across),1-frac(across)),.16*Math.min(frac(cut),1-frac(cut)));
      const chipped=Math.max(0,noise(u,v,162,229)-.68);
      const edge=Math.min(1,Math.max(0,joint*(utility?214:439)-.86*chipped));
      const tone=hash(Math.floor(across)%(utility?8:4),course);
      const mineral=1-Math.min(1,Math.abs(vein-.24)*17);
      const c=utility?58+edge*(63+26*grain+11*tone+speck*25-19*pore):
        84+edge*(43+32*grain+13*cloud+18*vein+24*tone+speck*15-46*pore-12*mineral);
      rgba[k]=c+(utility?0:16);rgba[k+1]=c+5;rgba[k+2]=c+(utility?5:-14+12*tone);
      height[k/4]=edge*.68+.06*grain+.038*vein+.013*speck-.23*pore-.019*mineral;
      orm[k]=138+edge*117;orm[k+1]=213-edge*(31+61*grain-34*pore);
    }
    rgba[k+3]=orm[k+3]=255;
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),h=(x,y)=>height[((y+n)%n)*n+(x+n)%n];
    const x=h(i-1,j)-h(i+1,j),y=h(i,j-1)-h(i,j+1),s=127/Math.hypot(1,x,y);
    normal[k]=128+x*s;normal[k+1]=128+y*s;normal[k+2]=128+s;normal[k+3]=255;
  }
  function tex(pixels,color=false){
    const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n,T.RGBAFormat);
    if(color)map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(1/metres);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=8;map.needsUpdate=true;
    return map;
  }
  const channels=tex(orm);
  return new T.MeshStandardMaterial({name,vertexColors:true,
    map:tex(rgba,true),normalMap:tex(normal),roughnessMap:channels,aoMap:channels,roughness:straw||utility||linen?.98:.86});
}

// Bake local occlusion from the fixed prop footprints. Separate channels for
// the laundry and resort keep the garden upstairs from darkening the tunnel.
function floorContact(T,layout,materials){
  const n=1024,scale=n/104,bytes=new Uint8Array(n*n*2).fill(255);
  for(const {x,y,z,w,d,kind} of layout.props){
    if(kind==='crate' && w<1.5)continue; // upper boxes
    const radius=kind==='post'||kind==='stool'?.26:.49;
    const loose=['cart','chaise','massage','banquette'].includes(kind);
    const X=Math.ceil((x+w/2+radius)*scale),Z=Math.ceil((z+d/2+radius)*scale);
    for(let j=Math.floor((z-d/2-radius)*scale);j<Z;j++)for(let i=Math.floor((x-w/2-radius)*scale);i<X;i++){
      const dx=Math.max(0,Math.abs((i+.5)/scale-x)-w/2);
      const dz=Math.max(0,Math.abs((j+.5)/scale-z)-d/2);
      const a=Math.max(0,1-Math.hypot(dx,dz)/radius);
      const p=(j*n+i)*2+(y<0?1:0);
      bytes[p]=Math.min(bytes[p],255-(loose?100:149)*a*a);
    }
  }
  const map=new T.DataTexture(bytes,n,n,T.RGFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  for(const m of materials){
    m.customProgramCacheKey=()=>'monsoon-floor-v1';
    m.onBeforeCompile=s=>{
      s.uniforms.contactMap={value:map};
      s.vertexShader='varying vec3 deckPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ndeckPoint=position;');
      s.fragmentShader='varying vec3 deckPoint;uniform sampler2D contactMap;\n'+
        s.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec2 occlusion=texture2D(contactMap,deckPoint.xz/104.).rg;
          diffuseColor.rgb*=deckPoint.y<-.1?occlusion.g:occlusion.r;
        `);
    };
  }
}

export function resortFinishes(T,k,layout){
  k.tile=finish(T,'travertine',4);k.thatch=finish(T,'palm-thatch',2);
  k.darkStone.color.setRGB(.36,.45,.45);
  k.limestone.color.setRGB(1.04,1.11,1.11);
  k.wood.color.setRGB(.84,.48,.29);
  k.wood.roughness=.85;
  k.cement=k.plaster.clone();
  k.cement.name='board-cast';k.cement.color.setRGB(.87,1,1.08);
  k.service=finish(T,'quarry-tile',3.2,512);
  k.service.color.setRGB(.72,.88,.93);
  k.deck=finish(T,'oiled-teak',2.8);
  floorContact(T,layout,[k.tile,k.service,k.deck]);
  k.bridge=k.wood;
  k.pier=k.wood;
  k.steel=new T.MeshStandardMaterial({color:0x97a7ac,metalness:.49,roughness:.32,vertexColors:true});
  k.pane=new T.MeshStandardMaterial({color:0x74b5b3,metalness:.25,roughness:.14,
    transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
  k.strip=new T.MeshStandardMaterial({color:0xfbffff,emissive:0xdaeeff,emissiveIntensity:3.1});
  k.canvas=finish(T,'cotton',.49,256);
  k.canvas.side=T.DoubleSide;
}
