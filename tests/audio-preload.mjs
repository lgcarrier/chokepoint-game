import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedAudioPreload } from '../engine/audio/packs.js';
import { createRoundRadio } from '../engine/radio.js';
import '../engine/audio/emitters.js';
import '../engine/audio/banks.js';
import '../engine/audio/sound.js';

function audioFixture(t) {
  globalThis.document = {baseURI:'https://example.invalid/chokepoint.html'};
  globalThis.window = {__CHOKEPOINT_MAP:{id:'fixture'}};
  t.after(() => {delete globalThis.document; delete globalThis.window;});
  const filter = () => ({frequency:{},connect(node){return node;},disconnect(){}});
  const ctx = {
    allocations:0, sampleRate:12000, state:'running',
    createBiquadFilter:filter, createWaveShaper:filter,
    createBuffer(numberOfChannels,length,sampleRate) {
      this.allocations++;
      const data = new Float32Array(length);
      return {numberOfChannels,length,sampleRate,getChannelData:()=>data};
    },
    async decodeAudioData(){return this.createBuffer(1,1200,this.sampleRate);}
  };
  return ctx;
}

test('Solo waits for both teams, then captions unavailable calls without retrying', async t => {
  const ctx = audioFixture(t), requests = [], heard = [];
  const pending = Promise.withResolvers();
  t.mock.method(globalThis,'fetch',async url => {
    requests.push(url.pathname);
    if (url.pathname.endsWith('/ops.wav')) return new Response(null,{status:503});
    return pending.promise;
  });
  const G = {audio:{ctx,radioOutput:{}},events:{emit(type,data){
    if (type === 'radio:message') heard.push(data.text);
  }}};
  const radio = createRoundRadio(G,{human:{team:'OPS'}},
    {lines:{planted:{text:'Planted',OPS:'ops.wav',MRC:'mrc.wav'}}});
  t.after(()=>radio.dispose());
  let ready = false;
  radio.ready.then(()=>{ready=true;});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ready,false);
  pending.resolve(new Response('clip'));
  await radio.ready;
  assert.equal(radio.diagnostics().decoded,1);
  assert.equal(radio.diagnostics().failures,1);
  radio.event({type:'planted'});
  radio.update(.1);
  assert.deepEqual(heard,['Planted']);
  assert.deepEqual(requests,['/assets/radio/ops.wav','/assets/radio/mrc.wav']);
});

test('Distant map sources load once before play, including the local fallback', async t => {
  const ctx = audioFixture(t), played = [], requests = [];
  t.mock.method(globalThis,'fetch', async url => {
    requests.push(url.pathname);
    return url.pathname.endsWith('/missing.ogg') ? new Response(null,{status:404}) : new Response('clip');
  });
  const position = [100,0,0];
  const emitters = ['shared.ogg','shared.ogg','missing.ogg'].map((track,i)=>
    ({id:'test'+i, position, range:5, track, synth:'wind'}));
  const G = {game:{state:'title'}, level:{packageAudio:{emitters}}};
  const audio = {ctx,listenerPosition:{x:0,y:0,z:0},stopLoop(){},
    emitGameplaySound({buffer}){played.push(buffer);return {};}};
  const manager = globalThis.createCPDiegeticAudio(G,audio);
  t.after(()=>manager.dispose());
  await manager.preload();
  assert.equal(manager.diagnostics().decoded,1);
  assert.equal(manager.diagnostics().failedLoads,1);
  assert.equal(played.length,0);
  const count = ctx.allocations;
  G.game.state='playing';
  manager.update(1);
  assert.equal(played.length,0);
  audio.listenerPosition.x=100;
  manager.update(1);
  assert.equal(played.length,3);
  assert.equal(played[0],played[1]);
  assert.notEqual(played[0],played[2]);
  assert.equal(ctx.allocations,count);
  assert.deepEqual(requests,['/assets/audio/maps/shared.ogg','/assets/audio/maps/missing.ogg']);
});

test('Combat warmup fills the normal mixer cache without advancing playback',async t => {
  const ctx = audioFixture(t);
  await CPAudioSFX.warmContacts(ctx,null,()=>false,true);
  const count=ctx.allocations;
  for (const type of ['impact','grenade_bounce','hit_helmet','death','smoke_hiss','grenade_he','gear_switch'])
    for (let take=0;take<3;take++) assert.ok(CPAudioSFX.buffer(ctx,{type,surface:'steel'},take));
  assert.equal(ctx.allocations,count);
});

test('Slow optional audio is cancelled and fallback state stays usable',async t => {
  const ctx = audioFixture(t);
  let request;
  t.mock.method(globalThis,'fetch',(_, {signal})=>{
    request=signal;
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
  });
  const bank = createCPFootstepBank(ctx,{baseURL:'https://example.invalid/assets/audio/footsteps/'});
  t.after(()=>bank.dispose());
  await boundedAudioPreload(bank.ready,bank.cancelPreload,5);
  assert.ok(request.aborted);
  assert.equal(bank.diagnostics().state,'unavailable');
  assert.equal(bank.pick('agent','metal','left'),null);
});
