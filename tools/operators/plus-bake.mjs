// node tools/operators/plus-bake.mjs [--cpp|--cppp|--cpppp] [--skin=gi_7] [item ...]
// The C+ family of trials stays separate from installed and C comparison art.
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {availableParallelism} from 'node:os';
import {fork} from 'node:child_process';
import {performanceFor} from './clips.mjs';
import {Packing,raster,skins,variants} from './bake.mjs';
import {plusArt,cppArt} from './plus-art.mjs';
import {poleRaster} from './plus-poles.mjs';

export function pilotArgs(args=process.argv.slice(2)){
  const {values:{skin,...studies},positionals}=parseArgs({args,allowPositionals:true,
    options:{cpp:{type:'boolean'},cppp:{type:'boolean'},cpppp:{type:'boolean'},skin:{type:'string',default:'cold_front'}}});
  const versions=Object.keys(studies);
  if(versions.length>1)throw Error('Choose one of --cpp, --cppp or --cpppp');
  const variant=versions[0]??'plus';
  if(!skins.includes(skin)||(variant!=='cpppp'&&skin!=='cold_front'&&(skin!=='gi_7'||variant==='plus')))
    throw Error('Unavailable '+variant+' skin '+skin);
  for(const item of positionals)if(!variants.includes(item))throw Error('Unknown variant '+item);
  const root=fileURLToPath(new URL('../../output/whole-operators/'+variant+'/',import.meta.url));
  return {skin,variant,root,items:[...new Set(positionals)]};
}
let skin,dir,art,compact;
const poles=['top','bottom'];
const write=(name,sheet)=>writeFileSync(dir+name+'.json',JSON.stringify(sheet));
function poseKey(state,dir){
  return [state.gait,state.step,state.raised||false,state.event,state.stage,dir].join('/');
}
function deferred(state){
  return (state.event==='hit'||state.event==='reload')&&state.gait!=='idle'&&state.gait!=='crouch';
}

// One lookup per shared tile lets the supplemental page address only the
// subset of the base that it uses. Keep a single deduplication table, but
// never narrow the combined (potentially >65535) IDs to a Uint16.
export class MotionPacking extends Packing {
  constructor(pack,baseCount){
    super();
    this.pack=pack;
    this.baseCount=baseCount;
    this.shared=new Map();
  }
  index(src,offset){
    const id=this.pack.index(src,offset);
    if(!id)return 0;
    const n=id-this.baseCount;
    // While painting, new IDs count up from 1, shared IDs down from 65535.
    if(n<=0&&!this.shared.has(id))this.shared.set(id,this.shared.size+1);
    if(this.shared.size+this.pack.tiles.length-this.baseCount>65535)
      throw Error('Motion page exceeds 16-bit addressing');
    return n>0?n:65536-this.shared.get(id);
  }
  finish(cells){
    const shared=[...this.shared.keys()];
    // File order is the same as earlier pages: base references followed by
    // supplemental references. Only the base references need a translation.
    for(const cell of cells){
      const codes=Buffer.from(cell[2],'base64');
      for(let i=0;i<codes.length;i+=2){
        const id=codes.readUInt16LE(i);
        if(id)codes.writeUInt16LE(id>65535-shared.length?65536-id:shared.length+id,i);
      }
      cell[2]=codes.toString('base64');
    }
    return {baseCount:shared.length,shared};
  }
}

// The projected crown can extend one native pixel above a painted hairline.
// Keep the satchel attached to the visible crop after rounding to the grid.
export function crownAnchor(frame,anchor){
  const [x,y]=anchor.map(n=>Math.round(n*2)/2);
  return [x,Math.max(frame[2],y)];
}

