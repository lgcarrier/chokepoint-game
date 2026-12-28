import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
import bundle from '../node_modules/playwright-core/lib/utilsBundle.js';
import {register} from '../tools/operators/d8/register.mjs';

const magenta=[255,0,255,255],ink=[91,70,51,255];
const single={cols:1,rows:1};
function rect(img,[l,t,r,b],color=ink) {
  for(let y=t;y<b;y++)for(let x=l;x<r;x++)img.data.set(color,(y*img.width+x)*4);
  return img;
}
function blank(width,height,bg=[0,0,0,0]) {
  return rect({width,height,data:Buffer.alloc(width*height*4)},[0,0,width,height],bg);
}
function pixel({width,data},x,y) {
  const i=(y*width+x)*4;
  return [...data.subarray(i,i+4)];
}
function check({frame,detail,iou,drift},threshold=.95) {
  assert.deepEqual([frame.width,frame.height,detail.width,detail.height],[384,256,768,512]);
  assert.ok(iou>=threshold && iou<=1,'overlap '+iou);
  assert.ok(drift<.5,'drift '+drift);
  for(const png of [frame,detail]){
    assert.deepEqual(pixel(png,0,0),[0,0,0,0]);
    assert.deepEqual(pixel(png,png.width-1,png.height-1),[0,0,0,0]);
  }
}

test('D8 keeps a long barrel across a gutter, a fallen silhouette and a partial last row',()=>{
  const sheet=blank(303,200,magenta);
  rect(sheet,[28,12,64,88]);
  rect(sheet,[60,30,111,37]); // extends 10 pixels past the first grid boundary
  rect(sheet,[120,45,188,65]);
  rect(sheet,[246,14,272,88]);
  rect(sheet,[25,109,72,194]);
  const before=Buffer.from(sheet.data);
  const cells=[
    {bounds:[107,84,273,236]},
    {bounds:[105,186,275,236],clip:'death'},
    {bounds:[165,70,217,238],elevation:'above'},
    {bounds:[138,43,232,213],elevation:'bottom'}
  ];
  const results=register(sheet,cells,{cols:3,rows:2});
  assert.deepEqual(sheet.data,before);
  assert.equal(results.length,4);
  for(const value of results)check(value);
  assert.deepEqual(results[0].sourceBounds,[28,12,111,88]);
  assert.deepEqual(pixel(results[0].frame,271,126),ink);
  assert.deepEqual(pixel(results[0].frame,274,126),[0,0,0,0]);
  assert.deepEqual(results.map(r=>r.bounds),[cells[0].bounds,cells[1].bounds,[165,80,217,228],cells[3].bounds]);
  assert.deepEqual(results.map(r=>r.scale),[2,2.5,2,2]);
});

test('D8 distinguishes a transparent sheet from a key color and filters hidden colors before resampling',()=>{
  const sheet=blank(80,90,[230,0,250,0]);
  rect(sheet,[20,10,60,80]);rect(sheet,[26,25,39,44],magenta);
  rect(sheet,[2,2,3,3]); // isolated dust
  const [r]=register(sheet,[{bounds:[135,31,245,236]}],single);
  check(r);
  assert.deepEqual(r.sourceBounds,[20,10,60,80]);
  assert.deepEqual(r.bounds,[131,31,249,236]);
  assert.deepEqual(pixel(r.frame,168,103),magenta);
  assert.deepEqual(pixel(r.frame,131,88).slice(0,3),ink.slice(0,3));
  assert.equal(pixel(r.frame,129,88)[3],0);
});

test('D8 keeps level operators at the same height when elbows or tools move out sideways',()=>{
  const sheet=blank(200,100);
  rect(sheet,[33,10,67,90]);rect(sheet,[133,10,167,90]);rect(sheet,[166,40,181,50]);
  const cell={bounds:[153,28,231,236],elevation:'level'};
  const poses=register(sheet,[cell,cell],{cols:2,rows:1});
  for(const pose of poses){
    assert.equal(pose.scale,2.6);
    assert.equal(pose.bounds[1],28);
    assert.equal(pose.bounds[3],236);
  }
  assert.throws(()=>register(sheet,[cell,{bounds:[320,25,375,234]}],{cols:2,rows:1}),/cell 2: .*clipped/);
});

test('D8 uses the projected center for all elevated views, preserving aspect and fractional guides',()=>{
  const sheet=blank(400,100,[0,255,0,255]);
  const cells=['above','below','top','bottom'].map((elevation,i)=>{
    rect(sheet,[i*100+12,30,i*100+88,70]);
    return {elevation,bounds:[111.5,27,272.5,229]};
  });
  const results=register(sheet,cells,{cols:4,rows:1});
  for(const r of results){
    check(r);
    const [l,t,right,b]=r.bounds;
    assert.ok(Math.abs((right-l)/(b-t)-76/40)<.04);
    assert.ok(Math.abs(l+right-384)<=1 && Math.abs(t+b-256)<=1);
  }
});

test('D8 rejects malformed sheets and missing, clipped, merged or unexpected artwork',()=>{
  const cell={bounds:[125,80,259,236]};
  const sheet=rect(blank(80,80),[15,10,65,70]);
  assert.throws(()=>register({...sheet,data:Buffer.alloc(4)},[cell],single),/RGBA/);
  assert.throws(()=>register(sheet,[cell],{rows:0}),/grid/);
  assert.throws(()=>register(sheet,[cell,cell],single),/cell count/);
  for(const bounds of [[0,30,55,74],[3,4,5,260],[4,4,4,6],[1,2,4,2.001],[1,1,NaN,2],null])
    assert.throws(()=>register(sheet,[{bounds}],single),/cell 1: .*bounds/);
  assert.throws(()=>register(blank(80,80,magenta),[cell],single),/cell 1: missing/);
  assert.throws(()=>register(rect(blank(80,80),[10,9,80,66]),[cell],single),/clipped/);
  assert.throws(()=>register(sheet,[cell,cell],{cols:2,rows:1}),/merged/);
  const two=rect(blank(120,60),[8,5,48,55]);
  assert.throws(()=>register(two,[cell,cell],{cols:2,rows:1}),/cell 2: missing/);
  rect(two,[69,4,110,55]);
  assert.throws(()=>register(two,[cell],{cols:2,rows:1}),/cell 2: unexpected/);
  assert.throws(()=>register(two,[cell],single),/disconnected/);
});

// The original painted study is local. Keep CI independent of that art archive.
const reference=new URL('../output/whole-operators/elevations/source/bottom-paint.png',import.meta.url);
test('D8 registers both Cold Front weapons seen from directly below',{skip:!existsSync(reference)},()=>{
  const sheet=bundle.PNG.sync.read(readFileSync(reference));
  const cells=Array.from({length:16},()=>({bounds:[96,12,288,244],elevation:'bottom'}));
  const poses=register(sheet,cells);
  assert.equal(poses.length,16);
  for(const pose of poses){
    check(pose,.97);
    assert.ok(pose.area>5000);
    assert.ok(pose.bounds[1]>=11 && pose.bounds[3]<=245);
  }
});
