import { buildBayouBanks } from './bayou-banks.js';

// Bayou uses world metres, with north toward -Z. The same deck outlines and
// elevations feed the renderer, collision, navigation and boardwalk rail builder.
function createBayouLayout() {
  const faces=[],boxes=[],pads=[],paths=[],buildings=[],props=[],crates=[],edges=[];
  const interpolate=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  function normal(a,b,c) {
    const [x,y,z]=b.map((n,i)=>n-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
    const cross=[y*w-z*v,z*u-x*w,x*v-y*u],length=Math.hypot(...cross);
    return cross.map(n=>n/length);
  }
  function face(id,kind,points,material) {
    const n=normal(...points.slice(0,3));
    faces.push({id,kind,points,material,normal:n});
  }
  function slab(id,outline,material,depth) {
    const top=normal(...outline.slice(0,3))[1]>0?outline:[...outline].reverse();
    const base=top.map(([x,y,z])=>[x,y-depth,z]);
    // A change of slope at a miter makes a twisted quad. Use the same
    // diagonal for its top and underside to keep the floors exactly parallel.
    const n=normal(...top.slice(0,3));
    const twisted=top.length===4&&Math.abs(n.reduce((s,v,k)=>s+v*(top[3][k]-top[0][k]),0))>.001;
    if(twisted) {
      for(const [index,indices] of [[0,[0,1,2]],[1,[0,2,3]]]) {
        face(id+'-'+index,'deck',indices.map(i=>top[i]),material);
        face(id+'-'+index+'-soffit','soffit',indices.map(i=>base[i]).reverse(),material);
      }
    } else {
      face(id,'deck',top,material);
      face(id+'-soffit','soffit',[...base].reverse(),material);
    }
    for(let i=0;i<top.length;i++) {
      const j=(i+1)%top.length;
      face(id+'-skirt-'+i,'skirt',[top[i],base[i],base[j],top[j]],material);
    }
    return top;
  }
  function pad(id,y,outline,material,depth=.26) {
    const points=outline.map(([x,z])=>[x,y,z]);
    pads.push({id,points:slab(id,points,material,depth),material});
  }
  function path(id,points,width,material,depth=.24) {
    const perps=points.slice(1).map(([x,,z],i)=>{
      const dx=x-points[i][0],dz=z-points[i][2],length=Math.hypot(dx,dz);
      return [-dz/length,dx/length];
    });
    // Miter each bend, giving the curved boardwalk a continuous sill and
    // floor even on the climbing sections. Its two sides share every seam.
    const sections=points.map(([x,y,z],i)=>{
      const a=perps[Math.max(0,i-1)],b=perps[Math.min(i,perps.length-1)];
      const scale=width/2/(1+a[0]*b[0]+a[1]*b[1]);
      const dx=(a[0]+b[0])*scale,dz=(a[1]+b[1])*scale;
      return [[x-dx,y,z-dz],[x+dx,y,z+dz]];
    });
    for(let j=1;j<sections.length;j++) {
      const [a,b]=sections[j-1],[c,d]=sections[j];
      slab(id+'-'+j,[a,b,d,c],material,depth);
    }
    paths.push({id,points,width,material});
  }
  function box(id,kind,min,max,material,extra={}) {
    boxes.push({id,kind,min,max,material,render:true,...extra});
  }
  function wall(id,x0,z0,x1,z1,y,h,material) {
    box(id,'wall',[x0,y,z0],[x1,y+h,z1],material,{wall:true});
    box(id+'-kickplate','trim',[x0-.022,y,z0-.022],[x1+.022,y+.35,z1+.022],
      'trim',{wallId:id,collide:false});
  }
  function building(id,x0,z0,x1,z1,y,eave,ridge,axis,material,sides) {
    buildings.push({id,x0,z0,x1,z1,y,eave,ridge,axis,material});
    const thick=.17;
    for(const [side,runs] of Object.entries(sides)) {
      for(const [i,[lo,hi]] of runs.entries()) {
        const along=side==='n'||side==='s',cross=side==='n'?z0:side==='s'?z1:side==='w'?x0:x1;
        const bounds=along?[lo,cross-thick/2,hi,cross+thick/2]:[cross-thick/2,lo,cross+thick/2,hi];
        wall(id+'-'+side+i,...bounds,y,eave-y,material);
      }
    }
    // Gable art and rafters sit above this ceiling; eaves always leave the
    // same height for weather shelter, capsule clearance and projectile rays.
    box(id+'-roof','roof',[x0,eave,z0],[x1,eave+.14,z1],'roof',{roof:true,render:false});
  }
  function prop(id,type,x,y,z,w,h,d,material) {
    props.push({id,type,position:[x,y,z],size:[w,h,d]});
    box(id,'cover',[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],material,{render:false});
    if(type==='crate')crates.push(volume([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]));
  }
  function volume(a,b) {
    const point=([x,y,z])=>({x,y,z});
    return {min:point(a),max:point(b)};
  }

  pad('mill-platform',3.5,[[6,17],[30,17],[30,33],[26,37],[6,37]],'timber',.36);
  pad('ranger-platform',2.8,[[37,6],[54,6],[55,9],[55,20],[52,22],[38,22],[37,19]],'wood');
  pad('compound-island',.5,[[71,13],[90,11.3],[96.8,15],[97,29],[91.4,35],[77.3,35],[71,30]],'mud',2.85);
  pad('airboat-island',0,[[36.3,84.7],[42,80.9],[57.5,80.7],[66.5,83],[68,89],[65,95.8],[52,97],[39,96.5],[35.5,92.4]],'mud',2.50);
  pad('north-berm',.5,[[59,21],[65,18.5],[71.8,21.2],[73.5,28.9],[68,32.2],[59.8,29]],'mud',2.8);
  pad('boathouse-platform',-1.2,[[75,65],[89,65],[89,76],[75,76]],'wood');
  pad('bridge-west-landing',2.55,[[34,40.4],[42,40.4],[42,47.65],[33.7,49]],'wood');
  pad('bridge-east-landing',2.55,[[59.8,39.5],[66.2,39.3],[66,47.3],[59.8,47.6]],'wood');
  pad('short-landing',2.8,[[31,21],[37,21],[37,27.5],[31,28.2]],'wood');
  pad('underpier',-.6,[[49,39],[55,39],[55,46.5],[49,46.5]],'wet');

  path('airboat-mooring-jetty',[[46.9,0,95.6],[46.9,0,97],[45,-.42,99.2]],2.3,'wood');
  const westPoints=[[40.8,0,84.2],[26,.12,78],[17,.4,69],[12,1.15,57],[10,1.8,46],[13,3.5,36.6]];
  path('cypress-bend',westPoints,4.25,'wood');
  path('sawmill-ramp',[[32.1,2.8,24.5],[29.6,3.5,24.5]],4,'wood');
  path('ranger-mill-catwalk',[[38.4,2.8,19.7],[33.8,2.8,22.5]],4,'wood');
  path('outpost-bridge',[[47.7,2.8,21.6],[47.8,2.65,30.5],[46.5,2.55,41.8]],3.8,'wood');
  path('ranger-berm-steps',[[53.7,2.8,14.5],[55.2,2.8,14.5],[59.2,2.3,11.2],[62.2,1.5,11.2],[65,.5,19.4],[64,.5,21.4]],4.2,'wood');
  path('berm-gate',[[68,.5,26.6],[73,.5,26.6]],4.4,'mud',2.8);
  path('bridge-berm',[[63.5,2.55,40.6],[65,2.55,37.5],[68,1.5,35.2],[66.2,.5,31.4],[66.2,.5,29.1]],4.4,'wood');
  path('short-gates',[[34,2.8,26.2],[33,2.8,32],[36.5,2.55,41.8]],4.0,'wood');
  path('covered-bridge',[[40.5,2.55,44],[61.3,2.55,44]],6.2,'wood',.32);
  path('airboat-canal',[[51.8,0,82.5],[52,-.6,74]],5.5,'mud',1.95);
  path('canal-walk',[[52,-.6,74],[52,-.6,59],[52,-.6,40.2]],4.2,'wet');
  path('underpass-foot',[[52,-.6,56.5],[59,-.6,56.5]],3.8,'wood');
  path('underpass-stairs',[[58.8,-.6,56.5],[58.8,-.6,54.6],[58.8,2.55,47.3],[58.8,2.55,45.3]],3.8,'wood');
  path('canal-east-link',[[52,-.6,62],[67,-.92,62],[80,-1.2,65.5]],3.5,'wood');
  path('airboat-east-dock',[[64,0,84.7],[74,-.4,80],[79,-1.2,74.3]],4.4,'wood');
  path('culvert-bed',[[82,-1.2,66.1],[82,-1.5,62.7],[82,-1.5,46],[81.5,-.82,39.8],[78.8,.5,33.9]],4.6,'tin');
  // A circular ribbed bore is built by the scene artist. The upright spring
  // walls and ceiling here define its usable internal clearance.
  const culvert={x:82,z0:44,z1:63,floor:-1.5,width:4.6,height:3.05};
  wall('culvert-west',79.52,44,79.74,63,-1.5,2.45,'tin');
  wall('culvert-east',84.26,44,84.48,63,-1.5,2.45,'tin');
  box('culvert-crown','roof',[79.55,1.55,44],[84.45,1.68,63],'tin',{render:false,roof:true});
  // Retaining piers flank the lower path and identify the two elevations.
  for(const [i,x] of [46.7,56.3].entries())
    box('bridge-abutment-'+i,'abutment',[x,-2.22,41.4],[x+1.25,2.23,46.5],'stone');
  building('covered-bridge',41,41,60,47,2.55,5.95,7.35,'x','timber',{});
  // The middle of the north face opens onto the outpost. South-facing timber
  // panels screen the opposing spawns while leaving the ends of the bridge open.
  wall('bridge-south-screen',42.2,46.83,56.8,47.05,2.55,3.4,'timber');
  wall('west-gate-leaf',40.8,40.95,41.04,42.12,2.55,2.64,'timber');
  wall('east-gate-leaf',59.82,45.75,60.05,47.1,2.55,2.64,'timber');
  building('sawmill',9,18,21,29,3.5,8,10.3,'x','timber',
    {n:[[9,21]],w:[[18,21],[23.4,29]],s:[[9,14],[17.9,21]],e:[[18,22],[26.5,29]]});
  building('mill-engine-room',21.2,18,29,26,3.5,6.8,8.1,'z','timber',
    {n:[[21.2,29]],e:[[18,22.6]],s:[[25.9,29]]});
  building('lumber-awning',9,30,20,35,3.5,6.6,7.55,'x','timber',{});
  function posts(id,xs,zs,y,eave,radius) {
    for(const x of xs)for(const z of zs)
      box(id+'-'+x+'-'+z,'post',[x-radius,y,z-radius],[x+radius,eave,z+radius],'timber');
  }
  posts('bridge-post',[42,59.65],[41.15,46.85],2.55,5.95,.13);
  posts('awning-post',[9.2,19.8],[30.18,34.8],3.5,6.6,.1);
  building('ranger-post',39,7,50,15,2.8,6.1,7.8,'x','timber',
    {n:[[39,50]],w:[[7,15]],s:[[39,42],[45,50]],e:[[7,10],[12.6,15]]});
  building('boathouse',76,66,88,75,-1.2,3,4.85,'z','timber',
    {w:[[66,68],[71.5,75]],e:[[66,75]],n:[[76,78.8],[85.2,88]],s:[[84.3,88]]});
  building('dock-west',39,87,46,94,0,3.1,4.8,'x','timber',
    {w:[[87,94]],s:[[39,46]],n:[[39,41],[44,46]],e:[[87,89],[92,94]]});
  building('dock-east',60,86,66,93,0,2.8,4.2,'z','tin',
    {e:[[86,93]],s:[[60,66]],w:[[86,88],[91,93]]});
  building('compound-office',73,14,80,21,.5,3.45,4.4,'x','tin',
    {n:[[73,80]],w:[[14,21]],s:[[73,76],[78.5,80]],e:[[14,18]]});
  building('compound-lockup',88,14,94,22,.5,3.3,4.35,'z','tin',
    {n:[[88,94]],e:[[14,22]],w:[[14,17.3],[20.5,22]],s:[[91,94]]});
  for(const [id,x,z,X,Z] of [
    ['north-west',72.5,13.5,82.3,13.68],['north-east',85.3,13.5,93.8,13.68],['east',94.65,15,94.83,30.4],
    ['west-1',72.1,14,72.28,24.1],['west-2',72.1,29.1,72.28,30.8],
    ['south-1',74,32.2,76.3,32.4],['south-2',82.4,32.2,91.5,32.4],
  ])wall('compound-perimeter-'+id,x,z,X,Z,.5,2.7,'tin');

  prop('mill-cut-stock','lumber',11.35,3.5,27.2,4.0,1.35,1.65,'timber');
  prop('mill-seasoning-stack','lumber',11.7,3.5,32.35,4.8,1.8,2.2,'timber');
  prop('mill-log-stack','lumber',24.0,3.5,30.8,5.2,1.6,2.2,'timber');
  prop('mill-engine-crate','crate',26.8,3.5,20.4,2.15,1.4,1.7,'wood');
  prop('mill-spares','barrel',8,3.5,21,.77,1.08,.77,'tin');
  prop('ranger-stores','crate',39.1,2.8,17.6,1.8,1.45,1.5,'wood');
  prop('ranger-fuel','barrel',51.4,2.8,9.2,.8,1.1,.8,'tin');
  prop('compound-freight','crate',88.8,.5,26.4,2.4,1.5,2,'wood');
  prop('compound-freight-upper','crate',89.2,2,26.4,1.45,1.2,1.35,'wood');
  prop('compound-receiving','crate',78.3,.5,28.5,2.1,1.45,1.9,'wood');
  prop('compound-gas','barrel',92.1,.5,24.5,.85,1.12,.85,'tin');
  prop('compound-oil','barrel',92.9,.5,25.2,.78,1.08,.78,'tin');
  prop('compound-bond','crate',80.9,.5,17.5,1.4,1.2,1.45,'wood');
  prop('dock-bait','crate',39.8,0,85.45,1.52,1.25,1.28,'wood');
  prop('dock-gas','barrel',65.5,0,85.1,.78,1.12,.78,'tin');
  prop('boat-repair','crate',86.7,-1.2,72.2,1.55,1.24,1.74,'wood');

  const n='spawn_mercs_outpost',s='spawn_spec_ops_airboat_dock',h1='hostage_1_sawmill',
    h2='hostage_2_smuggler_compound',w='west_cypress_boardwalk',r='sawmill_ramp_short',
    m='mid_covered_bridge',c='mid_canal_underpass',b='north_stilt_connector',e='east_boathouse_culvert';
  const anchors={},zones=[];
  function zone(id,name,min,max,minY,maxY,anchor) {
    anchors[id]=anchor;
    zones.push({id,name,min,max,minY,maxY,y0:minY,y1:maxY,anchor});
  }
  zone(n,'North Stilt Ranger Outpost',[37,6],[55,22],2.8,10,[46,2.8,18.3]);
  zone(s,'South Airboat Landing',[35.5,80.7],[68,97],0,5,[52,0,88]);
  zone(h1,'Elevated Stilt Sawmill',[6,16],[30,38],3.5,10.3,[16,3.5,26]);
  zone(h2,'Smuggler Compound',[71,11],[97,35],.5,5,[84,.5,22]);
  zone(w,'West Cypress Boardwalk',[7.5,38],[35,82],0,6,[12,1.15,57]);
  zone(r,'Sawmill Catwalk',[27,16],[41,38],2.55,7,[34,2.8,24.5]);
  zone(m,'Covered Plank Bridge',[33,39],[67,50],2.55,7.4,[50,2.55,44]);
  zone(c,'Lower Canal Walkway',[37,38],[63,84],-.6,2.1,[52,-.6,59]);
  zone(b,'North Mud Berm',[54,14],[74,34],.5,5,[64,.5,25.4]);
  zone(e,'East Boathouse and Culvert',[73,34],[90,83],-1.5,4.9,[82,-1.5,57.5]);
  const connections=[];
  const link=(from,to,...via)=>connections.push({from,to,via});
  link(n,r,[39,2.8,19.7]);link(r,h1,[31.8,2.8,24.5],[28.5,3.5,24.5],[22.5,3.5,24.6]);
  link(n,m,[47.7,2.8,21.6],[47.8,2.65,30.5],[46.5,2.55,43.1]);
  link(n,b,[53.7,2.8,14.5],[59.2,2.3,11.2],[62.2,1.5,11.2],[65,.5,19.4],[64,.5,21.4]);link(b,h2,[72.8,.5,26.6],[80,.5,24.5]);
  link(m,b,[63.5,2.55,44],[68,1.5,35.2],[66.2,.5,29.1]);
  link(m,r,[36.5,2.55,44],[33,2.8,32]);
  link(s,w,[41.5,0,84.5],...westPoints.slice(1,3));link(w,h1,...westPoints.slice(4),[16,3.5,33.5],[16,3.5,28.5]);
  link(s,c,[51.8,0,82.5],[52,-.6,74]);
  link(c,m,[52,-.6,56.5],[57.6,-.6,56.5],[59,2.55,45.3]);
  link(c,e,[52,-.6,62],[67,-.92,62],[80,-1.2,65.5],[82,-1.2,66.1]);
  link(s,e,[64,0,84.7],[74,-.4,80],[79,-1.2,74.3],[82,-1.2,66.1]);
  link(e,h2,[82,-1.5,46],[81.5,-.82,39.8],[78.8,.5,33.9],[79.8,.5,30]);

  // Keep rails on the actual outside edge. Split at overlapping landings and
  // path forks; the crossing 3.15 m below mid must retain its own rail runs.
  const decks=faces.filter(f=>f.kind==='deck');
  function contains(f,x,z,y) {
    const base=f.points[0],n=f.normal;
    if(Math.abs(y-base[1]+((x-base[0])*n[0]+(z-base[2])*n[2])/n[1])>.58)return false;
    return f.points.every((a,i)=>{
      const b=f.points[(i+1)%f.points.length];
      return (b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0])<.00001;
    });
  }
  for(const deck of decks)for(let i=0;i<deck.points.length;i++) {
    const a=deck.points[i],b=deck.points[(i+1)%deck.points.length];
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),count=Math.ceil(length/.24);
    const ox=-dz/length*.04,oz=dx/length*.04;
    let open=null;
    for(let j=0;j<=count;j++) {
      const [x,y,z]=interpolate(a,b,(j+.5)/count);
      const isEdge=j<count&&!decks.some(f=>f!==deck&&contains(f,x+ox,z+oz,y));
      if(isEdge&&open===null)open=j;
      if(!isEdge&&open!==null) {
        if((j-open)*length/count>.18)edges.push({id:deck.id,a:interpolate(a,b,open/count),b:interpolate(a,b,j/count),material:deck.material});
        open=null;
      }
    }
  }

  const spawns={OPS:[[48,0,88],[50,0,90],[52,0,88],[54,0,90],[56,0,88]],
    MRC:[[42.4,2.8,17.8],[44.2,2.8,16.6],[46,2.8,18.3],[48,2.8,16.9],[49.8,2.8,18.2]]};
  const fixtures=[
    ['landing-mooring-flare','flare',54.35,0,82.25],['landing-fire','campfire',58.6,0,92.7],['ranger-fire','campfire',51.8,2.8,19.9],
    ['mill-flare','flare',21.9,3.5,33.7],['compound-fire','campfire',91,.5,29.6],
    ['bridge-flare','flare',38.6,2.55,46.7],['east-flare','flare',85.8,-1.2,66.25],
    ['pier-flare','flare',54.1,-.6,40.15],['west-flare','flare',15.2,3.5,36.4],
  ].map(([id,type,x,y,z])=>({id,type,position:[x,y,z]}));
  const banks=buildBayouBanks(pads,paths);
  faces.push(...banks.faces);
  return {faces,boxes,paths,pads,edges,bankPlanting:banks.planting,buildings,culvert,props,crates,zones,anchors,connections,fixtures,spawns,
    hostages:[anchors[h1],anchors[h2],[18.2,3.5,24.8],[81.8,.5,21.3]],
    rescueGoal:anchors[s],rescueZones:[volume([44,-.2,85.5],[59.5,2.2,94])],
    buyZones:{OPS:[volume([36,-.2,81],[67,2.4,96])],MRC:[volume([37,2.65,6],[55,5.3,22])]},
    sites:{A:volume([13,3.34,22],[21,5.65,29.5]),B:volume([80,.34,19],[88,2.65,27])},
    siteGoals:{A:anchors[h1],B:anchors[h2]}};
}

