import { addNocturneRoomFittings } from './nocturne-houses.js';
import { addNocturneStreetCover } from './nocturne-street-cover.js';

// Metres, Y up, north at decreasing Z. The mesh, collision, round objectives
// and navigation all consume this layout, including the holes in each floor.
function createNocturneLayout() {
  const boxes = [], ramps = [], buildings = [], houses = [], portals = [], props = [], rails = [];
  const footprints = [];
  const foundation = -4;
  const point = ([x,y,z]) => ({x,y,z});
  const volume = (min,max) => ({min:point(min), max:point(max)});

  function box(id,min,max,material,options = {}) {
    const brush = {id,min,max,material,render:true,...options};
    boxes.push(brush);
    return brush;
  }
  function patch(x0,z0,x1,z1,height) {
    footprints.push({x0,z0,x1,z1,height});
  }
  function floor(id,x0,z0,x1,z1,y,material='cobble',bottom=foundation) {
    patch(x0,z0,x1,z1,()=>y);
    return box(id,[x0,bottom,z0],[x1,y,z1],material);
  }
  function deck(id,x0,z0,x1,z1,y,material='wood') {
    return floor(id,x0,z0,x1,z1,y,material,y-.22);
  }
  function slope(id,x0,z0,x1,z1,axis,ya,yb,material='cobble',stairs=true) {
    const grade=(x,z)=>ya+(yb-ya)*(axis==='x'?(x-x0)/(x1-x0):(z-z0)/(z1-z0));
    const top=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>[x,grade(x,z),z]);
    const base=top.map(([x,y,z])=>[x,y-.2,z]);
    const polys=[{points:top,normal:[0,1,0]},{points:base,normal:[0,-1,0]}];
    const outward=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      polys.push({points:[top[i],base[i],base[j],top[j]],normal:outward[i]});
    }
    ramps.push({id,min:[x0,Math.min(ya,yb),z0],max:[x1,Math.max(ya,yb),z1],axis,ya,yb,material,polys,stairs});
    patch(x0,z0,x1,z1,grade);
  }
  function wall(id,min,max,material='limestone',trimBases=[min[1]]) {
    return box(id,min,max,material,{wall:true,cap:true,trimBases});
  }
  // Break the facade into solid masonry around genuine storey-specific doors
  // and windows. A lintel high above the floor does not receive a kickplate.
  function facade(id,axis,fixed,u0,u1,y0,y1,openings,floors,material='plaster',thickness=.42) {
    const breaks=[...new Set([u0,u1,...openings.flatMap(([a,b])=>[a,b])])].sort((a,b)=>a-b);
    function piece(a,b,lo,hi) {
      if(hi<=lo+.001)return;
      const min=axis==='x'?[fixed-thickness/2,lo,a]:[a,lo,fixed-thickness/2];
      const max=axis==='x'?[fixed+thickness/2,hi,b]:[b,hi,fixed+thickness/2];
      const section=wall(id+'-'+a+'-'+lo,min,max,material,floors.filter(y=>y>=lo-.01&&y+.35<=hi+.01));
      if(floors.some(y=>Math.abs(y-hi)<.015))section.cap=false;
    }
    for(let k=1;k<breaks.length;k++) {
      const a=breaks[k-1],b=breaks[k],cuts=openings.filter(([l,r])=>a>=l&&b<=r).sort((p,q)=>p[2]-q[2]);
      let y=y0;
      for(const cut of cuts) {piece(a,b,y,cut[2]);y=Math.max(y,cut[3]);}
      piece(a,b,y,y1);
    }
  }
  function rail(id,a,b) {
    rails.push({id,a,b});
    const min=a.map((v,i)=>Math.min(v,b[i])),max=a.map((v,i)=>Math.max(v,b[i]));
    for(const [h,half] of [[.15,.0365],[.98,.06]])
      box(id+'-rail-'+h,[min[0]-half,min[1]+h-half,min[2]-half],[max[0]+half,max[1]+h+half,max[2]+half],'wood',{render:false,cap:true});
    const count=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.64));
    for(let i=0;i<=count;i++) {
      const [x,y,z]=a.map((v,axis)=>v+(b[axis]-v)*i/count);
      const w=i===0||i===count?.07:.035;
      box(id+'-post-'+i,[x-w,y,z-w],[x+w,y+1.01,z+w],'wood',{render:false,cap:true});
    }
  }
  function portal(id,axis,position,width,height,depth,rise=Math.min(width*.36,height*.36,height-2.14),ring=.27) {
    portals.push({id,axis,position,width,height,depth,rise,ring});
    const spring=height-rise;
    for(const side of [-1,1]) {
      const [x,y,z]=position, offset=side*(width+ring)/2;
      const cx=axis==='z'?x+offset:x,cz=axis==='z'?z:z+offset;
      const w=axis==='z'?ring:depth+.04,d=axis==='z'?depth+.04:ring;
      box(id+'-jamb-'+side,[cx-w/2,y,cz-d/2],[cx+w/2,y+spring,cz+d/2],'limestone',{render:false,cap:true});
    }
  }
  function landmark(id,kind,x,y,z,w,h,d,material='wood',yaw=0) {
    props.push({id,kind,position:[x,y,z],size:[w,h,d],yaw});
    const lo=[x-w/2,y,z-d/2],hi=[x+w/2,y+h,z+d/2];
    if(kind==='stall') {
      // Four uprights, a counter, and a canopy leave a clear space under the awning.
      box(id+'-counter',lo,[hi[0],y+.94,hi[2]],material,{render:false,cap:true});
      box(id+'-canopy',[lo[0],y+h-.2,lo[2]],hi,material,{render:false,cap:true});
      for(const a of [lo[0]+.12,hi[0]-.12])for(const b of [lo[2]+.12,hi[2]-.12])
        box(id+'-upright-'+a+'-'+b,[a-.06,y+.94,b-.06],[a+.06,y+h-.2,b+.06],material,{render:false,cap:true});
    } else if(kind!=='fountain')box(id+'-hull',lo,hi,material,{render:false,cap:true});
  }

  floor('village-bridge-court',34,82,66,95,0);
  floor('bridge-span',46.5,72,53.5,82,0,'cobble',-.42);
  floor('bridge-west-turn',10,79,34,89,0);
  floor('bridge-east-turn',66,79,85,89,0);
  floor('west-south-street',10,65,22,79,0);
  deck('west-cellar-lip',6,61,16,65,0,'cobble');
  deck('west-long-bend',6,42,22,61,0,'cobble');
  slope('west-long-rise',12,22,22,42,'z',3,0,'cobble',false);
  slope('garden-west-arch-rise',12,17,22,22,'z',4,3);
  floor('garden-west-arch',12,8,28,17,4,'gravel');
  floor('garden-west',28,4,47,14,4,'gravel');
  floor('garden-east',53,4,72,14,4,'gravel');
  floor('garden-path',47,4,53,9,4,'gravel');
  slope('garden-rear-entry',47,9,53,14,'z',4,3,'gravel');
  floor('east-garden-turn',72,8,85,18,4,'gravel');
  slope('olive-garden-rise',72,18,85,22,'z',4,3.5);
  floor('olive-upper-terrace',72,22,85,32,3.5);
  slope('olive-upper-stairs',72,32,85,44,'z',3.5,1.5);
  floor('olive-mid-terrace',72,44,85,60,1.5);
  slope('olive-lower-stairs',72,60,85,72,'z',1.5,0);
  floor('olive-lower-terrace',72,72,85,79,0);
  slope('olive-market-arch',64,52,72,58,'x',0,1.5);
  slope('manor-east-stair',68,19,72,26,'x',3,3.5,'limestone');

  // Central paving is cut around the cellar's top landing, so neither the
  // visible cobbles nor their collision seal the opening at the market.
  floor('square-main',34,48,64,66,0);
  floor('square-southeast',37,66,64,72,0);
  floor('square-cellar-north-cheek',34,66,37,67,0);
  floor('square-cellar-south-cheek',34,71,37,72,0);
  slope('square-upper-grade',34,42,64,48,'z',1.5,0,'cobble',false);
  slope('manor-front-steps',40,32,60,42,'z',3,1.5);
  slope('arcade-west-apron',32,32,40,34,'z',3,2.7);
  slope('arcade-southwest-apron',34,34,40,35,'z',2.7,2.55);
  slope('arcade-east-apron',60,32,68,35,'z',3,2.55);
  floor('manor-ground',32,14,68,32,3,'limestone');
  deck('manor-north-gallery',32,14,68,21.7,6.2);
  deck('manor-west-gallery',32,21.7,36.2,29,6.2);
  deck('manor-east-gallery',63.8,21.7,68,29,6.2);
  deck('manor-front-balcony',32,29,68,35,6.2);
  slope('manor-stair',38,21.7,42,29,'z',6.2,3,'wood');

  // Both stringers lead a capsule into the foot of the run. The first
  // standing tread is too high to mount by clipping its side diagonally.
  for(const x of [38,42])for(let step=0;step<5;step++) {
    const z=21.7+step*1.46,top=6.2-step*.64+.7;
    wall('manor-stair-cheek-'+x+'-'+step,[x-.14,3,z],[x+.14,top,z+1.46+(step===4?.3:0)],'wood',[3]);
  }

  const manorStoreys=[3,6.2];
  facade('manor-front','z',32,32,68,3,9.5,[[48,52,3,6.2],[34,37.5,6.2,8.9],[46,51,6.2,9.1],[61,65,6.2,8.9]],manorStoreys);
  facade('manor-back','z',14,32,68,3,9.5,[[48.25,51.75,3,6.05]],manorStoreys);
  facade('manor-east','x',68,14,32,3,9.5,[[20,24.5,3,6.2]],manorStoreys);
  facade('manor-west','x',32,14,32,3,9.5,[[29.2,31.8,6.2,9.05]],manorStoreys);
  rail('balcony-front',[32,6.2,35],[68,6.2,35]);
  rail('balcony-east',[68,6.2,32.15],[68,6.2,35]);
  for(const x of [34.4,39,45.4,54.6,61,66.8])
    wall('manor-arcade-pier-'+x,[x-.34,2.55,34.05],[x+.34,6.0,34.75]);
  for(const [x,w] of [[36.7,3.92],[42.2,5.72],[50,8.52],[57.8,5.72],[63.9,5.12]])
    portal('manor-arcade-'+x,'z',[x,3,34.4],w,3.0,.7);

  // The historic cellar opens from the long lane, market and apartment foyer.
  // Its roof is the thin floor slab actually walked on one storey above.
  floor('wine-vault-floor',16,42,34,72,-2.8,'darkStone');
  slope('west-cellar-descent',16,61,22,65,'x',0,-2.8,'darkStone');
  slope('market-cellar-stair',29,67,37,71,'x',-2.8,0,'darkStone');
  deck('cellar-vault-west-cover',16,65,22,72,0,'gravel');
  deck('cellar-vault-south-cover',22,66,29,72,0,'gravel');
  deck('cellar-market-mouth-a',29,66,34,67,0,'gravel');
  deck('cellar-market-mouth-b',29,71,34,72,0,'gravel');
  facade('cellar-west','x',16.05,42,72,-2.8,0,[[60.85,65.15,-2.8,0]],[-2.8,0],'darkStone');
  facade('cellar-north','z',42.05,16,34,-2.8,0,[],[-2.8,0],'darkStone');
  facade('cellar-east','x',33.9,42,72,-2.8,0,[[66.8,71.2,-2.8,0]],[-2.8,0],'darkStone');
  wall('market-cellar-stair-cheek',[29,-2.8,71],[34,0,71.47],'darkStone',[-2.8]);
  facade('cellar-end','z',71.92,16,34,-2.8,0,[],[-2.8,0],'darkStone');
  portal('cellar-vault','z',[26.8,-2.8,55.5],7,2.55,.45);

  for(const z of [49.1,52.5,55.8])portal('wine-rib-'+z,'z',[27,-2.8,z],8.9,2.53,.22,.32,.17);

  deck('apartments-north-ground',22,34,34,58,0);
  deck('apartments-foyer-west',22,58,27.3,66,0);
  deck('apartments-foyer-east',31.7,58,34,66,0);
  slope('cellar-apartment-stair',27.3,58,31.7,66,'z',0,-2.8,'darkStone');
  deck('apartments-first-landing',22,34,34,44,3.2);
  deck('apartments-first-hall',26.6,44,34,66,3.2);
  deck('apartments-first-south',22,54,26.6,66,3.2);
  slope('apartments-lower-flight',22.5,44,26.6,54,'z',3.2,0,'wood');
  deck('apartments-upper-front',22,34,34,44,6.2);
  deck('apartments-upper-south',22,54,34,66,6.2);
  deck('apartments-upper-west',22,44,27,54,6.2);
  deck('apartments-upper-east',31,44,34,54,6.2);
  slope('apartments-upper-flight',27,44,31,54,'z',3.2,6.2,'wood');
  wall('apartments-stair-stringer',[26.64,3.2,44.1],[27,5.75,53.9],'wood');
  const aptStoreys=[0,3.2,6.2];
  facade('apartments-east','x',34,34,66,0,9.2,[[55.5,58.5,0,2.75],[50,53,4.1,5.8],[40,43,7.1,8.7]],aptStoreys);
  facade('apartments-west','x',22,34,66,0,9.2,[],aptStoreys);
  facade('apartments-north','z',34,22,34,0,9.2,[[28.1,31.8,6.2,9]],aptStoreys);
  facade('apartments-south','z',66,22,34,0,9.2,[],aptStoreys);
  for(const [y,ceiling] of [[0,2.98],[3.2,5.98],[6.2,9.2]]) {
    const door=y+2.38;
    facade('apartment-bedrooms-'+y,'z',38,22.22,33.78,y,ceiling,
      [[23.5,26.6,y,door],[28.1,31.7,y,door]],[y],'plaster',.17);
    facade('apartment-bedroom-divider-'+y,'x',27.25,34.2,38,y,ceiling,[],[y],'plaster',.17);
    if(y===0)continue; // The ground-floor cellar flight runs through the south foyer.
    facade('apartment-sitting-room-'+y,'z',59,22.22,33.78,y,ceiling,[[26.2,30.3,y,door]],[y],'plaster',.17);
    facade('apartment-alcove-'+y,'x',26.5,59.08,65.8,y,ceiling,[[61.3,64,y,door]],[y],'plaster',.17);
    box('apartment-bed-'+y,[22.915,y,34.48],[24.365,y+.63,36.56],'wood',{render:false,cap:true});
    box('apartment-dresser-'+y,[29.525,y,64.97],[31.475,y+1.04,65.65],'wood',{render:false,cap:true});
  }
  // The bridge turns east into a door in the manor's west gallery.
  deck('apartments-balcony-crossing',28,29,32,34,6.2);
  rail('crossing-west',[28,6.2,29],[28,6.2,34]);
  rail('crossing-north',[28,6.2,29],[32,6.2,29]);

  function roof(id,x0,z0,x1,z1,eave,ridge,axis) {
    buildings.push({id,x0,z0,x1,z1,eave,ridge,axis});
    box(id+'-ceiling',[x0,eave,z0],[x1,eave+.18,z1],'wood',{cap:true});
  }
  roof('manor',32,14,68,32,9.5,13.6,'x');
  roof('apartments',22,34,34,66,9.2,12.1,'z');
  // The exterior normal of each shopfront defines a local coordinate frame.
  // Positive depth runs into the house; frontage coordinates increase along
  // the street. Alcoves have solid return walls and a clear way around them.
  function house(id,name,rect,base,eave,ridgeAxis,axis,sign,doorU,groundMaterial) {
    const [x0,z0,x1,z1]=rect,frontX=axis==='x';
    const minU=frontX?z0:x0,maxU=frontX?z1:x1;
    const depth=frontX?x1-x0:z1-z0;
    const front=frontX?(sign>0?x1:x0):(sign>0?z1:z0);
    const loc=(d,u,y=base)=>frontX?[front-d*sign,y,u]:[u,y,front-d*sign];
    const width=2.3,height=2.55,ceiling=Math.min(base+3.25,eave-.5);
    const pass=maxU-doorU>doorU-minU?1:-1;
    const nearCorner=pass>0?minU:maxU;
    const freeBay=Math.abs(nearCorner-doorU)-width/2-.55;
    const windowWidth=Math.min(1.8,freeBay);
    const windowU=doorU-pass*(width/2+.24+windowWidth/2);
    const sill=base+1.12,windowHeight=1.32;
    const doors=[[doorU-width/2,doorU+width/2,base,base+height],
      [windowU-windowWidth/2,windowU+windowWidth/2,sill,sill+windowHeight]];
    floor(id+'-room-floor',x0,z0,x1,z1,base,groundMaterial);
    for(const [face,fixed,lo,hi,normal] of [
      ['x',x0,z0,z1,-1],['x',x1,z0,z1,1],['z',z0,x0,x1,-1],['z',z1,x0,x1,1]
    ]) {
      const cuts=axis===face&&sign===normal?doors:[];
      facade(id+'-facade-'+face+'-'+normal,face,fixed,lo,hi,foundation,eave,cuts,[base],'plaster',.34);
    }
    box(id+'-room-ceiling',[x0,ceiling,z0],[x1,ceiling+.18,z1],'wood',{cap:true});

    // Cover the sightline from the door to the back room. The opening next
    // to the screen is wide enough for the actor and a following hostage.
    const split=depth*.49,tip=doorU+pass*.96,along=doorU+pass*2.12;
    const fixed=front-split*sign;
    facade(id+'-back-room',axis,fixed,Math.min(nearCorner,tip),Math.max(nearCorner,tip),
      base,ceiling,[],[base],'plaster',.2);
    const approach=loc(-1.65,doorU);
    approach[1]=spanAt(approach[0],approach[2]);
    const inside=loc(.92,doorU),turn=loc(split+1.02,along),hide=loc(depth-1.1,doorU);
    const furnitureWidth=Math.min(1.8,Math.abs(nearCorner-doorU)-1.15);
    const furnitureU=nearCorner+pass*(.32+furnitureWidth/2);
    const position=loc(depth-.63,furnitureU);
    const size=frontX?[.76,1.03,furnitureWidth]:[furnitureWidth,1.03,.76];
    const [fx,fy,fz]=position,[w,h,d]=size;
    box(id+'-display-hull',[fx-w/2,fy,fz-d/2],[fx+w/2,fy+h,fz+d/2],'wood',{render:false,cap:true});
    const room={
      id,name,base,ceiling,bounds:{min:[x0+.17,base,z0+.17],max:[x1-.17,ceiling,z1-.17]},
      entrance:{axis,sign,position:loc(0,doorU),width,height},
      window:{axis,sign,position:loc(0,windowU,sill),width:windowWidth,height:windowHeight},
      approach,inside,turn,hide,route:[approach,inside,loc(split-.86,along),turn,hide],
      furnishing:{position,size,axis,sign}
    };
    houses.push(room);
    roof(id,x0,z0,x1,z1,eave,eave+2.2,ridgeAxis);
    Object.assign(buildings.at(-1),{base,house:room});
  }
  house('west-winery','Rue Winery',[5,19,12,41],1.95,8.4,'z','x',1,29,'limestone');
  house('west-row-a','Shutter House',[1,42,6,60],0,7.6,'z','x',1,48,'wood');
  house('west-row-b','The Chandler',[3,65,10,80],0,6.7,'z','x',1,71,'wood');
  house('rue-end-house','Rue Corner House',[22,22,27.1,33],2.175,7.8,'z','x',-1,27.5,'wood');
  house('market-bakery','Market Bakery',[34,35.5,40,42],1.5,7,'x','z',1,37.2,'limestone');
  house('olive-villas','Olive Villa',[85,24,92,43],3.5,8.8,'z','x',-1,30,'wood');
  house('bistro','The Bistro',[64,60,72,74],0,6.5,'z','x',-1,65,'wood');
  house('olive-corner','Olive Corner',[64,37,72,52],1.5,7.8,'z','x',1,48,'limestone');

  function existingHouse(id,name,base,ceiling,entrance,window,points) {
    const b=buildings.find(b=>b.id===id);
    const room={id,name,base,ceiling,bounds:{min:[b.x0,base,b.z0],max:[b.x1,ceiling,b.z1]},
      entrance,window,approach:points[0],inside:points[1],turn:points.at(-2),hide:points.at(-1),route:points};
    Object.assign(b,{base,house:room});
    houses.push(room);
  }
  existingHouse('manor','Vigneron Manor',3,9.5,
    {axis:'z',sign:1,position:[50,3,32],width:4,height:3.2},
    {axis:'z',sign:1,position:[48.5,6.2,32],width:5,height:2.9},
    [[50,2.73,33.8],[50,3,30.25],[57.5,3,29.8],[64.5,3,27.85]]);
  existingHouse('apartments','Apartments',0,9.2,
    {axis:'x',sign:1,position:[34,0,57],width:3,height:2.75},
    {axis:'x',sign:1,position:[34,4.1,51.5],width:3,height:1.7},
    [[35.65,0,57],[32.1,0,57],[31.5,0,40.3],[25.2,0,40],[25.2,0,35.8]]);

  landmark('market-fountain','fountain',50,0,56,3.8,1.3,3.8,'limestone');
  landmark('awning-west','stall',40.7,0,60.8,3.4,2.5,1.8);
  landmark('awning-north','stall',55.7,0,49.2,3.4,2.5,1.8);
  landmark('awning-south','stall',54.9,0,65.1,3.4,2.5,1.8);
  landmark('bistro-radio-counter','counter',60,0,61,3.2,1.05,1);
  landmark('manor-wine','barrels',44.8,3,18,2.2,1.4,1.7);
  landmark('gallery-wine','crate',60.4,6.2,16.3,1.3,1.15,1.25);
  landmark('cellar-casks','barrels',19.8,-2.8,51.8,2.4,1.4,1.75);
  landmark('cellar-crate','crate',31.7,-2.8,45.2,1.6,1.3,1.2);
  landmark('east-wine','barrels',82,3.5,27,2.2,1.4,1.7);
  landmark('olive-lower-planter','planter',81,0,75.5,2.7,1.05,2.7,'limestone');
  landmark('olive-mid-planter','planter',81.6,1.5,49.6,2.7,1.05,2.7,'limestone');
  landmark('garden-west-tree','planter',33.2,4,8.3,2.3,.8,2.3,'limestone');
  landmark('garden-east-tree','planter',66.7,4,8.5,2.3,.8,2.3,'limestone');
  landmark('west-casks','barrels',8.5,0,52.9,1.7,1.35,1.5);

  // Build actual portal jambs and headers. Decorative voussoirs can follow
  // their spans without changing the clear opening used by the navigation.
  function streetArch(id,axis,fixed,u0,u1,opening,width,base,clear,depth=.8) {
    const l=opening-width/2,r=opening+width/2;
    facade(id,axis,fixed,u0,u1,base,base+clear+1.12,[[l,r,base,base+clear]],[base],'limestone',depth);
    portal(id,axis,axis==='x'?[fixed,base,opening]:[opening,base,fixed],width,clear,depth);
  }
  streetArch('olive-mid-arch','x',69.6,52,58,55,3.8,1.05,3.1);
  streetArch('olive-upper-arch','z',26.4,72,85,77.3,4.15,3.5,3.4);
  streetArch('west-garden-arch','x',25.3,8,17,12.6,4.2,4,3.45);
  streetArch('garden-east-gate','x',74,8,18,12.6,4,4,3.4);
  streetArch('cellar-west-arch','x',15.8,59,67,63,4.2,0,3.3);
  streetArch('east-manor-arch','x',70.6,19,26,22.4,3.7,3.3,3.2);

  // Detect the outside shoreline from support footprints. Long straight
  // edges get one parapet. On grades, half-metre courses track the street.
  function spanAt(x,z) {
    let highest=-Infinity;
    for(const p of footprints)if(x>=p.x0&&x<p.x1&&z>=p.z0&&z<p.z1) {
      const y=p.height(x,z);
      // An upper gallery or cellar roof is not the grade of the street below.
      if(y>highest)highest=y;
    }
    return highest;
  }
  // The renderer's south postern closes the lane beyond the extraction court.
  // Its limestone sill actually supports the player between the court and the
  // two timber leaves. The iron straps are on the scenic (south) faces.
  const gateX=50,gateZ=95.32,opening=[gateX-1.39,gateX+1.39];
  box('postern-sill',[opening[0],foundation,94.96],[opening[1],.08,95.48],'limestone',{render:false});
  for(const sign of [-1,1]) {
    const x=gateX+sign*1.67,l=gateX+(sign<0?-1.42:.02),r=gateX+(sign<0?-.02:1.42);
    const hidden={render:false,cap:true};
    box('postern-stone-jamb-'+sign,[x-.28,-.12,gateZ-.32],[x+.28,2.48,gateZ+.28],'limestone',hidden);
    box('postern-stone-cap-'+sign,[x-.35,2.46,gateZ-.41],[x+.35,2.62,gateZ+.33],'limestone',hidden);
    box('postern-leaf-'+sign,[l,.04,gateZ-.03],[r,2.05,gateZ+.11],'wood',hidden);
    for(const y of [.54,1.59])
      box('postern-strap-'+sign+'-'+y,[l+.04,y,gateZ+.115],[r-.04,y+.067,gateZ+.15],'iron',hidden);
  }
  // A movement-only curtain starts at the outside face of each parapet. Runs
  // only exist next to a void in the union of *all* support layers. A doorway,
  // an underpass or a bridge over another route can never generate a curtain
  // at their shared edge. Keep the underside of suspended walls open.
  const boundaryClips=[];
  function clip(horizontal,sign,line,lo,hi,bottom,offset=.32) {
    const axis=horizontal?2:0,along=2-axis, plane=line+sign*offset;
    const min=[0,bottom,0],max=[0,24,0];
    min[axis]=Math.min(plane,plane+sign*.22);max[axis]=Math.max(plane,plane+sign*.22);
    min[along]=lo;max[along]=hi;
    const previous=boundaryClips.at(-1);
    if(previous&&previous.axis===axis&&previous.min[axis]===min[axis]&&previous.max[axis]===max[axis]&&
       previous.max[along]===lo&&Math.abs(previous.min[1]-bottom)<.5) {
      previous.max[along]=hi;previous.min[1]=Math.min(previous.min[1],bottom);
    } else boundaryClips.push({axis,min,max});
  }
  for(const horizontal of [true,false])for(const sign of [-1,1])for(let line=0;line<=100;line+=.5) {
    let start=0,prev=null;
    for(let s=0;s<=100;s+=.5) {
      const at=v=>horizontal?spanAt(s+.25,line+v):spanAt(line+v,s+.25);
      const inside=at(-sign*.25),outside=at(sign*.25);
      const grade=Number.isFinite(inside)&&!Number.isFinite(outside)?Math.round(inside*10)/10:null;
      if(grade===prev)continue;
      if(prev!==null) {
        const a=line+(sign>0?0:-.32),b=a+.32;
        const spanSide=!horizontal&&(line===46.5||line===53.5)&&start>=72&&s<=82;
        const base=spanSide?-.42:foundation;
        const postern=horizontal&&sign===1&&line===95&&start<opening[0]&&s>opening[1];
        const spans=postern?[[start,opening[0]],[opening[1],s]]:[[start,s]];
        for(const [left,right] of spans) {
          const lo=horizontal?[left,base,a]:[a,base,left];
          const hi=horizontal?[right,prev+.89,b]:[b,prev+.89,right];
          wall('perimeter-'+(horizontal?'z':'x')+'-'+line+'-'+left,lo,hi,'limestone',[prev]);
          clip(horizontal,sign,line,left,right,prev+.86);
        }
        if(postern)clip(true,1,line,...opening,-.12,.5);
      }
      prev=grade;start=s;
    }
  }

  const anchors={
    spawn_ct_bridge:[50,0,87], manor_ground:[49,3,24], manor_mezzanine:[53,6.2,19.1],
    rear_garden:[50,4,7], market_square:[47,0,54.8], manor_parvis:[50,2.25,37],
    apartments_block:[28.8,3.2,42], grande_rue_west:[13.4,0,53],
    wine_cellar:[25.5,-2.8,55], olive_alley_east:[76.3,1.5,54], manor_cellar_stair:[70,3.25,22.4]
  };
  const zones=[
    ['spawn_ct_bridge','Village Bridge',34,82,66,95],['manor_ground','Vigneron Manor',32,14,68,32],
    ['manor_mezzanine','Manor Gallery',32,14,68,35],['rear_garden','Rear Garden',28,4,72,14],
    ['market_square','Market Square',34,42,64,72],['manor_parvis','Manor Parvis',40,32,60,42],
    ['apartments_block','Apartments',22,34,34,66],['grande_rue_west','Grande Rue',6,22,22,84],
    ['wine_cellar','Wine Cellar',16,42,34,72],['olive_alley_east','Olive Alley',72,22,85,82],
    ['manor_cellar_stair','East Manor Stair',68,19,72,26]
  ].map(([id,name,x0,z0,x1,z1])=>({id,name,min:[x0,z0],max:[x1,z1],anchor:anchors[id]}));
  const connections=[];
  function link(from,to,...via) {connections.push({from,to,via});}
  link('spawn_ct_bridge','grande_rue_west',[34.6,0,82.9],[14.2,0,82],[14,0,66],[13.5,0,62.8]);
  link('spawn_ct_bridge','market_square',[50,0,81],[50,0,72],[47,0,64]);
  link('spawn_ct_bridge','olive_alley_east',[65.5,0,82.8],[76.3,0,81],[76.3,0,72],[76.3,1.5,60]);
  link('grande_rue_west','wine_cellar',[13.5,0,62.8],[16,0,63],[23,-2.8,63]);
  link('wine_cellar','market_square',[26,-2.8,68.9],[29,-2.8,69],[37,0,69],[44,0,67]);
  link('wine_cellar','apartments_block',[25.3,-2.8,67.4],[29.5,-2.8,66],[29.5,0,58],[25,0,55],[24.5,3.2,43.6]);
  link('market_square','apartments_block',[35.4,0,57],[32.8,0,57],[25,0,55],[24.5,3.2,43.6]);
  link('apartments_block','manor_mezzanine',[29,3.2,44],[29,6.2,54.5],[24.5,6.2,55.5],[24.5,6.2,40],
    [29.8,6.2,35.5],[29.8,6.2,30.6],[33.6,6.2,30.6],[34.5,6.2,20]);
  link('grande_rue_west','rear_garden',[16.7,0,42.1],[17,3,22],[17,4,13],[25.3,4,12.6],[42,4,8]);
  link('market_square','manor_parvis',[47,0,48],[50,1.5,41.9]);
  link('manor_parvis','manor_ground',[50,3,32],[50,3,29]);
  link('manor_ground','manor_mezzanine',[40,3,29.7],[40,6.2,21.5]);
  link('olive_alley_east','market_square',[72,1.5,55],[69.6,1.05,55],[64,0,55],[55,0,53]);
  link('olive_alley_east','manor_cellar_stair',[77.3,1.5,44],[77.3,3.5,31.5],[77.3,3.5,26.4],[77.3,3.5,22.4]);
  link('manor_cellar_stair','manor_ground',[68,3,22.4],[64,3,24]);
  link('olive_alley_east','rear_garden',[77.3,1.5,44],[77.3,3.5,31.5],[77.3,3.5,26.4],[77.3,4,13],[74,4,12.6],[57.5,4,10.5]);
  link('rear_garden','manor_ground',[50,4,9],[50,3,14.5]);
  const spawns={OPS:[[43,0,86],[46,0,87.5],[50,0,87],[53.5,0,88.1],[56.5,0,86.4]],
    MRC:[[35.5,3,19],[37,3,22],[39,3,18],[37,3,26.5],[43.4,3,24.2]]};
  const sites={A:volume([38,2.9,18],[60,5.4,28]),B:volume([40,-.1,48],[58,2.4,64])};
  const siteGoals={A:[51,3,24],B:[44,0,55]};
  const buyZones={OPS:[volume([34,-.1,82],[66,2.5,95])],MRC:[volume([32,2.9,14],[68,5.9,32])]};
  const rescueZones=[volume([40,-.1,84],[60,2.6,93])], rescueGoal=[50,0,88];
  const hostages=[[42,3,20],[58,6.2,18],[44.6,3,20.5],[55.6,6.2,18.5]];
  addNocturneRoomFittings(houses,box);
  addNocturneStreetCover(props,box);
  const crates=boxes.filter(b=>!b.render&&b.id.endsWith('-hull')&&b.material==='wood').map(b=>volume(b.min,b.max));
  return {boxes,boundaryClips,ramps,buildings,houses,portals,props,rails,anchors,zones,connections,spawns,sites,siteGoals,
    buyZones,rescueZones,rescueGoal,hostages,crates};
}

