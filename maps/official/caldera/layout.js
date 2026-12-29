import {addTerraceCollision} from '../../shared/terrace-collision.js';

// Plan coordinates in metres. North is -Z. All heights are absolute, including
// the vault beneath the walkable roof, so a single XZ query is insufficient.
const rect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
const lift=([x,y,z],h)=>[x,y+h,z];
const point=([x,y,z])=>({x,y,z});
const volume=(min,max)=>({min:point(min),max:point(max)});

export function createLayout(){
  const slabs=[],walls=[],arches=[],rails=[],roofs=[],houses=[],props=[],crates=[],boxes=[],lamps=[];
  function solid(id,kind,material,top,bottom,surface='concrete'){
    const slab={id,kind,material,top,bottom,surface};
    slabs.push(slab);
    if(kind==='wall')walls.push(slab);
    return slab;
  }
  const floor=(id,x,z,X,Z,y,material='flagstone',surface='flagstone',base=-8)=>
    solid(id,'floor',material,rect(x,z,X,Z,y),rect(x,z,X,Z,base),surface);
  const wall=(x,z,X,Z,y,h,m='plaster',id='wall')=>
    solid(id,'wall',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y));
  function house(x,z,X,Z,y,h,front,id='house'){
    houses.push({x,z,X,Z,y,h,front,id});
    wall(x,z,X,Z,y,h,'plaster',id);
    if(y>-5)solid('foundation','base','basalt',rect(x,z,X,Z,y),rect(x,z,X,Z,-8));
  }
  function roof(x,z,X,Z,y,h=.52,m='basalt'){
    roofs.push({min:[x,y,z],max:[X,y+h,Z]});
    return solid('roof','roof',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y));
  }
  function parapet(a,b){
    const dx=a[2]===b[2]?0:.17,dz=dx?0:.17,h=.53;
    const edge=([x,y,z],s)=>[x+dx*s,y,z+dz*s];
    const bottom=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
    if(dz)bottom.reverse();
    const s=solid('parapet','wall','plaster',bottom.map(p=>lift(p,h)),bottom);
    s.stepped=a[1]!==b[1];
    rails.push({a,b,h});
  }
  const rim=(x,z,X,Z,y)=>parapet([x,y,z],[X,y,Z]);
  // A matching trim profile on either side follows the individual nosings.
  function stairs(id,x,z,X,Z,y,Y,axis=2,style='blue',sides='open'){
    const s=floor(id,x,z,X,Z,y,style,sides==='covered'?'vault':'stair');
    for(const p of s.top)if(p[axis]===(axis===2?Z:X))p[1]=Y;
    Object.assign(s,{axis,stairs:true});
    const i=axis===2?1:3;
    for(const [a,b] of [[s.top[0],s.top[i]],[s.top[4-i],s.top[2]]]){
      if(sides==='open'){parapet(a,b);continue;}
      const u=2-axis,dir=a===s.top[0]?-1:1;
      const outer=p=>p.map((v,k)=>v+(k===u?dir*.58:0));
      const bottom=[a,b,outer(b),outer(a)];
      if((axis===2)===(dir<0))bottom.reverse();
      const topY=sides==='covered'?Math.max(y,Y)+4.32:Math.max(y,Y)+1.15;
      solid('stringer','wall',style==='basalt'?'basalt':'plaster',bottom.map(([x,,z])=>[x,topY,z]),bottom).stepped=true;
    }
    return s;
  }
  // Axis of passage, centre, half span, crown, rise, depth. Vault intrados
  // and projectile geometry use the same nine chord segments.
  function arch(axis,x,z,r,y,rise,d=.64,finish='limestone'){
    arches.push([axis,x,z,r,y,rise,d,finish]);
  }
  function gate(axis,x,z,r,y,h=3.8,d=.8,m='plaster'){
    arch(axis,x,z,r,y+h,h-2.53,d,m);
    const a=axis===2?r:d/2,b=axis===2?d/2:r;
    roof(x-a,z-b,x+a,z+b,y+h,.76,m);
  }
  const pier=(x,z,y,w=1.3,h=5)=>wall(x-w/2,z-w/2,x+w/2,z+w/2,y,h,'limestone','pier');
  // The oak shells count as two thin boards on a centreline rifle trace.
  function prop(kind,x,y,z,w,h,d){
    const min=[x-w/2,y,z-d/2],max=[x+w/2,y+h,z+d/2];
    props.push({kind,x,y,z,w,h,d});
    if(kind==='crate')crates.push(volume(min,max));
    if(kind==='planter'||kind==='bench'){
      boxes.push({min,max,kind,surface:kind==='bench'?'wood':'concrete'});
      return;
    }
    for(let axis=0;axis<3;axis++)for(const end of [0,1]){
      const a=min.slice(),b=max.slice();
      if(end)a[axis]=b[axis]-.094;else b[axis]=a[axis]+.094;
      boxes.push({kind,min:a,max:b,surface:'wood'});
    }
  }
  const crate=(x,y,z,w=1.64,h=1.38,d=1.55)=>prop('crate',x,y,z,w,h,d);
  const casks=(x,y,z,n=3,tall=true)=>prop('casks',x,y,z,n*.97,tall?1.91:1.06,1.48);
  const bags=(x,y,z)=>prop('sandbags',x,y,z,2.4,1.35,1.3);

  // Northern square. Three exits are separated by full-height village blocks.
  floor('square',38,6,56,20,5,'cobble');
  floor('west-portico',34,16,38,20,5);
  house(36,1,47,6,5,7.8,'S');
  house(47,0,57,6,5,5.8,'S');
  house(30,6,38,16,5,6.5,'E');
  house(56,6,65,16,5,7.1,'W');
  house(40,20,46,35,5,4.8,'N');
  house(50,20,56,32,5,5.7,'N');
  rim(34,16,34,20,5);
  gate(0,38,18,2,5);
  stairs('square-steps',46,20,50,40,5,3);
  wall(40,35,45.8,40,3,5);
  wall(50.2,32,56,40,3,4.6);
  crate(52,5,15,2.2,1.25,1.4);

  // A Short, western chapel and the upper blue stair.
  floor('short',34,20,40,32,5);
  stairs('chapel-steps',28,24,34,29,6.5,5,0);
  stairs('blue-west',36,32,40,40,5,3);
  house(28,17,34,24,5,5.6,'E');
  rim(34,29,34,32,5);rim(34,32,36,32,5);
  floor('terrace',6,14,28,38,6.5);
  house(20,15,28,24,6.5,5.2,'S','chapel');
  rim(6,14,28,14,6.5);rim(6,14,6,38,6.5);
  rim(28,14,28,24,6.5);rim(28,29,28,38,6.5);
  rim(13,38,28,38,6.5);
  crate(12,6.5,21.5);crate(13.8,6.5,21.5);crate(12,7.88,21.5,1.4,1.18,1.36);
  crate(23.2,6.5,32);crate(24.86,6.5,32);
  bags(18.5,6.5,33.8);bags(21.7,6.5,25.1);bags(10.2,6.5,29.6);
  wall(13,36.6,18.3,37.15,6.5,1.21);
  wall(8.4,19,9,24,6.5,1.08);

  // Lower landing at the balustrade bend breaks the view of the harbor.
  floor('overlook',5,38,13,45,6.5);
  rim(5,38,6,38,6.5);rim(5,38,5,45,6.5);rim(13,38,13,45,6.5);
  stairs('cliff-high',5,45,13,56,6.5,3);
  floor('bend',5,56,20,62,3);
  rim(5,56,5,62,3);rim(5,62,12,62,3);rim(13,56,20,56,3);rim(20,56,20,62,3);
  stairs('cliff-low',12,62,20,73,3,0);
  floor('lower-promenade',12,73,20,80,0);
  floor('quay-west',12,80,34,88,0,'cobble','cobble');
  rim(12,73,12,88,0);rim(12,88,34,88,0);rim(20,73,20,80,0);rim(20,80,34,80,0);
  crate(6.45,3,60.6);crate(14,0,76);crate(27.2,0,81.6,2,1.8,2.1);
  house(13.5,38,23,49,4.7,4.7,'W');
  house(20.4,63,31,76,0,5.1,'W');

  // North cellar connector. Approach through the upper arcade and turn
  // through the cooperage gate. There is no straight shot from OPS into B.
  stairs('east-arcade',56,16,62,20,5,3.5,0,'limestone');
  floor('arcade',62,16,66,20,3.5);
  floor('wine-court',56,20,66,32,3.5);
  rim(62,16,66,16,3.5);rim(66,16,66,20,3.5);
  wall(56,20,62,20.55,3.5,3.45);
  wall(60,24,66,25.1,3.5,3.45,'limestone');
  wall(66,20,70,28,3.5,5,'basalt');
  floor('cellar-gate',66,28,70,32,3.5);
  gate(0,68,30,2,3.5,4,1,'limestone');
  rim(62,32,66,32,3.5);
  wall(66,32,70,38,3.5,4,'basalt');
  stairs('blue-east',56,32,62,40,3.5,3);
  // B's northern half is a row of three barrel vaults opening to the sky court.
  floor('bodega',70,14,94,24,3.5,'basalt','vault');
  floor('crush-yard',70,24,94,38,3.5,'cobble');
  wall(69,13,95,14,3.5,5.55,'basalt');
  wall(69,14,70,20,3.5,5,'basalt');
  wall(94,14,95,38,3.5,5.55,'basalt');
  roof(70,14,94,24,8.5,.55,'limestone');
  for(const x of [70,78,86,94]){
    for(const z of [15.35,23.2])pier(x,z,3.5,1.6);
  }
  for(const x of [74,82,90]){
    arch(2,x,19,3.28,8.5,1.84,10,'basalt');
    for(const z of [15.35,23.2])arch(2,x,z,3.2,8.29,1.86,1.65);
    casks(x,3.5,15.32,5);
  }
  wall(70,37.38,76,38,3.5,1.46,'limestone');
  wall(86,37.38,94,38,3.5,2.5,'basalt');
  rim(70,38,76,38,3.5);
  casks(75.3,3.5,27);casks(85.5,3.5,30.4);casks(89.5,3.5,24.9,4,false);
  crate(77.4,3.5,34.6);crate(78.9,3.5,34.6,1.26,1.1,1.21);
  crate(90.5,3.5,34);crate(90.5,4.88,34,1.37,1.2,1.27);

  // Upper Mid is the actual load-bearing roof. The eastern stairwell is
  // open, while the western flight descends beside the vaulted gallery.
  floor('mid',34,40,64,42,3);
  floor('mid-west',34,42,43,54,3);
  floor('mid-roof',43,42,53,54,3,'flagstone','flagstone',2.4);
  floor('mid-east',59,42,64,54,3);
  roofs.push({min:[43,2.4,42],max:[53,3,54]});
  rim(34,40,36,40,3);rim(40,40,46,40,3);rim(50,40,56,40,3);rim(62,40,64,40,3);
  rim(34,54,37,54,3);rim(42.5,54,53,54,3);rim(59,54,64,54,3);
  house(23,40,34,51,3,6,'E');
  house(64,39,73,52,3,5.1,'W');
  rim(34,51,34,54,3);rim(64,52,64,54,3);
  house(28,29.4,34,36,5,4.1,'S','loft');
  wall(42.8,46.8,46.8,47.36,3,1.22);
  crate(35.5,3,48);crate(35.5,4.38,48,1.32,1.01,1.34);
  crate(51.2,3,44,1.86,1.28,1.6);crate(62.4,3,49.7);
  stairs('well',53,42,59,52,3,-1.5,2,'basalt','well');
  floor('well-foot',53,52,59,58,-1.5,'basalt','stone');
  wall(59,52,59.54,58,-1.5,5.65,'basalt');
  wall(53,58,59,58.55,-1.5,5.65,'basalt');
  wall(52.5,52,53,54,2.4,1.75);
  stairs('vault-steps',37,54,43,66,3,-1.5,2,'limestone','well');
  floor('steps-foot',37,66,43,72,-1.5,'basalt','stone');
  wall(36.42,66,37,72,-1.5,5.65);
  wall(37,72,43,72.58,-1.5,5.65);
  wall(42.5,42,43,54,-1.5,3.9,'basalt');
  wall(42.5,54,43,66,-1.5,3.9,'basalt');
  wall(52.4,42,53,52,-1.5,3.9,'basalt');
  floor('vault',43,42,53,76,-1.5,'basalt','vault');
  roof(43,54,53,76,2.4,.6,'plaster');
  wall(43,42,53,42.55,-1.5,3.9,'basalt');
  wall(53,58.55,53.58,66,-1.5,3.9,'basalt');
  wall(53,70,53.58,76,-1.5,3.9,'basalt');
  wall(42.42,72,43,76,-1.5,3.9,'basalt');
  wall(43,75.4,46,76,-1.5,3.9,'basalt');
  wall(50,75.4,53,76,-1.5,3.9,'basalt');
  for(const z of [46,54.8,63,72.6]){
    for(const x of [43.7,52.3])pier(x,z,-1.5,1.4,3.9);
    arch(2,48,z,3.6,2.4,1.34,1.39);
  }
  arch(2,48,59,5,2.4,1.37,34,'basalt');
  arch(2,48,75.7,2,2.35,1.26,.6);
  casks(45.15,-1.5,44,4);casks(44.95,-1.5,57,3);
  casks(50.7,-1.5,61,3,false);casks(44.87,-1.5,71.2,3);
  crate(51.6,-1.5,48.6,1.4,1.21,1.4);
  // X passage between the two cellars. The descending course and side
  // walls pass entirely below the houses, with a clear line to the east.
  stairs('cross-vault',53,66,61,70,-1.5,-2.5,0,'basalt','covered');
  floor('crossing',61,66,76,70,-2.5,'basalt','vault');
  for(const z of [65.42,70])wall(61,z,76,z+.58,-2.5,4.9,'basalt');
  roof(53,66,76,70,2.4);
  arch(0,64.5,68,2,2.4,1.5,23,'basalt');
  for(const x of [54.4,61,67,73.9])arch(0,x,68,2,2.17,1.45);

  // The cellar tunnel rises below a stepped roof. The last few steps
  // emerge into daylight at the southern lip of the B courtyard.
  stairs('cellar-stairs',76,38,86,52,3.5,-2.5,2,'basalt','covered');
  for(let i=0;i<4;i++){
    const z=38+3.5*i,y=7.4-1.5*i;
    roof(76,z,86,z+3.5,y,1.65);
    arch(2,81,z+1.75,5,y,1.33,3.5,'basalt');
  }
  floor('tunnel',76,52,86,90,-2.5,'basalt','vault');
  roof(76,52,86,90,2.8);
  wall(86,52,86.75,90,-2.5,5.82,'basalt');
  wall(75.25,52,76,66,-2.5,5.82,'basalt');
  wall(75.25,70,76,84,-2.5,5.82,'basalt');
  wall(76,90,86,90.75,-2.5,5.82,'basalt');
  arch(2,81,71,5,2.8,2.21,38,'basalt');
  for(const z of [53.1,60,65,72,78,82.9,89.1]){
    for(const x of [76.7,85.3])pier(x,z,-2.5,1.4,5.3);
    arch(2,81,z,3.6,2.8,2.3,1.43);
  }
  casks(78.5,-2.5,56.5,4);casks(83.8,-2.5,62.4);
  casks(78.6,-2.5,74,4);casks(83.7,-2.5,80);
  crate(84.3,-2.5,54.9);crate(77.6,-2.5,63);crate(83.6,-2.5,70);
  stairs('cellar-gate',66,84,76,90,0,-2.5,0,'basalt','covered');
  roof(66,84,76,90,4.05,.74,'limestone');
  arch(0,71,87,3,4.05,1.51,10,'basalt');
  arch(0,66.5,87,3,3.94,1.49,.92);

  // Harbor arches. The main landing frames the two buried approaches.
  floor('harbor',34,84,66,96,0,'cobble','cobble');
  stairs('harbor-arch',46,76,50,84,-1.5,0,2,'basalt','covered');
  roof(46,76,50,84,3.85,.79,'limestone');
  arch(2,48,80,2,3.85,1.18,8,'basalt');
  arch(2,48,83.51,2,3.72,1.26,.94);
  house(32,76.5,40,80,0,5.1,'S');
  house(40,76,45.4,84,0,5,'S');
  house(50.6,76,60,84,0,5.6,'S');
  house(60,76,66,84,0,7,'S');
  rim(34,84,40,84,0);rim(34,88,34,96,0);
  rim(34,96,66,96,0);rim(66,90,66,96,0);
  crate(39.2,0,93.7);crate(41,0,93.7);crate(41,1.38,93.7,1.38,1.1,1.36);
  crate(59.8,0,85.51);crate(58.1,0,85.51,1.6,1.2,1.55);
  casks(62.5,0,94,3,false);

  for(const [x,y,z] of [[7.2,6.5,35.9],[7.5,6.5,18.4],[19.3,6.5,23.7],[26.8,6.5,24.7],
    [38.6,5,8.2],[47.7,5,6.71],[55.4,5,8],[39.38,5,30.62],[17.8,3,56.9],
    [34.65,3,41.6],[63.43,3,45.8],[58.5,0,84.58],[40.64,0,84.67],[65.36,0,84.67]])
    prop('planter',x,y,z,.54,.7,.54);

  for(const [x,y,z] of [[45.1,5,6.6],[49.1,5,6.6],[52.2,0,84.6],[61.7,0,84.6]])
    prop('bench',x,y,z,2.12,.92,.59);
  for(const [x,y,z] of [[7,6.5,16],[27.1,6.5,36.3],[6,6.5,43.6],[19,3,57],[13,0,86],
    [34.7,0,95.2],[56,0,95.2],[65.3,0,92.4],[39.4,5,7.1],[55,5,18.9],[35,5,30.8],
    [35,3,52.9],[63.1,3,53.1],[65.3,3.5,17],[71.3,3.5,36.5],[92.6,3.5,36.5]]){
    lamps.push([x,y+3.32,z]);
    boxes.push({min:[x-.11,y,z-.11],max:[x+.11,y+3.33,z+.11],kind:'lamp',surface:'metal'});
  }
  const sconces=[
    [44.61,1,46],[51.39,1,54.8],[44.61,1,63],[51.39,1,72.6],
    [46.18,1.96,80],[53.8,1.13,66.21],[63,.56,69.79],[71,.56,66.21],
    [77.68,.62,53.1],[84.32,.62,60],[77.68,.62,65],[84.32,.62,72],
    [77.68,.62,78],[84.32,.62,82.9],[70,1.41,84.21],
    [76.23,5.04,41.5],[85.77,2.14,48.5],
    [74,6.58,14.23],[82,6.58,14.23],[90,6.58,14.23],
    [77,6.21,23.2],[87,6.21,23.2],
  ];
  const spawns={OPS:[[45,5,14],[41,5,13],[50,5,12],[48,5,16],[42,5,16]],
    MRC:[[49,0,90],[45,0,89],[53,0,89],[56,0,92],[46,0,93]]};
  const buyZones={OPS:[volume([38,4.9,6],[56,7.3,20])],MRC:[volume([34,-.1,84],[66,2.3,96])]};
  const sites={A:volume([12,6.4,22],[24,8.38,34]),B:volume([74,3.4,20],[88,5.38,32])};
  const goals={A:[17,6.5,28],B:[81,3.5,28]};
  const hostages=[[43,5,10],[46,5,10]],rescueGoal=[54,0,94];
  const rescueZones=[volume([49,-.1,92.5],[60,2.3,95.8])];
  const zones=[
    ['spawn_spec_ops_village_square','Village Square',38,6,56,20,spawns.OPS[0]],
    ['spawn_mercs_harbor_landing','Harbor Landing',34,84,66,96,spawns.MRC[0]],
    ['site_a_chapel_terrace','Chapel Terrace',6,14,28,38,goals.A],
    ['site_b_volcanic_cellar','Wine Cellar',70,14,94,38,goals.B],
    ['west_cliff_promenade','Cliff Walk',5,38,34,88,[10,3,59]],
    ['north_blue_staircase_short','A Short',28,16,40,40,[36,5,26]],
    ['mid_blue_stair_plaza','Blue Steps',34,40,64,54,[48,3,44]],
    ['mid_cellar_underpass','Lower Vault',37,42,59,84,[48,-1.5,57]],
    ['north_cellar_connector','Cooperage',56,16,70,40,[58,3.5,28]],
    ['east_volcanic_cellar_tunnel','B Tunnels',66,38,86,90,[81,-2.5,68]]
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {slabs,walls,arches,rails,roofs,houses,props,crates,boxes,lamps,sconces,spawns,buyZones,
    sites,goals,hostages,rescueGoal,rescueZones,zones};
}

export function addCollision(physics,layout){
  addTerraceCollision(physics,layout,layout.arches,'caldera-edge');
}
