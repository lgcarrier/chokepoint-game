import { switchbackSewerProfile } from '../official/switchback/switchback-manor.js';
import { switchbackNormal } from '../official/switchback/switchback-layout.js';
import { createChasmMesher } from './chasm-art.js';

// The survey is in metres, +Z downhill. The same road stations, bridges and
// tunnel rings drive the visible mesh, collision and route witnesses.
function buildSwitchbackLandscape(writer) {
  const {box,face}=writer;
  const anchors={},connections=[],surveys=[],rails=[],trees=[],boulders=[],cars=[],catalogue=[],lamps=[];
  const trimHeight=.35, floorFaces=[];
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const blend=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t);};
  const mixPoint=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const up=[0,1,0],down=[0,-1,0];
  const atHeight=(p,dy)=>[p[0],p[1]+dy,p[2]];
  function ground(id,points,material,surface) {
    const acoustic=surface||{soil:'dirt_pine',asphalt:'asphalt',stone:'stone',wood:'wood',rock:'stone',gravel:'gravel'}[material]||'concrete';
    for(let i=1;i<points.length-1;i++)floorFaces.push({id:id+'-'+i,points:[points[0],points[i],points[i+1]],material,surface:acoustic});

  }
  const detail=(id,points,material,normal=up,shade=1)=>face(id,points,material,{normal,shade,collide:false});
  const solid=(id,points,material,normal,noNav=false)=>face(id,points,material,{normal,collide:true,noNav});
  const distanceXZ=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  const base='spawn_spec_ops_base',lower='switchback_road_lower',upper='switchback_road_upper';
  const forest='forest_trail_west',gardens='terraced_gardens_west',ridge='upper_pine_ridge';
  const cave='mountain_cave_east',sewer='sewer_conduit_east';
  const link=(from,to,...via)=>connections.push({from,to,via});

  // The fixed x/z alignment at the lip of each door is shared with the manor.
  const front=[52,8,34],garage=[73,8,34],veranda=[28,8,25],gardenWindow=[40.5,8,34];
  const terrace=[28,8.5,10],roof=[34,14.8,18],boiler=[76,4.5,27];
  anchors[base]=[50,0,89];
  anchors[upper]=[49,8,39];
  anchors[gardens]=[22,8,31];
  anchors[ridge]=[21,13.5,14];
  const roadGrade=z=>8*clamp((84-z)/43);
  const roadPoint=(x,z)=>[x,roadGrade(z),z];
  const road=[[48,0,86],roadPoint(49,82.7),roadPoint(54,82)];
  function bend(cx,cz,r,direction) {
    for(let j=0;j<=12;j++) {
      const a=Math.PI*j/12;
      road.push(roadPoint(cx+direction*r*Math.sin(a),cz+r*Math.cos(a)));
    }
  }
  bend(65,77,5,1);
  bend(36,66,5.5,-1);
  bend(63,55.5,5,1);
  bend(40,44.8,5.3,-1);
  road.push(roadPoint(47,39.5),anchors[upper]);
  anchors[lower]=road[22]; // Western toe of the hillside stair.
  const trail=[[28,0,88],[24,.55,83],[17,1.25,79],[14,1.8,74],[17,2.35,69],
    [22,3.05,65],[21,3.45,61],[15,4.05,57],[13,4.55,53],[16,5.15,48],[21,5.78,45],[22,6.5,42]];
  anchors[forest]=trail[5];
  const gardenSteps=[trail.at(-1),[22,7.25,38],[22,8,34],anchors[gardens]];
  const ridgeTrail=[anchors[gardens],[17,8.85,30],[13,10.4,26],[13,11.2,22],[14.4,12.05,18.4],[16.2,12.8,16.05],[18.7,13.5,14.55],anchors[ridge]];
  const bridgeWay=[anchors[ridge],[24,13.65,17],[28,14.1,18],[31.5,14.55,18],roof];
  const ridgeDown=[anchors[ridge],[20.2,13.05,9.85],[19.8,12.5,6],[22.7,11.65,4],[25.8,10.5,4.8],[27,9.45,7.3],terrace];
  const sideMouth=[77.5,2.63,66],caveSide=[84,2.63,66];
  const vault=[[84,.55,81],[85.5,1.2,76],[85,1.9,71],caveSide,[85,3.48,59],[83.5,4.5,52]];
  anchors[cave]=vault[2];
  anchors[sewer]=[83.5,4.5,42];
  const sewerWay=[vault.at(-1),anchors[sewer],[83.5,4.5,30],[83.5,4.5,27],[79,4.5,27],boiler];

  function stations(points) {
    return points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
      return {p,n:[-(b[2]-a[2])/length,(b[0]-a[0])/length]};
    });
  }
  const offset=(s,width,dy=0)=>{
    const z=s.p[2]+s.n[1]*width;
    return [s.p[0]+s.n[0]*width,(s.road?roadGrade(z):s.p[1])+dy,z];
  };
  function ribbon(id,points,width,material,{stairs=false}={}) {
    const ring=stations(points),half=width/2;
    if(id==='ascent-road')for(const s of ring)s.road=true;
    if(id==='road-forest-stair')for(const s of ring.slice(0,2))s.road=true;
    if(id==='road-cave')ring[0].road=true;
    surveys.push({id,points,half});
    for(let j=1;j<ring.length;j++) {
      const a=ring[j-1],b=ring[j],key=id+'-'+j;
      const corners=[offset(a,-half),offset(a,half),offset(b,half),offset(b,-half)];
      // Split noncoplanar quads along a consistent diagonal for the solver.
      ground(key+'a',[corners[0],corners[1],corners[2]],material);
      ground(key+'b',[corners[0],corners[2],corners[3]],material);
      if(stairs) {
        const n=Math.max(1,Math.round(Math.abs(b.p[1]-a.p[1])/.16));
        for(let k=0;k<n;k++) {
          const t=(k+.5)/n,span=.075/Math.max(.1,distanceXZ(a.p,b.p)),t2=Math.min(1,t+span);
          const strip=[mixPoint(corners[0],corners[3],t),mixPoint(corners[1],corners[2],t),
            mixPoint(corners[1],corners[2],t2),mixPoint(corners[0],corners[3],t2)];
          detail(key+'-nosing-'+k,strip.map(p=>atHeight(p,.014)),'marble');
        }
      }

    }
    return ring;
  }
  const roadStations=ribbon('ascent-road',road,6.65,'asphalt');
  const connectorPoint=road[9];
  // A second rock portal, clearly separate from the main mouth at the turnout.
  const caveShortcut=[connectorPoint,[74.1,1.95,72.2],[75.8,2.29,68.1],sideMouth,caveSide];
  const forestShortcut=[anchors[lower],[27.3,roadGrade(66.2),66.2],anchors[forest]];
  const paths=[['turnout-trail',[anchors[base],[35,0,89],...trail.slice(0,2)],5.1,'gravel'],
    ['pine-trail',trail,4.1,'soil'],['road-forest-stair',forestShortcut,3.3,'stone',true],
    ['turnout-cave',[anchors[base],[66,0,89],[75,.15,87],[81,.3,84],vault[0]],5.4,'gravel'],
    ['road-cave',caveShortcut,3.7,'gravel'],['garden-steps',gardenSteps,4.4,'stone',true],
    ['ridge-ascent',ridgeTrail,3.65,'soil'],['ridge-return',ridgeDown,3.45,'stone',true],
    ['ridge-bridge',bridgeWay,3.6,'wood'],['veranda-walk',[anchors[gardens],[23,8,25],veranda],4.15,'gravel'],
    ['garden-promenade',[anchors[gardens],[25,8,36],[34,8,36],[40.5,8,35.45],gardenWindow],4.2,'gravel']];
  // The side nearer the lodge meets the high section of asphalt before the last turn.
  const gardenApproach=road[45];
  const courtGarden=[anchors[upper],[44,8,35.45],[34,8,35.45],[25,8,36],anchors[gardens]];
  paths.push(['court-garden',courtGarden,4.25,'gravel']);
  for(const [id,points,w,mat,stairs] of paths)
    ribbon(id,points,w,mat,{stairs});

  // Solid deck centreline between the two halves of the trail; a sunken rock
  // gully below it makes the transition from dirt to planks visible at eye level.
  const bridgeA=trail[7],bridgeB=trail[8];
  const bridgeSurvey=stations([atHeight(bridgeA,.035),atHeight(bridgeB,.035)]);
  ribbon('pine-footbridge',bridgeSurvey.map(s=>s.p),3.9,'wood');
  for(const [name,s,width] of [['pine-footbridge',bridgeSurvey,1.88],['ridge-footbridge',stations(bridgeWay.slice(1)),1.68]])
    for(const side of [-1,1])for(let i=1;i<s.length;i++){
      const a=offset(s[i-1],width*side),b=offset(s[i],width*side);
      rails.push({a,b,wood:true});
      face(name+'-guard-'+side+i,[a,b,atHeight(b,.92),atHeight(a,.92)],'wood',
        {normal:[s[i].n[0]*side,0,s[i].n[1]*side],render:false,collide:true});
    }
  // Mark the asphalt at the edge and place galvanised rails along the exposed
  // bends. Entry gaps are cut from the same station list as the navigation.
  // Three short stone flights link the stacked carriageways. They meet the
  // asphalt flush at each end and let pedestrians and escorts climb directly.
  const crossingX=z=>44.0+(z-40)*.125;
  for(const [i,near,far] of [[0,81,72.1],[1,71.3,60.8],[2,60.25,50.7],[3,50,39.6]]){
    const profile=[];
    for(let k=0;k<=24;k++){
      const z=mix(near,far,k/24),x=crossingX(z);
      if(nearestSurvey({points:road,half:3.325},x,z).d<-.45)continue;
      profile.push([x,roadGrade(z)+.012,z]);
    }
    if(profile.length>1)ribbon('pedestrian-flight-'+i,profile,2.9,'stone',{stairs:true});
  }
  const roadJoins=[anchors[lower],connectorPoint,gardenApproach,road[0],road.at(-1)];
  for(let j=1;j<roadStations.length;j++){
    const a=roadStations[j-1],b=roadStations[j];
    for(const side of [-1,1]){
      detail('road-line-'+j+'-'+side,[offset(a,2.94*side,.017),offset(a,3.06*side,.017),offset(b,3.06*side,.017),offset(b,2.94*side,.017)],'paint');
      const start=offset(a,3.23*side),end=offset(b,3.23*side);
      if(roadJoins.some(p=>distanceXZ(p,mixPoint(a.p,b.p,.5))<4.55)||j===1||j>=50)continue;
      // Straight runs are longer than a branch entrance; carve only the
      // overlapping interval instead of accidentally gating an entire branch.
      const count=Math.max(1,Math.ceil(distanceXZ(start,end)/3.4));
      for(let k=0;k<count;k++){
        const l=mixPoint(start,end,k/count),r=mixPoint(start,end,(k+1)/count);
        const midpoint=mixPoint(l,r,.5);
        if(roadJoins.some(p=>distanceXZ(p,midpoint)<4.9)||Math.abs(midpoint[0]-crossingX(midpoint[2]))<3.6)continue;
        rails.push({a:l,b:r,wood:false});
        face('road-guard-'+j+'-'+side+'-'+k,[l,r,atHeight(r,.86),atHeight(l,.86)],'steel',
          {normal:[a.n[0]*side,0,a.n[1]*side],collide:true,render:false});
      }
    }
  }

  function pad(id,x0,z0,x1,z1,y,mat) {
    ground(id,[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],mat);
    surveys.push({id,rect:[x0,z0,x1,z1],y});
  }
  pad('lower-parking-apron',28,84,72,96,0,'asphalt');
  pad('motor-court',38,34,80,42.25,8,'asphalt');
  pad('garden-landing',20,28,26,34,8,'gravel');
  for(const [id,p] of [['front',front],['garage',garage],['window',gardenWindow]]){
    pad(id+'-threshold',p[0]-1.8,p[2]-.2,p[0]+1.8,p[2]+2.8,8,'concrete');
  }
  for(const x of [29.2,32,34.8,37.6,40.4,43.2,46,48.8,51.6,54.4]){
    detail('turnout-parking-stripe-'+x,[[x,.012,95.1],[x+.09,.012,95.1],[x+.09,.012,91.0],[x,.012,91.0]],'paint');
  }
  // Entry retaining wall and low hedges frame the hall and garage from the apron.
  const planter=(id,x0,z0,x1,z1,y,h)=>{
    box(id,[x0,y,z0],[x1,y+h,z1],'fieldstone',{kind:'wall',noNav:true});
    box(id+'-coping',[x0-.055,y+h,z0-.055],[x1+.055,y+h+.10,z1+.055],'stone',{collide:false});
    box(id+'-planting',[x0+.11,y+h+.06,z0+.11],[x1-.11,y+h+.54,z1-.11],'hedge',{noNav:true});
  };
  planter('court-island',54.7,38.5,60.5,40.2,8,.48);
  planter('court-lodge-bed',57,34.25,65,35.2,8,.32);
  for(const [i,x,z,w,y] of [[0,7,31,9.6,7.6],[1,6.5,35,12.7,7.05],[2,8.5,39,9.7,6.65],[3,8.7,42.3,7.9,6.25]])
    planter('garden-terrace-'+i,x,z,x+w,z+1.1,y,.67);
  for(const [i,x,z,w,y] of [[0,7.8,29,9.5,7.78],[1,7.4,33,11.6,7.43],[2,8.3,37,9.25,6.96]]){
    box('garden-soil-bed-'+i,[x,y-.32,z],[x+w,y+.04,z+1.85],'soil',{noNav:true});
    catalogue.push({id:'wide-herb-bowl',p:[x+w*.55,y+.04,z+.86],scale:.93,yaw:i});
  }
  for(const [i,x,z,y] of [[1,36,91.8,0],[2,50.5,59,roadGrade(59)],[3,76.9,39.55,8]]){
    const p=[x,y,z],size=[4.65,1.52,1.85]; cars.push({id:'estate-car-'+i,position:p,size});
    box('parked-car-hull-'+i,[x-2.23,y+.06,z-.88],[x+2.23,y+1.09,z+.88],'steel',{render:false,noNav:true});
    box('parked-car-cabin-'+i,[x-.77,y+1.08,z-.70],[x+.73,y+1.44,z+.70],'darkSteel',{render:false,noNav:true});
  }

  // Two open mouths cut into a continuous rocky shell. The side mouth joins
  // at the cave's spring line; the crown stays solid across the opening.
  const widths=[5.25,5.60,5.15,5.35,4.75,3.85],heights=[6.9,7.4,6.3,6.9,5.7,4.05];
  const naturalRings=[];
  for(let i=0;i<vault.length;i++){
    const [x,y,z]=vault[i],w=widths[i],h=heights[i];
    const section=[[-1,0],[-1,.47],[-.81,.78],[-.43,.97],[.03,1],[.49,.91],[.86,.72],[1,.41],[1,0]];
    naturalRings.push(section.map(([u,v],k)=>[x+w*u+((k===1||k===7)?0:Math.sin(2.7*i+k*1.3)*.26*v),y+h*v,z]));
  }
  for(let i=1;i<naturalRings.length;i++){
    const a=naturalRings[i-1],b=naturalRings[i],p=vault[i];
    ground('cave-floor-'+i,[a[0],a[8],b[8],b[0]],'rock','wet_rock_reverb');
    for(let k=0;k<8;k++){
      const normal=[k<4?1:-1,-Math.sin(Math.PI*(k+.5)/8),0];
      if(k===0&&(i===3||i===4)){
        const f=i===3?(68.35-vault[2][2])/(vault[3][2]-vault[2][2]):(63.75-vault[3][2])/(vault[4][2]-vault[3][2]);
        const foot=mixPoint(a[k],b[k],f),spring=mixPoint(a[k+1],b[k+1],f);
        solid('cave-side-return-'+i,i===3?[a[k],foot,spring,a[k+1]]:[foot,b[k],b[k+1],spring],'rock',normal);
        // Keep a deep rocky bridge above the secondary entrance.
        const edge=i===3?b:a;
        const bank=[spring,edge[1],atHeight(edge[0],2.65),atHeight(foot,2.65)];
        solid('side-portal-lintel-'+i,bank,'rock',normal);
      } else solid('cave-vault-'+i+'-'+k,[a[k],a[k+1],b[k+1],b[k]],'rock',normal);
    }
    if(i===1||i===3||i===4)lamps.push([p[0]+widths[i]-.48,p[1]+2.48,p[2]]);
  }
  for(let k=0;k<8;k++){
    const a=naturalRings[0][k],b=naturalRings[0][k+1],p=vault[0];
    const rim=q=>[p[0]+(q[0]-p[0])*1.30,p[1]+(q[1]-p[1])*1.20,q[2]+.38];
    solid('cave-mouth-collar-'+k,[a,b,rim(b),rim(a)],'rock',[0,0,1],true);
  }
  // Join the lateral approach to the actual spring line of the cave wall.
  // The jambs, sill and soffit use identical vertices through the bend.
  const sideLimits=[63.75,66,68.35],lateral=[];
  for(const z of sideLimits) {
    const n=z<66?4:3,a=naturalRings[n-1][0],b=naturalRings[n][0];
    const foot=mixPoint(a,b,(z-a[2])/(b[2]-a[2]));
    lateral.push({foot,soffit:atHeight(foot,2.65),outer:[76.1,foot[1],z],crown:[76.1,5.85,z]});
  }
  for(let j=1;j<lateral.length;j++){
    const a=lateral[j-1],b=lateral[j];
    ground('side-cave-sill-'+j,[a.outer,b.outer,b.foot,a.foot],'rock','wet_rock_reverb');
    solid('side-cave-soffit-'+j,[a.crown,b.crown,b.soffit,a.soffit],'rock',down);
  }
  for(const [i,n] of [[0,1],[2,-1]]){
    const s=lateral[i];
    solid('side-cave-jamb-'+i,[s.foot,s.outer,s.crown,s.soffit],'rock',[0,0,n]);
  }
  // Extend the full-width threshold to meet the nose of the rocky collar.
  const mouth=naturalRings[0],feet=[mouth[0],mouth[8]];
  const outerFeet=feet.map(p=>[84+(p[0]-84)*1.30,vault[0][1],81.38]);
  ground('cave-mouth-threshold',[feet[0],feet[1],outerFeet[1],outerFeet[0]],'rock','wet_rock_reverb');
  ground('cave-mouth-fan',[outerFeet[0],outerFeet[1],[90.3,.31,83.1],[78.0,.31,83.1]],'gravel');

  // Cast-concrete storm sewer with an invert, segment joints and a 90-degree
  // service elbow. The 3.4 m internal width leaves clearance at eye height.
  const sp=[vault.at(-1),[83.5,4.5,49],anchors[sewer],[83.5,4.5,31],[83.5,4.5,27],[80,4.5,27],[76,4.5,27]];
  const sewerStations=stations(sp);
  const profile=switchbackSewerProfile();
  function sewerRing(station,i,scale=1){
    // Mitre the lateral offset at the elbow, keeping the inside width through the bend.
    const elbow=i===4?Math.SQRT2:1;
    return profile.map(([u,h])=>offset(station,u*elbow*scale,h*scale));
  }
  const sewerRings=sewerStations.map((s,i)=>sewerRing(s,i));
  for(let i=1;i<sewerRings.length;i++){
    const a=sewerRings[i-1],b=sewerRings[i],s=sewerStations[i];
    ground('conduit-invert-'+i,[a[0],a[8],b[8],b[0]],'concrete','wet_concrete_reverb');
    for(let k=0;k<8;k++){
      const sign=k<4?1:-1,normal=[s.n[0]*sign,-Math.sin(Math.PI*(k+.5)/8),s.n[1]*sign];
      solid('conduit-bore-'+i+'-'+k,[a[k],a[k+1],b[k+1],b[k]],'concrete',normal);
      // Each voussoir is visible externally where the conduit emerges from rock.
      const outer=q=>[q[0]-normal[0]*.21,q[1]-normal[1]*.30,q[2]-normal[2]*.21];
      const rev=normal.map(v=>-v);
      solid('conduit-shell-'+i+'-'+k,[outer(a[k]),outer(a[k+1]),outer(b[k+1]),outer(b[k])],'rock',rev,true);
      if(k===0||k===7){
        const l=k===0?a[0]:a[8],r=k===0?b[0]:b[8];
        const inset=p=>[p[0]+normal[0]*.013,p[1],p[2]+normal[2]*.013];
        detail('conduit-base-'+i+'-'+k,[inset(l),inset(r),atHeight(inset(r),trimHeight),atHeight(inset(l),trimHeight)],'trim',normal);
      }
    }
    if(i===1||i===2||i===3)lamps.push(offset(s,-1.64,1.95));
  }
  // The annular bulkhead closes the cliff around the conduit at the far end of the cave.
  const last=naturalRings.at(-1),inner=sewerRings[0];
  for(let k=0;k<8;k++)
    solid('storm-drain-arch-'+k,[last[k],last[k+1],inner[k+1],inner[k]],'fieldstone',[0,0,1]);
  for(const z of [49.4,46,42.6,39.2,35.8,32.4]){
    const station={p:[83.5,4.5,z],n:[1,0]},r=sewerRing(station,1,.985);
    for(let k=0;k<8;k++){
      const q=r[k],t=r[k+1];
      detail('conduit-joint-'+z+'-'+k,[q,t,[t[0],t[1],z-.075],[q[0],q[1],z-.075]],'darkSteel',
        [k<4?1:-1,-Math.sin(Math.PI*(k+.5)/8),0]);
    }
  }
  // Restrain terrain below every deck, stair and cave floor. It remains
  // physical if a player steps aside; bot navigation follows authored lanes.
  surveys.push({id:'eastern-cave',points:vault,half:5.7},{id:'storm-sewer',points:sp,half:2.1});

  function nearestSurvey(s,x,z){
    if(s.rect){
      const [x0,z0,x1,z1]=s.rect;
      return {d:Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),h:s.y};
    }
    let d=Infinity,h=0;
    for(let j=1;j<s.points.length;j++){
      const a=s.points[j-1],b=s.points[j],dx=b[0]-a[0],dz=b[2]-a[2];
      const t=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1));
      const dst=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-s.half;
      if(dst<d){d=dst;h=mix(a[1],b[1],t);}
    }
    return {d,h};
  }
  function naturalGrade(x,z){
    const uphill=8*clamp((87-z)/50),westRidge=4.4*Math.exp(-((x-18)**2/170+(z-12)**2/100));
    const crag=5.2*Math.exp(-((x+5)**2/105))*(.82+.22*Math.sin(z*.16))
      +8.3*Math.exp(-((z+4)**2/95))*(.76+.29*Math.cos(x*.23))
      +3.4*Math.exp(-((x-100)**2/100))*(.76+.21*Math.sin(z*.24));
    const rolls=1.05*Math.sin(x*.26+z*.137)+.73*Math.sin(z*.43-x*.091)+.5*Math.cos(x*.56+z*.15);
    const hill=uphill+westRidge+crag+rolls;
    let fill=hill,ceiling=Infinity;
    for(const s of surveys){
      // Keep the ravine and roof bridge suspended. The graded earth and its
      // shoulder rise to the remaining roads and paths on both cuts and fills.
      if(s.id==='ridge-bridge'||s.id==='pine-footbridge')continue;
      const nearest=nearestSurvey(s,x,z),d=nearest.d;
      if(d>7.5)continue;
      const h=s.id==='ascent-road'?roadGrade(z):nearest.h;
      const gravelBed=s.id==='ascent-road'?.32:s.id==='pine-trail'||s.id==='turnout-cave'?.32:
        s.id==='eastern-cave'||s.id==='storm-sewer'?.30:.20;
      const contact=h-gravelBed;
      fill=Math.max(fill,mix(contact,hill,blend(.45,5.2,d)));
      ceiling=Math.min(ceiling,contact+Math.max(0,d-.45)*.69);
    }
    let height=Math.min(fill,ceiling);
    if(x>=27&&x<=80&&z>=4&&z<=34.05)height=Math.min(height,4.12);
    const creek=1.18*Math.exp(-((x-14)**2/34+(z-55)**2/7));
    const outer=Math.max(-x,x-100,-z,z-100,0);
    return mix(height-creek,-7+.68*Math.sin(x*.2+z*.12),blend(10,27,outer));
  }
  const terrainCache=new Map();
  const terrainPoint=(x,z)=>{
    const key=x+','+z;
    if(!terrainCache.has(key))terrainCache.set(key,[x,naturalGrade(x,z),z]);
    return terrainCache.get(key);
  };
  for(let x=-30;x<130;x+=2)for(let z=-30;z<130;z+=2){
    const a=terrainPoint(x,z),b=terrainPoint(x+2,z),c=terrainPoint(x+2,z+2),d=terrainPoint(x,z+2);
    const cliff=Math.max(Math.abs(a[1]-c[1]),Math.abs(b[1]-d[1]))>2.65||((x<0||z<0||x>=98)&&Math.sin(x*.20+z*.31)>-.2);
    const material=cliff?'rock':'grass';
    const options={normal:up,collide:x>=0&&x<100&&z>=0&&z<100,noNav:true};
    face('alpine-bank-'+x+'-'+z+'a',[a,d,c],material,options);
    face('alpine-bank-'+x+'-'+z+'b',[a,c,b],material,options);
  }
  // The conduit and vault disappear beneath one mountain shoulder. Give its
  // western abutment a notch at the side entrance and fold the southern end
  // down onto the irregular lip of the main cave aperture.
  const cliffZ=[12,16,21,26,30,34,38,42,46,49,52,55.5,59,62,63.75,66,68.35,70.2,73.4,76.5,78.7,81];
  const ridgeRings=[];
  function mountainRow(z) {
    const notch=z>=63.75&&z<=68.35;
    const west=z<34?79.85:mix(79.85,73.3,blend(34,43,z))+.58*Math.sin(z*.245)+4.75*Math.exp(-((z-71.8)**2/25));
    const xStart=notch?76.1:west;
    const top=z<42?14.2+1.4*Math.cos((z-21)*.24):15.4-.063*(z-42)+1.28*Math.sin(z*.19)+.57*Math.cos(z*.57);
    const profile=[[xStart,0],[xStart+1.0,.31],[Math.max(xStart+1.8,78.4),.67],
      [81,.82],[83.7,1],[86.5,.96],[89.7,.89],[92.2,.72],[95.3,.43],[98.1,.19],[101.4,0]];
    return profile.map(([x,k],i)=>{
      // For the short section behind the garage the southern ramp covers the
      // pipe at 8 m and the cliff rises from that plinth outside the wall.
      if(z<36&&i>0&&i<4)x=Math.max(x, xStart+[0,1,2,3.0][i]);
      const ground=naturalGrade(x,z)-.12;
      let h=mix(ground,top,k);
      if(z<36&&i<4)h=Math.max(h,7.89+i*1.04);
      if(notch&&i<3)h=Math.max(h,6.25+i*.85);
      if(z>78&&i>1&&i<8)h=Math.max(h,8.45+.36*Math.cos(x*.33));
      const crest=(.35+.72*k)*Math.sin(i*2.37+z*.29)*Math.sin(z*.53+i*.9)*k;
      return [x,h+crest,z];
    });
  }
  for(const z of cliffZ)ridgeRings.push(mountainRow(z));
  for(let j=1;j<ridgeRings.length;j++){
    const a=ridgeRings[j-1],b=ridgeRings[j];
    for(let k=1;k<a.length;k++){
      const label='upper-cave-escarpment-'+j+'-'+k;
      solid(label+'a',[a[k-1],b[k-1],a[k]],'rock',up,true);
      solid(label+'b',[a[k],b[k-1],b[k]],'rock',up,true);
    }
  }
  const endWall=(row,id,normal)=>{for(let k=1;k<row.length;k++){
    const a=row[k-1],b=row[k];
    const lo=p=>[p[0],naturalGrade(p[0],p[2])-.18,p[2]];
    solid(id+k,[a,b,lo(b),lo(a)],'rock',normal,true);
  }};
  endWall(ridgeRings[0],'rear-crag-toe-',[0,0,-1]);
  const lip=naturalRings[0].map(q=>[84+(q[0]-84)*1.30,.55+(q[1]-.55)*1.20,q[2]+.38]);
  const south=ridgeRings.at(-1);
  // Resample each *shared* top segment at every arch spring point. The front
  // granite face then seals exactly to both the natural arch and the upland.
  const allX=[...new Set([...south,...lip].map(p=>p[0]))].sort((a,b)=>a-b);
  function sampleRow(row,x,limit){
    let best=null;
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i],u=(x-a[0])/(b[0]-a[0]||1);
      if(u>=-1e-5&&u<=1.00001){const p=mixPoint(a,b,clamp(u));if(!best||(limit?p[1]>best[1]:true))best=p;}
    }
    return best;
  }
  for(let i=1;i<allX.length;i++){
    const xa=allX[i-1],xb=allX[i];
    const mid=(xa+xb)/2,overArch=mid>lip[0][0]&&mid<lip.at(-1)[0];
    const lower=x=>overArch?(sampleRow(lip,x,true)||[x,.75,81.38]):[x,meshGrade(x,81.38)-.20,81.38];
    const a=sampleRow(south,xa),b=sampleRow(south,xb);
    if(!a||!b)continue;
    solid('rock-over-portal-'+i,[a,b,lower(xb),lower(xa)],'rock',[0,.005,1],true);
  }
  // The western escarpment meets the landscape. Its two apertures
  // share their cross-sections with the side cave and the manor storm sewer.
  const boreProfile=switchbackSewerProfile().map(([u,h])=>[27-u,4.5+h]).reverse();
  const boreEdges=boreProfile.map(p=>p[0]);
  for(let j=1;j<ridgeRings.length;j++) {
    const a=ridgeRings[j-1][0],b=ridgeRings[j][0];
    const cuts=[a[2],...new Set(boreEdges.filter(z=>z>a[2]&&z<b[2])),b[2]].sort((u,v)=>u-v);
    for(let k=1;k<cuts.length;k++) {
      const lo=cuts[k-1],hi=cuts[k],center=(lo+hi)*.5;
      function skirt(z){
        const p=mixPoint(a,b,(z-a[2])/(b[2]-a[2]));
        let bottom=meshGrade(p[0],z)-.20;
        if(center>=63.75&&center<=68.35)bottom=5.85;
        if(center>boreEdges[0]&&center<boreEdges.at(-1)){
          const i=boreProfile.findIndex((v,n)=>n>0&&v[0]>center);
          const [za,ya]=boreProfile[i-1],[zb,yb]=boreProfile[i];
          bottom=mix(ya,yb,(z-za)/(zb-za));
        }
        return [p,[p[0],Math.min(p[1],bottom),z]];
      }
      const [at,ab]=skirt(lo),[bt,bb]=skirt(hi);
      solid('side-cliff-foundation-'+j+'-'+k,[at,bt,bb,ab],'rock',[-1,0,0],true);
    }
  }
  // Low glacial outcrops follow the long axis of the islands inside each bend.
  // The same irregular stone faces are drawn and used by game raycasts.
  const medianRocks=[],turnoutVerges=[];
  function medianGranite(x,z,length,depth,height,twist,spur=false) {
    const corners=[[-.91,-.50],[-.53,-.97],[.56,-.91],[.99,-.19],[.76,.74],[.16,1],[-.71,.77]];
    const cos=Math.cos(twist),sin=Math.sin(twist),base=meshGrade(x,z);
    const ring=(width,level)=>corners.map(([u,v],i)=>{
      const dx=length*.5*u*width,dz=depth*.5*v*width;
      const px=x+dx*cos-dz*sin,pz=z+dx*sin+dz*cos;
      if(level===0)return [px,Math.min(base,meshGrade(px,pz))-.55,pz];
      const slope=spur?.115:.19+.14*Math.cos(z*2.77+x);
      const rake=slope*u*Math.sign(Math.sin(x*.37+z));
      return [px+level*length*.073*Math.sin(z),base+height*(level+.145*Math.sin(i*2.17+x*.56)+rake),pz];
    });
    const bottom=ring(1,0),shoulder=ring(spur?.94:.87,.39),crest=ring(spur?.74:.46+.09*Math.cos(x),.78);
    const crown=[x+.12*length*Math.sin(z*.91),base+height,z+.12*depth*Math.cos(x)],id='median-granite-'+medianRocks.length;
    function flank(name,points,outward){
      const n=switchbackNormal(points);
      const aligned=n[0]*outward[0]+n[2]*outward[2]>=0?n:n.map(v=>-v);
      solid(name,points,'granite',aligned,true);
    }
    for(let i=0;i<corners.length;i++){
      const j=(i+1)%corners.length;
      const side=[(bottom[i][0]+bottom[j][0])*.5-x,0,(bottom[i][2]+bottom[j][2])*.5-z];
      for(const [lo,hi,tier] of [[bottom,shoulder,'foot'],[shoulder,crest,'brow']]){
        flank(id+'-'+tier+i+'a',[lo[i],lo[j],hi[j]],side);
        flank(id+'-'+tier+i+'b',[lo[i],hi[j],hi[i]],side);
      }
      solid(id+'-crown'+i,[crest[i],crest[j],crown],'granite',up,true);
    }
    medianRocks.push({x,z,y:base-.55,w:length+.4,h:height*1.23+.55,d:depth+.4,yaw:-twist});
  }
  for(const bed of [
    [56.4,76.4,6.6,2.35,3.6,-.075],[59.3,76.8,4.15,1.9,1.6,-.19],
    [39.8,65.9,7.25,2.7,2.95,.045],[36.4,66.1,3.3,1.9,1.15,.18],
    [54.1,65.9,6.85,2.45,3.85,-.065],
    [51.8,55.3,6.5,2.12,4.25,.06],[54.2,55.1,3.5,2.45,1.7,-.10],
    [62.4,55.7,3.9,1.8,1.2,-.09],
    [64.5,44.6,7.8,3.25,3.45,-.15],[61.3,45.0,4.65,2.8,1.75,.12],
  ])medianGranite(...bed);
  // The parking apron cuts into two spurs of the hillside. They enclose
  // the starting bays while leaving the central road and both side exits open.
  for(const [x,z,length,depth,h,angle] of [[41.5,84.45,9.4,2.8,3.7,-.07],[56.7,84.95,9.65,3.1,4.0,.06]]){
    const edge=[[-.55,-.62],[-.32,-1.12],[.40,-.97],[.55,-.32],[.51,.40],[.33,.67],[-.36,.61],[-.57,.23]]
      .map(([dx,dz])=>[x+dx*length,.095,z+dz*depth]);
    turnoutVerges.push(edge);
    for(let i=0;i<edge.length;i++){
      const a=edge[i],b=edge[(i+1)%edge.length];
      solid('turnout-verge-'+x+'-'+i+'-earth',[a,b,[x,.17,z]],'grass',up,true);
      solid('turnout-verge-'+x+'-'+i+'-edge',[a,b,atHeight(b,-.38),atHeight(a,-.38)],'rock',
        [(a[0]+b[0])/2-x,0,(a[2]+b[2])/2-z],true);
    }
    medianGranite(x,z,length,depth,h+.60,angle,true);
  }

  // Collect planting proposals first. East cliff faces and the big rocks
  // behind the house must both exist before accepting a tree or its collider.
  let seed=674095;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function awayFromPaths(x,z,pad){
    if(x>=26-pad&&x<=80+pad&&z>=4-pad&&z<=37+pad)return false;
    if(x>73&&x<101&&z>12&&z<82)return false;
    return surveys.every(s=>nearestSurvey(s,x,z).d>pad);
  }
  for(let j=0;j<950;j++){
    const x=-23+random()*148,z=-22+random()*146;
    if(x>30&&x<77&&z>36&&z<85&&random()>.16)continue;
    const h=4.6+random()*6.8;
    if(!awayFromPaths(x,z,h*.16))continue;
    if(trees.some(t=>Math.hypot(x-t.x,z-t.z)<2.1))continue;
    const y=meshGrade(x,z)-.12;
    trees.push({x,y,z,h,yaw:random()*Math.PI*2,variant:j%3});
  }
  for(let j=0;j<235;j++){
    const x=-4+random()*109,z=-4+random()*104,r=1+random()*2.3;
    if(!awayFromPaths(x,z,r*.59)||trees.some(t=>Math.hypot(x-t.x,z-t.z)<1))continue;
    const y=naturalGrade(x,z)-.37,h=r*(.72+random()*.69);
    boulders.push({x,y,z,w:r*1.38,h,d:r,yaw:random()*Math.PI*2});
    if(x>=1&&x<=99&&z>=1&&z<=99){
      box('scree-block-'+j,[x-r*.44,y-.12,z-r*.38],[x+r*.44,y+h*.78,z+r*.38],'rock',{render:false,noNav:true});
    }
  }
  for(let j=2;j<ridgeRings.length-1;j++)for(let k=2;k<9;k++){
    const [x,y,z]=ridgeRings[j][k],q=random();
    if(q<.56){
      const r=1.3+random()*2.8;
      boulders.push({x:x-.18,y:y-r*.34,z:z+.14,w:r*1.22,h:r*.92,d:r*1.28,yaw:random()*6.28});
    } else if(k>3&&q<.87){
      trees.push({x,y,z,h:3.2+random()*3.4,yaw:random()*6.28,variant:k%3,cliff:true});
    }
  }
  // Fallen stones gather at the foot of the outcrop rather than in the
  // centre of the cave floor. Keep the main silhouette open from the turnout.
  for(let k=0;k<18;k++){
    const side=k%2?-1:1,i=Math.floor(k/2),z=80.2-i*2.37;
    if(side===-1&&z>63.7&&z<68.4)continue;
    const idx=vault.findIndex((p,j)=>j>0&&p[2]<=z),a=vault[idx-1],b=vault[idx];
    const u=(a[2]-z)/(a[2]-b[2]),w=mix(widths[idx-1],widths[idx],u);
    const x=mix(a[0],b[0],u)+side*(w-.25-.30*Math.cos(k*1.9));
    const y=mix(a[1],b[1],u)-.20,r=.6+.35*Math.sin(k*.8);
    boulders.push({x,y,z,w:r*1.65,h:r*.85,d:r*1.73,yaw:k*1.31});
    box('cave-talus-'+k,[x-r*.5,y-.18,z-r*.53],[x+r*.5,y+r*.67,z+r*.53],'rock',{render:false,noNav:true});
  }
  // Tall fractured shelves behind the lodge place the timber roof against a granite ridge.
  for(let i=0;i<15;i++){
    const x=6+6.65*i,z=-2.7+1.5*Math.sin(i*1.7);
    const h=6.2+6.4*(.5+.5*Math.sin(i*.75+.8)),y=naturalGrade(x,z)-1.4;
    boulders.push({x,y,z,w:8.4+i%3,h,d:5.5+i%4,yaw:i*.67});
  }
  // Find the actual top of the escarpment at a proposed root or branch.
  // Its irregular rows are triangulated on the same diagonal as the mesh.
  function cliffHeight(x,z) {
    if(x<72||x>102||z<cliffZ[0]||z>cliffZ.at(-1))return -Infinity;
    const row=Math.max(1,cliffZ.findIndex(v=>v>=z)),a=ridgeRings[row-1],b=ridgeRings[row];
    let h=-Infinity;
    const t=clamp((z-cliffZ[row-1])/(cliffZ[row]-cliffZ[row-1]));
    for(let i=1;i<a.length;i++){
      const left=mixPoint(a[i-1],b[i-1],t),mid=mixPoint(a[i],b[i-1],t),right=mixPoint(a[i],b[i],t);
      for(const [l,r] of [[left,mid],[mid,right]]){
        if(Math.abs(r[0]-l[0])<1e-6||x<Math.min(l[0],r[0])||x>Math.max(l[0],r[0]))continue;
        h=Math.max(h,mix(l[1],r[1],(x-l[0])/(r[0]-l[0])));
      }
    }
    return h;
  }
  // Clear the full crown against each rotated rock footprint, tapering the
  // clearance only when the entire rock is below the first live branches.
  const stones=[...boulders,...medianRocks];
  function clearStone(x,y,z,h){
    return stones.every(b=>{
      if(b.y>y+h||b.y+b.h<y-.02)return true;
      const dx=x-b.x,dz=z-b.z,cos=Math.cos(b.yaw),sin=Math.sin(b.yaw);
      const u=Math.abs(dx*cos-dz*sin),v=Math.abs(dx*sin+dz*cos);
      const space=b.y+b.h<y+h*.07?.22:h*.282+.15;
      return Math.hypot(Math.max(0,u-b.w/2),Math.max(0,v-b.d/2))>space;
    });
  }
  const wild=trees.splice(0),planted=[];
  const beds=[[35.4,77.2,7.0],[38,80,5.6],[51.6,77.9,6.4],[62.5,75.5,6.1],
    [34.8,66.45,7.1],[44.2,65.9,6.4],[59,65.0,6.2],[68.5,66.6,7.6],
    [33.5,55.0,7.2],[36.0,54.4,5.4],[56.6,55.5,6.3],[65.5,56.1,6.6],
    [36.5,44.9,6.2],[47.2,44.9,6.0],[57.6,44.25,7.4],[69.0,45.5,7.9],
    [32,77.8,5.7],[67,44.0,5.5],[68.5,64.3,5.7],[31.1,53.8,5.5]];
  for(const [i,[x,z,h]] of beds.entries())planted.push({x,z,h,median:true,yaw:i*2.399,variant:i%3});
  // Younger, narrower trees occupy the gaps between mature pines and stone.
  // Only keep candidates whose roots and full crowns fit on the island.
  for(const [band,z] of [76.7,65.9,55.4,44.9].entries())for(let i=0;i<28;i++){
    const x=32+(i+.35*Math.sin(i*2.1+band))*1.36;
    planted.push({x,z:z+.60*Math.cos(i*1.88+band),h:3.6+1.9*(.5+.5*Math.sin(i*1.74+band)),
      median:true,yaw:i*1.671+band,variant:(i+band)%3});
  }
  function plant(tree){
    for(let i=0;i<22;i++){
      const angle=tree.yaw+i*2.39996,d=i===0?0:Math.sqrt(i)*(tree.median?.59:1.24);
      const x=tree.x+d*Math.cos(angle),z=tree.z+d*Math.sin(angle),h=tree.h;
      if(tree.median&&(x<31||x>72||Math.abs(z-tree.z)>1.6))continue;
      if(!tree.cliff&&!awayFromPaths(x,z,tree.median?.86:h*.16))continue;
      const rock=cliffHeight(x,z),ground=meshGrade(x,z);
      if(tree.cliff&&!Number.isFinite(rock)||!tree.cliff&&rock>ground+.15)continue;
      const y=(tree.cliff?rock:ground)-.12;
      if(!clearStone(x,y,z,h)||trees.some(p=>Math.hypot(x-p.x,z-p.z)<(tree.median?2.6:2.1)))continue;
      let clear=true;
      for(let k=0;k<12;k++){
        const a=k*Math.PI/6,px=x+h*.28*Math.cos(a),pz=z+h*.28*Math.sin(a);
        if(cliffHeight(px,pz)>y+h*.082||meshGrade(px,pz)>y+h*.17){clear=false;break;}
      }
      if(!clear)continue;
      const fir={...tree,x,y,z};
      trees.push(fir);
      if(x>=2&&x<=98&&z>=2&&z<=98){
        const r=h*.16/7;
        box('fir-trunk-'+trees.length,[x-r,y-.12,z-r],[x+r,y+h*.78,z+r],'bark',{render:false,noNav:true});
      }
      return;
    }
  }
  for(const tree of [...planted,...wild])plant(tree);
  for(const [x,y,z,id,scale] of [[24.5,8,28.4,'backless-plaza-bench',.96],
    [30.3,0,85.5,'steel-crash-post',1],[30.3,0,92.5,'steel-crash-post',1],[71,0,93.2,'steel-crash-post',1]]){
    catalogue.push({id,p:[x,y,z],scale,yaw:0});
  }
  // Natural cliff shoulders frame these bounds. Collision only stops the player
  // at the map edge and leaves long-distance views of the alpine backdrop open.
  for(const [min,max] of [[[0,-4,0],[.25,28,100]],[[99.75,-4,0],[100,28,100]],
    [[0,-4,0],[100,28,.25]],[[0,-4,99.75],[100,28,100]]])
    box('wilderness-boundary-'+min.join('-')+max[0],min,max,'rock',{noNav:true,render:false});

  link(base,forest,[35,0,89],...trail.slice(0,5));
  link(base,lower,...road.slice(0,22));
  link(base,cave,[66,0,89],[75,.15,87],[81,.3,84],...vault.slice(0,2));
  link(lower,upper,...road.slice(23,29),roadPoint(45,61.8),roadPoint(55,61.8),...road.slice(29,-1));
  link(lower,forest,...forestShortcut.slice(1,-1));
  link(lower,cave,...road.slice(9,22).reverse(),...caveShortcut.slice(1),vault[2]);
  link(forest,gardens,...trail.slice(6),...gardenSteps.slice(1,-1));
  link(upper,gardens,...courtGarden.slice(1,-1));
  link(upper,'manor_ground_floor',[52,8,38],front,[52,8,30.6]);
  link(upper,'manor_garage_east',[51,8,37.1],[72,8,37.1],garage,[73.5,8,31]);
  link(gardens,'manor_veranda_west',[23,8,25],veranda);
  link(gardens,'manor_ground_floor',[25,8,36],[34,8,36],[40.5,8,35.45],gardenWindow,[40.5,8,32],[46.8,8,30.6],[52,8,30.6]);
  link(gardens,ridge,...ridgeTrail.slice(1,-1));
  link(ridge,'manor_roof_deck',...bridgeWay.slice(1),[36,14.8,18],[40,14.8,20]);
  link(ridge,'manor_rear_terrace',...ridgeDown.slice(1),[31,8.5,10]);
  link(cave,sewer,...vault.slice(3),[83.5,4.5,49]);
  link(sewer,'manor_basement_mechanical',...sewerWay.slice(2),[74,4.5,29.6],[68,4.5,29.6],[60,4.5,28]);
  const paving=[];
  emitSwitchbackPaving(floorFaces,(id,points,material,options)=>{
    paving.push({id,points,material,surface:options.surface});
    face(id,points,material,options);
  },turnoutVerges);
  function meshGrade(x,z) {
    const X=2*Math.floor(x/2),Z=2*Math.floor(z/2),u=(x-X)/2,v=(z-Z)/2;
    const a=terrainPoint(X,Z)[1],c=terrainPoint(X+2,Z+2)[1];
    return v>=u?a+(terrainPoint(X,Z+2)[1]-a)*(v-u)+(c-a)*u
      :a+(terrainPoint(X+2,Z)[1]-a)*(u-v)+(c-a)*v;
  }
  encloseSwitchbackPaving(paving,face,meshGrade);
  return {anchors,connections,trees,boulders,medianRocks,cars,catalogue,rails,lamps,road,trail,vault,
    obscuresVision:switchbackFirScreen(trees.filter(t=>t.median)),heightAt:naturalGrade,terrainBounds:[-30,-30,130,130],
    props:[...boulders,...catalogue,...cars],shots:{
      hairpin:[36,4.91,63.6,60,5.03,58],forest:[15,5.73,57,18,6.86,47],
      cave_mouth:[80,2.14,85,85,4.2,72.5],sewer:[83.5,6.12,44,83.5,5.97,36],
      ridge:[22,15.22,14,49,15.04,21]}};
}

