import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { platformLayout } from './platform.js';
import { streetLayout } from './street.js';

// Survey coordinates in metres, +Z south. The mockup lifts the concrete lids.
// Only the street and the upper portion of its glazed stairs see the sky.
export function stationLayout() {
  const boxes=[], faces=[], props=[], slabs=[], ramps=[], walls=[], roofs=[], portals=[];
  const U=-4, L=-8.5, lid=-.4, low=-5.2;
  const box=(id,x,y,z,X,Y,Z,material,surface='metal')=>{
    const b={id,min:[x,y,z],max:[X,Y,Z],material,surface};
    boxes.push(b);
    return b;
  };
  // The shared collider rasterizes walking faces separately from prop tops.
  function slab(id,x,y,z,X,Y,Z,material,surface) {
    const a=[[x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z]],b=a.map(([x,,z])=>[x,y,z]);
    faces.push({points:a,normal:[0,1,0],surface,walkable:true});
    faces.push({points:b,normal:[0,-1,0],surface});
    [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]].forEach((normal,i)=>{
      const j=(i+1)%4;
      faces.push({points:[a[i],b[i],b[j],a[j]],normal,surface});
    });
    slabs.push({id,min:[x,y,z],max:[X,Y,Z],material,surface});
  }
  function roof(id,x,z,X,Z,ceiling) {
    roofs.push(box(id+'-roof',x,ceiling,z,X,ceiling+.32,Z,'ceiling','concrete'));
  }
  function room(id,x,z,X,Z,y,ceiling,material='floor',surface='tile') {
    slab(id,x,y-.32,z,X,y,Z,material,surface);
    if(ceiling!=null)roof(id,x,z,X,Z,ceiling);
  }
  function ramp(id,x,z,X,Z,ya,yb,material,surface='tile') {
    const r={id,x,z,X,Z,ya,yb,material,surface,count:Math.ceil(Math.abs(ya-yb)/.17)};
    ramps.push(r);
    // Smooth capsule support under the treads, with closed risers at the sides.
    const points=[[x,ya,z],[x,yb,Z],[X,yb,Z],[X,ya,z]];
    faces.push({points,normal:[0,1,0],surface,walkable:true});
    for(const side of [x,X])faces.push({points:[[side,ya,z],[side,yb,Z],[side,yb-.3,Z],[side,yb-.3,z]],
      normal:[side===x?-1:1,0,0],surface});
    return r;
  }
  function wall(id,x,z,X,Z,y,top,material='tile',grade) {
    const b=box(id,x,y,z,X,top,Z,material,'concrete');
    walls.push({...b,grade});
  }
  // Coordinates denote the clear edges of a portal. All four returns receive trim.
  const north=(x,z,X,y,h)=>wall('N-'+x+'-'+z,x,z-.25,X,z,y,h);
  const south=(x,z,X,y,h)=>wall('S-'+x+'-'+z,x,z,X,z+.25,y,h);
  const west=(x,z,Z,y,h)=>wall('W-'+x+'-'+z,x-.25,z,x,Z,y,h);
  const east=(x,z,Z,y,h)=>wall('E-'+x+'-'+z,x,z,x+.25,Z,y,h);
  function header(id,x,z,X,Z,y,top,h=2.85) {
    portals.push({id,x,z,X,Z,y,h});
    if(y+h<top)box(id,x,y+h,z,X,top,Z,'concrete','concrete');
  }
  function flight(id,x,z,X,Z,ya,yb,material='floor',surface='tile') {
    const r=ramp(id,x,z,X,Z,ya,yb,material,surface);
    for(const a of [x-.25,X]){
      if(id==='mid'&&a===X)continue;
      wall(id+'-'+a,a,z,a+.25,Z,yb,id==='pavilion'?.15:lid,'tile',r);
    }
    roof(id,x,id==='pavilion'?27:z,X,Z,lid);
    return r;
  }
  function prop(id,kind,x,y,z,w,h,d,material,surface='metal') {
    props.push({id,kind,x,y,z,w,h,d});
    box(id,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,material,surface);
  }
  const crate=(id,x,y,z,w,h,d)=>prop(id,'crate',x,y,z,w,h,d,'wood','wood');
  const pillar=(x,z,y=U,h=lid)=>wall('pier-'+x+'-'+z,x-.45,z-.45,x+.45,z+.45,y,h);

  room('street',30,4,66,20,0,null,'asphalt','asphalt');
  streetLayout({box});
  flight('pavilion',45,20,50,30,0,U);
  // Close the exposed slot between the pavilion's back glass and station slab.
  box('pavilion-cap',45,lid+.32,27,50,.01,27.2,'dark');
  room('tickets',30,30,64,42,U,lid);
  north(30,30,45,U,lid); north(50,30,64,U,lid);
  south(30,42,43.75,U,lid); south(51.25,42,64,U,lid);
  west(30,30,36.6,U,lid); west(30,40.8,42,U,lid);
  east(64,30,36.6,U,lid); east(64,40.6,42,U,lid);
  header('lockers-portal',29.75,36.6,30,40.8,U,lid);
  header('arch-portal',64,36.6,64.25,40.6,U,lid);
  prop('booth','booth',38,U,31,6.5,1.14,1.9,'dark');
  box('counter',34.75,-2.86,30.05,41.25,-1.32,31.95,'glass','glass');
  for(const x of [53,54.2,55.4])prop('fares-'+x,'dispenser',x,U,30.5,1,2.13,.88,'blue');
  // A flush post on the end of the partition leaves extra turning room
  // in the first open lane for a player leading station staff.
  for(let i=0;i<10;i++)if(i!==6)
    prop('reader-'+i,'gate',36.25+2.5*i,U,34,.56,1.1,1.46,'silver');
  for(const x of [30,59])box('barrier-'+x,x,U,33.9,x===30?36:64,U+1.46,34.1,'glass','glass');
  // The six out-of-service lanes keep the approach on the kiosk side.
  // Three adjacent reader gaps remain open in both directions.
  box('closed-gates',36,U,33.91,51.25,U+1.76,34.09,'glass','glass');
  for(const x of [35,59])pillar(x,37.3);

  room('A',6,26,30,52,U,lid);
  north(6,26,30,U,lid); west(6,26,52,U,lid);
  east(30,26,30,U,lid); east(30,42,52,U,lid);
  south(6,52,19,U,lid); south(24,52,30,U,lid);
  for(const x of [12,20,26])for(const z of [34,44.6])pillar(x,z);
  for(const x of [11,17,23])prop('locker-'+x,'locker',x,U,26.54,5.4,2.32,.96,'steel');
  for(const [x,z,w,h,d] of [[9,46,2,1.5,2],[11.1,46,2,1.35,2],[25.8,32.6,2.2,1.4,1.6],
    [16,35,2.2,1.4,1.6],[26.7,45.2,2.2,1.4,1.6],[8,30,1.8,1.8,1.8],[28,49,2,1.65,1.9]])
    crate('stock-'+x,x,U,z,w,h,d);
  // Round the north end of the luggage bank to reach A from the paid hall.
  for(let i=0;i<4;i++)prop('island-'+i,'island',23.6,U,32.15+i*4.65,1.12,2.38,4.65,'steel');
  wall('locker-return',23.15,48.425,24.05,52,U,lid);
  crate('stock-high',9,U+1.5,46,1.3,1.2,1.3);
  flight('west',19,52,24,63,U,L);
  room('west',16,63,27,76,L,low);
  north(16,63,19,L,low); north(24,63,27,L,low);
  header('west-lintel',19,62.8,24,63,L,lid,3.3);
  west(16,63,76,L,low); south(16,76,27,L,low);
  east(27,66.4,67.5,L,low);
  // A fire wall screens the tube from the flight. The return is visible
  // from Control, but rotating players have to round its southern end.
  wall('tube-return',24,63,24.25,69.75,L,low);
  crate('west-maintenance',18,L,73.9,2.3,1.45,1.6);
  crate('west-maintenance-2',25.5,L,74.95,2,1.8,1.4);
  room('tube',27,63,56,66.4,L,low,'concrete','concrete');
  north(27,63,56,L,low); south(27,66.4,56,L,low);
  const section=(x,i)=>[x,-6.9+1.7*Math.sin(i*Math.PI/20),64.7+1.7*Math.cos(i*Math.PI/20)];
  const vault=Array.from({length:20},(_,i)=>[section(27,i),section(56,i),section(56,i+1),section(27,i+1)]);
  for(const points of vault)faces.push({points,normal:[0,-1,0],surface:'concrete'});

  flight('mid',43.75,42,51.25,52,U,L,'steel','metal');
  for(const x of [46.25,48.75])for(let i=0;i<20;i++){
    const y=U-4.5*(i+.5)/20;
    box('escalator-spine-'+x+'-'+i,x-.17,y-.16,42+i*.5,x+.17,y+1,42.5+i*.5,null);
  }
  room('landing',43.75,52,56,57,L,lid);
  // Flare the paid-side landing. A stepped parapet on the right opens a
  // diagonal sightline from the top of Mid through the 5 m arch to B.
  room('mid-bay',51.25,43.5,56,52,L,lid);
  north(51.25,43.5,56,L,lid);
  east(56,43.5,44,L,lid);
  box('bay-soffit',55.75,-1,44,56,lid,52,'concrete','concrete');
  const mid=ramps.find(r=>r.id==='mid');
  for(let i=0;i<mid.count;i++){
    const z=mid.z+i*10/mid.count,Z=mid.z+(i+1)*10/mid.count;
    const y=mid.ya+(mid.yb-mid.ya)*(i+.5)/mid.count;
    const top=z<43.4?lid:y+1.34;
    wall('mid-parapet-'+i,51.25,z,51.5,Z,L,top,'concrete',{...mid,ya:y,yb:y,count:1});
  }
  west(43.75,52,57,L,lid); south(43.75,57,56,L,lid);
  // A direct turn out of the paid hall. The last 4.8 m of this flight
  // project onto the east platform, ending just short of the bridge.
  room('east',64,25,80,41,U,lid);
  room('east-turn',80,25,86,37.8,U,lid);
  north(64,25,86,U,lid); west(64,25,30,U,lid);
  south(64,41,80,U,lid); east(80,37.8,41,U,lid);
  south(80,37.8,80.75,U,lid); south(85.25,37.8,86,U,lid); east(86,25,37.8,U,lid);
  pillar(70,34); pillar(76,30); crate('east-stock',73,U,38,2,1.55,2);
  crate('east-service',69,U,27,2.2,1.4,1.6);
  flight('east',81,37.8,85,48.8,U,L);
  header('east-lintel',81,43.75,85,44,L,lid,5);
  roof('B',56,44,92,78,-1);
  north(56,44,80.75,L,-1); north(85.25,44,92,L,-1); east(92,44,78,L,-1);
  west(56,44,52,L,-1); west(56,57,63,L,-1); west(56,66.4,78,L,-1);
  header('mid-lintel',55.75,52,56,57,L,lid,5.8);
  header('tube-lintel',55.75,63,56,66.4,L,-1,3.3);
  south(56,78,60,L,-1); south(64,78,92,L,-1);
  header('transfer-lintel',60,78,64,78.25,L,-1);
  platformLayout({ramp,crate,box:(id,...args)=>{
    if(id==='overpass-deck'||/^train-\d+-floor$/.test(id))slab(id,...args);
    else box(id,...args);
  }});

  // Cut the platform around both car bodies and stair foundations. Otherwise
  // the planner also finds spurious floor nodes inside those solids.
  const holes=slabs.filter(s=>s.id.endsWith('-floor')).map(({min,max})=>[min[0],min[2],max[0],max[2]]);
  for(const r of ramps)if(r.id.startsWith('overpass')||r.id==='east')holes.push([r.x,r.z,r.X,r.Z]);
  let pavement=[[56,44,92,78]];
  for(const [a,b,A,B] of holes)pavement=pavement.flatMap(([x,z,X,Z])=>{
    if(X<=a||x>=A||Z<=b||z>=B)return [[x,z,X,Z]];
    // The east approach and the bridge stairs overlap in X. Keep each
    // remainder inside its parent slab, even when a cut spans two slabs.
    const left=Math.max(x,a),right=Math.min(X,A);
    return [[x,z,left,Z],[right,z,X,Z],[left,z,right,b],[left,B,right,Z]].filter(([i,j,I,J])=>I>i&&J>j);
  });
  pavement.forEach(([x,z,X,Z],i)=>room('quay-'+i,x,z,X,Z,L,null));

  // A glazed waiting area shields B from the Mid and service sightlines.
  box('shelter-north',60.8,L,63.85,70.6,L+2.22,64,'glass','glass');
  box('shelter-west',60.8,L,64,60.95,L+2.22,72.9,'glass','glass');

  // Control sits just south of the tube with its second exit offset to the south.
  room('control',27,67.5,50,94,L,-5);
  west(27,67.5,69.7,L,-5); west(27,73.3,94,L,-5); north(27,67.5,50,L,-5);
  header('blast-door',26.75,69.7,27,73.3,L,-5);
  south(27,94,50,L,-5); east(50,67.5,81.5,L,-5); east(50,85.3,94,L,-5);
  header('security-door',50,81.5,50.4,85.3,L,-5);
  for(const [x,z] of [[35,74.8],[44.8,74.8],[35,86.8],[44.8,86.8]])
    prop('desk-'+x+'-'+z,'desk',x,L,z,4.4,.87,1.35,'dark');
  for(const x of [30.5,36,41.5,47])prop('rack-'+x,'rack',x,L,93.27,4.6,2.6,1.35,'black');
  room('transfer',50,81.5,60,85.3,L,low);
  room('transfer-turn',60,78,64,85.3,L,low);
  north(50,81.5,60,L,low); south(50,85.3,64,L,low);
  west(60,78,81.5,L,low); east(64,78,85.3,L,low);

  const point=([x,y,z])=>({x,y,z});
  const volume=(x,y,z,X,Z)=>({min:point([x,y-.1,z]),max:point([X,y+2.2,Z])});
  const anchors={street:[47.5,0,10],tickets:[47.5,U,38.7],A:[14.4,U,40.65],west:[21.5,L,64.7],
    mid:[47.5,L,54.5],tube:[40,L,64.7],east:[82,U,35.6],B:[67.65,L,71.05],
    transfer:[62,L,83.4],control:[39.5,L,79.5]};
  const spawns={MRC:[[30.8,0,5.55],[32.2,0,5.25],[30.9,0,7],[32.15,0,7.4],[31.35,0,8.75]],
    OPS:[[27.85,L,70.5],[27.95,L,71.75],[29.15,L,69.5],[29.05,L,70.95],[28,L,69.3]]};
  const zones=[
    ['street','Pavillon',30,4,66,20],['tickets','Guichets',30,20,64,42],
    ['A','Consigne • A',6,26,30,52],['west','Escalier ouest',16,52,27,76],
    ['mid','Escaliers mécaniques',43.75,42,56,57],['tube','Tunnel de service',27,63,56,66.4],
    ['east','Arche est',64,25,86,44],['B','Quais • B',56,44,92,78],
    ['transfer','Correspondance',50,78,64,85.3],['control','Régulation',27,67.5,50,94],
  ].map(([id,name,x,z,X,Z])=>({id,name,min:[x,z],max:[X,Z],minY:L-.1,maxY:5,anchor:anchors[id]}));
  const connections=['street tickets','tickets A','tickets mid','tickets east','east B','mid B',
    'A west','west tube','tube B','control west','control transfer','transfer B'].map(pair=>{
    const [from,to]=pair.split(' ');return {from,to};
  });
  return {boxes,faces,vault,slabs,walls,props,ramps,roofs,portals,clips:[],anchors,zones,connections,spawns,
    sites:{A:volume(11,U,32,22,46),B:volume(61.5,L,65,72,74)},siteGoals:{A:anchors.A,B:anchors.B},
    buyZones:{OPS:[volume(27,L,67.5,50,94)],MRC:[volume(30,0,4,66,20)]},
    rescueZones:[volume(30,L,77,48,82)],rescueGoal:anchors.control,
    hostages:[[13,U,30.3],[19,U,30.3],[32,U,31.6],[57.5,U,31.6]]};
}

export function stationCollision(physics,layout) {
  return addBasiliqueCollision(physics,layout,'line42-guard');
}
