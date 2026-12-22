
// Chasm uses world metres, Y up, +Z south. Floors, ramps and landmarks are
// shared with the renderer so the gaps in the bridge and roofs stay physical.
function createChasmLayout() {
  const boxes = [], ramps = [], landmarks = [], rails = [], crates = [], footprint = [], roofFaces = [];
  const point = ([x,y,z]) => ({x,y,z});
  const volume = (min,max) => ({min:point(min),max:point(max)});
  const base = -6;
  function box(id,min,max,material,options = {}) {
    const brush = {id,min,max,material,render:true,castShadow:true,...options};
    boxes.push(brush);
    return brush;
  }
  function floor(id,x0,z0,x1,z1,y,material,underside=base) {
    footprint.push([x0,z0,x1,z1,y]);
    return box(id,[x0,underside,z0],[x1,y,z1],material);
  }
  function ramp(id,x0,z0,x1,z1,axis,ya,yb,material,stairs=false) {
    // A closed sloping slab has a real underside. This keeps travellers below
    // suspended connectors clear, while a riser can be drawn on its upper face.
    const positions=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
    const height=(x,z)=>ya+(yb-ya)*(axis==='x'?(x-x0)/(x1-x0):(z-z0)/(z1-z0));
    const top=positions.map(([x,z])=>[x,height(x,z),z]);
    const hanging=id==='bridge-to-cloister'||id==='pillar-ramp';
    const bottom=top.map(([x,y,z])=>[x,hanging?y-.26:Math.min(ya,yb)-.12,z]);
    const polys=[{points:top,normal:[0,1,0]},{points:bottom,normal:[0,-1,0]}];
    const normals=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      polys.push({points:[top[i],top[j],bottom[j],bottom[i]],normal:normals[i]});
    }
    footprint.push([x0,z0,x1,z1,Math.max(ya,yb)]);
    ramps.push({id,min:[x0,Math.min(ya,yb),z0],max:[x1,Math.max(ya,yb),z1],axis,ya,yb,
      material,stairs,polys,render:true,castShadow:true});
  }
  function wall(id,min,max,material='stoneWall') { return box(id,min,max,material,{cap:true}); }
  function landmark(kind,id,position,size,material) {
    const [x,y,z]=position,[w,h,d]=size;
    landmarks.push({kind,id,position,size,material});
    const hull=(bottom,top,width,depth)=>box(id+'-hull-'+bottom,
      [x-width/2,y+bottom,z-depth/2],[x+width/2,y+top,z+depth/2],material,{render:false,cap:true});
    if(kind==='stupa') { hull(0,h*.17,w,d);hull(h*.17,h*.32,w*.84,d*.84);hull(h*.32,h*.56,w*.72,d*.72);hull(h*.56,h,w*.30,d*.30); }
    else if(kind==='boulder') { hull(0,h*.65,w*.92,d*.92);hull(h*.65,h,w*.65,d*.65); }
    else if(kind==='bell') { hull(0,h*.55,w,d);hull(h*.55,h,w*.72,d*.72); }
    else if(kind==='crate') {
      // The crate's wooden shell has a measurable board thickness for shots.
      const lo=[x-w/2,y,z-d/2],hi=[x+w/2,y+h,z+d/2],t=.12;
      for(const axis of [0,1,2])for(const end of [0,1]) {
        const a=lo.slice(),b=hi.slice(); if(end)a[axis]=hi[axis]-t;else b[axis]=lo[axis]+t;
        box(id+'-board-'+axis+end,a,b,material,{render:false,cap:axis===1 && end===1});
      }
      crates.push(volume(lo,hi));
    } else hull(0,h,w,d);
  }

  floor('north-yard',34,5,66,19,0,'snowStone');
  floor('south-yard',34,82,66,95,1.5,'snowStone');
  floor('west-rotation',16,8,34,14,0,'snowStone');
  ramp('west-terrace-rise',16,14,34,22,'z',0,2.4,'paving',true);
  floor('east-rotation',66,8,84,22,0,'snowStone');
  floor('stupa-court',8,22,34,48,0,'snowStone');
  floor('stupa-terrace',8,22,34,28,2.4,'paving');
  ramp('terrace-stairs',26.5,28,34,35,'z',2.4,0,'paving',true);
  floor('west-lane',10,48,26,62,0,'snowStone');
  ramp('west-alley-rise',10,62,26,80,'z',0,1.5,'snowStone');
  floor('west-alley-gate',10,80,26,85,1.5,'snowStone');
  floor('west-south-link',26,80,34,87,1.5,'snowStone');
  floor('gorge-ice',40,30,66,80,-4.5,'ice');
  // The channel turns to the east below the sanctuary and reaches the
  // exposed cliff. Its mouth sits beyond all three crossing routes.
  floor('outlet-pool',66,61,73,78,-4.5,'ice');
  floor('outlet-throat',73,63,80,77,-4.5,'ice');
  floor('outlet-lip',80,65,85,75,-4.5,'ice');
  ramp('south-ice-stairs',57,66,63,82,'z',-4.5,1.5,'snowIce',true);
  ramp('bridge-north-stairs',46,19,54,34,'z',0,3,'paving',true);
  floor('suspension-deck',47,34,53,74,3,'wood',2.73);
  ramp('bridge-south-stairs',46,74,54,82,'z',3,1.5,'paving',true);
  floor('cloister',34,32,42,64,1.5,'paving');
  ramp('cloister-to-court',29,37,35,42,'x',0,1.5,'paving',true);
  // The last metre of the west steps reaches the same raised slab while the
  // court-level passage follows the stairs, clear of the adjacent foundation.
  ramp('bridge-to-cloister',42,45,47,50,'x',1.5,3,'paving');
  floor('cloister-ice-landing',42,52,47,56,1.5,'paving',1.18);
  ramp('cloister-ice-steps',42,56,47,72,'z',1.5,-4.5,'paving',true);
  ramp('pillar-ramp',53,33,68,41,'x',3,0,'paving');
  floor('bell-sanctuary',68,22,94,52,0,'paving');
  // End the balcony at the north entry pier. Daylight and the sightline to
  // the jade nave run through the entire western entry bay at both levels.
  floor('bell-gallery',77.6,22,94,27,3,'wood',2.70);
  wall('gallery-end-pier',[77.60,0,26.15],[78.26,2.70,26.90]);
  wall('gallery-end-capital',[77.46,2.39,25.98],[78.41,2.70,27.06]);
  ramp('gallery-stairs',88,27,93,36,'z',3,0,'paving',true);
  ramp('glacial-ascent',66,52,82,60,'x',-4.5,0,'snowIce');
  floor('ascent-landing',82,50,87,60,0,'snowStone');

  // Walls on the outer silhouette also bound the in-game island. Merge grid
  // edges into long runs. Natural rock faces guard the edge of the lower ice.
  function grade(x,z) {
    let y=-Infinity;
    for(const [x0,z0,x1,z1,h] of footprint) if(x>=x0&&x<x1&&z>=z0&&z<z1)y=Math.max(y,h);
    return y;
  }
  for(const horizontal of [true,false])for(const side of [-1,1])for(let q=5;q<=95;q++) {
    let start=0,previous=-Infinity;
    for(let s=5;s<=96;s++) {
      const at=(offset)=>horizontal?grade(s+.5,q+offset):grade(q+offset,s+.5);
      const inside=at(-side*.5),outside=at(side*.5);
      const current=Number.isFinite(inside)&&!Number.isFinite(outside)?inside:-Infinity;
      if(current===previous)continue;
      if(Number.isFinite(previous)) {
        const c0=q+(side<0?-.36:0),c1=c0+.36;
        const frozen=previous<0;
        const ascent=horizontal&&q===60&&start>=66&&s<=87;
        const lip=!horizontal&&q===85&&start===65;
        const y=frozen?(lip?-3.25:-2.75):previous+2.48;
        const lo=horizontal?[start,base,c0]:[c0,base,start];
        const hi=horizontal?[s,y,c1]:[c1,y,s];
        if(ascent){
          for(let t=start;t<s;t+=2){
            const end=Math.min(s,t+2),grade=-4.5+4.5*Math.min(1,(end-66)/16);
            const bank=wall('ascent-bank-'+t,[t,base,c0],[end,grade+1.48,c1],'cliff');
            bank.bankSide={horizontal,side};
          }
        } else {
          const edge=wall('edge-'+Number(horizontal)+'-'+q+'-'+start,lo,hi,frozen?'cliff':'stoneWall');
          if(frozen)edge.bankSide={horizontal,side,lip};
        }
      }
      previous=current;start=s;
    }
  }
  wall('west-stair-cheek',[33.68,0,13.55],[34.25,3.14,21.85]);
  wall('north-screen',[44.4,0,15.7],[55.6,3.55,16.35]);
  // Separate the two southern flights with an abutment that frames both landings.
  wall('south-screen',[44.4,1.5,84.95],[55.6,4.55,85.6]);
  wall('south-stair-abutment',[54.2,1.5,82],[56.05,3.6,83.2]);
  wall('west-door-left',[10,0,47.35],[15.8,3.85,48.85]);
  wall('west-door-right',[20.2,0,47.35],[26,3.85,48.85]);
  wall('west-door-lintel',[15.8,3.25,47.35],[20.2,3.85,48.85],'cedar');
  // A continuous horseshoe of four snowy benches cups the sunken court.
  // The same sloped outline is triangulated for the mesher and capsule.
  const yardTerrace=[];
  for(let j=0;j<4;j++){
    const y=1.5+j*.34,top=y+.34;
    const front=(x,level)=>{
      const bend=Math.exp(-Math.pow((x-50)/8,2));
      return 87.25+5.75*bend+level*(1.3-.80*bend);
    };
    for(let x=34;x<66;x++){
      const a=front(x,j),b=front(x+1,j),backA=j===3?95:front(x,j+1),backB=j===3?95:front(x+1,j+1);
      yardTerrace.push({points:[[x,y,a],[x+1,y,b],[x+1,top,b],[x,top,a]],normal:[0,0,-1],material:'stone'});
      if(backA>a||backB>b)yardTerrace.push({points:[[x,top,a],[x+1,top,b],[x+1,top,backB],[x,top,backA]],normal:[0,1,0],material:'snow'});
    }
  }
  // Flanking masonry returns draw the distinct outlines of the two flights.
  for(const [prefix,left,right,z0,z1,ya,yb] of [
    ['deck',46,54,74,82,3,1.5],['ice',57,63,72,82,-2.25,1.5]]){
    for(let j=0;j<5;j++){
      const a=z0+(z1-z0)*j/5,b=z0+(z1-z0)*(j+1)/5;
      const y0=ya+(yb-ya)*j/5,y1=ya+(yb-ya)*(j+1)/5;
      for(const edge of [left,right-.39])wall('south-flight-'+prefix+'-'+edge+'-'+j,
        [edge,Math.min(y0,y1)-.20,a],[edge+.39,Math.max(y0,y1)+.48,b]);
    }
  }
  for(let j=0;j<8;j++){
    const x=53+j*1.875,y=3-j*.375;
    wall('pillar-ramp-cheek-'+j,[x,y-.58,32.98],[x+1.875,y+.45,33.48]);
  }
  landmark('doorLeaf','door-west-leaf',[15.9,0,49.1],[.24,3.2,2.1],'darkWood');
  landmark('doorLeaf','door-east-leaf',[20.1,0,47.3],[.24,3.2,2.1],'darkWood');
  wall('cloister-roof',[35.35,6.55,32],[42,6.88,64],'roof');
  // Deep masonry piers leave the court stair, bridge and ice landing open.
  for(const x of [35.92,41.45]){
    for(const z of [32.7,36,43.55,50.65,57.4,63.3])
      wall('cloister-post-'+x+'-'+z,[x-.52,1.5,z-.66],[x+.52,6.55,z+.66]);
    wall('cloister-arcade-beam-'+x,[x-.53,5.62,32],[x+.53,6.55,64]);
  }
  // The dark rear wall gives the shaded arcade depth while the west stair
  // enters through the bay at z=37..42.
  for(const [a,b] of [[32.15,36.85],[42.15,63.85]])
    wall('cloister-rear-'+a,[35.47,1.5,a],[35.87,6.55,b]);
  // Cut-stone gates frame the two approaches from the north yard.
  for(const [name,cx,z,baseY,clear] of [['west',25,21.55,2.4,6.7],['east',73.7,19.6,0,6.5]]){
    for(const dir of [-1,1]){
      const x=cx+dir*(clear/2+.63);
      wall('turn-'+name+'-jamb-'+dir,[x-.63,baseY-.25,z-.82],[x+.63,baseY+3.45,z+.82]);
      // Corbel stones bear on the jambs and progressively narrow the
      // opening. Their clear span and stepped soffit are fully physical.
      for(const [reach,bottom,top] of [[.34,2.38,2.78],[.83,2.78,3.13],[1.43,3.13,3.45]]){
        const jamb=cx+dir*clear/2,tip=jamb-dir*reach;
        wall('turn-'+name+'-haunch-'+dir+'-'+reach,[Math.min(tip,jamb),baseY+bottom,z-.82],
          [Math.max(tip,jamb),baseY+top,z+.82]);
      }
    }
    wall('turn-'+name+'-crown',[cx-clear/2-1.26,baseY+3.45,z-.82],
      [cx+clear/2+1.26,baseY+4.08,z+.82]);
  }

  landmark('stupa','jade-stupa',[19.5,0,36],[5.85,6.8,5.85],'jade');
  landmark('bell','bronze-bell',[85,.9,34],[2.6,2.8,2.6],'bronze');
  for(const [x,z] of [[48.3,45],[51.7,62]])landmark('pillar','deck-pillar-'+z,[x,3,z],[1.4,2.05,1.4],'jade');
  for(const [x,z] of [[49.8,45],[50.2,62],[50,72]])landmark('bridgePier','bridge-pier-'+z,[x,-4.5,z],[2.85,7.23,2.65],'stoneWall');
  for(const [x,z] of [[70,29],[78.2,29],[91.6,29],[70,46],[79.5,46],[91.6,46]])
    landmark('pillar','sanctuary-pillar-'+x+'-'+z,[x,0,z],[1.2,7.85,1.2],'jade');
  for(const [x,z,w,h,d] of [[43,34.5,3.8,2.7,4.1],[57.5,38,4.2,3.1,3.5],[63.5,46,3.8,3.3,4.4],
    [53.8,48.2,3.7,2.9,3.9],[54.2,56,3.4,2.6,3.3],[57.3,60.5,3.2,3.2,4],[42.4,75.6,3.4,2.4,3.2]])
    landmark('boulder','ice-boulder-'+x,[x,-4.5,z],[w,h,d],'cliff');
  // Covered lower bypass. The haunches step up to a clear central stone soffit.
  wall('underpass-west-pier',[55,-4.5,51],[56.15,-.45,56],'cliff');
  wall('underpass-east-pier',[64,-4.5,51],[65,-.45,56],'cliff');
  for(const [x0,x1,y] of [[56.15,57.15,-2.03],[57.15,58.25,-1.6],[58.25,61.8,-1.28],[61.8,63,-1.6],[63,64,-2.03]])
    wall('underpass-soffit-'+x0,[x0,y,51],[x1,-.45,56],'stoneWall');
  // A stone causeway follows the outer bank above the ice outlet. Stepped
  // masonry hulls follow the arch crown while the channel stays walkable.
  const outletArch={center:70,span:7.25,depth:3.2,skew:-.70,front:73,
    spring:-4.5,rise:4.65,crown:2.2};
  for(let z=60;z<80;z+=.5){
    const {center,span,depth,skew,front,spring,rise,crown}=outletArch;
    const mid=z+.25-center,reach=Math.min(1,Math.abs(mid)/span);
    const soffit=spring+rise*Math.sqrt(1-reach*reach);
    const x=front+mid*skew,grade=crown-.02*mid*mid;
    box('outlet-vault-'+z,[x-depth,soffit,z],[x,grade,z+.5],'cliff',{cap:true,render:false});
  }
  // In section the retaining bank has two snow ledges over recessed rock
  // courses. Its plan follows two tangent cubic curves into the sanctuary.
  const terraceKnots=[[66.1,-3.1,60.07],[71.1,-1.7,60.1],[80.1,1.82,65.4],[85.4,1.70,63.8],
    [90.7,1.58,62.2],[92.85,1.35,56.6],[92.7,1.36,52.08]];
  const ascentTerrace=[],toeSections=[];
  let prevTerrace;
  for(let i=0;i<=54;i++){
    const offset=i<=27?0:3,t=(i<=27?i:i-27)/27,u=1-t;
    const [a,b,c,d]=terraceKnots.slice(offset,offset+4);
    const [x,y,z]=a.map((v,j)=>u*u*u*v+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j]);
    const tangent=j=>u*u*(b[j]-a[j])+2*u*t*(c[j]-b[j])+t*t*(d[j]-c[j]);
    const dx=tangent(0),dz=tangent(2),len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    const flare=Math.min(1,.34+i*.15,.42+(54-i)*.15);
    const edge=(width,height)=>[x+width*nx,y+height,z+width*nz];
    const backX=Math.min(x,87),backZ=Math.min(z,60.04);
    const support=-4.5+4.5*Math.min(1,Math.max(0,(backX-66)/16))+1.5;
    const section=[[backX,support,backZ],edge(.18,.045),edge(.23,-.16),edge(.04,-1.14),
      edge(2.10*flare+.26,-1.13),edge(2.10*flare+.32,-1.36),edge(2.10*flare+.56,-2.35),
      edge(3.72*flare+.68,-2.27),edge(3.72*flare+.85,-2.49),edge(3.72*flare+1.1,-6.65)];
    toeSections.push(section[9]);
    if(prevTerrace)for(let k=1;k<section.length;k++){
      const cap=k===1||k===4||k===7;
      ascentTerrace.push({points:[prevTerrace[k-1],section[k-1],section[k],prevTerrace[k]],
        normal:cap?[0,1,0]:[nx,0,nz],finish:cap?'snow':k===3||k===6||k===9?'cliffRock':'ashlar',
        shade:cap?.97:.79+.06*Math.cos(i*.84)});
    }
    prevTerrace=section;
  }
  // Mark the solid portion between the ice boundary and the buried foot of
  // the masonry, so bots route around the same rock face as the player.
  for(let x=66;x<85;x+=.75){
    const edgeZ=x<73?61:x<80?63:65,center=x+.375;
    const j=toeSections.findIndex(p=>p[0]>=center);
    if(j<1)continue;
    const a=toeSections[j-1],b=toeSections[j],f=(center-a[0])/(b[0]-a[0]);
    const outer=a[2]+f*(b[2]-a[2])-.18;
    if(outer>edgeZ+.05)box('terrace-toe-'+x,[x,-6,edgeZ],[Math.min(85,x+.75),-3.55,outer],
      'cliff',{cap:true,render:false});
  }
  for(const [x,z,w,h,d] of [[42.4,30.5,6.4,2.8,4.3],[49,31.4,6.1,3.4,3.8],
    [54.8,31.6,5.3,2.7,4.8],[62.6,30.6,8,3.4,4.6],[65.2,33.6,3.1,2.4,4.6],
    [71.4,62,4.2,4.5,4.7],[71.5,77,4.1,4.4,3.8],[82.6,66,2.9,1.9,2.8]])
    landmark('boulder','channel-rock-'+z+'-'+x,[x,-4.5,z],[w,h,d],'cliff');
  for(const [x,y,z,w,h,d] of [[51.7,3,52.5,1.45,1.25,1.65],[48.2,3,67,1.5,1.25,1.45],
    [10,0,39,1.7,1.4,1.8],[29.5,0,46.2,2,1.4,1.8],[12.2,0,50.1,1.7,1.55,1.6],[14,0,49.8,1.3,1.05,1.4],
    [37.2,0,6.9,1.7,1.45,1.8],[64.5,1.5,85.6,1.4,1.2,1.5],[76,0,40.5,2.1,1.7,2.1],[90,0,42,1.8,1.5,2.1]])
    landmark('crate','crate-'+x,[x,y,z],[w,h,d],'wood');
  // The great hall lost most of its southern bays. Remaining slate and
  // split timbers use the same pitched polygons for rendering and hits.
  const ridgeHeight=x=>8.16+5.6*(1-Math.abs(x-81)/13);
  function roofPart(x0,x1,z0,z1,material,lift=0){
    const height=x=>ridgeHeight(x)+lift;
    for(const [a,b] of [[x0,Math.min(x1,81)],[Math.max(81,x0),x1]])if(b>a){
      roofFaces.push({material,normal:[0,1,0],points:[
        [a,height(a),z0],[a,height(a),z1],[b,height(b),z1],[b,height(b),z0]]});
    }
  }
  // Break the slate into contiguous courses with ragged southern ends.
  for(let i=0;i<26;i++){
    const x=68+i;
    const eave=Math.abs(x+.5-81)/13;
    const outer=x<74||x>=86;
    const end=outer?34+6*eave+1.45*Math.sin(i*1.41):27+1.8*Math.cos(i*1.23);
    roofPart(x,x+1,21.8,end,'slate');
  }
  const timbers=[[29.6,68,81],[29.6,81,94],[32.6,68,73.1],[32.6,88.1,94],
    [35,68,73.4],[35,86.85,94],[38,68,72.6],[38,86.3,94],
    [41.3,68,71.8],[41.3,90.9,94],[45,68,74.2],[45,86.1,94],
    [48.6,68,70.7],[48.6,90.5,94]];
  for(const [z,a,b] of timbers)roofPart(a,b,z-.14,z+.14,'rafter',.11);
  // A snapped rafter hangs low beside the bell, still anchored at the eave.
  roofFaces.push({material:'rafter',normal:[0,1,0],points:[
    [86.35,9.42,37.82],[86.35,9.42,38.18],[94,8.16,38.18],[94,8.16,37.82]]});
  for(const [a,b] of [[68,81],[81,94]])
    roofFaces.push({material:'gable',normal:[0,0,1],points:[
      [a,7.84,22.37],[b,7.84,22.37],[b,ridgeHeight(b)-.12,22.37],[a,ridgeHeight(a)-.12,22.37]]});
  for(const part of roofFaces){
    const thickness=part.material==='slate'?.17:.26;
    const gable=part.material==='gable',p=part.points;
    const q=p.map(([x,y,z])=>gable?[x,y,z-.33]:[x,y-thickness,z]);
    part.sides=[{points:q.slice().reverse(),normal:gable?[0,0,-1]:[0,-1,0]}];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      part.sides.push({points:[p[i],q[i],q[j],p[j]],normal:gable?
        [p[j][1]-p[i][1],p[i][0]-p[j][0],0]:[p[i][2]-p[j][2],0,p[j][0]-p[i][0]]});
    }
  }
  for(const [z,a,b] of [[26,68,94],[35,68,73.6],[35,86.5,94],[45,78.65,81.2]])
    wall('sanctuary-tie-'+z+'-'+a,[a,7.6,z-.17],[b,7.96,z+.17],'cedar');
  // Two longitudinal plates carry the surviving cross-ties on the jade
  // column rows. The southern ends stop at the last intact frame.
  for(const x of [70,91.6])
    wall('sanctuary-plate-'+x,[x-.20,7.84,22],[x+.20,8.16,47.2],'cedar');
  // The rear gallery sits inside a ruined masonry shell. Keep walk-through
  // ground arches facing the north rotation and clerestory cuts on the east.
  wall('sanctuary-north-header',[68,6.0,21.95],[94,7.85,22.5]);
  for(const [x0,x1] of [[68,70],[77.6,78.65],[83.8,85],[91,94]])
    wall('sanctuary-north-archpost-'+x0,[x0,0,21.95],[x1,6.0,22.5]);
  wall('sanctuary-east-sill',[93.72,0,22],[94.08,3.6,52]);
  wall('sanctuary-east-header',[93.72,6.35,22],[94.08,7.85,39.2]);
  for(const [z0,z1,h] of [[22,26,6.35],[28.2,32.8,6.35],[35.4,39.2,6.35],[39.2,41,5.7],[43,45,4.5]])
    wall('sanctuary-east-pier-'+z0,[93.72,3.6,z0],[94.08,h,z1]);
  // The bell's yoke cantilevers below the eaves so the opening above it is clear.
  wall('bell-hanger',[84.82,3.68,33.82],[85.18,5.8,34.18],'bronze');
  wall('bell-yoke',[84.6,5.8,33.82],[87.55,6.06,34.18],'cedar');
  wall('bell-yoke-support',[87.25,6.06,33.82],[87.55,7.85,34.18],'cedar');
  for(const [x,spans] of [[47,[[34,44.5],[50.5,74]]],[53,[[41.5,74]]]])for(const [z0,z1] of spans) {
    const a=[x,3,z0],b=[x,3,z1];rails.push({a,b});
    // Posts and the short top rail leave views, projectiles and hand gaps open.
    box('bridge-handrail-'+x+'-'+z0,[x-.045,3.88,z0],[x+.045,3.99,z1],'cedar',{render:false,cap:true});
    for(let i=0,n=Math.ceil((z1-z0)/2.6);i<=n;i++) {
      const z=z0+(z1-z0)*i/n;
      box('bridge-baluster-'+x+'-'+z,[x-.06,3,z-.06],[x+.06,4.03,z+.06],'cedar',{render:false,cap:true});
    }
  }

  const anchors={spawn_ct:[50,0,10],spawn_t:[50,1.5,91],site_a_stupa:[25,0,34],site_a_terrace:[28,2.4,25],
    west_approach_doors:[18,0,53],mid_cloister:[38,1.5,47.5],mid_bridge:[50,3,54],mid_frozen_gorge:[53,-4.5,58],
    b_pillar_ramp:[60.5,1.5,38],b_glacial_ascent:[74,-2.25,55],site_b_sanctuary:[81,0,38],
    site_b_gallery:[80,3,24],ct_rot_west:[25,0,12],ct_rot_east:[73,0,15]};
  const chokes={double_doors_a:[18,0,48.2],bridge_center_mid:anchors.mid_bridge,
    cloister_exit_a:[29.4,.1,39.5],gorge_to_b_ascent:[65.85,-4.5,55.5]};
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via});}
  link('spawn_t','west_approach_doors',[30,1.5,83],[18,1.5,80]);
  link('spawn_t','mid_bridge',[56.8,1.5,83],[50,3,73.5]);
  link('spawn_t','mid_frozen_gorge',[60,1.5,82.3],[60,-4.5,65]);
  link('west_approach_doors','site_a_stupa',chokes.double_doors_a);
  link('mid_bridge','mid_cloister',[50,3,48],[45,2.4,48]);
  link('mid_cloister','site_a_stupa',[38,1.5,39.5],chokes.cloister_exit_a);
  link('mid_frozen_gorge','mid_cloister',[44.5,-4.5,72.4],[44.5,1.5,55.5]);
  link('mid_bridge','b_pillar_ramp',[52.6,3,38]);
  link('b_pillar_ramp','site_b_sanctuary',[68,0,38]);
  link('mid_frozen_gorge','b_glacial_ascent',[60,-4.5,56.5],chokes.gorge_to_b_ascent);
  link('b_glacial_ascent','site_b_sanctuary',[83.5,0,55],[83.5,0,51]);
  link('site_b_sanctuary','site_b_gallery',[90,0,36.5],[90,3,26.5]);
  link('spawn_ct','mid_bridge',[56.8,0,17.7],[50,3,34.5]);
  link('spawn_ct','ct_rot_west',[34,0,11]);
  link('ct_rot_west','site_a_terrace',[25,2.4,22]);
  link('site_a_terrace','site_a_stupa',[31,2.4,27.5],[31,0,35.4]);
  link('spawn_ct','ct_rot_east',[66,0,11]);
  link('ct_rot_east','site_b_sanctuary',[74,0,23]);
  const spawns={OPS:[[43,0,12.3],[46,0,13.2],[50,0,10],[54,0,13.2],[56.4,0,14.55]],
    MRC:[[46,1.5,91],[48,1.5,89],[50,1.5,92],[52,1.5,89],[54,1.5,91]]};
  const sites={A:volume([12,-.1,28],[28,2.2,42]),B:volume([74,-.1,30],[88,2.2,44])};
  const buyZones={OPS:[volume([34,-.1,5],[66,2.4,18])],MRC:[volume([34,1.4,82],[66,3.9,95])]};
  const zones = [
    ['spawn_ct', 'North Monastery Yard', 34,5,66,18],
    ['spawn_t', 'South Gate Courtyard', 34,82,66,95],
    ['site_a_stupa', 'Stupa Courtyard', 8,22,34,48],
    ['site_a_terrace', 'A North Terrace', 8,22,34,28],
    ['west_approach_doors', 'Masonry Alley', 10,48,26,84],
    ['mid_cloister', 'Covered Cloister', 34,32,42,64],
    ['mid_bridge', 'Suspension Bridge', 44,34,56,74],
    ['mid_frozen_gorge', 'Frozen Chasm', 40,30,66,78],
    ['b_pillar_ramp', 'Pillar Ramp', 53,33,68,41],
    ['b_glacial_ascent', 'Glacial Ascent', 66,52,82,60],
    ['site_b_sanctuary', 'Bell Sanctuary', 68,22,94,52],
    ['site_b_gallery', 'Sanctuary Gallery', 68,22,94,27],
    ['ct_rot_west', 'Northwest Cloister', 16,8,34,22],
    ['ct_rot_east', 'Temple Arch', 66,8,84,22],
  ].map(([id,name,x0,z0,x1,z1]) => ({id,name,min:[x0,z0],max:[x1,z1],anchor:anchors[id]}));
  const cloisterLanterns=[36.4,47.5,59.4].map(z=>[37.6,4.72,z]);
  return {boxes,ramps,roofFaces,outletArch,ascentTerrace,yardTerrace,cloisterLanterns,landmarks,rails,crates,anchors,chokes,connections,spawns,sites,buyZones,zones};
}

