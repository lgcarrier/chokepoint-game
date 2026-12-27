// Metres, Y up, north at -Z. Convex footprints wind upwards. Only the top
// faces of playable decks enter navigation, but all sides stop shots and bodies.
const lift = ([x,y,z],h) => [x,y+h,z];
const point = ([x,y,z]) => ({x,y,z});
const volume = (lo,hi) => ({min:point(lo),max:point(hi)});
const rectangle = (x,z,X,Z,y) => [[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];

export function createLayout() {
  const slabs=[], boxes=[], walls=[], rails=[], props=[], crates=[], lamps=[], roads=[];
  function slab(id,top,depth,material='concrete',kind='floor',options={}) {
    const bottom=top.map(v=>depth===null?[v[0],-14,v[2]]:lift(v,-depth));
    const s={id,top,bottom,material,kind,...options};
    slabs.push(s);
    if(kind==='wall')walls.push(s);
    return s;
  }
  function deck(id,x,z,X,Z,y,m='concrete',depth=null) {
    return slab(id,rectangle(x,z,X,Z,y),depth,m);
  }
  function wall(id,x,z,X,Z,y,h,m='wall') {
    return slab(id,rectangle(x,z,X,Z,y+h),h,m,'wall');
  }
  function roof(id,x,z,X,Z,y,h) {
    return slab(id,rectangle(x,z,X,Z,y+h),h,'wall','roof');
  }
  function slope(id,x,z,X,Z,a,b,m,axis=2,depth=.6,stairs=true) {
    const top=rectangle(x,z,X,Z,a);
    for(const p of top)if(p[axis]===(axis===2?Z:X))p[1]=b;
    return slab(id,top,depth,m,'floor',{axis,stairs});
  }
  // A continuous strip around a curved or inclined rim. End returns are
  // perpendicular to the rail. On slopes the base follows the road exactly.
  function rim(id,a,b,height=.57,width=.26,m='wall',guard=true) {
    const dx=b[0]-a[0],dz=b[2]-a[2],k=width/(2*Math.hypot(dx,dz));
    const edge=(p,s)=>[p[0]+s*dz*k,p[1]+height,p[2]-s*dx*k];
    slab(id,[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],height,m,'wall');
    if(guard)rails.push({a,b,height});
  }
  const edge=(a,b)=>rim('parapet-'+rails.length,a,b);
  const line=(x,z,X,Z,y)=>edge([x,y,z],[X,y,Z]);
  function prop(kind,x,y,z,w,h,d) {
    const p={kind,x,y,z,w,h,d};
    props.push(p);
    if(kind==='turbine') {
      // The gameplay footprint follows the three tiers, including the gaps
      // beside the circular base that would be lost to a square hull.
      for(const [r,lo,hi] of [[2.75,0,2.3],[1.39,2.3,3.55],[.8,3.55,4.2]]) {
        const ring=Array.from({length:24},(_,j)=>{
          const t=-j*Math.PI/12;
          return [x+r*Math.cos(t),y+hi,z+r*Math.sin(t)];
        });
        slab(kind,ring,hi-lo,'steel','hull');
      }
      return;
    }
    const min=[x-w/2,y,z-d/2], max=[x+w/2,y+h,z+d/2];
    if(kind==='crate') {
      crates.push(volume(min,max));
      // Board thickness matters to Chokepoint's material penetration test.
      for(let i=0;i<3;i++)for(const end of [false,true]) {
        const a=min.slice(),b=max.slice();
        if(end)a[i]=b[i]-.115;else b[i]=a[i]+.115;
        boxes.push({min:a,max:b,surface:'wood',kind});
      }
    } else boxes.push({min,max,surface:'metal',kind});
  }
  const crate=(x,y,z,w=2.2,h=1.4,d=1.8)=>prop('crate',x,y,z,w,h,d);
  const van=(x,y,z)=>prop('van',x,y,z,5.4,2.3,2.1);
  const barrier=(x,y,z,w,d,h=1.22)=>wall('baffle',x,z,x+w,z+d,y,h);

  // North station and security gate. The control block sits behind the apron.
  deck('station',46,6,70,18,14);
  wall('control',46,2,70,6,14,6.6);
  wall('control-wing',46,6,51,9,14,4.6);
  line(46,6,46,18,14); line(70,6,70,11,14);
  wall('gate-west',46,17.6,52,18,14,2.55);
  wall('gate-east',57,17.6,70,18,14,2.55);
  roof('gate',51.7,17.4,57.3,18.25,17.35,.48);
  crate(66,14,9.3);
  deck('crest',38,18,70,26,14,'asphalt');
  slope('short',30,18,38,26,12,14,'asphalt',0,null,false);
  edge([30,12,18],[38,14,18]); edge([30,12,26],[38,14,26]);
  line(38,18,46,18,14); line(38,26,56,26,14); line(62,26,70,26,14);
  line(70,18,70,26,14);
  van(44,14,24.25); barrier(61,14,19,3.8,.75);
  slope('face-stairs',56,26,62,45,14,4,'concrete');
  for(const x of [56,62])edge([x,14,26],[x,4,45]);

  // The eastern cliff tunnel descends behind the generating station.
  deck('east-road',70,11,94,18,14,'asphalt');
  line(70,11,94,11,14); line(94,11,94,18,14);
  line(70,18,86,18,14);
  slope('cliff-stairs',86,18,94,34,14,0,'tunnel');
  for(const x of [86,94])rim('tunnel-side',[x,14,18],[x,0,34],5.2,.56,'wall',false);
  const lid=slope('tunnel-lid',85.65,18,94.35,34,19.6,5.6,'wall',2,.6,false);
  lid.kind='roof';
  wall('tunnel-pier',85.5,17.8,87.6,18,14,5.25);
  wall('tunnel-pier',92.4,17.8,94.5,18,14,5.25);

  deck('switchyard',6,18,30,44,12);
  wall('north-fence',6,18,30,18.45,12,2.35);
  wall('switch-west',6,18,6.5,44,12,2.4);
  wall('switch-east',29.55,26,30,44,12,1.85);
  wall('short-pier',29.5,18,30,19.5,12,2.8);
  wall('short-pier',29.5,24.5,30,26,12,2.8);
  wall('south-gate',6,43.55,15,44,12,2.52);
  wall('south-gate',19.5,43.55,30,44,12,2.52);
  for(const z of [24,39])prop('pylon',9,12,z,2.4,1,2.4);
  for(const [x,z] of [[13,25],[14,39],[23,25]])prop('transformer',x,12,z,3.2,2.8,2.4);
  crate(25.2,12,38); crate(25.2,13.4,38,1.45,1.15,1.45); crate(10,12,30);
  barrier(12,12,28,4,.44); barrier(23.3,12,30,.55,4.5);
  barrier(19.9,12,36,3.2,.52,1.05);

  // Survey stations define both the two-lane surface and the painted lines.
  function road(id,cuts,axis,depth,open) {
    const cross=([t,y,l,r])=>axis===2?[[l,y,t],[r,y,t]]:[[t,y,l],[t,y,r]];
    const sections=cuts.map(cross);
    roads.push(sections);
    for(let i=1;i<sections.length;i++) {
      let [a,b]=sections[i-1];
      const [c,d]=sections[i];
      // At the inspection landing the deck narrows by four metres.
      if(id==='service-bridge'&&a[0]===32)b=[32,4,56];
      slab(id,axis===2?[a,c,d,b]:[a,b,d,c],depth,'asphalt');
      if(!open?.(i,0))edge(a,c);
      if(!open?.(i,1))edge(b,d);
    }
  }
  road('west-grade',[[44,12,12,22],[49,8,12,22],[54,4,12,22],[62,4,12,22],
    [68,1,10,20],[73,-1.5,9.5,19.5],[78,-4,10,20],[83,-6,12,22],[88,-8,16,26]],
    2,null,(i,side)=>i===3&&side===1);
  deck('hairpin',16,88,30,98,-8,'asphalt');
  line(16,88,16,98,-8); line(16,98,30,98,-8); line(26,88,30,88,-8);
  line(30,88,30,90,-8);
  barrier(12.8,4,59,3.4,.7); crate(20.3,4,54.95,1.55,1.6,1.6);
  barrier(17,-8,95,4.3,.65);
  road('service-bridge',[[22,4,54,62],[26,4,51,60],[30,4,49,60],[32,4,48,60],
    [38,4,46,56],[45,4,45,56],[56,4,45,56],[62,4,45,56],[68,4,45,56]],
    0,.7,(i,side)=>side===0&&i===7);
  line(68,50,68,56,4);
  van(48,4,46.95); barrier(54.3,4,52,1.05,3.8); crate(37,4,54,2,1.55,1.7);
  barrier(28.2,4,50.6,.6,3.1);
  // A lower enclosed gallery and a climb outside the downstream parapet.
  deck('gallery',32,47,60,56,-2,'grate',.58);
  wall('gallery-back',32,47,60,47.4,-2,5.3);
  wall('gallery-end',32,47,32.45,56,-2,5.3);
  wall('gallery-outlet',59.6,47,60,51,-2,5.3);
  wall('gallery-outlet',59.6,54,60,56,-2,5.3);
  prop('pipe',46.5,-2,48.58,25,2.2,2.2);
  for(const [a,b] of [[32,44],[48,49],[53,60]])wall('gallery-sill',a,55.7,b,56,-2,1.18);
  for(const x of [32.5,38,43.6,48.2,53.2,59.5])wall('gallery-post',x,55.55,x+.34,56,-2,5.3);
  roof('bulkhead',48,55.55,53.6,56,1.2,2.1);
  deck('foot',44,56,46,60,-2,'grate',.5);
  line(44,60,46,60,-2);
  slope('inspection',32,56,44,60,4,-2,'grate',0);
  for(const z of [56,60])edge([32,4,z],[44,-2,z]);
  slope('tailrace-steps',46,62,56,90,-2,-8,'spray');
  deck('approach',46,56,56,62,-2,'spray',.6);
  line(46,60,46,62,-2); line(56,56,56,62,-2);
  for(const x of [46,56])edge([x,-2,62],[x,-8,90]);
  // A staggered pair of high concrete deflectors blocks the view from spawn.
  rim('spray-screen',[46,-3.5,69],[51.3,-3.5,69],2.55,.6,'wall',false);
  rim('spray-screen',[51,-6.5,83],[56,-6.5,83],2.35,.6,'wall',false);
  wall('approach-gate',46,89.55,49,90,-8,2.55);
  wall('approach-gate',53.5,89.55,56,90,-8,2.55);
  deck('apron',30,90,62,106,-8,'spray');
  wall('apron-west',30,90,46,90.4,-8,2.85);
  line(56,90,62,90,-8); line(62,90,62,106,-8);
  wall('apron-south',30,105.5,62,106,-8,2.8);
  line(30,98,30,106,-8);
  van(37,-8,91.95); van(56.5,-8,99.2);
  crate(33,-8,102); crate(59.4,-8,93); barrier(42,-8,93,1,3.7,1.45);

  // Two independent B thresholds. The lower one passes *under* the west
  // return stairs. Keep a full 2.1 m of clearance up to the south jamb.
  slope('lower-entry',60,51,68,54,-2,0,'grate',0,.52,false);
  for(const z of [51,54]) {
    rim('entry-side',[60,-2,z],[68,0,z],3.3,.25,'wall',false);
    const side=walls.at(-1);
    for(const p of side.top)p[1]=3.3;
  }
  deck('turbine-floor',68,34,96,62,0,'hall');
  wall('hall-nw',67.55,33.55,87,34,0,12);
  wall('hall-ne',92,33.55,96.45,34,0,12);
  roof('north-lintel',87,33.55,92,34,3.9,8.1);
  wall('hall-east',96,34,96.45,62,0,12);
  wall('hall-south',67.55,62,96.45,62.45,0,12);
  wall('hall-west',67.55,34,68,45,0,12);
  wall('hall-west',67.55,45,68,50,0,4);
  roof('high-lintel',67.55,45,68,50,7.6,4.4);
  wall('hall-jamb',67.55,50,68,51,0,12);
  roof('low-lintel',67.55,51,68,54,3.4,8.6);
  wall('hall-west',67.55,54,68,62,0,12);
  roof('hall-roof',67.4,33.4,96.6,62.6,12,.6);
  deck('catwalk',68,40,73,50,4,'grate',.34);
  line(68,40,73,40,4); line(73,40,73,50,4); line(68,50,69,50,4);
  slope('return-stairs',69,50,73,61,4,0,'grate',2,.26);
  for(const x of [69,73])edge([x,4,50],[x,4/11,60]);
  wall('stair-foot',69,54.12,73,59.9,0,.51);
  prop('turbine',78,0,44,5.5,4.2,5.5); prop('turbine',88,0,44,5.5,4.2,5.5);
  crate(92,0,51,2.4,1.5,1.8); crate(92,1.5,51,1.8,1.25,1.6);
  crate(76.4,0,56,2.4,1.5,1.8); crate(79,0,56,2.4,1.5,1.8);
  crate(83,0,37); crate(70.6,4,41.7);
  prop('console',90,0,59.55,5.25,1.72,1.05);
  prop('console',74,0,35.4,4.8,1.72,1.05);
  for(const x of [37,44,51,58,64])lamps.push([x,2.9,52]);
  for(const x of [76,84,92])for(const z of [38,48,57])lamps.push([x,7.48,z]);
  for(const z of [20,25,30,33])lamps.push([90,18.4-(z-18)*.875,z]);
  lamps.push([54.5,17.23,17.9],[89.5,3.7,34],[50.6,1.07,56],[68.3,7.4,47.5]);

  const spawns={OPS:[[54.5,14,14],[51,14,12],[58,14,12],[61,14,14],[64,14,12]],
    MRC:[[46,-8,97],[43,-8,99],[39,-8,96],[49,-8,100],[52,-8,97]]};
  const sites={A:volume([12,11.92,28],[24,13.85,40]),B:volume([76,-.08,42],[90,1.85,54])};
  const buyZones={OPS:[volume([46,13.92,6],[70,16.4,18])],MRC:[volume([30,-8.08,90],[62,-5.6,106])]};
  const hostages=[[35,-8,99],[37,-8,102],[53,-8,103],[59,-8,102]];
  const rescueGoal=[55,14,11],rescueZones=[volume([51,13.92,8],[61,16.4,15])];
  const zones=[
    ['spawn_spec_ops_control_station','North Crest Control Station',46,6,70,18,spawns.OPS[0]],
    ['spawn_mercs_tailrace_apron','Lower Tailrace Apron',30,90,62,106,spawns.MRC[0]],
    ['site_a_substation_yard','A · Substation',6,18,30,44,[18,12,33]],
    ['site_b_turbine_hall','B · Turbine Hall',68,34,96,62,[83,0,51]],
    ['west_abutment_road','West Abutment Road',9,44,30,98,[17,4,57]],
    ['north_dam_crest_road','Dam Crest',30,18,70,26,[52,14,22]],
    ['mid_spillway_service_bridge','Service Bridge',22,45,68,60,[50,4,50]],
    ['mid_penstock_gallery','Penstock Gallery',32,47,68,56,[50,-2,52]],
    ['east_cliff_maintenance_stairs','Cliff Tunnel',70,11,94,34,[90,7,26]],
    ['south_spillway_approach','Tailrace Steps',46,56,56,90,[51,-2,60]]
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {slabs,boxes,walls,rails,props,crates,lamps,roads,spawns,sites,buyZones,hostages,rescueZones,rescueGoal,zones};
}

// The same oriented faces supply the static render batches and collision.
export function eachFace({top,bottom},emit) {
  emit(top,[0,1,0],'top');
  emit([...bottom].reverse(),[0,-1,0],'bottom');
  for(let i=0;i<top.length;i++) {
    const j=(i+1)%top.length,a=bottom[i],b=bottom[j];
    emit([a,b,top[j],top[i]],[a[2]-b[2],0,b[0]-a[0]],'side');
  }
}

export function addCollision(physics,layout) {
  const metal=new Set(['steel','grate','dark','yellow']);
  const batches=new Map();
  function polygon(p,surface,noNav=false) {
    const key=(noNav?'cap/':'solid/')+surface;
    if(!batches.has(key))batches.set(key,[]);
    const buf=batches.get(key);
    for(let i=1;i+1<p.length;i++)buf.push(...p[0],...p[i],...p[i+1]);
  }
  for(const s of layout.slabs) {
    const surface=metal.has(s.material)?'metal':s.material==='wall'?'concrete':s.material;
    eachFace(s,(p,n,side)=>{
      polygon(p,surface,side==='top'&&s.kind!=='floor');
      // Cull buried floor samples inside broad solid obstacles. The bot
      // raster ignores ceilings exactly coincident with a support surface.
      if(side==='bottom'&&['wall','hull'].includes(s.kind))
        polygon(p.map(v=>lift(v,.04)),surface);
    });
  }
  for(const {min,max,surface,kind} of layout.boxes) {
    physics.addBox(min,max,{surface,tag:kind});
    // Keep cover sides in bot planning. A downward-facing cap suppresses
    // isolated graph nodes on top of props, as on Bastion.
    const [x,,z]=min,[X,Y,Z]=max;
    polygon(rectangle(x,z,X,Z,Y+.035).reverse(),surface);
  }
  for(const {a,b} of layout.rails) {
    // The curb and the actual rail catch shots. Player-only edge guards
    // above the rail prevent duck-jumps out of the arena into the tailrace.
    const diagonal=a[0]!==b[0]&&a[2]!==b[2];
    // Use a single guard on straight runs over solid ground. Only subdivide
    // around bends or above a crossing that needs an open underside.
    const overhead=a[0]===b[0]&&(a[0]===69||a[0]===73);
    const count=diagonal||overhead?Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.48):
      Math.max(1,Math.ceil(Math.abs(b[1]-a[1])/2));
    const at=t=>a.map((v,k)=>v+t*(b[k]-v));
    for(let i=0;i<count;i++){
      const p=at(i/count),q=at((i+1)/count);
      const lo=p.map((v,k)=>Math.min(v,q[k])-(k===1?-.35:.035));
      const hi=p.map((v,k)=>Math.max(v,q[k])+(k===1?2.8:.035));
      physics.addBox(lo,hi,{surface:'metal',tag:'spillway-guard',playerOnly:true,noNav:true});
    }
    polygon([lift(a,1.19),lift(b,1.19),lift(b,1.28),lift(a,1.28)],'metal');
  }
  for(const [a,b] of [[32,44],[53,60]]) {
    physics.addBox([a,-1,55.72],[b,.65,55.99],{playerOnly:true,noNav:true,tag:'gallery-guard'});
    for(const y of [-.58,-.25])polygon([[a,y,55.8],[b,y,55.8],[b,y+.046,55.8],[a,y+.046,55.8]],'metal');
  }
  for(const [key,vertices] of batches) {
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),
      key.split('/')[1],{noNav:key.startsWith('cap/'),sweepSlopes:key.startsWith('solid/')});
  }
  physics.build();
}
