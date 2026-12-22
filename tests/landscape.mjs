import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import '../mods.js';
import { buffers, landscapeLimit } from '../maps/community/v2/landscape.js';

const mods = globalThis.ChokepointMods;
const image = path => readFileSync(new URL('../assets/launcher/'+path, import.meta.url), 'base64');
const pack = bytes => gzipSync(bytes).toString('base64');
const file = map => new File([JSON.stringify(map)], 'yard.cpmap');

// A square floor, two triangular faces and one RGBA texel. Reuse existing
// launcher images so even the positive example contains decodable artwork.
const points = [-12,0,-12, -12,0,12, 12,0,12, 12,0,-12];
const indices = [0,1,2, 0,2,3];
const raw = Buffer.concat([Buffer.from(new Float32Array(points).buffer),
  Buffer.from(new Uint16Array(indices).buffer), Buffer.from([160,180,200,255])]);
const art = {
  cover:image('vintage-maps/furnace.jpg'), poster:image('loading/posters/furnace.webp'),
  deck:image('loading/decks/furnace.webp'), ops:'navtac', mrc:'red_cell', first:'OPS',
  signal:'none', weather:'rain', haze:'#445566', landmark:['Cour','Yard']
};
function zone(x,z) {
  return {min:[x-2,-1,z-3],max:[x+2,2,z+3],cells:[[
    [1,0,0,x+2],[-1,0,0,2-x],[0,1,0,2],[0,-1,0,1],[0,0,1,z+3],[0,0,-1,3-z]
  ]]};
}
const team = x => ({starts:[-2,-1,0,1,2].map(z=>[x,0,z]),buyZones:[zone(x,0)]});
const group = () => ({kind:'group',name:'',pos:[0,0,0],rot:[0,0,0,1],scale:[1,1,1],visible:true,
  order:0,cast:false,receive:true,cull:true,children:[]});
const mesh = () => ({...group(),kind:'mesh',geometry:0,material:0});
function yard() {
  return {
    format:'cpmap/2',kit:'landscape/1',id:'mod-yard',author:'Artist',version:'1.0.0',
    names:{en:'Yard',fr:'Cour'},description:'Open air',variants:[{id:'defusal'}],visitorSalt:[1,2],
    world:{min:[-12,-2,-12],max:[12,5,12],bounds:[-12,12,-12,12],
      shadow:[[-10,-1,-10],[10,4,10],[-12,-2,-12],[12,5,12]]},
    presentation:{...art},
    terrain:{
      bounds:{min:[-12,-2,-12],max:[12,5,12]},playerStart:[-9,0,0,0],cameras:[[4,3,4,0,0,0]],
      collision:[{surface:'stone',positions:indices.flatMap(i=>points.slice(3*i,3*i+3))}],
      contacts:[],water:[],crates:[],teams:{OPS:team(-9),MRC:team(9)},sites:{A:zone(0,-6),B:zone(0,6)}
    },
    weather:{
      sun:{direction:[0,1,0],color:[1,1,1],intensity:2},
      sky:{zenith:[0,0,1],horizon:[1,1,1],horizonAway:[1,1,1],fog:[1,1,1]},
      tune:{flare:0,volSunScale:1,volSigma:0,volInteriorDustDensity:0,volFarHaze:0,
        grain:0,ca:0,bloom:0,vignette:0,lookSat:1,aoRadius:1,aoIntensity:1,aoStrength:1},
      rainFloor:0,wetness:0,postWetness:0,lamps:[],accents:[],river:null,puddles:[],thunder:null
    },
    finish:{sun:[0,1,0],color:[1,1,1],intensity:2,zenith:[0,0,1],horizon:[1,1,1],
      away:[1,1,1],haze:0,saturation:1,ao:[1,1,1]},
    audio:[{id:'rain',synth:'rain',position:[0,1,0],gain:0.2,range:8}],
    graphics:{
      lengths:[48,12,4],payload:pack(raw),crown:0,plants:[['grass',[2,0,1],1,1]],
      roots:[{...group(),children:[mesh()]},group(),group()],extras:[],
      geometry:[{attributes:{position:[0,3,'Float32Array',false],index:[1,1,'Uint16Array',false]},
        groups:[],fade:null}],
      textures:[{name:'paint',pixels:2,width:1,height:1,flip:false,srgb:true,wrap:[1001,1001],af:1,repeat:[1,1]}],
      materials:[{type:'MeshStandardMaterial',name:'floor',color:[1,1,1],emissive:null,normal:null,
        props:{roughness:1},maps:{map:0},rain:null,finish:null}]
    }
  };
}

function invalid(changes) {
  for (const change of changes) {
    const map=yard();
    change(map,map.graphics);
    assert.throws(()=>mods.parse(JSON.stringify(map)), /Invalid|requires exactly|Map id|Unsupported/, String(change));
  }
}

test('Landscape preview checks its typed data, artwork, identity and game link',async()=>{
  const source=JSON.stringify(yard()).padEnd(600*1024);
  const data=mods.parse(source);
  assert.deepEqual(Buffer.concat((await buffers(data)).map(b=>Buffer.from(b))),raw);
  const entry=await mods.preview(new File([source],'example.cpmap'));
  assert.equal(entry.hash,createHash('sha256').update(source).digest('hex'));
  assert.equal(entry.image,'data:image/jpeg;base64,'+art.cover);
  assert.equal(entry.vintageImage,entry.image);
  assert.equal(entry.variants[0].loading.deck,'data:image/webp;base64,'+art.deck);
  assert.equal(entry.variants[0].loading.poster,'data:image/webp;base64,'+art.poster);
  assert.equal(entry.variants[0].url,'chokepoint.html?map=mod-yard&variant=defusal');
  assert.throws(()=>mods.parse(source.replace('landscape/1','unsupported')),/512 KiB/);
  await assert.rejects(mods.preview({name:'large.cpmap',size:landscapeLimit+1}),/48 MiB/);
});

