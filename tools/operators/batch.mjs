// Run from the repository root. All assets are staged in output until install.
import {fork,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {availableParallelism} from 'node:os';
import {bake,skins,variants} from './bake.mjs';

if(process.argv[2]==='--cpppp'){
  // The page baker controls its own worker count. Complete each uniform
  // before starting the next so a full build uses the same memory as one.
  const args=process.argv.slice(3);
  for(const arg of args)if(arg!=='--audit'&&!skins.includes(arg)&&!variants.includes(arg))
    throw Error('Unknown filter '+arg);
  const selected=skins.filter(id=>args.includes(id));
  for(const skin of selected.length?selected:skins){
    const flags=['--cpppp','--skin='+skin,...variants.filter(id=>args.includes(id))];
    function run(script){
      execFileSync(process.execPath,[fileURLToPath(new URL(script,import.meta.url)),...flags],{stdio:'inherit'});
    }
    if(!args.includes('--audit'))run('plus-bake.mjs');
    run('plus-audit.mjs');
  }
}else if(process.argv[2]==='--worker' && process.send) {
  process.on('message',([skin,item])=>{
    try{bake(skin,item);process.send({ok:true});}
    catch(error){process.send({error:String(error.stack)});}
  });
}else{
  const args=process.argv.slice(2).filter(v=>v!=='--tailored');
  for(const arg of args)if(!skins.includes(arg)&&!variants.includes(arg))throw Error('Unknown filter '+arg);
  function selected(list) {
    const requested=list.filter(id=>args.includes(id));
    return requested.length?requested:list;
  }
  const jobs=selected(skins).flatMap(skin=>selected(variants).map(item=>[skin,item]));
  const concurrency=Number(process.env.JOBS||Math.min(7,Math.max(1,availableParallelism()-2)));
  if(!Number.isInteger(concurrency)||concurrency<1)throw Error('JOBS must be a positive integer');
  const workers=Math.min(concurrency,jobs.length);
  console.log('Staging',jobs.length,'sheets using',workers,'workers');
  for(let i=0;i<workers;i++){
    // Isolate simultaneous encoder pipes and retain the texture cache for
    // successive items on the same worker.
    const worker=fork(new URL(import.meta.url),['--worker',...process.argv.slice(2).filter(v=>v==='--tailored')]);
    let active;
    function next(result){
      if(result?.error){console.error(result.error);process.exitCode=1;}
      active=jobs.shift();
      if(active)worker.send(active);
      else worker.disconnect();
    }
    worker.on('exit',(code,signal)=>{
      if(active||code!==0){
        console.error('Worker exited',code,signal,active);
        process.exitCode=1;
      }
    });
    worker.on('message',next);
    next();
  }
}
