import { fn, pb, ul, vb, z1 } from '../../../engine/harbor.js';
import { matchMaterial } from '../../shared/industrial-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { isotopeHarborNightLights } from './isotope-harbor-lights.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';

// The existing port builders operate in Chokepoint's local metre coordinates.
// Mount their meshes at this berth without registering their native collisions.
function buildIsotopeHarbor(G) {
  const T=G.THREE, waterY=-13.3, shipScale=1.35, quayY=waterY+1.6*shipScale;
  const root=new T.Group(),machineGroup=new T.Group(),vesselGroup=new T.Group(),yard=new T.Group();
  root.name='isotope-maritime-terminal';machineGroup.name='isotope-ship-to-shore-crane';
  vesselGroup.name='isotope-moored-kittiwake';yard.name='isotope-berth-04';
  root.add(machineGroup,vesselGroup,yard);
  const cadence=pb(),sailing=pb(),crane=z1(G,cadence),ship=vb(G,sailing);
  machineGroup.scale.setScalar(2.5);machineGroup.rotation.y=Math.PI;
  machineGroup.position.set(198+23.5*2.5,quayY,27);
  const payloadSize=isotopeSizeCraneLoad(T,crane.spreader,2.5);
  vesselGroup.scale.setScalar(shipScale);vesselGroup.rotation.y=Math.PI;
  vesselGroup.position.set(204.55,quayY,-4);
  machineGroup.add(crane.root);vesselGroup.add(ship.root);
  for(const [source,group,name] of [[cadence,machineGroup,'gantry'],[sailing,vesselGroup,'vessel']]){
    const mesh=source.build();
    if(mesh){mesh.name='isotope-'+name+'-navigation-lamps';group.add(mesh);}
  }

  const {board,stencil,owner}=isotopeShippingIdentity(T);
  const colors={slab:matchMaterial(G,'concrete_dirty',false),wall:matchMaterial(G,'concrete',false),
    steel:G.mats.get('steel_dark',{vertexColors:true}),zinc:G.mats.get('steel_galv',{vertexColors:true}),
    paint:G.mats.get('paint_yellow',{vertexColors:true}),rubber:G.mats.get('rubber',{vertexColors:true}),
    teal:G.mats.get('paint_teal',{vertexColors:true}),roof:G.mats.get('corrugated_roof',{vertexColors:true})};
  const draw=createChasmMesher(T,colors);
  const {box,face,beam}=draw;
  const quay={west:164,east:224,north:-10,south:114};
  box(colors.wall,quay.west,waterY-3,quay.north,quay.east,quayY,quay.south,{top:colors.slab});
  box(colors.zinc,quay.west-.11,quayY-.19,quay.north,quay.west+.2,quayY+.025,quay.south);
  // The native crane rail centres are at local X=18.5 and 28.5. The vessel's
  // own gangway and moorings terminate at local X=29.2, just onto the quay.
  const railX=[185.5,210.5];
  for(const x of railX){
    box(colors.steel,x-.15,quayY-.015,-8,x+.15,quayY+.11,112);
    for(let z=-7;z<=111;z+=2.5){
      box(colors.zinc,x-.45,quayY+.012,z-.15,x+.45,quayY+.057,z+.15);
    }
  }
  for(let z=-9;z<114;z+=4.2)
    box(colors.paint,quay.west+.26,quayY+.009,z,quay.west+.49,quayY+.016,Math.min(z+2.1,114));
  for(const z of [-5,8,20,35,63,84,102,110]){
    box(colors.rubber,quay.west-.25,waterY-.26,z-.66,quay.west+.01,quayY-.15,z+.66);
    beam(colors.zinc,[quay.west-.30,waterY+.1,z-.63],[quay.west-.30,quayY-.36,z+.63],.047);
  }
  const transfer=isotopeTransferRoad(G,draw,colors,quayY,waterY);
  const catalogue=new Map();
  function sharedProp(id,options) {
    const key=id+'/'+(options.color||'stock');
    if(!catalogue.has(key)){
      const model=G.props.build(id,{seed:741,wear:.42,doors:0,...options});
      if(!model)throw new Error('Missing shipping-terminal prop '+id);
      catalogue.set(key,model);
    }
    return catalogue.get(key);
  }
  let containers=0;
  const palette=['teal','red','grey','orange','blue'];
  for(const [x,z,layers,color] of [[174,0,2,1],[174,16,3,0],[178,0,2,4],
    [174,78,2,0],[174,94,3,3],[178,94,2,2],[217,20,2,4],[218,38,2,0],[217,57,3,1]]){
    for(let k=0;k<layers;k++){
      const prop=sharedProp('container40',{color:palette[(color+k)%palette.length]});
      prop.rotation.y=Math.PI/2;prop.position.set(x,quayY+k*2.591,z);
      draw.model(prop);containers++;
    }
  }
  for(const z of [-1.3,12.2,74.4,106.7]){
    const bollard=sharedProp('bollard_mooring',{});
    bollard.position.set(165.15,quayY,z);draw.model(bollard);
  }
  // Dispatch shed beyond the crane's travelling bogies. The steel fascia is
  // visible above the quay and the field of interchange stacks from the yard.
  box(colors.teal,197,quayY,82,222,quayY+10.55,102,{top:colors.roof});
  box(colors.steel,196.82,quayY+10.07,81.76,222.18,quayY+10.59,102.24);
  box(colors.roof,196.8,quayY+10.53,81.7,222.2,quayY+10.67,102.3);
  for(let z=83;z<101;z+=3.0){
    box(colors.zinc,196.89,quayY,z,197.04,quayY+8,z+.17);
    box(colors.steel,196.85,quayY+4.44,z+.45,196.97,quayY+6.55,z+2.6);
  }
  function panel(material,center,width,height,angle){
    const c=Math.cos(angle),s=Math.sin(angle),[x,y,z]=center;
    const at=(u,v)=>[x+c*u,y+v,z-s*u];
    face(material,[at(-width/2,-height/2),at(width/2,-height/2),at(width/2,height/2),at(-width/2,height/2)],
      [s,0,c],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  panel(board,[196.79,quayY+8.45,92],15.8,3.0,-Math.PI/2);
  panel(board,[72,1.93,26.235],8.46,1.70,0);
  // A shipping mark on the player-facing corrugated side of each landward
  // load repeats the ownership shown on the vessel and on the dispatch fascia.
  const cargo=(G.level?.layout?.props||[]).filter(p=>p.type==='container');
  for(const p of cargo){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    if(d>w)panel(owner,[x-w/2-.045,y+h*.52,z],d*.78,h*.48,-Math.PI/2);
    else panel(owner,[x,y+h*.52,z+d/2+.045],w*.78,h*.48,0);
  }
  // Project the owner's livery onto the *actual curved hull* using the same
  // mesh chart as the original KITTIWAKE bow marking. The ship keeps its name.
  for(const side of [-1,1]){
    const marking=new T.Mesh(ul(21.6,48.6,8.86,12.60,side,.068,26,3),stencil);
    marking.name='isotope-maritime-hull-livery';ship.root.add(marking);
  }
  const terminalGeometry=draw.build(yard);
  const lighting=isotopeHarborNightLights(G,{root,machine:machineGroup,vessel:vesselGroup,
    road:transfer.lamps,quayY,kit:colors});
  root.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=false;node.receiveShadow=false;node.frustumCulled=true;
    node.geometry.computeBoundingSphere();
  });
  root.updateMatrixWorld(true);
  const bounds=object=>{
    const extent=new T.Box3().setFromObject(object);
    return {min:extent.min.toArray(),max:extent.max.toArray()};
  };
  // Keep actual extremal points, including diagonals, so fitting a camera
  // doesn't waste space on the empty upper corners of the crane's AABB.
  function silhouette(object) {
    const dirs=[],v=new T.Vector3(),records=[];
    for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])
      if(x||y||z){dirs.push([x,y,z]);records.push({score:-Infinity});}
    object.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const attr=mesh.geometry.getAttribute('position');
      for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
        for(let k=0;k<dirs.length;k++){
          const d=dirs[k],score=v.x*d[0]+v.y*d[1]+v.z*d[2];
          if(score>records[k].score){records[k].score=score;records[k].point=[v.x,v.y,v.z];}
        }
      }
    });
    return [...new Map(records.map(r=>[r.point.map(n=>n.toFixed(1)).join(','),r.point])).values()];
  }
  const waterline=[];
  const stations=[0,2,5,10,15,22,36,49,57,61,63];
  for(const side of [-1,1])for(const station of (side<0?stations:stations.slice().reverse())){
    const p=vesselGroup.localToWorld(fn(station,-1.6,side));
    waterline.push([p.x,p.z]);
  }
  const framePoints=[...silhouette(crane.root),...silhouette(ship.root),...transfer.framePoints];
  for(const x of [164,224])for(const z of [-10,114])framePoints.push([x,quayY,z]);
  const shots={
    harbor_yard:[66.5,1.68,80.5,170,33,37],
    harbor_catwalk:[66,6.18,61.2,164,27,32],
    berth_link:[79,21,19,130,-5,-14],
    shipping_board:[68,1.68,36,73,2.4,26],
  };
  let drawCalls=0,triangles=0,elapsed=0;
  root.traverse(o=>{if(o.isMesh){drawCalls++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});
  const stats={source:'Chokepoint',operator:'Isotope Maritime',shipName:ship.name,craneId:'ISOTOPE 04',
    craneBuilder:'z1',vesselBuilder:'vb',lampBuilder:'pb',waterY,quayY,railX,containers,drawCalls,triangles,terminalGeometry,
    craneBounds:bounds(crane.root),shipBounds:bounds(ship.root),berthBounds:quay,
    cranePivot:[198,quayY,27],craneScale:2.5,shipScale,payloadSize,transfer:transfer.stats,
    lighting:lighting.stats,colliders:0,shadowCasters:0};
  function update(dt){
    if(!Number.isFinite(dt)||dt<0)return;
    elapsed=(elapsed+Math.min(dt,.25))%36000;
    cadence.uTime.value=sailing.uTime.value=elapsed;
    lighting.update(elapsed);
    crane.spreader.rotation.x=.012*Math.sin(elapsed*.52)+.004*Math.sin(elapsed*1.31+1);
    crane.spreader.rotation.z=.009*Math.sin(elapsed*.41+1.1);
    ship.radar.rotation.y=elapsed*1.9;
  }
  update(0);
  return {root,crane:crane.root,ship:ship.root,spreader:crane.spreader,radar:ship.radar,
    stats,shots,framePoints,waterline,reflectionLights:lighting.reflectionLights,update};
}

