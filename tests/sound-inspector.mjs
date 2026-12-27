import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {soundCatalog, createTakeLoader} from '../engine/audio/inspector-catalog.js';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {shots, weaponGroups} from '../engine/simulation/sounds.js';

const base = new URL('../assets/audio/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path,base)));
const takes = await soundCatalog(read);
const byId = new Map(takes.map(t => [t.id,t]));

test('Each take has a stable review key, searchable labels and a complete set of sibling takes', async () => {
  assert.equal(byId.size, takes.length);
  for (const {id,source,item,cue,number,count,name,itemName,text} of takes) {
    assert.equal(id, [source,item,cue,number].join('/'));
    assert.ok(name && itemName && text.includes(id.toLowerCase()), id);
    assert.ok(number >= 1 && number <= count, id);
    for (let n=1; n<=count; n++) assert.equal(byId.get([source,item,cue,n].join('/'))?.count,count,id);
  }
  const shuffled = await soundCatalog(path => {
    const bank = read(path);
    const key = bank.weapons ? 'weapons' : 'clips';
    bank[key] = Object.fromEntries(Object.entries(bank[key]).reverse());
    return bank;
  });
  assert.deepEqual(new Map(shuffled.map(t => [t.id,t])), byId);
  for (const id of [...Object.keys(CP_WEAPON_DATA.items),'c4'])
    assert.ok(takes.some(t => t.category !== 'Backups' && t.text.includes(id)), id);
  for (const {id,category} of Object.values(CP_WEAPON_DATA.guns))
    assert.equal(takes.filter(t => t.category === category && t.item === id && t.cue === 'shot').length,5,id);
});

test('Every recorded cut matches the shipping file, manifest cue, rate and frame boundaries', () => {
  const expected = new Map();
  function add(file, bank, source, item, cue, offsets) {
    offsets.forEach(([start,length],i) => {
      expected.set([source,item,cue,i+1].join('/'),[file,bank.rate,bank.frames,start,length]);
    });
  }
  const pilots = read('proving/weapons.json'), arsenal = read('proving/arsenal.json');
  const handling = read('handling/handling.json'), impacts = read('proving/impacts.json');
  for (const [item,clips] of Object.entries(pilots.weapons))
    for (const [cue,offsets] of Object.entries(clips)) add('proving/weapons.wav',pilots,'weapons',item,cue,offsets);
  for (const [item,{frames,clips}] of Object.entries(arsenal.weapons))
    for (const [cue,offsets] of Object.entries(clips)) {
      const raw = item === 'moretti_auto12' && cue === 'shot' ? 'layer' : cue;
      add('proving/arsenal/'+item+'.wav',{frames,rate:arsenal.rate},'arsenal',item,raw,offsets);
    }
  for (const [key,offsets] of Object.entries(handling.clips)) {
    const [item,cue] = key.split('/');
    add('handling/handling.wav',handling,'handling',cue ? item+'_handling' : 'ballistic_shield',cue || key,offsets);
  }
  for (const [cue,offsets] of Object.entries(impacts.clips))
    add('proving/impacts.wav',impacts,'impacts','ricochet',cue,offsets);
  const recorded = takes.filter(t => t.file && !t.mix);
  assert.deepEqual(new Map(recorded.map(t => [t.id,[t.file,t.rate,t.frames,t.start,t.length]])),expected);
  const files = ['handling','proving'].flatMap(dir => readdirSync(new URL(dir+'/',base),{recursive:true})
    .filter(f => f.endsWith('.wav')).map(f => dir+'/'+f));
  assert.deepEqual(new Set(recorded.map(t => t.file)),new Set(files));
});

// A mono AudioBuffer stand-in. The shipped banks use uncompressed PCM16 WAV.
function context() {
  return {
    sampleRate:48000,
    createBuffer(numberOfChannels,length,sampleRate) {
      assert.equal(numberOfChannels,1);
      const data = new Float32Array(length);
      return {numberOfChannels,length,sampleRate,getChannelData:() => data,copyToChannel:src => data.set(src)};
    },
    decodeAudioData(bytes) {
      const wav = Buffer.from(bytes);
      assert.equal(wav.readUInt16LE(20),1);
      assert.equal(wav.readUInt16LE(34),16);
      const start = wav.indexOf('data')+8;
      const buffer = this.createBuffer(wav.readUInt16LE(22),wav.readUInt32LE(start-4)/2,wav.readUInt32LE(24));
      const samples = buffer.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i] = wav.readInt16LE(start+2*i)/32768;
      return buffer;
    }
  };
}

