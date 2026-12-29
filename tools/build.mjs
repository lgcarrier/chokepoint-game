import '../mods.js';
import { isDeepStrictEqual } from 'node:util';
// The public package is a static site. Only the runtime, its assets and the
// official map modules belong in it. Local packages live outside this tree.
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { constants } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { buildNotices } from './credits.mjs';
import { buildOpeningSheets } from './opening-sheets.mjs';
import { worlds } from '../maps/official/worlds.js';
import pkg from '../package.json' with { type: 'json' };

const root=fileURLToPath(new URL('../',import.meta.url));
const dist=join(root,'dist');
const stage=join(root,'.cache','build-'+process.pid);
const registry=JSON.parse(await readFile(join(root,'registry.json'),'utf8'));
const catalog=new Set(registry.map(map=>map.id));
if(catalog.size!==registry.length || catalog.size!==Object.keys(worlds).length)
  throw Error('World definitions and official map catalog must match');
const files=['index.html','chokepoint.html','analytics.js','registry.json','launcher.js','launcher.css','credits.js','credits.css',
  'map-language.js','match-rules.js','mods.js','map-library.js','gameplay-format.js',
  'gameplay-store.js','game-bridge.js','game-bridge.css','crossing.js','crossing.css',
  'maps/official/worlds.js','THIRD_PARTY_NOTICES.md'];
const roots=['assets','engine','vendor','rendering','maps/community','maps/shared'];
// Older operator files stay available to the art tools. Only the VIP still
// references split locomotion. Combat operators share their unarmed bitmap
// with the base manifest, so the old base bitmap is also unused.
const roster=JSON.parse(await readFile(join(root,'assets/vintage/roster.json'),'utf8'));
const retired=new Set([...roster.OPS,...roster.MRC].filter(id=>roster.aliases[id]==='roster/'+id+'-unarmed'));
for(const map of registry) {
  if(!/^[a-z0-9-]+$/.test(map.id)||map.id.startsWith('mod-')||!Object.hasOwn(worlds,map.id))
    throw Error('Invalid official map '+map.id);
  const folder='maps/official/'+map.id;
  if(!map.variants.length||new Set(map.variants.map(v=>v.id)).size!==map.variants.length)
    throw Error('Invalid variants for '+map.id);
  for(const v of map.variants) {
    if(v.url!=='chokepoint.html?map='+map.id+'&variant='+v.id)
      throw Error('Unexpected link '+v.url);
  }
  if (map.package) {
    // Never publish authoring modules or arbitrary neighbouring packages.
    const path=folder+'/'+map.id+'.cpmap';
    const text=await readFile(join(root,path),'utf8');
    const data=ChokepointMods.parse(text);
    if (map.package!=='cpmap/2' || data.format!==map.package || data.id!=='mod-'+map.id ||
        !isDeepStrictEqual(data.world,worlds[map.id]) || !isDeepStrictEqual(map.names,data.names) ||
        !isDeepStrictEqual(data.variants.map(v=>v.id),map.variants.map(v=>v.id)))
      throw Error('Package does not match official catalog: '+path);
    if (map.version!==data.version || map.hash!==await ChokepointMods.digest(text))
      throw Error('Outdated package fingerprint in registry.json for '+map.id);
    files.push(path);
  } else {
    await stat(join(root,folder,'scene.js'));
    roots.push(folder);
  }
}
const allowed=new Set(['.js','.css','.json','.webp','.jpg','.svg','.png','.wav','.ogg','.mp3','.bin','.woff2']);
async function collect(dir) {
  for(const entry of await readdir(join(root,dir),{withFileTypes:true})) {
    if(entry.name.startsWith('.')) continue;
    if((dir === 'engine/sprites' || dir === 'engine/audio') && entry.name.startsWith('inspector-')) continue;
    if(dir.startsWith('assets/vintage/locomotion') && retired.has(entry.name.split(/[-.]/)[0])) continue;
    if(dir==='assets/vintage/roster' && entry.name.endsWith('.webp') && retired.has(entry.name.slice(0,-5))) continue;
    const path=join(dir,entry.name);
    if(entry.isDirectory()) await collect(path);
    else if(entry.isFile() && (allowed.has(extname(path))||['LICENSE','LICENSE.txt'].includes(entry.name))) files.push(path);
    else throw Error('Unexpected runtime resource '+path);
  }
}
for(const folder of roots) await collect(folder);
// Every match needs the base pages. Steep camera angles and moving reactions
// request the remaining files lazily, so a missing pair can escape a boot test.
if(roster.artRevision==='whole-v2') {
  const available=new Set(files);
  for(const skin of [...roster.OPS,...roster.MRC]) {
    const loadouts=[...roster.heldItems[skin],...roster.shieldCompanions[skin].map(id=>'ballistic_shield_'+id)];
    for(const item of loadouts) for(const suffix of ['','.motion','.top','.bottom']) {
      const name=join('assets/vintage/roster',skin+'-'+item+suffix);
      for(const ext of ['.json','.webp']) if(!available.has(name+ext))
        throw Error('Missing operator asset '+name+ext);
    }
  }
}
const digest=createHash('sha256');
try {
  for(const file of files.sort()) {
    const target=join(stage,file);
    await mkdir(dirname(target),{recursive:true});
    await copyFile(join(root,file),target,constants.COPYFILE_FICLONE);
  }
  console.log(await buildOpeningSheets(stage),'opening sprite descriptions packed');
  if (process.argv.includes('--audio-packs')) {
    const {buildAudioPacks} = await import('./audio-packs.mjs');
    const audio = await buildAudioPacks(stage);
    files.push(...audio.files);
    console.log(audio.clips, 'sound clips in', audio.files.length, 'packs ·', audio.gzipBytes, 'gzip bytes');
  }
  for (const file of files) if (/\.(?:js|css|json|html|cpmap)$/.test(file))
    digest.update(file).update(await readFile(join(stage,file)));
  const notices=await buildNotices();
  digest.update('credits-data.js').update(notices);
  const gameBuild=digest.digest('hex').slice(0,20);
  // Both launchers already load this module before the game starts.
  await writeFile(join(stage,'credits-data.js'),notices+
    `export const gameVersion = ${JSON.stringify(pkg.version)}, gameBuild = '${gameBuild}';\n`);
  const start=join(stage,'engine/start.js');
  const source=await readFile(start,'utf8');
  const marker="'chokepoint-"+pkg.version+"'";
  if (!source.includes(marker)) throw Error('Game startup version must match package.json');
  await writeFile(start,source.replace(marker,"'"+gameBuild+"'"));
  await rm(dist,{recursive:true,force:true});
  await rename(stage,dist);
  console.log('Chokepoint',gameBuild,'·',files.length+1,'files ·',catalog.size,'maps ·',
    registry.reduce((n,m)=>n+m.variants.length,0),'missions');
} finally {
  await rm(stage,{recursive:true,force:true});
}
