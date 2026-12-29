import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { square, artwork, blocks, raw, group, mesh, pack, file } from './district-fixture.js';
import { gzipSync } from 'node:zlib';
import '../mods.js';
import { districtBlocks, districtEdition, districtLimit, validateDistrict } from '../maps/community/v2/district.js';
import { finishes } from '../maps/community/v2/mineral.js';

const mods = globalThis.ChokepointMods;
// For atlas parsing, use a small rectangle of a bundled WebP as a stand-in
// for each sprite. This exercises real image dimensions without new assets.
function withSolo() {
  const m=square(),types={},sheets={};
  m.variants.push({id:'standard',group:'solo',names:{en:'Relay',fr:'Relais'}});
  m.presentation.relays=[1,2,3].map(n=>['Relais '+n,'Relay '+n]);
  for (const n of [1,2,3]) {
    m.terrain.relays.push({id:'r'+n,pos:[0,0,n],label:'Relay '+n,yaw:0,zone:'plaza'});
    m.graphics.tree[0].children.push(group('relay_node',[group('relay_dynamic',[mesh(),group(),group()])]));
  }
  function rig(name,elevations,poses) {
    types[name]={span:1,center:0,elevations,poses,sheets:elevations.map(angle=>{
      const file=name+'-'+angle+'.webp';
      sheets[file]=artwork.deck;
      return {width:1672,height:310,file,frames:Array.from({length:96},()=>[0,0,8,8,0,0])};
    })};
  }
  rig('hound',[-35,0,35,75],['stand','walk0','walk1','walk2','walk3','brace','collapse','wreck']);
  rig('gull',[-82,-48,-16,16,48,82],['hover0','hover1','hover2','hover3','lost0','lost1','lost2','lost3']);
  m.robots={atlas:{cell:8,directions:12,types},sheets};
  return m;
}

function invalid(changes,fixture=square) {
  for (const change of changes) {
    const m=fixture(),g=m.graphics;
    change(m,g,g.materials[0],g.tree[0].children[0]);
    assert.throws(()=>mods.validate(m),/Invalid|Map id|Unsupported/,String(change));
  }
}

test('District import validates binary blocks and preserves artwork for both game links',async()=>{
  const source=JSON.stringify(withSolo()),data=mods.parse(source);
  const unpacked=await districtBlocks(data);
  assert.deepEqual(Buffer.concat(unpacked.map(b=>Buffer.from(b))),raw);
  const entry=await mods.preview(new File([source],'square.cpmap'));
  assert.equal(entry.hash,createHash('sha256').update(source).digest('hex'));
  assert.equal(entry.image,'data:image/jpeg;base64,'+artwork.cover);
  assert.deepEqual(entry.variants.map(v=>v.group),['hostage','solo']);
  for (const v of entry.variants) {
    assert.equal(v.loading.poster,'data:image/webp;base64,'+artwork.poster);
    assert.equal(v.loading.deck,'data:image/webp;base64,'+artwork.deck);
    assert.equal(v.url,'chokepoint.html?map=mod-square&variant='+v.id);
  }
  assert.equal((await mods.preview(file(square()))).variants.length,1);
  await assert.rejects(mods.preview({name:'large.cpmap',size:districtLimit+1,arrayBuffer:()=>assert.fail()}),/96 MiB/);
});

test('Districts exclude code, remote assets, undeclared fields and mismatched image formats',()=>{
  invalid([
    m=>m.id='mod-../square', m=>m.script='custom.js', m=>m.variants[0].url='https://example.invalid',
    m=>m.presentation.poster=artwork.deck, m=>m.presentation.deck=artwork.poster,
    m=>m.presentation.poster='https://example.invalid/art', m=>m.presentation.cover=artwork.poster,
    m=>m.presentation.cover=artwork.cover.slice(0,-4), m=>m.presentation.haze='url(x)',
    m=>m.terrain.audio[0].url='sound.ogg', m=>m.terrain.audio[0].clip='YWJj',
    (_,g)=>g.textures[0].src='texture.png', (_,g)=>g.attribute='x;otherIrradiance',
    (_,g,r)=>r.type='ShaderMaterial', (_,g,r)=>r.props.onBeforeCompile='code',
    (_,g,r)=>r.vertexShader='shader', (_,g,r,o)=>o.onBeforeRender='code'
  ]);
});

