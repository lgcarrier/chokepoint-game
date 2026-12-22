import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import '../mods.js';
import { validatePort } from '../maps/community/v2/harbor-port.js';
import { validateApron } from '../maps/community/v2/harbor-apron.js';
import { validatePractice } from '../engine/practice/format.js';

const mods=globalThis.ChokepointMods;
const image=path=>readFileSync(new URL('../assets/launcher/'+path,import.meta.url),'base64');
const artwork={
  cover:image('vintage-maps/furnace.jpg'),poster:image('loading/posters/furnace.webp'),
  deck:image('loading/decks/furnace.webp'),ops:'navtac',mrc:'red_cell',first:'OPS',
  weather:'rain',signal:'none',haze:'#8596af',landmark:['Bassin','Basin']
};
const cameras=()=>[{pos:[3,8,10],look:[0,0,0]},{pos:[12,4,-3],look:[7,0,0]}];

// This artificial test atlas reuses a valid built-in raster for every sheet.
// The frame crops exercise the format only, not the in-game artwork.
function robots() {
  const types={},sheets={};
  function rig(name,elevations,poses) {
    types[name]={span:1,center:0,elevations,poses,sheets:elevations.map(angle=>{
      const file=name+'-'+angle+'.webp';
      sheets[file]=artwork.deck;
      return {width:1672,height:310,file,frames:Array.from({length:96},()=>[0,0,8,8,0,0])};
    })};
  }
  rig('hound',[-35,0,35,75],['stand','walk0','walk1','walk2','walk3','brace','collapse','wreck']);
  rig('gull',[-82,-48,-16,16,48,82],['hover0','hover1','hover2','hover3','lost0','lost1','lost2','lost3']);
  return {atlas:{cell:8,directions:12,types},sheets};
}

function port() {
  return {
    seed:7,center:[0,0],shore:20,shipName:'STARLING',craneId:'WEST 2',
    stacks:[[[22,35],6,26,1,true,3,false]],gantries:[[25,40,1,0,7]],
    lights:[[38,30,20]],towers:[[42,12,36]],warehouses:[[-50,60,24,true]],
    craneOffset:60,cranes:[[50,50,1,false,[.4,.5,.6]]],quay:[-85,-1,-85,30,0,85],
    ships:[[50,68,-80,-40,8,[.2,.2,.2],.5]],rocks:[72,90,40],beacon:[72,38],
    plant:{base:[-55,-1,90,55,1,110],tanks:[[1,96,3,5]],stacks:[[-4,94,12,1]],
      blocks:[[-20,96,8,5,12]],lamps:[5,92,3]},
    gulls:{seed:15,count:4,areas:[[0,8,8,15,6,12],[-5,11,7,5,3,10]]},
    launch:{position:[18,-1,6],bounds:[17,-1.3,4,19,0,8],exit:[16,0,6]}
  };
}

function apron() {
  return {
    mask:{x0:-20,z0:-20,size:40},area:{x0:-20,z0:-20,w:40,h:40},
    plane:[40,40,0,0],hull:[-10,5,1,2,3],eave:[-8,8,4,2],concrete:[-20,20],
    rutBounds:[-12,12],rutCenters:[-5,-2,2,5],rutFades:[-15,-12,12,15],puddles:[[2,3,1,2,.8]],
    marks:[['label','WEST 2',1,2,1,0,0],['arrow',0,1,-1,1],['line',-8,0,8,0,.2,1,[1,2]],
      ['frame',0,0,3,2,.1,0],['ring',0,0,2,1,.1,1],['band',3,3,5,5,1],['hatch',-3,-3,0,0,1]],
    tyrePairs:[[0,0,3,1,.2,.4]],tyreCurves:[[3,0,4,1,2,1,.3]],scuffs:[[0,1,2,3,.4,.3]]
  };
}

function training() {
  const step=(side,x)=>({kind:'box',id:side,min:[x,0,4],max:[x+1,.3,6],finish:'edge',surface:'metal',step:side});
  return {
    floor:0,bounds:[-10,10,-10,10],courseSpawn:{position:[-5,0,5],yaw:0},
    rangeSpawn:{position:[5,0,5],yaw:0},cinematicPath:cameras(),
    parts:[{kind:'sign',text:'Start',position:[3,1,4],width:2,height:1},
      {kind:'pad',material:'sand',color:'#dfdeab',fr:'Sable',en:'Sand',x:0,z:0},
      step('left',-3),step('right',2)],
    checkpoints:[{id:'steps',position:[0,0,2],radius:1,label:{fr:'Marches',en:'Steps'},gate:{z:3,halfWidth:1}}],
    targets:[{id:'blue',position:[5,1,-5],radius:.4,move:{axis:[1,0,0],amplitude:1,frequency:.2,phase:0}}]
  };
}

