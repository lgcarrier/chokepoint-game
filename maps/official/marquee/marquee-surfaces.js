
// All charts use the mesher's metre coordinates. A repeat contains a complete
// module (including the staggered stone courses and the half-drop silk repeat).
function marqueeSurfaces(T) {
  const size=512, count=size*size, mask=size-1, tau=2*Math.PI;
  const grain=new Float32Array(count);
  let seed=7214;
  for(let i=0;i<count;i++)grain[i]=(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648-1;
  const random=(x,y)=>grain[(x&mask)+size*(y&mask)];
  const clamp=x=>Math.min(1,Math.max(x,0)), mix=(a,b,k)=>a+(b-a)*k;
  const dist=x=>Math.abs(x-Math.round(x));
  function noise(u,v,n,m=n) {
    const x=u*n,y=v*m,a=Math.floor(x),b=Math.floor(y);
    const dx=x-a,dy=y-b,s=dx*dx*(3-2*dx),t=dy*dy*(3-2*dy);
    const x0=a&(n-1),x1=(a+1)&(n-1),y0=b&(m-1),y1=(b+1)&(m-1);
    return mix(mix(random(x0,y0),random(x1,y0),s),mix(random(x0,y1),random(x1,y1),s),t);
  }
  // Compute the common low and middle frequencies just once for the bank.
  const cloud=new Float32Array(count),pore=new Float32Array(count);
  for(let i=0;i<count;i++){
    const u=((i&mask)+.5)/size,v=(Math.floor(i/size)+.5)/size;
    cloud[i]=noise(u,v,4)*.58+noise(u,v,8)*.28+noise(u,v,16)*.14;
    pore[i]=noise(u,v,32)*.64+noise(u,v,64)*.36;
  }
  function bake(name,scale,paint) {
    const pigment=new Uint8ClampedArray(count*4),h=new Float32Array(count);
    const normal=new Uint8Array(count*4),orm=new Uint8ClampedArray(count*4);
    for(let i=0;i<count;i++){
      const [r,g,b,mm,rough,occlusion=0,metal=0]=paint(((i&mask)+.5)/size,(Math.floor(i/size)+.5)/size,cloud[i],pore[i],grain[i]);
      const k=4*i;
      h[i]=mm;
      pigment[k]=r;pigment[k+1]=g;pigment[k+2]=b;
      orm[k]=255*(1-occlusion);orm[k+1]=rough*255;orm[k+2]=metal*255;
      pigment[k+3]=normal[k+3]=orm[k+3]=255;
    }
    const slope=.0005*size/scale;
    for(let i=0;i<count;i++){
      const row=i&~mask;
      const x=(h[row+((i-1)&mask)]-h[row+((i+1)&mask)])*slope;
      const y=(h[(i-size)&(count-1)]-h[(i+size)&(count-1)])*slope;
      const k=127/Math.sqrt(1+x*x+y*y);
      normal[4*i]=128+x*k;normal[4*i+1]=128+y*k;normal[4*i+2]=128+k;
    }
    function channel(data,kind){
      const tex=new T.DataTexture(new Uint8Array(data.buffer),size,size,T.RGBAFormat);
      tex.name='marquee-'+name+'-'+kind;
      if(kind==='pigment')tex.colorSpace=T.SRGBColorSpace;
      tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;
      tex.repeat.set(1/scale,1/scale);tex.needsUpdate=true;
      return tex;
    }
    const packed=channel(orm,'orm');
    return new T.MeshStandardMaterial({name:'marquee-'+name,vertexColors:true,
      map:channel(pigment,'pigment'),normalMap:channel(normal,'relief'),
      aoMap:packed,roughnessMap:packed,metalnessMap:packed,metalness:1,roughness:1});
  }
  const cabochon=bake('cabochon',3.84,(u,v,c,p,g)=>{
    const a=4*u,b=4*v,x=dist(a),y=dist(b);
    const inlay=clamp(125*(.114-x-y));
    const seam=clamp(1.4-138*Math.min(x,y,Math.abs(x+y-.112)));
    const block=random(Math.floor(a)+13,Math.floor(b));
    const warp=.13*c+.026*p+.007*noise(u,v,128);
    const r=noise(u+warp,v,8,16),s=dist(3*u-2*v+warp*4+r*.16);
    const vein=clamp(1-s*28)*(.69+.36*r)+.26*clamp(1-s*7);
    const mica=clamp(1-48*dist(2*u-3*v+warp*2+.2*r));
    const k=1+.057*block+.067*c+.046*r+.022*g-.20*vein-.32*seam-.67*inlay-.10*mica;
    return [223*k+5*mica,210*k-6*mica,191*k+10*vein,.17*p+.105*g-2.6*seam,
      .272+.072*c+.05*block+.06*vein+.33*seam,.32*seam];
  });
  const marble=bake('calacatta',2.7,(u,v,c,p,g)=>{
    const warp=.13*c+.022*p+.006*noise(u,v,128);
    const vein=clamp(1-22*dist(u-3*v+warp*3));
    const k=1+.07*c+.026*g+.024*p-.149*vein;
    return [221*k,208*k,187*k+vein*6,.16*p+.125*g-.024*vein,.33+.058*c+.07*vein];
  });
  const limestone=bake('rusticated-limestone',4.8,(u,v,c,p,g)=>{
    const row=Math.floor(8*v),column=4*u+.5*(row%2);
    const block=random(Math.floor(column)%4,row+12);
    const edge=Math.min(2*dist(column),dist(v*8))+.008*p+.006*g;
    const joint=clamp(1.44-59*edge),bevel=clamp(1-20*edge);
    const pit=clamp((g+p*.17-.83)*7);
    const fleck=noise(u,v+c*.032,8,128);
    const value=232+15*block+17*c+11*p+9*g+7*fleck-32*pit-70*joint-14*bevel;
    return [value,value-block*4,value-6-block*9,.67*fleck+.64*g-1.4*pit-5.4*bevel-4*joint,
      .77+.06*c+.07*block+.09*pit,.42*joint+.16*pit];
  });
  const plaster=bake('burnished-stucco',2.7,(u,v,c,p,g)=>{
    const plaster=noise(u+.043*c,v+.02*p,16),hole=clamp((g+.32*p-.91)*8);
    const k=1+.063*c+.042*plaster+.03*p+.04*g-.125*hole;
    return [205*k,201*k,188*k,.74*p+.35*g+.31*plaster-hole,.72+.08*plaster+.13*hole,.14*hole];
  });
  function timber(name,scale,planks){return bake(name,scale,(u,v,c,p,g)=>{
    const a=u*16,board=Math.floor(a),b=v+random(board,53);
    const seam=planks?clamp(1.38-Math.min(56*dist(a),440*dist(b))):0;
    const nail=planks?clamp(1.4-14*Math.hypot(dist(a)-.19,16*dist(b)-.17)):0;
    const fibre=u+.012*noise(u,v,8,2)+.0016*p;
    const ray=noise(fibre,v,128,8),curl=noise(fibre,v,256,16);
    const ring=Math.sin(tau*(fibre*73+.65*ray));
    const k=1+.113*ray+.08*curl+.044*ring+.05*g+.062*c+(planks?.093*random(board,18):0)-.32*seam-.48*nail;
    return [169*k,106*k,65*k,.36*ray+.24*curl+.17*g-2.4*seam-1.5*nail,.49+.09*c+.046*ray+.19*seam,.28*seam,.45*nail];
  });}
  const wood=timber('maple-boards',3.84,true),veneer=timber('walnut-veneer',2.13,false);
  // Alternating palmette and quatrefoil motifs picked out in the velvet pile.
  const carpet=bake('savonnerie',1.92,(u,v,c,p,g)=>{
    const x=dist(2*u),y=dist(2*v),r=Math.hypot(x,y);
    const a=Math.atan2(y,x),leaf=Math.cos(8*a),quad=Math.cos(4*a);
    const bead=(d,w)=>clamp(1.42-Math.abs(d)/w);
    const border=bead(x+y-.5,.012)+.53*bead(x+y-.453,.009);
    const petal=clamp((.227+.075*quad+.042*leaf-r)*42);
    const curl=bead(r-.201-.052*quad-.041*leaf,.013);
    const pip=bead(r-.069,.016)+clamp((.04-r)*80);
    const stitch=clamp(.56*border+.33*petal+.58*curl+pip+.28*bead(r-.37,.008));
    const nap=8*noise(u,v,128,8)+6*Math.cos(tau*128*v)+13*g+8*c;
    return [135+nap+56*stitch,24+.54*nap+62*stitch,42+.56*nap+18*stitch,
      .52*g+.42*stitch-.3*border,.91+.023*p-.16*stitch,.09*border];
  });
  const velvet=bake('silk-velvet',1.36,(u,v,c,p,g)=>{
    const nap=noise(u,v,128,8),loop=Math.cos(tau*128*u)*Math.cos(tau*128*v);
    const k=.96+.069*c+.055*nap+.028*loop+.062*g+.033*p;
    return [169*k,37*k,55*k,.28*nap+.26*g+.23*loop,.81+.058*nap+.07*c];
  });
  const leaf=bake('water-gilding',1.26,(u,v,c,p,g)=>{
    const abrasion=noise(u+.037*c,v,4,256),tarnish=clamp(.34-c-.52*p);
    const joint=clamp(1-48*Math.min(dist(8*u),dist(8*v)));
    const k=.99+.059*c+.047*abrasion+.041*g-.11*tarnish-.065*joint;
    return [251*k,243*k-7*tarnish,227*k-14*tarnish,.088*g+.16*p+.075*abrasion-.26*joint,
      .31+.09*p+.17*tarnish,.02*joint,.48-.24*tarnish];
  });
  const concrete=bake('shop-slab',4.8,(u,v,c,p,g)=>{
    const pit=clamp((g-.79+.19*p)*6),crack=clamp(1.32-147*Math.min(dist(2*u),dist(2*v)));
    const marks=noise(u,v+.03*c,8,128);
    const k=1+.091*c+.063*p+.06*g+.042*marks-.12*pit-.33*crack;
    return [120*k,126*k,131*k,.82*g+.67*p-2*pit-4.4*crack,.68+.11*c+.061*p+.17*pit,.26*pit+.31*crack];
  });
  const asphalt=bake('wet-asphalt',3.6,(u,v,c,p,g)=>{
    const wet=clamp(.43+1.36*c+.44*p),stone=noise(u,v,256);
    const k=1+.24*g+.17*stone+.13*p+.12*c-.21*wet;
    return [67*k,72*k,81*k,(1-.78*wet)*(1.38*g+.7*stone),.73-.48*wet+.051*g,.07-.06*g];
  });
  return {cabochon,marble,limestone,plaster,wood,veneer,carpet,velvet,leaf,concrete,asphalt};
}

export { marqueeSurfaces };
