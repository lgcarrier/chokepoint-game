
// The mockup is viewed from the southeast. Coordinates are metres, Y up, +Z south.
// A doorway belongs to one shared wall. Its opening cuts the wall, sill and trim.
function createNightshiftLayout() {
  const boxes = [], ramps = [], props = [], portals = [], trimFaces = [], glass = [];
  const point = ([x,y,z]) => ({x,y,z});
  const volume = (min,max) => ({min:point(min),max:point(max)});
  function box(id,kind,min,max,material,extra={}) {
    const item={id,kind,min,max,material,render:true,...extra};
    boxes.push(item);
    return item;
  }
  function floor(id,x0,z0,x1,z1,material,y=0) {
    return box(id,y===0?'floor':'platform',[x0,y===0?-1:y-.26,z0],[x1,y,z1],material);
  }
  function roof(id,x0,z0,x1,z1,y) {
    return box(id,'roof',[x0,y,z0],[x1,y+.22,z1],'roof');
  }
  function kickplate(wall) {
    const [x,y,z]=wall.min,[X,,Z]=wall.max,lip=.018;
    box(wall.id+'-kickplate','kickplate',[x-lip,y,z-lip],[X+lip,y+.35,Z+lip],'kickplate',
      {collision:false,wallId:wall.id});
  }
  // Axis is the long dimension. Ribbon glazing sits between a continuous sill
  // and a structural header. The outer skin stops at each doorway jamb.
  function wall(id,axis,plane,start,end,height,material='drywall',doors=[],sill=null) {
    const horizontal=axis==='x', half=.14;
    function span(a,b,low,high,kind,finish) {
      const min=horizontal?[a,low,plane-half]:[plane-half,low,a];
      const max=horizontal?[b,high,plane+half]:[plane+half,high,b];
      return box(id+'-'+a+'-'+low,kind,min,max,finish);
    }
    function solid(a,b) {
      if(b<=a)return;
      const h=sill===null?height:sill;
      kickplate(span(a,b,0,h,'wall',material));
      if(sill!==null) {
        span(a,b,h,height-.26,'window','glass');
        span(a,b,height-.26,height,'header',material);
      }
    }
    let cursor=start;
    for(const [a,b,h,style] of doors) {
      solid(cursor,a);
      if(h<height)span(a,b,h,height,'header',style==='shutter'?'metal':material);
      portals.push({id:id+'-'+a,axis,plane,start:a,end:b,height:h,style});
      cursor=b;
    }
    solid(cursor,end);
  }
  function quayGuard(id,axis,plane,start,end,outward) {
    wall(id,axis,plane,start,end,.62,'concrete');
    const bounds=(a,b,lo,hi,p,half)=>axis==='x'
      ? [[a,lo,p-half],[b,hi,p+half]] : [[p-half,lo,a],[p+half,hi,b]];
    for(const [low,high,half] of [[.99,1.045,.032],[1.45,1.55,.055]])
      box(id+'-bar-'+low,'rail',...bounds(start,end,low,high,plane,half),'metal');
    const posts=Math.ceil((end-start)/2.6);
    for(let i=0;i<=posts;i++){
      const s=start+(end-start)*i/posts;
      box(id+'-post-'+i,'rail',...bounds(s-.045,s+.045,.62,1.45,plane,.048),'metal');
    }
    // The shipyard beyond the railing is scenery. Keep capsules within the
    // play area even on a jump from a vehicle; shots still pass between bars.
    box(id+'-perimeter','boundary',...bounds(start,end,-1,10,plane+outward*.29,.025),
      'metal',{render:false,playerOnly:true});
  }
  function pillar(id,x,z,w,d,h) {
    const p=box(id,'column',[x-w/2,0,z-d/2],[x+w/2,h,z+d/2],'marble');
    kickplate(p);
  }
  function prop(id,kind,x,y,z,w,h,d,material,yaw=0) {
    props.push({id,kind,position:[x,y,z],size:[w,h,d],yaw});
    box(id+'-hull','propHull',[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],material,{render:false});
  }
  const plaza='spawn_ct_plaza',court='west_snow_courtyard',west='west_main_hall';
  const lobby='atrium_lobby_ground',bridge='atrium_skybridge',landing='east_upper_landing';
  const cubes='east_cubicle_floor',server='east_server_room',conference='north_conference_projector';
  const suite='north_executive_suite',rear='north_rear_corridor';
  floor('south-plaza',12,78,68,94,'snow');
  floor('garage-apron',68,78,92,94,'concrete');
  floor('snow-court',8,54,32,78,'snow');
  floor('west-hall',8,26,32,54,'carpet');
  floor('atrium-floor',32,26,66,78,'marble');
  floor('cubicle-floor',66,36,92,78,'carpet');
  floor('server-floor',66,18,92,36,'metal');
  floor('conference-floor',12,10,42,26,'carpet');
  floor('suite-floor',42,10,66,26,'wood');
  floor('north-hall',12,4,82,10,'carpet');
  floor('rear-service-link',72,10,82,18,'metal');

  roof('west-roof',8,26,32,54,3.8);
  roof('atrium-roof',32,26,66,78,7.6);
  roof('east-roof',66,36,92,78,4);
  roof('server-roof',66,18,92,36,4);
  roof('north-office-roof',12,10,66,26,4.2);
  roof('north-hall-roof',12,4,82,10,3.6);
  roof('service-roof',72,10,82,18,3.6);
  roof('garage-roof',68,78,92,89,3.5);
  for(const x of [68.45,80,91.55])pillar('garage-pier-'+x,x,88.55,.65,.65,3.5);

  // Southern perimeter, snowy approach, vehicle shutter and two-storey lobby glass.
  quayGuard('plaza-south-west','x',94,12,74,1);
  quayGuard('plaza-south-east','x',94,80,92,1);
  // Two closed chain-link gate leaves meet the service bridge at grade. The
  // Chokepoint catalogue supplies their visible frame and chain-link panels.
  box('south-service-gate','gate',[74,0,93.94],[80,2.4,94.06],'metal',{render:false});
  box('south-gate-perimeter','boundary',[74,-1,94.265],[80,10,94.315],
    'metal',{render:false,playerOnly:true});
  quayGuard('plaza-west','z',12,78,94,-1);
  quayGuard('plaza-east','z',92,78,94,1);
  wall('court-south','x',78,8,32,1.55,'concrete',[[20,27,1.55,'open']]);
  quayGuard('court-west','z',8,54,78,-1);
  wall('lobby-south','x',78,32,66,7.6,'exterior',[[46,51.5,3.2,'double']],.55);
  wall('garage-shutter','x',78,66,92,4,'exterior',[[74.5,79.5,2.6,'shutter']],1.15);
  wall('west-front','x',54,8,32,3.8,'exterior',[[24,27.6,2.75,'double']],1.02);
  wall('west-facade','z',8,26,54,3.8,'exterior',[],.95);
  wall('west-north','x',26,8,32,4.2,'drywall',[[24,27.6,2.75,'passage']]);
  wall('lobby-west-court','z',32,54,78,7.6,'exterior',[[62.4,65.6,2.8,'single']],.55);
  wall('lobby-west-wing','z',32,26,54,7.6,'drywall',[[46,50,3,'arch']],1.2);
  wall('lobby-north','x',26,32,66,7.6,'drywall',[[36,40,2.9,'double'],[62.55,65.35,2.8,'single']]);
  wall('lobby-east-office','z',66,36,78,7.6,'drywall',[[53.6,58.4,3.1,'arch']],1.12);
  wall('lobby-east-server','z',66,26,36,7.6,'drywall',[[27.7,30.5,2.8,'single']],.8);
  // Short west rooms and an offset copy-room corner along the through hall.
  wall('copy-partition','z',20,26,54,3.8,'drywall',
    [[28.2,30.6,2.6,'single'],[38.4,41.6,2.6,'single'],[47.3,49.9,2.6,'single']]);
  wall('breakroom-divider','x',35,8,20,3.8);
  wall('print-divider','x',44,8,20,3.8);
  wall('copy-return','x',38.2,20,23.8,3.8);
  wall('east-office-facade','z',92,36,78,4,'exterior',[],1.03);
  wall('glass-server','x',36,66,92,4,'drywall',[[81.1,84.9,2.85,'double']],.65);
  wall('server-east','z',92,18,36,4,'exterior',[],1.1);
  wall('server-north','x',18,66,92,4,'drywall',[[75.7,78.3,2.65,'service']],1.08);
  wall('service-west','z',72,10,18,3.6);
  wall('service-east','z',82,10,18,3.6,'exterior');
  wall('conference-west','z',12,10,26,4.2,'exterior',[],.9);
  wall('suite-east-end','z',66,10,18,4.2,'exterior',[],.92);
  wall('exec-server-door','z',66,18,26,4.2,'drywall',[[20.4,23.6,2.8,'single']]);
  wall('boardroom-suite','z',42,10,26,4.2,'wood',[[16.2,19.8,2.9,'double']]);
  wall('north-corridor','x',10,12,82,4.2,'drywall',
    [[25.6,28.4,2.65,'single'],[53.6,56.4,2.65,'single'],[73.5,80.5,3,'passage']]);
  wall('north-windows','x',4,12,82,3.6,'exterior',[],.94);
  wall('north-hall-west','z',12,4,10,3.6,'exterior');
  wall('north-hall-east','z',82,4,10,3.6,'exterior');

  // The bridge spans the open marble floor. Both inclines are structural
  // slabs with a walkable upper face, a separate underside and physical edges.
  function stairs(id,x0,z0,x1,z1,ya,yb) {
    const top=[[x0,ya,z0],[x0,yb,z1],[x1,yb,z1],[x1,ya,z0]];
    const bottom=top.map(([x,y,z])=>[x,y-.22,z]);
    const polys=[{points:top,normal:[0,1,0]},{points:bottom.slice().reverse(),normal:[0,-1,0]}];
    const normals=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      polys.push({points:[top[i],bottom[i],bottom[j],top[j]],normal:normals[i]});
    }
    ramps.push({id,material:'metal',axis:'z',stairs:true,ya,yb,
      min:[x0,Math.min(ya,yb),z0],max:[x1,Math.max(ya,yb),z1],polys});
  }
  floor('skybridge-deck',40,44,66,49,'metal',3.8);
  stairs('lobby-stairs',40,49,44,61,3.8,0);
  stairs('east-stairs',62,32,66,44,0,3.8);
  wall('landing-sleeve','z',62,26,44,7.6,'drywall',[],1.12);
  for(const [x,side] of [[62.158,1],[65.842,-1]]) {
    const face=(z0,z1,ya,yb)=>trimFaces.push({material:'kickplate',normal:[side,0,0],
      points:[[x,ya,z0],[x,yb,z1],[x,yb+.35,z1],[x,ya+.35,z0]]});
    face(32,44,0,3.8);
    if(side===-1)face(44,49,3.8,3.8);
  }
  function guard(id,x0,z0,x1,z1) {
    const length=Math.hypot(x1-x0,z1-z0), n=Math.ceil(length/3.2);
    box(id+'-handrail','rail',[x0-.045,4.83,z0-.045],[x1+.045,4.92,z1+.045],'metal');
    for(let i=0;i<=n;i++) {
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;
      box(id+'-post-'+i,'rail',[x-.044,3.8,z-.044],[x+.044,4.83,z+.044],'metal');
      if(i===n)break;
      const nx=x0+(x1-x0)*(i+1)/n,nz=z0+(z1-z0)*(i+1)/n;
      const gapX=x0===x1?.022:-.06,gapZ=z0===z1?.022:-.06;
      glass.push({id:id+'-pane-'+i,min:[x-gapX,3.86,z-gapZ],max:[nx+gapX,4.78,nz+gapZ]});
    }
  }
  guard('bridge-north',40.08,44.08,61.92,44.08);
  guard('bridge-south',44.08,48.92,65.84,48.92);
  guard('bridge-west',40.08,44.09,40.08,48.89);
  for(const [x,z] of [[36,36],[58,36],[36,56],[58,56],[36,72],[61,72]])pillar('lobby-pillar-'+x+'-'+z,x,z,1.16,1.16,7.6);

  prop('reception','reception',52,0,66,5,1.3,2,'marble');
  prop('lobby-waiting','sofa',58.3,0,70,3.1,1,1,'fabric');
  // An angled approach from the double doors separates the directory, the
  // west waiting island and the staffed reception/records island.
  prop('lobby-directory','directory',46.3,0,71.6,3.8,1.76,.48,'metal');
  prop('waiting-planter','planter',40.1,0,68.9,4.2,1.21,1.45,'concrete');
  prop('west-waiting-sofa','sofa',40.5,0,70.55,3.35,.98,1.1,'fabric');
  prop('reception-storage','chartCabinet',52.2,0,63.8,2.8,1.06,1.04,'wood');
  prop('security-console','dispatch',55.4,0,59.8,3.4,1.28,1.28,'metal');
  prop('east-records','manifest',61.5,0,62.5,2.8,1.54,.62,'wood');
  prop('north-foyer-storage','chartCabinet',55.7,0,40.2,3.1,1.1,1.0,'wood');
  prop('bridge-records-case','manifest',51.5,0,45.75,3.05,1.58,.78,'wood');
  prop('bridge-plan-files','chartCabinet',53.25,0,46.88,2.38,1.06,1.05,'wood');
  prop('north-lounge-planter','planter',47.2,0,38.2,3.7,1.15,1.15,'concrete');
  prop('north-lounge-seat','sofa',47.5,0,39.65,3.1,.98,1.1,'fabric');
  prop('board-table','conferenceTable',28.5,0,19.5,7.2,.9,2.3,'wood');
  prop('board-projector','projector',28.5,.9,19.5,.58,.38,.55,'metal');
  prop('executive-desk','desk',59.2,0,12.6,3.1,.82,1.35,'wood');
  prop('executive-lounge','sofa',46.4,0,13.1,2.6,1,1.1,'fabric');
  prop('copier','copier',15.4,0,39.3,1.7,1.34,1,'metal');
  prop('west-break-table','conferenceTable',14.2,0,30.9,3,.82,1.5,'wood');
  prop('west-workstation','desk',13.3,0,48,2.4,.83,1.05,'wood');
  for(const z of [43,51.5,63,71.5])for(const x of [71.4,85.7]) {
    const key=x+'-'+z;
    // Four staffed desks per pod. The spine and the outer returns wrap the
    // seats on both sides; shorter internal dividers leave two open entries.
    prop('cubicle-'+key,'cubicle',x,0,z,4.8,1.55,.12,'fabric');
    for(const side of [-1,1]) {
      const face=side>0?'south':'north',yaw=side>0?0:Math.PI;
      for(const end of [-1,1]) {
        const deskKey=key+'-'+face+(end<0?'-west':'-east');
        prop('return-'+deskKey,'cubicle',x+end*2.34,0,z+side*1.18,.12,1.5,2.36,'fabric',Math.PI/2);
        prop('workstation-'+deskKey,'desk',x+end*1.17,0,z+side*.64,1.91,.79,1.04,'wood',yaw);
      }
      prop('cubicle-fin-'+key+'-'+face,'cubicle',x,0,z+side*.78,.12,1.5,1.56,'fabric',Math.PI/2);
    }
  }
  // Shared equipment interrupts the long central sightline in two different
  // places. Keep both side passages wider than two metres alongside each island.
  prop('plot-room-files','chartCabinet',77.35,0,47.3,2.55,1.07,1.06,'wood');
  prop('plot-room-terminal','dispatch',77.3,0,48.48,2.34,1.31,1.1,'metal',Math.PI);
  prop('records-sorter','manifest',80,0,65.4,2.18,1.55,.76,'wood');
  prop('records-copier','copier',79.85,0,66.55,1.36,1.35,.93,'metal');
  // Three rows of four cabinet banks. A continuous service aisle leads to
  // the rear corridor, and the cross aisle still connects both suite doors.
  for(const x of [69.2,74.1,83.65,88.7])for(const z of [19.6,24.6,32.4])
    prop('server-rack-'+x+'-'+z,'rack',x,0,z,3.5,2.3,1.02,'metal');
  for(const [x,z] of [[72,85],[85.6,82.2],[86.8,91.7]])
    prop('sedan-'+x,'car',x,0,z,4.5,1.45,2,'metal');
  for(const [x,z] of [[14,70],[28.65,62],[34.9,85],[62.7,84],[34.2,74.6],[59,74.8],[34.7,32.4],[48,23.2]])
    prop('planter-'+x+'-'+z,'planter',x,0,z,1.55,.85,1.55,'concrete');

  prop('north-foyer-sofa','sofa',52.5,0,31.5,3,.98,1.05,'fabric');
  prop('north-foyer-bench','sofa',54.8,0,36.2,2.7,.98,1.05,'fabric');
  prop('north-foyer-planter','planter',51.2,0,34.3,1.25,.85,1.25,'concrete');
  prop('copy-room-seat','sofa',12.8,0,42.45,2.5,.98,1,'fabric');
  prop('west-office-desk','desk',14.5,0,52.25,2.35,.79,1.1,'wood',Math.PI);
  prop('west-atrium-planter','planter',34.2,0,39.7,1.2,.85,1.2,'concrete');
  prop('east-atrium-planter','planter',64.5,0,69.8,1.3,.85,1.3,'concrete');
  prop('executive-planter','planter',44.4,0,24.5,1.25,.85,1.25,'concrete');
  for(const x of [44,53.5])for(const z of [81.7,87])
    box('canopy-post-'+x+'-'+z,'propHull',[x-.1,0,z-.1],[x+.1,3.3,z+.1],'metal',{render:false});
  function seat(id,x,z,w,h,d) {
    box(id,'propHull',[x-w/2,0,z-d/2],[x+w/2,h,z+d/2],'fabric',{render:false});
  }
  for(const {id,kind,position:[x,,z],size:[w,,d],yaw} of props) {
    if(kind==='desk')seat(id+'-chair',x,z+Math.cos(yaw)*(d/2+.33),.60,.93,.56);
    if(kind==='conferenceTable')for(const fraction of w>4?[-.35,-.12,.12,.35]:[-.30,.30])
      for(const side of [-1,1])seat(id+'-chair-'+fraction+'-'+side,x+fraction*w,z+side*(d/2+.25),.48,.87,.52);
  }

  const ground=(x,z)=>[x,0,z], high=(x,z)=>[x,3.8,z];
  const anchors={
    [plaza]:ground(48,86),[court]:ground(25.5,67),[west]:ground(26,42),
    [lobby]:ground(49,57),[bridge]:high(51,46.5),[landing]:high(64,45),
    [cubes]:ground(78.8,57),[server]:ground(78.6,27),[conference]:ground(34.5,18),
    [suite]:ground(55,18),[rear]:ground(49,7),
  };
  const zones=[
    [plaza,'South Plaza & Garage',12,78,92,94,0,3.5],[court,'West Snow Courtyard',8,54,32,78,0,7],
    [west,'Main Hall, Breakroom & Copy Room',8,26,32,54,0,3.8],
    [bridge,'Atrium Mezzanine Skybridge',40,44,66,49,3.55,7.6],
    [landing,'Mezzanine East Landing',62,26,66,46,0,7.6],
    [lobby,'Central Glass Atrium',32,26,66,78,0,7.6],
    [cubes,'East Cubicle Open-Plan',66,36,92,78,0,4],[server,'Glass Server Room',66,18,92,36,0,4],
    [conference,'Conference & Projector Room',12,10,42,26,0,4.2],
    [suite,'Executive Corner Suite',42,10,66,26,0,4.2],[rear,'North Perimeter Hall',12,4,82,10,0,3.6],
  ].map(([id,name,x,z,X,Z,minY,maxY])=>({id,name,min:[x,z],max:[X,Z],minY,maxY,anchor:anchors[id]}));
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via});}
  link(plaza,court,ground(38,82),ground(23.5,78));
  link(plaza,lobby,ground(48.7,78),ground(49.8,71.6),ground(48.7,65));
  link(plaza,cubes,ground(64,87),ground(67,82),ground(77,82),ground(77,78));
  link(court,west,ground(25.8,54));
  link(court,lobby,ground(32,64),ground(46,63));
  link(west,lobby,ground(27,48),ground(32,48),ground(39,48),ground(46,49));
  link(west,conference,ground(25.8,26),ground(25.8,22.8),ground(34.5,22.8));
  link(lobby,bridge,ground(45.4,62.5),ground(42,61),high(42,49),high(42,46.5));
  link(lobby,cubes,ground(59.5,58),ground(66,56));
  link(lobby,conference,ground(46.5,46.5),ground(38,29),ground(38,26));
  link(bridge,landing,high(57,46.5));
  link(landing,server,high(64,44),ground(64,32),ground(64,29),ground(66,29),ground(73.5,28));
  link(landing,suite,high(64,44),ground(64,32),ground(64,26),ground(63.7,22));
  link(cubes,server,ground(83,36));
  link(server,suite,ground(78,21.9),ground(66,22));
  link(server,rear,ground(77,18),ground(77,10),ground(77,7));
  link(conference,suite,ground(42,18));
  link(conference,rear,ground(34.5,13),ground(27,12),ground(27,7));
  link(suite,rear,ground(55,10),ground(55,7));
  const chokes={west_copy_room_choke:ground(25.7,38.2),atrium_center_mid:ground(46,51.5),
    atrium_skybridge_mid:anchors[bridge],east_server_doors:ground(83,36)};
  const spawns={OPS:[[26.5,0,80.25],[39,0,83],[47.8,0,82.2],[56,0,85],[74,0,80.5]],
    MRC:[[43.3,0,18],[47.3,0,20.2],[52,0,14],[55,0,18.8],[59.4,0,21.8]]};
  const suiteHostages=[ground(58,15),ground(60.5,15.5),ground(56,16.5),ground(62.5,17.5)];
  const hostages=[ground(24,16),suiteHostages[0],ground(21.5,15.5),suiteHostages[1]], rescueGoal=ground(50,87);
  const rescueZones=[volume([38,-.1,83],[62,2.2,92])];
  const buyZones={OPS:[volume([26,-.1,80],[76,2.2,94])],MRC:[volume([42.2,-.1,10.2],[65.8,2.2,25.8])]};
  const sites={A:volume([72,-.1,23],[86,2.2,33]),B:volume([38,-.1,52],[56,2.2,68])};
  const siteGoals={A:anchors[server],B:anchors[lobby]};
  return {boxes,ramps,props,portals,trimFaces,glass,zones,anchors,chokes,connections,spawns,hostages,suiteHostages,
    rescueGoal,rescueZones,buyZones,sites,siteGoals};
}

