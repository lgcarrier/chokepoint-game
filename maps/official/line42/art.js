import { createChasmMesher } from '../../shared/chasm-art.js';
import { createEnvironmentArtKit } from '../../shared/common.js';
import { streetArt } from './street.js';
import { platformArt } from './platform.js';
import { finishes, bakeStationLight } from './finishes.js';
import { wayfinding } from './wayfinding.js';
import { concourse } from './concourse.js';
import { stationGraphics, exhibition } from './graphics.js';

// Wayfinding shares a single print sheet. Draw the vectors at full resolution
// before mip generation so small direction arrows survive a long approach.
function signs(T,root) {
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=4096;
  const ctx=canvas.getContext('2d'),slots=new Map(),sheet=createChasmMesher(T);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshBasicMaterial({map,name:'wayfinding'});
  function sign(text,x,y,z,w,h,yaw=0,bg='#10233a',fg='#ffffff') {
    const key=[text,bg,fg].join('|');
    if(!slots.has(key)){
      const slot=slots.size,u=slot%2*1024,v=Math.floor(slot/2)*96;
      if(v+96>canvas.height)throw Error('Station sign atlas full');
      ctx.fillStyle=bg;ctx.fillRect(u,v,1024,96);
      ctx.save();ctx.translate(u+512,v+50);
      ctx.font='bold 69px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=fg;ctx.scale(1024/96*h/w,1);ctx.fillText(text,0,0,w/h*86);
      ctx.restore();slots.set(key,[u,v]);
    }
    const [u,v]=slots.get(key),a=(u+3)/2048,b=(u+1021)/2048,c=1-(v+93)/canvas.height,d=1-(v+3)/canvas.height;
    const dx=w/2*Math.cos(yaw),dz=-w/2*Math.sin(yaw);
    sheet.face(material,[[x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],[x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz]],
      [Math.sin(yaw),0,Math.cos(yaw)],1,[[a,c],[b,c],[b,d],[a,d]]);
  }
  return {sign,build:()=>sheet.build(root)};
}