// Only a substantial length of dense needles hides an actor. The granite
// and trunks use the usual collision system; the branch tips stay permeable.
function switchbackFirScreen(firs) {
  return (from,to)=>{
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,len2=dx*dx+dz*dz;
    if(len2<.04)return false;
    const length=Math.sqrt(len2),minZ=Math.min(from.z,to.z),maxZ=Math.max(from.z,to.z);
    let needles=0;
    for(const {x,y,z,h} of firs){
      const radius=.235*h;
      if(z<minZ-radius||z>maxZ+radius)continue;
      const t=((x-from.x)*dx+(z-from.z)*dz)/len2;
      const acrossX=from.x+t*dx-x,acrossZ=from.z+t*dz-z;
      const chord=radius*radius-acrossX*acrossX-acrossZ*acrossZ;
      if(chord<=0)continue;
      const dt=Math.sqrt(chord/len2),lo=Math.max(0,t-dt),hi=Math.min(1,t+dt);
      if(hi<=lo)continue;
      for(let i=0;i<4;i++){
        const s=lo+(hi-lo)*(i+.5)/4,v=(from.y+s*dy-y)/h;
        if(v<.10||v>.91)continue;
        const crown=radius*(1.08-v);
        if((from.x+s*dx-x)**2+(from.z+s*dz-z)**2<crown*crown)needles+=(hi-lo)*length*.25;
      }
      if(needles>1.12)return true;
    }
    return false;
  };
}