test('Procedural equipment, contact materials and fallback reports use distinct, audible game variants', async () => {
  const types = ['combat_knife_air','combat_knife_flesh','combat_knife_wall','combat_knife_backstab',
    'grenade_pin','grenade_throw','grenade_he','flash','smoke_pop','smoke_hiss','gear_switch',
    'c4_plant','c4_tick','c4_explode','c4_defuse','c4_defused','c4_planted',
    'hit_armor','hit_helmet','hit_flesh','hit_head','death','glassBreak','pickup','drop',
    'buy','buy_denied','buy_armor','buy_ammo','dry','scope','silencer','shield_block',
    'reload_magout','reload_magin','reload_bolt','reload_settle','reload_shell'];
  for (const type of ['impact','grenade_bounce','shell_bounce'])
    for (const material of ['water','metal','wood','glass','dirt','grate','vent','ladder','concrete'])
      types.push(type+'/'+material);
  for (const group of [...Object.keys(shots),'rh_45_covert_suppressed','kestrel_m4_suppressed'])
    types.push('shot/'+group);
  const ctx = context(), load = createTakeLoader(ctx,base), variants = new Set(), buffers = new Set();
  for (const take of takes.filter(t => t.event)) {
    const {type,surface,weapon,silenced} = take.event;
    const group = (weaponGroups[weapon] || 'rifle')+(silenced ? '_suppressed' : '');
    const key = type === 'shot' ? 'shot/'+group : surface ? type+'/'+surface : type;
    variants.add(key+'/'+take.number);
    const buffer = await load(take);
    assert.equal(buffer,globalThis.CPAudioSFX.buffer(ctx,take.event,take.number-1));
    assert.ok(!buffers.has(buffer),take.id);
    buffers.add(buffer);
    const data = buffer.getChannelData(0);
    assert.ok(data.every(Number.isFinite) && data.some(v => Math.abs(v) > .001),take.id);
  }
  assert.deepEqual(variants,new Set(types.flatMap(type =>
    (type === 'shot/shotgun' ? [1,2,3,4,5] : [1,2,3]).map(n => type+'/'+n))));
});

test('Recorded previews share downloads and the five Auto-12 mixes match the gameplay bank', async t => {
  const requests = new Set(), ctx = context(), load = createTakeLoader(ctx,base);
  t.mock.method(globalThis,'fetch', async url => {
    assert.ok(!requests.has(url.href),url.href);
    requests.add(url.href);
    return new Response(readFileSync(url));
  });
  const cuts = new Map();
  await Promise.all(takes.filter(t => t.file).map(async take => {
    const buffer = await load(take);
    cuts.set(take.id,buffer.getChannelData(0));
    if (!take.mix) {
      assert.equal(buffer.length,take.length,take.id);
      assert.equal(buffer.sampleRate,take.rate,take.id);
      assert.ok(cuts.get(take.id).some(v => v !== 0),take.id);
    }
  }));
  assert.equal(requests.size,new Set(takes.filter(t => t.file).map(t => t.file)).size);
  requests.clear();
  const bank = globalThis.createCPWeaponBank({}, {ctx}, new URL('proving/',base));
  t.after(() => bank.dispose());
  await bank.ready;
  assert.deepEqual(bank.diagnostics().failed,[]);
  const seen = new Set();
  for (let i=0;i<5;i++) {
    const actual = bank.pick({type:'shot',weapon:'moretti_auto12'},true);
    const n = bank.diagnostics().last.variant+1;
    seen.add(n);
    const preview = cuts.get('mix/moretti_auto12/shot/'+n);
    assert.deepEqual(preview,actual.getChannelData(0));
    assert.notDeepEqual(preview,cuts.get('arsenal/moretti_auto12/layer/'+n));
    assert.notDeepEqual(preview,(await load(byId.get('synth/moretti_12g/shot/'+n))).getChannelData(0));
  }
  assert.equal(seen.size,5);
});

test('Retry a failed download and round both clip boundaries at the device rate', async t => {
  const scale = 44100/24000, round = n => Math.round(n*scale);
  const take = takes.find(t => t.source === 'handling' && round(t.start)+round(t.length) !== round(t.start+t.length));
  const ctx = context(), source = ctx.createBuffer(1,round(take.frames),44100);
  const from = round(take.start), to = round(take.start+take.length);
  source.getChannelData(0).fill(1,from,to);
  ctx.decodeAudioData = () => source;
  let attempts = 0;
  t.mock.method(globalThis,'fetch',async () => new Response(null,{status:++attempts === 1 ? 503 : 200}));
  const load = createTakeLoader(ctx,base);
  await assert.rejects(load(take),/503/);
  const clip = await load(take);
  assert.equal(clip.sampleRate,44100);
  assert.equal(clip.length,to-from);
  assert.ok(clip.getChannelData(0).every(v => v === 1));
  assert.equal(attempts,2);
});

test('Reject unexpected bank versions, missing gunshots and out-of-bounds cuts', async () => {
  function catalog(mutate) {
    return soundCatalog(path => {
      const data = read(path);
      if (path === 'proving/weapons.json') mutate(data);
      return data;
    });
  }
  await assert.rejects(catalog(bank => bank.version++), /Unexpected audio bank/);
  await assert.rejects(catalog(bank => delete bank.weapons.kz_47.shot), /Missing gunshots/);
  await assert.rejects(catalog(bank => bank.weapons.kz_47.shot.pop()), /Missing takes/);
  await assert.rejects(catalog(bank => bank.weapons.kz_47.shot[0] = [bank.frames,1]), /Invalid shot/);
});
