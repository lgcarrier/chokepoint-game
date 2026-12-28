import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { File } from 'node:buffer';
import { createHash } from 'node:crypto';
import '../mods.js';
import '../gameplay-format.js';

const raw = readFileSync(new URL('../examples/industrial.cpmap',import.meta.url),'utf8');
const data = ChokepointMods.parse(raw);
const map = {id:'loading-yard',package:'cpmap/2',version:data.version,
  hash:createHash('sha256').update(raw).digest('hex'),image:'cover.jpg',legacyBuild:'previous'};

test('V2 previews reuse a catalog cover only for byte-identical packages',async()=>{
  const mod = await ChokepointMods.preview(new File([raw],'industrial.cpmap'));
  assert.equal(mod.id,'mod-loading-yard');
  assert.equal(mod.hash,map.hash);
  assert.match(mod.image,/^data:image\/svg\+xml/);
  ChokepointMods.applyPresentation(mod,[map]);
  assert.equal(mod.image,map.image);
  assert.equal(mod.variants[0].presentation,map.id);
  const edited = await ChokepointMods.preview(new File([raw+' '],'changed.cpmap'));
  ChokepointMods.applyPresentation(edited,[map]);
  assert.ok(edited.image.startsWith('data:image/svg+xml'));
  assert.equal(edited.variants[0].presentation,undefined);
  assert.equal(mod.variants[0].url,'chokepoint.html?map=mod-loading-yard&variant=defusal');
});

test('V2 rejects malformed, over-budget and non-declarative data before import',()=>{
  for (const mutate of [
    m=>m.format='cpmap/3', m=>m.id='loading-yard', m=>m.version='x',m=>m.author='<b>text</b>',
    m=>m.names.fr='https://invalid', m=>m.kit='../scene.js',m=>m.seed=-1,
    m=>m.world.bounds[0]=-400, m=>m.world.shadow[2]=[99,99,99],
    m=>m.brushes[0].material='constructor', m=>m.brushes[0].castShadow=1,
    m=>m.brushes[0].max[1]=-.6, m=>m.brushes[1].min[0]=-301,
    m=>m.brushes=Array(257).fill(m.brushes[1]), m=>m.brushes=Array(24).fill(m.brushes[0]),
    m=>m.sourceBrushes=[{...m.brushes[0],script:'a'}], m=>m.environment.tune.extra=1,
    m=>m.environment.sky.fragment='main', m=>m.environment.tune.bloom=400,
    m=>m.audio.emitters[0].url='x',m=>m.audio.emitters[0].synth='../clip',
    m=>m.audio.emitters[1].gain=2, m=>m.audio.emitters.push(m.audio.emitters[0]),
    m=>m.audio.floorOverrides[0].surface='missing',m=>m.shots.mid[2]='x',
    m=>m.shots.mid=m.shots.mid.slice(0,3).concat(m.shots.mid.slice(0,3)),
    m=>m.vantage.roof=null, m=>m.zones[0].name='<img>', m=>m.spawns.OPS.pop(),
    m=>m.spawns.MRC[2]=m.spawns.MRC[1],m=>m.buyZones.MRC=m.buyZones.OPS,
    m=>m.variants[0].id='hostage', m=>m.variants[0].sites.A.posts.reverse(),
    m=>m.variants[0].sites.A=m.variants[0].sites.B, m=>m.variants[0].sites.B.posts[1][1]=5,
    m=>m.brushes.push({...m.brushes[0],min:[-18,0,10],max:[18,4,11]})
  ]) {
    const map=structuredClone(data);
    mutate(map);
    assert.throws(()=>ChokepointMods.parse(JSON.stringify(map)),String(mutate));
  }
  assert.throws(()=>ChokepointMods.parse(raw.padEnd(512*1024+1)),/512 KiB/);
  assert.throws(()=>ChokepointMods.parse('{"__proto__":{},'+raw.slice(1)));
  assert.equal(ChokepointMods.parse(raw.padEnd(65537)).format,'cpmap/2');
});

test('The same reader accepts V2 maps with alternate geometry and no audio',()=>{
  const map=structuredClone(data);
  map.id='mod-warehouse';
  map.audio={emitters:[],floorOverrides:[]};
  map.sourceBrushes=map.brushes.filter(b=>b.material!=='steelCrate');
  assert.deepEqual(ChokepointMods.parse(JSON.stringify(map)),map);
});

test('Replays require the correct identity, content and version or the verified original build',()=>{
  const matches=meta=>CPGameplayFormat.sameMap(map,{map:map.id,...meta});
  assert.ok(matches({mapHash:map.hash,mapVersion:map.version}));
  assert.ok(matches({build:map.legacyBuild}));
  assert.ok(!matches({map:data.id,mapHash:map.hash,mapVersion:map.version}));
  assert.ok(!matches({build:'different'}));
  assert.ok(!matches({build:map.legacyBuild,mapHash:'changed',mapVersion:map.version}));
  assert.ok(!matches({mapHash:map.hash,mapVersion:'2.0.0'}));
  assert.ok(!CPGameplayFormat.sameMap({...map,mod:true},{map:map.id,build:map.legacyBuild}));
});
