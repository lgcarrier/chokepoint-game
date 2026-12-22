import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { villageProceduralFinish } from '../../shared/village-procedural-finishes.js';

// Physical texture scales are in metres. A common height field supplies
// aggregate relief, grout bevels, edge dirt and the roughness channel.
function kowloonSurface(T,name,span,cells,tint){
  const n=1024,mask=n-1,heights=new Float32Array(n*n);
  const albedo=new Uint8ClampedArray(n*n*4),normals=new Uint8ClampedArray(albedo.length),orm=new Uint8ClampedArray(albedo.length);
  let seed=0x7db35;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:65536},random);
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  function noise(x,y,k){
    const a=x*k/n,b=y*k/n,i=a|0,j=b|0,f=smooth(a-i),g=smooth(b-j);
    const l=i&(k-1),r=(i+1)&(k-1),u=256*(j&(k-1)),v=256*((j+1)&(k-1));
    return (field[u+l]*(1-f)+field[u+r]*f)*(1-g)+(field[v+l]*(1-f)+field[v+r]*f)*g;
  }
  const tile=cells>0,unit=n/Math.abs(cells||1),deck=name==='safety-tread',floor=name==='terrazzo';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,p=i*4,grit=random(),fine=noise(x,y,256),cloud=noise(x,y,8),stain=noise(x,y,32);
    const exposed=.45*stain+.25*cloud+.3*fine;
    const edge=Math.min(x%unit+.5,unit-x%unit-.5,y%unit+.5,unit-y%unit-.5);
    let shade,rust=0,occlusion=1,roughness,pool=0;
    if(tile){
      const clay=field[Math.floor(x/unit)+32*Math.floor(y/unit)];
      const chip=smooth((.32-exposed)*6)*smooth((6-edge)*.4);
      const bevel=smooth((edge-.47-.73*fine-1.82*chip)*.63);
      const marble=floor?smooth((fine+.37*grit-1)*7)-smooth((.3-fine-.22*grit)*7):0;
      shade=(.88+.18*clay+.21*(exposed-.5)+.076*(grit-.5)+.195*marble)*(.49+.51*bevel);
      rust=.15*(clay-.5)+.2*chip;
      heights[i]=.0028*bevel+.00014*grit+.00055*stain+.00039*marble+.0015*clay*bevel;
      roughness=209-bevel*(125+29*cloud-28*fine-45*chip);
      occlusion=.68+.32*bevel;
    }else if(deck){
      // Staggered, opposing chevrons stamped into the bridge plate.
      const u=x%32-15.5,v=y%32-15.5,flip=((x>>5)^(y>>5))&1?1:-1;
      const rib=smooth((1-Math.abs(u-v*flip)/6-Math.abs(u+v*flip)/25+.21*(grit-.5))*3);
      const seam=Math.min(x%512,511-x%512,y%256,255-y%256);
      occlusion=.46+.54*smooth(seam*.4);
      rust=.44*smooth((.39-exposed)*8)+.34*(1-occlusion);
      heights[i]=.0047*rib+.001*grit+.0011*fine+.007*occlusion;
      shade=(.62+.24*fine+.24*stain+.39*rib+.24*(grit-.5))*occlusion;
      roughness=155+grit*40-104*rib+44*rust;
    }else{
      const binder=noise(x,y,4)*.43+cloud*.31+stain*.19+fine*.07;
      pool=smooth((.57-binder)*8);
      const crack=smooth((.018-Math.abs(.74*cloud+.18*stain+.08*fine-.51))*59)*smooth((.46-stain)*5);
      occlusion=1-.56*crack;
      shade=(.48+.29*fine+.19*stain+.25*cloud+.36*Math.pow(grit,8)+.21*(grit-.5))*occlusion;
      roughness=146+77*stain+39*grit-67*pool;
      heights[i]=(.0023*grit+.0041*fine+.0034*stain)*(1-.68*pool)+.009*binder-.0037*crack;
    }
    for(let j=0;j<3;j++)albedo[p+j]=tint[j]*shade*(1+rust*(.74-.86*j));
    albedo[p+3]=orm[p+3]=255;
    normals[p+3]=pool*255;
    orm[p]=255*occlusion;
    orm[p+1]=roughness;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,p=i*4,gain=n/(2*span);
    const dx=(heights[y*n+((x-1)&mask)]-heights[y*n+((x+1)&mask)])*gain;
    const dy=(heights[((y-1)&mask)*n+x]-heights[((y+1)&mask)*n+x])*gain;
    const k=127.5/Math.hypot(dx,dy,1);
    normals[p]=128+k*dx;normals[p+1]=128+k*dy;normals[p+2]=128+k;
  }
  function map(bytes,srgb=false){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/span);t.anisotropy=8;t.needsUpdate=true;
    return t;
  }
  const pack=map(orm);
  return new T.MeshStandardMaterial({name:'kowloon-'+name,map:map(albedo,true),normalMap:map(normals),
    roughness:1,roughnessMap:pack,aoMap:pack,vertexColors:true,side:T.DoubleSide});
}

