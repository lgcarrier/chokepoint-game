import { createWhiteoutProps, whiteoutPropHulls } from './whiteout-props.js';
import { decorateWhiteoutCaveMouths } from './whiteout-mouths.js';

// Whiteout is a continuous surveyed snowfield. Upper and lower traffic share X/Z
// only at the bridge; the cave ceiling is a separate, closed rock formation.
function createWhiteoutLayout() {
  const faces=[],boxes=[],trees=[],crates=[],paths=[],pads=[],connections=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const hash=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);};
  const snow='snow',trail='snow_pine_trail',ice='ice',caveIce='ice_cave_reverb';
  const O='spawn_spec_ops_ridge',M='spawn_mercs_valley',A='site_a_crash',B='site_b_village',
    W='west_forest_trail',D='mid_suspension_bridge',R='mid_frozen_ravine',SW='ravine_west_switchback',
    SE='ravine_east_switchback',C='east_ice_caves',N='north_ridge_connector';
  const anchors={
    [O]:[45,4,14],[M]:[51,-5,89],[A]:[20,4.5,27],[B]:[84.6,4,22.5],[W]:[18,1,58],
    [D]:[51.5,3.3,40],[R]:[51,-6,61],[SW]:[36,-1,53],[SE]:[65,-1,54],
    [C]:[84,-2,62],[N]:[34,4.25,20],
  };
  function pad(x0,z0,x1,z1,y,edge=2.7) {pads.push({x0,z0,x1,z1,y,edge});}
  pad(5,12,30,36,4.5);pad(73,9,96,35,4);pad(38,8,51.5,17.7,4);
  pad(34,84,71,96,-5);pad(31.8,38.2,34,41.8,4);pad(69,38.2,71.5,41.8,4);
  function path(id,width,points,surface=snow) {
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2];
      paths.push({id,width,a,b,dx,dz,length2:dx*dx+dz*dz,surface});
    }
    return points;
  }
  const west=path(W,3.35,[anchors[M],[36,-5,85],[26,-4.6,79],[19,-3.1,72],
    [22,-1.7,65],anchors[W],[14,2.3,49],[19,3.4,43],[19,4.5,36],anchors[A]],trail);
  const approach=path(O,3,[anchors[O],[39.5,4,22],[36,4,29],[35,4,34],[32.5,4,40]]);
  const ridge=path(N,3,[anchors[O],anchors[N],[32,4.5,26],anchors[A]]);
  // The northern saddle skirts the head of the glacier; the stream starts in
  // a crevasse below its south face, leaving the high camp walkable from OPS.
  const saddle=path('north-saddle',2.55,[anchors[O],[49,4,9.5],[53.5,4.65,6.8],[59.5,5.2,7.5],
    [64,5.7,10],[67,5.45,15],[71,4.5,18],[74,4,19],anchors[B]]);
  const crashDeck=path(A,2.9,[[33,4,40],[28,4.5,38],anchors[A]]);
  const campDeck=path(B,3.1,[[70,4,40],[72,4,35],anchors[B]]);
  const river=path(R,4.1,[[51,-5,86],[50,-5.9,79],[53,-6,70],anchors[R],
    [49,-6,53],[52,-6,41],[55,-6,30],[57,-6,17]],ice);
  const westClimb=path(SW,2.25,[anchors[R],[42,-6,65],[37,-4.8,62],[32.6,-2.9,58],
    anchors[SW],[39,.6,50],[34.3,2.6,46],[32.5,4,40]]);
  const eastClimb=path(SE,2.2,[anchors[R],[56,-5.7,57.5],[61.7,-4.2,58.5],[65.8,-2.45,57],
    anchors[SE],[62.8,.3,50.5],[68.7,2.1,46],[70,4,40],[72,4,35],anchors[B]]);
  const caveRoute=path(C,3.65,[[84,4,34],[85,3.55,38],[87,2.45,44],[83,1.25,50],
    [80.5,-.35,55],[82.2,-1.3,58],anchors[C],[85,-3.05,68],[83,-4.1,74],[84,-4.7,78]],caveIce);
  const southCave=path('south-cave',3.2,[anchors[M],[66,-5,87],[76,-5,84],[84,-4.7,78]]);
  const caveExit=path('north-cave',2.9,[[84,4,34],anchors[B]]);
  const sideCave=path('river-cave',2.9,[anchors[R],[58,-5.8,63],[64,-5.5,63],[71,-4.45,63],
    [76,-3.65,62],[81,-2.7,62],anchors[C]],caveIce);
  path('south-river',3.8,[anchors[M],river[0]]);
  const bridgeAt=x=>4-.7*Math.sin(Math.PI*clamp((x-34)/35));
  const westEnd=[35.125,bridgeAt(35.125),40.375],eastEnd=[67.375,bridgeAt(67.375),40.375];
  function link(from,to,via){connections.push({from,to,via});}
  link(O,N,[]);link(N,A,[ridge[2]]);link(O,D,[...approach.slice(1),westEnd]);
  link(D,B,[eastEnd,...campDeck.slice(0,-1)]);link(D,A,[westEnd,...crashDeck.slice(0,-1)]);
  link(M,W,west.slice(1,5));link(W,A,west.slice(6,-1));link(M,R,river.slice(0,3));
  link(R,SW,westClimb.slice(1,4));link(SW,D,[...westClimb.slice(5),westEnd]);
  link(R,SE,eastClimb.slice(1,4));link(SE,B,eastClimb.slice(5,-1));
  link(M,C,[...southCave.slice(1),...caveRoute.slice(7,-1).reverse()]);
  link(R,C,sideCave.slice(1,-1));link(C,B,[...caveRoute.slice(0,6).reverse()]);
  link(O,B,saddle.slice(1,-1));
  const spawns={OPS:[[44.3,4,12.1],[45.8,4,10.4],[46.4,4,14.5],[47.5,4,12.5],[47.9,4,13.8]],
    MRC:[[48,-5,93.2],[49,-5,91],[51,-5,89.5],[53,-5,91.6],[54.5,-5,93.3]]};
  const xyz=([x,y,z])=>({x,y,z});
  const volume=(a,b)=>({min:xyz(a),max:xyz(b)});
  const sites={A:volume([12,4.37,22],[24,6.65,34]),B:volume([78,3.87,16],[90,6.15,28])};
  const buyZones={OPS:[volume([38,3.75,8],[52,6.3,18])],MRC:[volume([35,-5.25,84],[70,-2.7,96])]};
  const zones=[
    [O,'North Ridge Outpost',38,6,54,23,3.4,8],[M,'South Pine Valley',34,82,71,96,-6,0],
    [A,'Cargo Plane Crash',5,12,31,38,3.7,10],[B,'Arctic Rescue Village',72,8,96,35,3.3,10],
    [W,'West Pine Forest Trail',6,38,31,84,-6,8],[D,'Suspension Bridge',32,37.8,71,42.2,2.8,9],
    [SW,'West Canyon Switchback',29,40,44,67,-6.4,7],[SE,'East Cliff Switchback',57,36,73,68,-6.4,7],
    [C,'Subterranean Ice Caves',76,34,93,80,-5.7,9],[R,'Frozen River Ravine',40,5,63,84,-7.5,-2],
    [N,'North Ridge Trail',28,12,42,30,3,9],
  ].map(([id,name,x,z,X,Z,y0,y1])=>({id,name,min:[x,z],max:[X,Z],y0,y1,anchor:anchors[id]}));
  const chokes={pine_ridge_bend:[16,1.62,53.5],suspension_bridge:anchors[D],village_cave_exit:caveRoute[1],east_cliff_bend:anchors[SE]};

  // Cut the routes into the actual heightfield. The adjacent shelves can rise
  // well above the player while the surveyed trail has a continuous grade.
  function geology(x,z){
    const spine=53.4+3.6*Math.cos(z*.071+.4)+1.5*Math.sin(z*.14);
    const bank=Math.abs(x-spine);
    const seam=1.6*Math.sin(z*.17+x*.12)+1.4*Math.cos(z*.29-x*.045)+.47*Math.sin(z*.6);
    const width=6.7+2*Math.sin(z*.117);
    const climb=smooth((bank-width+seam)/10);
    const bench=4.25-9.2*smooth((z-47)/41);
    const scar=(1.2*Math.sin(x*.65+z*.29)+.87*Math.cos(z*.74-x*.44))*(.25+climb*(1-climb)*5);
    const flow=-6+.16*Math.cos(.19*z+x*.53)+.15*Math.sin(.29*x-z*.34);
    let h=mix(flow,bench+scar+.95*Math.sin(x*.24+z*.17),climb);
    // Eroded granite separates the north ridge from the stream. The prow
    // physically blocks even standing views between the two spawn yards.
    h+=16.5*Math.exp(-(((x-45.7)/7.8)**2+((z-24.6)/8.3)**2));
    h+=8*Math.exp(-(((x-18)/7.5)**2+((z-65)/11)**2));
    h+=7*Math.exp(-(((x-71)/7)**2+((z-52)/12)**2));
    const relief=(d,height)=>height*(1-smooth(Math.max(0,d)/13));
    h+=relief(x,15+8*Math.sin(z*.103+.5)**2)+relief(100-x,13+6*Math.sin(z*.14)**2);
    h+=relief(z,11+8*Math.cos(x*.11)**2)*(1-smooth((8-bank)/6));
    h+=relief(100-z,8+7*Math.cos(x*.095)**2);
    return h;
  }
  const banks=whiteoutCanyonSurvey();
  function excavateCut(x,z,y){
    for(const {dir,survey} of banks){
      if(z<survey[0][0]||z>survey.at(-1)[0])continue;
      let i=1;while(i<survey.length-1&&z>survey[i][0])i++;
      const a=survey[i-1],b=survey[i],t=(z-a[0])/(b[0]-a[0]);
      const inward=dir*(mix(a[1],b[1],t)-x);
      if(inward< -11.5||inward>4.5)continue;
      // Take the old rounded terrain back from the joint face. The top of
      // the model closes this notch against the untouched hill on the rear.
      const strip=smooth((inward+11.5)/3.5)*(1-smooth((inward-1.6)/2.9));
      const ends=smooth((z-survey[0][0])/2.3)*smooth((survey.at(-1)[0]-z)/2.3);
      // The previous bank may crest several metres in front of the new
      // fault. Grade all the way across that zone to the level of the river.
      // Windblown snow and scree accumulate gently against the foot itself.
      const toe=1-smooth(Math.max(0,-inward)/3.2);
      const shore=-6.025+toe*(.24+.13*Math.sin(.41*z+dir)+.07*Math.cos(.21*z+1.3));
      y=mix(y,shore,strip*ends);
    }
    return y;
  }
  function survey(x,z){
    let best=Infinity,support=0,surface=snow;
    for(const p of pads){
      const dx=Math.max(p.x0-x,x-p.x1,0),dz=Math.max(p.z0-z,z-p.z1,0);
      const d=Math.hypot(dx,dz);
      if(d===0)return {y:p.y,surface:snow,margin:-2};
      if(d<best){best=d;support=p.y;surface=snow;}
    }
    for(const p of paths){
      const t=clamp(((x-p.a[0])*p.dx+(z-p.a[2])*p.dz)/p.length2);
      const d=Math.hypot(x-p.a[0]-p.dx*t,z-p.a[2]-p.dz*t)-p.width;
      if(d<best){best=d;support=mix(p.a[1],p.b[1],t);surface=p.surface;}
    }
    const blend=smooth(best/3.5);
    let y=mix(support,geology(x,z),blend);
    if(x>34&&x<69){
      // The middle section is open air on both sides of the deck, including
      // its approaches. Scour through the entire rock lip below the planks.
      const cut=1-smooth((Math.abs(z-40)-2.1)/5.2);
      const reach=Math.min(1,(x-34)/7.8,(69-x)/9.1);
      const bank=4-10.08*reach+.22*Math.sin(z*.59+x*.42)*reach*(1-reach);
      y=mix(y,Math.min(y,bank),cut);
    }
    return {y:excavateCut(x,z,y),surface:best>.45?snow:surface,margin:best};
  }
  const step=1.25,NX=80,vertices=[];
  for(let j=0;j<=NX;j++){
    const row=[];vertices.push(row);
    for(let i=0;i<=NX;i++){
      const x=i*step,z=j*step,s=survey(x,z);
      row.push([x,s.y,z]);
    }
  }
  function bedAt(x,z){
    const i=Math.max(0,Math.min(NX-1,Math.floor(x/step))),j=Math.max(0,Math.min(NX-1,Math.floor(z/step)));
    const tx=clamp(x/step-i),tz=clamp(z/step-j);
    const a=vertices[j][i][1],b=vertices[j][i+1][1],c=vertices[j+1][i+1][1],d=vertices[j+1][i][1];
    return tx>tz?a+(b-a)*tx+(c-b)*tz:a+(c-d)*tx+(d-a)*tz;
  }
  function face(id,points,material,normal,surface,options={}){
    const f={id,points,material,normal,surface,...options};
    faces.push(f);return f;
  }
  const canyonGeology=buildWhiteoutCanyonBanks(banks,bedAt,bridgeAt,face,hash);
  const rockBins=new Map();
  for(const f of canyonGeology.faces){
    for(let k=Math.floor(Math.min(...f.points.map(p=>p[2]))/2);k<=Math.floor(Math.max(...f.points.map(p=>p[2]))/2);k++){
      if(!rockBins.has(k))rockBins.set(k,[]);
      rockBins.get(k).push(f.points);
    }
  }
  function groundAt(x,z){
    const base=bedAt(x,z);
    if(x<35||x>72)return base;
    let top=base;
    for(const [a,b,c] of rockBins.get(Math.floor(z/2))||[]){
      const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],den=bx*cz-bz*cx;
      if(Math.abs(den)<1e-7)continue;
      const dx=x-a[0],dz=z-a[2],u=(dx*cz-dz*cx)/den,v=(bx*dz-bz*dx)/den;
      if(u>=0&&v>=0&&u+v<=1)top=Math.max(top,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
    }
    return top;
  }
  for(let j=0;j<NX;j++)for(let i=0;i<NX;i++){
    const a=vertices[j][i],b=vertices[j][i+1],c=vertices[j+1][i+1],d=vertices[j+1][i];
    for(const p of [[a,c,b],[a,d,c]]){
      const x=(p[0][0]+p[1][0]+p[2][0])/3,z=(p[0][2]+p[1][2]+p[2][2])/3,s=survey(x,z);
      const dx=p[1][0]-p[0][0],dz=p[1][2]-p[0][2],dy=p[1][1]-p[0][1];
      const ex=p[2][0]-p[0][0],ez=p[2][2]-p[0][2],ey=p[2][1]-p[0][1];
      const slope=Math.hypot(dy*ez-dz*ey,dx*ey-dy*ex)/(step*step);
      const riverbed=s.surface===ice||(z<79&&s.y< -5.85&&Math.abs(x-53)<13&&s.surface!==caveIce);
      const mat=s.surface===caveIce&&caveAt(x,s.y+1,z)?'caveFloor':riverbed?'ice':slope>.75+.15*Math.sin(z*.4+x*.3)?'cliffRock':'snow';
      const main=caveSection(z),side=sideSection(x);
      const onCaveApron=z>34.5&&z<78.2&&Math.abs(x-main.x)<7;
      const onSideApron=x>=68&&x<84.5&&Math.abs(z-side.z)<7;
      const insideMain=onCaveApron&&Math.abs(x-main.x)<2.6;
      const insideBranch=onSideApron&&Math.abs(z-side.z)<2;
      const abutment=x>34&&x<69&&Math.abs(z-40)<2.8&&s.y>-.5;
      const caveRock=(onCaveApron||onSideApron)&&!insideMain&&!insideBranch;
      face('snowfield',p,mat,[0,1,0],s.surface,{noNav:s.margin>.6||caveRock||abutment,shade:1});
    }
  }
  // Beyond the playable cirque, triangular spurs spread laterally across
  // the range. The river valleys at the north and south stay open to the sky.
  for(let side=0;side<4;side++){
    const horizontal=side>1,negative=side===0||side===2;
    function profile(v){
      const x=horizontal?v:negative?0:100,z=horizontal?(negative?0:100):v;
      const base=groundAt(x,z),phase=v*.106+side*2.31,low=side===3;
      const pass=horizontal?.27+.73*smooth(Math.abs(v-53)/25):1;
      const prominence=pass*(low?1.6:3.3)*(1.5+Math.cos(phase)+1.4*Math.sin(v*.17+.7)**2);
      const spread=10+7*Math.sin(phase*.68)+4*Math.cos(phase*1.61);
      const out=(distance,height,bend=0)=>horizontal?[x+bend,height,z+(negative?-distance:distance)]:
        [x+(negative?-distance:distance),height,z+bend];
      return [out(0,base),out(spread*.23,base+.36*prominence,Math.sin(phase)*.9),
        out(spread*.72,base+.89*prominence,1.5*Math.sin(phase*1.3)),
        out(spread+2.2*Math.sin(v*.46),base+prominence,1.7*Math.sin(phase*.8)),
        out(spread+4,base+.65*prominence,2*Math.sin(phase)),
        out(spread+9,base-.44*prominence-3,2*Math.cos(phase)),
        out(spread+15,-15,Math.sin(phase)*3)];
    }
    const inward=horizontal?[0,.6,negative?1:-1]:[negative?1:-1,.6,0];
    for(let v=0;v<100;v+=1.25){
      const a=profile(v),b=profile(v+1.25);
      for(let k=0;k<a.length-1;k++){
        const hint=k<3?inward:[-inward[0],.7,-inward[2]];
        face('perimeter-strata',[a[k],a[k+1],b[k+1],b[k]],'cliffRock',hint,'stone',{noNav:true});
      }
    }
  }
  // Wind-scoured granite erratics stand clear of the trail cores. Each tip,
  // fracture face and crown has the same contact geometry as its visible rock.
  const talus=[];
  for(let k=0;k<165;k++){
    const x=3+94*hash(k,382),z=4+92*hash(k,524),s=survey(x,z);
    const radius=.61+1.58*hash(k,227);
    if(s.margin<radius+1.6||s.margin>radius+10|| (x>58&&z>32&&z<79)||
      (x>29&&x<74&&Math.abs(z-40)<4)||talus.some(([a,b])=>Math.hypot(x-a,z-b)<4.2))continue;
    talus.push([x,z,radius]);
    const y=groundAt(x,z),rz=radius*(.77+.55*hash(k,116)),h=radius*(.95+1.06*hash(k,613));
    const sides=8+(k%3),phase=hash(k,883)*Math.PI*2;
    const rings=[[],[],[],[]];
    for(let n=0;n<sides;n++){
      const theta=phase+n*2*Math.PI/sides,r=.85+.26*hash(k,n*17);
      const dx=radius*r*Math.cos(theta),dz=rz*r*Math.sin(theta);
      const px=x+dx,pz=z+dz;
      rings[0].push([px,Math.min(groundAt(px,pz),y)-.27,pz]);
      rings[1].push([x+dx*1.03,y+h*(.35+.22*hash(k,n+15)),z+dz]);
      rings[2].push([x+dx*.77+.16,y+h*(.72+.19*hash(k,n+56)),z+dz*.79]);
      rings[3].push([x+dx*.53+.20,y+h*(.88+.12*hash(k,n+23)),z+dz*.57]);
    }
    for(let n=0;n<sides;n++){
      const j=(n+1)%sides,theta=phase+(n+.5)*2*Math.PI/sides;
      const normal=[Math.cos(theta),.3,Math.sin(theta)];
      for(let k=0;k<3;k++){
        const a=rings[k],b=rings[k+1];
        face('talus',[a[n],a[j],b[j],b[n]],k===2?'snow':'cliffRock',normal,'stone',{noNav:true,shade:.95});
      }
      face('talus-cap',[rings[3][n],rings[3][j],[x+.2,y+h*1.02,z]],'snow',[0,1,0],'stone',{noNav:true});
    }
  }
  function caveSection(z){
    for(let i=1;i<caveRoute.length;i++){
      const a=caveRoute[i-1],b=caveRoute[i];
      if(z<=b[2] || i===caveRoute.length-1){
        const t=clamp((z-a[2])/(b[2]-a[2]));return {x:mix(a[0],b[0],t),y:mix(a[1],b[1],t)};
      }
    }
  }
  function sideSection(x){
    for(let i=1;i<sideCave.length;i++){
      const a=sideCave[i-1],b=sideCave[i];
      if(x<=b[0] || i===sideCave.length-1){
        const t=clamp((x-a[0])/(b[0]-a[0]));return {z:mix(a[2],b[2],t),y:mix(a[1],b[1],t)};
      }
    }
  }
  function caveAt(x,y,z){
    const main=caveSection(z),side=sideSection(x);
    return (z>=35.5&&z<=77.4&&Math.abs(x-main.x)<4.5&&y>main.y-.55&&y<main.y+4.8)||
      (x>=69&&x<=84&&Math.abs(z-side.z)<3.4&&y>side.y-.55&&y<side.y+4.6);
  }

  // Cut a gallery through solid bedrock. Cross sections carry the physical
  // intrados, the outside strata, and an ice foot along each floor contact.
  function vault(branch,stations){
    const main=branch==='main',radius=main?4.05:3.2,normal=(w,h)=>main?[w,h,0]:[0,h,w];
    const rings=stations.map((v,k)=>{
      const s=main?caveSection(v):sideSection(v);
      const point=(l,h)=>main?[s.x+l,s.y+h,v]:[v,s.y+h,s.z+l];
      const rumple=j=>.17*Math.sin(k*.92+j*3.18)+.12*Math.cos(k*1.9-j*.7);
      const r=radius+rumple(0),crown=(main?4.6:4.3)+rumple(3);
      const form=[[-r,-.55],[-r+.12,1.35+rumple(1)],[-r*.82,2.70+rumple(2)],
        [-r*.43,crown-.38],[.04,crown],[r*.49,crown-.51],[r*.83,2.77+rumple(5)],[r-.10,1.26],[r,-.55]];
      const outerWidth=main?9.3+2.5*Math.sin(v*.223):6.8;
      const eastToe=main?groundAt(s.x+outerWidth+4.6,v)-s.y-.25:-1.2;
      const outside=[[ -outerWidth,-1.2],[-outerWidth+.6,3.2+rumple(1)*4],
        [-r-1.1,crown+2.3+rumple(2)*5],[-r*.38,crown+4.6+rumple(3)*6],
        [r*.55,crown+4.2+rumple(4)*7],[r+3.1,crown+1.8+rumple(6)*5],[outerWidth+(main?4.6:1),eastToe]];
      return {inner:form.map(([l,h])=>point(l,h)),outer:outside.map(([l,h])=>point(l,h)),point,r};
    });
    for(let k=0;k<rings.length-1;k++){
      const a=rings[k],b=rings[k+1],lo=stations[k],hi=stations[k+1];
      const opening=main&&lo>=58&&hi<=66;
      for(let n=0;n<8;n++){
        // At the confluence the western vault springs from the branch roof;
        // the two rock bores enclose one continuous space.
        if(opening&&n<3)continue;
        const outward=n<4?1:-1;
        face(branch+'-lining',[a.inner[n],a.inner[n+1],b.inner[n+1],b.inner[n]],
          n<2||n>5?'caveWall':'caveVault',normal(outward*(Math.abs(3.5-n)/3.5),-Math.min(1,(4-Math.abs(3.5-n))*.45)),
          'ice',{shade:.84+.12*hash(k,n),sectionShell:n>=2});
      }
      for(let n=0;n<6;n++){
        if((opening&&n<3)||(!main&&lo>=76))continue;
        face(branch+'-mountain',[a.outer[n],a.outer[n+1],b.outer[n+1],b.outer[n]],
          n===2||n===3?'snow':'cliffRock',normal(n<3?-1:1,n===0||n===5?.12:1),'stone',{noNav:true,sectionShell:n>=1});
      }
      for(const dir of [-1,1]){
        if(opening&&dir===-1)continue;
        const toe=(s,base)=>s.point(dir*(s.r-.09),base);
        face(branch+'-wall-kickplate',[toe(a,0),toe(a,.35),toe(b,.35),toe(b,0)],'darkIce',normal(-dir,0),null,{sectionShell:dir===1});
      }
    }
    // Close the tunnel portal with a jagged collar only. The bore stays open.
    for(const k of [0,rings.length-1]){
      if(!main&&k===rings.length-1)continue;
      const r=rings[k],hint=main?[0,0,k?1:-1]:[k?1:-1,0,0];
      for(let n=0;n<8;n++){
        const j=Math.round(n*6/8),q=Math.round((n+1)*6/8);
        const corners=[r.inner[n],r.inner[n+1],r.outer[q]];
        if(j!==q)corners.push(r.outer[j]);
        face(branch+'-portal',corners,'cliffRock',hint,'stone',{noNav:true,sectionShell:n>=2});
      }
    }
  }
  vault('main',[35.5,38,40,42,44,46,48,50,52,54,56,58,60,62,64,66,68,70,72,74,76,77.4]);
  vault('side',[69,71,73.5,76,78,80,81.5]);

  const junction=[[75.6,2.26,58.6],[82.6,2.65,58.4],[83.1,2.05,66.2],[75.6,2.55,66.1]];
  face('junction-vault',junction,'caveVault',[0,-1,0],'ice',{sectionShell:true});
  face('junction-mountain',junction.map(([x,y,z])=>[x,y+4.1,z]),'snow',[0,1,0],'stone',{noNav:true,sectionShell:true});

  // Use the same sag curve for the top planks, lower slab and cable anchors.
  for(const [x,X] of [[32.8,34],[69,70.2]]){
    face('bridge-sill',[[x,4,38.22],[x,4,41.78],[X,4,41.78],[X,4,38.22]],
      'bridgeWood',[0,1,0],'wood');
  }
  for(let i=0;i<70;i++){
    const x=34+i*.5,X=x+.5,y=bridgeAt(x),Y=bridgeAt(X),w=1.78;
    const top=[[x,y,40-w],[x,y,40+w],[X,Y,40+w],[X,Y,40-w]];
    face('bridge-planks',top,'bridgeWood',[0,1,0],'wood',{shade:.78+.21*hash(i,3)});
    face('bridge-soffit',top.map(([a,b,c])=>[a,b-.19,c]),'timber',[0,-1,0],'wood');
    for(const dir of [-1,1])face('deck-edge',[[x,y,40+dir*w],[X,Y,40+dir*w],
      [X,Y-.19,40+dir*w],[x,y-.19,40+dir*w]],'timber',[0,0,dir],'wood');
  }
  for(const dir of [-1,1]){
    const z=40+dir*1.77;
    for(let i=0;i<14;i++){
      const x=34+i*2.5,X=x+2.5;
      const y=bridgeAt(x),Y=bridgeAt(X);
      // The top wire has an actual narrow collision profile. The ravine
      // remains visible between separate vertical hangers and the deck.
      const p=[[x,y+1.002,z],[X,Y+1.002,z],[X,Y+1.077,z],[x,y+1.077,z]];
      face('rope-contact',p,'rope',[0,0,dir],'metal',{render:false});
    }
    for(let i=0;i<=7;i++){
      const x=34+i*5,y=bridgeAt(x);
      boxes.push({id:'deck-rail-post',min:[x-.085,y-.12,z-.08],max:[x+.085,y+1.11,z+.08],surface:'wood'});
    }
  }
  function fitsFir(x,z,r){
    const h=groundAt(x,z);
    return Math.max(...[[r,0],[-r,0],[0,r],[0,-r]].map(([dx,dz])=>Math.abs(groundAt(x+dx,z+dz)-h)))<.72*r;
  }
  function trunk(x,z,h,v){
    const y=groundAt(x,z);trees.push({x,y,z,h,v,angle:hash(x,z)*6.28});
    const r=.155*h/7;
    boxes.push({id:'fir-'+trees.length,min:[x-r,y-.3,z-r],max:[x+r,y+h*.89,z+r],surface:'wood'});
  }
  for(let k=0;k<600;k++){
    const x=1.4+97*hash(k,7),z=2+96*hash(k,21),s=survey(x,z);
    const forest=x<32&&z>36||z>79||x<10||z<10||x>94;
    if(!forest||!fitsFir(x,z,.75)||s.margin<.95||talus.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.23)|| (x>76&&z<79&&z>34) || trees.some(t=>Math.hypot(t.x-x,t.z-z)<2.45))continue;
    if(x>3&&x<31&&z>11&&z<38||x>71&&x<98&&z>7&&z<37)continue;
    trunk(x,z,3.7+6.2*hash(k,77),k%3);
  }
  // Seed family groups along the road shoulders and the margins of the
  // south clearing, including the playable snow. Keep each route core open.
  for(let k=0;k<1500;k++){
    const x=1.7+95.7*hash(k,844),z=6+91*hash(k,560);
    const forest=x<30&&z>36, valley=z>80&&(z>93||x<43||x>59);
    if(!(forest||valley)||!fitsFir(x,z,.78)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.62)||
      talus.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.28)||
      spawns.MRC.some(p=>Math.hypot(x-p[0],z-p[2])<3.5)||
      Math.hypot(x-39,z-88)<3.2)continue;
    const clear=paths.every(p=>{
      const t=clamp(((x-p.a[0])*p.dx+(z-p.a[2])*p.dz)/p.length2);
      return Math.hypot(x-p.a[0]-p.dx*t,z-p.a[2]-p.dz*t)>2.27;
    });
    if(clear)trunk(x,z,3.7+6.55*hash(k,677),k%3);
  }
  // Match exposure to the actual outer cave triangles at each X/Z. Keeping
  // the roof list independent of collision prevents snow inside an ice gallery.
  const roofs=faces.filter(f=>f.id.endsWith('-mountain'));
  function exposedHeightAt(x,z){
    let h=groundAt(x,z);
    if(x>=34 && x<=69 && Math.abs(z-40)<=1.78)h=Math.max(h,bridgeAt(x));
    if((x>58&&x<100&&z>34&&z<79))for(const f of roofs){
      const p=f.points;
      for(let i=1;i<p.length-1;i++){
        const a=p[0],b=p[i],c=p[i+1],dx=x-a[0],dz=z-a[2],ex=b[0]-a[0],ez=b[2]-a[2],fx=c[0]-a[0],fz=c[2]-a[2],den=ex*fz-ez*fx;
        if(Math.abs(den)<1e-5)continue;
        const u=(dx*fz-dz*fx)/den,v=(ex*dz-ez*dx)/den;
        if(u>=0&&v>=0&&u+v<=1)h=Math.max(h,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
      }
    }
    return h;
  }
  for(const p of new Set([...Object.values(anchors),...connections.flatMap(e=>e.via),...Object.values(chokes)])){
    if(p===anchors[D]||p===eastEnd||p===westEnd)continue;
    p[1]=groundAt(p[0],p[2]);
  }
  const props=createWhiteoutProps();
  const hulls=whiteoutPropHulls(props);
  boxes.push(...hulls);
  for(const p of props.filter(p=>p.kind==='crate')){
    const h=hulls.find(h=>h.id===p.id+'-body');
    crates.push(volume(h.min,h.max));
  }
  // Bedrock around the survey connects to the distant mountains. Four
  // physical walls prevent movement into the noninteractive backdrop.
  for(const [id,min,max] of [
    ['west',[-.6,-25,-.6],[.12,50,100.6]],['east',[99.88,-25,-.6],[100.6,50,100.6]],
    ['north',[0,-25,-.6],[100,50,.12]],['south',[0,-25,99.88],[100,50,100.6]]])
    boxes.push({id:'outside-'+id,min,max,surface:'stone'});
  const layout={props,anchors,chokes,connections,zones,spawns,sites,buyZones,crates,faces,boxes,trees,
    bridgeAt,groundAt,exposedHeightAt,caveAt,caveSection,sideSection,canyonGeology};
  layout.mouths=decorateWhiteoutCaveMouths(layout);
  return layout;
}

