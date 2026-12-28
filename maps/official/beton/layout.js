import { addBasiliqueCollision } from '../../shared/basilique-layout.js';

const volume=(x,y,z,X,Z)=>({min:{x,y:y-.15,z},max:{x:X,y:y+2.25,z:Z}});
const up=[0,1,0],down=[0,-1,0];

// Metres, north at z=0. Decks, rain occluders and standing surfaces share
// vertices, including the two stacked routes at the central crossing.
export function betonLayout(){
  const boxes=[],walls=[],roofs=[],glazing=[],clips=[],slabs=[],ramps=[],props=[],faces=[],rainFaces=[];
  function box(id,x,y,z,X,Y,Z,material='concrete',surface='concrete'){
    const b={id,min:[x,y,z],max:[X,Y,Z],material,surface};
    boxes.push(b);
    return b;
  }
  function wall(...args){
    const b=box(...args);walls.push(b);return b;
  }
  function roof(id,x,y,z,X,Z,material='pale'){
    roofs.push(box(id,x,y,z,X,y+.36,Z,material));
  }
  function prop(kind,x,y,z,w,h,d,surface='concrete'){
    const id=kind+'-'+props.length;
    props.push({id,kind,x,y,z,w,h,d,position:[x,y,z],size:[w,h,d]});
    box(id,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,null,surface);
    if(kind==='birch')box(id+'-stem',x-.11,y+h,z-.11,x+.11,y+h+2.6,z+.11,null,'wood');
  }
  function face(points,normal,surface,walkable=false){
    faces.push({points,normal,surface,walkable});
    if(walkable)rainFaces.push(points);
  }
  // Continuous slope for movement, treads for rendering. The solid return
  // below each landing keeps the player and visibility queries out of voids.
  function deck(id,x,z,X,Z,ya,yb=ya,surface='concrete',material='paving',bottom=-4.4){
    const top=[[x,ya,z],[x,yb,Z],[X,yb,Z],[X,ya,z]];
    const base=top.map(([x,,z])=>[x,bottom,z]);
    face(top,up,surface,true);face(base,down,surface);
    for(const [i,n] of [[0,[-1,0,0]],[1,[0,0,1]],[2,[1,0,0]],[3,[0,0,-1]]]){
      const j=(i+1)%4;
      face([top[i],top[j],base[j],base[i]],n,'concrete');
    }
    const slab={id,x,z,X,Z,ya,yb,top,bottom,material,surface};
    slabs.push(slab);
    if(ya!==yb)ramps.push(slab);
    return slab;
  }
  // Omit the buried floors under solid staircases. Otherwise the navigation
  // raster sees a second floor with edges leading out through the last riser.
  function aroundStair(id,x,z,X,Z,y,a,b,A,B,surface='concrete',material='paving'){
    const fill=(x,z,X,Z)=>{if(X>x&&Z>z)deck(id,x,z,X,Z,y,y,surface,material);};
    fill(x,z,X,b);fill(x,b,a,B);fill(A,b,X,B);fill(x,B,X,Z);
  }
  // Enclose exposed edges. A player clip above the parapet prevents a jump
  // into the decorative courtyards without stopping fire over the coping.
  function edge(x,z,X,Z,y=7.5,h=1.16,material='concrete'){
    const t=.12;
    const w=wall('edge-'+walls.length,x-t,y,z-t,X+t,y+h,Z+t,material);
    if(h<2)clips.push({min:[x-t,y+h,z-t],max:[X+t,y+3,Z+t]});
    return w;
  }
  function flight(id,x,z,X,Z,ya,yb,closed=false){
    const ramp=deck(id,x,z,X,Z,ya,yb,id==='drive'?'asphalt':'stair',id==='drive'?'asphalt':'pale');
    ramp.count=id==='drive'?1:Math.ceil(Math.abs(ya-yb)/.174);
    for(const a of [x-.2,X]){
      const wallTop=closed?Math.max(ya,yb)+3.35:null;
      const top=[[a,wallTop??ya+1.13,z],[a,wallTop??yb+1.13,Z],[a+.2,wallTop??yb+1.13,Z],[a+.2,wallTop??ya+1.13,z]];
      const base=top.map(([x,,z])=>[x,-4.4,z]);
      for(const [i,n] of [[0,[-1,0,0]],[1,[0,0,1]],[2,[1,0,0]],[3,[0,0,-1]]]){
        const j=(i+1)%4;
        face([top[i],top[j],base[j],base[i]],n,'concrete');
      }
      rainFaces.push(top);
      face(top,up,'concrete');
      walls.push({id:id+'-'+a,min:[a,ya,z],max:[a+.2,yb,Z],grade:ramp,top,base});
      if(!closed)clips.push({min:[a,Math.min(ya,yb),z],max:[a+.2,Math.max(ya,yb)+3,Z]});
    }
    if(closed)roof(id+'-lid',x-.2,Math.max(ya,yb)+3.35,z,X+.2,Z);
  }
  function windowWall(id,x,z,X,Z,y=7.5,height=3.2){
    const b=wall(id,x,y,z,X,y+height,Z,null,'glass');
    glazing.push(b);
  }
  // North elevator plaza and its two elevated glazed streets.
  deck('plaza',38,6.8,58,24,7.5);
  wall('elevators',38,7.5,6.56,58,11.75,6.8,null);edge(38,6.8,38,18);edge(38,22,38,24);
  edge(58,6.8,58,19);edge(58,23,58,24);
  edge(38,24,45.9,24);edge(50.1,24,51.5,24);edge(55.3,24,58,24);
  deck('west-link',28,18,38,22,7.5,7.5,'skybridge','tile',7.12);
  roof('west-link',27.84,10.7,18,38,22);
  windowWall('west-front',28,17.87,38,18.03);
  windowWall('west-end',27.84,18,28,22);
  windowWall('west-back',32,21.84,38,22);
  deck('rear',58,19,64,23,7.5,7.5,'skybridge','tile',7.12);
  roof('rear',58,10.7,19,64,23);
  windowWall('rear-front',58,18.97,64,19.13);
  windowWall('rear-back',58,22.87,64,23.03);
  flight('plaza-stair',45.9,24,50.1,35,7.5,3.5);

  // West garden, exposed terrace and two staggered flights.
  deck('A',10,22,36,46,7.5,7.5,'gravel');
  edge(10,22,28,22);edge(32,22,36,22);edge(10,22,10,46);
  edge(10,46,16,46);edge(20,46,36,46);
  // A projecting apron gives two players room to pass the hedge at A Short.
  deck('apron',36,30,37.8,38,7.5,7.5,'gravel','paving',7.12);
  deck('apron',36,42,37.8,46,7.5,7.5,'gravel','paving',7.12);
  edge(36,22,36,30);edge(36,30,37.8,30);edge(37.8,30,37.8,38);
  edge(37.8,42,37.8,46);edge(36,46,37.8,46);
  flight('garden',16,46,20,57,7.5,3.5);
  deck('terrace',14,57,30,68,3.5);
  deck('garden-link',26,54,36,57,3.5);
  deck('return',30,57,36,58,3.5);
  edge(14,57,16,57,3.5);edge(20,57,26,57,3.5);edge(26,54,26,57,3.5);
  edge(26,54,36,54,3.5);edge(30,58,36,58,3.5);
  edge(14,57,14,68,3.5);edge(30,58,30,68,3.5);
  edge(14,68,19.8,68,3.5);edge(24.2,68,30,68,3.5);
  flight('west',19.8,68,24.2,78,3.5,0);

  // A full-height void separates the northern stairs from the sky deck.
  aroundStair('court',36,35,64,58,3.5,50,42,54,52);
  edge(36,35,45.9,35,3.5);edge(50.1,35,64,35,3.5);
  edge(36,46,36,54,3.5);
  edge(64,44,64,58,3.5);
  edge(36,58,40,58,3.5);edge(44,58,64,58,3.5);
  deck('bridge',36,38,64,42,7.5,7.5,'skybridge','tile',7.12);
  roof('bridge',36,10.7,37.87,64,42.13);
  // A short link from the plaza keeps the defenders at bridge height
  // while the stairs just west of it continue down to the court.
  deck('north-link',51.5,24,55.3,38,7.5,7.5,'skybridge','tile',7.12);
  roof('north-link',51.39,10.7,24,55.41,37.87);
  windowWall('north-left',51.39,24,51.55,38);
  windowWall('north-right',55.25,24,55.41,38);
  windowWall('bridge-nw',37.8,37.87,51.5,38.03);
  windowWall('bridge-ne',55.3,37.87,64,38.03);
  windowWall('bridge-sw',37.8,41.97,50,42.13);
  windowWall('bridge-se',54,41.97,64,42.13);
  flight('sky-stair',50,42,54,52,7.5,3.5);
  for(const x of [40,59.5])wall('abutment-'+x,x,3.5,38,x+.62,7.12,42);

  // The duplex has an L-shaped mezzanine, wrapping around the double-height
  // living room. Leave both the stair well and the view onto B open.
  aroundStair('B',64,18,90,44,7.5,84,27,88,36,'concrete','tile');
  deck('loft',64,18,90,27,11,11,'concrete','wood',10.69);
  deck('balcony',80,27,84,35,11,11,'concrete','wood',10.69);
  flight('inside',84,27,88,36,11,7.5);
  roof('duplex',63.7,14.5,17.7,90.3,44.3);
  wall('north',64,7.5,18,90,14.5,18.36);
  for(const [z,Z] of [[18,19],[23,38.3],[41.7,44]])wall('west-'+z,64,7.5,z,64.32,14.5,Z);
  for(const [z,Z] of [[19,23],[38.3,41.7]])box('header-'+z,64,10.42,z,64.32,14.5,Z);
  wall('east',89.64,7.5,18,90,14.5,31);
  windowWall('corner-east',89.8,31,90,44,7.5,7);
  windowWall('corner-south',80,43.8,89.8,44,7.5,7);
  windowWall('south-lights',64,43.8,72,44,7.5,7);
  wall('entry',72,7.5,43.64,76,14.5,44);
  box('entry-top',76,10.48,43.64,80,14.5,44);
  for(const [x,z,X,Z] of [[64,27,80,27],[88,27,90,27],[80,27,80,35],[80,35,84,35]])
    edge(x,z,X,Z,11,1.06,'rail');
  wall('vestibule',64.32,7.5,23,82.4,10.69,23.3);
  wall('bookcase-return',64.32,7.5,34.5,72,9.04,34.9);
  wall('sideboard',76,7.5,34.5,79.1,8.82,34.9);
  wall('counter',69,7.5,25.5,73.6,10.69,25.85);
  wall('stack',79.65,7.5,27,80,14.5,30.5);
  wall('library',72,7.5,34.5,76,10.78,34.9);
  wall('bar-return',76.1,7.5,26.5,76.48,9.12,34.5);
  wall('screen',67.2,7.5,29,67.56,10.69,33.8);
  wall('upper-screen',70,11,18.36,70.35,14.5,22.5);
  wall('upper-return',77.8,11,22.5,78.16,14.5,27);
  // Riverfront approach and the sunken vehicle ramp cut through the quay.
  const street=(x,z,X,Z)=>deck('quay',x,z,X,Z,0,0,'asphalt','asphalt');
  street(14,78,47.6,88);street(52.4,78,69,88);street(14,88,69,96);
  edge(14,78,19.8,78,0);edge(24.2,78,47.6,78,0,4.2);
  edge(52.4,78,69,78,0,4.2);edge(14,78,14,96,0);edge(69,78,69,96,0);
  edge(14,96,69,96,0,1.17,'rail');
  roof('canopy',29,4.2,78,69,86.5);
  for(const x of [29.4,35.4,43.6,55.4,63.4,68.2])wall('colonnade-'+x,x,0,84.8,x+.62,4.2,85.6);
  box('clearance',47.2,0,78,52.8,4.2,78.52);
  flight('drive',47.6,78,52.4,88,-3.5,0);
  // Lower Mid. Keep the egress to the terrace open all the way up. Cover
  // the level bays and the last 5 m of the flight below the 0 m slab.
  aroundStair('parking',38,58,64,78,-3.5,40,58,44,75,'garage','concrete');
  wall('parking-west',37.7,-3.5,58,38,0,78);
  wall('parking-north',38,-3.5,57.7,64,0,58);
  for(const [x,X] of [[38,47.6],[52.4,64]])wall('parking-door-'+x,x,-3.5,78,X,0,78.28);
  wall('parking-east',64,-3.5,58,64.28,0,71);wall('parking-east-end',64,-3.5,75,64.28,0,78);
  roof('park-west',37.7,0,57.7,39.8,78);roof('park-east',44.2,0,57.7,64.28,78);
  roof('park-stair',39.8,0,72.5,44.2,78);
  flight('garage-rise',40,58,44,75,3.5,-3.5);
  for(const x of [46.2,54.2,61.4])for(const z of [61,68.5,75.5])
    wall('pier-'+x+'-'+z,x-.46,-3.5,z-.46,x+.46,0,z+.46);

  // Three staggered flights emerge from the garage, opening to the sky at
  // the last turn. Keep a landing at each reversal of the run.
  deck('service',64,71,82,75,-3.5,-3.5,'garage','concrete');
  roof('service',64,0,71,82.3,75.3);
  wall('service-n',64,-3.5,70.7,76,0,71);wall('service-e',80,-3.5,70.7,82.3,0,71);
  wall('service-end',82,-3.5,71,82.3,0,75);wall('service-s',64,-3.5,75,82.3,0,75.3);
  flight('east-low',76,63,80,71,0,-3.5,true);
  deck('landing-low',73,60,86,63,0);
  edge(73,60,80,60,0,3.35);edge(84,60,86,60,0,3.35);
  edge(73,60,73,63,0,3.35);edge(86,60,86,63,0,3.35);
  edge(73,63,76,63,0,3.35);edge(80,63,86,63,0,3.35);
  roof('east-low-turn',73,3.35,60,86,63);
  flight('east-middle',80,53,84,60,3.5,0,true);
  deck('landing-high',74,50,86,53,3.5);
  edge(74,50,76,50,3.5);edge(80,50,86,50,3.5);
  edge(74,50,74,53,3.5);edge(86,50,86,53,3.5);
  edge(74,53,80,53,3.5);edge(84,53,86,53,3.5);
  flight('east-top',76,44,80,50,7.5,3.5);
  wall('service-header',76,0,70.76,80,3.35,71);
  wall('middle-header',80,3.35,59.76,84,6.85,60);

  const tree=(x,y,z)=>prop('birch',x,y,z,2.8,1.3,2.8);
  for(const [x,z] of [[14,26],[14.5,34.6],[24.5,26.4],[33.5,28.55],[26.7,44.3],[41,11]])tree(x,7.5,z);
  tree(46,3.5,46);tree(23.1,3.5,59.2);
  prop('hedge',20.7,7.5,38.5,21.1,1.30,1.1);
  prop('hedge',33.9,7.5,38.65,1.13,1.43,14.3);
  for(const x of [19,25])prop('dome',x,7.5,30.4,2.8,1.3,2.8);
  for(const [x,y,z,w,h,d] of [
    [14,7.5,42,2.2,1.4,1.8],[27,7.5,36,1.84,1.9,1.8],[29.1,7.5,36,2.2,1.4,1.8],
    [14,7.5,40.2,2.2,1.4,1.8],[67,7.5,24.5,2.1,1.45,1.8],[69.3,7.5,33,2,1.5,1.75],
    [82,7.5,32,2.1,1.6,1.7],[74.8,7.5,39,2.2,1.6,1.8],[84,7.5,41,2,1.4,1.6],
    [73.5,11,21,2,1.3,1.6],[81.5,11,33,1.6,1.46,1.6],[27.6,3.5,64,2.2,1.45,1.8],
    [57.2,3.5,55,2.2,1.4,1.8],[60,-3.5,64,2.2,1.5,1.8],[70,-3.5,74,2,1.4,1.5],
    [40,0,80.2,2.2,1.56,1.8],[42,7.5,21,1.6,1.2,1.6]])prop('crate',x,y,z,w,h,d,'wood');
  for(const x of [37.4,59])prop('van',x,0,87.8,5.4,2.3,2.1,'metal');
  for(const x of [33.1,63.8])prop('container',x,0,80.3,6,2.6,2.5,'metal');
  for(const [x,y,z] of [[17,7.5,25],[33,7.5,25],[76.8,7.5,36.5],[50,3.5,39.5]])prop('bench',x,y,z,2.6,.98,.78);
  for(const [x,y,z,w,d] of [[13,7.5,23,5,1],[11,7.5,39,1,9],[31.8,7.5,45,2.8,1],[54,7.5,10,5,1],
    [56.8,7.5,14,1,6],[62,3.5,49,1.6,6],[38,3.5,49,1.6,5],[16,3.5,66.6,3,1]])
    prop('hedge',x,y,z,w,1.03,d);
  for(const [x,y,z] of [[15,0,94],[31,0,94],[47,0,94],[65,0,94],[24,3.5,65],[35,7.5,26],[53,7.5,22],[48,3.5,56]])
    prop('lamp',x,y,z,.26,4.2,.26,'metal');

  const anchors={north:[46,7.5,14],south:[50,0,90],A:[22,7.5,34],B:[75,7.5,30],
    west:[22,3.5,62],mid:[48,3.5,50],sky:[50,7.5,40],garage:[50,-3.5,72],
    rear:[61,7.5,21],east:[78,-3.5,73],loft:[83,11,24]};
  const zones=[
    ['north','Place des ascenseurs',38,8,58,24,7.5],['south','Quai du fleuve',14,78,69,96,0],
    ['A','Jardin sur le toit • A',10,22,36,46,7.5],['B','Duplex • B',64,18,90,44,7.5],
    ['west','Terrasses ouest',14,46,36,78,0],['sky','Passerelle vitrée',36,38,64,42,7.5],
    ['mid','Cour centrale',36,35,64,58,3.5,7.1],['garage','Stationnement',38,58,64,78,-3.5,0],
    ['rear','Rue intérieure',58,19,64,23,7.5],['east','Escalier est',64,44,86,75,-3.5]
  ].map(([id,name,x,z,X,Z,y,maxY=14.5])=>({id,name,min:[x,z],max:[X,Z],minY:y-.2,maxY,anchor:anchors[id]}));
  const connections=['north A','north mid','north rear','rear B','A sky','sky B','south west','west A',
    'west mid','south garage','garage mid','garage east','east B','mid sky','north sky']
    .map(pair=>{const [from,to]=pair.split(' ');return {from,to};});
  return {boxes,walls,roofs,glazing,clips,faces,rainFaces,slabs,ramps,props,zones,anchors,connections,
    spawns:{OPS:[anchors.north,[43,7.5,14],[49,7.5,14],[44.5,7.5,12],[47.5,7.5,12]],
      MRC:[anchors.south,[47,0,90],[53,0,90],[48.5,0,92],[51.5,0,92]]},
    buyZones:{OPS:[volume(38,7.5,8,58,24)],MRC:[volume(32,0,80,68,96)]},
    sites:{A:volume(16,7.5,28,28,40),B:volume(68,7.5,24,82,36)},siteGoals:{A:anchors.A,B:anchors.B},
    hostages:[[74,7.5,24],[76,7.5,24]],rescueGoal:[50,0,90],rescueZones:[volume(42,0,88,60,96)]};
}

export const betonCollision=(physics,layout)=>addBasiliqueCollision(physics,layout,'beton-guard');
