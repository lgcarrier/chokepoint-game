
// Opera-house survey in metres. +X runs from the front doors to the stage,
// +Z from the patron wing to the dressing rooms. All coordinates are at feet.
function createMarqueeLayout() {
  const boxes=[], ramps=[], tiers=[], loges=[], seatTerraces=[], props=[], portals=[], trimFaces=[];
  const vip='spawn_spec_ops_vip', merc='spawn_mercs_stage_wing';
  const alpha='extraction_alpha_limo', beta='extraction_beta_vans';
  const foyer='grand_foyer', pit='auditorium_floor_pit', gallery='auditorium_balconies';
  const stage='proscenium_stage', loft='stage_fly_loft', dock='backstage_scene_dock', north='north_dressing_corridor';
  const point=([x,y,z])=>({x,y,z});
  const volume=(a,b)=>({min:point(a),max:point(b)});
  function box(id,kind,min,max,material,options={}) {
    const shape={id,kind,min,max,material,render:true,...options};
    boxes.push(shape);
    return shape;
  }
  function trim(shape,y=shape.min[1]) {
    const [x,,z]=shape.min,[X,,Z]=shape.max,lip=.025;
    box(shape.id+'-trim-'+y,'kickplate',[x-lip,y,z-lip],[X+lip,y+.35,Z+lip],'kickplate',
      {collision:false,wallId:shape.id});
  }
  function floor(id,x,z,X,Z,y,material) {
    return box(id,y>0?'platform':'floor',[x,y-.27,z],[X,y,Z],material);
  }
  function roof(id,x,z,X,Z,y) {
    return box(id,'roof',[x,y,z],[X,y+.24,Z],'roof');
  }
  // Each doorway belongs to exactly one wall. On a shared multi-storey wall,
  // trim can appear on both levels without continuing through an upper opening.
  function wall(id,axis,plane,a,b,low,high,material,openings=[],storeys=[]) {
    function span(s,e,bottom,top,kind) {
      if(e<=s || top<=bottom)return;
      const lo=axis==='x'?[s,bottom,plane-.15]:[plane-.15,bottom,s];
      const hi=axis==='x'?[e,top,plane+.15]:[plane+.15,top,e];
      const segment=box(id+'-'+s+'-'+bottom,kind,lo,hi,material);
      if(kind==='wall')trim(segment);
      for(const h of storeys)if(h>bottom && h+.35<=top)trim(segment,h);
    }
    let cursor=a;
    for(const [s,e,sill,head,style] of openings) {
      span(cursor,s,low,high,'wall');
      span(s,e,low,sill,'wall');
      span(s,e,head,high,'header');
      portals.push({id:id+'-'+s,axis,plane,start:s,end:e,sill,height:head,style});
      cursor=e;
    }
    span(cursor,b,low,high,'wall');
  }
  function column(id,x,z,y,w,height) {
    const shape=box(id,'column',[x-w/2,y,z-w/2],[x+w/2,y+height,z+w/2],'marble');
    trim(shape);
  }
  function stair(id,x,z,X,Z,axis,ya,yb,material,stairs=true) {
    const top=[[x,z],[x,Z],[X,Z],[X,z]].map(([px,pz])=>
      [px,ya+(yb-ya)*(axis==='x'?(px-x)/(X-x):(pz-z)/(Z-z)),pz]);
    const base=top.map(([px,y,pz])=>[px,y-.18,pz]);
    const polys=[{points:top,normal:[0,1,0]},{points:base,normal:[0,-1,0]}];
    const sides=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    for(let i=0;i<4;i++)polys.push({points:[top[i],base[i],base[(i+1)%4],top[(i+1)%4]],normal:sides[i]});
    ramps.push({id,min:[x,Math.min(ya,yb),z],max:[X,Math.max(ya,yb),Z],ya,yb,axis,material,stairs,polys});
  }
  function prop(id,kind,x,y,z,w,h,d,material,yaw=0) {
    props.push({id,kind,position:[x,y,z],size:[w,h,d],yaw});
    box(id+'-hull','propHull',[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],material,{render:false,yaw});
  }

  floor('front-drive',2,51,17,82,0,'asphalt');
  floor('dock-drive',100,10,114,42,0,'concrete');
  floor('foyer-marble',17,21,36,76,0,'marble');
  floor('foyer-landing',17,21,36,30,4,'marble');
  floor('patron-suite',28,6,56,21,4,'carpet');
  floor('north-passage',56,10,100,21,4,'wood');
  floor('north-crossover-west',68,21,82.6,24,4,'wood');
  floor('north-crossover-east',86,21,100,24,4,'wood');
  floor('stalls-carpet',36,21,57,72,0,'carpet');
  floor('north-stalls',57,21,68,35,0,'carpet');
  floor('south-stalls',57,61,68,72,0,'carpet');
  floor('pit-deck',57,35,68,61,-1.8,'wood');
  floor('stage-north',68,24,82,45.5,1.2,'wood');
  floor('stage-center',71,45.5,82,50.5,1.2,'wood');
  floor('stage-south',68,50.5,82,72,1.2,'wood');
  floor('scene-dock',82,24,100,72,1.2,'concrete');
  floor('south-dressing',58,72,100,90,0,'wood');
  // The work bridge is open over the stage and the scene shop.
  floor('flybridge-spine',78,38,80.8,70,7.6,'metal');
  floor('flybridge-crossing',80.8,38,97,41,7.6,'metal');
  floor('flybridge-south',80.8,66,86.3,70,7.6,'metal');

  roof('patron-roof',28,6,56,21,10.8);
  roof('foyer-roof',17,21,36,76,10);
  roof('house-roof',36,21,68,72,14.2);
  roof('upper-circle-stair-roof',39.6,72,56.7,76.5,14.2);
  roof('north-service-roof',56,10,100,21,8);
  roof('crossover-roof',68,21,100,24,8);
  roof('flytower-roof',68,24,82,72,13.5);
  roof('workshop-roof',82,24,100,72,12);
  roof('dressing-west-roof',58,72,81.5,90,4.6);
  roof('loft-stair-roof',81.5,72,87.5,90,11.9);
  roof('dressing-east-roof',87.5,72,100,90,4.6);

  wall('suite-west','z',28,6,21,4,10.8,'plaster');
  wall('suite-north','x',6,28,56,4,10.8,'plaster');
  wall('suite-east','z',56,6,21,4,10.8,'plaster',[[13,16.6,4,7.1,'corridor']]);
  wall('foyer-north','x',21,17,36,0,10.8,'plaster',[[28.8,33,4,7.5,'double']],[4]);
  wall('royal-gallery','x',21,36,68,0,14.2,'plaster',
    [[37.6,41.4,7.6,10.65,'arch'],[46,50.4,4,7.35,'arch']],[4,7.6,11.05]);
  wall('foyer-facade','z',17,21,76,0,10,'plaster',[[59.5,65,0,4,'glass']],[4]);
  wall('foyer-south','x',76,17,36,0,10,'plaster');
  wall('foyer-end','z',36,72,76,0,10,'plaster');
  wall('house-west','z',36,21,72,0,14.2,'plaster',[[45.8,50.2,0,3.65,'double']],[4,7.6,11.05]);
  wall('house-south','x',72,36,68,0,14.2,'plaster',
    [[40.1,43.55,7.6,10.12,'arch'],[52.95,56.25,11.05,13.35,'arch'],[59.4,63.4,0,3.15,'passage']],[4,7.6,11.05]);
  wall('upper-circle-stair-west','z',39.6,72,76.5,0,14.2,'plaster',[],[7.6]);
  wall('upper-circle-stair-east','z',56.7,72,76.5,0,14.2,'plaster',[],[11.05]);
  wall('upper-circle-stair-south','x',76.5,39.6,56.7,0,14.2,'plaster',[],[7.6,11.05]);
  floor('upper-circle-lower-landing',39.6,72,43.65,76.5,7.6,'wood');
  floor('upper-circle-upper-landing',52.8,72,56.7,76.5,11.05,'wood');
  stair('upper-circle-return',43.65,72.22,52.8,76.28,'x',7.6,11.05,'wood');
  for(const [plane,normal] of [[72.175,1],[76.325,-1]]){
    trimFaces.push({cutaway:true,normal:[0,0,normal],points:[[43.65,7.6,plane],[52.8,11.05,plane],
      [52.8,11.4,plane],[43.65,7.95,plane]]});
  }
  wall('house-stage','z',68,24,72,0,14.2,'plaster',[[32,64,0,11.55,'proscenium']],[1.2]);
  wall('house-stage-return','z',68,21,24,0,14.2,'plaster');
  wall('north-service-north','x',10,56,100,4,8,'plaster');
  wall('north-service-east','z',100,10,24,4,8,'concrete');
  wall('service-bridge','x',24,68,100,1.2,13.5,'concrete',
    [[76.5,80.2,4,7.2,'stair'],[82.4,86.2,1.2,7.2,'stair']],[4]);
  wall('stage-to-shop','z',82,24,72,1.2,12,'wood',
    [[37.6,41.4,7.6,10.8,'loft'],[44,53,1.2,8.5,'scenery'],[65.6,70.3,7.6,10.8,'loft']]);
  wall('stage-south','x',72,68,82,0,13.5,'plaster',[[72.8,77.2,1.2,4.25,'stage-door']],[1.2]);
  wall('scene-shop-south','x',72,82,100,0,12,'concrete',
    [[82.15,86.65,0,10.3,'fly-stairs'],[93.55,97.65,1.2,4.3,'service']],[1.2]);
  wall('loading-facade','z',100,24,72,0,12,'concrete',[[27.4,32.8,1.2,5.25,'shutter']],[1.2]);
  wall('dressing-west','z',58,72,90,0,4.6,'plaster');
  wall('dressing-south','x',90,58,100,0,4.6,'plaster');
  wall('dressing-east','z',100,72,90,0,4.6,'concrete');
  // Close the vertical roof steps between the tall stairwell and low dressing wings.
  for(const x of [81.5,87.5])wall('stairwell-clerestory-'+x,'z',x,72,90,4.6,11.9,'concrete');
  wall('stairwell-end','x',90,81.5,87.5,4.6,11.9,'concrete');
  wall('front-drive-west','z',2,51,82,0,2.65,'concrete');
  wall('front-drive-north','x',51,2,17,0,2.65,'concrete');
  wall('front-drive-south','x',82,2,17,0,2.65,'concrete');
  wall('front-drive-return','z',17,76,82,0,2.65,'concrete');
  wall('dock-drive-north','x',10,100,114,0,4.8,'concrete');
  wall('dock-drive-east','z',114,10,42,0,4.8,'concrete');
  wall('dock-drive-south','x',42,100,114,0,4.8,'concrete');
  wall('dock-drive-west','z',100,10,24,0,4,'concrete');
  // Lobby superstructure, orchestra rail and dressing-room returns break up the room silhouettes.
  for(const x of [19.3,34])for(const z of [45,55.5,68.5])
    column('foyer-pier-'+x+'-'+z,x,z,0,1.16,9.75);
  // Retaining walls close the sunken shell below the stalls and stage. The
  // ramp openings remain completely open across the playable center aisle.
  for(const [z,Z] of [[35,45.5],[50.5,61]]) {
    wall('pit-west-lining-'+z,'z',57,z,Z,-1.8,0,'concrete');
    wall('stage-apron-lining-'+z,'z',68,z,Z,-1.8,1.2,'wood');
  }
  for(const z of [35,61])wall('pit-end-lining-'+z,'x',z,57,68,-1.8,0,'concrete');
  for(const z of [36,51.3])wall('pit-parapet-'+z,'z',57,z,z===36?44.7:60,0,1.02,'plaster');
  for(const x of [65,71,92])wall('wardrobe-bay-'+x,'z',x,84.7,90,0,3.75,'plaster');
  for(const x of [66,73,80])wall('north-room-'+x,'z',x,10,13.3,4,7.8,'wood');

  stair('grand-stair-west',20.5,30,24.5,43,'z',4,0,'marble');
  stair('grand-stair-east',29.5,30,33.5,43,'z',4,0,'marble');
  stair('grand-tier-stair',37.8,9,41.2,21,'z',4,7.6,'wood');
  // A level landing connects the curved circle to the full stair width.
  // The lower stringers reach the stalls instead of hanging over the sunken pit.
  stair('gallery-side-stair',54.35,33.40,56.93,42.35,'z',4,0,'wood');
  const sideStair=ramps.at(-1);
  for(const x of [54.39,56.72]) {
    const z=36.40,finish=41.96,h=(42.35-z)*4/(42.35-33.40)-.18;
    sideStair.polys.push({points:[[x,0,z],[x,h,z],[x,0,finish]],normal:[-1,0,0]},
      {points:[[x+.16,0,z],[x+.16,h,z],[x+.16,0,finish]],normal:[1,0,0]},
      {points:[[x,0,z],[x+.16,0,z],[x+.16,h,z],[x,h,z]],normal:[0,0,-1]});
  }
  stair('pit-aisle',57,45.5,61.5,50.5,'x',0,-1.8,'wood');
  stair('stage-steps',64,45.5,71,50.5,'x',-1.8,1.2,'wood');
  // Close the orchestra crossing to the pit slab. Looking through the open
  // side of either raised flight must show timber and masonry beneath it.
  for(const flight of ramps.filter(r=>r.id==='pit-aisle'||r.id==='stage-steps')){
    const [x,,z]=flight.min,[X,,Z]=flight.max,base=-1.8;
    for(const edge of [z,Z])flight.polys.push({points:[[x,base,edge],[X,base,edge],
      [X,Math.max(base,flight.yb-.17),edge],[x,Math.max(base,flight.ya-.17),edge]],
      normal:[0,0,edge===z?-1:1]});
    const far=flight.ya>flight.yb?x:X,top=Math.max(flight.ya,flight.yb)-.17;
    flight.polys.push({points:[[far,base,z],[far,base,Z],[far,top,Z],[far,top,z]],normal:[far===x?-1:1,0,0]});
  }
  stair('north-dock-stair',82.6,21,86,29.7,'z',4,1.2,'wood');
  stair('north-fly-stair',76.75,24,80,38,'z',4,7.6,'metal');
  stair('loading-plate',100,27.55,104.6,32.65,'x',1.2,0,'metal',false);
  stair('south-stage-stair',73,72,77,76.6,'z',1.2,0,'wood');
  stair('south-dock-stair',93.8,72,97.4,76.6,'z',1.2,0,'concrete');
  stair('south-fly-stair',82.7,70,86.1,88.6,'z',7.6,0,'metal');

  // Equally spaced samples along the inner ellipse are paired with the outer
  // rectangular shell. Include its two exact corners so the balcony meets every wall.
  function horseshoe(id,y,rx,rz,thickness,railHeight) {
    const inner=[],outer=[],polys=[],rails=[];
    const dz=25.5,dx=29;
    const angles=Array.from({length:37},(_,i)=>(i/36-.5)*Math.PI);
    const corner=Math.atan2(dz,dx);
    angles.push(-corner,corner); angles.sort((a,b)=>a-b);
    for(const angle of angles) {
      const c=Math.cos(angle),s=Math.sin(angle);
      inner.push([65-rx*c,46.5+rz*s]);
      const radius=Math.min(dx/Math.max(c,1e-9),dz/Math.max(Math.abs(s),1e-9));
      outer.push([65-radius*c,46.5+radius*s]);
    }
    const at=([x,z],h)=>[x,h,z];
    for(let i=1;i<inner.length;i++) {
      const p=inner[i-1],q=inner[i],a=outer[i-1],b=outer[i];
      const ring=[p,q,b,a];
      polys.push({points:ring.map(x=>at(x,y)),normal:[0,1,0]},
        {points:ring.map(x=>at(x,y-thickness)),normal:[0,-1,0]},
        {points:[at(p,y),at(q,y),at(q,y-thickness),at(p,y-thickness)],normal:[q[1]-p[1],0,p[0]-q[0]]});
      const left=sideStair.min[0],right=sideStair.max[0],head=sideStair.min[2];
      const opening=y===4 && p[1]<35 && p[0]>left && q[0]<right;
      if(!opening)rails.push({a:p,b:q,height:railHeight});
      else {
        // Cut the guard at the exact jambs. Only fill the gap between the
        // curved balcony lip and the straight stair head; no overlapping decks.
        const cut=x=>[x,p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0])];
        const hi=cut(Math.min(right,p[0])),lo=cut(Math.max(left,q[0]));
        if(p[0]>right)rails.push({a:p,b:hi,height:railHeight});
        if(q[0]<left)rails.push({a:lo,b:q,height:railHeight});
        const pad=[lo,hi,[hi[0],head],[lo[0],head]];
        for(const [h,normal] of [[y,[0,1,0]],[y-.18,[0,-1,0]]])
          sideStair.polys.push({points:pad.map(pt=>at(pt,h)),normal});
        for(const [edge,nx] of [[lo,-1],[hi,1]])if(edge[0]===left||edge[0]===right)
          sideStair.polys.push({points:[at(edge,y),at(edge,y-.18),[edge[0],y-.18,head],[edge[0],y,head]],normal:[nx,0,0]});
      }
    }
    tiers.push({id,y,rx,rz,thickness,material:'wood',inner,outer,polys,rails});
  }
  horseshoe('dress-circle',4,20,16.20,.48,.78);
  horseshoe('grand-circle',7.6,23.10,19.00,.44,.73);
  horseshoe('upper-circle',11.05,25.90,21.45,.42,.69);
  // Return the side boxes into the main circles. Each bow has a real slab,
  // a protected blind end and an open entrance from its own gallery.
  for(const y of [0,...tiers.map(t=>t.y)])for(const south of [false,true]) {
    const x=66.36,z=south?66.6:29.4,radiusX=1.20,radiusZ=2.2;
    const id=(south?'south-loge-':'north-loge-')+y,front=[],polys=[],rails=[];
    const rim=(a,b,curved=false)=>rails.push({a,b,height:y===0?.89:.78,curved});
    function deck(outline) {
      if(!y)return;
      for(const [h,normal] of [[y,[0,1,0]],[y-.25,[0,-1,0]]])
        polys.push({points:outline.map(([px,pz])=>[px,h,pz]),normal});
    }
    for(let i=0;i<=16;i++)front.push([x-radiusX*Math.sin(i*Math.PI/16),z+radiusZ*Math.cos(i*Math.PI/16)]);
    for(let i=1;i<front.length;i++){
      const a=front[i-1],b=front[i];
      deck([a,b,[68,b[1]],[68,a[1]]]);
      rim(a,b,true);
    }
    const approach=z+(south?radiusZ:-radiusZ),blind=z+(south?-radiusZ:radiusZ);
    if(y!==0)rim([x,blind],[67.85,blind]);
    if(y){
      const tier=tiers.find(t=>t.y===y),end=(south?tier.inner.at(-1):tier.inner[0])[1];
      const shell=south?72:21, junction=south?Math.max(end,approach):Math.min(end,approach);
      deck([[65,shell],[68,shell],[68,junction],[65,junction]]);
      if(junction!==approach)deck([[x,junction],[68,junction],[68,approach],[x,approach]]);
      if(junction!==end)rim([65,end],[65,junction]);
      rim([65,junction],[x,junction]);
      if(junction!==approach)rim([x,junction],[x,approach]);
    }
    loges.push({id,x,z,y,radiusX,radiusZ,front,rails,polys,material:'wood'});
    for(const shift of [-.66,.66]) {
      const seatZ=z+shift,yaw=Math.atan2(seatZ-48,74.6-67.15);
      prop(id+'-seat-'+shift,'seatBank',67.15,y,seatZ,.68,.94,.69,'wood',yaw);
    }
  }

  // A true raked bowl. Each bank's tangent turns through a quarter ellipse
  // and continues along its stage-side return, facing the orchestra pit.
  const seatingAisles=[];
  const stallPoint=(rx,rz,angle,side)=>[60-rx*Math.cos(angle),48+side*rz*Math.sin(angle)];
  const radians=degrees=>degrees*Math.PI/180;
  const keepouts=[
    [0,70.80,115,95],          // promenade behind the south box wing
    [0,45.86,115,50.14],       // center aisle from foyer to orchestra
    [53.93,32.71,57.33,42.91], // stair descending at the pit's north shoulder
    [54.85,42.91,57.32,62.38], // south rim approach
    [53.4,60.92,58.83,62.34],  // link the south return to the cross-aisle
    [56.97,0,58.83,95],        // cross-aisle connecting the box entrances
  ];
  function clip(poly,axis,edge,greater) {
    const result=[];
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length];
      const ia=greater?a[axis]>=edge:a[axis]<=edge,ib=greater?b[axis]>=edge:b[axis]<=edge;
      if(ia)result.push(a);
      if(ia!==ib){const t=(edge-a[axis])/(b[axis]-a[axis]);result.push(a.map((v,k)=>v+(b[k]-v)*t));}
    }
    return result;
  }
  function outside(poly,[x,z,X,Z]) {
    if(poly.every(p=>p[0]<=x)||poly.every(p=>p[0]>=X)||poly.every(p=>p[1]<=z)||poly.every(p=>p[1]>=Z))return [poly];
    const west=clip(poly,0,x,false),east=clip(poly,0,X,true),middle=clip(clip(poly,0,x,true),0,X,false);
    return [west,east,clip(middle,1,z,false),clip(middle,1,Z,true)].filter(p=>p.length>=3);
  }
  function terrace(id,base,y,outline,route=true) {
    const deck='carpet';
    const at=(p,v)=>[p[0],v,p[1]];
    const area=outline.reduce((n,p,i)=>{const q=outline[(i+1)%outline.length];return n+p[0]*q[1]-q[0]*p[1];},0);
    if(Math.abs(area)<.01)return;
    const polys=[{points:outline.map(p=>at(p,y)),normal:[0,1,0],material:deck}];
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],sgn=Math.sign(area);
      polys.push({points:[at(a,base),at(b,base),at(b,y),at(a,y)],normal:[sgn*(b[1]-a[1]),0,sgn*(a[0]-b[0])],material:'wood'});
    }
    seatTerraces.push({id,y,base,outline,polys,material:deck,route});
  }
  const rect=(x,z,w,d,yaw)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
    x+Math.cos(yaw)*u*w/2+Math.sin(yaw)*v*d/2,z-Math.sin(yaw)*u*w/2+Math.cos(yaw)*v*d/2]);
  for(let row=0;row<6;row++){
    const rx=20.85-row*2.34,rz=22.22-row*1.62,y=1.16-row*.196;
    for(const side of [-1,1]){
      const name='stalls-'+row+'-'+side;
      const backX=row===0?1.95:1.17,backZ=row===0?.96:.81;
      const bank=(id,p,q)=>{
        const width=.70,dx=q[0]-p[0],dz=q[1]-p[1],total=Math.hypot(dx,dz);
        const yaw=Math.atan2(side*dx,side*dz),cx=Math.abs(Math.cos(yaw))*width/2+.09,cz=Math.abs(Math.sin(yaw))*width/2+.09;
        let intervals=[[0,1]];
        // Trim only the chairs inside a passage. Removing a whole curved
        // segment when its last seat hits the aisle leaves orphaned end seats.
        const exclusions=id==='return'?keepouts:[...keepouts,[58.83,0,60.37,95]];
        for(const [x,z,X,Z] of exclusions){
          let start=0,end=1;
          for(const [origin,delta,low,high] of [[p[0],dx,x-cx,X+cx],[p[1],dz,z-cz,Z+cz]]){
            if(Math.abs(delta)<1e-9){if(origin<low||origin>high)end=-1;continue;}
            const u=(low-origin)/delta,v=(high-origin)/delta;
            start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
          }
          if(end>start)intervals=intervals.flatMap(([a,b])=>
            [[a,Math.min(b,start)],[Math.max(end,a),b]].filter(([lo,hi])=>hi>lo));
        }
        intervals.forEach(([a,b],i)=>{
          const length=(b-a)*total-.16;
          if(length<.62)return;
          const mid=(a+b)/2;
          prop(name+'-'+id+'-'+i,'seatBank',p[0]+dx*mid,y,p[1]+dz*mid,width,1.08,length,'wood',yaw);
        });
      };
      // Only the open radial aisles at 33 and 59.5 degrees are bot routes.
      // Rasterizing the closely spaced fixed rows at 0.75 m would create
      // isolated cells behind seats. All treads retain full player collision.
      const angles=[...new Set([...Array.from({length:19},(_,i)=>i*5),29,37.5,55.5,63.8])].sort((a,b)=>a-b);
      for(let j=0;j<angles.length-1;j++){
        const degrees=(angles[j]+angles[j+1])/2;
        const aisle=(degrees>=29&&degrees<=37.5)||(degrees>=55.5&&degrees<=63.8);
        const a=radians(angles[j]),b=radians(angles[j+1]);
        const tile=[stallPoint(rx+backX,rz+backZ,a,side),stallPoint(rx+backX,rz+backZ,b,side),
          stallPoint(rx-1.17,rz-.81,b,side),stallPoint(rx-1.17,rz-.81,a,side)];
        const pieces=keepouts.reduce((remaining,hole)=>remaining.flatMap(p=>outside(p,hole)),[tile]);
        pieces.forEach((p,i)=>{
          if(aisle)terrace(name+'-aisle-'+j+'-'+i,0,y,p);
          else {
            const bank=clip(p,0,58.84,false),sideAisle=clip(p,0,58.84,true);
            if(bank.length>=3)terrace(name+'-tread-'+j+'-'+i,0,y,bank,false);
            if(sideAisle.length>=3)terrace(name+'-box-aisle-'+j+'-'+i,0,y,sideAisle);
          }
        });
      }
      // Clear radial aisles slice through the stalls, from pit to outer promenade.
      const start=Math.asin(2.76/rz)*180/Math.PI;
      for(const [a,b] of [[start,29],[37.5,55.5],[63.8,90]]){
        const count=Math.max(1,Math.ceil((b-a)/9));
        for(let j=0;j<count;j++)bank(a+'-'+j,stallPoint(rx,rz,radians(a+(b-a)*j/count),side),stallPoint(rx,rz,radians(a+(b-a)*(j+1)/count),side));
      }
      const z=48+side*rz;
      const near=z-side*.81,far=z+side*(row===0?.40:backZ);
      // The curve continues straight to the box. A short radial aisle is
      // stepped along its west edge so every side row can be entered.
      terrace(name+'-box-landing',0,y,[[60,near],[60.42,near],[60.42,far],[60,far]]);
      terrace(name+'-return',0,y,[[60.42,near],[65.04,near],[65.04,far],[60.42,far]],false);
      bank('return',[60.49,z],[64.98,z]);
    }
  }
  for(const side of [-1,1])for(const degrees of [33,59.5]){
    const points=[];
    for(let row=5;row>=0;row--){const [x,z]=stallPoint(20.85-row*2.34,22.22-row*1.62,radians(degrees),side);
      if(!keepouts.some(([a,b,A,B])=>x>a&&x<A&&z>b&&z<B))points.push([x,1.16-row*.196,z]);}
    seatingAisles.push(points);
  }
  // Gilded balcony fronts recede on both axes. Seat plinths rise behind the
  // rail and leave a continuous aisle to the entrances on the outer wall.
  for(const tier of tiers){
    const {rx,rz,y}=tier;
    for(const degrees of [-83,-70,-57,-44,-31,-18,-5,8,21,34,47,60,73,83.8]){
      const a=radians(degrees),c=Math.cos(a),s=Math.sin(a),yaw=Math.atan2(rx*s,rz*c);
      for(const [rank,offset] of [1.75,4.30,6.88].entries()){
        const apex=tier.id==='upper-circle'&&rank===0&&Math.abs(degrees)<12;
        // The last circle narrows at the west wall. Recess its two central
        // banks so the front aisle remains continuous across the apex.
        const x=65-c*(rx+offset+(apex ? .2 : 0)),z=46.5+s*(rz+offset),w=.77,d=Math.abs(degrees)>80?2.17:2.92;
        const footprint=rect(x,z,.83,d+.10,yaw),xx=footprint.map(p=>p[0]),zz=footprint.map(p=>p[1]);
        const x0=Math.min(...xx),x1=Math.max(...xx),z0=Math.min(...zz),z1=Math.max(...zz);
        if(x0<(apex?36.55:37.12)||z0<22.22||z1>70.74)continue;
        if(y===4&&x1>45.1&&z0<26.45)continue;
        if(y===4&&x1>53.10&&x0<58.0&&z0<34.6)continue;
        if(y===7.6&&x0<43&&z0<26.00)continue;
        if(y===7.6&&x0<44.9&&x1>38.8&&z1>68.2)continue;
        if(y===11.05&&x1>51.5&&x0<57.7&&z1>68.9)continue;
        const h=.54+rank*.16,id=tier.id+'-seats-'+degrees+'-'+rank;
        terrace(id+'-plinth',y,y+h,footprint);
        // The seats and their narrow timber mounting plinth are one bank.
        // Their top stays solid for player contact; the adjacent gallery aisle
        // is the walkable surface for route planning.
        seatTerraces.at(-1).seatBase=true;
        prop(id,'seatBank',x,y+h,z,w,1.08,d,'wood',yaw);
      }
    }
  }
  // Desk pairs face the conductor from both ends of the orchestra pit.
  // Leave the center flight and apron clear for passage between stage and stalls.
  for(const [index,[x,z]] of [[59.2,37.1],[62.1,36.7],[65,38.6],[60.4,41.1],
      [59.2,57.6],[62,58.8],[63.7,54.8],[59.3,53.7]].entries()){
    const yaw=Math.atan2(z-48,63.1-x);
    prop('orchestra-chair-'+index,'orchestraChair',x,-1.8,z,.57,.87,.54,'wood',yaw);
    prop('orchestra-score-'+index,'musicStand',x+1.05*Math.cos(yaw),-1.8,z-1.05*Math.sin(yaw),.51,1.02,.75,'metal',yaw);
  }
  prop('orchestra-bass','uprightBass',64.68,-1.8,58.69,.86,1.86,.57,'wood',.30);
  prop('orchestra-kettledrum-large','timpani',66.43,-1.8,56.55,1.12,1.02,1.12,'metal');
  prop('orchestra-kettledrum-small','timpani',66.08,-1.8,54.85,.91,.88,.91,'metal');
  const catwalkRails=[
    [[78,38],[78,70]],[[80,38],[80.8,38]],
    [[80.8,41],[80.8,66]],[[78,70],[82.65,70]],[[86.3,66],[86.3,70]],[[80.8,66],[86.3,66]],
    [[80.8,38],[97,38]],[[97,38],[97,41]],[[80.8,41],[97,41]],
  ].map(([a,b])=>({a,b,y:7.6,height:1}));
  // Match the posts under the entrance canopy and the four street lanterns.
  // The narrow stems leave the passenger lane and both van doors accessible.
  for(const [i,[x,z,r,h]] of [[12.32,56.56,.16,4.16],[12.32,67.94,.16,4.16],
      [3.5,54,.16,3.87],[3.5,78,.16,3.87],[111.7,12,.16,3.87],[112.6,40,.16,3.87]].entries())
    box('street-post-'+i,'fixtureHull',[x-r,0,z-r],[x+r,h,z+r],'metal',{render:false});
  prop('curb-limousine','limousine',9.4,0,67.75,2.05,1.58,6.7,'metal');
  prop('panel-van-1','van',110.6,0,18.4,2.22,2.36,5.8,'metal');
  prop('panel-van-2','van',110.2,0,32.85,5.8,2.36,2.22,'metal');
  prop('ticket-kiosk','kiosk',26.7,0,56.2,3.1,2.25,2.05,'marble');
  prop('patron-settee','sofa',32,4,6.98,3.2,1.08,1,'wood');
  prop('patron-settee-east','sofa',52,4,6.98,3.2,1.08,1,'wood');
  prop('east-foyer-banquette','sofa',35.05,0,61.1,3.6,1.06,.96,'wood',-Math.PI/2);
  prop('south-foyer-banquette','sofa',29.9,0,75.01,3.6,1.06,.96,'wood',Math.PI);
  prop('wardrobe-1','wardrobe',67.9,0,89.12,3.25,2.1,1.1,'wood');
  prop('wardrobe-2','wardrobe',75,0,89.12,3.25,2.1,1.1,'wood');
  prop('wardrobe-3','wardrobe',97,0,89.12,2.25,2.1,1.1,'wood');
  for(const [x,z,w,d] of [[86,34.43,3.55,.38],[90.1,34.48,4.12,.38],[94.37,34.56,3.81,.38],[98.12,34.46,2.55,.38],[86,45.2,.46,4.5],[88.3,53,4.5,.46],[95.6,44,.46,4.5],[94.1,61.7,4.5,.46]])
    prop('scene-flat-'+x+'-'+z,'sceneryFlat',x,1.2,z,w,4.2,d,'wood');
  for(const [x,z] of [[84,50.7],[91,57],[96.8,39.2],[88.5,65.3]])
    prop('case-'+x,'flightCase',x,1.2,z,2.2,1.35,1.55,'wood');
  prop('scene-bench','workbench',98.95,1.2,52,3.25,1.05,1.17,'wood',-Math.PI/2);
  prop('scene-paint-bench','workbench',98.95,1.2,58.4,2.96,1.05,1.17,'wood',-Math.PI/2);
  prop('scene-tool-cart','propCart',96.50,1.2,55.2,1.58,1.11,.87,'metal');
  prop('scenery-fabric-crate','sceneryCrate',84.12,1.2,55.45,1.45,1.1,1.3,'wood');
  prop('scenery-packing-crate','sceneryCrate',96.95,1.2,67.28,2.15,1.32,1.55,'wood');
  prop('prompt-desk','console',78.8,1.2,31.4,2.05,1.4,1.3,'wood');

  const anchors={
    [vip]:[42.2,4,18.8],[merc]:[73,0,81],[alpha]:[13.65,0,62.35],[beta]:[105,0,27.3],
    [foyer]:[27,0,48],[pit]:[62.6,-1.8,48],[gallery]:[48,4,24.4],
    [stage]:[74.6,1.2,48],[loft]:[79.35,7.6,39.5],[dock]:[91.5,1.2,48],[north]:[76,4,17.8],
  };
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via});}
  link(vip,foyer,[43,4,19.6],[31,4,19.6],[31,4,27],[31.5,4,30],[31.5,0,43]);
  link(vip,gallery,[48.2,4,20.9]);
  link(vip,north,[55.8,4,14.9]);
  link(foyer,alpha,[22.5,0,56.5],[17,0,62.2]);
  link(foyer,pit,[36,0,48],[57,0,48],[61.5,-1.8,48]);
  link(gallery,pit,[55.6,4,24.8],[55.6,4,33.4],[55.6,0,42.35],[56,0,45.4],[57,0,48],[61.5,-1.8,48]);
  link(pit,stage,[64,-1.8,48],[71,1.2,48]);
  link(north,dock,[84.3,4,21],[84.3,1.2,29.7],[83.25,1.2,32.9],[83.25,1.2,35.5],[90,1.2,37.3],[92,1.2,39]);
  link(north,loft,[78.7,4,22],[78.7,4,24],[78.7,7.6,38],[78.7,7.6,39.5]);
  link(stage,dock,[82,1.2,48]);
  link(dock,beta,[89.2,1.2,40],[83.2,1.2,37],[83.25,1.2,32.9],[98.7,1.2,30.8],[100,1.2,30.1],[104.6,0,30.1]);
  link(merc,pit,[61.4,0,78.4],[61,0,72],[60.6,0,71.40],[57.91,0,71.40],[57.91,0,61.8],[55.7,0,61.65],[55.7,0,48],[57,0,48],[61.5,-1.8,48]);
  link(merc,stage,[75,0,76.6],[75,1.2,72]);
  link(merc,dock,[92,0,80],[95.5,0,76.6],[95.5,1.2,72],[91.1,1.2,63],[89.2,1.2,60],[89.2,1.2,55.2],[91.5,1.2,53.8]);
  link(merc,loft,[79.5,0,83],[81,0,89],[84.4,0,89],[84.4,0,88.6],[84.4,7.6,70],[84.4,7.6,68],[79.35,7.6,68]);
  const zones=[
    [vip,'Royal Patron Wing',28,6,56,21,4,10.8],[merc,'South Dressing Wing',58,72,100,90,0,11.9],
    [alpha,'Marquee Limousine',2,51,17,82,0,14],[beta,'Loading Dock Vans',100,10,114,42,0,14],
    [foyer,'Grand Foyer',17,21,36,76,0,10],[gallery,'Gilded Balconies',36,21,68,76.5,3.48,14.2],
    [pit,'Auditorium and Orchestra Pit',36,21,68,72,-1.8,3.7],
    [loft,'Fly Loft',78,24,97,72,7.4,13.5],[stage,'Proscenium Stage',68,24,82,72,1.2,13.5],
    [dock,'Backstage Scene Dock',82,24,100,72,1.2,12],[north,'North Dressing Corridor',56,10,100,24,4,8],
  ].map(([id,name,x,z,X,Z,minY,maxY])=>({id,name,min:[x,z],max:[X,Z],minY,maxY,anchor:anchors[id]}));
  const extractionGoals={A:anchors[alpha],B:anchors[beta]};
  return {boxes,ramps,tiers,loges,seatTerraces,seatingAisles,catwalkRails,props,portals,trimFaces,zones,anchors,connections,vipSpawn:anchors[vip],extractionGoals,
    frontCrosswalk:{minX:2.28,maxX:11.3,minZ:60.72,maxZ:63.78},
    escortGoals:{A:[11.60,0,65.9],B:[106.8,0,23]},
    spawns:{OPS:[[42.5,4,13],[46.5,4,13],[44,4,16.3],[50.5,4,16.3],[36,4,16.3]],
      MRC:[[68.55,0,77.2],[66.7,0,74.7],[75.1,0,83.7],[78.4,0,85.5],[94.7,0,80.5]]},
    chokes:{foyer_choke:[29.5,0,47.45],auditorium_pit_mid:[55.7,0,43.6],scene_dock_choke:[84.3,1.41,29.05]},
    hostages:[[46,4,16.5],[89.4,1.2,36.2],[48.5,4,16.8],[91.8,1.2,36.5]],rescueGoal:extractionGoals.A,
    rescueZones:[volume([6,-.15,62],[14,2.25,74]),volume([102,-.15,16],[112,2.25,28])],
    buyZones:{OPS:[volume([28,3.85,6],[56,6.2,21])],MRC:[volume([58,-.15,72],[100,2.2,90])]}};
}