function isotopeSizeCraneLoad(T,spreader,scale) {
  // The crane towers over the dock, but its twistlocks still carry one
  // standard 40-foot box. Keep the trolley and its wire drop at gantry scale.
  const hook=-8.3, redBounds=new T.Box3(), p=new T.Vector3();
  spreader.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const original=mesh.geometry,geometry=original.clone(),points=geometry.attributes.position;
    for(let j=0;j<points.count;j++){
      p.fromBufferAttribute(points,j);
      const f=Math.min(1,Math.max(0,p.y/hook)),width=1+f*(1/scale-1);
      p.x*=width;p.z*=width;
      if(p.y<hook)p.y=hook+(p.y-hook)/scale;
      points.setXYZ(j,p.x,p.y,p.z);
      if(mesh.material.name==='paint_red')redBounds.expandByPoint(p);
    }
    points.needsUpdate=true;
    geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
    mesh.geometry=geometry;original.dispose();
  });
  const size=redBounds.getSize(p).multiplyScalar(scale);
  return size.toArray().map(n=>Math.round(n*100)/100);
}

function isotopeShippingIdentity(T) {
  function label(kind) {
    const painted=kind==='stencil',board=kind==='board';
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=board?208:160;
    const c=canvas.getContext('2d');
    const pale='#f2efdf',orange='#ed9b54',petrol='#25494f';
    if(!painted){
      c.fillStyle=petrol;c.fillRect(0,0,1024,canvas.height);
      c.strokeStyle='#9bafa9';c.lineWidth=3;c.strokeRect(5,5,1014,canvas.height-10);
      c.fillStyle=orange;c.fillRect(5,canvas.height-15,119,10);
    }
    const mx=77,my=board?90:80;
    // Three offset wave crests form the company's pennant.
    for(let i=0;i<3;i++){
      const y=my-44+29*i;c.fillStyle=i===0&&!painted?orange:pale;
      c.beginPath();c.moveTo(mx-48,y+15);c.lineTo(mx+4,y-2);c.lineTo(mx+44,y+2);
      c.lineTo(mx+19,y+12);c.lineTo(mx-46,y+29);c.closePath();c.fill();
    }
    c.textAlign='left';c.fillStyle=pale;c.font=board?'bold 77px sans-serif':'bold 95px sans-serif';
    c.fillText('ISOTOPE MARITIME',147,board?88:109,board?680:840);
    if(board){
      c.fillStyle='#e3d0aa';c.font='bold 30px sans-serif';
      c.fillText('PRODUCTION ET EXPORTATION D’ISOTOPES',150,140,680);
      c.fillStyle=pale;c.font='bold 28px sans-serif';c.fillText('ISOTOPE PRODUCTION & EXPORT',150,177,680);
      c.fillStyle=orange;c.fillRect(858,12,153,184);
      c.textAlign='center';c.fillStyle='#193d44';c.font='bold 21px sans-serif';
      c.fillText('QUAI / BERTH',934,58);c.font='bold 89px sans-serif';c.fillText('04',934,160);
    }
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return new T.MeshStandardMaterial({name:'isotope-maritime-'+kind,map:t,roughness:.82,
      metalness:.03,transparent:painted,alphaTest:painted?.23:0,depthWrite:!painted});
  }
  return {board:label('board'),stencil:label('stencil'),owner:label('owner')};
}

