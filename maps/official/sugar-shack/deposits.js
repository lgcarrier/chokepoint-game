// A single-channel stamp chart for the farm roads and a small repeating
// gravel field. Both store linear data and filter down to quiet distant mips.
function field(T,name,bytes,size,format){
  const map=new T.DataTexture(bytes,size,size,format);
  map.name=name;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
const clamp=v=>Math.min(1,Math.max(0,v));

export function tyreImprints(T,roads,span,size,noise){
  const mask=new Uint8Array(size*size),scale=size/span;
  function stamp(x,z,dx,dz,strength){
    const u=(x+6)*scale,v=(z+6)*scale;
    const m=Math.ceil(.34*scale);
    for(let j=Math.floor(v)-m;j<=v+m;j++)for(let i=Math.floor(u)-m;i<=u+m;i++){
      if(i<0||j<0||i>=size||j>=size)continue;
      const X=(i+.5-u)/scale,Z=(j+.5-v)/scale;
      const lateral=X*dz-Z*dx,shoulder=Math.abs(lateral);
      // Offset the two halves of the herringbone tread. Feather both
      // the end of the lug and the broken ridge between impressions.
      const d=X*dx+Z*dz+.71*shoulder-(lateral<0?.14:.028);
      const lug=clamp((.113-Math.abs(d))*15)*clamp((.235-shoulder)*16);
      const k=j*size+i;
      mask[k]=Math.max(mask[k],255*strength*lug);
    }
  }
  for(const road of roads){
    let run=0;
    for(const {x,z,u,v} of road){
      const length=Math.hypot(u,v),dx=u/length,dz=v/length;
      // Carry the distance between segments, even on the tightest turn.
      for(;run<length;run+=.364){
        for(const side of [-1,1]){
          const a=x+dx*run+side*dz*.88,b=z+dz*run-side*dx*.88;
          const sway=.18*(noise(a*.42,b*.42)-.5)+.076*(noise(a*1.29,b*1.29)-.5);
          stamp(a+side*dz*sway,b-side*dx*sway,dx,dz,.44+.56*noise(a*1.21,b*1.21));
        }
      }
      run-=length;
    }
  }
  return field(T,'sugar-tractor-prints',mask,size,T.RedFormat);
}

export function tillTexture(T,hash){
  // Tile across every edge of a 2.51 m patch. Angular gravel has a
  // shallow crown, dark wet seam and flecks of pale quartz or red shale.
  const size=512,mask=size-1;
  const bytes=new Uint8ClampedArray(size*size*4),h=new Float32Array(size*size);
  const index=(i,j)=>(j&mask)*size+(i&mask);
  for(let i=0;i<h.length;i++)bytes[4*i+2]=128;
  for(let q=0;q<4600;q++){
    const x=hash(q,1)*size,z=hash(q,2)*size,a=hash(q,3)*Math.PI;
    const dx=Math.cos(a),dz=Math.sin(a),r=1.12+5.7*hash(q,4)**4;
    const w=.42+.53*hash(q,5),tone=.23+.77*hash(q,6),m=Math.ceil(r*1.4);
    for(let j=Math.floor(z)-m;j<=z+m;j++)for(let i=Math.floor(x)-m;i<=x+m;i++){
      const k=index(i,j),u=((i-x)*dx+(j-z)*dz)/r,v=((j-z)*dx-(i-x)*dz)/(w*r);
      const rim=1.-Math.max(Math.abs(u),Math.abs(v),.75*Math.abs(u-v),.67*Math.abs(u+v));
      const inset=rim+.19*(hash(k,q)-.5);
      if(inset<-.24)continue;
      const crown=clamp(2.7*inset),border=clamp(1-4*Math.abs(inset));
      const height=(crown*.169+inset*.14)*r;
      if(height<h[k]&&h[k]>0)continue;
      h[k]=height;
      bytes[k*4+2]=128+230*(tone-.5)*crown-57*border;
      bytes[k*4+3]=255*crown;
    }
  }
  // RG are slopes in texel units, B is relative value, A is stone coverage.
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const p=4*index(i,j);
    bytes[p]=127.5+63.75*(h[index(i-1,j)]-h[index(i+1,j)]);
    bytes[p+1]=127.5+63.75*(h[index(i,j-1)]-h[index(i,j+1)]);
  }
  const map=field(T,'sugar-till',new Uint8Array(bytes.buffer),size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