test('District rescue and optional solo missions check teams, props, poses and relay counts',()=>{
  invalid([
    m=>m.world.bounds[0]=-24, m=>m.world.shadow[0]=[10,0,0], m=>m.terrain.teams.OPS.pop(),
    m=>m.terrain.hostages.push([1,0,0],[2,0,0]), m=>m.terrain.hostages.splice(0,2),
    m=>m.terrain.guards.pop(), m=>m.terrain.rescue[0]=[22,0,0], m=>m.terrain.pool=['missing'],
    m=>m.terrain.collision[0].positions.pop(), m=>m.terrain.affinitySeeds={constructor:[0]},
    m=>m.terrain.audio[0].gain=2, m=>m.terrain.visitor.hostage=[256], m=>m.robots={}
  ]);
  invalid([
    m=>m.variants[1].group='hostage', m=>m.variants[1].names.fr='<a>', m=>m.terrain.relays.pop(),
    m=>m.presentation.relays.pop(), m=>m.robots.atlas.directions=8,
    m=>m.robots.atlas.types.gull.sheets[0].frames[0][2]=9,
    m=>m.robots.atlas.types.hound.sheets[0].width=1673,
    m=>m.robots.sheets['hound-0.webp']='https://example.invalid/sprite'
  ],withSolo);
});

test('District textures, materials and lighting use bounded engine presets',()=>{
  invalid([
    m=>m.sun=[1,0,0], (_,g)=>g.initial.tune.adaptTau=0, (_,g)=>g.final.tune.minExposure=3,
    (_,g)=>g.parameters.pop(), (_,g)=>g.parameters[0]=NaN, (_,g)=>g.parameters[0]=1025,
    (_,g)=>g.textures[0].width=2, (_,g)=>g.textures[0].height=2049,
    (_,g)=>g.textures[0].props.minFilter=1008, (_,g)=>g.textures[0].props.wrapS=1002,
    (_,g,r)=>r.program=finishes.length, (_,g,r)=>r.maps.map=1, (_,g,r)=>r.maps.envMap=0,
    (_,g,r)=>r.maps.map=-3, (_,g,r)=>r.uniforms.push(['number',0]),
    (_,g,r)=>r.vectors.color=[0,Infinity,0], (_,g,r)=>r.initial={...r,name:'other'}
  ]);
});

test('District geometry checks typed arrays, references, bounds and scene budgets before inflation',()=>{
  invalid([
    (_,g)=>g.sizes[0]=0, (_,g)=>g.sizes[0]=47, (_,g)=>g.sizes.push(16*1024*1024+1),
    (_,g)=>g.sizes.push(...Array(16).fill(16*1024*1024)), (_,g)=>g.payload='xxxx',
    (_,g)=>g.geometry[0].shape.index[2]='Float32Array', (_,g)=>g.geometry[0].shape.position[1]=4,
    (_,g)=>g.geometry[0].shape.custom=[0,3,'Float32Array',false], (_,g)=>g.geometry[0].groups=[[4,3,0]],
    (_,g)=>g.geometry[0].fade=[0,3,'Float32Array',false], (_,g)=>g.tree[0].rot=[0,0,0,0],
    (_,g,r,o)=>o.material=1, (_,g,r,o)=>o.geometry=1, (_,g,r,o)=>o.kind='Custom',
    (_,g,r,o)=>{o.instances=[0,16,'Float32Array',false];o.count=1;},
    (_,g)=>g.tree[0].children[1].cast=true,
    (_,g)=>{for(let i=0;i<12;i++)g.tree[0]=group('',[g.tree[0]]);}
  ]);
});

