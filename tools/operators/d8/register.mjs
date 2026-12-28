// Offline ingestion of full painted silhouettes. All guide rectangles are
// [left, top, right, bottom), in the 384 × 256 game frame.
import bundle from '../../../node_modules/playwright-core/lib/utilsBundle.js';

const {PNG}=bundle;
const W=384,H=256,cut=118; // MeshBasicMaterial alphaTest = .46
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const fail=(index,msg)=>{throw Error('D8 cell '+(index+1)+': '+msg)};

// A transparent source already has a matte. For opaque keyed sheets, sample
// the border first so a magenta detail on a transparent costume survives.
function pixels({width:w,height:h,data}) {
  const out=Buffer.from(data);
  const corners=[0,(w-1)*4,(h-1)*w*4,(w*h-1)*4];
  const close=(i,j)=>out[i+3]>=cut && Math.max(...[0,1,2].map(c=>Math.abs(out[i+c]-out[j+c])))<=15;
  const ref=corners.find(i=>out[i+3]>=cut&&corners.filter(j=>close(j,i)).length>=3);
  if(ref==null)return out;
  const key=[out[ref],out[ref+1],out[ref+2]];
  const hi=Math.max(...key),lo=Math.min(...key);
  const hot=key.map((x,c)=>x>=hi-30?c:-1).filter(c=>c>=0);
  const cold=key.map((x,c)=>x<=lo+30?c:-1).filter(c=>c>=0);
  for(let i=0;i<out.length;i+=4){
    if(Math.max(Math.abs(out[i]-key[0]),Math.abs(out[i+1]-key[1]),Math.abs(out[i+2]-key[2]))<=18){
      out[i+3]=0;
    }else if(hi-lo>150){
      // Undo key spill at antialiased edges before filtering straight RGBA.
      const excess=Math.min(out[i+hot[0]],out[i+hot.at(-1)])-Math.max(out[i+cold[0]],out[i+cold.at(-1)]);
      if(excess<=18)continue;
      const matte=Math.min(1,excess/(hi-lo));
      out[i+3]=byte(out[i+3]*(1-matte));
      if(out[i+3])for(let c=0;c<3;c++)out[i+c]=byte((out[i+c]-key[c]*matte)/(1-matte));
    }
  }
  return out;
}

// Label across the whole image, not inside each grid rectangle. A barrel
// can extend across the nominal gutter without touching the next operator.
function split(sheet,cols,rows,count) {
  const {width:w,height:h}=sheet, data=pixels(sheet);
  const seen=new Uint8Array(w*h), queue=new Uint32Array(w*h);
  const cellArea=w*h/(cols*rows), parts=[];
  for(let p=0;p<w*h;p++){
    if(seen[p] || data[p*4+3]<cut)continue;
    let l=w,t=h,r=0,b=0,n=1;
    queue[0]=p;seen[p]=1;
    for(let j=0;j<n;j++){
      const k=queue[j],x=k%w,y=k/w|0;
      l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
      for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++){
        for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++){
          const q=yy*w+xx;
          if(seen[q] || data[q*4+3]<cut)continue;
          seen[q]=1;queue[n++]=q;
        }
      }
    }
    // Ignore isolated matte specks, but never quietly discard a second
    // plausible painted item, detached hand or another actor in the cell.
    if(n<Math.max(4,.0006*cellArea))continue;
    const index=Math.floor((t+b)*rows/(2*h))*cols+Math.floor((l+r)*cols/(2*w));
    if(!l||!t||r===w||b===h)fail(index,'painting clipped by sheet edge');
    if((r-l)*cols>w*1.2||(b-t)*rows>h*1.2)fail(index,'merged paintings across cells');
    if(index>=count)fail(index,'unexpected painting in unused cell');
    if(parts[index])fail(index,'multiple disconnected paintings or detached equipment');
    const width=r-l,height=b-t;
    const crop=Buffer.alloc(width*height*4);
    for(let j=0;j<n;j++){
      const p=queue[j],i=((Math.floor(p/w)-t)*width+p%w-l)*4;
      crop.writeUInt32LE(data.readUInt32LE(p*4),i);
    }
    parts[index]={width,height,data:crop,area:n,sourceBounds:[l,t,r,b]};
  }
  for(let i=0;i<count;i++){
    if(!parts[i])fail(i,'missing painting');
    if(parts[i].area<Math.max(16,.005*cellArea))fail(i,'insufficient visible paint');
  }
  return parts;
}

// Lanczos-2 in premultiplied color. Both densities are sampled from the
// original painting, using identical half-pixel and guide coordinates.
const kernel=x=>Math.abs(x)<1e-8?1:Math.abs(x)>=2?0:
  2*Math.sin(Math.PI*x)*Math.sin(Math.PI*x/2)/(Math.PI*x)**2;
function taps(origin,size,scale,limit) {
  const filter=Math.min(1,scale), span=2/filter, result=[];
  for(let p=Math.max(0,Math.floor(origin)-2);p<Math.min(limit,Math.ceil(origin+size*scale)+2);p++){
    const center=(p+.5-origin)/scale-.5;
    let total=0;
    const weights=[];
    for(let q=Math.ceil(center-span);q<=center+span;q++){
      const weight=kernel((q-center)*filter);
      total+=weight;
      if(q>=0&&q<size)weights.push([q,weight]);
    }
    for(const pair of weights)pair[1]/=total;
    result.push([p,weights]);
  }
  return result;
}

