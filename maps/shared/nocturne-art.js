import { createNocturneOrnaments } from '../official/nocturne/nocturne-ornaments.js';
import { villageDetailRecipe } from './village-detail-recipes.js';
import { villageProceduralFinish } from './village-procedural-finishes.js';
import { dressNocturneHouses } from '../official/nocturne/nocturne-houses.js';
import { dressNocturneInteriors } from '../official/nocturne/nocturne-interiors.js';
import { buildNocturneSurroundings } from '../official/nocturne/nocturne-surroundings.js';

// Indexed static batches share metre-scaled UVs across all village masonry.
// Inventory models retain their original normals, material and UV charts.
function createNocturneBatches(T) {
  const batches = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  function batch(material) {
    if (!material) throw Error('Nocturne geometry needs a material');
    if (!batches.has(material)) batches.set(material,{positions:[], normals:[], uvs:[], colors:[], indices:[]});
    return batches.get(material);
  }
  function polygon(mat, points, outward, shade=1, uv) {
    a.fromArray(points[0]); b.fromArray(points[1]).sub(a); c.fromArray(points[2]).sub(a);
    a.crossVectors(b,c);
    if (a.lengthSq() < 1e-11) return;
    a.normalize();
    const reverse = a.dot(b.fromArray(outward)) < 0;
    if (reverse) a.negate();
    const dest = batch(mat), first = dest.positions.length/3;
    for (let i=0; i<points.length; i++) {
      const [x,y,z] = points[i];
      dest.positions.push(x,y,z); dest.normals.push(a.x,a.y,a.z); dest.colors.push(shade,shade,shade);
      const coords = uv?.[i] || (Math.abs(a.y)>.58 ? [x,z] : Math.abs(a.x)>Math.abs(a.z) ? [z,y] : [x,y]);
      dest.uvs.push(...coords);
    }
    for (let i=1; i+1<points.length; i++)
      dest.indices.push(first,first+(reverse?i+1:i),first+(reverse?i:i+1));
  }
  function box(mat,lo,hi,shade=1) {
    for (let axis=0; axis<3; axis++) for (const side of [-1,1]) {
      const u=(axis+1)%3, v=(axis+2)%3, normal=[0,0,0]; normal[axis]=side;
      const points=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>{
        const p=lo.slice(); p[axis]=(side<0?lo:hi)[axis]; p[u]=(i?hi:lo)[u]; p[v]=(j?hi:lo)[v]; return p;
      });
      polygon(mat,points,normal,shade * (axis===1 && side<0?.83:1));
    }
  }
  function beam(mat,p,q,w,d=w) {
    const axis=new T.Vector3(...q).sub(new T.Vector3(...p)).normalize();
    const right=new T.Vector3(...(Math.abs(axis.y)>.98?[1,0,0]:[0,1,0])).cross(axis).normalize();
    const up=new T.Vector3().crossVectors(axis,right).normalize();
    const ring=point=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      new T.Vector3(...point).addScaledVector(right,i*w/2).addScaledVector(up,j*d/2).toArray());
    const start=ring(p),end=ring(q),norms=[up.clone().negate(),right,up,right.clone().negate()];
    for(let i=0;i<4;i++)polygon(mat,[start[i],start[(i+1)%4],end[(i+1)%4],end[i]],norms[i].toArray());
    polygon(mat,start,axis.clone().negate().toArray()); polygon(mat,end,axis.toArray());
  }
  function model(obj,materialFor) {
    obj.updateMatrixWorld(true);
    const normalMatrix=new T.Matrix3(), normal=new T.Vector3();
    obj.traverse(mesh=>{
      if(!mesh.isMesh) return;
      const geo=mesh.geometry, attr=geo.attributes, dest=batch(materialFor?materialFor(mesh.material):mesh.material), first=dest.positions.length/3;
      normalMatrix.getNormalMatrix(mesh.matrixWorld);
      for(let i=0; i<attr.position.count; i++) {
        a.fromBufferAttribute(attr.position,i).applyMatrix4(mesh.matrixWorld);
        normal.fromBufferAttribute(attr.normal,i).applyMatrix3(normalMatrix).normalize();
        dest.positions.push(a.x,a.y,a.z);dest.normals.push(normal.x,normal.y,normal.z);
        dest.uvs.push(attr.uv?.getX(i)||0,attr.uv?.getY(i)||0);
        dest.colors.push(attr.color?.getX(i)??1,attr.color?.getY(i)??1,attr.color?.getZ(i)??1);
      }
      const n=geo.index?.count??attr.position.count;
      for(let i=0;i<n;i++)dest.indices.push(first+(geo.index?.getX(i)??i));
    });
  }
  function build(root) {
    let triangles=0;
    for (const [material,data] of batches) {
      const geo=new T.BufferGeometry();geo.setIndex(data.indices);
      for (const [name,key,width] of [['position','positions',3],['normal','normals',3],['uv','uvs',2],['color','colors',3]])
        geo.setAttribute(name,new T.Float32BufferAttribute(data[key],width));
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);mesh.name='village-'+(material.name||'prop');mesh.castShadow=material.name!=='nocturne-waterline';mesh.receiveShadow=true;root.add(mesh);
      triangles+=data.indices.length/3;
    }
    return {draws:batches.size,triangles};
  }
  return {polygon,box,beam,model,build};
}