// Subtract the raised ground-floor seating from its concrete subfloor. The
// native raster sees the real treads and aisle levels; a second floor or an
// artificial ceiling inside a shallow riser would catch a player's feet.
function marqueeExposedFloor(box,terraces) {
  const [x,y,z]=box.min,[X,Y,Z]=box.max,tiles=[];
  const patches=terraces.filter(t=>t.base===0).map(t=>{
    const poly=t.outline.filter((p,i,a)=>Math.hypot(p[0]-a[(i+1)%a.length][0],p[1]-a[(i+1)%a.length][1])>1e-7);
    if(poly.length<3)return null;
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]);
    const area=poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-b[0]*a[1];},0);
    return {x:Math.min(...xx),X:Math.max(...xx),z:Math.min(...zz),Z:Math.max(...zz),poly,sign:Math.sign(area)};
  }).filter(p=>p&&p.x<X&&p.X>x&&p.z<Z&&p.Z>z);
  function subtract(source,patch) {
    const remain=[];let current=source;
    for(let k=0;k<patch.poly.length;k++){
      const a=patch.poly[k],b=patch.poly[(k+1)%patch.poly.length];
      const inside=[],outside=[];
      const side=p=>patch.sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
      for(let i=0;i<current.length;i++){
        const p=current[i],q=current[(i+1)%current.length],dp=side(p),dq=side(q);
        if(dp>=0)inside.push(p);else outside.push(p);
        if((dp>=0)!==(dq>=0)){
          const t=dp/(dp-dq),edge=p.map((v,j)=>v+(q[j]-v)*t);
          inside.push(edge);outside.push(edge);
        }
      }
      if(outside.length>=3)remain.push(outside);
      if(inside.length<3)break;
      current=inside;
    }
    return remain;
  }
  for(let i=x;i<X;i+=3)for(let j=z;j<Z;j+=3){
    const endX=Math.min(i+3,X),endZ=Math.min(j+3,Z);
    let pieces=[[[i,j],[endX,j],[endX,endZ],[i,endZ]]];
    for(const patch of patches)if(patch.x<endX&&patch.X>i&&patch.z<endZ&&patch.Z>j)
      pieces=pieces.flatMap(p=>subtract(p,patch));
    for(const poly of pieces)tiles.push(poly.map(([px,pz])=>[px,Y,pz]));
  }
  return tiles;
}

