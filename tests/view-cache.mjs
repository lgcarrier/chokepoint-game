import assert from 'node:assert/strict';
import test from 'node:test';
import { createViewCache } from '../engine/sprites/view-cache.js';

const root = new URL('https://offline.invalid/assets/vintage/');
const file = path => new URL(path, root);

function browser(t, respond, decode = blob => blob.text()) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, {priority}) => {
    const path = url.href.slice(root.href.length);
    requests.push([path,priority]);
    return respond(path);
  });
  const globals = {
    window:{createImageBitmap:decode},
    Image:class { async decode() { assert(this.src.startsWith(root.href)); } },
  };
  for (const [key,value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(() => {
      if (previous) Object.defineProperty(globalThis,key,previous);
      else delete globalThis[key];
    });
  }
  return requests;
}

test('simultaneous prefetch and equip share metadata and pending gun artwork across two skins', async t => {
  const gate = Promise.withResolvers(), started = Promise.withResolvers();
  const requests = browser(t,async path => {
    if (path === 'weapons/rifle.webp') {
      started.resolve();
      await gate.promise;
    }
    return new Response(path);
  });
  const read = t.mock.fn(async () => ({image:'hands.webp',gunLayer:'../weapons/rifle.webp'}));
  const cache = createViewCache(root,read);
  const first = cache.prefetch('gi_7/rifle');
  const meta = cache.metadata('gi_7/rifle');
  await started.promise;
  const equip = cache.decode(file('weapons/rifle.webp'));
  const other = cache.prefetch('navtac/rifle');
  await cache.metadata('navtac/rifle');
  assert.equal(read.mock.callCount(),2);
  assert.equal((await meta).image,'hands.webp');
  assert.deepEqual(requests,[
    ['gi_7/hands.webp','low'], ['weapons/rifle.webp','low'], ['navtac/hands.webp','low'],
  ]);
  gate.resolve();
  await Promise.all([first,other]);
  assert.equal(await equip,'weapons/rifle.webp');
  assert.equal(await cache.decode(file('navtac/hands.webp')),'navtac/hands.webp');
  assert.equal(requests.length,3);
});

test('prefetch joins an equip in progress and both can retry after a network failure', async t => {
  const pending = Promise.withResolvers();
  let hits = 0;
  const requests = browser(t,() => ++hits === 1 ? pending.promise : new Response('valid'));
  const cache = createViewCache(root,async () => ({image:'pistol.webp'}));
  const url = file('ops/pistol.webp');
  const equip = cache.decode(url);
  const prefetch = cache.prefetch('ops/pistol');
  await cache.metadata('ops/pistol');
  assert.deepEqual(requests,[['ops/pistol.webp','auto']]);
  pending.reject(Error('offline'));
  await Promise.all([assert.rejects(equip,/offline/),assert.rejects(prefetch,/offline/)]);
  await cache.prefetch('ops/pistol');
  assert.equal(await cache.decode(url),'valid');
  assert.deepEqual(requests,[['ops/pistol.webp','auto'],['ops/pistol.webp','low']]);
});

test('all uniforms share a single decoded HD gun even after its compressed bytes rotate out',async t => {
  let count = 0;
  const requests = browser(t,()=>new Response('x'),async () => ({number:++count}));
  const cache = createViewCache(root,null,1);
  const weapon = file('weapons/bauer_recon.webp');
  const [left,right] = await Promise.all([cache.decode(weapon),cache.decode(weapon)]);
  assert.equal(left,right);
  assert.equal(count,1);
  await cache.decode(file('navtac/bauer_recon.webp'));
  assert.equal(await cache.decode(weapon),left);
  assert.equal(requests.length,2);
  assert.equal(count,2);
});

test('an old uniform can cancel its prefetch while the new equip recovers the shared layer', async t => {
  const old = new AbortController(), pending = Promise.withResolvers(), fetching = Promise.withResolvers();
  let hits = 0;
  const requests = browser(t,() => {
    if (++hits > 1) return new Response('new');
    fetching.resolve();
    return pending.promise;
  });
  const cache = createViewCache(root,async () => ({image:'gun.webp'}));
  const prefetch = cache.prefetch('ops/weapon',old.signal);
  await fetching.promise;
  const equip = cache.decode(file('ops/gun.webp'));
  old.abort();
  pending.reject(old.signal.reason);
  await assert.rejects(prefetch,{name:'AbortError'});
  assert.equal(await equip,'new');
  assert.deepEqual(requests,[['ops/gun.webp','low'],['ops/gun.webp','auto']]);
});

