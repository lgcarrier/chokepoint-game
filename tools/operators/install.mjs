// Promote only complete, audited C++++ sheets. An empty selection means the
// entire combat roster. Hostages, VIPs, civilians and first-person art stay put.
import {copyFileSync,constants,existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {skins,items,companions,variants} from './bake.mjs';

const base=fileURLToPath(new URL('../../assets/vintage/',import.meta.url));
const output=fileURLToPath(new URL('../../output/whole-operators/',import.meta.url));
const source=output+'cpppp/';
const revision='whole-v2';
const roster=JSON.parse(readFileSync(base+'roster.json'));
if(![undefined,'whole-v1',revision].includes(roster.artRevision))throw Error('Unexpected installed roster revision');
const backup=output+(roster.artRevision??'original')+'/';
const {values,positionals}=parseArgs({allowPositionals:true,options:{check:{type:'boolean'}}});
const requested=new Set(positionals);
const names=skins.flatMap(skin=>variants.map(id=>skin+'-'+id));
for(const name of requested)if(!names.includes(name))throw Error('Unknown operator sheet '+name);
if(!values.check&&requested.size&&roster.artRevision!==revision)throw Error('Install the whole revision before making partial updates');

const files=[];
let bytes=0,views=0;
for(const skin of skins){
  const keys=names.filter(key=>key.startsWith(skin+'-')&&(!requested.size||requested.has(key)));
  if(!keys.length)continue;
  const audit=source+'audit'+(skin==='cold_front'?'':'-'+skin);
  // A targeted audit may cover a different weapon. Match the exact pair of
  // files on disk against a clean report, including both vertical views.
  const verified=new Map();
  for(const suffix of requested.size?['','-subset']:['']){
    const path=audit+suffix+'.json';
    if(!existsSync(path))continue;
    const report=JSON.parse(readFileSync(path));
    if(report.variant!=='cpppp'||report.skin!==skin||report.findings.length)continue;
    for(const {name,sha256} of report.pages){
      if(!verified.has(name))verified.set(name,new Set());
      verified.get(name).add(sha256);
    }
  }
  for(const key of keys){
    for(const ext of ['.motion','.top','.bottom','']){
      const page=key+ext;
      const manifest=readFileSync(source+'roster/'+page+'.json');
      const webp=readFileSync(source+'roster/'+page+'.webp');
      const digest=createHash('sha256').update(manifest).update(webp).digest('hex');
      if(!verified.get(page)?.has(digest))throw Error('Missing, failed or stale audit for '+page);
      if(ext!=='.motion')views+=JSON.parse(manifest).frames.length;
      bytes+=manifest.length+webp.length;
      files.push([page+'.webp',page+'.webp'],[page+'.json',page+'.json']);
    }
    if(key===skin+'-unarmed')files.push([key+'.json',skin+'.json']);
  }
}
console.log('Verified',requested.size||names.length,'loadouts,',views,'views,',(bytes/2**20).toFixed(1),'MiB');
if(values.check)process.exit(0);

function archive(name){
  if(existsSync(base+name)&&!existsSync(backup+name))
    copyFileSync(base+name,backup+name,constants.COPYFILE_FICLONE|constants.COPYFILE_EXCL);
}
mkdirSync(backup+'roster',{recursive:true});
mkdirSync(backup+'ui',{recursive:true});
archive('roster.json');
archive('ui/operator-lineup.png');
for(const [,name] of files)archive('roster/'+name);
// Finish the copies before replacing any of the active files. The roster
// switches revision only after every referenced page is available.
for(const [src,name] of files)
  copyFileSync(source+'roster/'+src,base+'roster/.'+name+'.next',constants.COPYFILE_FICLONE);
for(const [,name] of files)renameSync(base+'roster/.'+name+'.next',base+'roster/'+name);
if(!requested.size){
  roster.artRevision=revision;
  roster.shieldCompanions={};
  for(const skin of skins){
    roster.aliases[skin]='roster/'+skin+'-unarmed';
    roster.heldItems[skin]=items;
    roster.shieldCompanions[skin]=companions;
  }
  writeFileSync(base+'roster.json.next',JSON.stringify(roster,null,2)+'\n');
  renameSync(base+'roster.json.next',base+'roster.json');
}
console.log('Installed',revision,'with previous files retained under',backup);
