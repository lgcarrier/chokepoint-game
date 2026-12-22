import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { File } from 'node:buffer';
import { createHash } from 'node:crypto';
import '../mods.js';
import { createScene, solids } from '../maps/community/scene.js';

const mods = globalThis.ChokepointMods;
const raw = readFileSync(new URL('../examples/kiln-gardens.cpmap', import.meta.url),'utf8');
const source = mods.parse(raw);
const schema = JSON.parse(readFileSync(new URL('../docs/mods.schema.json',import.meta.url),'utf8'));
assert.deepEqual(schema.required.slice().sort(),Object.keys(source).sort());
assert.equal(schema.properties.format.const,mods.format);
assert.deepEqual(schema.properties.blocks.items.properties.material.enum,mods.materials);
const copy = () => JSON.parse(raw);
const modified = run => {
  const data=copy();
  run(data);
  return JSON.stringify(data);
};
const preview = await mods.preview(new File([raw],'original.cpmap'));
assert.equal(preview.id,source.id);
assert.equal(preview.hash,createHash('sha256').update(raw).digest('hex'));
assert.match(preview.image,/^data:image\/svg\+xml/);
assert.equal(preview.variants.length,2);
assert.equal(preview.description.fr,source.description.fr);
assert.equal(mods.parse(modified(d=>d.description='Courtyard')).description,'Courtyard');
for (const v of preview.variants)
  assert.equal(v.url,'chokepoint.html?map='+source.id+'&variant='+v.id);

await assert.rejects(mods.preview(new File([raw],'original.zip')));
await assert.rejects(mods.preview(new File([new Uint8Array([255])],'garbled.cpmap')));
await assert.rejects(mods.preview(new File([raw.padEnd(65537)],'large.cpmap')));
assert.throws(()=>mods.parse('[]'));
assert.throws(()=>mods.parse('bad json'));
assert.throws(()=>mods.parse('{"__proto__":{},'+raw.slice(1)));
for (const change of [
  d=>d.id='furnace', d=>d.id='mod-../other', d=>d.id='mod-x?y=1',
  d=>d.format='cpmap/2', d=>d.script='launch()', d=>d.shader='shader',
  d=>d.texture='https://invalid.example/', d=>d.names.en='<img>',
  d=>delete d.description.fr, d=>d.description.en='x'.repeat(181),
  d=>d.author='ftp://example', d=>d.author='a'.repeat(61),
  d=>d.names.fr='a\n⍰', d=>d.version='1.x.0',
  d=>d.variants.push(d.variants[0]), d=>d.variants[1].id='defusal',
  d=>d.variants[0].id='custom', d=>d.variants[0].main='mod.js',
  d=>d.size[0]=100, d=>d.size[0]=.5, d=>d.blocks=Array(193).fill(d.blocks[0]),
  d=>d.blocks=Array(40).fill({area:[-30,0,30,.25],height:2,material:'stone'}),
  d=>d.blocks[0].height=13, d=>d.blocks[0].height=null, d=>d.blocks[0].area=[0,0,3,80],
  d=>d.blocks[0].area=[1,1,1,4], d=>d.blocks[0].material='constructor',
  d=>d.blocks[0].area=[-30,-26,30,26], d=>d.spawns.OPS.pop(),
  d=>d.spawns.OPS[0]=[0,0], d=>d.spawns.OPS[1]=d.spawns.OPS[0],
  d=>d.spawns.MRC[0]=[0,25.1], d=>d.buyZones.MRC[1]=-23,
  d=>d.variants[1].hostages.pop(), d=>d.variants[1].hostages.push([0,0]),
  d=>d.variants[1].rescue=[-18,10,18,15], d=>d.variants[1].hostages[0]=[0,-21],
  d=>d.variants[0].sites.A=d.variants[0].sites.B,
  d=>d.variants[0].sites.A=[-6,20,6,25], d=>d.variants[0].sites.B=[-1,-2,2,1],
  d=>d.blocks.push({area:[-30,-17,30,-16],height:3,material:'stone'})
]) assert.throws(()=>mods.parse(modified(change)),String(change));
assert.throws(()=>mods.validate({...copy(),blocks:[{area:[-1,-1,2,1],height:Infinity,material:'zinc'}]}));

const boxes=solids(source);
assert.equal(boxes.length,source.blocks.length+5);
assert.equal(boxes[0].max[1],0);
assert(boxes.every(b=>b.surface && b.min.every((n,i)=>Number.isFinite(n) && n<b.max[i])));
const game = {level:{crates:[]}};
const api = {
  createDefusalLocations:()=>({floor:(x,y,z)=>({x,y,z}),staging:p=>[p]}),
  installDefusalRounds:(G,config,name,createMap)=>createMap(G),
  installMatchRounds:(G,config,options)=>options.createMap(G)
};
for (const variant of source.variants) {
  // A package may contain a single variant.
  const data = mods.parse(modified(d=>d.variants=[variant]));
  const scene = createScene(api,data,variant.id);
  assert.deepEqual(scene.bounds,[-32,32,-28,28]);
  const map=scene.installRounds(game,{});
  for (const t of ['OPS','MRC']) {
    assert.equal(map.spawns[t].length,5);
    assert(map.spawns[t].every(p=>Number.isFinite(p.yaw)));
  }
  if (variant.id==='defusal') {
    assert.deepEqual(map.siteGoals.A,{x:-17,y:0,z:-8});
    assert.deepEqual(map.siteGoals.B,{x:17,y:0,z:-8});
  } else {
    assert.equal(map.hostages.length,4);
    assert.deepEqual(map.rescueGoal,{x:0,y:0,z:-22.5});
  }
}
assert.throws(()=>createScene(api,source,'unknown'));
console.log('Map package validation and objective conversion passed');
