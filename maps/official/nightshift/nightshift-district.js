import { matchMaterial } from '../../shared/industrial-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { createNightshiftBuildings } from './nightshift-warehouses.js';
import { nightshiftSedan } from '../../shared/nightshift-art.js';

// Original winter port town. Coordinates share the headquarters datum and
// terminal axes. Every service court addresses a street in this same plan.
function nightshiftDistrictPlan() {
  const roads=[],buildings=[];
  function street(id,axis,plane,start,end,width,major=false){
    roads.push({id,axis,plane,start,end,width,major});
  }
  street('Harbour Road','x',-9,-246,302,10,true);
  street('Market Street','x',-66,-246,302,10,true);
  street('Viaduct Road','x',-139,-246,302,12,true);
  street('North Circular','x',-222,-246,302,12,true);
  street('Summit Street','x',-274,-246,302,8);
  street('West Furnace Row','x',36,-246,-76,8);
  street('East Furnace Row','x',42,130,302,8);
  street('Basin Street','x',100,-246,-76,8);
  street('Customs Way','x',100,130,302,9);
  for(const [name,x,south,width,major] of [
    ['Signal Street',-246,100,8,false],['Canal Street',-151,100,10,true],
    ['West Basin Drive',-76,113,8,true],['Cooper Lane',-32,-9,7,false],
    ['Founders Avenue',32,-9,9,true],['Union Street',94,-9,7,false],
    ['East Dock Road',130,112,10,true],['Mill Street',223,100,9,false],
    ['Overlook Road',302,100,8,false],
  ])street(name,'z',x,-274,south,width,major);
  // Connect the existing dispatch apron and its road into the city. On the
  // west, this service lane reaches the head of the working basin at z43.
  street('Dispatch Access','z',102,-9,21,6.4);
  street('West Terminal Access','z',-13,-9,43,6.4);
  function building(type,x,z,w,d,h,front) {
    const clearance=Math.max(0,8-x,x-92,4-z,z-90);
    buildings.push({type,x,z,w,d,h,front,seed:buildings.length*37+61,
      detail:clearance<78?'near':clearance<164?'mid':'far'});
  }
  // Distinct foreground frontages. The small building at the dispatch turn
  // and lower shop at the north entrance preserve sightlines to taller blocks.
  for(const args of [
    ['coldstore',-208,114,67,13.4,12.8,'north'],['depot',-260,78,14,25,11,'east'],
    ['fabrication',-116,17,43,21,14,'east'],['bonded',-105,62,32,24,16,'east'],
    ['coldstore',-122,88,36,12,12,'south'],['depot',-98,115,28,14,9,'east'],
    ['depot',-48,13,33,19,8,'south'],['chandlery',-32,30,18,13,9,'east'],
    ['bonded',-49,-37,21,30,15,'south'],['chandlery',-16,-32,17,20,11,'south'],
    ['bonded',5,-43,21,28,14,'south'],['tenement',21,-27,9,15,12,'south'],
    ['fabrication',51,-31,20,20,12.5,'south'],['chandlery',76,-28,17,16,10,'south'],
    ['tenement',73,-52,23,13,17,'north'],['coldstore',111,-37,18,32,15,'south'],
    ['tenement',154,-30,29,20,15.5,'south'],['chandlery',162,10,23,19,11,'west'],
    ['fabrication',153,62,27,25,14,'west'],['coldstore',189,74,32,21,13,'south'],
    ['bonded',191,22,28,25,15,'south'],['depot',153,113,25,13,8.5,'north'],
    ['chandlery',-107,-31,31,20,12,'south'],['tenement',-124,-53,28,13,14,'north'],
    ['tenement',165,-51,36,14,17,'north'],['bonded',201,-39,24,30,14,'east'],
  ])building(...args);
  // Western heavy sheds and eastern freight works continue past the near
  // apron. The rail corridor occupies z -158..-147 and stays free of buildings.
  const xEdges=[-246,-151,-76,-32,32,94,130,223,302];
  const bands=[[-274,-222],[-222,-139],[-139,-66],[-66,-9],[-9,36],[36,100]];
  for(const [row,band] of bands.entries())for(let col=0;col+1<xEdges.length;col++) {
    const left=xEdges[col],right=xEdges[col+1],width=right-left;
    if(row===3 && col!==0 && col!==7)continue;
    if(row>=4 && col!==0 && col!==7)continue;
    const north=row===5 && col===7?42:band[0], south=row===4 && col===7?42:band[1];
    const lower=row===1?-164:south, depth=lower-north;
    const mid=(left+right)/2,seed=row*29+col*17;
    const w=Math.min(width*.62,23+seed%19), d=Math.min(depth*.52,19+seed%12,width>60&&depth>=45?depth-33.5:Infinity);
    const innerCity=row<3 && col>=2 && col<=6;
    const types=innerCity?['tenement','bonded','tenement','chandlery']:['depot','fabrication','coldstore','bonded'];
    const h=innerCity?16+seed%12+Math.max(0,2-row)*3:10+seed%10;
    const center=Math.max(left+7.3+w/2,mid-(width>63?width*.13:0));
    building(types[(row+col)%4],center,lower-8-d/2,w,d,h,'south');
    if(width>60 && depth>=45){
      const w2=Math.min(width*.43,17+seed%13);
      const h2=innerCity?h+5:h*.81;
      building(innerCity?'tenement':types[(row+col+2)%4],mid+width*.20,north+7+8,w2,16,h2,'north');
    }
  }
  // The stepped uphill skyline follows the northern collector. Discrete taller
  // brick blocks, plus a water tower, form landmarks seen above the port offices.
  for(const [i,x] of [-213,-164,-125,-86,-52,-15,21,58,91,126,161,198,244,277].entries()){
    const h=[22,28,33,24,42,35,46,57,38,51,34,29,23,25][i];
    building(i%5===0?'bonded':'tenement',x,-289-(i%3)*3,19+i%3*4,15,h,'south');
  }
  return {roads,buildings};
}