function addNocturneCollision(physics,layout) {
  const surface={iron:'metal',limestone:'stone',plaster:'concrete',cobble:'stone',wood:'wood',iron:'metal',terracotta:'stone',gravel:'gravel',darkStone:'stone'};
  const triangles=new Map();
  function face(material,points,normal) {
    if(!triangles.has(material))triangles.set(material,[]);
    const batch=triangles.get(material);
    for(let k=1;k+1<points.length;k++) {
      const [a,b,c]=[points[0],points[k],points[k+1]],u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
      const forward=(u[1]*v[2]-u[2]*v[1])*normal[0]+(u[2]*v[0]-u[0]*v[2])*normal[1]+(u[0]*v[1]-u[1]*v[0])*normal[2]>=0;
      batch.push(...a,...(forward?b:c),...(forward?c:b));
    }
  }
  for(const b of layout.boxes) {
    const material=surface[b.material];
    if(b.coverFaces){
      for(const f of b.coverFaces)face(material,f.points,f.normal);
      continue;
    }
    physics.addBox(b.min,b.max,{surface:material,tag:b.id});
    if(!b.cap)continue;
    // The low downward face removes inaccessible parapet/roof tops from
    // the native navigation graph while preserving box walls for all actors.
    const [x0,,z0]=b.min,[x1,h,z1]=b.max,y=h+.035;
    face(material,[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,-1,0]);
  }
  for(const c of layout.boundaryClips)
    physics.addBox(c.min,c.max,{surface:'stone',tag:'village-boundary',playerOnly:true,noNav:true});
  for(const r of layout.ramps)for(const p of r.polys)face(surface[r.material],p.points,p.normal);

  // The elliptical underside and the front/back spandrels use the same
  // dimensions and sector count as the rendered stone voussoirs.
  for(const p of layout.portals) {
    const [x,y,z]=p.position,count=Math.max(9,Math.ceil(p.width*2.4))|1;
    const xyz=(u,h,d)=>p.axis==='z'?[x+u,y+h,z+d]:[x+d,y+h,z+u];
    const curve=(i,d)=>xyz(p.width/2*Math.cos(i*Math.PI/count),
      p.height-p.rise+p.rise*Math.sin(i*Math.PI/count),d);
    for(let i=0;i<count;i++) {
      const d=p.depth/2;
      face('stone',[curve(i,-d),curve(i+1,-d),curve(i+1,d),curve(i,d)],[0,-1,0]);
      for(const sign of [-1,1]) {
        const a=curve(i,sign*d),b=curve(i+1,sign*d);
        face('stone',[a,b,[b[0],y+p.height+.065,b[2]],[a[0],y+p.height+.065,a[2]]],
          p.axis==='z'?[0,0,sign]:[sign,0,0]);
      }
    }
  }

  // Match the broad stone basin, narrow pedestal and flared crown of the
  // shared Limestone fountain model. The air above the rim stays shoot-through.
  const fountain=layout.props.find(p=>p.kind==='fountain');
  const [fx,fy,fz]=fountain.position,[fw,fh,fd]=fountain.size,n=20;
  const rim=(i,r,h)=>[fx+fw*r/.99*Math.cos(i*2*Math.PI/n),fy+h*fh/.925,fz+fd*r/.99*Math.sin(i*2*Math.PI/n)];
  for(const [lo,hi,r0,r1] of [[0,.475,.47,.495],[.42,.85,.15,.09],[.775,.925,.09,.27]]) {
    for(let i=0;i<n;i++) {
      const a=rim(i,r0,lo),b=rim(i+1,r0,lo),c=rim(i+1,r1,hi),d=rim(i,r1,hi);
      face('stone',[a,b,c,d],[(a[0]+b[0])/2-fx,0,(a[2]+b[2])/2-fz]);
      face('stone',[d,c,[fx,c[1],fz]],[0,1,0]);
      // Isolated cover tops can be jumped onto but should not seed a bot floor.
      face('stone',[[d[0],d[1]+.035,d[2]],[c[0],c[1]+.035,c[2]],[fx,c[1]+.035,fz]],[0,-1,0]);
    }
  }
  for(const [material,vertices] of triangles)physics.addTriangles(Float32Array.from(vertices),
    Uint32Array.from({length:vertices.length/3},(_,k)=>k),material);
  // The roof skin and gables sit above the inaccessible ceiling. Registering
  // them with the no-nav triangle API retains their actual exterior silhouette.
  const roof=[];
  for(const b of layout.buildings) {
    const along=b.axis==='x',u0=(along?b.x0:b.z0)-.32,u1=(along?b.x1:b.z1)+.32;
    const v0=(along?b.z0:b.x0)-.4,v1=(along?b.z1:b.x1)+.4,m=(v0+v1)/2;
    const xyz=(u,y,v)=>along?[u,y,v]:[v,y,u];
    for(const v of [v0,v1]) {
      const a=xyz(u0,b.eave+.13,v),c=xyz(u1,b.ridge,m);
      roof.push(a,xyz(u1,b.eave+.13,v),c,a,c,xyz(u0,b.ridge,m));
      for(const u of [u0+.33,u1-.33])roof.push(xyz(u,b.eave-.02,v),xyz(u,b.eave-.02,m),xyz(u,b.ridge-.08,m));
    }
  }
  physics.addMovingTriangles(Float32Array.from(roof.flat()),Uint32Array.from({length:roof.length},(_,i)=>i),'stone');
  physics.build();
  return {crates:layout.crates};
}

export { addNocturneCollision, createNocturneLayout };