test('District import rejects corrupt, truncated, oversized and invalid numerical payloads',async()=>{
  const badIndex=Buffer.from(raw),badFloat=Buffer.from(raw),badChecksum=gzipSync(raw);
  badIndex.writeUInt16LE(4,blocks.slice(0,3).reduce((n,b)=>n+b.byteLength,0));
  badFloat.writeFloatLE(NaN,0);
  badChecksum[badChecksum.length-8]^=1;
  for (const [payload,error] of [
    [pack(raw.subarray(1)),/truncated graphics/],
    [pack(Buffer.concat([raw,Buffer.alloc(1)])),/inflated size/],
    [pack(badFloat),/finite vertex/], [pack(badIndex),/vertex index/],
    [badChecksum.toString('base64'),Error]
  ]) {
    const m=square();
    m.graphics.payload=payload;
    assert.equal(mods.validate(m),m);
    await assert.rejects(mods.preview(file(m)),error);
  }
  assert.throws(()=>validateDistrict(square(),blocks.map(b=>b.buffer).slice(1)),/buffer size/);
});

import * as sand from '../maps/community/v2/sand.js';
function soloOnly(){
  const m=withSolo(),g=m.graphics,t=m.terrain;
  m.variants.shift();
  m.climate='sandstone';
  for(const key of ['vantage','pool','lamps','animals','destructibles','teams','rescue','hostages','guards','radius','cast'])
    delete t[key];
  Object.assign(t,{visitor:[1],doors:[],buttons:[],ladders:[],audio:[],
    enemySpawns:Array.from({length:7},(_,i)=>[i?'ground':'air','plaza',[i,1,0]])});
  g.parameters=Array(sand.parameterCount).fill(1);
  const basic=g.materials[0];
  const program=type=>sand.finishes.findIndex(([name,,,u])=>name===type&&!u.length);
  basic.program=program(basic.type);
  const {wireframe,aoMapIntensity,reflectivity,...props}=basic.props;
  const type='SpriteMaterial';
  g.materials.push({...basic,type,program:program(type),props:{...props,sizeAttenuation:true,rotation:0,blending:2}});
  const children=g.tree[0].children;
  const [lamp]=children.splice(1,1);
  const lights=Array.from({length:4},(_,i)=>({...lamp,name:'lamp-'+i}));
  const halos=lights.map((_,i)=>({...group('light-'+i),kind:'Sprite',material:1,center:[.5,.5]}));
  children.push(group('lights',[...lights,...halos]));
  return m;
}

test('Standalone solo package keeps a single playable variant with embedded artwork and local lights',async()=>{
  const data=mods.parse(JSON.stringify(soloOnly()));
  await districtBlocks(data);
  assert.deepEqual(data.variants.map(v=>v.group),['solo']);
  invalid([
    m=>m.variants.push({id:'hostage',group:'hostage'}),
    m=>m.terrain.buttons.push({target:'missing',min:[0,0,0],max:[1,1,1],delay:1}),
    m=>m.terrain.enemySpawns.shift(),
    m=>m.terrain.relays[0].zone='missing',
    (m,g)=>g.tree[0].children.at(-1).children.shift(),
    (m,g)=>g.tree[0].children.at(-1).children.at(-1).material=0,
    (m,g)=>g.materials[1].props.rotation=500,
    (m,g)=>g.materials[1].maps.map='https://example.invalid/light.png',
    (m,g)=>g.textures[0].props.type=1015,
    (m,g)=>g.geometry[0].shape.leafBreeze=[0,3,'Float32Array',false],
    (m,g)=>g.parameters[0]='0.0);',
  ],soloOnly);
});