function page(baseName,{actions,rows},pole){
  const columns=pole?1:8,name=pole?baseName+'.'+pole:baseName;
  const grid={cellWidth:192,cellHeight:128,columns,rows:rows.length,worldWidth:3.375,worldHeight:2.25,
    footY:.92,crouchHeight:1.26,directions:columns,wholeBody:true,actions};
  const pack=new Packing(),cache=new Map(),later=[];
  const sheet={image:name+'.webp',grid,frames:[],tiles:[],satchelAnchors:[]};
  function paint(state,direction,writer=pack){
    const {frame,anchor,left,top,right,bottom,output}=pole?poleRaster(state,pole,art):raster(state,direction,art);
    const codes=writer.add(output,left,top,right,bottom);
    if(writer===pack&&pack.tiles.length>65535)throw Error(name+' exceeds 16-bit addressing at '+poseKey(state,direction));
    const rounded=compact&&!pole&&state.event!=='death'?crownAnchor(frame,anchor):anchor.map(n=>Math.round(n*2)/2);
    return [frame,codes,rounded];
  }
  for(const state of rows){
    for(let direction=0;direction<columns;direction++){
      const index=sheet.tiles.length;
      let current=state;
      if(!pole&&deferred(state)){
        // A cold cache can still show the exact weapon, action stage and
        // stance. The jump or stride resumes at its live tick once decoded.
        later.push([index,state,direction]);
        current={...state,gait:state.gait.startsWith('crouch')?'crouch':'idle',step:0};
      }
      const key=poseKey(current,direction),first=cache.get(key);
      if(first===undefined){
        const [frame,codes,anchor]=paint(current,direction);
        sheet.frames.push(frame);
        sheet.tiles.push(codes);
        sheet.satchelAnchors.push(anchor);
        cache.set(key,index);
      }else{
        sheet.frames.push(sheet.frames[first]);
        sheet.tiles.push(first);
        sheet.satchelAnchors.push(sheet.satchelAnchors[first]);
      }
    }
  }
  const info=pack.save(name,dir);
  if(!pole)grid.poles=poles;
  if(later.length){
    // Shared cloth and other unchanged pixels stay on the base image.
    const motion=name+'.motion',baseCount=info.count;
    const writer=compact?new MotionPacking(pack,baseCount):pack;
    const cells=later.map(([index,state,direction])=>[index,...paint(state,direction,writer)]);
    const refs=compact?writer.finish(cells):{baseCount};
    const extra=pack.save(motion,dir,baseCount);
    write(motion,{image:motion+'.webp',...refs,cells});
    grid.supplement=motion+'.json';
    info.extra=extra.count;
  }
  write(name,sheet);
  return info;
}
function bake(item){
  const start=performance.now(),name=skin+'-'+item;
  const perf=performanceFor(skin,item);
  if(perf.actions.death)perf.actions.death.fps=7.5;
  const [top,bottom]=poles.map(pole=>page(name,perf,pole));
  const level=page(name,perf);
  console.log(name,perf.rows.length*10,'cells',level.count,'base',level.extra,'motion',
    top.count+bottom.count,'vertical',Math.round(performance.now()-start)+'ms');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const options=pilotArgs();
  skin=options.skin;
  dir=options.root+'roster/';
  const {variant,items}=options;
  compact=variant==='cpppp';
  const flags=['--skin='+skin];
  if(variant!=='plus')flags.push('--'+variant);
  const jobs=items.length?items:[...variants];
  const limit=Number(process.env.JOBS||Math.min(6,Math.max(1,availableParallelism()-2)));
  if(!Number.isInteger(limit)||limit<1)throw Error('JOBS must be a positive integer');
  mkdirSync(dir,{recursive:true});
  async function worker(){
    while(jobs.length){
      const item=jobs.shift();
      // Give each cwebp pipe a separate process. Concurrent spawnSync
      // encodes in worker threads can inherit each other's stdin handles.
      await new Promise((resolve,reject)=>{
        const child=fork(new URL(import.meta.url),[...flags,item]);
        child.once('error',reject);
        child.once('exit',code=>code===0?resolve():reject(Error('Worker failed '+item)));
      }).catch(error=>{console.error(error);process.exitCode=1;});
    }
  }
  if(jobs.length===1){
    art=variant==='plus'?plusArt:variant==='cpp'&&skin==='cold_front'?cppArt:
      variant==='cpppp'?(await import('./motion-art.mjs')).motionArt(skin):
      (await import('./anatomy.mjs')).anatomyArt(skin,variant);
    bake(jobs[0]);
  }else await Promise.all(Array.from({length:Math.min(limit,jobs.length)},worker));
}
