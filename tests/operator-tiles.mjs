import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';

function encode(ids) {
  const data = Buffer.alloc(ids.length * 2);
  ids.forEach((id,i) => data.writeUInt16LE(id,2*i));
  return data.toString('base64');
}

const codes = [1,2,3,4,0, 0,5,5,1,2, 257,258,259,0,3];
const image = {width:48, height:16*87};
const item = 'cold_front-kz_47';
const roster = {OPS:[], MRC:['cold_front'], special:[], hostages:[], vintageNPCs:{},
  heldItems:{cold_front:['kz_47']}};

async function fixture(t) {
  const sheet = {
    image:item+'.webp',
    grid:{directions:2, columns:2, cellWidth:128, cellHeight:128, footY:.98,
      wholeBody:true, actions:{idle:{row:0,count:1,fps:1}}},
    frames:[[[0,0,62,32],5.5,7,36.5,23,[3,5]], [[0,0,17,8],3,2,11.5,6]],
    tiles:[encode(codes),encode([0,6])],
  };
  function canvas() {
    const ctx = {
      calls:[], imageSmoothingEnabled:true, clearRect() { this.calls.length = 0; },
      drawImage(...args) { this.calls.push(args); },
      setTransform(...args) { this.transform = args; },
    };
    return {getContext:() => ctx};
  }
  const fetched = [];
  const globals = {
    location:new URL('../chokepoint.html',import.meta.url),
    document:{createElement:canvas},
    window:{createImageBitmap:true},
    createImageBitmap:async () => image,
    fetch:async url => {
      fetched.push(url.pathname.split('/').at(-1));
      return {ok:true, blob:async () => ({}), json:async () => url.pathname.endsWith('/roster.json') ? roster : sheet};
    }
  };
  for (const [key,value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key] = value;
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const {createVintageAssets} = await import('../engine/sprites/atlas.js');
  const assets = createVintageAssets();
  return {assets, sheet, fetched};
}

test('Tile decoding preserves every pixel, clips all four edges and merges adjacent runs', async t => {
  const {assets, sheet, fetched} = await fixture(t);
  const atlas = await assets.loadHeldActor(THREE, item);
  const surface = assets.createActorSurface(THREE);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1,1));
  const cell = assets.actorCell(atlas,0,0);
  assert.deepEqual(cell.slice(0,5), sheet.frames[0].slice(0,5));
  assert.deepEqual(cell[5], {tiles:Uint16Array.from(codes), insetX:3, insetY:5});
  assert.equal(assets.actorCell(atlas,0,0), cell);
  assert.equal(sheet.tiles[0], encode(codes));
  assets.applyActorFrame(mesh,atlas,0,0,surface);
  const ctx = surface.canvas.getContext('2d');
  assert.equal(ctx.imageSmoothingEnabled,false);
  assert.equal(ctx.calls.length,8);
  // A source pixel's 1-based linear index gives it a unique test value.
  // Verify the combined draw calls against independent pixel lookup.
  const output = new Uint32Array(62*32);
  for (const [src,sx,sy,w,h,dx,dy,dw,dh] of ctx.calls) {
    assert.equal(src,image);
    assert.ok(sx >= 0 && sy >= 0 && sx+w <= image.width && sy+h <= image.height);
    assert.ok(dx >= 0 && dy >= 0 && dx+w <= 62 && dy+h <= 32);
    assert.deepEqual([dw,dh],[w,h]);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++)
      output[(dy+y)*62+dx+x] = 1 + (sy+y)*image.width + sx+x;
  }
  for (let y=0;y<32;y++) for (let x=0;x<62;x++) {
    const u = x+3, v = y+5;
    const id = codes[Math.floor(v/16)*5+Math.floor(u/16)];
    const sx = ((id-1)%3)*16 + u%16, sy = Math.floor((id-1)/3)*16 + v%16;
    assert.equal(output[62*y+x], id ? 1+sy*image.width+sx : 0);
  }
  assert.equal(mesh.geometry.attributes.position.getX(0),5.5/128-.5);
  assert.equal(mesh.geometry.attributes.uv.getX(1),61.5/256);
  assert.equal(surface.texture.userData.sourceURL, new URL('assets/vintage/roster/'+item+'.webp',location.href).href);
  assert.equal(surface.texture.userData.legSourceURL,null);
  assets.applyActorFrame(mesh,atlas,0,1,surface);
  assert.deepEqual(ctx.calls, [[image,32,16,1,8,16,0,1,8]]);
  assert.deepEqual(fetched,[item+'.json', item+'.webp']);
});

test('The operator inspector labels a tiled pose as one full body from one original sheet', async t => {
  const {fetched} = await fixture(t);
  const {loadOperator} = await import('../engine/sprites/inspector-operator-render.js');
  const actor = await loadOperator('cold_front','kz_47');
  const pose = actor.render('idle',0,0,{gameScale:true});
  assert.equal(pose.layer,'Full body');
  assert.deepEqual(pose.sources,['assets/vintage/roster/'+item+'.webp']);
  assert.deepEqual([pose.x,pose.y,pose.width,pose.height,pose.scale],[11,14,62,32,1]);
  const ctx = pose.canvas.getContext('2d');
  assert.equal(ctx.imageSmoothingEnabled,false);
  assert.equal(ctx.calls[0][0].getContext('2d').calls.length,8);
  assert.deepEqual(fetched,['roster.json',item+'.json',item+'.webp']);
});

test('A malformed tile map cannot address an adjacent crop or a missing source tile', async t => {
  const {assets, sheet} = await fixture(t);
  sheet.tiles = [encode(codes.slice(1)),encode([0,262])];
  const atlas = await assets.loadHeldActor(THREE,item);
  assert.throws(() => assets.actorCell(atlas,0,0), /Invalid operator tile grid/);
  assert.throws(() => assets.actorCell(atlas,0,1), /Invalid operator tile 262/);
});

test('Standard rectangular crops and split gait sheets retain their original source coordinates', async t => {
  const {assets, sheet} = await fixture(t);
  delete sheet.tiles;
  sheet.frames[0] = [[4,6,15,23],3,5,10.5,16.5];
  const atlas = await assets.loadHeldActor(THREE,item);
  const surface = assets.createActorSurface(THREE);
  const ctx = surface.canvas.getContext('2d');
  function draw(row) {
    const [rect,,,,,layers] = assets.actorCell(atlas,row,0);
    surface.draw(atlas,rect,layers);
  }
  draw(0);
  assert.deepEqual(ctx.calls,[[image,4,6,15,23,0,0,15,23]]);
  atlas.gait = {legs:'boots',upper:'torso',legURL:'legs.webp',upperURL:'upper.webp',start:1,
    rows:[{feet:[[3,4,10,12,0,14]],tops:[[2,3,18,14,-5,1]],dy:2}]};
  draw(1);
  assert.deepEqual(ctx.calls,[['boots',3,4,10,12,5,11,10,12],['torso',2,3,18,14,0,0,18,14]]);
  assert.equal(surface.texture.userData.sourceURL,'upper.webp');
  assert.equal(surface.texture.userData.legSourceURL,'legs.webp');
});