function buildNocturneArt(G,layout,kit,root) {
  const T=G.THREE, draw=createNocturneBatches(T), roofs=createNocturneBatches(T);
  const {box,polygon,beam}=draw, catalog=new Map(window.portProps.map(e=>[e.id,e])), models=new Map(), inventory={};
  const lamps=[], wallBands=[], windows=[];
  const detail=createNocturneOrnaments(G,layout,kit,{draw,roofs,cuboid,lamps});
  const propFinishes=new Map(), palletWood=G.mats.get('wood_pallet');
  function villageFinish(material){
    if(material===palletWood)return kit.wood;
    if(!material.isMeshStandardMaterial)return material;
    if(!propFinishes.has(material)){
      // Keep the source PBR channels. Port shaders that read per-object tint
      // attributes cannot run on the merged village vertex format.
      const local=material.clone();local.onBeforeCompile=()=>{};
      local.customProgramCacheKey=()=>'nocturne-prop-pbr';
      propFinishes.set(material,local);
    }
    return propFinishes.get(material);
  }
  function cuboid(mat,x,y,z,w,h,d,shade=1) {
    box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  }
  function place(id,x,y,z,yaw=0,size) {
    const entry=catalog.get(id);
    if(!entry) throw Error('Missing village inventory prop '+id);
    if(!models.has(id))models.set(id,window.buildPortInventoryProp(G,entry,'industrial'));
    const obj=models.get(id);
    obj.position.set(x,y,z);obj.rotation.y=yaw;
    obj.scale.set(...(size?size.map((n,j)=>n/[entry.w,entry.h,entry.d][j]):[1,1,1]));
    draw.model(obj,villageFinish);inventory[id]=(inventory[id]||0)+1;
  }
  const supports=layout.boxes.filter(b=>!b.wall&&!b.cap&&b.render!==false)
    .map(b=>({...b,grade:()=>b.max[1]}));
  for(const r of layout.ramps){
    const axis=r.axis==='x'?0:2;
    supports.push({...r,grade:(x,z)=>r.ya+(r.yb-r.ya)*((axis===0?x:z)-r.min[axis])/(r.max[axis]-r.min[axis])});
  }
  // Clip each exposed wall face against the actual neighbouring floors. The
  // contact line can change grade halfway across one brush (e.g. the winery),
  // or occur at three different heights in a single apartment facade.
  function plinth(br) {
    const refs=br.trimBases??[br.min[1]];
    for(const axis of [0,2])for(const sign of [-1,1]){
      const along=2-axis, at=(sign<0?br.min:br.max)[axis],outside=at+sign*.04;
      const spans=supports.filter(f=>f.min[axis]-.04<=outside&&f.max[axis]+.04>=outside&&
        f.min[along]<br.max[along]&&f.max[along]>br.min[along]);
      const cuts=new Set([br.min[along],br.max[along]]);
      for(const f of spans){cuts.add(Math.max(br.min[along],f.min[along]));cuts.add(Math.min(br.max[along],f.max[along]));}
      const sorted=[...cuts].sort((l,r)=>l-r), normal=[0,0,0];normal[axis]=sign;
      const p=(u,y,t)=>axis===0?[at+sign*t,y,u]:[u,y,at+sign*t];
      const datum=(f,u)=>axis===0?f.grade(outside,u):f.grade(u,outside);
      for(let j=1;j<sorted.length;j++){
        const lo=sorted[j-1],hi=sorted[j],mid=(lo+hi)/2;
        if(hi-lo<.001)continue;
        for(const ref of refs){
          const floors=spans.filter(f=>mid>=f.min[along]&&mid<=f.max[along]).map(f=>({f,delta:Math.abs(datum(f,mid)-ref)}))
            .filter(a=>a.delta<(br.id.includes('-facade-')?3.3:1.1)).sort((a,b)=>a.delta-b.delta);
          const floor=floors[0]?.f;
          // A gallery floor only touches the inward face of its boundary.
          // Leave the exterior uninterrupted above street level.
          const house=layout.buildings.find(b=>br.id.startsWith(b.id+'-'));
          if(house&&ref>(br.trimBases?.[0]??br.min[1])+.5&&!floor)continue;
          const h0=Math.max(br.min[1],floor?datum(floor,lo):ref),h1=Math.max(br.min[1],floor?datum(floor,hi):ref);
          if(Math.max(h0,h1)+.35>br.max[1]+.01)continue;
          const shade=br.material==='darkStone'?.46:.82;
          polygon(kit.darkStone,[p(lo,h0,.023),p(hi,h1,.023),p(hi,h1+.35,.023),p(lo,h0+.35,.023)],normal,shade);
          polygon(kit.darkStone,[p(lo,h0+.35,.023),p(hi,h1+.35,.023),p(hi,h1+.35,0),p(lo,h0+.35,0)],[0,1,0],shade);
          if(br.material==='plaster'||br.material==='limestone')
            detail.skirt(p,lo,hi,h0,h1,normal,br.max[1]);
          wallBands.push({wall:br.id,y:h0,endY:h1,height:.35});
        }
      }
    }
  }
  for(const br of layout.boxes) {
    if(br.render===false) continue;
    const cutawayCeiling=['manor-ceiling','apartments-ceiling'].includes(br.id);
    const manorMasonry=/^manor-(front|back|west|east)-/.test(br.id);
    (cutawayCeiling?roofs:draw).box(manorMasonry?kit.limestone:kit[br.material],br.min,br.max);
    if(br.wall)plinth(br);
  }
  for(const ramp of layout.ramps) {
    for(const face of ramp.polys)polygon(kit[ramp.material],face.points,face.normal);
    // Outside stone stairways are supported by solid cheeks all the way
    // to grade. Leave the cellar and interior stair flights open underneath.
    if(/^(olive-|west-long-rise|garden-|manor-front|square-upper)/.test(ramp.id)){
      const rim=ramp.polys[0].points;
      for(let j=0;j<4;j++){
        const a=rim[j],b=rim[(j+1)%4];
        polygon(kit.limestone,[a,b,[b[0],-3.96,b[2]],[a[0],-3.96,a[2]]],ramp.polys[2+j].normal,.87);
      }
    }
    if(!ramp.stairs)continue;
    const [x0,,z0]=ramp.min,[x1,,z1]=ramp.max, delta=ramp.yb-ramp.ya;
    const n=Math.ceil(Math.abs(delta)/.145);
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n,y=Math.max(ramp.ya+delta*u,ramp.ya+delta*v)+.005;
      const along=ramp.axis==='x';
      box(kit[ramp.material],[along?x0+(x1-x0)*u:x0,y-Math.abs(delta/n)-.01,along?z0:z0+(z1-z0)*u],
        [along?x0+(x1-x0)*v:x1,y,along?z1:z0+(z1-z0)*v],.96+.04*(i%2));
    }
  }

  // The roof's ridge follows the authored collision ceiling. Removing the tile
  // skin in the overview reveals the same galleries, timber ties and walkways.
  function roof(b) {
    const along=b.axis==='x',u0=(along?b.x0:b.z0)-.32,u1=(along?b.x1:b.z1)+.32;
    const v0=(along?b.z0:b.x0)-.40,v1=(along?b.z1:b.x1)+.40,middle=(v0+v1)/2;
    const xyz=(u,y,v)=>along?[u,y,v]:[v,y,u];
    const eave=b.eave+.13,ridge=b.ridge, over=[0,1,0];
    const main=/manor|apartment/i.test(b.id);
    for(const v of [v0,v1]){
      const surf=[xyz(u0,eave,v),xyz(u1,eave,v),xyz(u1,ridge,middle),xyz(u0,ridge,middle)];
      const slope=Math.hypot(middle-v,ridge-eave);
      // Keep the far slope of the manor over its barrel loft, as in the
      // reference cutaway. The foreground gallery and the apartment rooms open.
      const dest=main&&!(b.id==='manor'&&v===v0)?roofs:draw;
      dest.polygon(kit.terracotta,surf,over,1,[[u0,0],[u1,0],[u1,slope],[u0,slope]]);
      dest.beam(kit.wood,xyz(u0,eave-.04,v),xyz(u1,eave-.04,v),.21,.18);
      for(let u=u0+.24;u<u1;u+=1.9){
        dest.beam(kit.tileEdge,xyz(u,eave+.02,v),xyz(u,ridge+.02,middle),.05,.065);
      }
      for(const u of [u0+.33,u1-.33]){
        const n=along?[u===u0+.33?-1:1,0,0]:[0,0,u===u0+.33?-1:1];
        draw.polygon(kit.plaster,[xyz(u,eave-.15,v),xyz(u,eave-.15,middle),xyz(u,ridge-.08,middle)],n);
      }
    }
    (main?roofs:draw).beam(kit.tileEdge,xyz(u0-.06,ridge+.03,middle),xyz(u1+.06,ridge+.03,middle),.22,.18);
    const trusses=main?3.5:5.8;
    for(let u=u0+.7;u<u1;u+=trusses){
      draw.beam(kit.wood,xyz(u,eave-.17,v0+.33),xyz(u,eave-.17,v1-.33),.18,.23);
      for(const v of [v0+.35,v1-.35])draw.beam(kit.wood,xyz(u,eave-.12,v),xyz(u,ridge-.13,middle),.18,.23);
      if(main)draw.beam(kit.wood,xyz(u,eave-.12,middle),xyz(u,ridge-.15,middle),.16);
    }
    if(!main){
      const u=u0+(u1-u0)*.31,v=middle+.75,p=xyz(u,ridge-.55,v);
      cuboid(kit.limestone,...p,.62,.98,.68);
      cuboid(kit.darkStone,p[0],p[1]+.98,p[2],.75,.13,.81);
      cuboid(kit.tileEdge,p[0],p[1]+1.11,p[2],.27,.36,.28);
    }
  }
  for(const building of layout.buildings)roof(building);

  // Only opaque stretches get shuttered windows. Searching the actual wall at the
  // sill, opening and lintel avoids ever painting over a doorway or playable window.
  const facades=layout.boxes.filter(b=>b.wall&&b.render!==false);
  const panes=new Set();
  function windowOn(axis,s,plane,y,sign,lit=false) {
    const xyz=(u,h,out)=>axis==='x'?[u,h,plane+out*sign]:[plane+out*sign,h,u];
    const frame=(mat,u,h,w,height,offset,depth)=>{
      const c=xyz(u,h,offset);
      cuboid(mat,...c,axis==='x'?w:depth,height,axis==='x'?depth:w);
    };
    const p=xyz(s,y,0),key=p.map(n=>Math.round(n*10)).join('/');
    if(panes.has(key))return;panes.add(key);
    windows.push({s,y,sign,axis,plane,lit,xyz,frame});
    frame(kit.marble,s,y-.07,1.40,1.71,.035,.12);
    frame(kit.shadow,s,y,1.18,1.53,.09,.09);
    frame(lit?kit.windowLit:kit.glass,s,y+.08,.97,1.32,.145,.03);
    frame(kit.wood,s,y+.08,.055,1.34,.18,.058);
    frame(kit.wood,s,y+.66,1.01,.058,.18,.058);
    for(const side of [-1,1]){
      const center=s+side*.872;
      frame(kit.shutter,center,y+.012,.48,1.52,.105,.105);
      for(let j=0;j<9;j++)frame(kit.shutter,center,y+.12+j*.145,.38,.048,.18,.071);
      for(const offset of [.08,1.42])frame(kit.iron,center,y+offset,.30,.028,.18,.044);
    }
    frame(kit.marble,s,y-.15,1.51,.12,.11,.29);
    frame(kit.marble,s,y+1.53,1.42,.10,.09,.27);
  }
  function closedWall(x,y,z,axis) {
    return facades.some(({min,max})=>x>=min[0]-.015&&x<=max[0]+.015&&z>=min[2]-.015&&z<=max[2]+.015&&
      y>=min[1]-.015&&y<=max[1]+.015&&(axis==='x'?max[0]-min[0]:max[2]-min[2])>1.4);
  }
  for(const b of layout.buildings){
    const base=b.base??layout.boxes.filter(w=>w.wall&&w.min[0]<b.x1&&w.max[0]>b.x0&&w.min[2]<b.z1&&w.max[2]>b.z0)
      .reduce((min,w)=>Math.min(min,w.min[1]),b.eave-5);
    for(const axis of ['x','z'])for(const side of [-1,1]){
      const along=axis==='x',lo=along?b.x0:b.z0,hi=along?b.x1:b.z1;
      const centerPlane=along?(side<0?b.z0:b.z1):(side<0?b.x0:b.x1);
      const count=Math.floor((hi-lo)/4.1);
      for(let j=0;j<count;j++)for(let y=b.eave-2.22;y>Math.max(base+.25,-.4);y-=3.15){
        const s=lo+(j+.5)*(hi-lo)/count;
        // The structural box can be centred on, or set just inside, the footprint.
        const strips=facades.filter(({min,max})=>(along?s>min[0]+1.05&&s<max[0]-1.05:s>min[2]+1.05&&s<max[2]-1.05)&&
          Math.abs((along?(side<0?min[2]:max[2]):(side<0?min[0]:max[0]))-centerPlane)<.85&&
          min[1]<=y+.05&&max[1]>=y+1.43);
        if(!strips.length)continue;
        const brush=strips[0],plane=(side<0?brush.min:brush.max)[along?2:0];
        const outside=plane+side*.22,x=along?s:outside,z=along?outside:s;
        // Party walls have no outward face; the next house occupies this space.
        if(layout.buildings.some(other=>other!==b && x>other.x0-.05 && x<other.x1+.05 &&
          z>other.z0-.05 && z<other.z1+.05 && y<other.eave && y+1.53>(other.base??0)))continue;
        if(!closedWall(along?s:plane,y+.7,along?plane:s,axis))continue;
        // Test the whole shutter width on the outward side. Inclined streets
        // can bury one end of an otherwise unobstructed lower-storey sill.
        const buried=[-1.09,0,1.09].some(offset=>supports.some(f=>{
          const u=along?x+offset:x,v=along?z:z+offset;
          if(u<f.min[0]||u>f.max[0]||v<f.min[2]||v>f.max[2])return false;
          const grade=f.grade(u,v);
          return grade>y-.37&&grade<y+1.9;
        }));
        if(buried)continue;
        windowOn(axis,s,plane,y,side,(j+Math.round(y)+Math.round(lo))%4===0);
      }
    }
  }

  // Elliptical stone voussoirs with joints on both faces of the passage.
  function arch(axis,x,y,z,width,height,depth,rise=Math.min(width*.36,height*.36),ring=.27,spandrel=true) {
    const xyz=(u,h,d)=>axis==='z'?[x+u,y+h,z+d]:[x+d,y+h,z+u];
    const forward=axis==='z'?[0,0,1]:[1,0,0], r=width/2, spring=height-rise;
    const n=Math.max(9,Math.ceil(width*2.4))|1;
    function curve(t,extra,d){return xyz((r+extra)*Math.cos(t),spring+(rise+extra)*Math.sin(t),d);}
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n+.002,b=(i+1)*Math.PI/n-.002;
      const keystone=i===Math.floor(n/2)?.07:0;
      const shade=.82+.17*(.5+.5*Math.sin(i*23+width)),outer=ring+keystone;
      for(const sign of [-1,1]){
        const d=sign*(depth/2+.025+keystone*.3);
        if(spandrel){
          const edge=sign*(depth/2-.012),lowA=curve(a,0,edge),lowB=curve(b,0,edge);
          const topA=[lowA[0],y+height+.065,lowA[2]],topB=[lowB[0],y+height+.065,lowB[2]];
          polygon(kit.limestone,[lowA,lowB,topB,topA],forward.map(v=>v*sign),.90);
        }
        polygon(kit.marble,[curve(a,0,d),curve(b,0,d),curve(b,outer,d),curve(a,outer,d)],forward.map(v=>v*sign),shade);
      }
      polygon(kit.limestone,[curve(a,0,-depth/2),curve(b,0,-depth/2),curve(b,0,depth/2),curve(a,0,depth/2)],[0,-1,0],shade*.87);
    }
    for(const side of [-1,1]){
      const center=xyz(side*(r+ring/2),0,0);
      cuboid(kit.limestone,...center,axis==='z'?ring:depth+.04,spring,axis==='z'?depth+.04:ring);
      cuboid(kit.darkStone,...center,axis==='z'?ring+.05:depth+.09,Math.min(.35,spring),axis==='z'?depth+.09:ring+.05);
      const capital=xyz(side*(r+ring/2),spring-.12,0);
      cuboid(kit.limestone,...capital,axis==='z'?ring+.12:depth+.17,.15,axis==='z'?depth+.17:ring+.12);
    }
  }
  for(const p of layout.portals)arch(p.axis,...p.position,p.width,p.height,p.depth,p.rise,p.ring);
  // The parvis loggia carries a full cornice with corbels under the balustrade.
  for(const [y,depth,h] of [[5.87,.99,.13],[6.00,1.14,.12],[6.14,1.28,.12]])
    cuboid(kit.limestone,50,y,34.44,36.25,h,depth);
  for(let x=32.3;x<67.8;x+=1.08)cuboid(kit.limestone,x,5.73,34.88,.21,.21,.36);
  for(const side of [-1,1]){
    cuboid(kit.wood,50+side*1.96,3,31.45,.15,2.93,1.48);
    cuboid(kit.wood,50+side*1.96,3.35,31.52,.19,.14,1.45);
    cuboid(kit.wood,50+side*1.96,5.30,31.52,.19,.14,1.45);
    for(const x of [32.47,67.53])for(let j=0;j<10;j++)
      cuboid(kit.limestone,x,3.03+j*.62,side<0?14.02:31.99,j%2?.78:1.09,.59,.58,.86+.1*(j%2));
  }
  // Ceiling joists and a wine rack give the lower hall a recognisable use.
  for(let x=33.1;x<67.4;x+=2.7){
    cuboid(kit.wood,x,5.76,17.8,.155,.22,7.4);
    cuboid(kit.wood,x,5.76,30.4,.155,.22,2.6);
  }
  for(const [x,y,z] of [[44.95,3,14.7],[46.0,3,14.7],[54.3,3,14.7],[55.35,3,14.7],[18.3,-2.8,44.2],[19.4,-2.8,44.2],[20.5,-2.8,44.2]])
    place('village-bottle-rack',x,y,z,0,[1.04,1.71,.49]);
  place('village-wine-press',65.5,3,15.3,-.4);
  place('village-demijohn',64.5,3,15.3,.2);
  place('village-demijohn',63.9,3,15,.26);

  for(const rail of layout.rails) {
    const a=new T.Vector3(...rail.a),b=new T.Vector3(...rail.b),delta=b.clone().sub(a);
    const height=rail.height??.98,n=Math.max(1,Math.round(delta.length()/.64));
    const raise=(p,h)=>[p.x,p.y+h,p.z];
    for(const h of [.15,height])beam(kit.wood,raise(a,h),raise(b,h),h===height?.12:.073);
    for(let j=0;j<=n;j++){
      const p=delta.clone().multiplyScalar(j/n).add(a),w=j===0||j===n?.14:.07;
      beam(kit.wood,raise(p,0),raise(p,height+.03),w);
    }
  }
  // Native cover volumes set the size and position of each visual model.
  let cask=0;
  for(const item of layout.props) {
    const [x,y,z]=item.position,[w,h,d]=item.size,yaw=item.yaw||0;
    switch(item.kind){
      case 'street-cover':
        place(item.asset,x,y,z,yaw,item.nativeSize ? undefined : item.size);break;
      case 'stall':
        // Match the actual four supports and canopy, including the clear
        // opening above the counter. The market trim follows these faces.
        cuboid(kit.wood,x,y,z,w-.1,.94,d-.10,.73);
        break;
      case 'barrels':
        if(w>1.25){
          for(const s of [-1,1])place('village-cask-cradle',x+s*w*.245,y,z,yaw,[w*.47,h,d*.88]);
        }else place('village-cask-cradle',x,y,z,yaw,[w,h,d]);
        cask++;break;
      case 'crate':
        place(cask++%2?'wine-bottle-crate':'lemon-produce-crate',x,y,z,yaw,[w,h,d]);break;
      case 'counter':
        cuboid(kit.wood,x,y,z,w,h-.08,d);
        cuboid(kit.limestone,x,y+h-.08,z,w+.07,.08,d+.06);
        place('village-coffee-mill',x-w*.36,y+h,z,.3);break;
      case 'fountain':{
        place('limestone-fountain-basin',x,y,z,yaw,[w,h,d]);
        // The basin in the original model has a dark disk beneath its rim.
        const waterLevel=y+h*.462, radius=w*.394, segments=44;
        const ring=(r,up)=>Array.from({length:segments},(_,i)=>[x+r*Math.cos(i*2*Math.PI/segments),waterLevel+up,z+r*Math.sin(i*2*Math.PI/segments)]);
        polygon(kit.water,ring(radius,.006),[0,1,0]);
        // Fine jets spill from the upper bowl into the basin. They are water,
        // so the physical cover remains the lower solid stone pedestal.
        for(let jet=0;jet<6;jet++){
          const angle=(jet+.36)*Math.PI/3;
          let previous=null;
          for(let j=0;j<=9;j++){
            const t=j/9,r=w*(.17+.145*t);
            const p=[x+Math.cos(angle)*r,y+h*(.94-.46*t*t)+.07*Math.sin(t*Math.PI),z+Math.sin(angle)*r];
            if(previous)beam(jet%3===1?kit.foam:kit.water,previous,p,.021+.012*t,.023);
            previous=p;
          }
        }
        for(const r of [.36,.54,.77]){
          const inside=ring(radius*r,.01),outside=ring(radius*r+.012,.011);
          for(let j=0;j<segments;j++)if(Math.sin(j*.64+r*9)>-.45){
            const k=(j+1)%segments;polygon(kit.foam,[inside[j],inside[k],outside[k],outside[j]],[0,1,0],.78);
          }
        }
        break;
      }
      case 'planter':
        place('stone-garden-trough',x,y,z,yaw,[w,h,d]);
        place('olive-tree',x,y+h*.65,z,yaw,[2.8,3.5,2.5]);break;
      default:throw Error('Unknown Nocturne prop '+item.kind);
    }
  }
  // Decorate the rooms with the same hand-drawn olive groves and hill
  // village paintings used in Village. Original textile charts carry their
  // own weave, frayed border and packed roughness.
  const paintings=new Map();
  function framed(name,x,y,z,width,height,axis,side){
    if(!paintings.has(name)){
      const chart=villageDetailRecipe(name,[384,256]),tex=new T.CanvasTexture(chart.canvas);
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      paintings.set(name,new T.MeshStandardMaterial({name:'nocturne-village-'+name,map:tex,roughness:.87,side:T.DoubleSide}));
    }
    const point=(u,h,d)=>axis==='x'?[x+u,y+h,z+side*d]:[x+side*d,y+h,z+u];
    const backing=point(0,-.045,.055);
    cuboid(kit.wood,...backing,axis==='x'?width+.09:.095,height+.09,axis==='x'?.095:width+.09);
    polygon(paintings.get(name),[point(-width/2,0,.115),point(width/2,0,.115),point(width/2,height,.115),point(-width/2,height,.115)],
      axis==='x'?[0,0,side]:[side,0,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  const cloth=villageProceduralFinish('redRug',[256,384]),canvas=new T.CanvasTexture(cloth.canvas);
  canvas.colorSpace=T.SRGBColorSpace;canvas.anisotropy=4;
  const textile=new T.MeshStandardMaterial({name:'nocturne-village-woven-rug',map:canvas,roughness:.98,side:T.DoubleSide});
  function carpet(x,y,z,w,d) {
    polygon(textile,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],
      [0,1,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  for(const y of [3.2,6.2]){
    const x=23.64,z=35.52;
    cuboid(kit.wood,x,y+.18,z,1.45,.27,2.08);
    cuboid(kit.plaster,x,y+.45,z,1.39,.17,2);
    cuboid(kit.wood,x,y,34.49,1.46,1.10,.13);
    for(const a of [-.61,.61])for(const b of [-.87,.87])cuboid(kit.wood,x+a,y,z+b,.12,.26,.13);
    cuboid(kit.plaster,x,y+.62,z-.65,.88,.11,.34);
    carpet(x,y+.625,z+.32,1.37,1.30);
    cuboid(kit.wood,30.5,y,65.31,1.95,1.04,.68);
    for(let j=0;j<3;j++){
      cuboid(kit.wood,30.5,y+.07+j*.30,64.955,1.84,.26,.04,.81);
      for(const dx of [-.48,.48])cuboid(kit.iron,30.5+dx,y+.18+j*.30,64.927,.13,.033,.07);
    }
    place('village-demijohn',31.1,y+1.04,65.25,-.1);
    framed(y===3.2?'painting5':'painting1',24.55,y+1.49,34.22,1.22,.86,'x',1);
    framed('painting4',30.45,y+1.45,65.77,1.28,.87,'x',-1);
    carpet(24.5,y+.012,36.99,2.32,.76);
  }
  for(const [x,y,z,id] of [[41.1,4.15,14.23,'painting4'],[56,4.19,14.23,'painting1'],[41,7.35,14.23,'painting5'],[58,7.35,14.23,'painting4']])
    framed(id,x,y,z,2.20,1.52,'x',1);
  carpet(49.8,3.012,23.6,6.0,3.5);
  carpet(57.6,6.212,18.0,3,2.18);
  // A cut-stone pedestrian bridge across the brook, and a vaulted barrel room.
  // Both sit clear of the upper floor and the cellar's central standing volume.
  arch('x',50,-3.7,77,9.2,3.21,6.98,2.36,.38);
  for(const z of [73,81]){
    for(const x of [45.9,54.1]){
      cuboid(kit.limestone,x,-3.68,z,.84,3.32,.92);
      cuboid(kit.darkStone,x,-.36,z,1,.27,1.04);
    }
  }

  // Walls beside the main bridge cut into a rocky stream valley. Use a real
  // water surface beneath the arch; the playable bridge remains above it.
  const bank=(x,z)=>-3.83+.12*Math.sin(x*1.1)+.19*Math.sin(z*1.7+x*.04);
  function brookEdge(x,side){return(side<0?72.95:81.6)+.58*Math.sin(x*.33+side)+.34*Math.cos(x*.82);}
  for(let x=13;x<83;x+=2){
    const end=x+2,lo=brookEdge(x,-1),hi=brookEdge(x,1),nextLo=brookEdge(end,-1),nextHi=brookEdge(end,1);
    polygon(kit.water,[[x,-3.95,lo],[end,-3.95,nextLo],[end,-3.95,nextHi],[x,-3.95,hi]],[0,1,0]);
    for(const side of [-1,1]){
      const inner=side<0?lo:hi,next=side<0?nextLo:nextHi;
      const face=[[x,-4.05,inner],[end,-4.05,next],[end,bank(end,next)+2.83,next+side*1.7],[x,bank(x,inner)+2.83,inner+side*1.7]];
      polygon(kit.cliff,face,[0,.8,-side],.8+.13*Math.cos(x*2));
    }
  }

  // A continuous cutaway island underlies the streets. Its edge follows the
  // built footprint row by row, with limestone beds sheared into small facets.
  // The bed is below the cellar and the stream so neither gets a terrain plug.
  const skin=layout.boxes.filter(b=>b.render!==false&&!b.id.startsWith('perimeter-'));
  const bands=[];
  for(let z=3;z<=97;z+=2){
    const nearby=skin.filter(b=>z>=b.min[2]-2.1&&z<=b.max[2]+2.1);
    if(!nearby.length)continue;
    const l=Math.min(...nearby.map(b=>b.min[0])),r=Math.max(...nearby.map(b=>b.max[0]));
    const erosion=.36+.34*Math.cos(z*2.41)+.21*Math.sin(z*.72);
    bands.push({z,l:l-.8-erosion,r:r+.8+erosion});
  }
  function cutHeight(x,z){return -3.88+.22*Math.cos(x*.63+z*.33)+.11*Math.sin(z*2.8);}
  function naturalEdge(a,b,normal) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/1.75);
    for(let j=0;j<n;j++){
      const p=(t,layer)=>{
        const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        const ridge=(.5+.5*Math.sin(x*2.7+z*.78))*(layer===1?.45:.18);
        return [x+normal[0]*ridge,layer===0?cutHeight(x,z):layer===1?-5.17+.26*Math.cos(x+z*.42):-7.12+.30*Math.sin(z+x),z+normal[2]*ridge];
      };
      const a0=p(j/n,0),a1=p((j+1)/n,0),m0=p(j/n,1),m1=p((j+1)/n,1),b0=p(j/n,2),b1=p((j+1)/n,2);
      const tone=.70+.28*(.5+.5*Math.sin(a0[0]*1.84+a0[2]*2.61));
      polygon(kit.cliff,[a0,a1,m1,m0],normal,tone);polygon(kit.cliff,[m0,m1,b1,b0],normal,tone*.82);
    }
  }
  for(let j=1;j<bands.length;j++){
    const a=bands[j-1],b=bands[j];
    // Thin strips under either shoreline, plus a submerged bed. The stream
    // can never reflect an unfilled patch of background through its surface.
    polygon(kit.cliff,[[a.l,-4.06,a.z],[a.r,-4.06,a.z],[b.r,-4.06,b.z],[b.l,-4.06,b.z]],[0,1,0],.83);
    naturalEdge([a.l,a.z],[b.l,b.z],[-1,0,0]);naturalEdge([a.r,a.z],[b.r,b.z],[1,0,0]);
  }
  for(const [b,sign] of [[bands[0],-1],[bands.at(-1),1]])naturalEdge([b.l,b.z],[b.r,b.z],[0,0,sign]);
  // A battered cliff face beneath the outer perimeter replaces vertical
  // concrete-looking skirts. Preserve the two bridge elevations and their
  // open arch. Vine stems and clusters stay on the outside of the parapet.
  const outer=layout.boxes.filter(b=>b.id.startsWith('perimeter-'));
  function vines(x,y,z,axis,sign,length,seed) {
    const at=(u,h,out)=>axis===0?[x+sign*out,h,z+u]:[x+u,h,z+sign*out];
    const normal=axis===0?[sign,0,0]:[0,0,sign];
    let prev=at(0,y,.11);
    for(let j=1;j<=14;j++){
      const t=j/14,drift=.20*Math.sin(seed+3.6*t)+.1*Math.sin(seed-8*t);
      const q=at(drift,y-length*t,.13+.10*Math.sin(t*3));
      beam(kit.foliage,prev,q,.025);prev=q;
      for(const d of [-1,1]){
        const u=drift+d*(.08+.12*Math.sin(j*4.41)**2),h=y-length*t+.09;
        polygon(kit.foliage,[at(u-d*.09,h+.05,.18),at(u,h+.13,.23),at(u+d*.09,h+.055,.21),at(u+d*.045,h-.11,.24)],normal,.70+.22*Math.sin(seed+j)**2);
      }
    }
  }
  for(const b of outer){
    const [,axisName,line]=b.id.split('-'),axis=axisName==='x'?0:2,along=2-axis;
    const sign=Math.abs(b.min[axis]-Number(line))<.01?1:-1,wall=(sign<0?b.min:b.max)[axis];
    const start=b.min[along],end=b.max[along],length=end-start,mid=(start+end)/2;
    if(axis===0&&Math.abs(wall-50)<5&&mid>71&&mid<83)continue;
    const exposed=!skin.some(other=>other.min[along]<mid&&other.max[along]>mid&&
      (sign>0?other.max[axis]>wall+.36:other.min[axis]<wall-.36));
    if(!exposed||length<1)continue;
    const divisions=Math.ceil(length/1.15),grade=(b.trimBases||[0])[0];
    const pos=(u,y,offset)=>axis===0?[wall+sign*offset,y,u]:[u,y,wall+sign*offset];
    const n=axis===0?[sign,0,0]:[0,0,sign];
    const strata=(u,k)=>{
      const j=Math.sin(u*1.26+wall*2.19),v=Math.cos(u*3.31+wall*.63);
      const levels=[[grade-.05+.07*v,.06],[grade-.83+.32*j,.39+.31*v],[-2.6+.44*v,.83+.31*j],[-4.2+.57*j,.43+.27*v],[-6.06+.27*v,.27+.14*j]];
      const [y,offset]=levels[k];return pos(u,y,offset);
    };
    for(let j=0;j<divisions;j++){
      const a=start+j*length/divisions,c=start+(j+1)*length/divisions;
      for(let k=0;k<4;k++){
        const aa=strata(a,k),ab=strata(c,k),bb=strata(c,k+1),ba=strata(a,k+1);
        const tint=.72+.26*Math.sin(a*2.14+wall*.9+k)**2;
        polygon(kit.cliff,[aa,ab,ba],n,tint);polygon(kit.cliff,[ab,bb,ba],n,tint*.97);
      }
      if(Math.sin(a*1.91+wall)>.46){
        const [x,y,z]=strata((a+c)/2,0);
        vines(x,y+.12,z,axis,sign,.94+1.15*Math.sin(a+wall*.73)**2,a);
      }
    }
  }
  function terrace(x0,z0,x1,z1,y) {
    const edge=(x,z)=>y+.07*Math.sin(x*.7+z*.9);
    const p=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>[x,edge(x,z),z]);
    polygon(kit.gravel,p,[0,1,0]);
    for(let j=0;j<4;j++){
      const a=p[j],b=p[(j+1)%4],n=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][j];
      polygon(kit.cliff,[a,b,[b[0],-4.08,b[2]],[a[0],-4.08,a[2]]],n);
    }
  }
  for(const area of [[23,16,31.7,21.8,1.6],[29.3,21.8,31.8,29,1.1],[64.3,34.9,71.8,36.9,.8],[66,59,71.9,60,.5],
    [21.9,72.2,33.9,78.9,-.85],[34.8,72.03,44.3,73.3,-1.55],[55.3,72.03,64.1,73.3,-1.55]])terrace(...area);
  for(const [x,y,z,w,h] of [[24.2,1.59,18.3,1.5,6.4],[30.4,1.6,18.5,1.4,5.6],[30.5,1.12,26.4,1.32,5.2],
    [67.7,.82,35.8,1.1,4.3],[69.6,.85,35.8,1.3,5.15],[28.4,-.85,76.2,1.26,4.2],[32.4,-.85,74,1.04,3.5],
    [38,-1.53,72.75,1.1,3.3],[60,-1.53,72.72,1.17,3.1]])place('italian-cypress',x,y,z,x*.31,[w,h,w*.87]);

  // Alpine-model rock shells, with the Mediterranean stone finish, line the
  // sloping banks. Low leaves and limestone splinters soften the water's edge.
  const geology=new T.IcosahedronGeometry(1,0), rock=new T.Mesh(geology,kit.cliff);
  for(let j=0;j<103;j++){
    const x=14+((j*61)%68)+.40*Math.sin(j*3),sign=j%2?1:-1,z=brookEdge(x,sign)+sign*(.52+.36*Math.cos(j*6.8));
    const s=.29+.37*(.5+.5*Math.sin(j*.63));
    rock.position.set(x,-3.67+.36*Math.sin(j*.85),z);rock.rotation.set(j*.29,j*1.22,j*.82);
    rock.scale.set(s*1.54,s*.79,s*1.18);draw.model(rock);
  }
  dressNocturneHouses(G,layout,kit,{cuboid,polygon,beam,place,carpet,framed,lamps});
  dressNocturneInteriors(layout,kit,{cuboid,polygon,beam,lamps});
  function lantern(x,base,z,wallDir,height=3.35){
    const wall=!!wallDir;
    const dx=wallDir?.[0]||0,dz=wallDir?.[1]||0;
    let h=base+height, xx=x,zz=z;
    if(wall){
      cuboid(kit.iron,x,h-.43,z,.21,.56,.21);
      beam(kit.iron,[x,h,z],[x+dx*.55,h+.13,z+dz*.55],.075);
      beam(kit.iron,[x,h-.31,z],[x+dx*.44,h+.09,z+dz*.44],.043);
      xx+=dx*.53;zz+=dz*.53;h-=.60;
    }else{
      cuboid(kit.darkStone,x,base,z,.41,.22,.41);
      cuboid(kit.iron,x,base+.22,z,.19,.58,.19);
      beam(kit.iron,[x,base+.59,z],[x,h,z],.094);
    }
    cuboid(kit.iron,xx,h,zz,.35,.095,.35);
    cuboid(kit.lantern,xx,h+.094,zz,.246,.414,.246);
    for(const i of [-1,1])for(const j of [-1,1])
      beam(kit.iron,[xx+i*.132,h+.09,zz+j*.132],[xx+i*.173,h+.51,zz+j*.173],.026);
    cuboid(kit.iron,xx,h+.49,zz,.44,.065,.44);
    for(const [a,b] of [[[-.22,-.22],[.22,-.22]],[[.22,-.22],[.22,.22]],[[.22,.22],[-.22,.22]],[[-.22,.22],[-.22,-.22]]])
      polygon(kit.iron,[[xx+a[0],h+.55,zz+a[1]],[xx+b[0],h+.55,zz+b[1]],[xx,h+.79,zz]],[0,1,0]);
    detail.lantern(xx,h,zz,wall?null:base);
    lamps.push([xx,h+.27,zz]);
  }
  function grade(x,z,limit=5) {
    const floor=G.physics.groundHeight(x,z,limit+.025);
    return Number.isFinite(floor)&&floor>=-3&&floor<=limit+.05?floor:null;
  }
  // Streetlamps line the parapets and the sides of the lanes, leaving each
  // nav spine free. The house-mounted fittings actually rest on a solid face.
  for(const [x,z] of [[46.68,73.4],[53.32,80.55],[36.6,85.8],[62.9,92.2],[36.4,68.4],
    [62.6,45.2],[12.2,64],[16.6,37],[82.4,69.2],[84.3,40.7],[64,9.8],[36,9.8]])
    {
      const y=grade(x,z);
      if(y===null)throw Error('Unsupported Nocturne streetlight at '+x+', '+z);
      lantern(x,y,z,null);
    }
  const mountWalls=facades.filter(br=>br.max[1]-br.min[1]>2.65);
  for(const b of layout.buildings){
    const isManor=b.id==='manor',isApt=b.id==='apartments';
    if(isManor)continue; // The arcade below owns the manor lamps.
    const side=isApt||b.x1<35?1:-1;
    const lo=b.z0,hi=b.z1,nom=side<0?b.x0:b.x1;
    const count=Math.max(1,Math.floor((hi-lo)/8));
    for(let i=0;i<count;i++){
      const u=lo+(i+.5)*(hi-lo)/count;
      const hit=mountWalls.find(({min,max})=>u>min[2]+.22&&u<max[2]-.22&&
        Math.abs((side<0?min:max)[0]-nom)<.76&&min[1]<6.1&&max[1]>4);
      if(!hit)continue;
      const x=(side<0?hit.min:hit.max)[0],z=u;
      const lampX=x+side*.54,lampZ=z;
      if(layout.buildings.some(other=>other!==b&&lampX>other.x0&&lampX<other.x1&&lampZ>other.z0&&lampZ<other.z1))continue;
      const floor=grade(x+side,z,2.9);
      if(floor===null)continue;
      const y=Math.max(hit.min[1],floor);
      if(y+2.88>hit.max[1])continue;
      lantern(x,y,z,[side,0],3.1);
    }
  }
  for(const x of [36.1,42.2,54.6,63.9])lantern(x,3,32.24,[0,1],2.70);
  // The manor's rear door opens onto the garden. Frame it with lamps on the
  // interior stone jambs and give the exposed Olive Alley stair its own pair.
  for(const x of [47.46,52.54])lantern(x,3.2,13.79,[0,-1],2.98);
  lantern(47.55,3,14.24,[0,1],2.68);
  lantern(52.45,3,14.24,[0,1],2.68);
  lantern(72.55,grade(72.55,42.5),42.5,null,2.90);
  lantern(84.45,grade(84.45,36.5),36.5,null,2.90);
  // Small, warm practicals reveal the cellar, the manor and apartment landings.
  for(const [x,y,z,ceiling] of [[26,-.52,50,-.22],[28,-.56,56,-.22],[52,5.87,23],[59,8.88,19,9.5],
    [28,2.76,47,2.98],[28,5.88,41,5.98],[27,8.85,47,9.2]]){
    if(ceiling)beam(kit.iron,[x,y+.055,z],[x,ceiling,z],.03);
    cuboid(kit.iron,x,y,z,.34,.055,.29);cuboid(kit.lantern,x,y-.15,z,.19,.15,.17);
    lamps.push([x,y-.19,z]);
  }
  const ornaments=detail.finish(windows);
  const roofGroup=new T.Group();roofGroup.name='nocturne-cutaway-roofs';root.add(roofGroup);
  const main=draw.build(root),lids=roofs.build(roofGroup);
  const surroundings=buildNocturneSurroundings(G,layout,kit);
  return {inventory,lamps,wallBands,roofGroup,ornaments,propFinishes:[...propFinishes.values()],surroundings:surroundings.stats,
    staticDraws:main.draws+lids.draws+surroundings.stats.draws,triangles:main.triangles+lids.triangles+surroundings.stats.triangles,
    windowCount:panes.size};
}

export { buildNocturneArt, createNocturneBatches };