function basin() {
  const relays=[1,2,3].map(n=>['r'+n,'Relay '+n,'pier',[3*n,0,-1]]);
  const triangle={position:[0,0,0,0,0,1,1,0,1],normal:[0,1,0,0,1,0,0,1,0],uv:[0,0,0,1,1,1],index:[0,1,2]};
  return {
    format:'cpmap/2',kit:'harbor/1',version:'1.0.0',id:'mod-basin',author:'Mapper',
    names:{fr:'Petit bassin',en:'Small basin'},description:'Training on the pier',
    variants:[{id:'original',group:'solo',names:{fr:'Relais',en:'Relay'}},
      {id:'practice',group:'solo',names:{fr:'Exercices',en:'Drills'}}],
    presentation:{...artwork,relays:relays.map((r,i)=>['Relais '+(i+1),r[1]])},robots:robots(),
    world:{min:[-20,-2,-20],max:[20,20,20],bounds:[-20,20,-20,20],groundY:0,seaY:-1,quayX:16,
      shadow:[[-12,-1,-12],[12,12,12],[-20,-2,-20],[20,20,20]]},
    port:port(),apron:apron(),training:training(),
    yard:{
      instructions:{intro:'Find the relays.',all:'Return to the pier.',done:'Extraction complete.'},
      pieces:[['paint',['outside','steel_galv']],['mesh',[triangle,{paint:0}]],
        ['collider',[-10,-1,-10,10,0,10,'concrete']],['stack',[2,3,[[20,'blue']]]],
        ['lamp',[[4,4,4],[1,1,1],5,10,2]],...relays.map(r=>['prop',['relay_node',...r[3],{}]])],
      skylights:[{x:1,y:5,z:1,w:2,d:2}],metal:[],enemySpawns:[{type:'ground',at:[0,5,'pier']}],
      zones:[{name:'pier',min:[-20,-20],max:[20,20]}],playerStart:[0,0,0],cinematicPath:cameras(),
      coverPoints:[[3,0,3]],exit:[16,0,6],interior:[[-8,0,-8],[8,5,8]],vantage:[[0,0,1],[0,2,1]],
      relays,visitor:{original:[1],practice:[2]},audio:[{id:'waves',synth:'sea',position:[18,0,1],gain:.2,range:18}]
    }
  };
}

function reject(make,validate,changes) {
  for(const change of changes){
    const data=make();
    change(data);
    assert.throws(()=>validate(data),/Invalid|Unknown harbor|Map id/,String(change));
  }
}

test('Harbor preview preserves both solo links, cover, relay titles and loading layers',async()=>{
  const source=JSON.stringify(basin());
  const entry=await mods.preview(new File([source],'basin.cpmap'));
  assert.equal(entry.hash,createHash('sha256').update(source).digest('hex'));
  assert.equal(entry.image,'data:image/jpeg;base64,'+artwork.cover);
  assert.deepEqual(entry.variants.map(v=>v.id),['original','practice']);
  for(const v of entry.variants){
    assert.equal(v.group,'solo');
    assert.equal(v.defaultBots,undefined);
    assert.equal(v.url,'chokepoint.html?map=mod-basin&variant='+v.id);
    assert.equal(v.loading.relays[1][0],'Relais 2');
    assert.equal(v.loading.poster,'data:image/webp;base64,'+artwork.poster);
    assert.equal(v.loading.deck,'data:image/webp;base64,'+artwork.deck);
  }
});

test('Harbor file import rejects malformed bytes, mismatched file types and oversized packages',async()=>{
  const source=JSON.stringify(basin());
  await assert.rejects(mods.preview(new File([source],'basin.js')),/cpmap file/);
  await assert.rejects(mods.preview(new File([new Uint8Array([0x80])],'bad.cpmap')),TypeError);
  await assert.rejects(mods.preview(new File([source.slice(0,-1)],'bad.cpmap')),/JSON map/);
  assert.throws(()=>mods.parse(source.padEnd(32*1024*1024+1)),/32 MiB/);
  assert.throws(()=>mods.parse(source.replace('harbor/1','custom/1')),/512 KiB/);
  for(const edit of [
    m=>m.script='loader.js',m=>m.port.url='https://example.invalid',m=>m.presentation.poster=artwork.deck,
    m=>m.training.parts[0].script='custom',m=>m.yard.pieces.push(['run',['custom','script']])
  ]){
    const m=basin();
    edit(m);
    await assert.rejects(mods.preview(new File([JSON.stringify(m)],'bad.cpmap')),/Invalid|Unknown harbor/);
  }
});

