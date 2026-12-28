// Split the outstanding sheets into deterministic, non-overlapping shards.
// A worker only creates pose guides. Rendering or accepting a painting is a
// separate, deliberate operation. Completed sheets survive interruptions.
import {Worker,isMainThread,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {existsSync,readdirSync,mkdirSync,writeFileSync,statfsSync} from 'node:fs';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {jobs,root,skins,variants,elevations,catalog,resolvePose} from './catalog.mjs';
import {prepare} from './sheet.mjs';

function directories(path){
  return new Set(existsSync(path)?readdirSync(path,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name):[]);
}
function planned(options){
  const available=new Map();
  for(const {skin,item,ready} of catalog().items){
    for(const pose of ready){
      const [clip,view,dir,tick]=pose.split('/');
      const {id,index}=resolvePose(skin,item,clip,view,+dir,+tick);
      if(!available.has(id))available.set(id,new Set());
      available.get(id).add(index);
    }
  }
  const sheets=join(root,'sheets'),drafts=directories(join(root,'drafts')),prepared=directories(sheets);
  return Array.from(jobs(options),({id,count})=>{
    const done=available.get(id)?.size||0;
    const status=done===count?'ready':done?'incomplete':drafts.has(id)?'review':
      !prepared.has(id)?'pending':existsSync(join(sheets,id,'paint.png'))?'paint':'guide';
    return {id,count,done,status};
  });
}
export function plan(){
  mkdirSync(root,{recursive:true});
  const queue=planned({});
  const summary={sheets:queue.length,required:0,painted:0,status:{}};
  const lines=['sheet\tfigures\tpainted\tstatus'];
  for(const {id,count,done,status} of queue){
    summary.required+=count;
    summary.painted+=done;
    summary.status[status]=(summary.status[status]||0)+1;
    lines.push([id,count,done,status].join('\t'));
  }
  writeFileSync(join(root,'queue.tsv'),lines.join('\n')+'\n');
  writeFileSync(join(root,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  return summary;
}

export async function batch(args){
  const options=Object.fromEntries(['skin','item','clip','elevation','limit','workers','shard'].map(key=>[key,{type:'string'}]));
  const {values:v}=parseArgs({args,options});
  for(const [key,list] of Object.entries({skin:skins,item:variants,elevation:elevations}))
    if(v[key]!==undefined&&!list.includes(v[key]))throw Error('Unknown '+key+' '+v[key]);
  const [lane,total]=String(v.shard||'1/1').split('/').map(Number);
  const limit=Number(v.limit??16),workers=Number(v.workers??Math.min(4,availableParallelism()));
  if(![lane,total,limit,workers].every(n=>Number.isSafeInteger(n)&&n>0)||lane>total||workers>16||
      (v.shard&&!/^\d+\/\d+$/.test(v.shard)))throw Error('Invalid shard, limit or worker count');
  const queue=planned(v);
  if(!queue.length)throw Error('No matching animation sheets');
  const ids=queue.filter((q,i)=>i%total===lane-1&&q.status==='pending').slice(0,limit).map(q=>q.id);
  mkdirSync(root,{recursive:true});
  console.log('Preparing',ids.length,'sheets on shard',lane,'of',total);
  const work=Array.from({length:Math.min(workers,ids.length)},()=>[]);
  ids.forEach((id,i)=>work[i%work.length].push(id));
  await Promise.all(work.map(workerData=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData});
    worker.once('error',reject);
    worker.once('exit',code=>code?reject(Error('D8 worker stopped with '+code)):resolve());
  })));
  console.log('Prepared',ids.length,'new guide sheets.');
}
if(!isMainThread&&Array.isArray(workerData)){
  for(const id of workerData){
    const fs=statfsSync(root);
    if(fs.bavail*fs.bsize<1024**3)throw Error('Less than 1 GiB free. Resume after making more space.');
    prepare(id);
  }
}else if(process.argv[1]===fileURLToPath(import.meta.url)){
  await batch(process.argv.slice(2));
}