function addWhiteoutCollision(physics,layout){
  const batches=new Map();
  function polygon(p,normal,surface,noNav=false){
    const key=surface+'-'+noNav;
    if(!batches.has(key))batches.set(key,{surface,noNav,vertices:[]});
    const out=batches.get(key).vertices;
    for(let k=1;k<p.length-1;k++){
      const a=p[0],b=p[k],c=p[k+1],u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
      const dot=(u[1]*v[2]-u[2]*v[1])*normal[0]+(u[2]*v[0]-u[0]*v[2])*normal[1]+(u[0]*v[1]-u[1]*v[0])*normal[2];
      out.push(...a,...(dot<0?c:b),...(dot<0?b:c));
    }
  }
  for(const f of layout.faces)if(f.surface)polygon(f.points,f.normal,f.surface,f.noNav);
  for(const b of layout.boxes){
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    if(b.render===false){
      physics.addBox(b.min,b.max,{surface:b.surface,tag:b.id,bulletOnly:!!b.bulletOnly,playerOnly:!!b.playerOnly});
      if(!b.bulletOnly)polygon([[x,Y+.035,z],[X,Y+.035,z],[X,Y+.035,Z],[x,Y+.035,Z]],[0,-1,0],b.surface);
      continue;
    }
    const vertices=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
    // Obstacle faces prevent walking through cover. Only the inaccessible
    // top is excluded from bot pathfinding; all faces remain solid for play.
    for(const [ids,n] of [[[0,1,2,3],[0,-1,0]],[[4,5,6,7],[0,1,0]],[[0,1,5,4],[0,0,-1]],
      [[3,2,6,7],[0,0,1]],[[0,3,7,4],[-1,0,0]],[[1,2,6,5],[1,0,0]]])
      polygon(ids.map(i=>vertices[i]),n,b.surface||'stone',n[1]>0);
  }
  for(const {surface,noNav,vertices} of batches.values())
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface,{noNav});
  physics.build();return {crates:layout.crates};
}
// Continuous banks follow the fracture direction through several metres of
// relief. Sections are ordered from ice to crest. Successive courses slide
// along the joint, so opposing walls have distinct inclined buttresses.
function whiteoutCanyonSurvey(){
  // Z, riverward toe X, brow elevation. Tight pairs are erosion cuts
  // between major blocks at the north ridge and the two bridge abutments.
  return [
    {name:'west',dir:1,survey:[
      [15.5,52.1,2.7],[17.8,51.8,4.5],[20.4,50.6,5.3],[22.9,49.8,7.2],
      [23.7,48.9,6.5],[25.6,50.2,7.6],[28.8,49.4,6.1],[29.5,48.0,5.15],
      [31.7,48.0,5.65],[33.8,46.4,4.8],[36.3,45.1,4.45],[37.2,43.4,3.65],
      [39.9,43.0,2.72],[42.5,44.2,3.06],[43.4,42.6,3.44],[46.7,43.2,3.02],
      [48.3,44.4,3.38],[50.4,44.2,2.61],[51.5,42.65,1.58],[53.6,43.8,1.41],
      [55.8,43.95,.61],[57.5,42.7,-.74],[59.75,41.25,-4.82]]},
    {name:'east',dir:-1,survey:[
      [16.5,63.95,2.45],[19.3,64.6,3.65],[21.6,63.15,4.72],[24.9,63.8,5.23],
      [26.1,64.9,4.28],[27.15,63.1,4.31],[29.5,62.7,5.33],[32.8,60.9,4.05],
      [34.9,60.95,4.48],[36.1,61.8,3.43],[38.7,60.55,2.72],[41.4,59.5,2.84],
      [43.3,59.7,3.31],[44.15,61.45,2.44],[45.6,60.0,2.53],[48.6,58.25,2.12],
      [50.4,57.45,.99],[51.3,58.6,.08],[53.0,58.1,-1.61],[55.1,57.8,-5.55]]},
  ];
}

