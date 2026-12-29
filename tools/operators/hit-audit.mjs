// Verify installed WebP alpha, including the base fallback under every
// moving reaction. Run with dwebp on PATH, optionally pass one loadout ID.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {decode,gatherMasks,masks} from './audit.mjs';
import {skins,variants} from './bake.mjs';
import {operatorClips,operatorRow,operatorBaseRow} from '../../engine/simulation/operator-frames.js';
import {operatorShape,operatorPart} from '../../engine/simulation/operator-shapes.js';
import {rows} from '../../engine/simulation/operator-data.js';

const root=fileURLToPath(new URL('../../assets/vintage/roster/',import.meta.url));
const manifest=name=>JSON.parse(readFileSync(root+name+'.json'));
const items=process.argv.length>2?process.argv.slice(2):variants;
const geometry=Buffer.from(rows,'base64'),cache=new Map(),totals={};
const bits=new Uint8Array(65536);
for(let i=1;i<bits.length;i++)bits[i]=bits[i>>1]+(i&1);

// Reuse the projected runs across skins and identical body/grip pairs.
// Each run fits in a word: native pixel index, 9-bit length and head flag.
function project(row,view){
  const id=geometry.readUInt32LE(row*4)*10+view;
  if(cache.has(id))return cache.get(id);
  const shape=operatorShape(row,view);
  if(!shape)return null;
  const runs=[];
  const end=Math.min(384,Math.ceil(shape.right));
  for(let y=Math.max(0,Math.floor(shape.top));y<Math.min(256,shape.bottom);y++){
    let start,prev;
    for(let x=Math.max(0,Math.floor(shape.left));x<=end;x++){
      const part=x===end?undefined:operatorPart(row,view,x+.5,y+.5);
      if(part===prev)continue;
      if(prev)runs.push(((y*384+start)<<10)|((x-start)<<1)|Number(prev==='head'));
      prev=part;
      start=x;
    }
  }
  assert.ok(runs.length);
  const result=new Uint32Array(runs);
  cache.set(id,result);
  return result;
}

function compare(tags,runs,frame,codes){
  const [[,,w,h],left,top,,,offset]=frame;
  const [ox,oy]=offset,stride=Math.ceil((w+ox)/16);
  const bytes=Buffer.from(codes,'base64');
  assert.equal(bytes.length,2*stride*Math.ceil((h+oy)/16));
  let hit=0,empty=0,head=0,emptyHead=0;
  for(const run of runs){
    const pixel=run>>10,length=(run>>1)&511;
    const y=Math.floor(pixel/384)-2*top+oy;
    let x=pixel%384-2*left+ox,covered=0;
    if(y>=oy&&y<h+oy){
      const right=Math.min(x+length,ox+w);
      for(x=Math.max(ox,x);x<right;){
        const tile=bytes.readUInt16LE(2*((y>>4)*stride+(x>>4)));
        const n=Math.min(right-x,16-(x&15));
        covered+=bits[(masks[tile*16+(y&15)]>>>(x&15))&((1<<n)-1)];
        x+=n;
      }
    }
    hit+=length;empty+=length-covered;
    if(run&1){head+=length;emptyHead+=length-covered}
  }
  for(const tag of tags){
    const t=totals[tag]??={views:0,hit:0,empty:0,head:0,emptyHead:0};
    t.views++;t.hit+=hit;t.empty+=empty;t.head+=head;t.emptyHead+=emptyHead;
  }
}

for(const item of items){
  assert.ok(variants.includes(item),item);
  const clips=operatorClips(item),ids=[];
  for(const [name,clip] of Object.entries(clips)){
    for(let i=0;i<clip.count;i++)ids[clip.row+i]=operatorRow(item,name,i);
  }
  for(const skin of skins)for(const view of ['level','top','bottom']){
    const level=view==='level',base=skin+'-'+item;
    const sheet=manifest(base+(level?'':'.'+view));
    assert.deepEqual(sheet.grid.actions,clips);
    const n=level?8:1;
    assert.equal(sheet.frames.length,ids.length*n);
    const count=await decode(root+sheet.image);
    const extra=level&&manifest(base+'.motion');
    const patches=level&&new Set(extra.cells.map(([index])=>index));
    for(let i=0;i<sheet.frames.length;i++){
      const id=ids[Math.floor(i/n)],row=level?operatorBaseRow(id):id;
      const pose=project(row,level?i%8:view==='top'?8:9);
      if(!pose){
        assert.ok(clips.death&&i>=clips.death.row*n);
        continue;
      }
      let codes=sheet.tiles[i];
      if(typeof codes==='number')codes=sheet.tiles[codes];
      if(level)assert.equal(patches.has(i),row!==id);
      const tags=level?['combat',skin,row===id?'level':'fallback']:[view];
      compare(tags,pose,sheet.frames[i],codes);
    }
    if(level){
      gatherMasks(extra.shared,count);
      await decode(root+extra.image,extra.baseCount);
      for(const [index,frame,codes] of extra.cells)
        compare(['level'],project(ids[index>>3],index%8),frame,codes);
    }
  }
  console.error('Checked',item);
}
for(const t of Object.values(totals)){
  t.emptyPercent=+(100*t.empty/t.hit).toFixed(2);
  t.emptyHeadPercent=t.head?+(100*t.emptyHead/t.head).toFixed(2):null;
}
console.table(totals);
