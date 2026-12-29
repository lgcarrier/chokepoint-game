// Glazed fish-scale tiles. One 2.4 m repeat contains twelve courses of
// overlapping arcs. All channels follow the same cut and the same glaze.
export function scaleMosaic(T){
  const n=1024,size=n*n;
  const pigment=new Uint8ClampedArray(4*size),height=new Float32Array(size);
  const normal=new Uint8ClampedArray(4*size),orm=new Uint8ClampedArray(4*size);
  let seed=731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const tint=Float32Array.from({length:72},random);
  const saturate=x=>Math.max(0,Math.min(1,x));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)*6/n,v=(y+.5)*12/n,j=Math.floor(v);
    // Test the arc on this row and its staggered neighbour. The lower
    // tile owns the seam on each side of the cusp.
    const dx=u+j*.5-Math.round(u+j*.5),dy=v-j;
    const r=Math.hypot(dx*2,dy);
    const next=r>1;
    const row=next?j+1:j,centre=Math.round(u+row*.5);
    const d=next?Math.hypot((u+row*.5-centre)*2,dy-1):r;
    const edge=next?r-1:Math.min(1-r,Math.hypot(1-2*Math.abs(dx),dy+1)-1);
    const grain=random(),t=tint[((row+12)%12)*6+(centre+6)%6];
    const vein=Math.sin(94*d+grain*.62+t*6);
    const joint=saturate(1.24-edge*75),bevel=saturate(edge*26);
    const gold=(!next&&d>.923&&d<.95&&row%3===0);
    const sparkle=saturate((grain-.416)*15);
    const sheen=.9+t*.37+.15*Math.cos(4*d)+.062*grain+.039*vein+.087*sparkle;
    const k=4*(y*n+x);
    pigment[k]=gold?191:34*sheen+7*joint;
    pigment[k+1]=gold?158:114*sheen-53*joint;
    pigment[k+2]=gold?97:134*sheen-65*joint;
    height[k/4]=1.21*bevel+.074*grain+.04*vein+(gold?.14:0);
    orm[k]=255-76*joint;
    orm[k+1]=gold?71:86+85*joint+35*t+17*grain+5*vein;
    orm[k+2]=gold?188:18;
    pigment[k+3]=normal[k+3]=orm[k+3]=255;
  }
  const slope=.0005*n/2.4;
  for(let i=0;i<size;i++){
    const row=i&-n;
    const dx=(height[row+((i-1)&(n-1))]-height[row+((i+1)&(n-1))])*slope;
    const dy=(height[(i-n)&(size-1)]-height[(i+n)&(size-1)])*slope;
    const inv=127/Math.sqrt(1+dx*dx+dy*dy);
    normal[4*i]=128+inv*dx;normal[4*i+1]=128+inv*dy;normal[4*i+2]=128+inv;
  }
  function texture(data,name){
    const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n);
    tex.name='abyss-mosaic-'+name;
    if(data===pigment)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/2.4,1/2.4);
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=8;tex.needsUpdate=true;
    return tex;
  }
  const packed=texture(orm,'orm');
  return new T.MeshStandardMaterial({name:'seafloor',map:texture(pigment,'glaze'),normalMap:texture(normal,'normal'),
    aoMap:packed,roughnessMap:packed,metalnessMap:packed,metalness:1,vertexColors:true});
}
