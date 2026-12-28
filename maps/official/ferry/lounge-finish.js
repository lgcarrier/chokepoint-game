// Quarter-sawn oak and marine upholstery. The tiling height field drives
// the varnish and woven ridges on the same physical scale as the colour.
export function loungeFinish(T,oak){
  const n=oak?512:256,mask=n-1,span=oak?.87:.32,length=oak?2.3:.32;
  const color=new Uint8ClampedArray(4*n*n),normal=new Uint8ClampedArray(color.length);
  const orm=new Uint8ClampedArray(color.length),height=new Float32Array(n*n);
  let seed=238;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
  const fibers=Float32Array.from({length:n},noise);
  const wave=t=>Math.sin(t*Math.PI*2);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,j=i*4,dust=noise();
    if(oak){
      const u=x/n,v=y/n;
      const p=u+.008*wave(v+u*3)+.002*wave(3*v+u*7)+.0008*wave(5*v+u*14);
      const fiber=fibers[Math.floor(p*n)&mask],ring=(.5+.5*wave(61*p+.59*wave(5*u+v)))**4;
      const pore=Math.max(0,fiber*.62+dust*.38-.24)*3;
      const tone=9*wave(7*p)+7*wave(17*p)+22*fiber+17*dust-24*ring-33*pore;
      color[j]=175+tone;color[j+1]=104+tone*.87;color[j+2]=53+tone*.65;
      height[i]=.00019*fiber-.00021*ring-.00014*pore;
      orm[j]=252-46*pore;orm[j+1]=91+21*ring+31*pore+17*dust;
    }else{
      // A fine twill crosses the chevrons of the woven seat covering.
      const thread=wave((x+y)/4),chevron=wave((x+Math.abs((y%64)-32))/32);
      const seam=(.5+.5*chevron)**6,stitch=(x%16<2&&y%8<5)?1:0;
      const tone=8*thread+15*dust+19*seam+27*stitch;
      color[j]=25+tone;color[j+1]=101+tone;color[j+2]=125+tone;
      height[i]=.00009*thread+.00014*seam+.00015*stitch;
      orm[j]=248+6*thread;orm[j+1]=163+23*dust+12*thread-24*stitch;
    }
    color[j+3]=normal[j+3]=orm[j+3]=255;
  }
  const at=(x,y)=>height[(y&mask)*n+(x&mask)];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const j=4*(y*n+x),a=(at(x-1,y)-at(x+1,y))*n/(2*span),b=(at(x,y-1)-at(x,y+1))*n/(2*length);
    const f=127.5/Math.hypot(a,b,1);
    normal[j]=127.5+f*a;normal[j+1]=127.5+f*b;normal[j+2]=127.5+f;
  }
  const name=oak?'ferry-cafe-oak':'ferry-cafe-twill';
  function wrap(data,channel){
    const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n);
    tex.name=name+'-'+channel;
    if(data===color)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/span,1/length);
    tex.anisotropy=8;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
    return tex;
  }
  const packed=wrap(orm,'orm');
  return new T.MeshStandardMaterial({name,vertexColors:true,map:wrap(color,'color'),
    normalMap:wrap(normal,'normal'),roughnessMap:packed,aoMap:packed});
}

// Align longitudinal grain with each batten or table. Solid end caps carry
// the same finish through the return. Dimensions follow cub (y is the base).
export function oakBoard(group,oak,x,y,z,w,h,d,shade=1){
  const size=[w,h,d],lo=[x-w/2,y,z-d/2];
  const grain=size.indexOf(Math.max(...size));
  for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
    const normal=[0,0,0],v=axis===grain?(axis+1)%3:grain,u=3-axis-v;
    normal[axis]=side;
    const points=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>{
      const p=lo.slice();
      if(side>0)p[axis]+=size[axis];
      p[u]+=size[u]*a;p[v]+=size[v]*b;
      return p;
    });
    group.polygon(oak,points,normal,shade*(axis===grain?.79:1),points.map(p=>[p[u],p[v]]));
  }
}

