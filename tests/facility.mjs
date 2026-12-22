import test from 'node:test';
import assert from 'node:assert/strict';
import { square, artwork, group, mesh, pack, raw, file } from './district-fixture.js';
import { finishes, parameterCount } from '../maps/community/v2/alloy.js';
import * as mill from '../maps/community/v2/mill.js';
import { alpineSky } from '../maps/community/v2/alpine-sky.js';
import { districtBlocks } from '../maps/community/v2/district.js';
import '../mods.js';

const mods=globalThis.ChokepointMods;
const contacts=new Float32Array([0,.25,.75,1]);
const payload=Buffer.concat([raw,Buffer.from(contacts.buffer)]);

function zone(x,z) {
  return {min:[x-2,-1,z-3],max:[x+2,2,z+3],cells:[[
    [1,0,0,x+2],[-1,0,0,2-x],[0,1,0,2],[0,-1,0,1],[0,0,1,z+3],[0,0,-1,3-z]
  ]]};
}
const team=x=>({starts:[-2,-1,0,1,2].map(z=>[x,0,z]),buyZones:[zone(x,0)]});
const moving=(id,x)=>({id,min:[x,0,0],max:[x+1,2,.2],positions:[x,0,0,x+1,0,0,x+1,2,.2]});

// A miniature industrial site with a single gate, window and ladder.
function facility() {
  const map=square(),g=map.graphics;
  delete map.robots;
  map.description='Defend two work areas';
  map.variants=[{id:'defusal',group:'defusal'}];
  map.climate='harbour';
  map.presentation.signal='packets';
  map.peaks=[0,1,2].map(i=>[[-1,.15+i*.03,.4,.5],[1,.32,.4,.6]]);
  map.lamps=[[-3,2,2],[4,3,2],[0,3,-1]];
  const {bounds,cameras,collision,playerStart}=map.terrain;
  map.terrain={
    bounds,cameras,collision,playerStart,contacts:[],water:[],crates:[],visitor:[1],affinitySeeds:{},
    teams:{OPS:team(-9),MRC:team(9)},sites:{A:zone(0,-6),B:zone(0,6)},
    breakables:[{...moving('pane',-2),site:'A',glass:true,health:25}],
    doors:[{...moving('gate',2),axis:[1,0,0],speed:2,distance:1,wait:.5,
      triggers:[{min:[1,0,-1],max:[4,2,1]}]}],
    ladders:[{min:[-1,0,3],max:[1,3,3.2]}],
    hazards:[{min:[-5,0,-5],max:[-4,1,-4],damage:10}],
    audio:[{id:'breeze',position:[1,1,0],synth:'wind',gain:.5,range:10}]
  };
  g.attribute='yardFoot';
  g.parameters=Array(parameterCount).fill(1);
  g.materials[0].program=finishes.findIndex(([type,,,uniforms])=>
    type==='MeshBasicMaterial' && !uniforms.length);
  g.tree[0].children=[mesh(),group('gate',[mesh()]),group('pane',[mesh()]),
    ...Array.from({length:4},()=>({...group(),kind:'PointLight',color:[1,1,1],power:0,distance:9,decay:2}))];
  g.geometry[0].shape.contact=[g.sizes.length,1,'Float32Array',false];
  g.sizes.push(contacts.byteLength);
  g.payload=pack(payload);
  return map;
}

function floorFinish(m) {
  const material=m.graphics.materials[0];
  material.type='MeshStandardMaterial';
  material.floor=true;
  material.program=finishes.findIndex(([type,,,names])=>type===material.type &&
    names.length===1 && names[0]==='uPanelGlow');
  material.uniforms=[['texture',0]];
  delete material.props.reflectivity;
  Object.assign(material.props,{roughness:.8,metalness:0,envMapIntensity:1,emissiveIntensity:1,
    flatShading:false,bumpScale:1,normalMapType:0});
  Object.assign(material.vectors,{emissive:[0,0,0],normalScale:[1,1]});
  return m;
}

function reject(changes,fixture=facility) {
  for (const change of changes) {
    const m=fixture(),g=m.graphics,r=g.tree[0].children;
    change(m,m.terrain,g,r);
    assert.throws(()=>mods.validate(m),/Invalid/,String(change));
  }
}

