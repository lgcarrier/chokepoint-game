import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';
import {createLayout} from '../maps/official/spillway/layout.js';
import {hallGlass,hallOrnament} from '../maps/official/spillway/powerhouse-finish.js';
import {hallDaylight} from '../maps/official/spillway/daylight.js';
import {serviceRoutes} from '../maps/official/spillway/service-routes.js';

const kit={};
for(const name of ['wall','concrete','black','dark','steel','teal','yellow','red','lamp','white','hazard','trim'])
  kit[name]=new T.MeshStandardMaterial({name});

// The canvas provides atlas dimensions and records labels. Pixel and GPU
// shader checks run separately in the browser.
function scene(t){
  const labels=[];
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:worlds.spillway},
    CZSpillwayClimate:{daylight:1,weather:'clear'}};
  globalThis.document={createElement(type){
    assert.equal(type,'canvas');
    return {getContext:()=>({
      fillText:text=>labels.push(text),save(){},restore(){},translate(){},fillRect(){},
      beginPath(){},arc(){},fill(){},rect(){},clip(){},moveTo(){},lineTo(){},stroke(){}
    })};
  }};
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  return {labels,G:{THREE:T,render:{sky:{material:{uniforms:{}}}}}};
}

function finite(geometry){
  for(const [name,attr] of Object.entries(geometry.attributes)){
    assert.equal(attr.count,geometry.attributes.position.count,name);
    assert.ok(attr.array.every(Number.isFinite),name);
  }
  if(geometry.index)assert.ok(geometry.index.array.every(i=>i<geometry.attributes.position.count));
}

// Inspect triangle/volume intersections, including faces that span a
// doorway even though all their corners lie outside it.
function inspect(draw,budget,openings){
  const root=new T.Group(),{triangles,staticDraws}=draw.build(root);
  assert.ok(triangles>0&&triangles<=budget,triangles+' triangles');
  assert.ok(staticDraws<=12);
  const volumes=openings.map(([x,y,z,X,Y,Z])=>
    new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z)).expandByScalar(-.001));
  const tri=new T.Triangle();
  for(const {geometry,material} of root.children){
    finite(geometry);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i+=3){
      tri.setFromAttributeAndIndices(p,i,i+1,i+2);
      for(const volume of volumes)if(volume.intersectsTriangle(tri))
        assert.fail(material.name+' at '+tri.a.toArray()+' in opening from '+volume.min.toArray());
    }
  }
  return root;
}

test('Spillway aligns numbered gates with the three discharges and clears the crest and stairs',async t=>{
  const {G,labels}=scene(t);
  const {gateHoists}=await import('../maps/official/spillway/hoists.js');
  const draw=createChasmMesher(T,kit);
  gateHoists(G,createLayout(),kit,draw);
  const root=inspect(draw,7000,[[30,12,18,38,16,26],[38,14,18,70,16,26],[56,4,26,62,16,45]]);
  const plates=root.children.find(m=>m.material.name==='spillway-gate-plates');
  assert.equal(plates.material.map.colorSpace,T.SRGBColorSpace);
  assert.deepEqual(labels.filter(s=>/^0\d$/.test(s)),['01','02','03']);
  const {position:p,normal,uv}=plates.geometry.attributes;
  assert.equal(p.count,18);
  for(let i=0;i<3;i++)for(let j=i*6;j<i*6+6;j++){
    assert.ok(Math.abs(p.getX(j)-(35+8*i))<2);
    assert.ok(normal.getZ(j)>.99);
    assert.equal(Math.floor((1-uv.getY(j))*512/170),i);
  }
});

test('Spillway preserves all three turbine hall openings and pairs the 24 interior and exterior transoms',()=>{
  const draw=createChasmMesher(T,kit);
  const glass=hallGlass(T,draw,28/6,{weather:'clear',daylight:1});
  hallOrnament(T,kit,draw,28/6);
  const root=inspect(draw,7500,[[66,4,45,70,7.6,50],[66,0,51,70,3.4,54],[87,0,32,92,3.9,36]]);
  const {position,normal,uv}=root.children.find(m=>m.material===glass).geometry.attributes;
  const bays=new Map();
  for(let i=0;i<position.count;i+=6){
    const x=position.getX(i)-82,z=position.getZ(i)-48;
    const flank=Math.abs(x)>Math.abs(z),d=flank?x:z;
    const inward=(flank?normal.getX(i):normal.getZ(i))*d<0;
    assert.ok(Math.abs(Math.abs(d)-(inward?13.964:14.486))<.001);
    const key=[flank,Math.sign(d),Math.floor(((flank?z:x)+14)*6/28)].join('/');
    if(!bays.has(key))bays.set(key,{inside:0,outside:0});
    bays.get(key)[inward?'inside':'outside']++;
    const panes=new T.Box2().setFromPoints(Array.from({length:6},(_,j)=>new T.Vector2().fromBufferAttribute(uv,i+j)));
    assert.deepEqual(panes.getSize(new T.Vector2()).toArray(),[6,2]);
  }
  assert.equal(bays.size,24);
  for(const pair of bays.values())assert.deepEqual(pair,{inside:1,outside:1});
  const shader={...T.ShaderLib.standard,uniforms:{}};
  glass.onBeforeCompile(shader);
  assert.equal(shader.uniforms.transomLight.value,1);
  const storm=hallGlass(T,createChasmMesher(T,kit),28/6,{weather:'rainstorm',daylight:1});
  const shade={...T.ShaderLib.standard,uniforms:{}};
  storm.onBeforeCompile(shade);
  assert.ok(shade.uniforms.transomLight.value>0&&shade.uniforms.transomLight.value<1);
});

