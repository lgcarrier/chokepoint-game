import test from 'node:test';
import assert from 'node:assert/strict';
import {Packing} from '../tools/operators/bake.mjs';
import {MotionPacking} from '../tools/operators/plus-bake.mjs';

const frame=[[0,0,64,16],0,0,32,8,[0,0]];
const image={width:4096,height:4096};
async function decoder(){
  const original=globalThis.location;
  try{
    globalThis.location=new URL('http://127.0.0.1:8774/?motion=1');
    const {unpack}=await import('../engine/sprites/inspector-operator-plus-assets.js?cpppp');
    return manifest=>unpack({vintageCells:[frame,frame],image},{image},manifest)
      .map(([,cell])=>[[...cell[5].tiles],[...cell[5].over]]);
  }finally{
    if(original===undefined)delete globalThis.location;
    else globalThis.location=original;
  }
}

test('C++++ preserves shared and new tiles beyond 65,535 combined IDs',async()=>{
  const read=await decoder(),base=new Packing();
  // Reserve unused IDs without allocating a full 64 MiB sheet. Each first
  // pixel identifies a distinct 16x16 block for the real deduplication code.
  const src=new Uint32Array(384*16);
  src[0]=1;src[16]=2;src[32]=3;
  assert.equal(base.index(src,0),1);
  base.tiles.length=65534;
  assert.equal(base.index(src,16),65535);
  const motion=new MotionPacking(base,base.tiles.length);
  const cell=i=>[i,frame,motion.add(src,0,0,64,16),[5,6]];
  const first=cell(0);
  // The second frame reuses a supplemental tile and a base tile.
  src[0]=3;src[32]=4;src[48]=2;
  const cells=[first,cell(1)];
  assert.equal(base.tiles.length,65537);
  const refs=motion.finish(cells);
  assert.deepEqual(refs,{baseCount:2,shared:[1,65535]});
  assert.deepEqual(read({...refs,cells}),[
    [[1,65535,0,0],[0,0,1,0]],
    [[0,65535,0,65535],[1,0,2,0]]
  ]);
});

test('Motion decoder handles legacy IDs, empty sharing and invalid references',async()=>{
  const read=await decoder();
  const codes=Buffer.from(new Uint16Array([0,1,2,7]).buffer).toString('base64');
  const cells=[[0,frame,codes,[5,6]]];
  assert.deepEqual(read({baseCount:2,cells}),[[[0,1,2,0],[0,0,0,5]]]);
  assert.deepEqual(read({baseCount:0,shared:[],cells}),[[[0,0,0,0],[0,1,2,7]]]);
  for(const shared of [null,[],[0],[65536],[.5],[-1],[NaN],[1,2],{}])
    assert.throws(()=>read({baseCount:1,shared,cells}),/Invalid C\+ shared tiles/);
});

test('C++++ rejects overflow within the supplemental page itself',()=>{
  const pack=new Packing(),motion=new MotionPacking(pack,0);
  pack.tiles.length=65535;
  const src=new Uint32Array(384*16);src[0]=1;
  assert.throws(()=>motion.index(src,0),/exceeds 16-bit addressing/);
});
