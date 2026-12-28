// Generate one compact contact sheet per operator + loadout. Show every tick
// of every clip, including recoveries, so stage/stride errors are visible.
import {Worker,isMainThread,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {existsSync,mkdirSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {performance as plan,root,skins,variants} from './catalog.mjs';
import {guide} from './guide.mjs';
const folder=join(root,'proof');
const w=192,h=128,cols=16;
function sheet({skin,item}){
  const {key,aliases}=plan(skin,item);
  const width=cols*w,height=h*Math.ceil(aliases.length/cols);
  const pixels=Buffer.alloc(width*height*4);
  const cache=new Map();
  aliases.forEach((pose,i)=>{
    if(!cache.has(pose)){
      const {data}=guide({state:pose.state,dir:1,elevation:'level'},.5);
      cache.set(pose,data);
    }
    const frame=cache.get(pose);
    const origin=Math.floor(i/cols)*h*width+i%cols*w;
    for(let y=0;y<h;y++)frame.copy(pixels,(origin+y*width)*4,y*w*4,(y+1)*w*4);
  });
  const header=Buffer.from('P7\nWIDTH '+width+'\nHEIGHT '+height+'\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n');
  const target=join(folder,key+'.webp');
  // Concurrent child processes can inherit another thread's open stdin
  // pipe. Pass a worker-local PAM file so no encoder waits for a stray EOF.
  const path=target+'.'+process.pid+'.pam';
  writeFileSync(path,Buffer.concat([header,pixels]),{flag:'wx'});
  try{
    execFileSync('cwebp',['-quiet','-q','93','-m','1','-o',target+'.tmp','--',path],{timeout:30000,stdio:'ignore'});
    renameSync(target+'.tmp',target);
  }finally{unlinkSync(path);}
}
if(!isMainThread&&workerData?.proof){
  for(const pair of workerData.proof)sheet(pair);
}else if(process.argv[1]===fileURLToPath(import.meta.url)){
  mkdirSync(folder,{recursive:true});
  const entries=skins.flatMap(skin=>variants.map(item=>({skin,item})));
  const todo=entries.filter(({skin,item})=>!process.argv.includes('--resume')||!existsSync(join(folder,skin+'-'+item+'.webp')));
  const threads=Math.min(availableParallelism(),6);
  console.log('Baking',todo.length,'front-left motion sheets with',threads,'workers');
  await Promise.all(Array.from({length:threads},(_,n)=>new Promise((resolve,reject)=>{
    const proof=todo.filter((_,i)=>i%threads===n);
    const worker=new Worker(new URL(import.meta.url),{workerData:{proof}});
    worker.on('error',reject);
    worker.on('exit',code=>code?reject(Error('Motion sheet worker '+code)):resolve());
  })));
  const rows=entries.reduce((n,{skin,item})=>n+plan(skin,item).aliases.length,0);
  const result={loadouts:entries.length,rows,elevation:'level',dir:1,w,h,cols};
  writeFileSync(join(folder,'index.json'),JSON.stringify(result,null,2)+'\n');
  console.log(result);
}