// Nightshift's estate saloon and the shared landscape catalogue use their native
// geometry. The dense canopy is built from tapered trunks and needle sprays. Instance the repeated silhouettes so a dense tree
// line doesn't need one material submission per trunk, branch or boulder.
function buildSwitchbackLandscapeProps(G,root,land,kit,draw) {
  const T=G.THREE,catalog={},models=new Map(),entries=new Map(window.portProps.map(e=>[e.id,e]));
  const matrix=new T.Object3D();
  let draws=0,tris=0;
  function model(id) {
    if(!models.has(id)){
      const entry=entries.get(id);
      if(!entry)throw Error('Missing Switchback landscape prop '+id);
      models.set(id,window.buildPortInventoryProp(G,entry,'industrial'));
    }
    return models.get(id);
  }
  function instance(group,items,name) {
    group.updateMatrixWorld(true);
    group.traverse(m=>{
      if(!m.isMesh||!items.length)return;
      const inst=new T.InstancedMesh(m.geometry,m.material,items.length);
      inst.name='switchback-'+name;inst.receiveShadow=true;inst.castShadow=true;
      for(let i=0;i<items.length;i++){
        const {p,yaw,scale}=items[i];
        matrix.position.fromArray(p);matrix.rotation.y=yaw;matrix.scale.fromArray(scale);
        matrix.updateMatrix();
        inst.setMatrixAt(i,matrix.matrix.clone().multiply(m.matrixWorld));
      }
      inst.computeBoundingSphere();root.add(inst);draws++;
      tris+=items.length*(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
    });
    catalog[name]=items.length;
  }
  const needles=createSwitchbackNeedles(T);
  for(let variant=0;variant<3;variant++)for(const distant of [false,true]){
    const source=createChasmMesher(T,kit),group=new T.Group();
    growSwitchbackFir(source,kit.bark,needles,variant,distant);
    source.build(group);
    instance(group,land.trees.filter(t=>t.variant===variant&&
      (t.x<2||t.z<2||t.x>98||t.z>98)===distant).map(t=>({
      p:[t.x,t.y,t.z],yaw:t.yaw,scale:[t.h/7,t.h/7,t.h/7]})),'estate-fir-'+variant+(distant?'-distant':''));
  }
  const granite=kit.granite;
  for(const [n,id,w,h,d] of [[0,'granite-desert-boulder',1.55,1.18,1.21],[1,'split-sandstone-boulder',1.46,1.12,1.03],[2,'basalt-block',1.16,.92,1.06]]){
    const original=model(id);
    original.traverse(o=>{if(o.isMesh)o.material=granite;});
    const source=createChasmMesher(T,kit),group=new T.Group();
    source.model(original);source.build(group);
    instance(group,land.boulders.filter((b,i)=>i%3===n).map(b=>({
      p:[b.x,b.y,b.z],yaw:b.yaw,scale:[b.w/w,b.h/h,b.d/d]})),id);
  }
  // The two herb rows are baked into the same cutout atlas as the window boxes.
  for(const {id,p,scale,yaw} of land.catalogue){
    const template=model(id);
    template.position.fromArray(p);template.scale.setScalar(scale);template.rotation.y=yaw;
    draw.model(template);catalog[id]=(catalog[id]||0)+1;
  }
  catalog['nightshift-sedan']=land.cars.length-1;
  const height=(p,k)=>[p[0],p[1]+k,p[2]];
  for(const {a,b,wood} of land.rails){
    const m=wood?kit.cedar:kit.steel,top=wood?.96:.77;
    draw.beam(m,height(a,top),height(b,top),wood?.061:.043,wood?.06:.106);
    if(wood)draw.beam(m,height(a,.47),height(b,.47),.035,.052);
    const dist=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const count=Math.max(1,Math.ceil(dist/(wood?2.05:3.5)));
    for(let j=0;j<count;j++){
      const p=a.map((v,i)=>v+(b[i]-v)*j/count);
      draw.beam(wood?kit.cedar:kit.darkSteel,height(p,-.08),height(p,top+.042),.055,.056);
      if(!wood)draw.box(kit.white,p[0]-.037,p[1]+.81,p[2]-.037,p[0]+.037,p[1]+.89,p[2]+.037);
    }
  }
  for(const [x,y,z] of land.lamps){
    draw.box(kit.darkSteel,x-.23,y-.24,z-.13,x+.23,y+.24,z+.13);
    draw.box(kit.amber,x-.16,y-.13,z-.15,x+.16,y+.15,z+.15);
    for(const dz of [-.17,.17])for(const xx of [-.13,0,.13])
      draw.beam(kit.darkSteel,[x+xx,y-.17,z+dz],[x+xx,y+.17,z+dz],.012,.012);
  }
  return {draws,tris,catalog};
}

// The paved surfaces meet at oblique angles. Trim the buried part of a
// triangle where another surface crosses it. This gives both the renderer and
// physical navigation the actual exposed upper envelope at road/trail joins.
// Preserve independently accessible layers where a bridge clears the ground.
function emitSwitchbackPaving(floors,emit,verges=[]) {
  const eps=1e-7;
  const area=p=>Math.abs(p.reduce((sum,a,i)=>{
    const b=p[(i+1)%p.length];return sum+a[0]*b[2]-b[0]*a[2];},0))*.5;
  const edge=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
  const records=floors.map((f,i)=>{
    const [a,b,c]=f.points,det=edge(a,b,c);
    if(Math.abs(det)<eps)return null;
    function height(p){
      const v=edge(a,p,c)/det,w=edge(a,b,p)/det;
      return a[1]+v*(b[1]-a[1])+w*(c[1]-a[1]);
    }
    return {...f,i,height,sign:Math.sign(det),x0:Math.min(a[0],b[0],c[0]),x1:Math.max(a[0],b[0],c[0]),
      z0:Math.min(a[2],b[2],c[2]),z1:Math.max(a[2],b[2],c[2])};
  }).filter(Boolean);
  // Clip a convex polygon against a scalar half-plane. Height interpolates
  // on its own original triangle, so both cut edges still meet in 3D.
  function split(poly,score){
    const inside=[],outside=[];
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length],sa=score(a),sb=score(b);
      if(sa>=0)inside.push(a);else outside.push(a);
      if((sa>=0)===(sb>=0))continue;
      const t=sa/(sa-sb),p=a.map((v,k)=>v+(b[k]-v)*t);
      inside.push(p);outside.push(p);
    }
    return [inside,outside];
  }
  for(const f of records){
    let pieces=[f.points];
    for(const g of records){
      if(f===g||g.x1<=f.x0+eps||g.x0>=f.x1-eps||g.z1<=f.z0+eps||g.z0>=f.z1-eps)continue;
      const [a,b,c]=g.points,side=g.sign,tie=g.i>f.i?.00001:-.00001;
      const checks=[p=>side*edge(a,b,p),p=>side*edge(b,c,p),p=>side*edge(c,a,p),
        p=>g.height(p)-p[1]+tie,p=>2.12-(g.height(p)-p[1])];
      const remaining=[];
      for(const poly of pieces){
        let covered=poly;
        const outside=[];
        for(const test of checks){
          const [keep,cut]=split(covered,test);
          if(cut.length>=3&&area(cut)>eps)outside.push(cut);
          covered=keep;
          if(covered.length<3||area(covered)<eps)break;
        }
        if(covered.length<3||area(covered)<eps)remaining.push(poly);
        else remaining.push(...outside);
      }
      pieces=remaining;
      if(!pieces.length)break;
    }
    // The lower ridge staircase terminates against the west terrace at x=28.
    // Trim its skewed outer corner at the threshold of the separately built slab.
    if(f.id.startsWith('ridge-return-'))pieces=pieces.map(poly=>split(poly,p=>28-p[0])[0]).filter(p=>p.length>=3);
    if(f.id.startsWith('road-cave-'))pieces=pieces.flatMap(poly=>{
      const [approach,pastMouth]=split(poly,p=>76.1-p[0]);
      const [aboveSouth]=split(pastMouth,p=>68.35-p[2]);
      const [inside]=split(aboveSouth,p=>p[2]-63.75);
      return [approach,inside].filter(p=>p.length>=3&&area(p)>eps);
    });
    // Excise asphalt beneath the two planted spurs. Leaving a buried
    // horizontal face inside the granite would create isolated bot nodes.
    if(f.z1>80&&f.z0<88)for(const verge of verges){
      const side=Math.sign(edge(verge[0],verge[1],verge[2]));
      pieces=pieces.flatMap(poly=>{
        let inside=poly;
        const outside=[];
        for(let i=0;i<verge.length&&inside.length>=3;i++){
          const a=verge[i],b=verge[(i+1)%verge.length];
          const [keep,cut]=split(inside,p=>side*edge(a,b,p));
          if(cut.length>=3&&area(cut)>eps)outside.push(cut);
          inside=keep;
        }
        return inside.length>=3&&area(inside)>eps?outside:[poly];
      });
    }
    for(let j=0;j<pieces.length;j++){
      const poly=pieces[j];
      for(let k=1;k+1<poly.length;k++){
        const tri=[poly[0],poly[k],poly[k+1]];
        if(area(tri)>eps)emit(f.id+'-'+j+'-'+k,tri,f.material,{normal:[0,1,0],surface:f.surface,collide:true});
      }
    }
  }
}