// A waxed twill, with double stitch lines, worn thread and darker creases.
// The RGB dye is multiplied by each canopy's own colour.
function kowloonFabric(T){
  const n=512,dye=new Uint8ClampedArray(n*n*4),weave=new Uint8ClampedArray(n*n*4);
  let state=7701;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*Math.PI/256,v=y*Math.PI/256,i=(y*n+x)*4;
    const stripe=(x+2*y)%6<3,stitch=x%128===7||x%128===12;
    const lint=((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)-.5;
    const thread=(stitch?(y%7<4?1:-.77):stripe?.31:-.31);
    const fold=Math.sin(7*u+1.1*Math.sin(v*2))+.46*Math.cos(18*u+v*3)+.3*Math.sin(27*v+u);
    const grime=Math.max(0,Math.cos(3*v+Math.sin(4*u))*.7+.46*Math.sin(11*u+v)+.29*lint-.48);
    const l=219+fold*11+thread*26+lint*30-grime*67-(x%128<6?32:0);
    dye.set([l+3,l,l-5,255],i);
    const h=128+fold*22+thread*46+lint*31;
    weave.set([h,h,h,255],i);
  }
  return [dye,weave].map((data,index)=>{
    const t=new T.DataTexture(new Uint8Array(data.buffer),n,n,T.RGBAFormat);
    if(!index)t.colorSpace=T.SRGBColorSpace;
    t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=4;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(.65);
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    return t;
  });
}

function createKowloonMaterials(G){
  const T=G.THREE;
  function paint(name,color,extra={}){
    return new T.MeshStandardMaterial({name:'kowloon-'+name,color,roughness:.68,vertexColors:true,side:T.DoubleSide,...extra});
  }
  function finish(kind,r,g,b){
    const m=createMasonryFinish(T,kind,true);
    m.color.setRGB(r,g,b);
    // Only the surface needs the original ground-distance attribute.
    m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'kowloon-stone';
    return m;
  }
  const timber=villageProceduralFinish('oldWood',[512,1024]);
  const grain=new T.CanvasTexture(timber.canvas),bump=new T.CanvasTexture(timber.heightCanvas);
  grain.colorSpace=T.SRGBColorSpace;
  for(const t of [grain,bump]){
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.57,.285);t.anisotropy=8;
  }
  const [cloth,fibre]=kowloonFabric(T);
  const kit={
    concrete:finish('screed',.82,1.05,1.63),stone:finish('ashlar',.195,.296,.49),
    road:kowloonSurface(T,'bitumen',5.5,0,[64,69,78]),
    tile:kowloonSurface(T,'porcelain',3.2,16,[194,204,201]),
    floor:kowloonSurface(T,'terrazzo',5.6,8,[147,157,156]),
    paving:finish('paving',.89,1.06,1.36),
    iron:paint('charcoal',0x313840,{roughness:.48,metalness:.43}),
    steel:paint('rolled-steel',0x707b85,{metalness:.53,roughness:.46,bumpMap:bump,bumpScale:.001}),
    chrome:paint('nickel',0xbac9cb,{metalness:.66,roughness:.23}),
    glass:paint('window',0x3f5867,{metalness:.33,roughness:.19}),
    rubber:paint('rubber',0x1f242a),
    canvas:paint('cotton',0xffedce,{map:cloth,bumpMap:fibre,bumpScale:.002,roughness:.8}),
    red:paint('vermilion',0xc73532),green:paint('awning',0x3f7e73),
    yellow:paint('safety',0xf1b93d),paint:paint('zebra',0xeee4cf),
    wood:paint('timber',0xe0ad7a,{map:grain,bumpMap:bump,bumpScale:.008,roughnessMap:bump}),
  };
  kit.deck=kowloonSurface(T,'safety-tread',2.5,0,[104,117,123]);
  kit.deck.normalScale.setScalar(.73);kit.deck.metalness=.46;
  for(const mat of [kit.road,kit.floor,kit.tile,kit.paving,kit.concrete,kit.stone,kit.chrome,kit.wood,kit.iron,kit.rubber])
    mat.side=T.FrontSide;
  kit.glaze=kit.tile.clone();kit.glaze.color.setHex(0x458685);kit.glaze.name='kowloon-glaze';
  for(const [id,color] of Object.entries({amber:0xffb052,white:0xdbfaff,cyan:0x33e6ff,pink:0xff3b9a})){
    kit[id]=paint(id,color,{emissive:color,emissiveIntensity:3.4});
  }
  return kit;
}

export { createKowloonMaterials };