test('Only declared fields, typed presets and bounded raster images can enter the launcher',()=>{
  invalid([
    m=>m.id='mod-../invalid', m=>m.names.fr='<img>', m=>m.script='custom.js',
    m=>m.visitorSalt=[-1], m=>m.visitorSalt=Array(65).fill(0),
    m=>m.variants[0].url='https://example.invalid', m=>m.variants.push({id:'defusal'}),
    m=>m.presentation.poster=art.deck, m=>m.presentation.deck=art.poster,
    m=>m.presentation.poster='https://example.invalid/file', m=>m.presentation.cover=art.poster,
    m=>m.presentation.cover=art.cover.slice(0,-4), m=>m.presentation.deck='A'.repeat(350000),
    m=>m.presentation.cover='data:image/jpeg;base64,'+art.cover,
    m=>m.presentation.haze='url(x)', m=>m.presentation.ops='../unknown',
    m=>m.presentation.signal='custom', m=>m.presentation.landmark=['A','<a>']
  ]);
});

test('Terrain, storms, audio and lighting retain their budgets and mission boundaries',()=>{
  invalid([
    m=>m.world.bounds[0]=-20, m=>m.world.shadow[0]=[12,0,12], m=>m.finish.intensity=10,
    m=>m.terrain.teams.OPS.starts.pop(), m=>m.terrain.teams.MRC.starts[0]=[20,0,0],
    m=>m.terrain.sites.B=m.terrain.sites.A, m=>m.terrain.sites.A.cells[0][1][0]=0,
    m=>m.terrain.affinitySeeds={constructor:[0]}, m=>m.terrain.water=[{min:[2,2,2],max:[1,1,1]}],
    m=>m.terrain.collision[0].positions.pop(), m=>m.terrain.collision[0].surface='unknown',
    m=>m.terrain.collision[0].positions=Array(257).fill([0,0,0,1,0,0,1,0,1]).flat(),
    m=>m.weather.sun.direction=[1,0,0], m=>m.weather.sky.fragment='shader',
    m=>m.weather.lamps=Array(17).fill([0,0,0]), m=>m.weather.tune.bloom=1,
    m=>m.weather.puddles=[[0,0,2,3,1,0,1]], m=>m.audio[0].url='file.wav',
    m=>m.audio[0].gain=2, m=>m.audio[0].synth='other', m=>m.audio.push(m.audio[0])
  ]);
});

test('References, typed layouts, drawing and resource limits are checked before decompression',()=>{
  invalid([
    (_,g)=>g.lengths[0]=0, (_,g)=>g.lengths[0]=47, (_,g)=>g.lengths.push(8*1024*1024+1),
    (_,g)=>g.lengths=Array(15).fill(8*1024*1024), (_,g)=>g.crown=1,
    (_,g)=>g.textures[0].width=2, (_,g)=>g.textures[0].src='texture.jpg',
    (_,g)=>g.textures[0].wrap=[1000,1002], (_,g)=>g.plants[0][2]=-1,
    (_,g)=>g.materials[0].type='ShaderMaterial', (_,g)=>g.materials[0].props.onBeforeCompile='code',
    (_,g)=>g.materials[0].maps.map=8, (_,g)=>g.materials[0].maps.envMap=0,
    (_,g)=>g.materials[0].rain='river', (_,g)=>g.geometry[0].attributes.custom=[2,1,'Float32Array',false],
    (_,g)=>g.geometry[0].attributes.index[2]='Float32Array', (_,g)=>g.geometry[0].groups=[[5,2,0]],
    (_,g)=>g.roots[0].rot=[0,0,0,0], (_,g)=>g.roots[0].children[0].material=1,
    (_,g)=>g.roots[0].children[0].kind='rain', (_,g)=>g.roots[0].crate=0,
    (_,g)=>{for(let i=0;i<12;i++) g.roots[0]={...group(),children:[g.roots[0]]};}
  ]);
});

test('Lighting and wet-surface parameters agree with the selected material and climate',()=>{
  for (const type of ['MeshBasicMaterial','LineBasicMaterial']) {
    for (const props of [{emissive:[0,0,0]},{normal:[1,1]},{rain:'stone'}]) {
      const map=yard();
      Object.assign(map.graphics.materials[0],{type},props);
      assert.throws(()=>mods.validate(map),/material lighting/);
    }
  }
  const map=yard();
  const material=map.graphics.materials[0];
  material.rain='river';
  material.maps.normalMap=0;
  assert.throws(()=>mods.validate(map),/missing river/);
  map.weather.river={center:[0,0],bank:[2,4],crossing:[1,3],shade:[0,1,2,3]};
  assert.equal(mods.validate(map),map);
});

test('File preview rejects truncated or surplus bytes and unsafe vertex or index values',async()=>{
  const badFloat=Buffer.from(raw), badIndex=Buffer.from(raw);
  badFloat.writeFloatLE(NaN,0);
  badIndex.writeUInt16LE(4,48);
  for (const [bytes,error] of [
    [raw.subarray(1),/truncated graphics/], [Buffer.concat([raw,raw]),/inflated size/],
    [badFloat,/vertex/], [badIndex,/index/]
  ]) {
    const map=yard();
    map.graphics.payload=pack(bytes);
    await assert.rejects(mods.preview(file(map)),error);
  }
  const damaged=yard();
  damaged.graphics.payload='H4sI!!!!';
  await assert.rejects(mods.preview(file(damaged)));
});
