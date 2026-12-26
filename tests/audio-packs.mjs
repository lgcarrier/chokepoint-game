import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createSoundLoader, loadSound, soundGroup } from '../engine/audio/packs.js';
import { ROUND_RADIO } from '../engine/radio.js';

test('Release audio covers the recorded banks and separates radio languages', async () => {
  const read = async name => JSON.parse(await readFile(new URL('../assets/audio/'+name,import.meta.url)));
  const steps = await read('footsteps/manifest.json'), arsenal = await read('proving/arsenal.json');
  for (const sides of Object.values(steps.materials)) {
    for (const path of [...sides.left,...sides.right]) assert.equal(soundGroup('audio/footsteps/'+path),'steps');
  }
  for (const name of Object.keys(arsenal.weapons)) {
    assert.equal(soundGroup('audio/proving/arsenal/'+name+'.wav'),'arsenal');
  }
  for (const file of ['handling/handling','proving/weapons','proving/impacts']) {
    assert.equal(soundGroup('audio/'+file+'.wav'),'effects');
  }
  for (const line of Object.values(ROUND_RADIO.lines)) {
    for (const team of ['OPS','MRC']) {
      assert.equal(soundGroup('radio/'+line[team]),'radio-en');
      assert.equal(soundGroup('radio/'+line.fr[team]),'radio-fr');
    }
  }
  assert.equal(soundGroup('audio/maps/theme.wav'),undefined);
});

const baseURI = 'https://example.invalid/game/';
const urls = ['weapons','impacts'].map(name => new URL('assets/audio/proving/'+name+'.wav?v=2',baseURI));
const data = Object.fromEntries(urls.map((url,i) => [
  url.pathname.slice('/game/assets/'.length), [48000, btoa(String(i))]
]));

function fixture(t, {supported = true, pack = data, decode = () => 44100} = {}) {
  const requests = [], compressed = [];
  globalThis.document = {baseURI,createElement:() => ({canPlayType:() => supported ? 'probably' : ''})};
  t.after(() => { delete globalThis.document; });
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url.href);
    if (url.pathname.endsWith('/effects-id.json')) return pack ? Response.json(pack) : new Response(null,{status:404});
    return new Response('wav');
  });
  const ctx = {async decodeAudioData(bytes) {
    const kind = new TextDecoder().decode(bytes);
    if (kind === 'wav') return {kind};
    compressed.push(kind);
    return {kind, sampleRate:44100, numberOfChannels:1, length:decode()};
  }};
  const load = createSoundLoader({effects:'effects-id.json'});
  const run = () => Promise.all(urls.map(url => load(ctx,url)));
  return {ctx,load,run,requests,compressed};
}

test('Two concurrent clips share one pack and use distinct decoder input', async t => {
  const {run,requests} = fixture(t);
  assert.deepEqual((await run()).map(b => b.kind),['0','1']);
  assert.deepEqual(requests,[baseURI+'assets/audio/packs/effects-id.json']);
});

test('Ordinary builds and unsupported browsers go directly to WAV', async t => {
  const {ctx,run,requests} = fixture(t,{supported:false});
  await run();
  await loadSound(ctx,urls[0]);
  assert.deepEqual(requests,[urls[0].href,urls[1].href,urls[0].href]);
});

test('A browser that rejects Opus in Web Audio only tries one compressed clip', async t => {
  const {run,compressed} = fixture(t,{decode(){ throw Error('Unsupported'); }});
  for (const buffer of [...await run(),...await run()]) assert.equal(buffer.kind,'wav');
  assert.equal(compressed.length,1);
});

test('Missing packs are fetched only once and preserve the WAV version query', async t => {
  const {run,requests} = fixture(t,{pack:null});
  await run();
  assert.deepEqual(requests,[baseURI+'assets/audio/packs/effects-id.json',...urls.map(url => url.href)]);
});

test('Codec padding cannot move take boundaries and cancellation skips fallback', async t => {
  const {ctx,load,requests} = fixture(t,{decode:() => 44100+312});
  assert.equal((await load(ctx,urls[0])).kind,'wav');
  await assert.rejects(load(ctx,urls[1],AbortSignal.abort()), {name:'AbortError'});
  assert.equal(requests.length,2);
});