// Casing sits on the room side only, flush with the edge of each opening.
// The removable starboard wall carries its own millwork into cutaway mode.
export function dressSaloon({layout,draw,lids,k,oak,brass,cub,panel}){
  for(const b of layout.boxes){
    if(!/^(salon-aft|port-aft|port-forward|river)-(frame-\d+|header|sill)$/.test(b.id))continue;
    const group=b.cut?lids:draw;
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    const side=b.id.startsWith('salon-'),inward=b.cut?-1:1;
    // Stop at each door jamb. End posts are behind the intersecting wall
    // or already cased by the ship's striped portal.
    if(b.id.includes('-frame-')){
      const match=b.id.split('-frame-'),i=Number(match[1]);
      if(!i||!layout.boxes.some(other=>other.id===match[0]+'-frame-'+(i+1)))continue;
    }
    const start=side?Math.max(z,12.125):Math.max(x,30.221);
    const end=side?Math.min(Z,29.875):Math.min(X,53.875),span=end-start;
    const part=(m,bottom,h,t,d,w=span,shade=1)=>{
      const cx=side?X+t:(start+end)/2,cz=side?(start+end)/2:(b.cut?z:Z)+t*inward,W=side?d:w,D=side?w:d;
      if(m===oak)oakBoard(group,oak,cx,bottom,cz,W,h,D,shade);
      else group.box(m,[cx-W/2,bottom,cz-D/2],[cx+W/2,bottom+h,cz+D/2],shade);
    };
    if(b.id.endsWith('sill')){
      part(oak,4.151,.434,.012,.025);
      part(k.navy,4.57,.061,.029,.058);
      part(oak,4.621,.041,.04,.087);
    }else if(b.id.endsWith('header')){
      part(oak,y,.399,.018,.039);
      part(k.navy,y+.323,.092,.048,.095);
      part(k.glow,y+.319,.014,.069,.036,span-.11);
      part(k.metal,y+.019,.035,.025,.051);
    }else{
      part(k.navy,y,Y-y,.013,.029,.209);
      part(oak,y+.016,Y-y-.031,.039,.032,.174,1.16);
      // Opal sconces alternate with plain uprights, always within the post.
      if(Number(b.id.split('-').at(-1))%2){
        part(k.navy,y+1.09,.542,.066,.046,.156);
        part(k.glow,y+1.153,.416,.094,.044,.094);
        for(const bottom of [y+1.125,y+1.554])part(k.metal,bottom,.042,.094,.052,.136);
      }
    }
  }
  // Lithographs on the two solid forward returns, well outside the jambs.
  function print(id,y,z,w,h){
    cub(k.navy,53.837,y-.055,z,.08,h+.11,w+.11);
    cub(brass,53.787,y-.029,z,.024,h+.058,w+.058);
    cub(k.cream,53.77,y-.021,z,.015,h+.042,w+.042);
    panel(id,53.76,y,z,w,h);
  }
  print('perce',4.65,12.75,.84,1.26);
  print('fjord',5.28,28.295,2.18,1.09);
  // Shallow brass spinning, rolled rim and opal dome beneath a ceiling rose.
  for(const {kind,id,x,z} of layout.props){
    if(kind!=='cafe-table'||!id.startsWith('cafe-island-'))continue;
    const n=24;
    const p=(i,r,h)=>[x+Math.cos(i*2*Math.PI/n)*r,h,z+Math.sin(i*2*Math.PI/n)*r];
    const profile=[[.104,7.15],[.104,7.10],[.017,7.06],[.017,6.75],[.087,6.72],
      [.087,6.65],[.274,6.55],[.28,6.518],[.22,6.51],[.169,6.437],[.09,6.406]];
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const a=profile[j-1],b=profile[j];
      lids.polygon(j>8?k.glow:brass,[p(i,...a),p(i+1,...a),p(i+1,...b),p(i,...b)],
        [Math.cos((i+.5)*2*Math.PI/n),0,Math.sin((i+.5)*2*Math.PI/n)]);
    }
    lids.polygon(k.glow,Array.from({length:n},(_,i)=>p(i,...profile.at(-1))),[0,-1,0]);
  }
}