// A spruce shoot has a central woody leader with paired, finer lateral shoots.
// The transparent gaps and irregular outer needles remain present in mipmaps;
// the same texture serves every branch of every instanced pine in the forest.
function createSwitchbackNeedles(T) {
  const tile=document.createElement('canvas');
  tile.width=256;tile.height=256;
  const c=tile.getContext('2d'),size=tile.width;
  let seed=59623;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function line(x,y,X,Y,color,width) {
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  c.lineCap='round';c.lineJoin='round';
  line(128,255,128,5,'#6c6140',3);
  for(const side of [-1,1])for(let j=0;j<20;j++) {
    const t=j/20,cy=252-t*234;
    const span=(.16+.85*Math.sin(Math.pow(t*.95+.07,.80)*Math.PI))*(.83+random()*.22)*117;
    const drop=14+18*Math.sin(t*3.14)+random()*4;
    const tipX=128+side*span,tipY=cy-drop;
    line(128,cy,tipX,tipY,'#435332',3.2);
    for(let k=0;k<13;k++){
      const u=k/13,px=128+side*span*u,py=cy-drop*u;
      const length=(1-u*.7)*(12+7*random());
      for(const flank of [-1,1]){
        const R=45+Math.floor(26*u+20*random()),G=61+Math.floor(28*u+23*random()),B=36+Math.floor(17*u+17*random());
        const color='rgb('+R+','+G+','+B+')';
        const ex=px+side*(length*.70),ey=py+flank*length*.72-4;
        line(px,py,ex,ey,color,2.2);
        line(px+side*2,py,ex+side*2,ey-3,color,1.25);
      }
    }
  }
  // The narrow triangular leader forms a pointed crown even against open sky.
  for(let j=0;j<23;j++){
    const y=j*3.1+3,r=j/23*10;
    line(128,y,128-r,y-4,'#56754d',2.3);line(128,y,128+r,y-5,'#677b4c',2.4);
  }
  const texture=new T.CanvasTexture(tile);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const m=new T.MeshStandardMaterial({name:'switchback-spruce-needles',map:texture,color:0xffffff,
    roughness:.91,side:T.DoubleSide,alphaTest:.22,vertexColors:true});
  return m;
}
function growSwitchbackFir(draw,bark,needles,variant,distant) {
  const phase=.58+variant*2.02,branches=distant?7:(variant===1?9:10);
  const h=7;
  draw.lathe(bark,0,0,0,[[0,.16],[.25,.14],[1.4,.103],[3.8,.065],[5.8,.028],[6.85,.004]],7,phase);
  const uv=[[.5,0],[0,.54],[.50,1],[1,.54]];
  function spray(root,az,length,width,dy,sag,shade) {
    const c=Math.cos(az),s=Math.sin(az),[x,y,z]=root;
    const p=(f,l,raise)=>[x+c*length*f-s*width*l,y+dy*f+raise,z+s*length*f+c*width*l];
    const p0=p(0,0,0),p1=p(.51,-1,-sag),p2=p(1,0,0),p3=p(.51,1,-sag);
    // A raised longitudinal spine and two tilted flanks read as a hanging
    // evergreen bough from eye level as well as from above the canopy.
    if(distant){draw.face(needles,[p0,p1,p2,p3],[c*.12,1,s*.12],shade,uv);return;}
    const spine=p(.49,0,.09*length);
    draw.face(needles,[p0,p1,spine],[.12*c,1,.12*s],shade,[uv[0],uv[1],[.5,.54]]);
    draw.face(needles,[p1,p2,spine],[.12*c,1,.12*s],shade*.97,[uv[1],uv[2],[.5,.54]]);
    draw.face(needles,[p0,spine,p3],[.12*c,1,.12*s],shade,[uv[0],[.5,.54],uv[3]]);
    draw.face(needles,[p3,spine,p2],[.12*c,1,.12*s],shade*1.05,[uv[3],[.5,.54],uv[2]]);
  }
  const tiers=distant?12:16;
  for(let tier=0;tier<tiers;tier++){
    const u=tier/tiers,baseY=.64+u*6.33,spread=(1-u)*1.56+.20;
    const n=Math.round(branches+1-u*4);
    for(let j=0;j<n;j++){
      const az=j*Math.PI*2/n+tier*2.16+phase+.13*Math.sin(4.09*j+phase);
      const length=spread*(.76+.23*Math.sin(j*2.37+tier*.89+phase)+.11*Math.cos(j*3.42));
      const shoulder=[0,baseY+.28+.12*Math.sin(j+tier),0];
      const droop=length*(.30+.16*Math.sin(j+tier)),shade=.70+.33*u+.15*Math.sin(j*3.18+phase);
      spray(shoulder,az,length,length*.47,-droop,length*.25,shade);
      // Secondary lateral sprays alternate along the trunk, softening the
      // radial symmetry and filling the silhouette between each tier.
      if(distant)continue;
      for(const side of [-1,1]){
        const t=.42+side*.07;
        const fork=[length*t*Math.cos(az),shoulder[1]-droop*t+.04,length*t*Math.sin(az)];
        spray(fork,az+side*(.59+.11*Math.sin(j)),length*.67,length*.26,-droop*.68,length*.19,shade+.038);
      }
    }
  }
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3+phase;
    spray([0,6.78,0],a,.22,.11,.39,.022,1.14);
  }
}

