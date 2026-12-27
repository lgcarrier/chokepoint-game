// +X east, +Z downstream. All heights are absolute metres. Each slab has
// matching top and bottom vertices in upward order, including stair stringers.
const rect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
const lift=([x,y,z],h)=>[x,y+h,z];
const point=([x,y,z])=>({x,y,z});
const volume=(min,max)=>({min:point(min),max:point(max)});

export function createLayout(){
  const slabs=[],walls=[],rails=[],roofs=[],houses=[],props=[],crates=[],lamps=[],boxes=[];
  function solid(id,kind,material,top,bottom,surface='stone'){
    const s={id,kind,material,top,bottom,surface};
    slabs.push(s);
    if(kind==='wall')walls.push(s);
    return s;
  }
  function deck(id,x,z,X,Z,y,material='cobble',surface='cobble',depth=null){
    return solid(id,'floor',material,rect(x,z,X,Z,y),rect(x,z,X,Z,depth===null?-8:y-depth),surface);
  }
  function grade(id,x,z,X,Z,y,Y,axis=2,stairs=true){
    const s=deck(id,x,z,X,Z,y,'limestone','stair');
    for(const p of s.top)if(p[axis]===(axis===2?Z:X))p[1]=Y;
    return Object.assign(s,{axis,stairs});
  }
  function wall(id,x,z,X,Z,y,h,m='limestone'){
    return solid(id,'wall',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y));
  }
  function lid(id,x,z,X,Z,y,h,m='plaster'){
    roofs.push({min:[x,y,z],max:[X,y+h,Z]});
    solid(id,'roof',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y),m==='wood'?'wood':'stone');
  }
  function house(x,z,X,Z,y,h,material,front){
    houses.push({x,z,X,Z,y,h,material,front});
    wall('house',x,z,X,Z,y,h,material);
  }
  // Edges are centerlines. Never extend a curb across a landing.
  function rail(a,b,style='stone'){
    const h=style==='stone'?.69:.39, w=style==='stone'?.19:.115;
    const dx=a[2]===b[2]?0:w,dz=dx?0:w;
    const edge=([x,y,z],s)=>[x+dx*s,y,z+dz*s];
    const bottom=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
    if(dz)bottom.reverse();
    const slab=solid('parapet','wall',style==='timber'?'wood':'limestone',bottom.map(p=>lift(p,h)),bottom,
      style==='timber'?'wood':'stone');
    slab.stepped=slabs.some(f=>f.stairs&&f.top.some(t=>t.every((v,i)=>v===a[i]))&&
      f.top.some(t=>t.every((v,i)=>v===b[i])));
    rails.push({a,b,style,h});
  }
  const rim=(x,z,X,Z,y,style)=>rail([x,y,z],[X,y,Z],style);
  function prop(kind,x,y,z,w,h,d,surface='wood'){
    const min=[x-w/2,y,z-d/2],max=[x+w/2,y+h,z+d/2];
    props.push({kind,x,y,z,w,h,d});
    if(kind==='crate')crates.push(volume(min,max));
    if(['crate','stall','pew'].includes(kind)){
      // Open timber cases and pews use individual boards for penetration.
      for(let axis=0;axis<3;axis++)for(const end of [0,1]){
        const a=min.slice(),b=max.slice();
        if(end)a[axis]=b[axis]-.095;else b[axis]=a[axis]+.095;
        boxes.push({min:a,max:b,surface,kind});
      }
    }else if(kind==='truck'){
      // Leave the visible space between axles clear for low shots.
      boxes.push({min:[min[0]+.08,y+.35,min[2]+.12],max:[max[0]-.08,y+1.22,max[2]-.12],surface,kind});
      boxes.push({min:[x-1.61,y+1.22,z-.87],max:[x+1.24,y+1.86,z+.87],surface,kind});
      for(const u of [-.294,.284])for(const s of [-1,1])boxes.push({
        min:[x+u*w-.39,y,z+s*.84-.16],max:[x+u*w+.39,y+.86,z+s*.84+.16],surface,kind});
    }else boxes.push({min,max,surface,kind});
  }
  const crate=(x,y,z,w=1.8,h=1.32,d=1.6)=>prop('crate',x,y,z,w,h,d);

  // Square, beach and timber rescue jetty.
  deck('square',6,65,26,86,-2);
  deck('square-east',26,65,32,80,-2);
  grade('dock-stairs',26,80,32,86,-2,-3.5,0);
  deck('beach',32,80,44,92,-3.5,'gravel','sand');
  deck('jetty',34,92,38,98,-3.5,'wood','wood',.24);
  rim(6,65,20,65,-2); rim(26,65,32,65,-2); rim(6,65,6,86,-2); rim(6,86,26,86,-2);
  rim(32,65,32,69,-2); rim(32,75,32,80,-2);
  rail([26,-2,86],[32,-3.5,86]); rim(26,80,32,80,-2);
  rim(32,86,32,92,-3.5,'timber'); rim(32,80,44,80,-3.5,'timber');
  rim(44,80,44,92,-3.5,'timber'); rim(32,92,34,92,-3.5,'timber'); rim(38,92,44,92,-3.5,'timber');
  for(const x of [34,38])rim(x,92,x,98,-3.5,'timber');
  rim(34,98,38,98,-3.5,'timber');
  prop('stall',17.5,-2,66.5,3.2,1.13,1.65);
  prop('stall',33,2.5,39.5,3.2,1.19,1.65);
  crate(42.4,-3.5,82.3,1.6,1.28,1.72);
  crate(42.35,-2.22,82.3,1.15,.88,1.22);
  house(6,65,15,71,-2,6.7,'ochre','S');
  house(26.6,65,32,68.5,-2,4.2,'salmon','S');
  prop('truck',11,-2,80,4.85,2.12,2.08,'metal'); crate(13.6,-2,76.6); crate(28.8,-2,77.3);
  crate(33.5,-3.5,89.4,1.5,1.14,1.5);

  // Stepped town. The lower and upper flights meet on different axes.
  grade('town-stairs',20,50,26,65,2.5,-2);
  for(const x of [20,26])rail([x,2.5,50],[x,-2,65]);
  deck('shops',12,38,36,50,2.5);
  rim(12,38,12,50,2.5); rim(18,38,36,38,2.5); rim(12,50,20,50,2.5);
  rim(26,50,36,50,2.5); rim(36,38,36,40,2.5); rim(36,48,36,50,2.5);
  house(21,38,29,42,2.5,6.9,'plaster','S'); house(12,46,18,50,2.5,3.9,'salmon','N');
  crate(31,2.5,48); crate(31,3.82,48,1.15,1.18,1.15);
  grade('upper-stairs',12,24,18,38,8,2.5);
  for(const x of [12,18])rail([x,8,24],[x,2.5,38]);
  deck('long',8,12,30,24,8);
  rim(8,12,30,12,8); rim(8,12,8,24,8); rim(8,24,12,24,8); rim(18,24,30,24,8);
  rim(30,12,30,15,8); rim(30,21,30,24,8);
  house(8,12,14,20,8,4.5,'plaster','E'); house(18,12,25,16,8,6.6,'ochre','S');
  crate(26,8,22.2);

  // Only the three spans have walkable surfaces across the river.
  deck('arch',30,15,50,21,8,'limestone','concrete',.64);
  grade('church-grade',50,15,55,21,8,9.5,0);
  for(const z of [15,21]){
    rim(30,z,50,z,8,'iron');rail([50,8,z],[55,9.5,z],'iron');
    for(const x of [31,40,49])lamps.push([x,11.32,z]);
  }
  deck('market',36,40,65,48,2.5,'wood','wood',.45);
  lid('market-lid',35.8,39.8,60.2,48.2,6.7,.24,'wood');
  rim(36,40,65,40,2.5,'timber');rim(36,48,60,48,2.5,'timber');
  for(const z of [40.26,47.74])for(let x=36.3;x<60;x+=3.9)
    prop('post',x,2.5,z,.31,4.2,.31);
  for(const [x,z,h] of [[39,41.5,1.15],[44,46.6,1.5],[49,41.4,1.35],[54,46.6,1.2],[58,41.4,1.1]])
    prop('stall',x,2.5,z,3.2,h,1.65);
  for(const x of [38.25,46.05,53.85])lamps.push([x,5.86,44]);
  grade('bank',32,69,40,75,-2,-1.8,0,false);
  deck('low',40,69,62,75,-1.8,'riverstone','wet',.44);
  grade('pier',62,69,68,75,-1.8,1.5,0);
  for(const z of [69,75]){
    rail([32,-2,z],[40,-1.8,z]);rim(40,z,62,z,-1.8,'quay');
    rail([62,-1.8,z],[68,1.5,z]);
  }

  // Whitewashed sanctuary on a separate terrace with two entrances.
  deck('court',55,5,74,26,9.5,'limestone','church');
  wall('west-gate',55,5,55.5,16,9.5,2.35,'plaster');wall('west-gate',55,20,55.5,26,9.5,2.35,'plaster');
  lid('arch-lintel',55,16,55.5,20,12.95,.55);
  wall('north-wall',55.5,5,74,5.5,9.5,2.35,'plaster');
  wall('cloister',73.5,5.5,74,19,9.5,2.35,'plaster');
  rim(74,24,74,26,9.5);rim(55.5,26,66,26,9.5);rim(72,26,74,26,9.5);
  for(const [x,z,X,Z] of [[60,6,72,6.4],[60,6.4,60.4,11],[60,14,60.4,16.6],
    [60,16.6,64,17],[68,16.6,72,17],[71.6,6.4,72,16.6]])wall('nave',x,z,X,Z,9.5,6,'plaster');
  lid('west-door',60,11,60.4,14,13.1,2.4);lid('south-door',64,16.6,68,17,13.1,2.4);
  lid('church',60,6,72,17,15.5,.25);
  for(const x of [63,69])for(const z of [8.8,11,13.9])prop('pew',x,9.5,z,2,1.1,.6);
  crate(58.2,9.5,23);crate(62,9.5,19.7);crate(62,10.82,19.7,1.65,1.24,1.44);
  wall('garden',64,22.8,65.5,25.8,9.5,1.26,'plaster');

  grade('terrace',74,19,78,24,9.5,8.5,0);
  for(const z of [19,24])rail([74,9.5,z],[78,8.5,z]);
  deck('municipal',78,16,94,36,8.5);
  rim(78,16,94,16,8.5);rim(78,16,78,19,8.5);rim(94,16,94,36,8.5);
  wall('municipal-west',78,24,78.52,36,8.5,2.65,'plaster');
  wall('yard-gate',78.52,35.45,82,36,8.5,2.65,'plaster');
  wall('yard-gate',86,35.45,94,36,8.5,2.65,'plaster');
  lid('gate',82,35.45,86,36,11.65,.45,'limestone');
  house(83,16,94,21,8.5,4.3,'plaster','S');house(89,29,94,35.45,8.5,4,'salmon','W');
  crate(80,8.5,31.5);crate(90,8.5,23.2);crate(90,9.82,23.2,1.25,1.2,1.25);

  // A level landing separates each climb. The waterfront bypass peels off
  // the covered walk before the steps into the residential square.
  grade('south-stairs',66,26,72,38,9.5,4.5);
  for(const x of [66,72])rail([x,9.5,26],[x,4.5,38]);
  grade('yard-stairs',81,36,87,42,8.5,4.5);
  for(const x of [81,87])rail([x,8.5,36],[x,4.5,42]);
  deck('east-upper',65,38,81,40,4.5);
  deck('east-turn',70,40,81,42,4.5);
  deck('alley',70,42,88,50,4.5);
  rim(65,38,66,38,4.5);rim(65,38,65,40,4.5);rim(72,38,81,38,4.5);
  rim(81,38,81,42,4.5);rim(87,42,88,42,4.5);rim(88,42,88,50,4.5);
  rim(70,48,70,50,4.5);rim(70,50,78,50,4.5);rim(84,50,88,50,4.5);
  house(74,38,80.8,42,4.5,6.9,'salmon','S');house(84.3,45,88,50,4.5,6.5,'blue','W');
  crate(73,4.5,48.5,1.5,1.24,1.6);
  grade('mid-stairs',65,40,70,48,2.5,4.5,0);
  for(const z of [40,48])rail([65,2.5,z],[70,4.5,z]);
  grade('waterfront',60,48,65,62,2.5,1.5,2,false);
  for(const x of [60,65])rail([x,2.5,48],[x,1.5,62],'timber');
  grade('shop-stairs',78,50,84,62,4.5,1.5);
  for(const x of [78,84])rail([x,4.5,50],[x,1.5,62]);

  deck('wharf',60,62,68,69,1.5);deck('store',68,62,92,75,1.5,'cobble','shop');
  deck('cantilever',62,75,80,82,1.5,'wood','shop',.55);deck('backstreet',80,75,92,82,1.5);
  rim(60,62,60,69,1.5);rim(60,69,68,69,1.5);rim(65,62,78,62,1.5);
  rim(84,62,92,62,1.5);rim(92,62,92,82,1.5);rim(62,82,92,82,1.5,'timber');
  rim(62,75,62,82,1.5,'timber');rim(62,75,68,75,1.5);
  house(85,62,92,68.5,1.5,6.7,'ochre','W');house(84,76,92,82,1.5,4.35,'plaster','N');
  for(const [x,z,X,Z] of [[68,66,72,66.3],[76,66,80,66.3],[68,66.3,68.3,69],[68,73,68.3,77.7],
    [79.7,66.3,80,69],[79.7,73,80,77.7],[68,77.7,80,78]])wall('store',x,z,X,Z,1.5,4.2,'plaster');
  lid('north-window',72,66,76,66.3,4.7,1);
  for(const x of [68,79.7])lid('store-door',x,69,x+.3,73,4.7,1);
  lid('store',68,66,80,78,5.7,.25);
  prop('counter',72.5,1.5,75.5,7,1.15,1,'concrete');
  crate(65,1.5,66.5);crate(81.5,1.5,76.5);crate(87,1.5,71.5);
  for(const [x,y,z] of [[18,-2,65],[32,-2,75],[44,-1.8,69],[59,-1.8,75],[26,.25,57.5],[34,-3.5,92],[20,2.5,50],[36,2.5,40],[18,8,24],
    [55.8,9.5,20.7],[66,9.5,26],[86.4,8.5,35],[70,4.5,49.9],[60,1.5,62],[67,1.5,82],[84,1.5,62]])
    lamps.push([x,y+3.32,z]);

  const spawns={OPS:[[22,-2,71],[18,-2,74],[24,-2,76],[17,-2,79],[21,-2,81]],
    MRC:[[84,8.5,28],[81,8.5,25],[87,8.5,25],[82,8.5,30.5],[86,8.5,32]]};
  const buyZones={OPS:[volume([6,-2.1,65],[32,.4,85])],MRC:[volume([78,8.4,16],[94,10.9,36])]};
  const hostages=[[65,9.5,9],[67,9.5,12]];
  const rescueGoal=[39,-3.5,86],rescueZones=[volume([32.2,-3.6,80.2],[43.8,-1.2,91.9])];
  const sites={A:volume([57,9.4,17.3],[70,11.35,25.4]),B:volume([68.5,1.4,66.5],[79.5,3.35,77.5])};
  const goals={A:[65,9.5,20.5],B:[74,1.5,71]};
  const zones=[
    ['spawn_spec_ops_town_square','Riverside Square',6,65,32,86,spawns.OPS[0]],
    ['spawn_mercs_municipal_courtyard','Municipal Yard',78,16,94,36,spawns.MRC[0]],
    ['hostage_zone_hillside_church','Hillside Church',55,5,74,26,[66,9.5,15]],
    ['west_stepped_town_stairs','Stepped Town',8,12,36,65,[23,2.5,45]],
    ['north_concrete_arch_bridge','North Arch',30,15,55,21,[43,8,18]],
    ['mid_covered_market_bridge','Covered Market',36,40,65,48,[49,2.5,44]],
    ['south_lower_concrete_footbridge','Low Footbridge',40,69,62,75,[51,-1.8,72]],
    ['east_riverfront_corner_store','Corner Store',60,62,92,82,goals.B],
    ['east_stepped_alleys','East Alleys',65,26,88,62,[75,4.5,45]],
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {slabs,walls,rails,roofs,houses,props,crates,boxes,lamps,spawns,buyZones,hostages,rescueGoal,rescueZones,sites,goals,zones};
}