import * as dune from '../maps/community/v2/dune.js';
import {desertTerrain} from './desert-fixture.js';
function twoEditions(){
  const {graphics,sun,colors,robots,...m}=square();
  graphics.tree.pop();
  graphics.tree[0].children.push(...['box_a','box_b'].map(id=>group(id,[mesh()])));
  graphics.parameters=Array(dune.parameterCount).fill(1);
  graphics.materials[0].program=dune.finishes.findIndex(([type])=>type==='MeshBasicMaterial');
  graphics.attribute=null;
  const weather={sky:'clear',label:'sun',lamps:[0],dust:[],volume:null};
  const edition={graphics,sun,colors,weather};
  return {...m,terrain:desertTerrain(),climate:'sandstone',
    variants:['defusal','remaster'].map((id,i)=>({
      id,group:'defusal',objective:'defusal',
      names:i?{en:'Remastered',fr:'Remastérisée'}:{en:'Standard',fr:'Standard'}
    })),editions:[edition,structuredClone(edition)]};
}
test('Two visual editions share one defusal terrain and support time and weather options',async()=>{
  const m=twoEditions();
  const preview=await mods.preview(file(m));
  assert.equal(preview.timeOfDay,true);
  assert.equal(preview.sandstorm,true);
  assert.ok(preview.variants.every(v=>v.loading.arid));
  assert.deepEqual(preview.variants.map(v=>v.id),['defusal','remaster']);
  const selected=await districtBlocks(m,0);
  assert.equal(selected.length,m.editions[0].graphics.sizes.length);
  m.editions[1].graphics.sizes[0]+=12;
  await assert.rejects(mods.preview(file(m)));
});
test('Import rejects mismatched editions, duplicate IDs and invalid labels',()=>{
  for(const mutate of [
    m=>m.variants[1].id='defusal',m=>m.variants[0].names.fr='<script>',
    m=>m.variants[1].objective='hostage',m=>m.editions.pop(),
    m=>m.editions[1].graphics.tree[0].children.pop(),
    m=>m.editions[0].weather.lamps.push(42),
    m=>m.editions[1].url='https://example.invalid',
    m=>m.editions[0].graphics.materials[0].maps.map=-4
  ]){
    const m=twoEditions();
    mutate(m);
    assert.throws(()=>mods.validate(m),/Invalid/);
  }
});

import * as sheltered from '../maps/community/v2/sheltered.js';
import {ruralTerrain} from './rural-fixture.js';

function mountain(){
  const {graphics:g,sun,colors,...m}=withSolo();
  m.climate='alpine';
  m.soloSaturation=1;
  m.variants[1].id='restored';
  m.variants.push({id:'remaster',group:'solo',names:{en:'Updated',fr:'Moderne'}});
  m.terrain=ruralTerrain();
  g.parameters=Array(sheltered.parameterCount).fill(1);
  g.materials[0].program=sheltered.finishes.findIndex(([type,,,u])=>type==='MeshBasicMaterial'&&!u.length);
  const root=g.tree[0],lamp=root.children[1];
  root.children[1]=group('pool',Array.from({length:4},(_,i)=>({...lamp,name:'pool'+i})));
  const weather={exterior:1,interior:1,lamps:[[1,2,3,1,1,1,1,3]],lampGroup:1,mist:null,probe:null};
  const edition={graphics:g,weather,sun,colors};
  m.editions=[edition,structuredClone(edition)];
  return m;
}
test('Three rescue and solo variants share two bounded graphics packages without sandstorms',async()=>{
  const m=mountain();
  const entry=await mods.preview(file(m));
  assert.deepEqual(entry.variants.map(v=>v.id),['hostage','restored','remaster']);
  assert.ok(!entry.sandstorm&&!entry.timeOfDay);
  assert.ok(entry.variants.every(v=>!v.loading.arid));
  const blocks=await districtBlocks(m,1);
  assert.equal(blocks.length,m.editions[1].graphics.sizes.length);
  const g=m.editions[1].graphics;
  Object.assign(g.textures[0].props,{type:1016,colorSpace:'',minFilter:1003,magFilter:1003});
  g.sizes[4]=8;
  g.payload=pack(Buffer.concat([raw.subarray(0,-4),Buffer.from([0,124,0,0,0,0,0,0])]));
  await assert.rejects(mods.preview(file(m)),/finite/);
});
test('Mountain editions reject dynamic scripts and mismatched lighting or mission data',()=>{
  for(const change of [
    m=>m.variants[2].id='restored',m=>m.variants[2].group='defusal',
    m=>m.variants[1].names.fr='<img>',m=>m.soloSaturation=-1,
    m=>m.editions[1].graphics.program='custom',m=>m.editions[0].weather.probe={},
    m=>m.editions[0].graphics.materials[0].room=false,
    m=>m.editions[0].graphics.materials[0].room={program:'custom'},
    m=>m.editions[0].graphics.materials[0].base='custom',m=>m.editions[1].graphics.tree[0].children.pop()
  ]){
    const m=mountain();change(m);
    assert.throws(()=>mods.validate(m),/Invalid|Unsupported|Duplicate/,String(change));
  }
});

