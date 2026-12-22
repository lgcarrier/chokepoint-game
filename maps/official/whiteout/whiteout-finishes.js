
// Whiteout's colour and relief are generated together, in metres. All of these
// resources belong to this level. The shared mountain kit stays untouched.
function whiteoutFinishes(T,kit,layout) {
  const start=performance.now();
  let baseBytes=0;
  const sat=x=>Math.min(1,Math.max(0,x)), tau=Math.PI*2;
  function field(n,seed) {
    const samples=new Float32Array(n*n);
    for(let i=0;i<samples.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      samples[i]=seed/4294967296;
    }
    return (u,v)=>{
      const x=u*n,y=v*n,a=Math.floor(x),b=Math.floor(y),mask=n-1;
      const s=x-a,t=y-b,p=s*s*(3-2*s),q=t*t*(3-2*t);
      const i=(b&mask)*n,j=((b+1)&mask)*n,k=a&mask,l=(a+1)&mask;
      return (samples[i+k]*(1-p)+samples[i+l]*p)*(1-q)+(samples[j+k]*(1-p)+samples[j+l]*p)*q;
    };
  }
  const large=field(4,153),medium=field(16,279),chips=field(64,827),grain=field(512,392);
  function bake(name,n,span,base,recipe){
    const pigment=new Uint8ClampedArray(n*n*4),orm=new Uint8ClampedArray(pigment.length);
    const normal=new Uint8ClampedArray(pigment.length),height=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=i/n,v=j/n,k=(j*n+i)*4;
      const [tone,relief,rough,metal=0,ao=1]=recipe(u,v,large(u,v),medium(u,v),chips(u,v),grain(u,v));
      height[k/4]=relief;
      for(let l=0;l<3;l++)pigment[k+l]=base[l]*tone;
      orm[k]=ao*255;orm[k+1]=rough*255;orm[k+2]=metal*255;
      normal[k+3]=pigment[k+3]=orm[k+3]=255;
    }
    const at=(x,y)=>height[(y&(n-1))*n+(x&(n-1))];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(j*n+i)*4,dx=(at(i-1,j)-at(i+1,j))*n/(2*span),dy=(at(i,j-1)-at(i,j+1))*n/(2*span);
      const scale=127.5/Math.hypot(dx,dy,1);
      normal[k]=127.5+dx*scale;normal[k+1]=127.5+dy*scale;normal[k+2]=127.5+scale;
    }
    function texture(data,channel){
      const t=new T.DataTexture(new Uint8Array(data.buffer),n,n,T.RGBAFormat);
      t.name='whiteout-'+name+'-'+channel;
      if(channel==='pigment')t.colorSpace=T.SRGBColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/span);
      t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
      t.anisotropy=8;t.generateMipmaps=true;t.needsUpdate=true;
      baseBytes+=data.byteLength;
      return t;
    }
    const pack=texture(orm,'orm');
    return new T.MeshStandardMaterial({name:'whiteout-'+name,side:T.DoubleSide,vertexColors:true,
      map:texture(pigment,'pigment'),normalMap:texture(normal,'normal'),roughnessMap:pack,
      metalnessMap:pack,aoMap:pack,roughness:1,metalness:1});
  }
  kit.snow=bake('wind-slab',512,4.8,[219,231,241],(u,v,a,b,c,g)=>{
    const ripple=.5+.5*Math.sin(tau*(v*11-u*3+1.86*a+.31*b+.08*c));
    const crust=ripple**4*(.24+.76*a);
    return [.78+.16*a+.12*b+.07*c+.07*g+.11*crust,
      .056*a+.012*b+.0045*c+.002*g+.014*crust,.72+.18*c+.085*b-.13*crust];
  });
  kit.timber=bake('larch',512,2.5,[167,107,63],(u,v,a,b,c,g)=>{
    const wave=v+.028*a+.006*b+.002*c;
    const curl=medium(u,wave*7),ring=Math.cos(tau*(wave*56+curl*.44));
    const check=sat((chips(u,wave*3)+.3*curl-.99)*9);
    return [.62+.23*a+.21*curl+.086*ring+.138*g+.07*c-.26*check,
      .002*ring+.002*g+.004*curl-.006*check,.67+.22*b+.06*ring,0,1-.32*check];
  });
  kit.endgrain=bake('cut-larch',128,1,[172,119,77],(u,v,a,b,c,g)=>{
    const r=Math.hypot(u-.43,v-.54)+a*.023+b*.011;
    const ring=Math.sin(r*158)*.1;
    const check=sat((Math.abs(v-.54+.29*(u-.43)+b*.013)-.007)*150);
    return [(.85+ring+.15*g+.084*c)*(.56+.44*check),ring*.004+.0006*g,.85];
  });
  kit.bridgeWood=kit.timber.clone();
  kit.bridgeWood.name='whiteout-sawn-boards';kit.bridgeWood.color.setRGB(.69,.91,1.16);
  kit.enamel=bake('enamel',512,2.04,[225,225,219],(u,v,a,b,c,g)=>{
    const pit=sat((.252-b*.45-c*.38-g*.17)*13);
    const scratch=sat((chips(u,v*7)*.68+.32*c-.84)*20);
    return [.83+.084*a+.049*b+.041*c+.06*g-.32*pit-.16*scratch,
      .004*a+.00043*c+.00036*g-.0012*pit-.0006*scratch,
      .32+.28*b+.09*g+.16*pit,.16+.55*scratch+.3*pit,1-.36*pit];
  });
  kit.canvas=bake('waxed-cotton',256,1.58,[94,109,78],(u,v,a,b,c,g)=>{
    const fold=Math.sin(tau*(u*6+v*2+.35*a+.06*b));
    const thread=Math.cos(tau*92*u)*Math.cos(tau*92*v);
    return [.74+.21*a+.11*b+.1*c+.09*g+.062*thread+.06*fold,
      .005*fold+.005*b+.00058*thread+.001*g,.81+.16*c];
  });
  kit.charcoal=bake('blued-iron',256,1.3,[63,72,74],(u,v,a,b,c,g)=>{
    const chip=sat((.31-.5*b-.3*c-.2*g)*12);
    return [.7+.27*b+.17*c+.13*g+.47*chip,.001*g-.002*chip,.44+.25*b-.12*chip,.47+.22*chip];
  });
  kit.ice.map.anisotropy=8;
  const tracks=whiteoutSnowTracks(T,layout);
  return {tracks,bake:{ms:performance.now()-start,baseBytes:baseBytes+tracks.image.data.byteLength}};
}

