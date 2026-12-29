// One repeating height field per finish. Vertex UVs are world metres.
// Bake all three channels together so the rime and seams catch grazing light.
const clamp=x=>Math.max(0,Math.min(1,x));
function coating(T,name,n,metres,write){
  const total=n*n,edge=n-1;
  const colour=new Uint8ClampedArray(total*4),packed=new Uint8ClampedArray(total*4);
  const normal=new Uint8ClampedArray(total*4),height=new Float32Array(total);
  const noise=new Float32Array(65536);
  let seed=7830528;
  for(let i=0;i<noise.length;i++)noise[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  function field(x,y,w,h=w){
    x=(x+1)*w;y=(y+1)*h;
    const a=x|0,b=y|0,u=x-a,v=y-b;
    const dx=u*u*(3-2*u),dy=v*v*(3-2*v);
    const l=a%w,r=(a+1)%w,t=(b%h)*256,d=((b+1)%h)*256;
    return (noise[t+l]*(1-dx)+noise[t+r]*dx)*(1-dy)+(noise[d+l]*(1-dx)+noise[d+r]*dx)*dy;
  }
  for(let i=0;i<total;i++){
    const u=((i&edge)+.5)/n,v=((i/n|0)+.5)/n;
    const grain=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
    write(i,colour,packed,height,u,v,grain,field);
    colour[i*4+3]=packed[i*4+3]=255;
  }
  for(let i=0;i<total;i++){
    const row=i&~edge,k=i*4;
    const dx=height[row+((i-1)&edge)]-height[row+((i+1)&edge)];
    const dy=height[(i-n+total)%total]-height[(i+n)%total];
    const scale=127/Math.hypot(dx,dy,1);
    normal[k]=128+dx*scale;normal[k+1]=128+dy*scale;normal[k+2]=128+scale;normal[k+3]=255;
  }
  function texture(bytes,id){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
    t.name='aurora-'+name+'-'+id;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/metres);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;t.anisotropy=8;
    if(id==='colour')t.colorSpace=T.SRGBColorSpace;
    t.needsUpdate=true;
    return t;
  }
  const orm=texture(packed,'orm');
  return {map:texture(colour,'colour'),normalMap:texture(normal,'relief'),
    roughnessMap:orm,metalnessMap:orm,aoMap:orm,aoMapIntensity:.72,metalness:1,roughness:1};
}

// Wind crust. Long low dunes break into narrow, cross-grained lips,
// interspersed with harder blue ice and sparse reflective grains.
export function windCrust(T){
  const maps=coating(T,'drift',1024,9.6,(i,c,o,h,u,v,grain,f)=>{
    const k=4*i,broad=f(u,v,4,6),warp=f(u,v,8,9);
    const t=v+.074*broad+.019*warp+.004*f(u,v,24);
    const bank=f(u,t,6,21),ripple=f(u,t,14,67),flake=f(u,v,181);
    const ridge=clamp((ripple+bank*.7+.2*warp-.13)*4);
    const crust=clamp(.32+1.4*broad+.6*warp+bank*.63);
    const speck=clamp((grain+.45*flake-.47)*9);
    const shade=219+28*broad+27*bank+14*ripple+9*ridge+16*flake+19*grain+33*speck;
    c[k]=shade-17*crust;c[k+1]=shade+6-6*crust;c[k+2]=shade+12;
    h[i]=bank*6+ripple*.78+ridge*.88+flake*.29+grain*.14+.19*speck;
    o[k]=249+21*bank;o[k+1]=219-crust*92-80*speck+grain*17;
  });
  return new T.MeshStandardMaterial({...maps,vertexColors:true,side:T.DoubleSide,normalScale:new T.Vector2(.81,.81)});
}

export function insulatedPanels(T){
  return coating(T,'pressure-skin',1024,3.2,(i,c,o,h,u,v,g,f)=>{
    const k=4*i,a=Math.abs((u*2%1)-.5)*512,b=Math.abs((v*2%1)-.5)*512;
    const x=256-a,y=256-b,dist=Math.min(x,y);
    const edge=clamp(1-dist/8),seal=clamp(2.45-dist);
    const channel=clamp(1-Math.abs(dist-12)*.56);
    const r=Math.sqrt((x-23)**2+(y-23)**2);
    const screw=clamp(4.5-r),ring=clamp(1-Math.abs(4.8-r));
    const slot=screw*clamp(1.4-Math.abs(x+y-46));
    const grain=f(u,v,185),cloud=f(u,v,6),run=f(u,v,167,9);
    const dirt=clamp((run*.5+grain+g*.33+cloud*.37-.49)*5);
    const value=239+g*8+cloud*16+grain*12+run*6-dirt*19
      -seal*123-edge*34-channel*21-ring*108-screw*42-slot*89;
    c[k]=value-4;c[k+1]=value;c[k+2]=value+3;
    o[k]=255-59*seal-34*channel-58*ring;
    o[k+1]=155+cloud*49+run*24+g*14+edge*37-68*screw;
    o[k+2]=48+147*screw-33*seal;
    h[i]=g*.027+grain*.055+run*.07-edge*1.12-seal*.62-channel*.2-ring*.47+screw*.38-slot*.17;
  });
}