function addBayouCollision(physics,layout) {
  const material={wood:'wood_planks',timber:'wood',mud:'mud',wet:'water',tin:'metal',stone:'stone',roof:'metal'};
  const groups=new Map();
  function triangles(surface,points,noNav=false) {
    const key=surface+'-'+noNav;
    if(!groups.has(key))groups.set(key,{surface,noNav,vertices:[]});
    const {vertices}=groups.get(key);
    for(let i=1;i+1<points.length;i++)vertices.push(...points[0],...points[i],...points[i+1]);
  }
  for(const face of layout.faces)triangles(material[face.material],face.points,face.noNav);
  for(const b of layout.boxes) {
    if(b.collide===false)continue;
    // Corrugated siding shares the native thin-sheet response. The cast
    // concrete abutments form hard cover under the timber superstructure.
    const surface=b.wall&&b.material==='tin'?'vent':b.kind==='abutment'?'concrete':material[b.material];
    const [x,,z]=b.min,[X,top,Z]=b.max;
    physics.addBox(b.min,b.max,{surface,tag:b.id});
    // Exclude isolated roof and crate tops from bot routes while they retain
    // real head and projectile collision in the shared native physics world.
    const y=top+.035;
    triangles(surface,[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]]);
  }
  for(const {a,b,id,material:m} of layout.edges) {
    if(m!=='wood'&&m!=='timber')continue;
    const ring=(p,h)=>[p[0],p[1]+h,p[2]];
    // The outside rail above the cypress bank rises 65 cm. Keep each
    // collision span's rise below the 13 cm beam thickness so the capsule's
    // horizontal slices cannot miss part of it. Keep the visible rail intact.
    const spans=id==='cypress-bend-4-0'?Math.ceil(Math.abs(b[1]-a[1])/.12):1;
    let from=a;
    for(let i=1;i<=spans;i++){
      const to=i===spans?b:a.map((v,j)=>v+(b[j]-v)*i/spans);
      triangles('wood', [ring(from,.84),ring(to,.84),ring(to,.97),ring(from,.97)]);
      from=to;
    }
  }
  for(const {surface,vertices,noNav} of groups.values())
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface,{noNav});
  physics.build();
  // Solo, remote movement prediction and the host all check the full hull.
  // A single point could save a rail or the lip of a boardwalk as safe ground.
  const down={x:0,y:-1,z:0},offsets=[[.34,0],[-.34,0],[0,.34],[0,-.34]];
  physics.waterRecovery={
    threshold:-2.8,
    safeAt({x,y,z}) {
      for(const [dx,dz] of offsets) {
        if(!physics.raycast({x:x+dx,y:y+.24,z:z+dz},down,.48))return false;
      }
      return true;
    },
  };
  return {crates:layout.crates};
}

export { addBayouCollision, createBayouLayout };