test('Spillway service fittings clear the cliff descent, inspection flight and lower B ramp',()=>{
  const draw=createChasmMesher(T,kit);
  serviceRoutes(kit,draw);
  const clear=[[33,-2,50,59.4,.1,53.9],[59.4,-2,51.4,60,.1,53.6],
    [51.6,-6,68,53.9,0,70],[46.5,-8,79,50.65,-3,85]];
  // Narrow boxes follow each grade. Test the full 2.1 m above its high end.
  for(let i=0;i<8;i++){
    const y=14-1.75*i,x=32+1.5*i;
    clear.push([87,y-1.75,18+2*i,93,y+2.1,20+2*i],
      [x,4-.75*(i+1),56.55,x+1.5,6.1-.75*i,59.45],
      [60+i,-2+.25*i,51.45,61+i,.35+.25*i,53.55]);
  }
  inspect(draw,14000,clear);
});

test('Spillway projects the transoms from the sunward walls, masks equipment and suppresses night shafts',t=>{
  scene(t);
  const layout=createLayout(),sun=new T.Vector3(-1,1,.5);
  const paths=[];
  const context={scale(){},translate(){},fillRect(){},closePath(){},
    beginPath(){this.points=[];},
    lineTo(x,z){assert.ok(Number.isFinite(x)&&Number.isFinite(z));this.points.push([x,z]);},
    fill(){paths.push({tone:this.fillStyle,points:this.points});}};
  document.createElement=()=>({getContext:()=>context});
  function chart(weather,daylight) {
    paths.length=0;
    return hallDaylight(T,layout,sun,{weather,daylight});
  }
  const day=chart('clear',1);
  assert.equal(day.swSunlight.value,1);
  assert.equal(day.swTransmitted.value.flipY,false);
  // Six bays with 6 × 2 panes on each of the two illuminated sides.
  const panes=paths.filter(p=>p.tone!=='black');
  assert.equal(panes.length,144);
  assert.ok(panes.every(p=>p.points.length===4));
  assert.ok(panes.some(p=>Math.abs(p.points[0][0]-(68+8.92))<1e-6));
  assert.ok(panes.some(p=>Math.abs(p.points[0][1]-(62-8.92/2))<1e-6));
  assert.ok(paths.length>panes.length&&paths.slice(panes.length).every(p=>p.tone==='black'));
  const storm=chart('rainstorm',1);
  assert.ok(storm.swSunlight.value>0&&storm.swSunlight.value<day.swSunlight.value);
  assert.equal(chart('clear',0).swSunlight.value,0);
  assert.equal(paths.length,0);
});

test('Spillway keeps the treeline clear of playable decks and shares one animation clock across water and spray',async t=>{
  const {G}=scene(t);
  const {buildLandscape}=await import('../maps/official/spillway/landscape.js');
  const {chuteHeight}=await import('../maps/official/spillway/water.js');
  const root=new T.Group(),draw=createChasmMesher(T,kit);
  const update=buildLandscape(G,root,kit,draw);
  draw.build(root);
  const decks=createLayout().slabs.filter(s=>s.kind==='floor').map(s=>{
    const box=new T.Box3().setFromPoints(s.top.map(v=>new T.Vector3(...v)));
    box.max.y+=2.1;
    return box;
  });
  const forest=root.getObjectByName('spillway-treeline');
  assert.ok(forest.material.alphaTest>0&&forest.material.map.generateMipmaps);
  assert.equal(forest.material.map.colorSpace,T.SRGBColorSpace);
  finite(forest.geometry);
  assert.ok(forest.geometry.index.count/3<=12000);
  const {position,uv}=forest.geometry.attributes,tiles=new Set();
  for(let i=0;i<position.count;i+=4){
    const bounds=new T.Box3().setFromArray(position.array.subarray(i*3,i*3+12));
    assert.ok(!decks.some(d=>d.intersectsBox(bounds)),'canopy in play at '+bounds.min.toArray());
    tiles.add(uv.getX(i)*4);
  }
  assert.deepEqual(tiles,new Set([0,1,2,3]));

  const falls=root.getObjectByName('spillway-discharge');
  finite(falls.geometry);
  const water=falls.geometry.attributes.position,channels=new Set();
  for(let i=0;i<water.count;i++){
    const x=water.getX(i),z=water.getZ(i);
    assert.ok(Math.abs(water.getY(i)-chuteHeight(z))<.001);
    const center=[35,43,51].find(c=>Math.abs(c-x)<3.5);
    assert.ok(center);
    channels.add(center);
  }
  assert.equal(channels.size,3);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  falls.material.onBeforeCompile(shader);
  update(.25);
  assert.equal(shader.uniforms.flowTime.value,.25);
  assert.equal(root.getObjectByName('spillway-whitewater-spray').material.uniforms.flowTime,shader.uniforms.flowTime);
});
