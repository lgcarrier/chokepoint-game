// Ferry-only surfaces. The Nocturne batcher supplies UVs in metres. Painted
// panels and deck fasteners use the same relief for normal and cavity maps.
const saturate=x=>Math.max(0,Math.min(1,x));
function smooth(x){
  const t=saturate(x);
  return t*t*(3-2*t);
}
function grain(seed){
  let state=seed;
  return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)-.5;
}

// Lay out a pair of pressed alloy sheets. Put the screws beside the crimp,
// with a little rusty runoff directly under the washer. The same milled
// stock, cut into smaller panels, lines the ceiling in the passenger cabin.
export function panelStock(T,n=1024){
  const color=new Uint8ClampedArray(4*n*n),orm=new Uint8ClampedArray(4*n*n);
  const normal=new Uint8ClampedArray(4*n*n),height=new Float32Array(n*n);
  const random=grain(1392),span=2.4;
  const noise=Float32Array.from({length:128*128},random);
  function field(u,v,s,t){
    const x=u*s,y=v*t,i=x|0,j=y|0,dx=smooth(x-i),dy=smooth(y-j);
    const a=i,b=(i+1)%s,c=128*j,d=128*((j+1)%t);
    return (noise[c+a]*(1-dx)+noise[c+b]*dx)*(1-dy)+(noise[d+a]*(1-dx)+noise[d+b]*dx)*dy;
  }
  const edge=x=>Math.abs(x-Math.round(x));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,k=i*4,u=(x+.5)/n,v=(y+.5)/n;
    const a=edge(u*2)*1.2,b=edge(v)*span,joint=Math.min(a,b);
    const dx=a-.032,dy=((v*span+.15)%.3)-.15;
    const r=Math.sqrt(dx*dx+dy*dy),washer=1-smooth((r-.009)/.004);
    const steel=1-smooth((r-.005)/.002);
    const seam=1-smooth((joint-.002)/.004),lip=1-smooth((joint-.006)/.013);
    const pips=random(),cloud=field(u,v,8,8),rain=field(u,v,128,4),salt=field(u,v,64,64);
    const seep=saturate((.018+rain*.019-Math.abs(dx+salt*.006))*65)*
      saturate(1+dy*9)*(dy<0?1:0)*saturate(.46+1.5*cloud+salt);
    const patina=seep*.7+lip*(.24+.51*rain);
    const base=233+cloud*15+rain*7+salt*9+pips*9-seam*89-lip*9-washer*85+steel*41;
    color[k]=base-55*patina;color[k+1]=base-1-95*patina;color[k+2]=base-6-130*patina;
    height[i]=.00025*pips+.00029*salt+.0023*lip-.0048*seam+.0011*washer+.002*steel;
    orm[k]=255-seam*72-washer*52;orm[k+1]=129+29*cloud+21*salt+64*patina-39*steel;
    orm[k+2]=24+143*washer;
    color[k+3]=orm[k+3]=normal[k+3]=255;
  }
  const slope=n/(2*span);
  for(let i=0;i<n*n;i++){
    const x=i%n,row=i-x;
    const dx=slope*(height[row+(x+n-1)%n]-height[row+(x+1)%n]);
    const dy=slope*(height[(i+n*n-n)%(n*n)]-height[(i+n)%(n*n)]);
    const length=127/Math.hypot(dx,dy,1);
    normal[4*i]=128+length*dx;normal[4*i+1]=128+length*dy;normal[4*i+2]=128+length;
  }
  function layer(bytes,name){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
    t.name='ferry-bulkhead-'+name;
    if(name==='enamel')t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/span);
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=8;t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }
  const packed=layer(orm,'orm');
  return new T.MeshStandardMaterial({name:'ferry-bulkhead',map:layer(color,'enamel'),normalMap:layer(normal,'normal'),
    metalnessMap:packed,roughnessMap:packed,aoMap:packed,vertexColors:true,roughness:1,metalness:1});
}

// Refurbish the existing local Dry Dock diamond plate. Protect a brushed
// edge around each plate and recess the plug fasteners into the flange.
// No additional textures, and no edits to the shared material generator.
export function nonSlip(deck){
  const {width:n,data:ink}=deck.map.image,orm=deck.roughnessMap.image.data,norm=deck.normalMap.image.data;
  const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
  const border=n*.036,step=n/4;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=x+.5-n/2,b=y+.5-n/2;
    const ex=n/2-Math.abs(a),ey=n/2-Math.abs(b),edge=Math.min(ex,ey);
    const k=(y*n+x)*4,v=ink[k+1];
    if(edge<border){
      const u=ex<ey?b:a,dx=(u+step*2)%step-step/2,dy=edge-border*.5;
      const r=Math.sqrt(dx*dx+dy*dy)/border;
      const ring=r<.225,head=r<.155,groove=edge<2||edge>border-2;
      const bright=groove?.45:ring?(head?1.38:.53):1.03;
      const s=bright*(115+.33*(v-112));
      ink[k]=clamp(.88*s);ink[k+1]=clamp(s);ink[k+2]=clamp(1.03*s);
      orm[k]=groove?174:ring&&!head?132:250;orm[k+1]=head?83:141;orm[k+2]=head?206:143;
      const across=ring?dy*6:groove?Math.sign(dy)*43:0,along=ring?dx*6:0;
      norm[k]=clamp(128+(ex<ey?-Math.sign(a)*across:along));
      norm[k+1]=clamp(128+(ex<ey?along:-Math.sign(b)*across));norm[k+2]=248;
    }else{
      ink[k]=clamp((v-111)*1.15+74);ink[k+1]=clamp(v+4);ink[k+2]=clamp(v+11);
      orm[k+2]=clamp(58+1.6*(v-108));
    }
  }
  deck.normalScale.setScalar(.76);deck.name='ferry-tread';
}

// A coarse salt and abrasion field breaks up the small physical repeat.
// Longitudinal scuffs run with the loading lane. Green records puddle depth.
export function deckWeather(T){
  const n=256,random=grain(749),pixels=new Uint8ClampedArray(4*n*n);
  const noise=Float32Array.from({length:n*n},random);
  function blur(x,y,w,h){
    const u=x/w,v=y/h,i=u|0,j=v|0,a=smooth(u-i),b=smooth(v-j);
    const c=(i+1)%(n/w),r=n*j,s=n*((j+1)%(n/h));
    return (1-b)*((1-a)*noise[r+i]+a*noise[r+c])+b*((1-a)*noise[s+i]+a*noise[s+c]);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(x+y*n),patch=blur(x,y,32,32)+.56*blur(x,y,8,8)+.26*blur(x,y,2,2);
    pixels[k]=132+141*patch+46*noise[k/4];pixels[k+1]=130+216*patch+62*blur(x,y,4,4);
    pixels[k+2]=124+145*blur(x,y,32,1)+47*blur(x,y,8,1);pixels[k+3]=255;
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n);
  map.name='ferry-weathering';map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