test('cancelled work cannot start a transfer after metadata or fall back to an image element during combat', async t => {
  const meta = Promise.withResolvers(), reading = Promise.withResolvers(), decoding = Promise.withResolvers();
  const requests = browser(t,() => new Response('ok'),async () => {
    reading.resolve();
    return decoding.promise;
  });
  const cache = createViewCache(root,async () => meta.promise);
  const controller = new AbortController();
  const pending = cache.prefetch('ops/idle',controller.signal);
  const decode = cache.decode(file('other'),controller.signal);
  await reading.promise;
  controller.abort();
  meta.resolve({image:'unused.webp'});
  decoding.reject(Error('late decode'));
  await Promise.all([assert.rejects(pending,{name:'AbortError'}),assert.rejects(decode,{name:'AbortError'})]);
  assert.deepEqual(requests,[['other','auto']]);
});

test('byte budget retains an exact fit, evicts oldest and skips oversized blobs', async t => {
  const requests = browser(t,path => new Response(path));
  const cache = createViewCache(root,null,5);
  for (const name of ['aaa','bb','aaa','oversized','oversized','bb','ccc','bb','aaa'])
    assert.equal(await cache.decode(file(name)),name);
  assert.deepEqual(requests.map(([path]) => path),['aaa','bb','oversized','oversized','ccc','aaa']);
});

test('preparing a new round retains reused pickup layers ahead of stale art', async t => {
  const requests = browser(t,path => new Response('x'));
  const cache = createViewCache(root,async key => ({image:key.pathname.split('/').at(-1)+'.webp'}),2);
  for (const key of ['held','stale','held','new','held','stale']) await cache.prefetch(key);
  assert.deepEqual(requests.map(([path]) => path),
    ['held.json.webp','stale.json.webp','new.json.webp','stale.json.webp']);
});

test('failed metadata and failed artwork both retry on the next request', async t => {
  let reads = 0, hits = 0;
  const requests = browser(t,() => ++hits === 1 ? new Response(null,{status:404}) : new Response('valid'));
  const cache = createViewCache(root,async () => {
    if (++reads === 1) throw Error('metadata unavailable');
    return {image:'knife.webp'};
  });
  await assert.rejects(cache.prefetch('ops/knife'),/metadata unavailable/);
  assert.equal(requests.length,0);
  await assert.rejects(cache.prefetch('ops/knife'),/Missing weapon view/);
  assert.equal(await cache.decode(file('ops/knife.webp')),'valid');
  await cache.prefetch('ops/knife');
  assert.equal(reads,2);
  assert.deepEqual(requests,[['ops/knife.webp','low'],['ops/knife.webp','auto']]);
});

test('a corrupt bitmap falls back to the image element and does not poison the next equip', async t => {
  let hits = 0;
  browser(t,() => new Response(++hits === 1 ? 'corrupt' : 'valid'),async blob => {
    const data = await blob.text();
    if (data === 'corrupt') throw Error('bad image');
    return data;
  });
  const cache = createViewCache(root,null);
  const url = file('rifle.webp');
  assert.equal((await cache.decode(url)).src,url.href);
  assert.equal(await cache.decode(url),'valid');
  assert.equal(hits,2);
});

test('a stale bitmap failure cannot evict a newer blob at the same URL', async t => {
  const started = Promise.withResolvers(), stale = Promise.withResolvers();
  let hits = 0;
  browser(t,path => new Response(path === 'other' ? 'xx' : ++hits === 1 ? 'x' : 'ok'),async blob => {
    const data = await blob.text();
    if (data !== 'x') return data;
    started.resolve();
    return stale.promise;
  });
  const cache = createViewCache(root,null,2);
  const first = cache.decode(file('rifle'));
  await started.promise;
  await cache.decode(file('other'));
  assert.equal(await cache.decode(file('rifle')),'ok');
  stale.reject(Error('late decode failure'));
  await first;
  assert.equal(await cache.decode(file('rifle')),'ok');
  assert.equal(hits,2);
});
