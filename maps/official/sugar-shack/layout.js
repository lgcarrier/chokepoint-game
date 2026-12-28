// Metres, north at -Z. All solids share the same extents across movement,
// bullet traces, rain, art and the layered navigation raster.
const point=([x,y,z])=>({x,y,z});
const volume=(min,max)=>({min:point(min),max:point(max)});
const floorRect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
export const cellarDepth=-3.2;

export function createLayout(){
  const walls=[],doors=[],roofs=[],floors=[],lamps=[],props=[],crates=[],trees=[],posts=[],fences=[];
  const boxes=[],stairs=[],headers=[],ground=[],decks=[];
  const solid=(kind,surface,min,max,extra)=>{const b={kind,surface,min,max,...extra};boxes.push(b);return b;};
  function wall(building,x,z,X,Z,h,base=0,surface='wood'){
    const b=solid('wall',surface,[x,base,z],[X,base+h,Z],{building,id:building+'-'+walls.length});
    walls.push(b);
    return b;
  }
  function header(building,min,max,surface='wood'){
    headers.push(solid('header',surface,min,max,{building}));
  }
  function roof(id,x0,z0,x1,z1,h,rise){
    const r={id,x0,z0,x1,z1,h,rise};
    roofs.push(r);
    return r;
  }
  // Doors are real gaps with a separate lintel. A flat collision lid at the
  // tie beams keeps thrown utility inside the tall pitched roofs.
  function barn(id,x,z,X,Z,h,rise,side,entries,front,width){
    roof(id,x,z,X,Z,h,rise);
    floors.push({id,x,z,X,Z});
    wall(id,x,z,X,z+.32,h);
    const u=side==='east'?X-.32:x, v=side==='east'?x:X-.32;
    wall(id,v,z+.32,v+.32,Z-.32,h);
    let edge=z+.32;
    for(const [center,w] of entries){
      wall(id,u,edge,u+.32,center-w/2,h);
      header(id,[u,3.6,center-w/2],[u+.32,h,center+w/2]);
      doors.push({building:id,x:u+.16,z:center,axis:'z',w,h:3.6});
      edge=center+w/2;
    }
    wall(id,u,edge,u+.32,Z-.32,h);
    wall(id,x,Z-.32,front-width/2,Z,h);
    wall(id,front+width/2,Z-.32,X,Z,h);
    header(id,[front-width/2,3.6,Z-.32],[front+width/2,h,Z]);
    doors.push({building:id,x:front,z:Z-.16,axis:'x',w:width,h:3.6});
    for(const a of [x+5,x+13,x+21])for(const b of [26,36])lamps.push([a,4.35,b]);
  }
  barn('barn',13,17,39,42,5.6,3.6,'east',[[22,3.8],[36,4]],21,4.4);
  barn('hall',63,18,89,42,5.3,3.5,'west',[[23,3.8],[36,4.2]],82,4.6);
  roof('lodge',52,5,67,15,4,2.5);
  wall('lodge',52,5,67,15,4);
  for(const [id,x,z,X,Z,h,rise] of [
    ['porch',52,15,63,25,3.45,1.1],['taffy',75,42,93,50,3.95,1.9],
    ['woodshed',38,43,52,49,3.6,1.5],['west1',23,53,28,59,3,1],['west2',23,62,28,68,3,1]
  ]){
    roof(id,x,z,X,Z,h,rise);
    if(id==='porch'||id==='taffy')floors.push({id,x,z,X,Z});
    for(const a of [x+.16,X-.16])for(const b of [z+.16,Z-.16]){
      posts.push(solid('post','wood',[a-.13,0,b-.13],[a+.13,h,b+.13]));
    }
    lamps.push([(x+X)/2,Math.max(2.4,h-.7),(z+Z)/2]);
  }
  // Waist-high serving screens and slatted pavilion rails.
  for(const [x,z,X,Z] of [[69,25,69.18,31],[76,32,76.18,38],[83,28,87,28.18]])
    wall('partition',x,z,X,Z,1.92);
  for(const [x,z,X,Z] of [[75,49.77,79.7,49.95],[84.3,49.77,93,49.95],[92.77,42,92.95,49.77],
    [52,24.77,58,24.95],[52.05,15,52.23,18],[52.05,22,52.23,24.77]])
    wall('rail',x,z,X,Z,1.12);
  wall('woodshed-back',38,43.03,52,43.28,3.55);
  for(const z of [53,62])wall('shed-back',27.71,z,27.97,z+6,3);
  // The drawing lifts the centre of the yard to expose this room. In play
  // its slab supports a continuous second route directly above the tanks.
  const y=cellarDepth;
  function stair(id,x,z,X,Z,axis,ya,yb){
    const min=[x,y,z],max=[X,0,Z],top=floorRect(x,z,X,Z,ya);
    for(const p of top)if(p[axis]===max[axis])p[1]=yb;
    const sides=axis===0 ? [[x,z-.3,X,z],[x,Z,X,Z+.3]] : [[x-.3,z,x,Z],[X,z,X+.3,Z]];
    for(const span of sides)wall('stringer',...span,3.93,y,'stone').stair=id;
    stairs.push({id,min,max,axis,ya,yb,top});
  }
  stair('west',28,67,36,70.2,0,0,y);
  stair('south',46,76,49.4,84,2,y,0);
  stair('yard',54,50,57.4,58,2,0,y);
  for(const span of [[36,58,54,58.35],[57.4,58,60,58.35],[36,75.65,46,76],[49.4,75.65,60,76],
    [36,58.35,36.35,67],[36,70.2,36.35,75.65],[59.65,58.35,60,75.65],
    [43,58.35,43.5,66],[43,70.5,43.5,75.65],[51,65,51.55,72]])
    wall('cellar',...span,3,y,'stone');
  header('cellar',[43,-.62,66],[43.5,-.2,70.5],'stone');
  for(const [x,z,X,Z] of [[36,67,36.35,70.2],[46,75.65,49.4,76],[54,58,57.4,58.35]])
    header('cellar',[x,-.62,z],[X,-.2,Z],'stone');
  const cellar={min:[36,y,58],max:[60,0,76]};
  const deck=(min,max,surface)=>decks.push({min,max,surface});
  deck([36,y-.35,58],[60,y,76],'stone');
  deck([36,-.2,58],[60,0,76],'dirt');
  for(const {x,z,X,Z} of floors)deck([x,-.3,z],[X,0,Z],'wood');
  // Cut the three stairwells and the full cellar out of the outdoor sheet.
  // A rectangle subtraction keeps both the terrain and its collider watertight.
  let tiles=[[4,5,96,96]];
  for(const {min:[a,,b],max:[A,,B]} of [...stairs,cellar,...decks.slice(2)]){
    tiles=tiles.flatMap(([x,z,X,Z])=>{
      if(x>=A||X<=a||z>=B||Z<=b)return [[x,z,X,Z]];
      const l=Math.max(x,a),r=Math.min(X,A);
      return [[x,z,l,Z],[r,z,X,Z],[l,z,r,b],[l,B,r,Z]].filter(([u,v,U,V])=>u<U&&v<V);
    });
  }
  for(const [x,z,X,Z] of tiles)ground.push({min:[x,-4,z],max:[X,0,Z],surface:'dirt'});

  function fence(x,z,X,Z,boundary=false){
    fences.push({x,z,X,Z,boundary});
    const dx=x===X?.095:0,dz=z===Z?.095:0;
    solid('fence','wood',[x-dx,0,z-dz],[X+dx,boundary?4:1.38,Z+dz],{playerOnly:true});
    for(const h of [.37,.81,1.27])solid('fence-rail','wood',[x-dx,h-.069,z-dz],[X+dx,h+.069,Z+dz],{bulletOnly:true});
  }
  fence(4,5,96,5,true);fence(4,96,96,96,true);fence(4,5,4,96,true);fence(96,5,96,96,true);
  fence(28,51,28,66.7);fence(28,70.5,28,78);fence(28,78,40,78);
  fence(63,52,63,71);fence(63,71,84,71);fence(74,59,96,59);fence(77,80,96,80);
  fence(52,29,52,38.8);
  fence(6,39,13,39);fence(89,36,96,36);
  // The playable trees follow the two edges of the winding haul road.
  for(const [x,z,r=.33] of [
    [6,10],[11,13],[7,20],[10,27],[6,32],[8,41],[6,50],[7,58],[5.8,66],[8,74],[11,81],[7,87],
    [16,53],[18,61],[15,68,.47],[19,73],[22,79],[16,91],[26,92],[35,91],[41,94],
    [17,8],[24,12],[32,10],[37,7],[70,10],[80,8],[86,14],[93,9],[92,22],[94,30],[93,38],
    [91,56],[94,64],[94,74],[87,77],[82,84],[92,89],[79,93],[67,94],[67,58],[68,65],[69,76],
    [33,60],[32,74],[35,83],[30,51],[59,31],[42,28],[66,48],[23.6,48],[71,88],[86,90]
  ]){
    trees.push({x,z,r});
    solid('maple','wood',[x-r*.84,0,z-r*.84],[x+r*.84,8,z+r*.84]);
  }
  function prop(kind,x,z,w,h,d,surface='wood',base=0){
    const p={kind,x,z,y:base,w,h,d};
    props.push(p);
    const min=[x-w/2,base,z-d/2],max=[x+w/2,base+h,z+d/2];
    if(kind==='crate')crates.push(volume(min,max));
    if(kind==='van'){
      solid(kind,surface,min,[max[0],base+h*.64,min[2]+1.02]);
      solid(kind,surface,[min[0],base,min[2]+1.02],max);
    }else if(kind==='table'){
      // The bench, apron and tabletop can all take a shot independently.
      solid(kind,surface,[min[0],base,z-.44],[max[0],base+h,z+.44]);
      for(const side of [-1,1])solid('bench',surface,[min[0],base,z+side*.685-.14],[max[0],base+.51,z+side*.685+.14]);
    }else if(kind==='tractor'){
      solid(kind,surface,[x-2.98,0,z-.8],[x+2.98,1.69,z+.8]);
      solid(kind,surface,[x-2.48,1.69,z-.86],[x-.21,h,z+.86]);
      solid(kind,surface,[x-2.7,0,z-1.58],[x-.69,1.94,z+1.58]);
      solid(kind,surface,[x+1.3,0,z-1.36],[x+2.54,1.24,z+1.36]);
    }else solid(kind,surface,min,max);
  }
  const logs=(x,z,w=3.4,h=1.6)=>prop('logs',x,z,w,h,1.5);
  const barrel=(x,z,base)=>prop('barrels',x,z,2.2,1.35,1.8,'wood',base);
  const crate=(x,z,base)=>prop('crate',x,z,1.35,1.35,1.35,'wood',base);
  for(const x of [21,29])prop('evaporator',x,23,4.5,2.2,2,'metal');
  for(const [x,z] of [[16,22],[34,25],[17,35],[19.2,35],[35,32],[40,62],[40,64.3],[56,69]])
    prop('tank',x,z,2,2.3,2,'metal',z>58?y:0);
  for(const [x,z] of [[24,38],[32,39],[15,28],[36,19],[42,19],[61,27],[67,19.5],[91,45],[71,48],[69,53],[75,68]])barrel(x,z);
  logs(24,18.6,6,2);logs(30,19,5,1.5);logs(28.8,39,3.7,1.6);
  for(const [x,z] of [[73,27],[80,27],[85,24],[73,32],[80,31],[85,34],[69,37],[72,39],[85,39],[88,46]])
    prop('table',x,z,3.2,1.1,1.65);
  for(const x of [77.6,87.3])prop('trough',x,43.8,3.5,1.12,1.2);
  for(const x of [41.7,48.3])logs(x,44.25,6.55,2.65);
  for(const x of [41.7,48.3])logs(x,45.8,6.55,2.12);
  prop('tractor',58,46.5,6,2.85,3.2,'metal');
  for(const [x,z,w,h] of [[25.5,54.4,4,2.15],[25.5,66.3,4,1.85],[13,57,4],[12,76,5,2],[11,91,6],
    [32,56,5,2.1],[43,62,5.6,1.65],[54,67,6.5,2.12],[81,69.6,5,1.86],
    [84,56,5,1.7],[81,78,5,1.75],[32,13,5,1.5],[74,13,6,1.7]])logs(x,z,w,h);
  for(const [x,z] of [[27,27],[31,32],[32.4,32],[36,38],[34.55,38],[41,40],[53.2,35],[54.55,35],[53.2,36.4],[36,47],[36,48.4],[24,60],[24,70],
    [30,73],[31.4,73],[54,18],[55.4,18],[65,31],[66,39],[87,21],[78.4,48],[68,54.75],[79,67],[77.55,67],[70,77.6],
    [68.5,77.6],[39,81],[58,67],[44,55],[37.7,30]])crate(x,z);
  for(const [x,z] of [[36,47],[53.2,35],[31,32],[54,18],[70,77.6],[79,67],[39,81]])crate(x,z,1.35);
  for(const [x,z] of [[39,72],[45,60],[50,70],[57,62]])crate(x,z,y);
  barrel(55,74,y);
  for(const [x,z] of [[62,89],[66,78]])prop('van',x,z,2.25,2.35,5.4,'metal');

  const spawns={OPS:[[45,0,13],[42,0,14],[48,0,14],[43.5,0,10],[46.5,0,10]],
    MRC:[[56,0,89],[53,0,88],[59,0,88],[54.5,0,92],[57.5,0,92]]};
  const buyZones={OPS:[volume([40,-.15,7],[51,2,19])],MRC:[volume([44,-.15,84],[68,2,95])]};
  const sites={A:volume([20,-.12,24],[32,1.95,36]),B:volume([70,-.12,26],[84,1.95,38])};
  const goals={A:[26,0,31],B:[79,0,35]};
  const hostages=[[71,0,20.5],[74,0,20.5],[78,0,20.5],[81,0,20.5]];
  const rescueZones=[volume([49,-.15,85],[64,2,94])],rescueGoal=[56,0,90];
  const zones=[
    ['north','Lodge Yard',39,5,52,27,spawns.OPS[0]],['south','Grove Entrance',42,80,76,96,spawns.MRC[0]],
    ['barn','A · Boiler Barn',13,17,39,42,goals.A],['hall','B · Dining Hall',63,18,89,42,goals.B],
    ['west','Maple Grove',4,42,31,86,[12,0,63]],['mid','Tractor Yard',30,28,63,58,[49,0,39]],
    ['cellar','Root Cellar',36,58,60,76,[47.7,y,68]],['porch','Lodge Porch',52,15,63,25,[57,0,21]],
    ['east','Taffy Lane',63,42,96,80,[80,0,61]]
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {walls,doors,roofs,headers,floors,lamps,trees,posts,fences,stairs,cellar,boxes,decks,ground,props,crates,
    spawns,buyZones,sites,goals,hostages,rescueGoal,rescueZones,zones};
}

export function addCollision(physics,l){
  const quad=(points,surface,noNav=false)=>physics.addTriangles(
    Float32Array.from(points.flat()),[0,1,2,0,2,3],surface,{noNav});
  for(const {min:[x,y,z],max:[X,Y,Z],surface} of [...l.ground,...l.decks]){
    quad(floorRect(x,z,X,Z,Y),surface);
    if(y===-.2)quad(floorRect(x,z,X,Z,y).reverse(),'stone');
  }
  for(const {top} of l.stairs)quad(top,'stone');
  for(const {x0,z0,x1,z1,h} of l.roofs){
    quad(floorRect(x0,z0,x1,z1,h).reverse(),'metal');
    quad(floorRect(x0,z0,x1,z1,h+.08),'metal',true);
  }
  for(const {min,max,surface,kind,playerOnly,bulletOnly} of l.boxes){
    physics.addBox(min,max,{surface,tag:kind,playerOnly,bulletOnly});
    // As on Gorge, mask isolated cover tops from the walking graph without
    // taking their sides out of the capsule or ballistic solver.
    if(!bulletOnly)quad(floorRect(min[0],min[2],max[0],max[2],max[1]+.035).reverse(),surface);
  }
  physics.build();
}