// Survey geometry uses metre UVs. Inventory rocks use normalized UVs, so
// sample the same quarry finish in world metres for the small trail stones
// and the much larger, nonuniformly scaled cliff blocks.
function switchbackTalusMaterial(stone) {
  const m=stone.clone();
  m.name='switchback-glacial-granite';
  m.color.set(0xb7c1be);
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sbTalusP; varying vec3 sbTalusN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat4 sbWorld=modelMatrix;
      #ifdef USE_INSTANCING
      sbWorld=modelMatrix*instanceMatrix;
      #endif
      sbTalusP=(sbWorld*vec4(transformed,1.)).xyz;
      sbTalusN=normalize(mat3(sbWorld)*normal);
    `);
    s.fragmentShader='varying vec3 sbTalusP; varying vec3 sbTalusN;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 p=sbTalusP*.258;
      vec3 w=pow(abs(sbTalusN),vec3(4.0));w/=max(dot(w,vec3(1.0)),.001);
      vec3 stone=texture2D(map,p.yz).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
      float gr=dot(stone,vec3(.25,.54,.21));
      float seam=abs(sin(p.y*9.3+p.x*3.2+p.z*1.72+.63*sin(p.z*4.6)+.17*sin(p.x*16.)+stone.r*3.2));
      float silt=smoothstep(.65,.89,sin(p.x*1.67+p.y*.85)*cos(p.z*2.21))*smoothstep(.26,.85,sbTalusN.y);
      diffuseColor.rgb*=mix(stone,vec3(gr*.93,gr*.96,gr*.99),.65)*mix(.68,1.03,smoothstep(.01,.12,seam));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.22,.112),.42*silt);
    `);
  };
  m.customProgramCacheKey=()=>'switchback-glacial-granite-v1';
  return m;
}