export function stationArt(G,layout,root) {
  const T=G.THREE,kit=finishes(G),print=signs(T,root),lampSites=[];
  const world=createChasmMesher(T),lids=createChasmMesher(T),roofGroup=new T.Group();
  const instances=new Map(),transform=new T.Object3D(),unit=new T.BoxGeometry(1,1,1);
  // Shared map finishes read vertex colours, including on instanced solids.
  unit.setAttribute('color',new T.BufferAttribute(new Float32Array(unit.attributes.position.count*3).fill(1),3));
  root.add(roofGroup);
  const fixture=(x,y,z,color=0xfff5d9,power=1,long)=>lampSites.push({x,y,z,color,power,long});
  function part(material,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const tint=material.startsWith('#');
    if(tint)kit.paint??=new T.MeshStandardMaterial({roughness:.56});
    const finish=tint?kit.paint:kit[material];
    if(!finish)throw Error('Unknown station finish '+material);
    const key=material==='trim'?'trim':(tint?'paint':material)+(z<27?' street':x>=56&&z>=44?' platform':' concourse');
    if(!instances.has(key))instances.set(key,{finish,items:[]});
    transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(w,h,d);transform.updateMatrix();
    instances.get(key).items.push({matrix:transform.matrix.clone(),color:tint?new T.Color(material):null});
  }
  for(const b of [...layout.slabs,...layout.boxes]){
    if(!b.material)continue;
    const batch=layout.roofs.includes(b)?lids:world;
    const mat=b.id==='overpass-deck'?kit.deck:kit[b.material];
    batch.box(mat,...b.min,...b.max);
  }
  for(const {id,min:[x,y,z],max:[X,Y,Z],grade} of layout.walls){
    const count=grade?.count??1;
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,base=grade?grade.ya+t*(grade.yb-grade.ya):y;
      part('trim',(x+X)/2,base+.175,z+t*(Z-z),X-x+.036,.35,(Z-z)/count+(grade?0:.036));
    }
    if(id.startsWith('mid-parapet-')){
      part('trim',X+.01,y+.175,(z+Z)/2,.02,.35,Z-z);
      if(Y<-1)part('dark',(x+X)/2,Y+.016,(z+Z)/2,X-x+.04,.038,Z-z);
    }
    if(!grade&&Y-y>3){
      const band=y+2.5,pier=id.startsWith('pier-'),consigne=x<30&&z<52;
      const enamel=consigne?'#a64230':z>67&&X<51?'teal':'blue';
      const belt=(mat,lift,h,d)=>part(mat,(x+X)/2,y+lift,(z+Z)/2,X-x+d,h,Z-z+d);
      // The tile courses run through returns and across piers at metre scale.
      world.box(kit.dado,x-.012,y+.35,z-.012,X+.012,y+.85,Z+.012);
      belt('silver',.86,.034,.035);
      belt(enamel,.91,.066,.03);
      belt(enamel,2.5,.174,.022);
      belt('silver',2.385,.029,.03);
      world.box(kit.concrete,x-.018,band+.1,z-.018,X+.018,Y,Z+.018);
      if(pier){
        belt('dark',3.17,.16,.134);
        belt('silver',3.076,.036,.16);
        belt(enamel,2.2,.4,.045);
        belt('#db9a50',1.974,.04,.049);
        for(let i=0;i<4;i++){
          const yaw=i*Math.PI/2;
          print.sign(consigne?'A':'42',x+.45+Math.sin(yaw)*.475,y+2.195,
            z+.45+Math.cos(yaw)*.475,.55,.326,yaw,consigne?'#a53324':'#155596');
        }
        for(const s of [-1,1])for(const t of [-1,1])
          part('silver',x+.45+s*.449,y+1.16,z+.45+t*.449,.038,1.61,.038);
      }
    }
  }
  for(const r of layout.ramps){
    const {x,z,X,Z,ya,yb,count}=r,run=(Z-z)/count;
    for(let i=0;i<count;i++){
      const start=z+i*run,top=ya+(yb-ya)*(i+.5)/count;
      world.box(r.material==='steel'?kit.deck:kit.tread,x,yb-.28,start,X,top,start+run);
      part('dark',(x+X)/2,top+.005,start+run-.04,X-x,.01,.071);
      part('yellow',(x+X)/2,top+.01,start+run-.015,X-x,.012,.023);
    }
  }
  const mesh=new T.Mesh(),matrix=new T.Matrix4();
  const crates=createEnvironmentArtKit(T,(_,type)=>type==='wood'?kit.wood:kit.steel);
  for(const {kind,x,y,z,w,h,d} of layout.props)if(kind==='crate'){
    const braces=crates.crate(w,h,d);
    for(const side of [-1,1]){
      const face=z+side*(d/2+.019);
      part('white',x+w*.24*side,y+h*.29,face,.324,.176,.012);
      for(let i=0;i<8;i++)part('dark',x+(w*.24-.084+i*.023)*side,y+h*.29,face+side*.01,.01,.086,.009);
      // Two tension straps wrap over the lid. Their buckles and the
      // depot plate stay inside the profile of the existing wooden cleats.
      const strap=z+d*.313*side;
      part('trim',x,y+h+.008,strap,w+.04,.018,.047);
      for(const s of [-1,1]){
        const end=x+s*(w*.5+.017);
        part('trim',end,y+h*.5,strap,.015,h,.047);
        part('silver',end+s*.011,y+h*.72,strap,.023,.109,.084);
        part('dark',end+s*.021,y+h*.72,strap,.014,.065,.046);
      }
      const u=x+side*w*.5;
      part('dark',u+side*.006,y+h*.54,z,.015,.253,.434);
      print.sign('42',u+side*.018,y+h*.54,z,.406,.224,side*Math.PI/2,'#155596');
    }
    braces.position.set(x,y+h/2,z);
    // Feed the shared crate fittings into the same material batches as the
    // station so each wood rail or bolt costs no additional draw call.
    for(const group of braces.children)for(let i=0;i<group.count;i++){
      group.getMatrixAt(i,matrix);matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.position.add(braces.position);mesh.geometry=group.geometry;
      mesh.material=group.material.name.includes('wood')?kit.batten:kit.steel;
      world.model(mesh);
    }
  }
  const api={G,root,layout,part,sign:print.sign,fixture,kit,world};
  api.graphic=stationGraphics(api);
  streetArt(api);platformArt(api);concourse(api);wayfinding(api);exhibition(api);
  for(const [key,{finish,items}] of instances){
    const batch=new T.InstancedMesh(unit,finish,items.length);
    batch.name='line42-'+key;
    items.forEach(({matrix,color},i)=>{batch.setMatrixAt(i,matrix);if(color)batch.setColorAt(i,color);});
    batch.receiveShadow=true;batch.castShadow=!finish.transparent;batch.computeBoundingSphere();
    root.add(batch);
  }
  world.build(root);lids.build(roofGroup);print.build(root);
  // The roof solids already occlude the sun. Hidden indoor fittings do
  // not need to be resubmitted into the exterior sun shadow map.
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material.transparent||o.material.isMeshBasicMaterial||/ (platform|concourse)$/.test(o.name))o.castShadow=false;
  });
  bakeStationLight(T,root,lampSites,layout);
  let staticDraws=0,triangles=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    staticDraws++;
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
  });
  return {lampSites,beaconSites:[],staticDraws,triangles,trimCount:instances.get('trim').items.length,
    cutaway:enabled=>{roofGroup.visible=!enabled;}};
}
