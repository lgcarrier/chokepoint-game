import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as settle} from 'node:timers/promises';
import * as THREE from '../vendor/three/three.module.min.js';
import '../engine/rules/buy.js';
import {createMotionPages, tileReferences} from '../engine/sprites/operator-pages.js';

const rect = [[0,0,32,16],0,0,16,8,[0,0]];
const still = Buffer.from([1,0,0,0]).toString('base64');
const moving = Buffer.from([1,0,2,0]).toString('base64');
const page = (image, start, count) => ({image, baseCount:1, shared:[1],
  cells:Array.from({length:count}, (_, i) => [start+i,rect,moving,[8,4]])});

test('Alias cells resolve locally before decoding and reject invalid rows', () => {
  const source = [still,0,1];
  assert.deepEqual(tileReferences(source), [still,still,still]);
  assert.deepEqual(source, [still,0,1]);
  for (const id of [-1,1,2,.5,NaN]) assert.throws(() => tileReferences([still,id]), /tile alias/);
});

test('Concurrent reactions share a request and pin both pages until their last users leave', async () => {
  const decoded = [], closed = [];
  const pages = createMotionPages(path => new URL(path,'https://example.invalid/'),
    url => page(url.pathname.slice(8).replace('.json','.webp'),0,1),
    async src => {
      decoded.push(src.href);
      return {width:3584,height:3584,close:() => closed.push(src.href)};
    });
  const actor = key => ({actorImage:key+'.webp', image:{width:16,height:16},
    frames:{supplement:key+'.motion.json'}, vintageCells:[rect], vintageTiles:[still], satchelAnchors:[[3,5]]});
  const a = actor('navtac-arden_saw249'), b = actor('red_cell-kz_47');
  const first = pages.retainMotion(a);
  assert.equal(pages.retainMotion(a), first);
  await first;
  await pages.retainMotion(b);
  assert.equal(decoded.length, 2);
  assert.equal(pages.atlasBytes(a), 49*1024**2+1024);
  assert.deepEqual(a.satchelAnchors, [[8,4]]);
  assert.deepEqual([...a.vintageTiles[0][5].over], [0,1]);
  pages.releaseMotion(a);
  assert.equal(closed.length, 0);
  pages.releaseMotion(a);
  assert.deepEqual(closed, [decoded[0]]);
  assert.deepEqual(a.vintageTiles, [still]);
  assert.deepEqual(a.satchelAnchors, [[3,5]]);
  assert(!a.motionReady && b.motionReady);
  pages.releaseMotion(b);
  pages.drop(b);
  assert.deepEqual(closed, decoded);
});

test('A corrupt extra page leaves the complete fallback intact and can be retried', async () => {
  const atlas = {actorImage:'red_cell-kz_47.webp', image:{width:16,height:16},
    frames:{supplement:'red_cell-kz_47.motion.json'}, vintageCells:[rect], vintageTiles:[still], satchelAnchors:[[1,1]]};
  let count = 0, closed = 0;
  const pages = createMotionPages(path => new URL(path,'https://example.invalid/'),
    () => page('red_cell-kz_47.motion.webp',0,++count===1?2:1),
    () => ({width:16,height:16,close(){closed++}}));
  await assert.rejects(pages.motion(atlas), /operator motion cell/);
  assert.equal(closed,1);
  assert.deepEqual(atlas.vintageTiles,[still]);
  assert.deepEqual(atlas.satchelAnchors,[[1,1]]);
  await pages.motion(atlas);
  assert(atlas.motionReady);
  pages.drop(atlas);
  atlas.frames.supplement = 'other_skin-kz_47.motion.json';
  await assert.rejects(pages.motion(atlas), /Invalid operator motion page/);
  assert.equal(count,2);
});

test('An evicted weapon cannot repopulate the cache when its late decode finishes', async () => {
  const atlas = {actorImage:'navtac-kz_47.webp', image:{width:16,height:16},
    frames:{supplement:'navtac-kz_47.motion.json'}, vintageCells:[rect], vintageTiles:[still], satchelAnchors:[[3,5]]};
  const gate = Promise.withResolvers();
  const pages = createMotionPages(path => new URL(path,'https://example.invalid/'),
    () => page('navtac-kz_47.motion.webp',0,1), () => gate.promise);
  let closed = false;
  const pending = pages.retainMotion(atlas);
  await settle();
  pages.releaseMotion(atlas);
  pages.drop(atlas);
  gate.resolve({width:16,height:16,close(){closed=true}});
  await pending;
  assert(closed);
  assert.deepEqual(atlas.vintageTiles,[still]);
  assert.equal(pages.atlasBytes(atlas),1024);
});