function isotopeTransferRoad(G,draw,kit,quayY,waterY) {
  const {box,face,beam,lathe}=draw;
  const asphalt=matchMaterial(G,'asphalt',false);
  const points=[[84,11.67],[84,5],[85.5,0],[89,-5.5],[95,-10.2],[102,-13.8],
    [111,-16.2],[123,-17.2],[146,-17.2],[163,-16.4],[173,-14.2],[179,-10.8],
    [182,-6.1],[182.7,-1.6],[182.7,4]];
  let chain=0;
  const road=points.map(([x,z],i)=>{
    if(i)chain+=Math.hypot(x-points[i-1][0],z-points[i-1][1]);
    return {x,z,chain};
  });
  const directions=road.slice(1).map((b,i)=>{
    const a=road[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    return [(b.x-a.x)/l,(b.z-a.z)/l];
  });
  for(let i=0;i<road.length;i++){
    const r=road[i],a=directions[Math.max(0,i-1)],b=directions[Math.min(i,directions.length-1)];
    // Mitered edges coincide at every bend. A level approach either side of
    // the descent connects the garage threshold to the lower ship apron.
    const denom=1+a[0]*b[0]+a[1]*b[1];
    r.nx=-(a[1]+b[1])/denom;r.nz=(a[0]+b[0])/denom;
    const grade=Math.max(0,Math.min(1,(r.chain-4)/(chain-14)));
    r.y=.055+(quayY+.035-.055)*grade;
  }
  const at=(p,width,lift)=>[p.x+p.nx*width,p.y+lift,p.z+p.nz*width];
  function interp(a,b,t){return Object.fromEntries(['x','z','y','nx','nz'].map(k=>[k,a[k]+(b[k]-a[k])*t]));}
  function band(a,b,w0,w1,h,m){
    face(m,[at(a,w0,h),at(b,w0,h),at(b,w1,h),at(a,w1,h)],[0,1,0]);
  }
  let piers=0,nextPier=13;
  const lamps=[];
  for(let i=0;i+1<road.length;i++){
    const a=road[i],b=road[i+1],distance=b.chain-a.chain;
    band(a,b,-3.5,3.5,0,asphalt);
    face(kit.wall,[at(a,-3.5,-.62),at(b,-3.5,-.62),at(b,3.5,-.62),at(a,3.5,-.62)],[0,-1,0]);
    for(const side of [-1,1]){
      const end=side*3.5;
      face(kit.wall,[at(a,end,-.62),at(b,end,-.62),at(b,end,.17),at(a,end,.17)],[side*a.nx,0,side*a.nz]);
      band(a,b,side*3.23,end,.17,kit.wall);
      beam(kit.zinc,at(a,side*3.39,.95),at(b,side*3.39,.95),.052);
      beam(kit.steel,at(a,side*3.39,.55),at(b,side*3.39,.55),.063);
      for(let s=Math.ceil(a.chain/3.15)*3.15;s<b.chain;s+=3.15){
        const p=interp(a,b,(s-a.chain)/distance);
        beam(kit.steel,at(p,side*3.39,.17),at(p,side*3.39,.98),.040);
      }
    }
    for(let s=Math.floor(a.chain/7)*7;s<b.chain;s+=7) {
      const lo=Math.max(a.chain,s),hi=Math.min(b.chain,s+3.25);
      if(hi>lo)band(interp(a,b,(lo-a.chain)/distance),interp(a,b,(hi-a.chain)/distance),-.074,.074,.012,kit.paint);
    }
    // A pair of transfer conduits follows the north side below deck height.
    for(const v of [-.40,-.76])beam(kit.teal,at(a,-3.70,v),at(b,-3.70,v),.14,.14,10);
    while(nextPier<b.chain){
      const p=interp(a,b,(nextPier-a.chain)/distance);
      for(const side of [-1,1]){
        const [x,,z]=at(p,side*2.10,0),bottom=waterY-1.18;
        box(kit.wall,x-.57,bottom,z-.54,x+.57,p.y-.60,z+.54);
        box(kit.steel,x-.65,waterY-.17,z-.62,x+.65,waterY+.18,z+.62);
      }
      beam(kit.wall,at(p,-3.23,-.81),at(p,3.23,-.81),.30,.31);
      if(piers%2===0){
        const v=at(p,3.35,.18);
        beam(kit.zinc,v,[v[0],v[1]+4.5,v[2]],.07,.07,8);
        beam(kit.steel,[v[0],v[1]+4.48,v[2]],at(p,1.84,4.78),.074);
        const [x,y,z]=at(p,1.84,4.74);
        box(kit.zinc,x-.29,y-.10,z-.14,x+.29,y+.10,z+.14);lamps.push([x,y,z]);
      }
      piers++;nextPier+=14.8;
    }
  }
  // Closed service shutter on the north garage wall, where the internal
  // dispatch yard hands freight to the off-map transfer road.
  for(const z of [11.755,12.225]){
    box(kit.steel,80.6,.04,z-.035,87.4,3.76,z+.035);
    box(kit.roof,80.78,.08,z-.056,87.22,3.51,z+.056);
    for(let h=.24;h<3.50;h+=.32)box(kit.zinc,80.80,h,z-.061,87.20,h+.030,z+.061);
  }
  // Rock armour widens the head and wraps the back of the berth. The working
  // west face stays straight so the vessel can remain alongside its fenders.
  const arm=[[154,-17.2],[161,-20],[176,-22.2],[191,-19.8],[212,-17.1],[226.2,-12.2],
    [231,1],[232.4,22],[229.1,48],[234.0,75],[231.0,98],[225.2,112],[216,119],[194,117],[179,114]];
  const rock=G.level?.root?.children.find(o=>o.material?.name?.includes('sandstone'))?.material||createMasonryFinish(G.THREE,'sandstone');
  const crest=arm.map(([x,z],j)=>[x,quayY+.18+.24*Math.sin(j*1.43),z]);
  const shore=[];
  for(let k=0;k+1<crest.length;k++){
    const a=crest[k],b=crest[k+1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
    const nx=dz/l,nz=-dx/l,inner=p=>[p[0]-nx*7,quayY-.12,p[2]-nz*7];
    face(rock,[inner(a),inner(b),b,a],[0,1,0],.77);
    for(let i=0,n=Math.ceil(l/3);i<=n;i++){
      const u=i/n,x=a[0]+u*dx,z=a[2]+u*dz,y=a[1]+(b[1]-a[1])*u;
      const noise=Math.sin(x*.36+z*.49),spread=3.5+.62*noise;
      const toe=[x+nx*spread,waterY-.62,z+nz*spread];
      if(i>0){
        const previous=shore[shore.length-1];
        face(rock,[previous.p,[x,y,z],toe],[nx,.38,nz],.83);
        face(rock,[previous.p,toe,previous.toe],[nx,.38,nz],.75);
      }
      shore.push({p:[x,y,z],toe});
      const cx=x+nx*(1.3+.5*noise),cz=z+nz*(1.3+.5*noise);
      lathe(rock,cx,waterY-.40,cz,[[0,1.4],[.65,1.7],[1.4+.35*noise,1.0],[1.8+.36*noise,.49]],6,k*.8+i*.63);
    }
  }
  const framePoints=[...crest, ...road.filter((_,i)=>i%3===0).map(p=>at(p,-3.6,1))];
  return {framePoints,lamps,stats:{id:'garage-to-berth-transfer-road',lengthM:Math.round(chain*10)/10,
    widthM:7,piers,lamps:lamps.length,garageEndpoint:at(road[0],0,0),berthEndpoint:at(road[road.length-1],0,0)}};
}

export { buildIsotopeHarbor };
