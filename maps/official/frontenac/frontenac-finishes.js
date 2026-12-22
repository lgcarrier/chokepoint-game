
// Tileable, metre-scaled surfaces for Frimas. Pigment is sRGB. Relief in
// metres drives the tangent normals, joint occlusion and roughness together.
function frontenacFinishes({T,k}){
  let seed=1877;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const noise=Float32Array.from({length:65536},random);
  const {floor,abs,sin,cos,PI,min,max}=Math;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  // Integer frequencies also wrap the long, narrow fibres of the deck.
  function field(u,v,w,h=w){
    const a=u*w,b=v*h,x=floor(a),y=floor(b),s=smooth(a-x),t=smooth(b-y);
    const l=x&(w-1),r=(x+1)&(w-1),top=(y&(h-1))*256,bot=((y+1)&(h-1))*256;
    return (noise[top+l]*(1-s)+noise[top+r]*s)*(1-t)+(noise[bot+l]*(1-s)+noise[bot+r]*s)*t;
  }
  function surface(name,size,width,length,paint){
    const count=size*size,base=new Uint8ClampedArray(4*count),orm=new Uint8ClampedArray(4*count);
    const normal=new Uint8ClampedArray(4*count),height=new Float32Array(count);
    let i=0;
    function set(r,g,b,ao,rough,y){
      const j=i*4;
      base[j]=r;base[j+1]=g;base[j+2]=b;base[j+3]=255;
      orm[j]=ao;orm[j+1]=rough;orm[j+3]=255;
      height[i++]=y;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)
      paint((x+.5)/size,(y+.5)/size,random()-.5,set);
    const mask=size-1;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const j=4*(x+y*size);
      const dx=(height[y*size+((x-1)&mask)]-height[y*size+((x+1)&mask)])*size/(2*width);
      const dy=(height[((y-1)&mask)*size+x]-height[((y+1)&mask)*size+x])*size/(2*length);
      const s=127.5/Math.hypot(dx,dy,1);
      normal[j]=127.5+s*dx;normal[j+1]=127.5+s*dy;normal[j+2]=127.5+s;normal[j+3]=255;
    }
    function texture(bytes,channel){
      const tex=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat);
      tex.name=name+'-'+channel;
      if(channel==='pigment')tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/width,1/length);
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
      tex.generateMipmaps=true;tex.anisotropy=8;tex.needsUpdate=true;
      return tex;
    }
    const packed=texture(orm,'orm');
    return new T.MeshStandardMaterial({name,map:texture(base,'pigment'),normalMap:texture(normal,'normal'),
      aoMap:packed,roughnessMap:packed,roughness:1,side:T.DoubleSide,vertexColors:true});
  }
  // Staggered kiln-fired brick with spalled corners, pale joints and
  // diagonal variations in the fired clay. One course is 93 mm high.
  k.brick=surface('frimas-brique',1024,2.88,2.232,(u,v,grain,set)=>{
    const fleck=field(u,v,128),wash=field(u,v,8),salt=field(u,v,32);
    const b=v*24+.023*(fleck-.5)+.039*(salt-.5),row=floor(b);
    const a=u*12+.5*(row&1)+.014*(fleck-.5)+.031*(salt-.5);
    const id=12*((row+24)%24)+(floor(a)+12)%12;
    const x=(.5-abs(a-floor(a)-.5))*.24,y=(.5-abs(b-row-.5))*.093;
    const edge=min(x,y,(x+y)*.64)-.012*fleck**7+.0016*grain;
    const body=smooth((edge-.0023)/.0048),rim=smooth((edge-.004)/.008);
    const fire=noise[id]-.5,burn=noise[id+290];
    const age=23*(wash-.5)+19*(salt-.5)+25*(fleck-.5)+25*grain;
    const mortar=137+age*.59;
    const red=161+51*fire-36*burn**4+age;
    const tan=72+38*fire+25*burn+age*.78;
    set(mortar+(red-mortar)*body,mortar-6+(tan-mortar+6)*body,
      mortar-16+(tan*.77-mortar+16)*body,178+77*body,233-36*rim+age*.55,
      .0037*body+.0029*rim+.0015*salt+.001*fleck+.00053*grain+.001*wash);
  });
  // Eight sawn planks to a tile. Joint shadows are in the mesh. Warping
  // the grain around the knot centres keeps edges quiet in glancing light.
  k.deck=surface('frimas-meleze',1024,8*52/Math.ceil(52/.174),3.35,(u,v,grain,set)=>{
    const plank=floor(u*8),id=noise[plank+67],along=v+.5*id;
    const x=u*8-plank-.24-.52*noise[plank+31],z=(along-floor(along)-.5)*11;
    const ring=Math.sqrt(1.6*x*x+z*z),knot=max(0,1-ring*3.7);
    const flow=u+.028*x/(.29+ring*ring*4)+.012*field(u,v,8,4)+.002*field(u,v,64,8);
    const strand=field(flow,v,256,16),fibres=field(flow,v,128,4),age=field(u,v,32,16);
    const lines=sin(PI*2*(flow*163+fibres*2));
    const wood=136+23*(id-.5)+29*(age-.5)+26*(fibres-.5)+26*(strand-.5)+grain*16
      +lines*7-55*knot+15*knot*cos(120*ring);
    set(wood+12,wood-9,wood-26,253-19*knot,172+53*age-19*fibres,
      .0011*strand+.00038*lines+.00059*grain+.0012*age-.0017*knot);
  });
  k.snow=surface('frimas-neige',512,2,2,(u,v,grain,set)=>{
    const dune=field(u,v,8,16),crust=field(u,v,64),ice=field(u,v,128);
    const value=218+19*dune+12*(crust-.5)+grain*12;
    set(value-9,value-1,value+8,255,232-55*ice+grain*21,.009*dune+.0028*crust+.0007*ice+.00065*grain);
  });
  k.sacking=surface('frimas-jute',256,1,1,(u,v,g,set)=>{
    const a=sin(48*PI*u),b=sin(32*PI*v),fibre=sin(156*PI*u)*sin(128*PI*v);
    const s=149+14*g+5*fibre+8*field(u,v,16)+6*a*b-43*smooth((abs(v-.48)-.41)*50);
    set(s+12,s-13,s-42,231+24*fibre,232+g*21,.001*fibre+.003*a*b+.0008*g);
  });
}

export { frontenacFinishes };