function addMarqueeCollision(physics,layout) {
  const surfaces={marble:'tile',plaster:'plaster',wood:'wood',carpet:'carpet',concrete:'concrete',metal:'metal',asphalt:'asphalt',roof:'concrete'};
  const batches=new Map();
  function face(points,normal,material,contactOnly=false) {
    const surface=surfaces[material],key=surface+(contactOnly?' cap':'');
    if(!batches.has(key))batches.set(key,{surface,contactOnly,vertices:[]});
    const {vertices}=batches.get(key);
    for(let i=1;i<points.length-1;i++) {
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((n,k)=>n-a[k]),[vx,vy,vz]=c.map((n,k)=>n-a[k]);
      const dot=(uy*vz-uz*vy)*normal[0]+(uz*vx-ux*vz)*normal[1]+(ux*vy-uy*vx)*normal[2];
      vertices.push(...a,...(dot>=0?b:c),...(dot>=0?c:b));
    }
  }
  const sides=[[[0,1,2,3],[0,-1,0]],[[0,4,5,1],[0,0,-1]],[[3,2,6,7],[0,0,1]],
    [[0,3,7,4],[-1,0,0]],[[1,5,6,2],[1,0,0]],[[4,7,6,5],[0,1,0]]];
  for(const b of layout.boxes) {
    if(b.collision===false)continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    const corners=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
    if(b.yaw) {
      const cx=(x+X)/2,cz=(z+Z)/2,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      const rotate=([dx,dy,dz])=>[c*dx+s*dz,dy,c*dz-s*dx];
      const points=corners.map(([px,py,pz])=>{
        const [dx,,dz]=rotate([px-cx,0,pz-cz]);return [cx+dx,py,cz+dz];
      });
      for(const [indices,normal] of sides)
        face(indices.map(i=>points[i]),rotate(normal),b.material,normal[1]===1);
      // Keep floor cells inside each rotated seating bank out of the nav graph.
      face(points.slice(0,4).map(([px,py,pz])=>[px,py+.08,pz]),[0,-1,0],b.material);
      continue;
    }
    if(b.kind==='propHull' || b.kind==='column' || b.kind==='fixtureHull') {
      physics.addBox(b.min,b.max,{tag:b.id,surface:surfaces[b.material]});
      // Cap the unreachable furniture tops in the navigation raster.
      face([[x,Y+.035,z],[X,Y+.035,z],[X,Y+.035,Z],[x,Y+.035,Z]],[0,-1,0],b.material);
      continue;
    }
    const rakedFloor=['stalls-carpet','north-stalls','south-stalls'].includes(b.id);
    for(const [indices,normal] of sides){
      if(normal[1]===1&&rakedFloor){
        for(const poly of marqueeExposedFloor(b,layout.seatTerraces))face(poly,normal,b.material);
      }else face(indices.map(i=>corners[i]),normal,b.material,normal[1]===1 && !['floor','platform'].includes(b.kind));
    }
  }
  for(const t of layout.seatTerraces){
    for(const f of t.polys)face(f.points,f.normal,f.material,(t.seatBase||!t.route)&&f.normal[1]===1);
    // Reject the floor cells hidden inside each solid stepped plinth.
    if(t.seatBase)face(t.outline.map(([x,z])=>[x,t.base+.08,z]),[0,-1,0],t.material);
  }
  for(const shape of [...layout.ramps,...layout.tiers,...layout.loges])
    for(const {points,normal} of shape.polys)face(points,normal,shape.material);
  for(const tier of [...layout.tiers,...layout.loges])for(const {a,b,height} of tier.rails) {
    const normal=[b[1]-a[1],0,a[0]-b[0]],y=tier.y;
    face([[a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+height,b[1]],[a[0],y+height,a[1]]],normal,'wood');
  }
  for(const {a,b,y,height} of layout.catwalkRails) {
    const normal=[b[1]-a[1],0,a[0]-b[0]];
    for(const offset of [.48,height])face([[a[0],y+offset-.06,a[1]],[b[0],y+offset-.06,b[1]],
      [b[0],y+offset,b[1]],[a[0],y+offset,a[1]]],normal,'metal');
  }
  for(const {vertices,surface,contactOnly} of batches.values()) {
    const args=[Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface];
    if(contactOnly)physics.addMovingTriangles(...args);
    else physics.addTriangles(...args);
  }
  physics.build();
  return {crates:[]};
}

export { addMarqueeCollision, createMarqueeLayout };
