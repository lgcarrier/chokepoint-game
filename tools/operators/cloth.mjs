// The costume source has four rows of turnarounds, panels and fabric swatches.
// Resolve connected alpha rather than cutting through a crowded grid line.
import {loadPNG} from './studio.mjs';
const cache=new Map();
export function wardrobe(skin){
  if(cache.has(skin))return cache.get(skin);
  const image=loadPNG(new URL('./paint/'+skin+'.png',import.meta.url));
  const {width:w,height:h,data}=image;
  const seen=new Uint8Array(w*h),fabrics=Array(16).fill(null);
  const queue=new Uint32Array(w*h);
  for(let i=0;i<w*h;i++){
    if(seen[i]||data[4*i+3]<104)continue;
    let left=w,right=0,top=h,bottom=0,count=1;
    queue[0]=i;seen[i]=1;
    for(let j=0;j<count;j++){
      const p=queue[j],x=p%w,y=p/w|0;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      for(const delta of [-1,1,-w,w]){
        const q=p+delta;
        if(!seen[q]&&data[4*q+3]>=104){queue[count++]=q;seen[q]=1;}
      }
    }
    if(count<4000)continue;
    const slot=Math.floor((left+right+1)*2/w)+4*Math.floor((top+bottom+1)*2/h);
    if(fabrics[slot])throw Error(skin+' overlapping artwork at '+slot);
    const width=right-left+1,height=bottom-top+1,texels=Buffer.alloc(width*height*4);
    for(let j=0;j<count;j++){
      const p=queue[j],t=(p%w-left+width*((p/w|0)-top))*4;
      texels.writeUInt32LE(data.readUInt32LE(4*p),t);
    }
    fabrics[slot]=levels(width,height,texels);
  }
  if(fabrics.includes(null))throw Error(skin+' missing '+fabrics.map((s,i)=>s?'':i).join(' '));
  cache.set(skin,fabrics);
  return fabrics;
}
function levels(width,height,data){
  const mips=[{width,height,data}];
  while(width>42&&height>42){
    const w=width>>1,h=height>>1,pixels=Buffer.alloc(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,k=8*(y*width+x);
      for(let c=0;c<4;c++)pixels[i+c]=(data[k+c]+data[k+4+c]+data[k+width*4+c]+data[k+width*4+4+c]+2)>>2;
    }
    mips.push({width:w,height:h,data:pixels});
    width=w;height=h;data=pixels;
  }
  return mips;
}
