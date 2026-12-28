// node tools/operators/bake.mjs [skin] [item]
// Write staging atlases only. Installation is a separate, validated step.
import {mkdirSync,writeFileSync,statSync,readFileSync,unlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {performanceFor} from './clips.mjs';
import {figure} from './operator.mjs';

// The art-direction study never overwrites either the normal staging area
// or the installed sheets. Opt in explicitly on bake.mjs or batch.mjs.
const study=process.argv.includes('--tailored')?(await import('./tailoring.mjs')).tailoring:null;
const dir=fileURLToPath(new URL('../../output/whole-operators/'+(study?'c/roster/':'stage/'),import.meta.url));
const roster=JSON.parse(readFileSync(new URL('../../assets/vintage/roster.json',import.meta.url)));
export const skins=[...roster.OPS,...roster.MRC];
export const items=[...new Set(skins.flatMap(s=>roster.heldItems[s]))];
export const companions=['volk_9x19','rh_45_covert','rh_45_covert_suppressed','falcon_50','arden_57','combat_knife'];
export const variants=[...items,...companions.map(id=>'ballistic_shield_'+id)];

const width=384,height=256,foot=236;
// Only identical 16x16 pixel blocks can share storage. All poses, overlaps
// and occlusion are finalized before packing. Blocks have no joint metadata.
export class Packing {
  tiles=[];
  byHash=new Map();
  scratch=new Uint32Array(256);
  index(src,offset){
    let code=0;
    const block=this.scratch;
    for(let y=0;y<16;y++,offset+=width){
      for(let x=0;x<16;x++){
        const p=src[offset+x];
        block[y*16+x]=p;
        code=Math.imul(code^p,16777619);
      }
    }
    if(!code&&!block.some(Boolean))return 0;
    const match=this.byHash.get(code);
    for(let k=match;k;k=k.next){
      const saved=this.tiles[k.id-1];
      let i=0;
      while(i<256&&saved[i]===block[i])i++;
      if(i===256)return k.id;
    }
    const id=this.tiles.push(block.slice());
    this.byHash.set(code,{id,next:match});
    return id;
  }
  add(src,left,top,right,bottom){
    const x0=left&~15,y0=top&~15;
    const cols=Math.ceil((right-x0)/16),rows=Math.ceil((bottom-y0)/16);
    const codes=new Uint16Array(cols*rows);
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)
      codes[y*cols+x]=this.index(src,(y0+16*y)*width+x0+16*x);
    return Buffer.from(codes.buffer).toString('base64');
  }
  save(name,directory=dir,first=0){
    const count=this.tiles.length-first;
    if(count>65535)throw Error(name+': '+count+' unique blocks exceeds 16-bit addressing');
    const w=Math.min(256,Math.ceil(Math.sqrt(count)))*16,h=Math.ceil(count*16/w)*16;
    const image=new Uint32Array(w*h);
    for(let i=0;i<count;i++){
      const offset=Math.floor(i*16/w)*16*w+(i*16%w);
      const tile=this.tiles[first+i];
      for(let y=0;y<16;y++)image.set(tile.subarray(y*16,y*16+16),offset+y*w);
    }
    const header=Buffer.from(['P7','WIDTH '+w,'HEIGHT '+h,'DEPTH 4','MAXVAL 255','TUPLTYPE RGB_ALPHA','ENDHDR',''].join('\n'));
    // Both local tailoring studies run multiple encoders at once. File-backed
    // input avoids intermittent stdin stalls when several workers overlap.
    const input=Buffer.concat([header,Buffer.from(image.buffer)]);
    const file=directory===dir&&!study?null:directory+'.'+name+'.'+process.pid+'.pam';
    if(file)writeFileSync(file,input,{flag:'wx'});
    let result;
    try{
      result=spawnSync('cwebp',['-quiet','-q','87','-m','2','-alpha_q','93','-o',directory+name+'.webp','--',file||'-'],
        {input:file?undefined:input,timeout:60000});
    }finally{
      if(file)unlinkSync(file);
    }
    if(result.status!==0)throw result.error||Error(result.stderr);
    return {count,w,h,bytes:statSync(directory+name+'.webp').size};
  }
}
const output=new Uint32Array(width*height);
// Sample the final, depth-tested image at double resolution. Keep straight
// alpha around the ink, including narrow sights and blade tips.
// output is scratch storage reused by the next call.
export function raster(state,direction,studyOverride=study){
  const study=studyOverride;
  if(study && state.event==='death' && state.stage>=2)
    return {...study.landing(state,direction,output,width),output};
  const {g,pose}=figure(state,direction,study);
  const {data}=g.render({width:width*2,height:height*2,center:[0,pose.fall&&!study?80:108,0],scale:2,yaw:direction*45,finish:study?.finish});
  const [x,y,z]=pose.head,angle=direction*Math.PI/4;
  const dx=Math.round(pose.sway*Math.cos(angle));
  const anchor=[Math.round(width/2+dx+x*Math.cos(angle)-z*Math.sin(angle))/2,(foot-y-27-pose.rise)/2];
  return sampleFrame(data,state,direction,anchor,dx,pose.fall?null:-pose.rise);
}
export function sampleFrame(data,state,direction,anchor,dx,dy){
  let left=width,right=0,top=height,bottom=0;
  const stride=8*width;
  for(let y=0,i=0;y<height;y++){
    for(let x=0,j=y*stride*2;x<width;x++,j+=8,i++){
      const n=(data[j+3]+data[j+7]+data[j+3+stride]+data[j+7+stride])/255;
      if(n===0){output[i]=0;continue;}
      const a=Math.round(n*63.75);
      const r=(data[j]+data[j+4]+data[j+stride]+data[j+4+stride])/n;
      const b=(data[j+1]+data[j+5]+data[j+1+stride]+data[j+5+stride])/n;
      const c=(data[j+2]+data[j+6]+data[j+2+stride]+data[j+6+stride])/n;
      output[i]=r|b<<8|c<<16|a<<24;
      if(left>x)left=x;
      if(right<x+1)right=x+1;
      if(top>y)top=y;
      bottom=y+1;
    }
  }
  if(!left||!top||right===width||bottom===height||right<=left)
    throw Error('Out of frame '+JSON.stringify({state,direction,left,right,top,bottom}));
  if(dy===null)dy=foot-bottom;
  return {frame:[[0,0,right-left,bottom-top],(left+dx)/2,(top+dy)/2,(right+dx)/2,(bottom+dy)/2,[left%16,top%16]],
    anchor,left,top,right,bottom,output};
}
export function bake(skin,item){
  const name=skin+'-'+item,start=performance.now();
  if(!skins.includes(skin)||!variants.includes(item))throw Error(name);
  mkdirSync(dir,{recursive:true});
  const {actions,rows}=performanceFor(skin,item);
  if(study&&actions.death)actions.death.fps=7.5;
  const grid={cellWidth:width/2,cellHeight:height/2,columns:8,rows:rows.length,worldWidth:3.375,worldHeight:2.25,
    footY:.92,crouchHeight:1.26,directions:8,wholeBody:true,actions};
  const pack=new Packing(),cache=new Map();
  const sheet={image:name+'.webp',grid,frames:[],tiles:[],satchelAnchors:[]};
  for(const state of rows){
    for(let direction=0;direction<8;direction++){
      const id=[state.gait,state.step,state.raised||false,state.event,state.stage,direction].join('/');
      if(!cache.has(id)){
        const {frame,anchor,left,top,right,bottom}=raster(state,direction);
        const codes=pack.add(output,left,top,right,bottom);
        cache.set(id,{frame,anchor,codes});
      }
      const {frame,anchor,codes}=cache.get(id);
      sheet.frames.push(frame);
      sheet.tiles.push(codes);
      sheet.satchelAnchors.push(anchor.map(x=>Math.round(x*2)/2));
    }
    if(process.env.BAKE_STATS&&state.step===0)console.log(name,state.gait,state.event,state.stage,pack.tiles.length);
  }
  const info=pack.save(name);
  writeFileSync(dir+name+'.json',JSON.stringify(sheet));
  console.log(name,cache.size,sheet.frames.length,info.count,info.bytes,Math.round(performance.now()-start)+'ms');
}
if(process.argv[1]===fileURLToPath(import.meta.url))bake(...process.argv.slice(2).filter(v=>v!=='--tailored'));
