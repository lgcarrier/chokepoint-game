// Pack only reviewed, registered PNG pairs, their new source sheets and the
// reference art they use. Include a relative index for other art tools.
import {join,relative} from 'node:path';
import {readFileSync,writeFileSync,readdirSync,renameSync,statSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {base,root,catalog,paintingPath,resolvePose} from './catalog.mjs';
import {fingerprint,reference} from './sheet.mjs';

const data=catalog(),included=new Set(),art=new Map();
function add(path){
  const file=relative(base,path);
  if(!file||file.startsWith('..')||file.includes('\n'))throw Error('Invalid path for D8 art pack');
  included.add(file);
  return file;
}
function addArt(row,pose){
  const [clip,elevation,d,t]=pose.split('/');
  const args=[row.skin,row.item,clip,elevation,+d,+t];
  const frame=paintingPath(...args,false),detail=paintingPath(...args,true);
  if(!art.has(frame)){
    const {skin,item,clip,tick,dir,state,id,index}=resolvePose(...args);
    const low=readFileSync(frame),high=readFileSync(detail);
    for(const [image,scale] of [[low,1],[high,2]]){
      if(image.readUInt32BE(16)!==384*scale||image.readUInt32BE(20)!==256*scale)
        throw Error('Wrong PNG size in '+id);
    }
    art.set(frame,{skin,item,clip,elevation,dir,tick,state,id,index,zoom:row.zoom?.[pose]||1,
      frame:add(frame),detail:add(detail),hashes:[fingerprint(low),fingerprint(high)],uses:[]});
  }
  art.get(frame).uses.push(pose);
}
for(const row of data.items){
  if(!row.painted)continue;
  add(reference(row.skin,'costume'));
  if(existsSync(reference(row.skin,'original')))add(reference(row.skin,'original'));
  add(reference(row.skin,row.item));
  for(const key of row.ready)addArt(row,key);
}
if(!art.size||art.size!==data.painted)throw Error('No complete roster export available');
for(const {id,index,hashes} of art.values()){
  const folder=join(root,'approved',id);
  if(!included.has(relative(base,join(folder,'detail',index+'.png'))))continue;
  const manifest=JSON.parse(readFileSync(join(folder,'manifest.json')));
  if(hashes.some((h,i)=>h!==manifest.hashes[index][i]))throw Error('Changed painting in '+id);
  if(index!==0)continue;
  add(join(folder,'manifest.json'));
  add(join(folder,'review.png'));
  const dir=join(root,'sheets',id);
  if(fingerprint(readFileSync(join(dir,'paint.png')))!==manifest.paint)throw Error('Changed source in '+id);
  for(const name of readdirSync(dir))if(/^(guide\.png|paint\.(txt|png)|prompt\.txt|manifest\.json)$/.test(name))
    add(join(dir,name));
}
const index=join(root,'paintings.json');
writeFileSync(index,JSON.stringify({width:384,height:256,detailScale:2,worldWidth:3.375,worldHeight:2.25,
  footY:.92,anchor:[192,128],angles:data.elevations,paintings:[...art.values()]},null,2)+'\n');
add(index);
const target=join(root,'d8-paintings.zip'),temp=join(root,'.d8-'+process.pid+'.zip');
execFileSync('zip',['-q','-1',temp,'-@'],{cwd:base,input:[...included].sort().join('\n')+'\n'});
execFileSync('unzip',['-tq',temp]);
renameSync(temp,target);
console.log(art.size,'registered pairs,',Math.round(statSync(target).size/1048576),'MiB',target);
