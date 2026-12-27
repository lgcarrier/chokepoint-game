import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {stationLayout} from '../maps/official/line42/layout.js';
import {ceramic,bakeStationLight} from '../maps/official/line42/finishes.js';
import {platformArt} from '../maps/official/line42/platform.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';

test('Line 42 glaze, grout and brass share metre-scale normal and packed ORM charts',()=>{
  for(const floor of [false,true]){
    const m=ceramic(T,floor);
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap,m.aoMap);
    for(const texture of [m.map,m.normalMap,m.roughnessMap]){
      assert.equal(texture.image.width,1024);
      assert.equal(texture.image.height,1024);
      assert.ok(texture.generateMipmaps);
      assert.equal(texture.wrapS,T.RepeatWrapping);
      assert.equal(texture.wrapT,T.RepeatWrapping);
      assert.deepEqual(texture.repeat.toArray(),[1/2.4,1/2.4]);
    }
    const pixel=(x,y)=>4*(y*1024+x);
    const orm=m.aoMap.image.data;
    assert.ok(orm[pixel(256,32)]<orm[pixel(288,32)]);
    assert.ok(orm[pixel(256,32)+1]>orm[pixel(288,32)+1]);
    if(floor){
      assert.equal(m.metalnessMap,m.aoMap);
      assert.ok(orm[pixel(22,22)+2]>170);
      assert.equal(orm[pixel(32,32)+2],0);
    }else{
      assert.equal(m.metalnessMap,null);
      assert.ok(orm[pixel(0,96)]>orm[pixel(64,96)]);
    }
  }
});

test('Light field follows the stair slope and the lowest platform below both trains and bridge',()=>{
  const root=new T.Group(),m=new T.MeshStandardMaterial({name:'line42-floor'});
  const layout=stationLayout();
  root.add(new T.Mesh(new T.BoxGeometry(),m));
  bakeStationLight(T,root,[{x:70.5,y:-2.6,z:60.8,color:0xffffff,power:1,long:true}],layout);
  const shader={...T.ShaderLib.standard,uniforms:{},defines:{}};
  m.onBeforeCompile(shader);
  const {width,data}=shader.uniforms.metroLights.value.image;
  const at=(x,z)=>4*(Math.floor(z*5)*width+Math.floor(x*5));
  const height=(x,z)=>-data[at(x,z)+3]/30;
  assert.equal(height(47,32),-4);
  assert.equal(height(76,51),-8.5);
  assert.equal(height(74,61),-8.5);
  assert.equal(height(78,61),-8.5);
  assert.ok(data[at(70.5,61.7)]>data[at(71.4,60.8)]);
  for(const r of layout.ramps){
    for(const t of [.15,.5,.85])
      assert.ok(Math.abs(height((r.x+r.X)/2,r.z+t*(r.Z-r.z))-(r.ya+t*(r.yb-r.ya)))<.08,r.id);
  }
});

test('Opaque platform fittings leave the two car aisles, door crossings and bridge open',()=>{
  const layout=stationLayout(),root=new T.Group(),world=createChasmMesher(T);
  const opaque=new T.MeshBasicMaterial({side:T.DoubleSide}),box=new T.BoxGeometry();
  const kit=new Proxy({},{get:()=>opaque});
  const items=[];
  const part=(key,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    assert.ok([x,y,z,w,h,d,rx,ry,rz].every(Number.isFinite)&&Math.min(w,h,d)>0);
    if(key==='glass')return;
    const o=new T.Object3D();
    o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
    items.push(o.matrix);
  };
  platformArt({G:{THREE:T},kit,layout,world,part,sign(){},fixture(){}});
  const details=new T.InstancedMesh(box,opaque,items.length);
  items.forEach((m,i)=>details.setMatrixAt(i,m));
  root.add(details);world.build(root);root.updateMatrixWorld(true);
  const sweep=(x,y,z,X,Y,Z)=>{
    const p=new T.Vector3(x,y,z),v=new T.Vector3(X,Y,Z).sub(p),d=v.length();
    const ray=new T.Raycaster(p,v.normalize(),0,d);
    assert.equal(ray.intersectObject(root,true).length,0,JSON.stringify({x,y,z,X,Y,Z}));
  };
  for(const s of [-.26,0,.26])for(const h of [.96,1.68,1.8]){
    for(const x of [74,78])sweep(x+s,-8.14+h,50+1.68,x+s,-8.14+h,71.5);
    for(const z of [54,61,68])sweep(71.5,-8.14+h,z+s,80.5,-8.14+h,z+s);
    sweep(66,-5.2+h,51+s,86,-5.2+h,51+s);
    for(const x of [66,86])sweep(x+s,-5.2+h,52.5,x+s,-8.5+h,61);
  }
});