function buildNightshiftDistrict(G) {
  const T=G.THREE,root=new T.Group(),plan=nightshiftDistrictPlan();
  root.name='nightshift-port-city';
  const standard=(name,color,roughness=.85,metalness=.06)=>new T.MeshStandardMaterial({
    name:'nightshift-city-'+name,color,roughness,metalness,vertexColors:true});
  const glow=(name,color)=>new T.MeshBasicMaterial({name:'nightshift-city-'+name,color,vertexColors:true});
  const kit={
    road:G.mats.get('asphalt',{vertexColors:true}),concrete:matchMaterial(G,'concrete_dirty',false),
    walk:standard('pavers',0x919296),snow:standard('snow',0xb8c9d6),
    yellow:standard('street-yellow',0xc1a167),white:standard('street-white',0xc5cbca),
    steel:standard('lamp-steel',0x596575,.7,.3),dark:standard('iron',0x343d49),
    pole:standard('creosote',0x6e6154),teal:standard('steel-green',0x46645f,.75,.22),
    red:standard('oxy-red',0x995b48),frame:standard('window-frames',0x515b65),rubber:standard('tyres',0x242c35),
    metal:standard('hubs',0x898f90,.56,.4),carBlue:standard('slate-enamel',0x4b6475,.5,.36),
    carOlive:standard('petrol-enamel',0x53655f,.48,.34),windshield:standard('vehicle-glass',0x668293,.32,.4),
    chalk:standard('lamp-glass',0xe2e4d7),amber:glow('sodium-lamp',0xffbd75),
    cool:glow('white-worklamp',0xc4e5f3),signal:glow('signal-red',0xf4714f),
  };
  // Baked pavement spill gives each lamp a footprint on the plowed street
  // without adding a dynamic light or a shadow map to a distant building.
  const lens=document.createElement('canvas');
  lens.width=lens.height=64;
  const paint=lens.getContext('2d'),pool=paint.createRadialGradient(32,32,0,32,32,32);
  pool.addColorStop(0,'rgba(250,174,90,.48)');pool.addColorStop(.37,'rgba(248,174,102,.24)');
  pool.addColorStop(.78,'rgba(236,174,117,.06)');pool.addColorStop(1,'rgba(218,184,150,0)');
  paint.fillStyle=pool;paint.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(lens);map.colorSpace=T.SRGBColorSpace;
  const spill=new T.MeshBasicMaterial({name:'quayside-ground-light',map,transparent:true,depthWrite:false,
    vertexColors:true,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1});
  const draw=createChasmMesher(T,kit),grade=-.105,sidewalk=.035;
  const stats={buildings:0,types:{},streets:plan.roads.length,junctions:0,driveways:0,
    vehicles:0,streetlights:0,utilityPoles:0,railSpans:0,draws:0,triangles:0};
  function paving(material,x,z,X,Z,y) {
    if(X<=x || Z<=z)return;
    draw.face(material,[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]],[0,1,0]);
  }
  function strip(road,start,end,low,high,material,y) {
    const p=road.plane;
    if(road.axis==='x')paving(material,start,p+low,end,p+high,y);
    else paving(material,p+low,start,p+high,end,y);
  }
  function gaps(start,end,occupied) {
    const spans=[];let cursor=start;
    for(const [a,b] of occupied.slice().sort((u,v)=>u[0]-v[0])){
      if(b<=cursor || a>=end)continue;
      if(a>cursor)spans.push([cursor,a]);
      cursor=Math.max(cursor,b);
    }
    if(cursor<end)spans.push([cursor,end]);
    return spans;
  }
  function intersects(r,q){
    return r.axis!==q.axis && r.start<=q.plane && q.plane<=r.end && q.start<=r.plane && r.plane<=q.end;
  }
  for(const r of plan.roads){r.curbs=[[],[]];r.cross=plan.roads.filter(q=>intersects(r,q));}
  stats.junctions=plan.roads.reduce((sum,r)=>sum+r.cross.length,0)/2;

  // Choose a visible frontage served by an actual unobstructed lane. A court
  // reaches the roadway through a dropped curb, including at destination sheds.
  function access(b,front) {
    const h=front==='north'||front==='south',side=front==='south'||front==='east'?1:-1;
    const a=h?b.x:b.z,p=h?b.z:b.x,w=h?b.w:b.d,d=h?b.d:b.w;
    const pos=a+w*((b.seed%3)-1)*.12,face=p+d*side/2;
    let nearest;
    for(const road of plan.roads){
      if(road.axis!==(h?'x':'z')||pos<road.start+3.2||pos>road.end-3.2)continue;
      const curb=road.plane-side*road.width/2,dist=(curb-face)*side;
      if(dist<=.08 || nearest&&dist>=nearest.dist)continue;
      const blocked=plan.buildings.some(o=>{
        if(o===b)return false;
        const oA=h?o.x:o.z,oP=h?o.z:o.x,oW=h?o.w:o.d,oD=h?o.d:o.w;
        return Math.abs(pos-oA)<oW/2+2 && oP+oD/2>Math.min(curb,face) && oP-oD/2<Math.max(curb,face);
      });
      if(!blocked)nearest={h,side,road,pos,curb,face,dist};
    }
    return nearest;
  }
  for(const b of plan.buildings) {
    const options=[b.front,...['north','south','west','east'].filter(v=>v!==b.front)];
    const candidates=options.map(front=>({front,drive:access(b,front)})).filter(o=>o.drive);
    const chosen=candidates[0]?.drive.dist<35?candidates[0]:candidates.sort((a,b)=>a.drive.dist-b.drive.dist)[0];
    if(!chosen)continue;
    b.front=chosen.front;
    b.drive=chosen.drive;
    const {h,side,road,pos,curb,face}=chosen.drive;
    const driveWidth=b.type==='coldstore'||b.type==='fabrication'?7.6:5;
    road.curbs[side>0?0:1].push([pos-driveWidth/2-.2,pos+driveWidth/2+.2]);
    const near=Math.min(curb,face),far=Math.max(curb,face);
    if(h)paving(kit.road,pos-driveWidth/2,near,pos+driveWidth/2,far,grade+.021);
    else paving(kit.road,near,pos-driveWidth/2,far,pos+driveWidth/2,grade+.021);
    stats.driveways++;
  }

  function streetLamp(x,z,height,axis,sign,colour=kit.amber) {
    const xp=axis==='z'?sign:0,zp=axis==='x'?sign:0;
    draw.box(kit.steel,x-.09,grade,z-.09,x+.09,height-.38,z+.09);
    draw.beam(kit.steel,[x,height-.62,z],[x+xp*.68,height,z+zp*.68],.062);
    draw.beam(kit.steel,[x+xp*.68,height,z+zp*.68],[x+xp*1.52,height,z+zp*1.52],.055);
    const X=x+xp*1.49,Z=z+zp*1.49;
    draw.box(kit.dark,X-.33,height-.2,Z-.28,X+.33,height+.04,Z+.28);
    draw.box(colour,X-.28,height-.23,Z-.23,X+.28,height-.195,Z+.23);
    const u=axis==='x'?6.1:4.15,v=axis==='x'?4.15:6.1,y=grade+.036;
    draw.face(spill,[[X-u,y,Z-v],[X-u,y,Z+v],[X+u,y,Z+v],[X+u,y,Z-v]],[0,1,0],1,
      [[0,0],[0,1],[1,1],[1,0]]);
    stats.streetlights++;
  }
  for(const r of plan.roads){
    const half=r.width/2;
    const cross=r.cross.map(q=>[q.plane-q.width/2,q.plane+q.width/2]);
    // East-west carriageways own intersections. Sidewalks and markings stop
    // before the crossings instead of continuing diagonally through moving lanes.
    for(const [a,b] of gaps(r.start,r.end,r.axis==='z'?cross:[]))strip(r,a,b,-half,half,kit.road,grade);
    const cut=cross.map(([a,b])=>[a-1.6,b+1.6]);
    for(const [a,b] of gaps(r.start,r.end,cut)){
      if(r.width>=8)for(let p=a+1;p<b-.6;p+=7.3)
        strip(r,p,Math.min(b,p+3.1),-.072,.072,kit.yellow,grade+.012);
      for(const s of [-1,1]){
        const lane=s*(half-.5);
        if(r.major)strip(r,a,b,lane-.047,lane+.047,kit.white,grade+.009);
      }
    }
    for(const s of [-1,1]){
      const sidewalkWidth=r.major?1.55:1.2;
      const lo=s<0?-half-sidewalkWidth:half,hi=s<0?-half:half+sidewalkWidth;
      const closures=[...cut,...r.curbs[s<0?0:1]];
      for(const [a,b] of gaps(r.start,r.end,closures)){
        const line=s*half;
        strip(r,a,b,lo,hi,kit.walk,sidewalk);
        if(r.axis==='x')draw.box(kit.concrete,a,grade,r.plane+line-.045,b,sidewalk+.015,r.plane+line+.045);
        else draw.box(kit.concrete,r.plane+line-.045,grade,a,r.plane+line+.045,sidewalk+.015,b);
        const edge=s*(half+sidewalkWidth*.8);
        for(let q=a+.9;q<b-1;q+=9.5){
          const span=Math.min(b-.25,q+2.8+(Math.floor(q+450)%4));
          strip(r,q,span,edge-.11,edge+.13,kit.snow,sidewalk+.011);
        }
      }
    }
    for(let a=r.start+10,n=0;a<r.end-7;a+=r.major?32:46,n++){
      const s=n%2?1:-1;
      if(cross.some(([lo,hi])=>a>lo-3.4&&a<hi+3.4)||r.curbs[s<0?0:1].some(([lo,hi])=>a>lo-.7&&a<hi+.7))continue;
      const p=r.plane+s*(half+1.14);
      streetLamp(r.axis==='x'?a:p,r.axis==='x'?p:a,r.major?6.5:5.3,r.axis,-s,n%7===1?kit.cool:kit.amber);
    }
    for(const q of r.cross){
      // Painted stop bars and paired transverse pedestrian lines on the
      // busier intersections. Only approach lanes leading into the junction.
      if(!r.major||!q.major)continue;
      for(const s of [-1,1]){
        const at=q.plane+s*(q.width/2+2);
        if(at-1<r.start||at+1>r.end)continue;
        strip(r,at-.08,at+.08,-half+.35,half-.35,kit.white,grade+.015);
        strip(r,at+s*.92-.06,at+s*.92+.06,-half+.35,half-.35,kit.white,grade+.015);
      }
    }
  }

  // Bare deciduous trees belong to residential streets and the canal gardens.
  // Keep branches, grates and trunks clear of doors, dock traffic and junctions.
  stats.streetTrees=0;
  for(const road of plan.roads.filter(r=>r.id==='Harbour Road'||r.id==='Market Street'||r.id==='Mill Street')){
    for(let a=road.start+15,index=0;a<road.end-5;a+=22.7,index++){
      if((road.id==='Harbour Road' && index%3===1) || road.cross.some(q=>Math.abs(a-q.plane)<q.width/2+5))continue;
      const sign=index%4===0?1:-1,side=road.plane+sign*(road.width/2+1.2),x=road.axis==='x'?a:side,z=road.axis==='x'?side:a;
      if(road.curbs[sign<0?0:1].some(([lo,hi])=>a>lo-2&&a<hi+2) ||
          plan.buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.7 && Math.abs(z-b.z)<b.d/2+1.7))continue;
      const h=4.9+1.3*Math.sin(index*1.78),start=[x,sidewalk,z];
      paving(kit.dark,x-.52,z-.52,x+.52,z+.52,sidewalk+.018);
      draw.beam(kit.pole,start,[x+.13,h*.71,z-.04],.105,.12,6);
      for(let branch=0;branch<5;branch++){
        const angle=(branch*.4*Math.PI+index*.68),vx=Math.cos(angle),vz=Math.sin(angle);
        const elbow=[x+vx*.47,h*(.64+.04*(branch%2)),z+vz*.47];
        const tip=[x+vx*(1.08+.10*(branch%3)),h*(.87+.035*(branch%4)),z+vz*(1.08+.10*(branch%3))];
        draw.beam(kit.pole,[x+.07,h*.51,z],elbow,.062,.057,5);
        draw.beam(kit.pole,elbow,tip,.037,.035,5);
        draw.beam(kit.pole,[tip[0]-.24*vx,tip[1]-.24,tip[2]-.24*vz],
          [tip[0]+vz*.46,tip[1]+.46,tip[2]-vx*.46],.023,.017,4);
      }
      stats.streetTrees++;
    }
  }

  // Facades share batches within four culling areas so a view toward the ship
  // does not submit the entire northern and eastern bank of office windows.
  const chunks=new Map();
  for(const b of plan.buildings){
    const area=b.z<-140?'upper-city':b.x<0?'west-bank':b.x>=126?'eastern-docks':'north-quarter';
    if(!chunks.has(area)){
      const layer=new T.Group(),mesh=createChasmMesher(T,kit);
      layer.name='nightshift-'+area;root.add(layer);
      chunks.set(area,{layer,mesh,models:createNightshiftBuildings(G,mesh)});
    }
    const stage=chunks.get(area);
    paving(kit.walk,b.x-b.w/2-.6,b.z-b.d/2-.55,b.x+b.w/2+.6,b.z+b.d/2+.55,sidewalk-.004);
    stage.models.building({...b,y:sidewalk});
    stats.buildings++;stats.types[b.type]=(stats.types[b.type]||0)+1;
  }
  function sedan(id,x,z,crosswise) {
    nightshiftSedan(draw,kit,{id:'district-car-'+id,position:[x,grade+.02,z],size:crosswise?[4.5,1.48,1.88]:[1.88,1.48,4.5]});
    stats.vehicles++;
  }
  const cars=[
    [-22,-11.8,1],[12,-6.25,1],[13,-11.7,1],[58,-11.8,1],[84,-6.25,1],[153,-11.8,1],
    [-73.6,75,0],[-78.2,53,0],[127.5,34,0],[132.7,55,0],[148,44.1,1],[179,98,1],
    [30,-47,0],[33.95,-94,0],[-99,-63.4,1],[-53,-68.5,1],[67,-63.4,1],[117,-68.5,1],
    [206,-136.4,1],[-146,-136.4,1],[-154,6,0],[226,-103,0],[-2,-219.2,1],
  ];
  cars.forEach(([x,z,cross],i)=>sedan(i,x,z,!!cross));
  function lorry(x,z,facingZ,body) {
    function local(u,y,v){return facingZ?[x+u,y,z+v]:[x+v,y,z+u];}
    function cub(mat,u,y,v,U,Y,V){draw.box(mat,...local(u,y,v),...local(U,Y,V));}
    cub(kit.dark,-1.13,.45,-4.2,1.13,.85,4.15);
    cub(body,-1.16,.89,-4.2,1.16,3.14,1.54);
    cub(kit.chalk,-1.1,.82,1.7,1.1,2.62,4.12);
    cub(kit.windshield,-.95,1.7,4.12,.95,2.38,4.15);
    for(const s of [-1,1]){
      const x0=s<0?-1.125:1.1;
      cub(kit.windshield,x0,1.7,2.3,x0+.026,2.35,3.78);
      cub(kit.amber,s<0?-.95:.6,1.04,4.13,s<0?-.6:.95,1.26,4.17);
      for(const ax of [-3.0,-2.15,3.15])
        draw.beam(kit.rubber,local(s*.94,.54,ax),local(s*1.24,.54,ax),.51,.51,10);
    }
    cub(kit.metal,-1.1,.87,-4.23,1.1,2.98,-4.20);
    for(const u of [-.59,.59])cub(kit.dark,u-.026,1.05,-4.26,u+.026,2.85,-4.23);
    stats.vehicles++;
  }
  for(const [i,b] of plan.buildings.entries()){
    if(b.detail==='far'||!b.drive||b.drive.dist<10.8||b.type==='tenement')continue;
    const {h,pos,side,face}=b.drive,p=face+side*5.45;
    lorry(h?pos:p,h?p:pos,h,i%2?kit.red:kit.teal);
  }

  // Riveted freight viaduct crossing above the streets. A run of enclosed
  // hoppers, bridge cable supports and signal lights give the railway direction.
  const railZ=-152,railY=5.8;
  draw.box(kit.dark,-253,railY-.61,railZ-4.0,307,railY,railZ+4);
  for(const side of [-1,1]){
    draw.box(kit.teal,-253,railY-.9,railZ+side*4-.11,307,railY+.28,railZ+side*4+.11);
    for(const gauge of [-.72,.72])
      draw.box(kit.metal,-253,railY+.10,railZ+side*1.75+gauge-.05,307,railY+.25,railZ+side*1.75+gauge+.05);
  }
  for(let x=-248;x<=302;x+=17.5){
    if(plan.roads.some(r=>r.axis==='z' && Math.abs(x-r.plane)<r.width/2+1.5))continue;
    for(const s of [-1,1])
      draw.box(kit.concrete,x-.56,grade,railZ+s*2.85-.51,x+.56,railY-.47,railZ+s*2.85+.51);
    draw.box(kit.concrete,x-.73,railY-1.06,railZ-3.78,x+.73,railY-.53,railZ+3.78);
    stats.railSpans++;
  }
  for(let i=0;i<6;i++){
    const x=-58+i*11.7,z=railZ+1.75;
    draw.box(kit.dark,x-5.4,railY+.55,z-1.25,x+5.4,railY+.98,z+1.25);
    draw.box(i%3===0?kit.red:kit.teal,x-5.2,railY+1.05,z-1.42,x+5.2,railY+4.25,z+1.42);
    for(const offset of [-4.1,-3.3,3.3,4.1])
      draw.beam(kit.rubber,[x+offset,railY+.53,z-1.05],[x+offset,railY+.53,z+1.05],.40,.40,8);
  }

  // A dedicated telegraph/power route follows West Basin Drive across the
  // dock access, then turns along the service entrance toward the bonded sheds.
  const poleLine=[[-69,112],[-69,89],[-69,67],[-69,44],[-69,22],[-69,-2],[-46,-2],[-21,-2]];
  for(const [i,[x,z]] of poleLine.entries()){
    draw.beam(kit.pole,[x,grade,z],[x,8.1,z],.145,.14,8);
    draw.box(kit.steel,x-1.05,7.66,z-.1,x+1.05,7.8,z+.1);
    for(const side of [-.82,0,.82]){
      draw.lathe(kit.chalk,x+side,7.78,z,[[0,.09],[.12,.13],[.15,.075],[.25,.08]],7);
      if(i===0)continue;
      const [prevX,prevZ]=poleLine[i-1],mid=[(prevX+x)/2+side,7.36,(prevZ+z)/2];
      draw.beam(kit.dark,[prevX+side,7.98,prevZ],mid,.021,.021,4);
      draw.beam(kit.dark,mid,[x+side,7.98,z],.021,.021,4);
    }
    stats.utilityPoles++;
  }
  // Coastal storage tanks, feed piping and a water tower vary the western
  // skyline. The tank yard sits in the inland half of the furnace block.
  for(const x of [-140,-129])for(const z of [53,65]){
    draw.lathe(kit.steel,x,grade,z,[[0,4.25],[.45,4.45],[8.6,4.45],[9.6,2.9],[9.9,.09]],18);
    for(const y of [2.3,5.5,8.5])
      draw.lathe(kit.metal,x,y,z,[[0,4.48],[.075,4.48]],18);
  }
  draw.beam(kit.teal,[-140,2.2,70],[-129,2.2,70],.22,.22,8);
  // A grain elevator beside the long cold-chain hall forms the western end
  // of the basin. The linked silo caps, conveyor and lit headhouse lift the
  // roofline above the container stacks without encroaching on the channel.
  for(const x of [-170.2,-164.35,-158.5])for(const z of [109.9,115.8]){
    const top=20.9+(z>114?0:.4);
    draw.lathe(kit.concrete,x,grade,z,[[0,2.65],[.85,2.78],[top,2.78],[top+.76,.95],[top+.82,.15]],20);
    for(const y of [7.4,14.2,top-.39])
      draw.lathe(kit.steel,x,y,z,[[0,2.795],[.10,2.795]],20);
  }
  draw.box(kit.concrete,-176,grade,109.8,-172.4,26.2,116.1);
  draw.box(kit.teal,-176.4,25.7,109.5,-171.9,30.7,116.3);
  for(let z=110.1;z<=115.5;z+=1.1)
    draw.box(kit.amber,-171.91,27.7,z,-171.87,28.75,z+.68);
  draw.box(kit.metal,-176.6,30.7,109.35,-171.7,30.92,116.4);
  draw.box(kit.signal,-174.6,30.93,112.8,-174.36,31.26,113.04);
  draw.box(kit.dark,-173.1,22.1,112.27,-155.6,22.55,113.78);
  draw.box(kit.snow,-173.05,23.9,112.17,-155.5,24.08,113.88);
  for(let x=-172.9;x<=-156;x+=2.8){
    draw.beam(kit.teal,[x,22.53,113.76],[x+2.55,23.93,113.76],.078,.068);
    draw.beam(kit.teal,[x,23.93,112.29],[x+2.55,22.53,112.29],.078,.068);
  }
  const tx=-47,tz=-205;
  for(const dx of [-3.1,3.1])for(const dz of [-3.1,3.1]){
    draw.beam(kit.dark,[tx+dx*1.35,grade,tz+dz*1.35],[tx+dx,18,tz+dz],.17,.17);
    draw.beam(kit.dark,[tx+dx*1.2,5.5,tz+dz*1.2],[tx-dx*.99,14.5,tz+dz*.99],.072,.072);
  }
  draw.lathe(kit.teal,tx,16.8,tz,[[0,1.23],[2,4],[7.3,4],[8.7,.16]],18);
  draw.lathe(kit.signal,tx,25.45,tz,[[0,.15],[.22,.15]],8);

  function finish(mesh,target){
    const metrics=mesh.build(target);
    stats.triangles+=metrics.triangles;stats.draws+=metrics.staticDraws;
  }
  finish(draw,root);
  for(const {layer,mesh,models} of chunks.values()){
    finish(mesh,layer);
    for(const k of ['windows','litPanes','signs','loadingBays'])stats[k]=(stats[k]||0)+models.stats[k];
  }
  root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
  return {root,stats};
}

export { buildNightshiftDistrict };