test('Facility preview preserves package artwork and decodes the contact layer',async()=>{
  const map=facility(),data=mods.parse(JSON.stringify(map));
  const blocks=await districtBlocks(data);
  assert.deepEqual(new Float32Array(blocks.at(-1)),contacts);
  const entry=await mods.preview(file(map));
  assert.equal(entry.image,'data:image/jpeg;base64,'+artwork.cover);
  assert.equal(entry.variants.length,1);
  const [mission]=entry.variants;
  assert.equal(mission.id,'defusal');
  assert.equal(mission.group,'defusal');
  assert.equal(mission.loading.signal,'packets');
  assert.equal(mission.loading.poster,'data:image/webp;base64,'+artwork.poster);
  assert.equal(mission.loading.deck,'data:image/webp;base64,'+artwork.deck);
  assert.equal(mission.defaultBots,'tactical');
  // A map can keep the pool inactive and supply a separate material for probes.
  map.lamps=[];
  map.graphics.tree[0].children[0].probeMaterial=0;
  delete map.graphics.geometry[0].shape.normal;
  delete map.graphics.geometry[0].shape.uv;
  assert.equal(mods.validate(map),map);
  const floor=floorFinish(facility());
  assert.equal(mods.validate(floor),floor);
  await mods.preview(file(floor));
});