export function faces({top,bottom},emit){
  emit(top,[0,1,0],'top');
  emit(bottom.toReversed(),[0,-1,0],'bottom');
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=bottom[i],b=bottom[j];
    emit([a,b,top[j],top[i]],[a[2]-b[2],0,b[0]-a[0]],'side');
  }
}

export function addCollision(physics,l){
  const batches=new Map();
  function polygon(vertices,surface,cap=false){
    const id=(cap?'cap/':'solid/')+surface;
    if(!batches.has(id))batches.set(id,[]);
    const buffer=batches.get(id);
    for(let i=2;i<vertices.length;i++)buffer.push(...vertices[0],...vertices[i-1],...vertices[i]);
  }
  for(const s of l.slabs)faces(s,(p,n,side)=>{
    polygon(p,s.surface,side==='top'&&s.kind!=='floor');
    // Mask buried nav samples where a wall and the paving share a plane.
    if(side==='bottom'&&s.kind==='wall')polygon(p.map(v=>lift(v,.04)),s.surface);
  });
  // Protect the three curved entries with the same nine arch chords as the
  // carved stone. These downward soffits never become bot walk surfaces.
  for(const [axis,x,z,r,y,rise,depth] of [[0,55.25,18,2,12.95,1.05,.5],[0,60.2,12.5,1.5,13.1,1,.4],[2,66,16.8,2,13.1,1,.4]]){
    function vertex(i,side,top=false){
      const a=i*Math.PI/9,p=[x,top?y:y-rise*(1-Math.sin(a)),z];
      p[axis]+=side*depth/2;p[2-axis]+=Math.cos(a)*r;
      return p;
    }
    for(let i=0;i<9;i++){
      const arc=[vertex(i,1),vertex(i,-1),vertex(i+1,-1),vertex(i+1,1)];
      polygon(axis===0?arc:arc.reverse(),'stone');
      for(const side of [-1,1])polygon([vertex(i,side),vertex(i+1,side),vertex(i+1,side,true),vertex(i,side,true)],'stone');
    }
  }
  for(const {min,max,surface,kind} of l.boxes){
    physics.addBox(min,max,{surface,tag:kind});
    polygon(rect(min[0],min[2],max[0],max[2],max[1]+.035).reverse(),surface);
  }
  for(const {a,b,style,h} of l.rails){
    // Solid parapet and two rails for projectiles. The player clip follows
    // the drop and prevents leaving the arena even on a crouch jump.
    const material=style==='timber'||style==='quay'?'wood':'metal';
    for(const y of [(1.22+h)/2,1.22])polygon([lift(a,y-.042),lift(b,y-.042),lift(b,y+.042),lift(a,y+.042)],material);
    const steps=Math.max(1,Math.ceil(Math.abs(b[1]-a[1])/.35));
    const at=t=>a.map((v,i)=>v+(b[i]-v)*t);
    for(let i=0;i<steps;i++){
      const p=at(i/steps),q=at((i+1)/steps);
      const min=p.map((v,j)=>Math.min(v,q[j])+(j===1?.32:-.055));
      const max=p.map((v,j)=>Math.max(v,q[j])+(j===1?2.95:.055));
      physics.addBox(min,max,{surface:material,tag:'gorge-edge',noNav:true,playerOnly:true});
    }
  }
  for(const [id,vertices] of batches){
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),
      id.split('/')[1],{noNav:id.startsWith('cap/')});
  }
  physics.build();
}
