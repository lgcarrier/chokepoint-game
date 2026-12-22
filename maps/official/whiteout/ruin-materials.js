
/* Rainforest stone, carved panels, timber and river. All fields are periodic.
 * Height is in metres. Pigment is sRGB, tangent normals and ORM are linear. */
function createRiverbankDefusalMaterials(T,sourceOnly,fixtures=[]){
  const cache=new Map(),clock={value:0};
  const stats={procedural:true,sourceImagesUsed:false,sourceOnly,finish:'river sanctuary',textures:[],mipBytes:0,bakeMs:0};
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const hash=(x,y)=>{
    let n=Math.imul(x,1597334677)^Math.imul(y,3812015801);
    n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;
  };
  // Sample a wrapped lattice by scanline. The rows share their four cell corners.
  function field(n,w,h,seed){
    const a=new Float32Array(n*n);
    for(let y=0;y<n;y++){
      const v=y*h/n,j=Math.floor(v),t=smooth(v-j);
      let p=-1,l,r;
      for(let x=0;x<n;x++){
        const u=x*w/n,i=Math.floor(u);
        if(p!==i){
          const column=k=>hash(k+seed,j)*(1-t)+hash(k+seed,(j+1)%h)*t;
          l=p<0?column(i):r;r=column((i+1)%w);p=i;
        }
        a[x+y*n]=l+(r-l)*smooth(u-i)-.5;
      }
    }
    return a;
  }
  // Signed distance to a stepped sun mask, or a running fret on a frieze.
  // Chamfered cuts in the same height field drive the normal and the patina.
  function carving(u,v,band,panel){
    const x=Math.abs(u-.5),y=Math.abs(v-.5),r=Math.max(x,y);
    if(band){
      const a=Math.abs((u*3)%1-.5),b=v-.5;
      let d=Math.min(.475-y,Math.abs(y-.365)-.025,Math.abs(y-.294)-.012);
      const step=a<.115?.165:a<.25?.025:-.136;
      d=Math.min(d,Math.abs(b-step)-.038);
      if(b>-.01&&b<.20)d=Math.min(d,Math.abs(a-.115)-.035);
      if(b>-.17&&b<.052)d=Math.min(d,Math.abs(a-.25)-.035);
      return Math.min(d,.48-a);
    }
    let d=Math.min(.49-r,Math.abs(r-.43)-.014,Math.abs(r-.39)-.006);
    if(r>.39)return d;
    if(panel){
      const diamond=x+y;
      return Math.min(d,Math.abs(r-.333)-.011,Math.abs(diamond-.279)-.013,
        Math.abs(diamond-.165)-.018,Math.abs(r-.058)-.009);
    }
    const rad=Math.hypot(x,y),angle=Math.atan2(x,y);
    d=Math.min(d,Math.abs(rad-.315)-.014,Math.abs(rad-.243)-.009);
    if(rad>.318)return Math.min(d,Math.abs(Math.sin(angle*12))*.05-.009);
    if(rad>.24)return Math.min(d,Math.abs(Math.sin(angle*8))*.04-.006);
    const eye=Math.max(Math.abs(x-.111)-.059,Math.abs(v-.538)-.041);
    const nose=Math.max(x-.036,Math.abs(v-.486)-.089);
    const mouth=Math.max(x-.114,Math.abs(v-.38)-.034);
    const brow=Math.max(Math.abs(v-.625+x*.17)-.023,x-.19);
    return Math.min(d,eye,Math.abs(nose)-.008,Math.abs(mouth)-.01,brow);
  }
  function bake(kind){
    const start=performance.now();
    const wall=kind==='stone',floor=kind==='pavers',wood=kind==='wood',band=kind==='frieze',
      carved=band||kind==='sun'||kind==='panel',water=kind==='river',earth=kind==='earth';
    const n=wall||floor||wood?1024:512;
    const period=wall?4.8768:floor?3.2512:wood?3.2512:carved?1:water?4.5:3.5;
    const h=new Float32Array(n*n),color=new Uint8ClampedArray(n*n*4),orm=new Uint8ClampedArray(color.length);
    const normal=new Uint8ClampedArray(color.length),seed=kind.charCodeAt(0)*73;
    const macro=field(n,wood?15:6,5,seed),grain=field(n,wood?84:23,wood?7:23,seed+101),
      grit=field(n,wood?318:86,wood?11:85,seed+219),pores=field(n,wood?491:211,wood?31:215,seed+377);
    const rows=wall?10:6,cols=wall?5:6;
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
      const u=x/n,v=y/n,j=i*4;
      const a=macro[i],b=grain[i],c=grit[i],p=pores[i],q=hash(x+seed,y)-.5;
      const fleck=p*17+c*19+q*18,vein=b*24+a*32;
      let red,green,blue,ao=1,rough=.68,depth=0,metal=0;
      if(wall||floor){
        // Variable coursing, staggered ends, edge spalling and mineral inclusions.
        const row=v*rows+.039*b+.027*c+.015*p,iy=Math.floor(row),ry=(iy+rows)%rows;
        const cell=u*cols+hash(ry,91)+.018*b+.024*c+.01*p,ix=Math.floor(cell);
        const shift=k=>(hash((k+cols)%cols,ry+65)-.5)*.54;
        const t=cell-ix;
        const cx=t<shift(ix)?ix-1:t>1+shift(ix+1)?ix+1:ix;
        const tx=cell-cx,ty=row-iy;
        const dx=Math.min(tx-shift(cx),1+shift(cx+1)-tx)*period/cols;
        const dy=Math.min(ty,1-ty)*period/rows;
        const chip=Math.max(0,c*.85+p*.75+b*.51-.28);
        const edge=Math.min(dx,dy,(dx+dy-.018)*.71)-.031*chip-.0035*q;
        const joint=smooth((edge-.002)/.012),bevel=smooth((edge-.004)/.024);
        const stone=hash((cx+cols)%cols,ry+31)-.5;
        const holes=smooth((-p-.45*c-.26*q-.36)*6);
        const moss=smooth((a+.56*b+.28*c+.32*p+(1-bevel)*.18-.31)*3);
        const weather=vein+fleck+stone*34-15*holes+8*(joint-bevel);
        const base=(floor?146:158)+weather;
        red=base-47*moss;green=base-5-20*moss;blue=base-21-43*moss-stone*14;
        const shade=.46+.54*joint;
        red*=shade;green*=shade;blue*=shade;
        depth=.009*bevel+.004*joint+stone*.003+b*.004+c*.002+p*.0018+q*.00085-holes*.002;
        ao=.55+.45*joint-.15*holes;
        rough=(floor?.43:.63)+a*.36+b*.22+.16*moss+.22*(1-bevel);
      }else if(carved){
        const d=carving(u,v,band,kind==='panel')+.003*c+.005*p+.003*q;
        const relief=smooth((d+.007)/.018),lip=relief*(1-smooth(d/.022));
        const azur=kind==='panel'?false:band?Math.abs(v-.5)<.31:Math.hypot(u-.5,v-.5)<.305;
        const pigment=azur?smooth((.33+a*.75+b*.63+c*.73+p*.48)*2):0;
        const base=117+relief*47+vein+fleck+lip*16;
        red=base-pigment*63;green=base-12-pigment*10;blue=base-41+pigment*8;
        depth=.014*relief+.003*b+.0018*c+.0012*p+.00085*q;
        ao=.57+.43*relief;rough=.59+a*.34;
      }else if(wood){
        const wave=u*212+a*3+b*1.7+c*.23;
        const ring=Math.sin(wave*6.283);
        const split=smooth((-c*.6-p*.62-q*.19-.3)*7);
        const light=vein*.77+fleck*.65+b*22+c*18+ring*6-34*split;
        red=144+light;green=96+light*.86;blue=61+light*.68;
        depth=c*.003+p*.002+ring*.00055+q*.0006-split*.003;ao=1-.28*split;rough=.43+a*.24+p*.25;
      }else if(water){
        const ripple=Math.sin((v*22+u*5+b*.6+a*6)*6.283);
        red=36+vein*.22;green=101+vein*.6;blue=96+vein*.48;
        depth=a*.065+b*.016+c*.005+p*.00065+ripple*.0022;
        rough=.33+.055*b;metal=.16;
      }else{
        const base=107+vein*1.5+fleck*1.4;
        red=base;green=base-13-a*22;blue=base-37;
        depth=b*.015+c*.011+p*.005+q*.002;rough=.73+a*.35;
      }
      h[i]=depth;
      color[j]=red;color[j+1]=green;color[j+2]=blue;color[j+3]=255;
      orm[j]=ao*255;orm[j+1]=rough*255;orm[j+2]=metal*255;orm[j+3]=255;
    }
    const scale=n/(2*(carved?band?2.4384:1.6256:period));
    for(let i=0;i<h.length;i++){
      const row=i&-n,m=n-1;
      const dx=(h[row|((i-1)&m)]-h[row|((i+1)&m)])*scale;
      const dy=(h[(i-n)&(h.length-1)]-h[(i+n)&(h.length-1)])*scale*(band?3:1);
      const s=127/Math.sqrt(1+dx*dx+dy*dy);
      normal[i*4]=128+dx*s;normal[i*4+1]=128+dy*s;normal[i*4+2]=128+s;normal[i*4+3]=255;
    }
    function texture(bytes,srgb=false){
      const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/period,1/period);
      t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
      t.anisotropy=8;t.generateMipmaps=true;t.needsUpdate=true;
      return t;
    }
    const channels=texture(orm);
    stats.textures.push({kind,n,period});stats.bakeMs+=performance.now()-start;stats.mipBytes+=n*n*16;
    return {map:texture(color,true),normalMap:texture(normal),aoMap:channels,roughnessMap:channels,metalnessMap:channels};
  }
  function get(kind){
    if(sourceOnly)kind='source';
    if(cache.has(kind))return cache.get(kind);
    const simple={source:0xbbbcb7,bronze:0x83634a,lamp:0xffdaa0};
    const water=kind==='river',moss=kind==='moss';
    const maps=simple[kind]?{}:moss?get('stone').userData.maps:bake(kind);
    const mat=new T.MeshStandardMaterial({...maps,color:simple[kind]||0xffffff,side:T.DoubleSide,
      vertexColors:true,roughness:simple[kind]?.68:1,metalness:kind==='bronze'?.52:simple[kind]?0:1,
      transparent:water,opacity:water?.84:1,depthWrite:!water});
    mat.name='sanctuary-'+kind;
    mat.userData.maps=maps;
    mat.userData.bspSourceUV=kind==='sun'||kind==='frieze'||kind==='panel';
    if(kind==='lamp'){mat.emissive.setHex(0xffae58);mat.emissiveIntensity=2.1;}
    
    cache.set(kind,mat);return mat;
  }
  return {get,stats,update(dt){clock.value+=dt;}};
}

export { createRiverbankDefusalMaterials };