// Seal the exposed perimeter *after* the overlapping uphill roads, pathways
// and pads have been cut to their shared visible top. Internal triangle edges
// and doorway joins must never generate walls through playable passages.
function encloseSwitchbackPaving(paving,face,terrainHeight) {
  const epsilon=1e-6,binSize=4,bins=new Map(),edgeCounts=new Map(),rim=[],normals=new Map();
  const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
  const mix=(a,b,t)=>a+(b-a)*t;
  const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const pointKey=p=>p.map(v=>Math.round(v*1e5)).join(',');
  const edgeKey=(a,b)=>{const p=pointKey(a),q=pointKey(b);return p<q?p+'|'+q:q+'|'+p;};
  const workKind=id=>id.startsWith('ascent-road')?'road':id.startsWith('lower-parking-apron')?'turnout':
    id.startsWith('motor-court')?'court':id.startsWith('ridge-bridge')||id.startsWith('pine-footbridge')?'bridge':'trail';
  const bin=(x,z)=>Math.floor(x/binSize)+','+Math.floor(z/binSize);
  let soleCount=0;
  for(const f of paving) {
    const [a,b,c]=f.points;
    const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];
    const det=cross(dx,dz,ex,ez);
    if(Math.abs(det)<epsilon)continue;
    f.kind=workKind(f.id);f.sign=Math.sign(det);
    f.bary=(x,z)=>{
      const px=x-a[0],pz=z-a[2],u=cross(px,pz,ex,ez)/det,v=cross(dx,dz,px,pz)/det;
      return [1-u-v,u,v];
    };
    f.height=(x,z)=>{const w=f.bary(x,z);return a[1]*w[0]+b[1]*w[1]+c[1]*w[2];};
    const xs=f.points.map(p=>Math.floor(p[0]/binSize)),zs=f.points.map(p=>Math.floor(p[2]/binSize));
    for(let x=Math.min(...xs);x<=Math.max(...xs);x++)for(let z=Math.min(...zs);z<=Math.max(...zs);z++){
      const key=x+','+z;
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(f);
    }
    for(let i=0;i<3;i++){
      const key=edgeKey(f.points[i],f.points[(i+1)%3]);edgeCounts.set(key,(edgeCounts.get(key)||0)+1);
    }
    const suspended=f.kind==='bridge',thick=suspended?.27:null;
    const bottom=f.points.map(([x,y,z])=>[x,suspended?y-thick:-6.5,z]);
    if(f.material==='asphalt'){
      face('ground-closure-pavement-soffit-'+soleCount,f.points.map(([x,y,z])=>[x,y-.34,z]),
        'concrete',{normal:[0,-1,0],collide:true,surface:'concrete'});
    }
    face('ground-closure-'+(suspended?'bridge-soffit-':'foundation-sole-')+(soleCount++),
      bottom,suspended?'cedar':'rock',{normal:[0,-1,0],collide:true,surface:suspended?'wood':'stone'});
  }
  // An unpaired edge may straddle several different neighbours at a T joint.
  // Split at the projected triangle intersections before deciding which
  // portion is a boundary. This also preserves the common curve at hairpins.
  for(const f of paving)if(f.bary)for(let j=0;j<3;j++) {
    const a=f.points[j],b=f.points[(j+1)%3];
    if(edgeCounts.get(edgeKey(a,b))>1)continue;
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    if(length<.0001)continue;
    const nx=dz/length*f.sign,nz=-dx/length*f.sign;
    const xf=t=>mix(a[0],b[0],t)+nx*.00018,zf=t=>mix(a[2],b[2],t)+nz*.00018;
    const cuts=[0,1],count=Math.ceil(length/.9),candidates=new Set();
    for(let k=0;k<=count;k++){
      const t=k/count;
      if(k>0&&k<count)cuts.push(t);
      for(const g of bins.get(bin(xf(t),zf(t)))||[])if(g!==f)candidates.add(g);
    }
    const spans=[];
    for(const g of candidates){
      const qa=g.bary(xf(0),zf(0)),qb=g.bary(xf(1),zf(1));
      let lo=0,hi=1;
      for(let n=0;n<3;n++){
        const delta=qb[n]-qa[n];
        if(Math.abs(delta)<epsilon){if(qa[n]<-epsilon)lo=2;}
        else if(delta>0)lo=Math.max(lo,-qa[n]/delta);
        else hi=Math.min(hi,-qa[n]/delta);
      }
      if(hi-lo<=epsilon)continue;
      cuts.push(lo,hi);spans.push({g,lo,hi});
    }
    cuts.sort((u,v)=>u-v);
    for(let n=1;n<cuts.length;n++){
      const lo=cuts[n-1],hi=cuts[n],t=(lo+hi)*.5;
      if((hi-lo)*length<.002)continue;
      const p=interpolate(a,b,lo),q=interpolate(a,b,hi),y=mix(a[1],b[1],t);
      const neighbours=spans.filter(s=>s.lo<=t&&s.hi>=t).map(s=>s.g);
      const close=neighbours.find(g=>Math.abs(g.height(xf(t),zf(t))-y)<.006);
      if(close)continue;
      let next=null,highest=-Infinity;
      for(const g of neighbours){
        const h=g.height(xf(t),zf(t));
        // A separate usable storey underneath a bridge is not a paving join.
        if(h>y+2.12||h<y-2.12)continue;
        if(h>highest){highest=h;next=g;}
      }
      if(highest>y+.001)continue;
      const base=p=>f.kind==='bridge'?Math.max(p[1]-.27,next?.height(p[0],p[2])??-Infinity):
        next?Math.min(p[1],next.height(p[0],p[2])):-6.5;
      rim.push({kind:f.kind,material:f.material,p,q,base,next,nx,nz});
      if(!next&&f.kind!=='bridge')for(const v of [p,q]){
        const key=pointKey(v),n=normals.get(key)||[0,0];n[0]+=nx;n[1]+=nz;normals.set(key,n);
      }
    }
  }
  function wall(id,p,q,P,Q,material,nx,nz) {
    const da=Math.abs(p[1]-P[1]),db=Math.abs(q[1]-Q[1]);
    if(Math.max(da,db)<.004)return;
    const points=db<epsilon?[p,q,P]:da<epsilon?[p,q,Q]:[p,q,Q,P];
    face(id,points,material,{normal:[nx,0,nz],collide:true,surface:material==='cedar'?'wood':'stone'});
  }
  const below=(p,h)=>[p[0],h,p[2]];
  rim.forEach(({kind,material,p,q,base,next,nx,nz},i)=>{
    const P=below(p,base(p)),Q=below(q,base(q));
    const road=['road','turnout','court'].includes(kind);
    const foundation=road?'fieldstone':kind==='bridge'?'cedar':material==='rock'?'rock':'soil';
    wall('ground-closure-'+kind+'-edge-'+i,p,q,P,Q,foundation,nx,nz);
    if(kind==='bridge'||next)return;
    const shoulder=p=>{
      const n=normals.get(pointKey(p))||[nx,nz],length=Math.hypot(...n)||1;
      const w=road?.53:.42,x=p[0]+w*n[0]/length,z=p[2]+w*n[1]/length;
      const land=terrainHeight(x,z);
      // A level gravel verge falls into grass. On a deep cut an exposed plinth
      // follows the terrain, keeping the top of the road visibly supported.
      const h=Math.min(p[1]-.036,Math.max(land-.035,terrainHeight(p[0],p[2])+.28));
      return {inner:below(p,h),outer:[x,land-.035,z]};
    };
    const a=shoulder(p),b=shoulder(q);
    const shoulderMaterial=road?'gravel':material==='soil'||material==='gravel'?'grass':'rock';
    for(const [n,points] of [[0,[a.inner,a.outer,b.outer]],[1,[a.inner,b.outer,b.inner]]])
      face('ground-closure-shoulder-'+i+'-'+n,points,shoulderMaterial,{normal:[nx*.20,1,nz*.20],collide:true,noNav:true,surface:road?'gravel':'dirt'});
    if(road){
      const trim=p=>{
        const t=Math.min(p[1],terrainHeight(p[0],p[2])+.34);
        return [[p[0]+nx*.011,t-.35,p[2]+nz*.011],[p[0]+nx*.011,t,p[2]+nz*.011]];
      };
      const [al,at]=trim(p),[bl,bt]=trim(q);
      face('ground-closure-kickplate-'+i,[at,bt,bl,al],'trim',{normal:[nx,0,nz],collide:false});
    }
  });
}

export { buildSwitchbackLandscape, buildSwitchbackLandscapeProps, createSwitchbackNeedles, growSwitchbackFir, switchbackTalusMaterial };