function buildWhiteoutCanyonBanks(banks,bedAt,deckAt,face,hash){
  const ledges=[],contacts=[],facets=[];
  let ledgeCount=0,snowFaces=0,steepFaces=0,talusFans=0;
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(const {name,dir,survey} of banks){
    const seed=name==='east'?39:85;
    const west=name==='west';
    const chuteWindows=west?[[32,3.4],[46.1,3.8],[55.9,2.6]]:[[26.5,3.1],[42.9,4.0],[52.3,2.7]];
    const chuteAt=z=>Math.max(...chuteWindows.map(([centre,span])=>{
      const t=Math.max(0,1-Math.abs(z-centre)/span);
      return t*t*(3-2*t);
    }));
    const sections=survey.map(([z,toe,crest],i)=>{
      const h=crest+6.18,width=name==='east'?1.3:1;
      const grit=(j)=>hash(seed+i*3,17*j+4)-.5;
      // Shift the upper end of each fracture along strike. Tight hollows
      // lean with their neighbours instead of breaking into separate posts.
      const rake=(name==='west'?-1:1)*(.7+.45*Math.sin(.24*z+seed));
      const pt=(back,y,along)=>[toe-dir*back,y,z+along];
      const chute=chuteAt(z);
      const base=pt(-.28-1.35*chute,-6.78,0);
      const toeShelf=pt(.25+grit(1)*.85-1.05*chute,-5.40+grit(3)*.68+.7*chute,rake*.10);
      const seam=h*(name==='west'?.46+.16*Math.sin(z*.12):.27+.11*Math.sin(z*.22)) - 6;
      const step=width*(.81+.87*Math.cos(z*.25+.7)+.29*grit(5))*(1-chute*.84);
      const ledgeToe=pt(-.18+grit(5)*.72+chute*.7,seam,rake*.44+chute*.7);
      const ledgeBack=pt(.04+grit(5)*.64+Math.max(.055,step)+chute*.8,seam+.06+grit(6)*.12,rake*.51+chute*.8);
      const browBack=.56+width+grit(8)*.97+.47*Math.sin(z*.31)+chuteAt(z+(west?1.35:-1.5))*2.9;
      const upperSeamY=seam+(crest-seam)*(.39+.19*Math.cos(z*.13+seed));
      const knuckle=pt(browBack-.82+grit(9)*.93+chute*.4,upperSeamY,rake*.74+chute*.7);
      const brow=pt(browBack-.57+grit(10)*.59,crest-.23,rake);
      const innerBrow=pt(browBack+.63+grit(10)*.33,crest+.08+grit(12)*.31,rake*1.04);
      // Fold the top into the natural grade before reaching the authored
      // path behind it. Narrow the west bench beside the two hairpins.
      const back=browBack+(name==='west'&&z>46?1.6:3.4);
      const join=pt(back,0,rake*.64);
      join[1]=bedAt(join[0],join[2])-.035;
      const result=[base,toeShelf,ledgeToe,ledgeBack,knuckle,brow,innerBrow,join];
      for(const p of result){
        if(Math.abs(p[2]-40)<2.34&&p[0]>34&&p[0]<69)p[1]=Math.min(p[1],deckAt(p[0])-.44);
      }
      // Taper the terminal slabs down to the existing terrain.
      if(i===0||i===survey.length-1)for(const p of result)p[1]=Math.min(p[1],bedAt(p[0],p[2])-.045);
      return result;
    });
    function panel(id,points,material,hint,surface){
      // Real triangles retain the crease between the two halves of a warped
      // panel. The same triangles provide cast shadows and hull contacts.
      for(let j=1;j+1<points.length;j++){
        const tri=[points[0],points[j],points[j+1]],a=tri[0],b=tri[1],c=tri[2];
        const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
        const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],len=Math.hypot(...n);
        if(len<.0001)continue;
        const sign=n.reduce((q,v,k)=>q+v*hint[k],0)<0?-1:1;
        const normal=n.map(v=>v/len*sign);
        facets.push(face(id,tri,material,normal,surface,{noNav:true,bank:name}));
        if(id==='canyon-fracture'&&Math.abs(normal[1])<.34)steepFaces++;
        if(id==='canyon-snow-pocket'||id==='canyon-apron')snowFaces++;
      }
    }
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      for(let k=0;k<a.length-1;k++){
        const shelf=k===2||k>=5;
        const hint=shelf?[dir*.15,1,0]:[dir,.025,0];
        const points=[a[k],b[k],b[k+1],a[k+1]];
        if(k>=5){
          // Continuous snowpack from the brow back into the snowy terrace.
          // World-space snow and mineral shading follow the actual slope.
          panel('canyon-crest',points,'snow',hint,'stone');
        }else if(k===4){
          const upperA=mix(a[k],a[k+1],.81-.28*chuteAt(a[k+1][2]));
          const upperB=mix(b[k],b[k+1],.87-.22*chuteAt(b[k+1][2]));
          panel('canyon-fracture',[a[k],b[k],upperB,upperA],'canyonGranite',hint,'stone');
          panel('canyon-crest',[upperA,upperB,b[k+1],a[k+1]],'snow',hint,'stone');
        }else panel(shelf?'canyon-shelf':'canyon-fracture',points,'canyonGranite',hint,'stone');
      }
      // Ice bonds to the first 0.35 m of exposed granite at river level.
      // Slice each toe from its own river grade so the band follows the
      // rock and the changing bank height across an inclined joint.
      if(i>1&&i<sections.length-1){
        function toeBand(section){
          const p=section[0],q=section[1],r=section[2],base=bedAt(p[0],p[2]);
          const at=y=>{
            const lo=y<=q[1]?p:q,hi=y<=q[1]?q:r;
            const t=Math.max(0,Math.min(1,(y-lo[1])/Math.max(.001,hi[1]-lo[1])));
            const v=mix(lo,hi,t);v[0]+=dir*.014;return v;
          };
          return [at(base),at(base+.35)];
        }
        const [al,ah]=toeBand(a),[bl,bh]=toeBand(b);
        face('canyon-ice-foot',[al,ah,bh,bl],'darkIce',[dir,0,0],null,{shade:2.7+.35*hash(i,seed)});
        // Slumped granular ice and scree obscure most of the dark patina
        // where the river abuts bedrock. The front lip beds into the river.
        const skirt=(lo,hi)=>{
          const t=.5+.34*Math.sin(lo[2]*.34+dir)+.1*Math.cos(lo[2]*.9);
          const back=mix(lo,hi,Math.min(.98,Math.max(.17,t)));
          back[0]+=dir*.027;
          const reach=.35+.73*t;
          const front=[back[0]+dir*reach,0,back[2]+.13*Math.sin(lo[2]*.38)];
          front[1]=bedAt(front[0],front[2])-.045;
          const middle=mix(front,back,.57);middle[1]+=.042*t;
          return [back,middle,front];
        };
        const la=skirt(al,ah),lb=skirt(bl,bh);
        for(let j=0;j<2;j++)panel('canyon-apron',[la[j],lb[j],lb[j+1],la[j+1]],'snow',[dir*.3,1,0],'stone');
      }
      if(i%3===0&&i<sections.length-2){
        const point=a[1].map((v,k)=>v*.32+b[1][k]*.25+b[2][k]*.43);
        contacts.push({bank:name,point,outward:[dir,0,0]});
      }
    }
    // Interpolate along the actual tilted courses. The apron, flakes and
    // pockets begin inside the bedrock and occupy its existing toe space.
    function sectionAt(z){
      let i=1;while(i<survey.length-1&&z>survey[i][0])i++;
      const f=Math.min(1,Math.max(0,(z-survey[i-1][0])/(survey[i][0]-survey[i-1][0])));
      return sections[i-1].map((p,k)=>mix(p,sections[i][k],f));
    }
    function sampleWall(station,t,projection){
      const r=sectionAt(station),y=r[0][1]+(r[5][1]-r[0][1])*t;
      let k=1;while(k<5&&r[k][1]<y)k++;
      const f=Math.max(0,Math.min(1,(y-r[k-1][1])/Math.max(.002,r[k][1]-r[k-1][1])));
      const p=mix(r[k-1],r[k],f);p[0]+=dir*projection;return p;
    }
    // Joint-bounded inclined buttresses cross the horizontal shelves.
    // Each has a broad root, a narrow shoulder and a torn, slanted crown.
    const blades=west?[[27.1,3.8,1.05,2.1],[39.6,4.4,1.64,-2.3],[50.4,3.1,.97,-1.4]]:
      [[23.1,4.3,1.42,-2.5],[35.1,3.8,1.33,1.9],[46.4,4.4,1.58,2.2]];
    for(const [z,w,rear,dip] of blades){
      const bands=[[.015,0,1.0],[.27,.23,.91],[.63,.68,.67],[.85,1,.37]];
      const rows=bands.map(([v,t,scale])=>{
        const mid=z+t*dip,left=mid-w*scale*.59,right=mid+w*scale*.41;
        const heel=sampleWall(left,v,-.16),toe=sampleWall(right,v,-.13);
        const ridge=sampleWall(mid-w*.1,v+.025,rear*(.35+.67*Math.sin(.39+t*2.28)));
        return [heel,ridge,toe];
      });
      for(let j=1;j<rows.length;j++){
        const lo=rows[j-1],hi=rows[j];
        panel('canyon-fracture',[lo[0],lo[1],hi[1],hi[0]],'canyonGranite',[dir,.05,-.42],'stone');
        panel('canyon-fracture',[lo[1],lo[2],hi[2],hi[1]],'canyonGranite',[dir,.05,.6],'stone');
      }
      const lip=rows.at(-1),cap=sampleWall(z+dip+.25,.92,-.12);
      panel('canyon-crest',[lip[0],lip[1],cap],'snow',[0,1,0],'stone');
      panel('canyon-crest',[lip[1],lip[2],cap],'snow',[0,1,0],'stone');
    }

    // The couloirs fill old joints on an oblique line. Each fan blends into
    // an upper hollow and tapers to its own melt line across the frozen shore.
    for(const [centre,span] of chuteWindows){
      const rows=[];
      for(const [v,w,advance,drift] of [[.006,.39,.75,-.9],[.11,.78,1.05,-.69],[.36,.88,.76,-.42],
        [.59,.60,.69,-.07],[.79,.48,.44,.48],[.96,.29,.17,1.12]]){
        const pieces=[];
        for(const u of [-1,-.53,-.08,.42,1]){
          const s=centre+drift*(west?1:-1)+u*span*w;
          const curve=1-Math.pow(Math.abs(u),1.4);
          pieces.push(sampleWall(s,v,-.12+(advance+.15*Math.sin(v*6+s))*curve));
        }
        if(rows.length){
          const low=rows.at(-1);
          for(let i=1;i<pieces.length;i++)
            panel('canyon-apron',[low[i-1],low[i],pieces[i],pieces[i-1]],'snow',[dir,.48,0],'stone');
        }
        rows.push(pieces);
      }
    }

    // A pocket of snow feathers to a point at either end of a sheltered
    // ledge. Six curved sections replace the straight-ended white strips.
    const pockets=west?[[22.3,2.1],[28.3,1.7],[35.7,1.65],[43.6,2.4],[53.3,1.95]]:
      [[20.9,1.7],[30.9,2.25],[37.4,1.6],[44.6,1.5],[49.9,2.05]];
    for(const [centre,half] of pockets){
      let last;
      for(const u of [-1,-.78,-.38,.03,.49,.85,1]){
        const s=sectionAt(centre+u*half),p=s[2],q=s[3],width=Math.hypot(q[0]-p[0],q[2]-p[2]);
        const bell=Math.max(.014,1-u*u), rows=[];
        const land=Math.min(1,width/.62);
        for(const [fraction,lift] of [[-.08,.01],[.24,.22],[.60,.14],[.89,.012]]){
          const v=mix(p,q,.51+(fraction-.51)*bell);
          v[0]+=dir*.065*bell*land;v[1]+=.013+bell*lift*land;rows.push(v);
        }
        if(last)for(let i=1;i<rows.length;i++)panel('canyon-snow-pocket',[last[i-1],last[i],rows[i],rows[i-1]],'snow',[0,1,0],'snow');
        last=rows;
      }
      ledgeCount++;
    }

    const fans=west?[[25.1,2.8,1.58],[39.9,3.45,2.06],[53.5,2.67,1.88]]:
      [[28.7,3.29,1.82],[44.5,3.7,2.25],[50.8,2.2,1.29]];
    for(const [centre,half,reach] of fans){
      let last;
      function fanPoint(u,t){
        const ring=sectionAt(centre+u*half);
        const p=mix(ring[0],ring[1],.59);
        const bell=Math.max(0,1-u*u);
        p[0]+=dir*(-.36+t*(reach+.23*Math.sin(u*8))*bell);
        // The crest embeds into the foot of the cliff. The lowest edge
        // interpenetrates the ice, leaving no suspended scree apron.
        p[1]=(-6.17+bell*(1-t)**1.42*(1.37+.24*Math.sin(u*7+centre)));
        p[2]+=.32*t*bell;return p;
      }
      for(const u of [-1,-.76,-.49,-.2,.17,.53,.8,1]){
        const row=[0,.36,.67,1].map(t=>fanPoint(u,t));
        if(last)for(let i=1;i<row.length;i++)
          panel('canyon-apron',[last[i-1],last[i],row[i],row[i-1]],'snow',[dir*.48,1,0],'stone');
        last=row;
      }
      // A few grounded, jointed slabs at different attitudes, from the
      // largest at the head to the small chips deposited along the ice.
      const stones=[[-.50,.22,.57],[.17,.23,.78],[.4,.68,.38],[-.19,.70,.43],
        [.56,.48,.27],[-.42,.86,.20],[.02,.92,.16]];
      for(let j=0;j<stones.length;j++){
        const [u,t,r]=stones[j],o=fanPoint(u,t),theta=seed*.29+j*2.17;
        const rings=[[],[],[]];
        for(let k=0;k<6;k++){
          const a=theta+k*Math.PI/3,scale=(.8+.34*hash(seed+j,k+13))*r;
          const dx=scale*.70*Math.cos(a),dz=scale*1.36*Math.sin(a);
          rings[0].push([o[0]+dx,o[1]-.42*r-.11,o[2]+dz]);
          rings[1].push([o[0]+dx*1.07,o[1]+r*(.27+.12*hash(j,k)),o[2]+dz]);
          rings[2].push([o[0]+dx*.73+.20*r,o[1]+r*(.53+.23*Math.sin(a+.7)),o[2]+dz*.69]);
        }
        for(let k=0;k<6;k++){
          const n=(k+1)%6,a=theta+(k+.5)*Math.PI/3;
          for(let layer=0;layer<2;layer++)panel('canyon-fracture',
            [rings[layer][k],rings[layer][n],rings[layer+1][n],rings[layer+1][k]],
            'canyonGranite',[Math.cos(a),.14,Math.sin(a)],'stone');
        }
        panel('canyon-shelf',rings[2],'canyonGranite',[0,1,0],'stone');
      }
      talusFans++;
    }
    ledges.push({bank:name,sections:sections.length,crest:sections.map(p=>p[5]),toe:sections.map(p=>p[0])});
  }
  // Project the horizontal probes onto the outermost skin, including the
  // flake or snow chute wherever it covers the sidewall behind it.
  for(const sample of contacts){
    const {bank,point,outward:[dir]}=sample;
    for(const f of facets){
      if(f.bank!==bank)continue;
      const [a,b,c]=f.points,by=b[1]-a[1],bz=b[2]-a[2],cy=c[1]-a[1],cz=c[2]-a[2],den=by*cz-bz*cy;
      if(Math.abs(den)<1e-7)continue;
      const dy=point[1]-a[1],dz=point[2]-a[2],u=(dy*cz-dz*cy)/den,v=(by*dz-bz*dy)/den;
      if(u<0||v<0||u+v>1)continue;
      const x=a[0]+u*(b[0]-a[0])+v*(c[0]-a[0]);
      if(dir*x>dir*point[0])point[0]=x;
    }
  }
  return {banks:ledges,faces:facets,contactSamples:contacts,snowShelves:ledgeCount,talusFans,snowFaces,steepFaces};
}

export { addWhiteoutCollision, createWhiteoutLayout };
