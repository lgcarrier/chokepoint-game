
// UVs from the static mesher are metres. Periodic fields drive the pigment,
// displacement (millimetres) and ORM bake together, independently of other maps.
function nightshiftSurfaces(T) {
  const size=512, mask=size-1, pixels=size*size, tau=Math.PI*2;
  const noise=new Float32Array(pixels);
  let seed=713;
  for(let i=0;i<pixels;i++)noise[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
  const at=(x,y)=>noise[(x&mask)+size*(y&mask)];
  const lerp=(a,b,t)=>a+(b-a)*t;
  function field(x,y,n,m=n){
    x*=n;y*=m;
    const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j;
    const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
    // Power-of-two periods, including the warped samples outside the tile.
    const a=i&(n-1),b=(i+1)&(n-1),c=j&(m-1),d=(j+1)&(m-1);
    return lerp(lerp(at(a,c),at(b,c),u),lerp(at(a,d),at(b,d),u),v);
  }
  const dist=t=>Math.abs(t-Math.round(t));
  const clamp=x=>Math.max(0,Math.min(1,x));
  function finish(name,scale,rgb,recipe) {
    const pigment=new Uint8Array(pixels*4),orm=new Uint8Array(pixels*4);
    const heights=new Float32Array(pixels),normals=new Uint8Array(pixels*4);
    for(let i=0;i<pixels;i++){
      const u=(i%size+.5)/size,v=(Math.floor(i/size)+.5)/size;
      const cloud=.57*field(u,v,4)+.28*field(u,v,8)+.15*field(u,v,16);
      const patch=field(u,v,32),grain=noise[i];
      const [tone,mm,rough,cavity=0,metal=0]=recipe(u,v,cloud,patch,grain);
      heights[i]=mm;
      for(let c=0;c<3;c++)pigment[4*i+c]=Math.min(255,Math.max(0,rgb[c]*tone));
      orm[4*i]=255*(1-clamp(cavity));
      orm[4*i+1]=255*clamp(rough);
      orm[4*i+2]=255*metal;
      pigment[4*i+3]=normals[4*i+3]=orm[4*i+3]=255;
    }
    const slope=.0005*size/scale;
    for(let i=0;i<pixels;i++){
      const row=i&~mask,dx=(heights[row+((i-1)&mask)]-heights[row+((i+1)&mask)])*slope;
      const dy=(heights[(i-size)&(pixels-1)]-heights[(i+size)&(pixels-1)])*slope;
      const k=127/Math.sqrt(dx*dx+dy*dy+1);
      normals[4*i]=128+dx*k;normals[4*i+1]=128+dy*k;normals[4*i+2]=128+k;
    }
    function texture(bytes,channel){
      const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);
      t.name='nightshift-'+name+'-'+channel;
      if(channel==='color')t.colorSpace=T.SRGBColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/scale,1/scale);
      t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
      t.anisotropy=8;t.needsUpdate=true;
      return t;
    }
    const packed=texture(orm,'orm');
    return new T.MeshStandardMaterial({name:'nightshift-'+name,vertexColors:true,map:texture(pigment,'color'),
      normalMap:texture(normals,'normal'),aoMap:packed,roughnessMap:packed,roughness:1,metalnessMap:packed,metalness:1});
  }
  const stone=finish('pearl-travertine',4.88,[207,201,185],(u,v,c,p,g)=>{
    const warp=.10*c+.018*p+.006*field(u,v,64);
    const seam=Math.min(dist(4*u),dist(4*v));
    const joint=clamp(1.38-160*seam);
    const r=field(u+warp,v+warp,8,16),mineral=dist(3*u+5*v+warp*7+.12*r);
    const vein=clamp(1-mineral*21)*(.52+.45*r),mica=g>.96?.08:0;
    const slab=at(Math.floor(u*4)+10,Math.floor(v*4));
    return [1+.048*slab+.10*c+.037*r+.025*p+.034*g-.165*vein-.29*joint+mica,
      .23*r+.11*g-3.6*joint,.34+.08*r+.07*slab+.12*c+.31*joint,.4*joint];
  });
  const wood=finish('sapele',2.4,[154,94,57],(u,v,c,p,g)=>{
    const grain=u+.014*field(u,v,8,2)+.0014*p;
    const ray=field(grain,v,128,8),fiber=field(grain,v,256,16);
    const ring=Math.sin(tau*(grain*45+.4*ray));
    const gap=clamp(1.25-135*dist(u*8));
    return [1+.15*ray+.10*fiber+.044*ring+.065*g+.11*c+.092*at(Math.floor(u*8),35)-.3*gap,
      .47*ray+.25*fiber+.17*g-1.6*gap,.45+c*.068+.055*ray+.28*gap,.22*gap];
  });
  const carpet=finish('loop-pile',2.4,[107,125,136],(u,v,c,p,g)=>{
    const a=Math.floor(4*u),b=Math.floor(4*v),f=(a+b)%2?u:v;
    const rib=Math.cos(128*tau*f),wool=field((a+b)%2?u:v,(a+b)%2?v:u,128,8);
    const hem=clamp(1-124*Math.min(dist(4*u),dist(4*v)));
    return [1+.09*at(a,b+30)+.065*wool+.048*rib+.065*c+.11*g-.10*hem,
      .53*g+.2*rib-.58*hem,.91+.035*p,.15*hem];
  });
  const ceiling=finish('microperforated-plaster',2.4,[194,192,177],(u,v,c,p,g)=>{
    const d=Math.min(dist(4*u),dist(2*v)),gap=clamp(1.5-d*80);
    const pin=g>.89?.18:0;
    return [1+.027*c+.019*p+.022*g-pin-.31*gap,.18*g-2.4*gap-4*pin,.84-.28*gap,.25*gap,.32*gap];
  });
  const steel=finish('deck-plate',2.4,[111,129,142],(u,v,c,p,g)=>{
    const a=dist(u*4),b=dist(v*4);
    const seam=clamp(1.5-95*Math.min(a,b)),bolt=clamp(2-99*Math.hypot(a-.055,b-.055));
    const brushed=field(u,v,4,256),scuff=field(u+.06*c,v,4,128);
    const panel=at(Math.floor(u*4),20+Math.floor(v*4));
    const wear=clamp(.5+c+.37*p+.21*brushed);
    return [1+.083*panel+.06*p+.06*brushed+.052*scuff+.055*g-.34*seam-.3*bolt,
      .22*g+.12*brushed-2.85*seam-1.8*bolt,.40+.27*wear+.09*panel,.45*seam+.36*bolt,.44];
  });
  const snow=finish('wind-crust',3.8,[211,225,240],(u,v,c,p,g)=>{
    const wind=field(u,v+c*.033,8,64);
    return [.98+.074*c+.038*wind+.025*p+.084*g,9*c+.83*wind+.45*g,.83+.09*p+.05*c];
  });
  const plaster=finish('lime-plaster',2.6,[193,184,164],(u,v,c,p,g)=>{
    const pit=clamp((g+.12*p-.86)*6);
    return [1+.049*c+.029*p+.027*g-.1*pit,.42*p+.28*g-.83*pit,.79+.057*c+.08*pit,.12*pit];
  });
  return {marble:stone,wood,carpet,ceiling,deck:steel,snow,drywall:plaster};
}

export { nightshiftSurfaces };
