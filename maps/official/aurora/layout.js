import {addTerraceCollision} from '../../shared/terrace-collision.js';

// The plan is in metres. North is -Z. Each grade is authored once for the
// visual foundation, capsule, navigation, rain cover and wall returns.
const point=([x,y,z])=>({x,y,z});
const volume=(min,max)=>({min:point(min),max:point(max)});
const rect=(x,z,X,Z,y,Y=y,axis=2)=>[[x,y,z],[x,axis===2?Y:y,Z],[X,Y,Z],[X,axis===2?y:Y,z]];
const lift=(points,h)=>points.map(([x,y,z])=>[x,y+h,z]);
export function createLayout(){
  const slabs=[],walls=[],rails=[],roofs=[],props=[],boxes=[],crates=[],lamps=[],doors=[];
  function solid(kind,id,material,top,bottom,surface='metal'){
    const s={kind,id,material,top,bottom,surface};
    slabs.push(s);
    if(kind==='wall')walls.push(s);
    return s;
  }
  function floor(id,x,z,X,Z,y,mat='snow',Y=y,axis=2){
    const top=rect(x,z,X,Z,y,Y,axis);
    const s=solid('floor',id,mat,top,id==='span'?lift(top,-.4):rect(x,z,X,Z,-6),mat);
    if(Y!==y)Object.assign(s,{axis,stairs:mat!=='snow'});
    return s;
  }
  function wall(x,z,X,Z,y,h,m='hull',Y=y,axis=2){
    const base=rect(x,z,X,Z,y,Y,axis);
    return solid('wall',m,m,lift(base,h),base,m==='partition'?'wood':m==='glass'?'glass':'metal');
  }
  // The inner kickplate rises beside the tread. The back of the
  // stringer meets the lower room and keeps its own level datum.
  function stringer(x,z,X,Z,y,Y,axis,base,h,inside){
    const slab=wall(x,z,X,Z,base,h,'stringer');
    slab.top=rect(x,z,X,Z,y+h,Y+h,axis);
    Object.assign(slab,{axis,inside,railHeight:h});
  }
  function roof(x,z,X,Z,y,Y=y,m='hull'){
    const bottom=rect(x,z,X,Z,y,Y);
    roofs.push({min:[x,Math.min(y,Y),z],max:[X,Math.max(y,Y)+.38,Z]});
    return solid('roof','roof',m,lift(bottom,.38),bottom);
  }
  function edge(x,z,X,Z,y,Y=y){
    const a=[x,y,z],b=[X,Y,Z];
    rails.push({a,b,h:.48});
    const dx=x===X?.18:0,dz=z===Z?.18:0;
    wall(x-dx,z-dz,X+dx,Z+dz,y,.48,'curb',Y,dx?2:0);
  }
  // Airlock widths describe the clear opening. The lintel is a solid
  // overhead beam so bullets can't cross the wall above an open doorway.
  function gate(axis,x,z,y,w,label,depth=.48,h=3.25,ceiling=y+4){
    const a=axis===0?depth/2:w/2,b=axis===0?w/2:depth/2;
    doors.push({axis,x,z,y,w,label,depth,h});
    solid('header',label,'hull',rect(x-a,z-b,x+a,z+b,ceiling),rect(x-a,z-b,x+a,z+b,y+h));
  }
  function prop(kind,x,y,z,w,h,d){
    props.push({kind,x,y,z,w,h,d});
    const min=[x-w/2,y,z-d/2],max=[x+w/2,y+h,z+d/2];
    const box=(min,max,surface='metal')=>boxes.push({kind,min,max,surface});
    if(kind==='snowcat'){
      for(const u of [-.965,.965])box([x+u-.25,y,z-2.4],[x+u+.25,y+.68,z+2.4]);
      box([x-1.1,y+.53,z-2.3],[x+1.1,y+1.14,z+2.3]);
      box([x-1.025,y+1.12,z-2.2],[x+1.025,y+2.4,z]);
      box([x-1.025,y+1.12,z],[x+1.025,y+2.1,z+2.1]);
    }else if(kind==='turbine'){
      // Track the alternating diameters of the coupler and rotor housings.
      box(min,[x+w/2,y+.42,z+d/2]);
      for(const [a,b,r] of [[-4.25,-3.62,.91],[-3.62,-1.91,1.24],[-1.91,-.72,.91],
        [-.72,.35,.59],[.35,3.22,1.22],[3.22,4.25,.89]]){
        box([x+a,y+.42,z-Math.max(r,1.05)],[x+b,y+1.55+r,z+Math.max(r,1.05)]);
      }
    }else if(kind==='crate'||kind==='rack'){
      if(kind==='crate')crates.push(volume(min,max));
      for(let i=0;i<3;i++)for(const high of [false,true]){
        const a=min.slice(),b=max.slice();
        if(high)a[i]=b[i]-.085;else b[i]=a[i]+.085;
        box(a,b,'wood');
      }
    }else box(min,max);
  }
  const crate=(x,y,z,w=1.56,h=1.35,d=1.56)=>prop('crate',x,y,z,w,h,d);
  const cargo=(x,y,z,alongZ=false)=>prop('container',x,y,z,alongZ?2.4:6,2.6,alongZ?6:2.4);

  // Northern communications plateau. Three independent descents.
  floor('helipad',38,6,58.4,20,2);
  prop('bunker',48,2,8,10,4,4);
  edge(38,6,58.4,6,2);edge(38,6,38,20,2);edge(58.4,6,58.4,20,2);
  edge(42.4,20,45.5,20,2);edge(50.5,20,54,20,2);
  crate(39.4,2,11);crate(56.9,2,10);
  floor('a-short',38,20,42.4,22,2,'snow',1.5);
  floor('a-turn',36,22,42.4,28,1.5);
  edge(38,20,38,22,2,1.5);edge(42.4,20,42.4,22,2,1.5);
  edge(36,22,38,22,1.5);edge(42.4,22,42.4,28,1.5);edge(36,28,42.4,28,1.5);
  floor('b-short',54,20,58.4,22,2,'snow',1.5);
  floor('b-turn',54,22,64,28,1.5);
  edge(54,20,54,22,2,1.5);edge(58.4,20,58.4,22,2,1.5);
  edge(58.4,22,64,22,1.5);edge(54,22,54,28,1.5);edge(54,28,64,28,1.5);
  crate(60.5,1.5,23.1,2,1.8,1.48);
  floor('approach',45.5,20,50.5,30,2,'snow',.5);
  for(const x of [45.5,50.5])edge(x,20,x,30,2,.5);

  // Roof cutaways in the reference are closed for play. The dome has a
  // circular soffit inside its square collar. The outer bays stay flat.
  for(const a of [true,false]){
    const [x,X,z,d,door,w,top,mat]=a?[10,36,18,13,24,3.8,8.5,'lab']:[64,92,16,82,25,3.8,9,'hall'];
    const inner=a?36:64,outer=a?10:92,sign=a?1:-1;
    const lo=a?28:64,hi=a?36:72;
    // A quarter-turn halfway up the lab flight blocks a continuous
    // cross-map shot and lengthens the sprint without changing the span.
    if(a){
      floor(mat,x,z,X,29.6,1.5,mat);
      floor(mat,x,29.6,28,33.3,1.5,mat);
      floor(mat,31.4,29.6,X,33.3,1.5,mat);
      floor('lab-turn',28,29.6,31.4,33.3,1.5,'bridge',2.94);
      floor('lab-landing',28,33.3,31.4,36.7,2.94,'bridge');
      for(const i of [27.9,31.5])
        stringer(i-.1,29.6,i+.1,33.3,1.5,2.94,2,1.5,.98,i<28?1:-1);
      stringer(27.8,33.3,28,36.7,2.94,2.94,2,1.5,.98,1);
      stringer(28,36.7,31.4,36.9,2.94,2.94,0,1.5,.98,-1);
    }else floor(mat,x,z,X,33.3,1.5,mat);
    floor(mat,a?x:hi,33.3,a?lo:X,36.7,1.5,mat);
    floor(mat,x,36.7,X,42,1.5,mat);
    floor(mat+'-steps',a?31.4:lo,33.3,hi,36.7,a?2.94:4.5,'bridge',a?4.5:1.5,0);
    for(const j of [33.2,36.8]){
      stringer(a?31.4:lo,j-.1,hi,j+.1,a?2.94:4.5,a?4.5:1.5,0,1.5,.98,j<35?1:-1);
    }
    const panel=(x,z,X,Z)=>wall(x,z,X,Z,1.5,top-1.5,a?'laboratory':'generator');
    panel(x-.24,z-.48,X+.24,z);
    panel(outer-.24,z,outer+.24,42);
    panel(x-.24,42,d-w/2,42.48);panel(d+w/2,42,X+.24,42.48);
    const r=a?1.8:2;
    for(const [l,u] of [[z,door-r],[door+r,33.3],[36.7,38],[41,42]])panel(inner-.24,l,inner+.24,u);
    gate(0,inner,door,1.5,r*2,a?'A / CRYO':'B / GEO',.48,3.25,top);
    gate(2,d,42.24,1.5,w,a?'A / CRYO':'B / GEO',.48,3.25,top);
    gate(0,inner,39.5,1.5,3,a?'A / LAB':'B / HALL',.48,3.1,top);
    gate(0,inner,35,4.5,3.4,'SKYBRIDGE',.48,2.92,top);
    if(!a)roof(x-.24,z-.48,X+.24,42.48,top);
    else{
      for(const bounds of [[9.76,17.52,36.24,19.5],[9.76,19.5,12.5,33.5],[26.5,19.5,36.24,33.5],[9.76,33.5,36.24,42.48]])
        roof(...bounds,top);
      roof(12.5,19.5,26.5,33.5,top).dome=true;
    }
    const start=a?36:59;
    floor('mid-door',start,38,start+5,41,a?1.5:.5,'snow',a?.5:1.5,0);
    for(const j of [37.9,41.1]){
      stringer(start,j-.1,start+5,j+.1,a?1.5:.5,a?.5:1.5,0,.5,.8,j<39?1:-1);
    }
    floor('court',start,30,start+5,38,.5);
    floor('court',start,41,start+5,52,.5);
    wall(inner-.24,30,inner+.24,38,.5,1,'hull');wall(inner-.24,41,inner+.24,42,.5,1,'hull');
    edge(inner,42,inner,52,.5);
    // Two braced piers supporting the glass span.
    wall(inner+sign*4-.36,33.3,inner+sign*4+.36,33.96,.5,3.6,'pier');
    wall(inner+sign*4-.36,36.04,inner+sign*4+.36,36.7,.5,3.6,'pier');
  }
  // Sheltered white partitions and staggered instrument islands.
  for(const [x,X] of [[10,15.2],[18.6,24.8]])wall(x,29.2,X,29.4,1.5,3.4,'partition');
  gate(2,16.9,29.3,1.5,3.4,'CRYO 01',.2,2.76,4.9);
  for(const [z,Z] of [[29.4,33.6],[37,42]])wall(19.8,z,20,Z,1.5,3.4,'partition');
  gate(0,19.9,35.3,1.5,3.4,'A / LAB',.2,2.76,4.9);
  for(const x of [13,15,17,22,24,26])prop('cryo',x,1.5,19.25,1.6,2.65,1.55);
  for(const [x,z] of [[19.6,24.6],[31.8,27.1],[14.4,31.2],[23.35,31.1]])prop('console',x,1.5,z,3.8,1.25,1.6);
  for(const [x,z] of [[14.7,35.1],[24.3,39.85],[29,20.2]])prop('bench',x,1.5,z,3.8,1.15,1.6);
  crate(32.7,1.5,32.28);crate(34.32,1.5,32.28);
  for(const x of [70.7,81.2])prop('turbine',x,1.5,20.6,8.5,2.8,3.2);
  for(const x of [81.8,85.35,88.9])for(const z of [26.3,32.6])prop('rack',x,1.5,z,1.4,2.2,4.5);
  crate(73.6,1.5,27);crate(75.2,1.5,27);crate(74.4,2.85,27,1.34,1.2,1.38);
  crate(78.4,1.5,36.8,2);crate(76.58,1.5,36.8);crate(87,1.5,39,2.1,1.6,2.6);

  floor('court',41,30,59,52,.5);
  edge(36,30,45.5,30,.5);edge(50.5,30,64,30,.5);
  edge(36,52,47,52,.5);edge(53,52,64,52,.5);
  // Screen the low doors from one another. Two routes around the cargo
  // keep Mid playable without a straight sprint between the bombsites.
  cargo(44,.5,39.5,true);
  for(const z of [35.62,43.38])crate(44,.5,z,1.6,2.08,1.6);
  crate(57,.5,41.5);crate(59,.5,44.3);
  floor('span',36,33.3,64,36.7,4.5,'bridge');
  for(const z of [33.14,36.7]){
    wall(36,z,64,z+.16,4.5,.55,'sill');
    wall(36,z,64,z+.16,5.05,2.55,'glass');
  }
  roof(36,33.14,64,36.86,7.6);

  // The snowcat track follows two staggered elbows to the west lock.
  floor('summit',4,42,16,52,1.5,'snow',0);
  floor('long',4,52,16,72,0);
  floor('switch',4,72,25,84,0);
  floor('bend',17,84,25,90,0);
  floor('straight',25,80,40,90,0);
  edge(4,42,10,42,1.5);
  for(const x of [4,16]){
    edge(x,42,x,52,1.5,0);edge(x,52,x,x===4?84:72,0);
  }
  edge(16,72,25,72,0);edge(25,72,25,80,0);edge(25,80,40,80,0);
  edge(4,84,17,84,0);edge(17,84,17,90,0);edge(17,90,40,90,0);
  cargo(7.6,0,54);cargo(14.4,0,59,true);cargo(5.6,0,69,true);
  cargo(27,0,87.8);crate(19,0,74,2,1.68,1.8);
  for(const [x,z] of [[5,58],[6,57.6],[15,64],[15,65],[7.45,72],[8.45,72],[24.2,82]])prop('drum',x,0,z,.8,1.12,.8);
  floor('expedition',40,84,68,96,0);
  edge(40,80,40,84,0);edge(40,90,40,96,0);edge(40,96,68,96,0);
  edge(68,84,68,96,0);edge(40,84,47,84,0);edge(53,84,61,84,0);edge(66,84,68,84,0);
  for(const x of [43,65])prop('snowcat',x,0,90,2.45,2.4,4.8);
  prop('generator',58.5,0,85.3,2.2,1.4,1);
  crate(66,0,94);crate(61,0,94);crate(41,0,94);

  // Covered utility gallery with open stairs at both ends and a lateral
  // connection. Overhead decks follow the actual incline of the ice portal.
  floor('pipe-north',47,52,53,61,.5,'pipe',-3.2);
  floor('pipe',47,61,53,76,-3.2,'pipe');
  floor('pipe-south',47,76,53,84,-3.2,'pipe',0);
  for(const x of [46.52,53]){
    wall(x,52,x+.48,61,.5,4.2,'service',-3.2);
    wall(x,76,x+.48,84,-3.2,4.2,'service',0);
    for(const [a,b] of x===53?[[61,62],[65.4,76]]:[[61,76]])wall(x,a,x+.48,b,-3.2,4.2,'service');
  }
  roof(46.52,61,53.48,76,.99);
  // The raised ventilation plant above the tunnel screens all ten starts.
  wall(43,71.2,60,74.8,1.37,2.8,'vent');
  wall(43,71.2,46.52,74.8,-6,7.37,'hull');wall(53.48,71.2,60,74.8,-6,7.37,'hull');
  gate(2,50,61.3,-3.2,6,'MID / 02',.56,3.35,.99);
  gate(2,50,75.7,-3.2,6,'PIPEWORK',.56,3.35,.99);
  floor('bulkhead',53,62,78,65.4,-3.2,'pipe');
  for(const z of [61.52,65.4])wall(53,z,78,z+.48,-3.2,4.2,'service');
  roof(53,61.52,78,65.88,1);
  for(const x of [53.25,77.75])gate(0,x,63.7,-3.2,3.4,'LINK / 02',.48,3.18,1);
  floor('ice-north',78,42,86,54,1.5,'tunnel',-3.2);
  floor('ice',78,54,86,68,-3.2,'tunnel');
  floor('ice-turn',61,68,86,74,-3.2,'tunnel');
  floor('ice-south',61,74,66,84,-3.2,'tunnel',0);
  for(const x of [77.52,86]){
    wall(x,42,x+.48,54,1.5,4.2,'iceWall',-3.2);
    for(const [a,b] of x===86?[[54,74]]:[[54,62],[65.4,68]])wall(x,a,x+.48,b,-3.2,4.2,'iceWall');
  }
  wall(61,67.52,78,68,-3.2,4.2,'iceWall');wall(66,74,86,74.48,-3.2,4.2,'iceWall');
  wall(60.52,68,61,74,-3.2,4.2,'iceWall');
  for(const x of [60.52,66])wall(x,74,x+.48,84,-3.2,4.2,'iceWall',0);
  roof(77.52,42.48,86.48,54,5.512,1,'iceWall');roof(77.52,54,86.48,68,1,1,'iceWall');
  roof(60.52,67.52,86.48,74,1,1,'iceWall');roof(60.52,74,66.48,84,1,4.2,'iceWall');
  gate(2,63.5,83.72,0,5,'B / ICE',.56,3.06,4.2);
  crate(84.4,-3.2,58,1.8,1.25,2);crate(76.1,-3.2,72.6,2.5,1.8,1.6);
  crate(48.5,-3.2,69,1.6,1.4,2.5);

  const spawns={OPS:[[45.5,2,14],[44,2,12],[51,2,12],[41,2,15],[55,2,15]],
    MRC:[[48.5,0,90],[47,0,92],[55,0,92],[59,0,90],[50,0,94]]};
  const sites={A:volume([20,1.42,26],[32,3.35,38]),B:volume([70,1.42,24],[84,3.35,36])};
  const goals={A:[25.4,1.5,35.25],B:[77.4,1.5,31.9]};
  const buyZones={OPS:[volume([38,1.92,6],[58.4,4.4,20])],MRC:[volume([40,-.08,84],[68,2.4,96])]};
  const hostages=[[48,0,87],[53,0,87]],rescueGoal=[47.5,2,14],rescueZones=[volume([41,1.92,10],[55,4.4,18])];
  const zones=[
    ['spawn_spec_ops_comms_bunker','Comms Bunker',38,6,58.4,20,spawns.OPS[0]],
    ['spawn_mercs_snowcat_pad','Expedition Pad',40,84,68,96,spawns.MRC[0]],
    ['site_a_cryo_dome','A · Cryo Dome',10,18,36,42,goals.A],
    ['site_b_geothermal_hall','B · Geothermal Hall',64,16,92,42,goals.B],
    ['west_snowcat_perimeter','Snowcat Road',4,42,25,84,[10,0,60]],
    ['north_cryo_airlock','Cryo Airlock',36,20,42.4,28,[40,1.5,24]],
    ['mid_skybridge_courtyard','Mid · Skybridge',36,30,64,52,[50,4.5,35]],
    ['mid_heated_pipe_trench','Pipe Trench',47,52,53,84,[50,-3.2,68]],
    ['north_generator_airlock','Generator Walk',54,20,64,28,[56,1.5,25]],
    ['east_ice_utility_tunnel','Ice Tunnel',61,42,86,84,[82,-3.2,61]],
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {slabs,walls,rails,boxes,props,lamps,crates,roofs,doors,spawns,goals,sites,buyZones,hostages,rescueGoal,rescueZones,zones};
}

export function addCollision(physics,layout){
  addTerraceCollision(physics,layout,[],'aurora-perimeter');
}