import * as studio from '../maps/community/v2/studio.js';
import {loftTerrain} from './loft-fixture.js';

function studioFloor(){
  const {robots,...m}=square();
  m.terrain=loftTerrain();
  m.climate='loft';
  m.weather={fixtures:[[0,2,0],[1,2,1]],ambient:[],bounce:[0xffffff,0xcccccc,1],
    light:[1,.8,.5,6],idle:0xffffff};
  const g=m.graphics;
  g.parameters=Array(studio.parameterCount).fill(2);
  g.attribute=null;
  g.materials[0].program=studio.finishes.findIndex(([kind,,,names])=>kind==='MeshBasicMaterial'&&!names.length);
  const children=g.tree[0].children;
  children.push({...children[1],name:'lamp2'});
  for(const part of [...m.terrain.doors,...m.terrain.breakables])children.push(group(part.id,[mesh()]));
  return m;
}

test('Snowy rescue accepts one team mission and bounded lights',async()=>{
  const entry=await mods.preview(file(studioFloor()));
  assert.deepEqual(entry.variants.map(v=>v.group),['hostage']);
  assert.ok(!entry.timeOfDay&&!entry.sandstorm);
  for(const change of [
    m=>m.weather.fixtures[0].push('script'),m=>m.variants[0].group='solo',
    m=>m.graphics.tree[0].children.splice(1,1),m=>m.graphics.parameters[0]=NaN,
    m=>m.graphics.materials[0].program=studio.finishes.length,m=>m.weather.idle=-10,
    m=>m.terrain.audio[0].script='url'
  ]){
    const m=studioFloor();change(m);
    assert.throws(()=>mods.validate(m),/Invalid/,String(change));
  }
});

import * as ceramic from '../maps/community/v2/ceramic.js';
import {factoryTerrain,railTerrain} from './factory-fixture.js';

function courtyard(){
  const {robots,...m}=square();
  m.terrain=factoryTerrain();
  m.variants=[{id:'defusal',group:'defusal'}];
  m.climate='clay';
  m.weather={sources:[[0,2,0],[1,2,1],[-1,2,0],[1,2,0]],color:[1,.5,.2],power:9,radius:12,fade:1.8};
  const g=m.graphics;
  g.parameters=Array(ceramic.parameterCount).fill(2);
  g.attribute=null;
  g.materials[0].program=ceramic.finishes.findIndex(([kind,,,names])=>kind==='MeshBasicMaterial'&&!names.length);
  const children=g.tree[0].children;
  for(let i=1;i<4;i++)children.push({...children[1],name:'lamp'+i});
  return m;
}

test('Courtyard defusal requires light groups and bounded built-in finishes',async()=>{
  const entry=await mods.preview(file(courtyard()));
  assert.deepEqual(entry.variants.map(v=>v.group),['defusal']);
  assert.ok(!entry.timeOfDay&&!entry.sandstorm);
  for(const change of [
    m=>m.weather.sources[0][0]=Infinity,m=>m.variants[0].group='hostage',
    m=>m.graphics.tree[0].children.pop(),m=>m.graphics.parameters[0]='custom',
    m=>m.graphics.materials[0].program=ceramic.finishes.length,
    m=>m.weather.color[0]=NaN,m=>m.terrain.audio[0].synth='script'
  ]){
    const m=courtyard();change(m);
    assert.throws(()=>mods.validate(m),/Invalid/,String(change));
  }
});