test('Harbors restrict variants, artwork, bounds, props, relay counts and indexed geometry',()=>{
  reject(basin,mods.validate,[
    m=>m.id='mod-../file', m=>m.variants.reverse(), m=>m.variants[1].group='defusal',
    m=>m.variants[0].url='map.html',m=>m.robots.sheets['hound-0.webp']='https://example.invalid',
    m=>m.presentation.cover=artwork.poster,m=>m.world.seaY=5,m=>m.world.shadow[0][0]=20,
    m=>m.yard.instructions.intro='<a>',m=>m.yard.instructions.all='a'.repeat(201),
    m=>m.yard.instructions.done={en:'Exit'},m=>m.yard.instructions.callback='finish',
    m=>m.yard.exit.pop(),m=>m.yard.relays.pop(),m=>m.yard.pieces.pop(),
    m=>m.yard.enemySpawns[0].at[2]='unknown',m=>m.yard.visitor.practice=[-1],
    m=>m.yard.audio[0].url='custom.ogg',m=>m.yard.audio[0].gain=2,
    m=>m.yard.pieces[0][1][1]='shader',m=>m.yard.pieces[1][1][1].paint=1,
    m=>m.yard.pieces[1][1][0].index=[0,1,3],m=>m.yard.pieces[1][1][0].normal.pop(),
    m=>m.yard.pieces[1][1][0].position[0]=Infinity,m=>m.yard.pieces[2][1].push({script:'collide'}),
    m=>m.yard.pieces[3][1][2][0][1]='invalid',m=>m.yard.pieces[4][1][2]=1000,
    m=>m.yard.pieces[5][1][4].marking='<img>',m=>m.yard.pieces[5][1][4].constructor='code',m=>m.yard.pieces.push(...Array(12).fill(m.yard.pieces[4])),
    m=>m.yard.pieces.push(...Array(3500).fill(m.yard.pieces[1]))
  ]);
});

test('Procedural port validates placement limits, generation budgets, motion and collisions',()=>{
  reject(port,validatePort,[
    p=>p.callback='tick',p=>p.seed=NaN,p=>p.shipName='<img>',p=>p.craneId='file.js',
    p=>p.stacks[0][2]=p.stacks[0][1],p=>p.stacks[0][4]=1,p=>p.stacks[0][0].push(...Array(15).fill(1)),
    p=>p.stacks=Array(2).fill([Array(16).fill(0),0,170,1,true,3,false]),
    p=>p.gantries[0][4]=0,p=>p.lights[0][2]=Infinity,p=>p.towers[0][2]=800,
    p=>p.warehouses[0][3]=1,p=>p.cranes[0][4][2]=-1,p=>p.cranes[0][2]=10,
    p=>p.ships[0][6]=2,p=>p.rocks[1]=p.rocks[2],p=>p.beacon='script',
    p=>p.plant.tanks[0][2]=0,p=>p.plant.stacks[0].pop(),p=>p.plant.lamps[0]=128,
    p=>p.gulls.areas[0][4]=-1,p=>p.gulls.count=64,p=>p.launch.position[2]=80,p=>p.launch.bounds.pop()
  ]);
});

test('Harbor markings, paint and water masks stay within the rendering limits',()=>{
  reject(apron,validateApron,[
    a=>a.mask.size=0,a=>a.area.w=999,a=>a.plane[1]=-1,a=>a.hull.pop(),a=>a.eave[0]=12,
    a=>a.concrete.reverse(),a=>a.rutFades[1]=a.rutFades[2],a=>a.puddles[0][4]=1.5,
    a=>a.marks[0][1]='<custom>',a=>a.marks[1][3]=0,a=>a.marks[2][7]=[0,0],
    a=>a.marks[3][5]=12,a=>a.marks[4][3]=-2,a=>a.marks[5][5]=2,
    a=>a.marks.push(['hatch',0,0,40,40,1,.1,.1]),a=>a.marks.push(...Array(256).fill(a.marks[2])),
    a=>a.tyrePairs[0].pop(),a=>a.tyreCurves[0][6]=2,a=>a.scuffs[0][4]=0
  ]);
});

test('Training validates both spawns, step sequence, materials, labels, checkpoints and targets',()=>{
  reject(training,validatePractice,[
    d=>d.bounds.reverse(),d=>d.floor=Infinity,d=>d.rangeSpawn.position[0]=11,d=>d.courseSpawn.yaw=8,
    d=>d.cinematicPath[0].pos=d.cinematicPath[0].look,d=>d.parts[0].text='<b>Run</b>',
    d=>d.parts[1].material='alien',d=>d.parts[1].color='url(x)',d=>d.parts.push(d.parts[1]),
    d=>d.parts[2].surface=null,d=>d.parts[3].step='left',d=>d.parts[2].finish='shader',
    d=>d.checkpoints[0].gate.minY=-500,d=>d.checkpoints[0].gate.halfWidth=.001,
    d=>d.targets.push(d.targets[0]),d=>d.targets[0].move.axis=[0,0,0],d=>d.targets[0].move.frequency=20,
    d=>d.targets[0].move.script='move',d=>d.targets[0].radius=50
  ]);
});
