import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';
import {createLayout} from '../maps/official/gorge/layout.js';
import {masonry} from '../maps/official/gorge/masonry.js';
import {riverFinishes,riverPatina,dressTimber} from '../maps/official/gorge/finishes.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);

test('Gorge inlaid floors, sand and trimmed boards cover each original deck once',()=>{
  const layout=createLayout();
  const k=new Proxy({},{get:(_,key)=>key});
  for(const slab of layout.slabs.filter(s=>s.kind==='floor'&&s.axis==null)){
    const [[x,y,z],,[X,,Z]]=slab.top;
    const finishes=new Set();
    let area=0;
    masonry({slabs:[slab],rails:[]},k,{
      face(material,p,normal,shade,uv){
        if(normal[1]<=0||p[0][1]!==y)return;
        finishes.add(material);
        if(uv)assert.ok(uv.length===p.length&&uv.flat().every(Number.isFinite));
        const [a,,b]=p[0];
        for(const [u,h,v] of p)assert.ok(u>=x&&u<=X&&h===y&&v>=z&&v<=Z,slab.id);
        for(let j=2;j<p.length;j++){
          const [u,,v]=p[j-1],[r,,s]=p[j];
          const triangle=Math.abs((u-a)*(s-b)-(v-b)*(r-a))*.5;
          assert.ok(triangle>0,slab.id);
          area+=triangle;
        }
      }
    });
    close(area,(X-x)*(Z-z));
    if(slab.material==='wood')assert.deepEqual(finishes,new Set(['wood','shadow']));
    if(['court','store'].includes(slab.id))assert.ok(finishes.has('pavement'));
    if(slab.id==='beach')assert.deepEqual(finishes,new Set(['gravel','cobble']));
  }
});

test('Gorge timber follows the long axis of a brace and preserves artist UV charts',()=>{
  const root=new T.Group(),wood=new T.MeshStandardMaterial(),mesh=createChasmMesher(T,{});
  mesh.beam(wood,[0,0,0],[4,3,0],.05);
  mesh.face(wood,[[1,0,1],[1,0,5],[2,0,5],[2,0,1]],[0,1,0],1,[[.3,3],[.3,7],[.8,7],[.8,3]]);
  mesh.build(root);
  const geometry=root.children[0].geometry,{uv}=geometry.attributes;
  const manual=uv.array.slice(-12);
  dressTimber(T,geometry);
  assert.deepEqual(uv.array.slice(-12),manual);
  for(let i=0;i<24;i+=3){
    const v=[0,1,2].map(j=>uv.getY(i+j));
    close(Math.max(...v)-Math.min(...v),5);
  }
});

test('Gorge uses local PBR channels and stamps contacts at the supporting elevation',()=>{
  const k={};
  for(const name of ['limestone','darkStone','riverstone','cobble','gravel','plaster','salmon','blue','ochre','shutter','iron','glass'])
    k[name]=new T.MeshStandardMaterial();
  const layout=createLayout();
  riverFinishes(T,k);
  for(const m of [k.wood,k.pavement]){
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap,m.aoMap);
    assert.equal(m.map.image.data.length,m.normalMap.image.data.length);
    assert.equal(m.map.image.data.length,m.aoMap.image.data.length);
    for(const texture of [m.map,m.normalMap,m.aoMap]){
      assert.ok(texture.generateMipmaps);
      assert.equal(texture.wrapS,T.RepeatWrapping);
      assert.equal(texture.wrapT,T.RepeatWrapping);
    }
  }
  riverPatina(T,k,layout,.4);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  k.pavement.onBeforeCompile(shader);
  const {width,data}=shader.uniforms.gorgeField.value.image;
  // Stacked crates, an uphill stringer, a pew and the clear central aisle.
  for(const [x,z,y] of [[42.4,82.3,-3.5],[62,19.7,9.5],[20,57.5,.25],[63,11,9.5],[39,41.5,2.5]]){
    const offset=(Math.floor(z*10)*width+Math.floor(x*10))*4;
    assert.ok(data[offset]>150);
    assert.ok(Math.abs(data[offset+1]/12-5-y)<.07);
  }
  assert.equal(data[(110*width+660)*4],0);
  assert.notEqual(k.gravel.customProgramCacheKey(),k.pavement.customProgramCacheKey());
});