import * as ochre from '../maps/community/v2/ochre.js';
import {oasisTerrain} from './oasis-fixture.js';

function pairedMissions(){
  const m=withSolo(),g=m.graphics;
  m.terrain=oasisTerrain();
  m.variants[0]={id:'defusal',group:'defusal'};
  m.climate='sandstone';
  m.weather={sky:'cirrus',label:'sand',lamps:[0],initial:[[2,12]],dust:[],volume:null};
  m.soloSaturation=1.01;
  m.teamDetail=g.tree[0].children.push(mesh())-1;
  g.parameters=Array(ochre.parameterCount).fill(1);
  g.materials[0].program=ochre.finishes.findIndex(([kind,,,names])=>kind==='MeshBasicMaterial'&&!names.length);
  return m;
}

test('One arid scene supports both missions and a defusal-only detail',async()=>{
  const entry=await mods.preview(file(pairedMissions()));
  assert.deepEqual(entry.variants.map(v=>v.group),['defusal','solo']);
  assert.ok(entry.sandstorm&&entry.timeOfDay);
  invalid([
    m=>m.variants.pop(),m=>m.teamDetail=-1,m=>m.teamDetail=1,m=>m.teamDetail=5000,
    m=>m.graphics.tree[0].children[m.teamDetail].late=true,
    m=>m.soloSaturation=Infinity,m=>m.weather.initial[0]=null,
    m=>m.presentation.relays.pop(),m=>m.terrain.relays.pop()
  ],pairedMissions);
});

import * as freight from '../maps/community/v2/freight.js';
function railYard(){
  const m=courtyard(),g=m.graphics;
  m.climate='rail';
  m.terrain=railTerrain();
  m.weather={lamps:[[0,3,0]],hum:[[0,2,0]],wind:[],triggers:[]};
  g.parameters=Array(freight.parameterCount).fill(2);
  g.materials[0].program=freight.finishes.findIndex(([type])=>type==='MeshBasicMaterial');
  const clearance=new Float32Array([0,.2,.2,.4]);
  g.geometry[0].shape.clearance=[g.sizes.length,1,'Float32Array',false];
  g.sizes.push(clearance.byteLength);
  g.payload=pack(Buffer.concat([raw,Buffer.from(clearance.buffer)]));
  return m;
}

test('Freight yards keep surface clearance and a bounded jump in a single team mission',async()=>{
  const entry=await mods.preview(file(railYard()));
  assert.deepEqual(entry.variants.map(v=>v.group),['defusal']);
  assert.ok(!entry.timeOfDay&&!entry.sandstorm);
  invalid([
    m=>m.terrain.connector.lanes=1e4,m=>m.terrain.connector.upper[1]=NaN,
    m=>m.weather.triggers.push({id:'callback'}),m=>m.weather.wind.push([1,2,Infinity]),
    m=>m.graphics.geometry[0].shape.clearance[0]=0,
    m=>m.graphics.geometry[0].shape.clearance[1]=2,
    m=>m.graphics.tree[0].children.pop()
  ],railYard);
});

test('Variant IDs select the right edition when several graphics packs are installed',async()=>{
  const arid=twoEditions(),alpine=mountain();
  for(const [map,expected] of [[arid,[0,1]],[alpine,[0,1,0]]]){
    for(const [index,variant] of map.variants.entries()){
      const edition=districtEdition(map,variant.id);
      assert.equal(edition,expected[index]);
      const blocks=await districtBlocks(map,edition);
      assert.equal(blocks.length,map.editions[edition].graphics.sizes.length);
    }
    assert.throws(()=>districtEdition(map,'unknown'),/Invalid district variant/);
  }
  assert.equal(districtEdition(pairedMissions(),'defusal'),undefined);
});