test('Facility sky restricts angles and emits only bounded numerical ridge data',()=>{
  const m=facility();
  m.peaks[0][0]=[-Math.PI,.1,.15,Math.PI];
  m.peaks[0][1]=[Math.PI,.2,Math.PI,.12];
  assert.equal(mods.validate(m),m);
  const sky=alpineSky(m.peaks);
  assert.match(sky,/alpinePeak\(a, -3\.1415927, 0\.1000000,/);
  assert.equal(sky.match(/alpinePeak\(a,/g).length,6);
  reject([
    m=>m.peaks.pop(), m=>m.peaks[0].pop(), m=>m.peaks[1]=Array(13).fill([1,1,1,1]),
    m=>m.peaks[0][0][0]=Math.PI+.01, m=>m.peaks[0][0][0]=-Math.PI-.01,
    m=>m.peaks[1][0][1]=Infinity, m=>m.peaks[2][0][2]=0,
    m=>m.peaks[2][1][3]=-1, m=>m.peaks[1][0][3]='0.5); discard;',
    m=>m.sun[1]=0, m=>m.colors[1]=[0,1,5], m=>m.climate='limestone',
    m=>m.variants.push({id:'standard',group:'solo'}), m=>m.robots=null
  ]);
});

test('Facility lights belong to the four immediate pool slots',()=>{
  reject([
    m=>m.lamps=Array(257).fill([1,2,3]), m=>m.lamps[0]=[1,2], m=>m.lamps[0][2]=NaN,
    (m,t,g,r)=>r.pop(), (m,t,g,r)=>r.push({...r[3]}), (m,t,g,r)=>r[3].late=true,
    (m,t,g,r)=>r[1].children.push(r.pop()), (m,t,g,r)=>r[3].power=-1,
    (m,t,g,r)=>r[3].distance=Infinity, (m,t,g,r)=>r[3].cast=true
  ]);
});

test('Facility contact geometry and material programs require matching layouts',async()=>{
  reject([
    (m,t,g)=>g.attribute='yardIrradiance', (m,t,g)=>g.parameters.pop(),
    (m,t,g)=>g.geometry[0].shape.contact[1]=3,
    (m,t,g)=>g.geometry[0].shape.contact[0]=2,
    (m,t,g)=>g.geometry[0].shape.irradiance=g.geometry[0].shape.normal,
    (m,t,g)=>g.materials[0].floor=true, (m,t,g,r)=>r[0].probeMaterial=1,
    (m,t,g)=>g.materials[0].program=finishes.length,
    (m,t,g)=>g.materials[0].fragmentShader='void main(){}'
  ]);
  reject([
    (m,t,g)=>g.materials[0].floor=false, (m,t,g)=>g.materials[0].uniforms=[['texture',1]],
    (m,t,g)=>g.materials[0].uniforms=[['number',0]]
  ],()=>floorFinish(facility()));
  const map=facility(),bad=Buffer.from(payload);
  bad.writeFloatLE(Infinity,raw.length);
  map.graphics.payload=pack(bad);
  await assert.rejects(mods.preview(file(map)),/finite vertex/);
});

test('Factory terrain checks site cells, teams, hazards, ladders and emitters',()=>{
  reject([
    (m,t)=>t.playerStart[3]=7, (m,t)=>t.visitor=[256], (m,t)=>t.teams.OPS.starts.pop(),
    (m,t)=>t.teams.MRC.buyZones=[], (m,t)=>t.sites.B=t.sites.A,
    (m,t)=>t.sites.A.cells[0][0][0]=2, (m,t)=>t.contacts=[{url:'file'}],
    (m,t)=>t.collision[0].positions.pop(), (m,t)=>t.affinitySeeds={constructor:[1]},
    (m,t)=>t.ladders[0].max[2]=6, (m,t)=>t.ladders[0].max[1]=.1,
    (m,t)=>t.hazards[0].damage=-1, (m,t)=>t.hazards[0].effect='script',
    (m,t)=>t.audio[0].synth='https://example.invalid/audio',
    (m,t)=>t.audio.push(t.audio[0]), (m,t)=>t.audio[0].range=0
  ]);
});

test('Factory moving parts require unique groups, bounded triangles and valid motion',()=>{
  reject([
    (m,t)=>t.doors[0].id='missing', (m,t)=>t.breakables[0].id=t.doors[0].id,
    (m,t,g,r)=>r[1].late=true, (m,t,g,r)=>r[2].children=[],
    (m,t,g,r)=>r.push(group('gate',[mesh()])),
    (m,t)=>t.breakables[0].health=0, (m,t)=>t.breakables[0].site='C',
    (m,t)=>t.breakables[0].glass=1, (m,t)=>t.breakables[0].positions.pop(),
    (m,t)=>t.doors[0].axis=[1,0,1], (m,t)=>t.doors[0].distance=0,
    (m,t)=>t.doors[0].speed=100, (m,t)=>t.doors[0].wait=-.5,
    (m,t)=>t.doors[0].positions[0]=30, (m,t)=>t.doors[0].triggers=[],
    (m,t)=>t.doors[0].triggers[0].min[0]=5
  ]);
});


// The overcast preset bakes surface contact into its own material programs.
// It has no vertex contact attribute or angular ridge profile.
function overcast() {
  const map=floorFinish(facility()),g=map.graphics,row=g.materials[0];
  map.climate='overcast';
  map.presentation.signal='impeller';
  delete map.peaks;
  map.lamps=[-4,-2,0,2,4].map(x=>[x,3,0,1,.5,.25,4]);
  g.parameters=Array(mill.parameterCount).fill(1);
  g.attribute=null;
  delete g.geometry[0].shape.contact;
  g.sizes.pop();
  g.payload=pack(raw);
  delete row.floor;
  row.program=mill.finishes.findIndex(([type,,,names])=>type===row.type &&
    names[0]==='millLimestoneScale' && names[1]==='millLimestoneSheltered');
  row.uniforms=[['number',1],['number',0]];
  return map;
}

test('Overcast preview keeps the impeller and resolves the mill palette without a contact layer',async()=>{
  const map=overcast();
  const parsed=mods.parse(JSON.stringify(map));
  assert.equal(parsed.graphics.attribute,null);
  assert.deepEqual(parsed.lamps,map.lamps);
  assert.deepEqual(Buffer.concat((await districtBlocks(parsed)).map(bytes=>Buffer.from(bytes))),raw);
  const entry=await mods.preview(file(parsed));
  assert.equal(entry.variants[0].group,'defusal');
  assert.equal(entry.variants[0].loading.signal,'impeller');
  const row=parsed.graphics.materials[0];
  row.program=mill.finishes.findIndex(([type,,,names])=>type===row.type && names[0]==='uSurfaceField');
  row.uniforms=[['texture',0],['vec',[1,1,1]],['vec',[1,0,0,1]]];
  assert.equal(mods.validate(parsed),parsed);
});

test('Overcast maps bound the size, position, colour and intensity of local lights',()=>{
  const map=overcast();
  map.lamps=Array.from({length:4},(_,x)=>[x,0,0,0,1,.5,8]);
  assert.equal(mods.validate(map),map);
  reject([
    m=>m.lamps.length=3, m=>m.lamps=Array(257).fill(m.lamps[0]), m=>m.lamps[0]=[1,2,3],
    m=>m.lamps[0][0]=513, m=>m.lamps[1][2]=NaN, m=>m.lamps[2][3]=-1,
    m=>m.lamps[0][4]=1.01, m=>m.lamps[0][5]='1', m=>m.lamps[0][6]=8.1,
    m=>m.lamps[0][6]=-1, m=>m.lamps[0].push(0), m=>m.lamps[0]=null,
    m=>m.peaks=[], m=>m.climate='harbour', m=>m.presentation.signal='url(image)'
  ],overcast);
});

test('Mill material programs and geometry cannot mix with other district presets',()=>{
  reject([
    (m,t,g)=>g.attribute='yardFoot', (m,t,g)=>delete g.attribute, (m,t,g)=>g.parameters.pop(),
    (m,t,g)=>g.geometry[0].shape.contact=[0,1,'Float32Array',false],
    (m,t,g)=>g.geometry[0].shape.irradiance=g.geometry[0].shape.normal,
    (m,t,g)=>g.materials[0].floor=true, (m,t,g)=>g.materials[0].program=mill.finishes.length,
    (m,t,g)=>g.materials[0].uniforms.pop(),
    (m,t,g)=>g.materials[0].uniforms[0]=['texture',0],
    (m,t,g)=>g.materials[0].uniforms[1]=['number',Infinity],
    (m,t,g)=>g.materials[0].uniforms[0]=['number','1;discard;']
  ],overcast);
});

