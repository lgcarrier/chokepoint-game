
// Two related reliefs. Incised stone, surviving turquoise glaze and brass
// inlays share a height field. One repeat is a medallion or three fret steps.
function canopyRelief(T,band) {
  const n=512, h=new Float32Array(n*n);
  const pigment=new Uint8ClampedArray(h.length*4),normal=new Uint8ClampedArray(pigment.length);
  const orm=new Uint8ClampedArray(pigment.length);
  const clamp=x=>Math.min(1,Math.max(0,x));
  let seed=37505;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const grain=new Float32Array(n*n);
  for(let cells=4;cells<=n;cells*=2) {
    const v=Float32Array.from({length:cells*cells},()=>rand()-.5);
    const sample=(x,y)=>v[(y%cells)*cells+x%cells];
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
      const u=x*cells/n,w=y*cells/n,a=Math.floor(u),b=Math.floor(w),t=u-a,r=w-b;
      grain[i]+=((1-r)*(sample(a,b)*(1-t)+sample(a+1,b)*t)+r*(sample(a,b+1)*(1-t)+sample(a+1,b+1)*t))*.55;
    }
  }
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
    const u=(x+.5)/n,v=(y+.5)/n,X=Math.abs(u-.5),Y=v-.5,g=grain[i],p=rand()-.5;
    const margin=band?Math.abs(Y):Math.max(X,Math.abs(Y));
    const ring=(a,b)=>Math.abs(margin-a)-b;
    let bevel=Math.min(.48-margin,ring(.431,.016),ring(.37,.008));
    let jade=false,gilt=margin>.39&&margin<.41;
    if(band&&margin<.34){
      const t=Math.abs((u*3)%1-.5),b=Math.abs(Y);
      const d=t<.08?-.2:t<.20?-.055:t<.32?.09:.218;
      const gap=Math.min(Math.abs(t-.08),Math.abs(t-.20),Math.abs(t-.32));
      const cut=Math.abs(Y-d);
      bevel=Math.min(bevel,cut-.033,Math.abs(t-.47)-.014,
        (cut<.173?gap:1)-.016,Math.abs(b-.30)-.02);
      jade=Y>d;
      gilt=b>.25&&b<.28;
    }else if(!band&&margin<.35) {
      const angle=Math.atan2(Y,X),radius=Math.hypot(X,Y);
      const sun=radius-.24-.038*Math.cos(12*angle);
      const diamond=Math.abs(X+Math.abs(Y)-.116);
      bevel=Math.min(bevel,Math.abs(sun)-.013,Math.abs(radius-.319)-.009,
        Math.abs(radius-.184)-.012,diamond-.012,Math.abs(radius-.057)-.011);
      jade=sun<0&&radius>.184||diamond<.055;
      gilt=radius<.05||Math.abs(sun-.044)<.014;
    }
    const depth=clamp((bevel+.008+g*.012+p*.006)*51);
    const patina=clamp(.85+.58*g+.30*p);
    const glaze=(jade||gilt)?patina:0;
    const tint=gilt?[215,149,54]:[31,114,107],light=.39+.61*depth;
    const j=i*4;
    for(let k=0;k<3;k++)pigment[j+k]=light*([170,151,111][k]*(1-glaze)+tint[k]*glaze+g*26+p*24);
    pigment[j+3]=255;
    h[i]=depth*(band?.009:.017)+g*.0015+p*.0007;
    orm[j]=144+111*depth;orm[j+1]=195-glaze*85+g*23;orm[j+2]=gilt?glaze*145:0;orm[j+3]=255;
  }
  const at=(x,y)=>h[(y&511)*n+(x&511)];
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
    const a=(at(x-1,y)-at(x+1,y))*(band?153:240),b=(at(x,y-1)-at(x,y+1))*(band?540:240);
    const scale=127/Math.hypot(a,b,1);
    normal.set([128+a*scale,128+b*scale,128+scale,255],i);
  }
  function texture(data,color=false) {
    const map=new T.DataTexture(new Uint8Array(data.buffer),n,n,T.RGBAFormat);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    if(color)map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=true;map.anisotropy=8;map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
    return map;
  }
  const channels=texture(orm);
  return new T.MeshStandardMaterial({name:band?'Canopy stepped fret':'Canopy solar relief',
    map:texture(pigment,true),normalMap:texture(normal),roughnessMap:channels,
    metalnessMap:channels,aoMap:channels,metalness:1,roughness:1,vertexColors:true,side:T.DoubleSide});
}

// Contact under the stonework, tent poles and cargo. Rasterize the actual
// footprints once. Store the upper and lower routes separately so the river
// gate cannot darken the deck above it or the hangar darken the undercroft.
function canopyContacts(T,layout,kit) {
  const n=1024, pixels=new Uint8Array(n*n*2),scale=n/100;
  function footprint(x,y,z,w,d,blur=.38){
    const halfX=w*.5,halfZ=d*.5;
    const range=(c,r)=>[Math.max(0,Math.floor((c-r-blur)*scale)),Math.min(n,Math.ceil((c+r+blur)*scale))];
    const [a,b]=range(x,halfX),[c,e]=range(z,halfZ);
    for(let j=c;j<e;j++)for(let i=a;i<b;i++){
      const dx=Math.max(0,Math.abs((i+.5)/scale-x)-halfX);
      const dz=Math.max(0,Math.abs((j+.5)/scale-z)-halfZ);
      const f=Math.max(0,1-Math.hypot(dx,dz)/blur),idx=(i+j*n)*2+(y<-.1?1:0);
      pixels[idx]=Math.max(pixels[idx],Math.round(255*f*f));
    }
  }
  for(const {min:a,max:b} of layout.boxes){
    const w=b[0]-a[0],d=b[2]-a[2];
    footprint((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,w,d,w<.1?.23:.48);
  }
  for(const w of layout.walls){
    const dx=w.x1-w.x0,dz=w.z1-w.z0;
    footprint(w.x0+dx/2,w.y0,w.z0+dz/2,dx||w.depth,dz||w.depth);
  }
  const map=new T.DataTexture(pixels,n,n,T.RGFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  for(const m of [kit.metal,kit.dirt,kit.paving,kit.tunnelStone]){
    const before=m.onBeforeCompile,prior=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>prior+'-contacts';
    m.onBeforeCompile=(s,r)=>{
      before(s,r);
      s.uniforms.canopyContacts={value:map};
      s.vertexShader='varying vec3 canopyContactP;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncanopyContactP=position;');
      s.fragmentShader='varying vec3 canopyContactP;uniform sampler2D canopyContacts;\n'+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 deposits=texture2D(canopyContacts,canopyContactP.xz*.01).rg;
          float floorContact=canopyContactP.y<-.1?deposits.g:deposits.r;
          float upwardFacing=abs(normalize(cross(dFdx(canopyContactP),dFdy(canopyContactP))).y);
          diffuseColor.rgb*=1.-.58*floorContact*smoothstep(.8,.95,upwardFacing);
        `);
    };
  }
}

export { canopyContacts, canopyRelief };