// One terrain-space print, so every tread and footprint follows the surveyed
// triangles. Red holds contact occlusion, green pressure, BA its two slopes.
// Only exposed snow samples this map. No deck shadow on the lower river.
function whiteoutSnowTracks(T,layout){
  const n=2048,scale=n/100,pixels=new Uint8ClampedArray(n*n*4);
  function stamp(x,z,w,d,falloff,contact,pressure,angle=0,round=false){
    const c=Math.cos(angle),s=Math.sin(angle),r=(w+d)*.5+falloff;
    const x0=Math.max(0,Math.floor((x-r)*scale)),x1=Math.min(n,Math.ceil((x+r)*scale));
    const z0=Math.max(0,Math.floor((z-r)*scale)),z1=Math.min(n,Math.ceil((z+r)*scale));
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
      const dx=(i+.5)/scale-x,dz=(j+.5)/scale-z;
      const u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);
      const dist=round?(Math.hypot(u/w,v/d)-.5)*Math.min(w,d):Math.hypot(Math.max(0,u-w*.5),Math.max(0,v-d*.5));
      const t=Math.min(1,1-dist/falloff);
      if(t<=0)continue;
      const k=4*(j*n+i),weight=255*t*t*(3-2*t);
      pixels[k]=Math.max(pixels[k],weight*contact);pixels[k+1]=Math.max(pixels[k+1],weight*pressure);
    }
  }
  for(const {x,z,h} of layout.trees)stamp(x,z,.036*h,.036*h,.12*h,.67,.14,0,true);
  for(const {kind,position:[x,y,z],size:[w,,d]} of layout.props){
    if(kind==='flare')continue;
    if(kind==='aircraft'){
      stamp(x-.65,z-1.1,2.13,8.58,1.12,.79,.50,.54,true);
      stamp(x+3.87,z+4.33,2.15,4.55,.96,.86,.64,.67,true);
      stamp(x+.2,z-2.33,10.6,1.55,1.25,.36,.19,.54);
      for(let i=0;i<36;i++)stamp(9+i*.31,13+i*.42,1.2+Math.sin(i*.41)*.47,.49,.91,.15,.55,.54,true);
    }else if(kind==='snowcat'){
      stamp(x,z,w*.91,d*.85,.6,.48,.26);
      for(const side of [-1,1]){
        stamp(x+side*.4*w,z,.4,d*.82,.32,.72,.54);
        for(let i=0;i<59;i++){
          const t=i*.19,bend=t*t*.026,px=x+side*.40*w+bend,pz=z+d*.41+t;
          stamp(px,pz,.35,.18,.16,.06,.35,-.052*t);
          stamp(px,pz,.39,.056,.054,.08,.94-.37*t/11,-.052*t);
        }
      }
    }else if(kind==='campfire')stamp(x,z,1.27,1.27,.58,.76,.72,0,true);
    else stamp(x,z,w,d,kind==='cabin'?1.21:.56,.70,.24);
  }
  const trails=[
    [[49,92],[41,87],[36,85],[26,79],[19,72],[22,65],[18,58],[14,49],[19,43],[19,36],[21,27],[23,18]],
    [[33,40],[27,37],[21,29],[16,27],[11,28]],
    [[32,40],[35,32],[39,22],[45,14],[48,10]],
    [[70,40],[73,35],[82,26],[84,20],[90.7,16.5]],
    [[77,25],[80,23],[86,24],[89,26],[91,33]],
    [[84,35],[86,28.5],[81,22],[76.5,16.5]],
    [[52,90],[65,87],[76,84],[83,78]]
  ];
  for(const path of trails)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z;
    const len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
    for(let j=0;j<len/.68;j++){
      const t=j*.68,step=(j%2?.119:-.119)+.21*Math.sin(t*1.1+x);
      const a=x+(t*dx+step*dz)/len,b=z+(t*dz-step*dx)/len;
      stamp(a,b,.45,.48,.65,.03,.21,angle,true);
      stamp(a,b,.127,.297,.072,.08,.67+.25*Math.cos(a*3.7),angle+(j%2?.15:-.15),true);
    }
  }
  for(let i=0;i<n*n;i++){
    const k=4*i;
    pixels[k+2]=128+.59*((pixels[k+5]||0)-(pixels[k-3]||0));
    pixels[k+3]=128+.59*((pixels[k+n*4+1]||0)-(pixels[k-n*4+1]||0));
  }
  const t=new T.DataTexture(new Uint8Array(pixels.buffer),n,n,T.RGBAFormat);
  t.name='whiteout-snow-tracks';t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

export { whiteoutFinishes };
