import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createLayout} from '../maps/official/medina/layout.js';
import {architecture} from '../maps/official/medina/architecture.js';
import {courtyard} from '../maps/official/medina/ceramics.js';
import {surfaces} from '../maps/official/medina/surfaces.js';
import {finish} from '../maps/official/medina/finish.js';

test('Medina • inlaid courtyard has complete, coplanar coverage around the fountain',()=>{
  const layout=createLayout(),floor=layout.slabs.find(s=>s.id==='riad');
  const [[x,y,z],,[X,,Z]]=floor.top;
  const k=new Proxy({},{get:(_,key)=>key}),materials=new Set();
  let area=0;
  courtyard(k,{face(m,p,n,s,uv){
    materials.add(m);
    assert.deepEqual(n,[0,1,0]);
    if(uv)assert.ok(uv.length===p.length&&uv.flat().every(Number.isFinite));
    for(const [a,b,c] of p){
      assert.equal(b,y);
      assert.ok(a>=x-1e-6&&a<=X+1e-6&&c>=z-1e-6&&c<=Z+1e-6);
    }
    const [a,,b]=p[0];
    for(let i=2;i<p.length;i++){
      const [u,,v]=p[i-1],[r,,t]=p[i];
      const size=Math.abs((u-a)*(t-b)-(v-b)*(r-a))/2;
      assert.ok(size>1e-8);
      area+=size;
    }
  }},floor,layout.props.find(p=>p.kind==='fountain'));
  assert.ok(Math.abs(area-(X-x)*(Z-z))<1e-6);
  assert.deepEqual(materials,new Set(['mosaic','inlay','tile','enamel','marble']));
});

test('Medina • architectural dressing preserves collision and emits finite charts and supported drains',()=>{
  const l=createLayout(),original=structuredClone(l);
  const k=new Proxy({},{get:(_,key)=>key});
  const drains=[],panes=[];
  architecture(l,k,{
    face(m,p,n,s,uv){
      assert.ok(p.flat().every(Number.isFinite)&&n.every(Number.isFinite));
      if(uv)assert.ok(uv.length===p.length&&uv.flat().every(Number.isFinite));
      if(m==='lantern')panes.push(uv);
      if(m==='iron'&&p.every(v=>Math.abs(v[1]+2.987)<1e-6))drains.push(p);
    },
    box(m,...coords){assert.ok(coords.slice(0,6).every(Number.isFinite));},
    beam(m,a,b){assert.ok([...a,...b].every(Number.isFinite));},
    lathe(m,x,y,z,p){assert.ok([x,y,z,...p.flat()].every(Number.isFinite));}
  });
  assert.equal(panes.length,l.lamps.length*8);
  assert.ok(panes.every(uv=>uv?.length===4));
  assert.ok(drains.length>0);
  for(const [x,,z] of drains.flat()){
    assert.ok(l.slabs.some(s=>{
      if(s.kind!=='floor'||s.stairs||s.top[0][1]!==-3)return false;
      const [[a,,b],,[A,,B]]=s.top;
      return x>=a&&x<=A&&z>=b&&z<=B;
    }));
  }
  assert.deepEqual({...l,lamps:[]},original);
});

test('Medina • plaster, paving, adobe and runoff keep the right channels and contact lighting',()=>{
  const layout=createLayout(),k={};
  for(const name of ['wood','limestone','darkStone','marble','mosaic','tile','flagstone'])
    k[name]=new T.MeshStandardMaterial();
  surfaces(T,k,layout);
  for(const m of [k.clay,k.plaster,k.cobble,k.brick,k.adobe]){
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.roughnessMap,m.aoMap);
    assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
    assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
    assert.equal(m.map.image.width,m===k.adobe?512:1024);
    for(const texture of [m.map,m.normalMap,m.aoMap]){
      assert.ok(texture.generateMipmaps&&texture.repeat.equals(m.map.repeat)&&texture.offset.equals(m.map.offset));
    }
  }
  assert.equal(k.cobble.map.source,k.brick.map.source);
  assert.notDeepEqual(k.clay.map.offset,k.plaster.map.offset);
  finish(T,layout,k,.7);
  for(const m of [k.flagstone,k.adobe]){
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
    m.onBeforeCompile(shader);
    assert.equal(shader.uniforms.mdNight.value,.7);
    const stain=shader.uniforms.mdSpillMap.value.image;
    assert.ok(stain.data.some((v,i)=>i%4===3&&v>0));
    assert.match(shader.vertexShader,/mdWorld=position/);
    assert.match(shader.fragmentShader,/texture2D\(mdSpillMap/);
  }
});