function addChasmCollision(physics,layout) {
  const surfaces={snowStone:'snow',paving:'stone',stoneWall:'stone',cliff:'stone',ice:'ice',snowIce:'ice',
    cedar:'wood',wood:'wood',jade:'stone',roof:'stone',darkWood:'wood',bronze:'metal',snow:'snow'};
  const triangles = new Map();
  function surfaceFaces(surface,faces) {
    if(!triangles.has(surface))triangles.set(surface,[]);
    const vertices=triangles.get(surface);
    for(const {points,normal} of faces)for(let i=1;i+1<points.length;i++) {
      const [a,b,c]=[points[0],points[i],points[i+1]];
      const ab=b.map((n,k)=>n-a[k]),ac=c.map((n,k)=>n-a[k]);
      const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
      const outward=n.reduce((sum,v,k)=>sum+v*normal[k],0)>=0;
      vertices.push(...a,...(outward?b:c),...(outward?c:b));
    }
  }
  for(const {id,min,max,material,cap} of layout.boxes) {
    const surface=surfaces[material];
    physics.addBox(min,max,{surface,tag:id});
    // The graph must retain the sides as obstacles but skip unreachable ledges.
    if(cap) {
      const [x0,,z0]=min,[x1,y1,z1]=max,y=y1+.035;
      surfaceFaces(surface,[{normal:[0,-1,0],points:[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]]}]);
    }
  }
  for(const slab of layout.ramps)surfaceFaces(surfaces[slab.material],slab.polys);
  for(const f of layout.yardTerrace){
    surfaceFaces(f.material,[f]);
    if(f.normal[1]>0)surfaceFaces('stone',[{normal:[0,-1,0],
      points:f.points.map(([x,y,z])=>[x,y-.07,z])}]);
  }
  for(const [surface,vertices] of triangles)physics.addTriangles(Float32Array.from(vertices),
    Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  // The pitched roof is physically solid but inaccessible from the playable
  // terraces. The same collision API as non-navigable brush models retains
  // accurate projectile hits without baking a disconnected rooftop graph.
  for(const [material,surface] of [['slate','stone'],['rafter','wood'],['gable','stone']]){
    const vertices=layout.roofFaces.filter(f=>f.material===material).flatMap(f=>[f,...f.sides])
      .flatMap(({points:p})=>[p[0],p[1],p[2],p[0],p[2],p[3]]).flat();
    physics.addMovingTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  }
  // Sculpted retaining shelves are inaccessible from the upper landing.
  // Their exact faces still catch bullets and the moving player capsule.
  const terrace=layout.ascentTerrace.flatMap(({points:p})=>[p[0],p[2],p[1],p[0],p[3],p[2]]).flat();
  physics.addMovingTriangles(Float32Array.from(terrace),Uint32Array.from({length:terrace.length/3},(_,i)=>i),'stone');
  physics.build();
  return {crates:layout.crates};
}

export { addChasmCollision, createChasmLayout };