function addNightshiftCollision(physics,layout) {
  const surfaces={snow:'snow',carpet:'carpet',marble:'tile',wood:'wood',fabric:'wood',metal:'metal',
    drywall:'plaster',exterior:'concrete',glass:'glass',concrete:'concrete',roof:'concrete'};
  const triangles=new Map();
  function face(surface,points,normal) {
    if(!triangles.has(surface))triangles.set(surface,[]);
    const vertices=triangles.get(surface);
    for(let i=1;i<points.length-1;i++) {
      const [a,b,c]=[points[0],points[i],points[i+1]];
      const [ux,uy,uz]=b.map((v,k)=>v-a[k]),[vx,vy,vz]=c.map((v,k)=>v-a[k]);
      const dot=(uy*vz-uz*vy)*normal[0]+(uz*vx-ux*vz)*normal[1]+(ux*vy-uy*vx)*normal[2];
      vertices.push(...a,...(dot>=0?b:c),...(dot>=0?c:b));
    }
  }
  for(const {id,kind,min,max,material,collision,playerOnly} of layout.boxes) {
    if(collision===false)continue;
    const surface=surfaces[material];
    physics.addBox(min,max,{surface,tag:id,playerOnly});
    if(kind==='floor'||kind==='platform')continue;
    // Keep contact with the solid sides and ceiling but do not rasterize
    // inaccessible furniture, parapet and roof tops as separate nav islands.
    const [x,,z]=min,[X,top,Z]=max, cap=top+.035;
    face(surface,[[x,cap,z],[X,cap,z],[X,cap,Z],[x,cap,Z]],[0,-1,0]);
  }
  for(const ramp of layout.ramps) {
    for(const {points,normal} of ramp.polys)face(surfaces[ramp.material],points,normal);
    // Match the visible side handrails. In particular, the navigation grid
    // must enter a flight at its foot instead of stepping sideways through a rail.
    const z0=ramp.min[2]+.015,z1=ramp.max[2]-.015;
    for(const x of [ramp.min[0]+.1,ramp.max[0]-.1]) {
      const bridge=(x0,x1,low,high,normal)=>face('metal',[
        [x0,ramp.ya+low,z0],[x0,ramp.yb+low,z1],
        [x1,ramp.yb+high,z1],[x1,ramp.ya+high,z0],
      ],normal);
      bridge(x-.035,x-.035,.885,.955,[-1,0,0]);
      bridge(x+.035,x+.035,.885,.955,[1,0,0]);
      bridge(x-.035,x+.035,.885,.885,[0,-1,0]);
      bridge(x-.035,x+.035,.955,.955,[0,1,0]);
      bridge(x-.035,x+.035,.99,.99,[0,-1,0]);
    }
  }
  for(const [surface,vertices] of triangles)
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  physics.build();
  return {crates:[]};
}

export { addNightshiftCollision, createNightshiftLayout };
