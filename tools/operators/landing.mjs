// Only the landing and resting keys on the archived base sheets are unarmed
// for every outfit. The originals use the same pixel density and foot pivot.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Keep the original crop and pivot for each of the last two keys. The
// installed JSON now describes tiled sprites, not these painted sources.
const crops=JSON.parse(readFileSync(new URL('./paint/landings.json',import.meta.url)));
const art=new URL('../../assets/vintage/roster/',import.meta.url);
const teamLeft=new Set(['gi_7','c_squadron','navtac','sonder_9']);
let last;
function source(skin){
  if(last?.skin===skin)return last;
  const frames=crops[skin],image=skin+'.webp';
  if(frames?.length!==16)throw Error('Missing landing keys for '+skin);
  const bytes=execFileSync('dwebp',[fileURLToPath(new URL(image,art)),'-quiet','-pam','-o','-'],{maxBuffer:64*1024*1024});
  const start=bytes.indexOf('ENDHDR')+7;
  const line=Number(bytes.subarray(0,start).toString().match(/WIDTH (\d+)/)[1]);
  return last={skin,frames,pixels:bytes.subarray(start),line};
}

export function landing({skin,stage},direction,output,width){
  const {frames,pixels,line}=source(skin);
  // The two side views in the OPS source point the opposite way to the
  // neighboring diagonals. The released figure should always fall backwards.
  const view=teamLeft.has(skin)&&(direction===2||direction===6)?8-direction:direction;
  const [[x,y,w,h],l,t]=frames[(stage-2)*8+view];
  const left=width/2-128+2*l,top=t*2,right=left+w,bottom=top+h;
  output.fill(0);
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    output[(top+v)*width+left+u]=pixels.readUInt32LE(((v+y)*line+u+x)*4);
  }
  return {left,top,right,bottom,anchor:[(left+right)/4,top/2],
    frame:[[0,0,w,h],left/2,top/2,right/2,bottom/2,[left%16,top%16]]};
}
