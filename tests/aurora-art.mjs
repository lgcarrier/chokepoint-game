import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createLayout} from '../maps/official/aurora/layout.js';
import {snowEdges,trackPrinter} from '../maps/official/aurora/tracks.js';
import {insulatedPanels,windCrust} from '../maps/official/aurora/surfaces.js';
import {portalDetails,skybridgeExterior} from '../maps/official/aurora/cladding.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';

test('Aurora snow and insulated panels use aligned normal and surface data',()=>{
  for(const m of [windCrust(T),insulatedPanels(T)]){
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.roughnessMap,m.aoMap);
    assert.equal(m.roughnessMap,m.metalnessMap);
    const levels=new Set();
    for(const t of [m.normalMap,m.roughnessMap]){
      assert.equal(t.colorSpace,T.NoColorSpace);
      assert.deepEqual(t.repeat,m.map.repeat);
      assert.equal(t.image.width,m.map.image.width);
      assert.equal(t.image.height,m.map.image.height);
      assert.equal(t.wrapS,T.RepeatWrapping);
      assert.equal(t.wrapT,T.RepeatWrapping);
      assert.ok(t.generateMipmaps);
    }
    for(let i=0;i<m.map.image.data.length;i+=4*311){
      const [r,g,b]=m.normalMap.image.data.subarray(i,i+3);
      assert.ok(Math.abs(Math.hypot(r-128,g-128,b-128)-127)<1);
      levels.add(m.roughnessMap.image.data[i+1]);
    }
    assert.ok(levels.size>32);
  }
});

test('Aurora treads split at both grades and drifts stay against the curb',t=>{
  const layout=createLayout();
  const original=globalThis.document;
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  // Texture paint is checked in Chrome. This test isolates world geometry.
  globalThis.document={createElement:()=>({getContext:()=>({save(){},restore(){},translate(){},scale(){},fillRect(){}})})};
  const marks=[];
  const print=trackPrinter(T,layout,(_,v,n,shade,uv)=>{
    assert.equal(v.length,uv.length);
    assert.ok(uv.flat().every(Number.isFinite));
    marks.push(v);
  },()=>.5);
  print([[12.9,43],[12,58]]);
  print([[48,16],[48,38]]);
  assert.equal(marks.length,5);
  for(const polygon of marks){
    const support=layout.slabs.find(({kind,material,top:[[x,y,z],p,[X,,Z],q]})=>
      kind==='floor'&&material==='snow'&&polygon.every(([a,h,b])=>
        a>=x&&a<=X&&b>=z&&b<=Z&&Math.abs(y+(b-z)*(p[1]-y)/(Z-z)+(a-x)*(q[1]-y)/(X-x)+.017-h)<1e-5));
    assert.ok(support,'Each section stays on its own snow slab');
  }
  let count=0;
  snowEdges(layout,{face(_,v){
    count++;
    for(const [x,y,z] of v){
      assert.ok(layout.rails.some(({a,b})=>{
        const dx=b[0]-a[0],dz=b[2]-a[2];
        const f=((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz);
        const d=Math.hypot(x-a[0]-f*dx,z-a[2]-f*dz);
        const h=y-a[1]-f*(b[1]-a[1]);
        return f>=-1e-6&&f<=1.000001&&d<=.78&&h<.29&&h>-.01;
      }));
    }
  }},null);
  assert.ok(count>0);
});

test('Aurora additions leave both levels of Mid and the two low entrances clear',()=>{
  const l=createLayout(),root=new T.Group(),m=new T.MeshBasicMaterial({side:T.DoubleSide});
  const mesh=createChasmMesher(T,{}),kit=new Proxy({fieldSign:(_,v,n)=>mesh.face(m,v,n)},{get:(o,k)=>o[k]??m});
  const fixtures={pool(){},light(){}};
  skybridgeExterior(kit,mesh,fixtures);
  portalDetails(l,kit,mesh,fixtures);
  mesh.build(root);
  root.updateMatrixWorld();
  const check=(start,end)=>{
    const v=new T.Vector3(...start),dir=new T.Vector3(...end).sub(v);
    const ray=new T.Raycaster(v,dir.clone().normalize(),0,dir.length());
    assert.equal(ray.intersectObject(root,true).length,0,'Obstruction between '+start+' and '+end);
  };
  for(const side of [-.85,0,.85]){
    for(const h of [.762,1.68,2.1]){
      check([36,4.5+h,35+side],[64,4.5+h,35+side]);
      check([50+side,.5+h,30],[50+side,.5+h,52]);
      for(const [door,base] of [[36,41],[64,59]])check([door,1.5+h,39.5+side],[base,.5+h,39.5+side]);
    }
  }
  for(const x of [41,47,53,59])check([x,5.84,34.1],[x,5.84,39]);
});