function sample(part,x,y,scale,density,index) {
  const {width,height,data}=part;
  const png=new PNG({width:W*density,height:H*density});
  const X=taps(x*density,width,scale*density,png.width);
  const Y=taps(y*density,height,scale*density,png.height);
  const tmp=new Float32Array(4*X.length*height);
  for(let j=0;j<height;j++)for(let i=0;i<X.length;i++){
    const offset=(j*X.length+i)*4;
    for(const [u,weight] of X[i][1]){
      const p=(j*width+u)*4,a=data[p+3]*weight;
      tmp[offset]+=a*data[p];tmp[offset+1]+=a*data[p+1];tmp[offset+2]+=a*data[p+2];tmp[offset+3]+=a;
    }
  }
  let l=png.width,t=png.height,r=0,b=0,sx=0,sy=0,area=0;
  for(const [dy,weights] of Y)for(let i=0;i<X.length;i++){
    let red=0,green=0,blue=0,alpha=0;
    for(const [j,weight] of weights){
      const p=(j*X.length+i)*4;
      red+=weight*tmp[p];green+=weight*tmp[p+1];blue+=weight*tmp[p+2];alpha+=weight*tmp[p+3];
    }
    if(alpha<80)continue;
    const dx=X[i][0],p=(dy*png.width+dx)*4;
    png.data[p]=byte(red/alpha);png.data[p+1]=byte(green/alpha);
    png.data[p+2]=byte(blue/alpha);png.data[p+3]=byte(alpha);
    if(png.data[p+3]<cut)continue;
    l=Math.min(l,dx);r=Math.max(r,dx+1);t=Math.min(t,dy);b=Math.max(b,dy+1);
    sx+=dx+.5;sy+=dy+.5;area++;
  }
  if(!area)fail(index,'empty registered frame at '+density+'×');
  if(l===0||t===0||r===png.width||b===png.height)fail(index,'registered painting clipped at '+density+'×');
  return {png,area,bounds:[l,t,r,b],cx:sx/area/density,cy:sy/area/density};
}

function compare(a,b,index) {
  const drift=Math.hypot(a.cx-b.cx,a.cy-b.cy);
  let overlap=0;
  const [left,top,right,bottom]=a.bounds,hi=b.png.data;
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    if(a.png.data[(y*W+x)*4+3]<cut)continue;
    const p=(y*2*W+x)*8+3;
    overlap+=(hi[p]>=cut)+(hi[p+4]>=cut)+(hi[p+8*W]>=cut)+(hi[p+8*W+4]>=cut);
  }
  const iou=overlap/(a.area*4+b.area-overlap);
  if(drift>1||iou<.90||a.bounds.some((v,i)=>Math.abs(v-b.bounds[i]/2)>3))
    fail(index,'inconsistent 1× and 2× silhouettes');
  return {drift,iou};
}

export function register(sheet,cells,{cols=4,rows=4}={}) {
  const {width,height,data}=sheet??{};
  if(![cols,rows].every(n=>Number.isInteger(n)&&n>=1&&n<=4))throw Error('Invalid D8 grid dimensions');
  if(!Number.isInteger(width)||width<cols||!Number.isInteger(height)||height<rows||
     !(data instanceof Uint8Array||data instanceof Uint8ClampedArray)||data.length!==width*height*4)
    throw Error('Expected a decoded RGBA sheet');
  if(!Array.isArray(cells)||!cells.length||cells.length>cols*rows)throw Error('Invalid D8 cell count');
  for(const [i,cell] of cells.entries()){
    const v=cell?.bounds;
    if(!Array.isArray(v)||v.length!==4||!v.every(Number.isFinite)||v[0]<=0||v[1]<=0||
       v[2]>=W||v[3]>=H||!(v[2]-v[0]>=1&&v[3]-v[1]>=1))fail(i,'invalid or clipped target bounds');
  }
  const parts=split(sheet,cols,rows,cells.length);
  return cells.map((cell,i)=>{
    const part=parts[i], [l,t,r,b]=cell.bounds;
    // A hand moving sideways must not shrink the whole operator. Lock
    // standing and crouched poses to the guide's full height and baseline.
    // A prone body reads along its width. Elevated views use the projected
    // bounds instead, with no artificial floor under the nearest boot.
    const level=(cell.elevation??cell.view??'level')==='level';
    const prone=cell.clip==='death'&&r-l>b-t;
    const sx=(r-l)/part.width,sy=(b-t)/part.height;
    const scale=!level?Math.min(sx,sy):prone?sx:sy;
    const x=(l+r-part.width*scale)/2;
    const y=level?b-part.height*scale:(t+b-part.height*scale)/2;
    if(x<1||x+part.width*scale>W-1||y<1||y+part.height*scale>H-1)
      fail(i,'registered painting would be clipped by the game frame');
    const a=sample(part,x,y,scale,1,i),detail=sample(part,x,y,scale,2,i);
    return {frame:a.png,detail:detail.png,sourceBounds:part.sourceBounds,scale,
      bounds:a.bounds,area:a.area,...compare(a,detail,i)};
  });
}