test('A match downloads only active moving reactions and the selected vertical view', async t => {
  const key = 'red_cell-volk_9x19';
  const roster = {OPS:[], MRC:['red_cell'], aliases:{red_cell:'roster/red_cell-unarmed'},
    heldItems:{red_cell:['unarmed','volk_9x19']}, special:[], vintageNPCs:{}};
  const actions = {idle:{row:0,count:1,fps:2},walk:{row:1,count:8,fps:12},
    reload:{row:9,count:1,fps:3},walkReload:{row:10,count:8,fps:12,strideCount:8},
    death:{row:18,count:4,fps:7.5}};
  function metadata(file) {
    if (file === 'roster.json') return roster;
    const image = file.replace('.json','.webp');
    if (file.endsWith('.motion.json')) return page(image,80,64);
    const pole = /\.(top|bottom)\.json$/.test(file);
    const columns = pole ? 1 : 8;
    const grid = {wholeBody:true, columns, directions:columns, cellWidth:192, cellHeight:128,
      worldWidth:3.375, worldHeight:2.25, footY:.92, actions};
    if (!pole) Object.assign(grid, {poles:['top','bottom'],supplement:file.replace('.json','.motion.json')});
    return {grid, image, frames:Array(columns*22).fill(rect), satchelAnchors:Array(columns*22).fill([3,5]),
      tiles:Array.from({length:columns*22}, (_, i) => i ? 0 : still)};
  }
  const requests = [];
  const bitmap = async name => ({name,width:16,height:16});
  function canvas() {
    const ctx = {sources:[],clearRect(){this.sources=[]},drawImage(image){this.sources.push(image.name)}};
    return {getContext:() => ctx};
  }
  const globals = {location:new URL('https://example.invalid/chokepoint.html?localMatch=1'),
    window:{createImageBitmap:bitmap},createImageBitmap:bitmap,document:{createElement:canvas},
    fetch:async url => {
      const file = url.pathname.split('/').at(-1);
      requests.push(file);
      return {ok:true,json:async () => metadata(file),blob:async () => file};
    }};
  for (const [name,value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis,name);
    globalThis[name] = value;
    t.after(() => original ? Object.defineProperty(globalThis,name,original) : delete globalThis[name]);
  }
  const {createVintageActors} = await import('../engine/sprites/actors.js');
  const player = {id:'remote',team:'MRC',networkHuman:true,alive:true,walking:true,
    yaw:0,position:{x:0,y:0,z:0},weapon:'volk_9x19'};
  const match = {state:{players:[player],objective:{},events:[]}};
  const camera = new THREE.PerspectiveCamera();
  const game = {state:'title'};
  // The first camera sample sits at eye height over the player's shoes,
  // before the menu switches to its flyover.
  camera.position.set(0,1.68,0);
  const actors = await createVintageActors({THREE, scene:new THREE.Scene(),camera,game},{match});
  t.after(actors.dispose);
  const pose = actors.diagnostics.poses.remote;
  const mesh = actors.root.children.find(node => node.userData.actorId === player.id);
  const ctx = mesh.material.map.image.getContext('2d');
  await settle();
  actors.update(0);
  assert.equal(pose.elevation,'level');
  assert(!requests.some(file => /\.(top|bottom|motion)\./.test(file)));
  camera.position.set(0,.92,8);
  game.state = 'playing';
  player.reload = {weapon:player.weapon,remaining:1,duration:1};
  actors.update(.05);
  assert.equal(pose.clip,'reload');
  assert(!requests.some(file => /\.(top|bottom|motion)\./.test(file)));
  const pitch = (angle, dt=0) => {
    const radians = angle*Math.PI/180;
    camera.position.set(player.position.x,.92+5*Math.sin(radians),5*Math.cos(radians));
    actors.update(dt);
  };
  player.position.x = .12;
  pitch(77,.05);
  assert.equal(pose.clip,'walkReload');
  const row = pose.row;
  assert.deepEqual(ctx.sources,[key+'.webp']);
  assert.equal(pose.elevation,'level','Keep the level body until the pole is decoded');
  await settle();
  pitch(77);
  assert.equal(pose.elevation,'top');
  assert.deepEqual(ctx.sources,[key+'.top.webp']);
  assert.equal(mesh.position.y,.92);
  assert.equal(pose.row,row);
  const rotation = mesh.rotation.z;
  player.yaw = .25;
  pitch(64);
  assert.equal(pose.elevation,'top');
  assert(Math.abs(mesh.rotation.z-rotation-.25)<1e-5);
  assert(!requests.some(file => file.includes('.motion.')));
  pitch(60);
  assert.equal(pose.elevation,'level');
  assert.equal(mesh.rotation.z,0);
  assert.deepEqual(ctx.sources,[key+'.webp']);
  await settle();
  actors.update(0);
  assert.equal(pose.row,row);
  assert.deepEqual(ctx.sources,[key+'.webp',key+'.motion.webp']);
  assert.equal(requests.filter(file => file.includes('.motion.')).length,2);
  pitch(65);
  assert.equal(pose.elevation,'level');
  pitch(-81);
  await settle();
  pitch(-81);
  assert.equal(pose.elevation,'bottom');
  assert.deepEqual(ctx.sources,[key+'.bottom.webp']);
  assert.equal(requests.filter(file => file.includes('.motion.')).length,2);
  player.alive = false;
  pitch(-81);
  await settle();
  pitch(-81);
  assert.equal(pose.clip,'death');
  assert.equal(mesh.position.y,.81);
  assert.deepEqual(ctx.sources,['red_cell-unarmed.bottom.webp']);
  assert.deepEqual(actors.diagnostics.errors,[]);
});
