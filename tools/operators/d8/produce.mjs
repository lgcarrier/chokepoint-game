// All output is local, outside the game assets and production build.
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,renameSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {root,job,paintingPath} from './catalog.mjs';
import {contact,prepare,fingerprint,reference} from './sheet.mjs';
import {batch,plan} from './batch.mjs';
import {register} from './register.mjs';
import {loadPNG,savePNG} from '../studio.mjs';

const json=path=>JSON.parse(readFileSync(path,'utf8'));
const digest=path=>fingerprint(readFileSync(path));
const hashFrames=(folder,cells)=>cells.map((_,i)=>
  ['frames','detail'].map(name=>digest(join(folder,name,i+'.png'))));
function inputs(id){
  const spec=job(id);
  const dir=join(root,'sheets',id);
  const source=join(dir,'paint.png');
  const meta=join(dir,'manifest.json');
  const manifest=json(meta);
  const refs=[reference(spec.skin,'costume')];
  if(spec.item!=='unarmed')refs.push(reference(spec.skin,spec.item));
  if(manifest.original)refs.push(reference(spec.skin,'original'));
  if(manifest.id!==id||spec.cells.length!==manifest.cells.length||
    manifest.refs.length!==refs.length||refs.some((f,i)=>digest(f)!==manifest.refs[i].sha256)||
    digest(join(dir,'guide.png'))!==manifest.guide)throw Error('Guide or reference mismatch for '+id);
  spec.cells.forEach(({skin,item,clip,elevation,dir,tick,state},i)=>{
    const saved=manifest.cells[i];
    if(saved.tick!==tick||saved.dir!==dir||JSON.stringify(saved.state)!==JSON.stringify(state))
      throw Error('Stale motion data for '+id);
    if(paintingPath(skin,item,clip,elevation,dir,tick))throw Error('Already in the preview '+id);
  });
  const paint=digest(source);
  if(paint===manifest.guide||manifest.refs.some(r=>r.sha256===paint))throw Error('Expected an original full-body repaint');
  return {source,manifest,paint,metadata:digest(meta)};
}
export function ingest(id){
  const {source,manifest,paint,metadata}=inputs(id);
  const drafts=join(root,'drafts');
  mkdirSync(drafts,{recursive:true});
  const target=join(drafts,id);
  if(existsSync(target)){
    const previous=json(join(target,'manifest.json'));
    if(previous.paint===paint&&previous.metadata===metadata)return target;
    throw Error('Preserve the previous draft under another name before registering a revision of '+id);
  }
  const originals=register(loadPNG(source),manifest.cells,manifest);
  const staging=mkdtempSync(join(drafts,'.register-'));
  for(const size of ['frames','detail'])mkdirSync(join(staging,size));
  const results=originals.map(({frame,detail,...stats},i)=>{
    savePNG(join(staging,'frames',i+'.png'),frame);
    savePNG(join(staging,'detail',i+'.png'),detail);
    return stats;
  });
  const images=originals.map(({frame,bounds})=>({...frame,bounds}));
  savePNG(join(staging,'review.png'),contact(images,manifest,230));
  writeFileSync(join(staging,'manifest.json'),JSON.stringify({...manifest,paint,metadata,results,
    hashes:hashFrames(staging,manifest.cells)},null,2)+'\n');
  renameSync(staging,target);
  return target;
}
export function preview(id){
  // Never let a partial pair, a changed source or unreviewed new output
  // replace a valid painting. Publish an intact directory in one rename.
  const {paint,metadata}=inputs(id);
  const from=join(root,'drafts',id),to=join(root,'approved',id);
  const draft=json(join(from,'manifest.json'));
  if(draft.id!==id||draft.paint!==paint||draft.metadata!==metadata||
    JSON.stringify(hashFrames(from,draft.cells))!==JSON.stringify(draft.hashes))
    throw Error('Draft changed since registration. Review a fresh registration for '+id);
  mkdirSync(join(root,'approved'),{recursive:true});
  renameSync(from,to);
  return to;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [action,...ids]=process.argv.slice(2);
  if(action==='plan')console.log(plan());
  else if(action==='batch')await batch(ids);
  else if(action==='ingest'&&ids.length===1&&ids[0]==='--incoming'){
    const sheets=join(root,'sheets');
    for(const id of readdirSync(sheets)){
      if(!existsSync(join(sheets,id,'paint.png'))||existsSync(join(root,'approved',id)))continue;
      try{console.log(ingest(id));}
      catch(error){console.error(id,error.message);process.exitCode=1;}
    }
  }else if(['prepare','ingest','preview'].includes(action)&&ids.length){
    for(const id of ids)console.log(({prepare,ingest,preview})[action](id));
  }else throw Error('Use plan, prepare <sheet>, batch [filters], ingest <sheet|--incoming>, or preview <reviewed sheet>');
}
