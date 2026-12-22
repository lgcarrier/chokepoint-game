
// World metres, Y up, north at -Z. Both storeys share the same reactor footprint.
// Every floor cut is literal so the ceiling, the capsule and the graph agree.
function createIsotopeLayout() {
  const boxes = [], ramps = [], glass = [], rails = [], props = [], crates = [], doors = [];
  const footprint = [];
  const point = ([x,y,z]) => ({x,y,z});
  const volume = (a,b) => ({min:point(a),max:point(b)});
  function brush(id,kind,min,max,material,extra={}) {
    const item = {id,kind,min,max,material,render:true,...extra};
    boxes.push(item);
    return item;
  }
  function floor(id,x0,z0,x1,z1,y,material='concrete',thickness=.38) {
    footprint.push([x0,z0,x1,z1]);
    return brush(id,'floor',[x0,y-thickness,z0],[x1,y,z1],material);
  }
  function ramp(id,x0,z0,x1,z1,axis,ya,yb,material,stairs) {
    const top = [[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z]) => {
      const t = axis==='x' ? (x-x0)/(x1-x0) : (z-z0)/(z1-z0);
      return [x,ya+(yb-ya)*t,z];
    });
    const bottom = top.map(([x,y,z])=>[x,y-.22,z]);
    const polys = [{points:top,normal:[0,1,0]},{points:bottom,normal:[0,-1,0]}];
    for(const [i,normal] of [[0,[-1,0,0]],[1,[0,0,1]],[2,[1,0,0]],[3,[0,0,-1]]]) {
      const j=(i+1)%4;
      polys.push({points:[top[i],top[j],bottom[j],bottom[i]],normal});
    }
    ramps.push({id,axis,ya,yb,min:[x0,Math.min(ya,yb),z0],max:[x1,Math.max(ya,yb),z1],material,stairs,polys});
    footprint.push([x0,z0,x1,z1]);
  }
  function roof(id,x0,z0,x1,z1,y,material='concrete') {
    return brush(id,'roof',[x0,y,z0],[x1,y+.27,z1],material,{cap:true});
  }
  // Span coordinates follow the wall. Openings pass through its full thickness.
  function wall(id,axis,plane,start,end,bottom,top,material='concrete',openings=[]) {
    const horizontal=axis==='x',thickness=material==='metal'?.16:.42;
    function part(a,b,lo,hi,kind) {
      if(b<=a || hi<=lo)return;
      const min=horizontal?[a,lo,plane-thickness/2]:[plane-thickness/2,lo,a];
      const max=horizontal?[b,hi,plane+thickness/2]:[plane+thickness/2,hi,b];
      return brush(id+'-'+a+'-'+lo,kind,min,max,material,{cap:true});
    }
    let cursor=start;
    const pieces=[];
    for(const [a,b,h,style] of openings) {
      pieces.push(part(cursor,a,bottom,top,'wall'));
      part(a,b,bottom+h,top,'other');
      doors.push({id:id+'-'+a,axis,plane,start:a,end:b,bottom,top:bottom+h,style});
      cursor=b;
    }
    pieces.push(part(cursor,end,bottom,top,'wall'));
    return pieces.filter(Boolean);
  }
  function addTrim(walls,axis,side,start,end,y0,y1) {
    const i=axis==='x'?0:2;
    for(const w of walls) {
      const a=Math.max(w.min[i],start),b=Math.min(w.max[i],end);
      if(b<=a)continue;
      const height=t=>y0+(t-start)/(end-start)*(y1-y0);
      (w.trimRuns ||= []).push({axis,side,start:a,end:b,y0:height(a),y1:height(b)});
    }
  }
  function rail(...path) {
    for(let i=1;i<path.length;i++)rails.push({a:path[i-1],b:path[i]});
  }
  function prop(id,type,x,y,z,w,h,d,material) {
    props.push({id,type,position:[x,y,z],size:[w,h,d]});
    const min=[x-w/2,y,z-d/2],max=[x+w/2,y+h,z+d/2];
    if(type==='crate'||type==='hazardCrate') {
      crates.push(volume(min,max));
      for(const axis of [0,1,2])for(const high of [false,true]) {
        const a=min.slice(),b=max.slice();
        if(high)a[axis]=b[axis]-.10;else b[axis]=a[axis]+.10;
        brush(id+'-board-'+axis+'-'+high,'cover',a,b,'wood',{render:false,cap:axis===1&&high});
      }
    } else brush(id+'-hull','cover',min,max,material,{render:false,cap:true});
  }

  floor('north-apron',30,4,66,16,0);
  floor('garage-north-link',66,10,71,16,0);
  floor('garage',66,12,90,26,0);
  floor('locker',34,16,66,26,0);
  floor('decon-north',14,14,34,20,0);
  floor('decon-west',14,20,19,26,0);
  floor('decon-margin',19,25,34,26,0);
  ramp('decon-stairs',19,20,33,25,'x',0,-5,'grate',true);
  floor('decon-bottom',33,20,42.5,26,-5,'metal');
  floor('west-aisle',10,26,24,62,0);
  floor('west-ramp-top',24,53,32,62,0);
  ramp('west-ramp',24,32,32,53,'z',-5,0,'concrete',false);
  floor('west-ramp-landing',24,26,32,32,-5);

  floor('hall-north',32,26,62,44,0);
  floor('hall-south',32,48,62,54,0);
  floor('hall-vent-west',32,44,53,48,0);
  floor('hall-vent-east',58,44,62,48,0);
  floor('core',32,26,62,54,-5,'metal');
  // The offset baffle catches the first fall. Each landing is below the native
  // damage threshold and the 2.5 m riser cannot be climbed from below.
  brush('vent-offset-baffle','floor',[52.7,-2.72,43.8],[55.8,-2.5,48.2],'grate');
  floor('heaven-north',32,26,62,30,4.5,'grate',.20);
  floor('heaven-east',58,30,62,51,4.5,'grate',.20);
  ramp('hall-stairs',33,30,36,44,'z',4.5,0,'grate',true);
  ramp('locker-stairs',50,18,54,26,'z',0,4.5,'grate',true);
  floor('pipe-catwalk',62,35,68,63,4.5,'grate',.20);
  ramp('pipe-stairs',64,63,68,76,'z',4.5,0,'grate',true);
  floor('control-hut',38,54,48,62,0,'metal');
  floor('breaker-room',50,54,58,62,0,'metal');
  floor('lobby',26,62,58,78,0);
  floor('lobby-south-link',40,78,48,82,0);
  floor('security-yard',26,82,66,95,0);
  floor('yard-east-link',61,78,82,88,0);
  floor('silo-yard-north',62,26,94,35,0);
  floor('silo-yard-west',62,35,75,51,0);
  floor('silo-yard-east',80,35,94,51,0);
  floor('silo-yard-south',62,51,94,82,0);
  ramp('secret-stairs',75,35,80,51,'z',-5,0,'metal',true);
  floor('secret-tunnel',62,30,80,35,-5,'metal');
  const vent = {min:[53,0,44],max:[58,0,48],shelf:[54.45,-2.5,46],landing:[57,-5,46]};
  // The cover at the skylights can shatter, but the welded bars remain.
  for(const [i,a,b] of [[1,38,45],[2,49,56]]) {
    glass.push({id:'skylight-'+i,min:[a,9.49,34],max:[b,9.55,40]});
    brush('skylight-grate-hull-'+i,'other',[a,9.39,34],[b,9.48,40],'metal',
      {render:false,noNav:true,playerOnly:true});
    for(let x=a+.28;x<b;x+=.55)
      brush('skylight-'+i+'-bar-'+x.toFixed(2),'other',[x-.035,9.39,34],[x+.035,9.48,40],'metal',{cap:true});
  }
  roof('hall-roof-north',32,26,62,34,9.5);
  roof('hall-roof-south',32,40,62,54,9.5);
  for(const [x0,x1] of [[32,38],[45,49],[56,62]])roof('hall-roof-web-'+x0,x0,34,x1,40,9.5);
  roof('locker-roof',34,16,66,26,7.4);
  roof('decon-roof',14,14,34,26,4.5);
  roof('lobby-roof',26,62,58,78,5.8);
  roof('hut-roof',38,54,48,62,3.4,'metal');
  roof('breaker-roof',50,54,58,62,3.4,'metal');
  roof('garage-roof',66,12,90,26,5,'metal');
  // The low eaves shelter the west lane while admitting coastal light through
  // the long open side visible in the reference.
  roof('west-ramp-canopy',24,26,32,62,5.5,'metal');
  roof('west-aisle-canopy',10,26,16,62,5.5,'metal');

  const northHall=wall('hall-north','x',26,32,46,0,9.5,'concrete',[[42,46,3.7,'armored']]);
  // The locker gallery reaches the hall through its own elevated doorway.
  wall('hall-north-east','x',26,46,62,4.5,9.5,'concrete',[[50,54,3,'gallery']]);
  wall('locker-gallery-spandrel','x',26,46,62,0,4.5);
  addTrim(northHall,'x',1,32,46,4.5,4.5);
  const westHall = wall('hall-west','z',32,26,54,0,9.5);
  addTrim(westHall,'z',1,26,30,4.5,4.5);
  wall('hall-east','z',62,26,54,0,4.5,'concrete',[[37.2,41.4,3.4,'armored']]);
  wall('hall-east-clerestory','z',62,26,54,4.5,9.5,'concrete',[[43,46,3,'gallery']]);
  wall('hall-south','x',54,32,62,0,9.5,'concrete',[[40.4,44,3.2,'hut'],[52.5,55.2,3.1,'breaker']]);
  const coreWest=wall('core-west','z',32,26,54,-5,0,'concrete',[[27,31.8,3.8,'ramp']]);
  addTrim(coreWest,'z',-1,32,53,-5,0);
  brush('hall-stair-wall-return','wall',[32,0,30],[33.05,2.25,44],'concrete',{cap:true});
  wall('core-north','x',26,32,38.1,-5,0,'concrete',[[33.6,37.2,3.4,'decon']]);
  wall('decon-window-sill','x',26,38.1,41.6,-5,-4.1);
  brush('decon-window-header','other',[38.1,-2.1,25.79],[41.6,0,26.21],'concrete');
  wall('core-north-east','x',26,41.6,62,-5,0);
  glass.push({id:'decon-observation',min:[38.1,-4.1,25.95],max:[41.6,-2.1,26.05]});
  wall('core-east','z',62,26,54,-5,0,'concrete',[[30.8,34.6,3.5,'secret']]);
  wall('core-south','x',54,32,62,-5,0);
  wall('garage-west','z',66,12,26,0,5,'concrete',[[13,16,3.6,'apron'],[20,24,3.9,'locker']]);
  wall('garage-south','x',26,66,90,0,5,'concrete',[[78,84.5,2.8,'shutter']]);
  wall('garage-east','z',90,12,26,0,5);
  wall('garage-north','x',12,66,90,0,5);
  wall('locker-north','x',16,34,66,0,7.4,'concrete',[[40,48,4,'locker'],[50,54.5,4,'stair']]);
  wall('locker-west','z',34,16,26,0,7.4);
  wall('locker-east-shoulder','x',26,62,66,0,5);
  wall('decon-north','x',14,14,32,0,4.5,'concrete',[[29.6,32,3.3,'north']]);
  wall('decon-south','x',26,14,32,0,4.5,'concrete',[[15.2,19.4,3.7,'ramp-room']]);
  wall('west-lobby','x',62,10,32,0,5.5,'concrete',[[26.4,31.5,4,'arch']]);
  const screen=wall('west-screen','z',24,26,52,-5,1.18,'concrete');
  addTrim(screen,'z',-1,26,52,0,0);
  addTrim(screen,'z',1,32,53,-5,0);
  wall('hut-west','z',38,54,62,0,3.4,'metal');
  wall('hut-east','z',48,54,62,0,3.4,'metal');
  wall('breaker-west','z',50,54,62,0,3.4,'metal');
  wall('breaker-east','z',58,54,62,0,3.4,'metal');
  wall('lobby-north','x',62,32,58,0,5.8,'concrete',[[40.5,43.5,3.2,'hut'],[52.5,55,3.1,'breaker']]);
  wall('lobby-south','x',78,26,58,0,5.8,'concrete',[[41.5,46.5,4,'double']]);
  wall('lobby-east','z',58,62,78,0,5.8);
  wall('security-yard-blast-screen','x',84,39,49.5,0,2.85);
  wall('lobby-west','z',26,62,78,0,5.8);
  wall('secret-north','x',30,62,80,-5,0);
  wall('secret-south','x',35,62,75,-5,0);
  wall('secret-end','z',80,30,35,-5,0);
  wall('decon-bottom-west','z',33,25,26,-5,0);
  wall('decon-bottom-east','z',42.5,20,26,-5,0);
  wall('decon-bottom-north','x',20,33,42.5,-5,0);
  // Service trench retaining walls meet two different grades. Only the trim on
  // the inside descends with each flight; the deck above retains its own strip.
  for(const [id,axis,edge,a,b,y0,y1,side] of [
    ['secret-west','z',75,35,51,-5,0,1],['secret-east','z',80,35,51,-5,0,-1],
    ['decon-stair-north','x',20,19,33,0,-5,1],['decon-stair-south','x',25,19,33,0,-5,-1]
  ])addTrim(wall(id,axis,edge,a,b,-5,0,'darkConcrete'),axis,side,a,b,y0,y1);
  // Connect the bottom of the decon stairs to the under-hall opening.
  roof('decon-underpass',33,20,42.5,26,-.44);
  // Slab-union silhouette. Place barriers just outside the actual floor to
  // prevent unintentional exits without drawing across shared thresholds.
  function inside(x,z){return footprint.some(([a,b,c,d])=>x>=a&&x<c&&z>=b&&z<d);}
  for(const alongX of [true,false])for(const side of [-1,1])for(let q=4;q<=95;q++) {
    let start=null;
    for(let t=4;t<=96;t++) {
      const insideAt=offset=>alongX?inside(t+.5,q+offset):inside(q+offset,t+.5);
      const boundary=insideAt(-side*.5)&&!insideAt(side*.5);
      if(boundary&&start===null)start=t;
      if(!boundary&&start!==null) {
        wall('edge-'+alongX+'-'+q+'-'+side,alongX?'x':'z',q+side*.21,start,t,0,2.15);
        start=null;
      }
    }
  }
  // Raised edge protection leaves the gallery and stair thresholds clear.
  rail([36,4.5,30],[58,4.5,30],[58,4.5,51],[62,4.5,51]);
  rail([32,4.5,30],[33,4.5,30]);
  rail([33,4.5,30],[33,0,44]);rail([36,4.5,30],[36,0,44]);
  rail([50,0,18],[50,4.5,26]);rail([54,0,18],[54,4.5,26]);
  rail([62,4.5,35],[68,4.5,35],[68,4.5,63],[68,0,76]);
  rail([62,4.5,63],[64,4.5,63],[64,0,76]);
  rail([75,0,50.8],[75,0,35],[80,0,35],[80,0,50.8]);
  rail([20.6,0,20],[32.8,0,20]);rail([20.6,0,25],[32.8,0,25]);

  prop('containment-vessel','reactor',47,0,39,5.5,6,5.5,'metal');
  prop('lower-turbine','turbine',47,-5,39,5,4.1,5,'metal');
  for(const [n,z] of [[1,34],[2,43],[3,52]])
    prop('cooling-silo-'+n,'silo',89,0,z,5,7.5,5,'tealSteel');
  prop('freight-east','container',82.4,0,46,3,2.65,7,'tealSteel');
  prop('freight-south','container',78,0,62,6.5,2.65,2.5,'metal');
  prop('hall-freight','crate',39,0,35,2.4,1.8,2.4,'wood');
  prop('hall-freight-small','crate',38,0,37.5,1.6,1.35,1.6,'wood');
  prop('ramp-safety-box','hazardCrate',21.3,0,54.6,2.2,1.4,2.2,'wood');
  prop('core-service-crate','crate',37.7,-5,48.2,2.3,1.55,2.1,'wood');
  prop('control-console','console',46.2,0,56.3,2.3,1.26,1,'metal');
  prop('apron-pallet','crate',37,0,9,2,1.6,2,'wood');
  prop('security-pallet','crate',29.5,0,85.3,2.3,1.6,2.4,'wood');
  prop('garage-delivery','crate',85.5,0,17,2.4,1.65,2.4,'wood');

  // Chokepoint inventory in native metres. Each placement supplies both the
  // model transform and solid parts; e.g. the forklift cab remains open above
  // the seat and the toes of the barrier are wider than its concrete crown.
  const portHulls = {
    jersey_barrier:['concrete',[[-1.5,0,-.30,1.5,.33,.30],[-1.5,.33,-.13,1.5,.81,.13]]],
    generator:['metal',[[-1.10,0,-.48,1.10,1.21,.48],[-.17,1.21,-.19,.09,1.4,.06]]],
    ibc_tote:['metal',[[-.60,0,-.50,.60,1.145,.50]]],
    tarp_cargo:['wood',[[-1.20,0,-.70,1.20,1.04,.70],[-.10,1.04,-.62,1.09,1.45,.14],
      [0,1.04,.14,.65,1.27,.62]]],
    crate_stack:['wood',[[-.60,0,-.50,.60,.95,.50],[-.48,.95,-.40,.48,1.55,.40],
      [-.31,1.55,-.23,.26,1.90,.23]]],
    toolbox_cart:['metal',[[-.36,0,-.21,.36,.13,.21],[-.40,.13,-.23,.39,.93,.25]]],
    jerry_can:['metal',[[-.17,0,-.08,.17,.39,.08],[-.10,.39,-.05,.10,.46,.05]]],
    traffic_cone:['rubber',[[-.18,0,-.18,.18,.04,.18],[-.10,.04,-.10,.10,.38,.10],
      [-.051,.38,-.051,.051,.68,.051]]],
    forklift:['metal',[[-1.70,0,-.60,.58,1.24,.60],[-1.56,1.24,-.40,-1.22,1.60,.40],
      [-.88,1.24,-.24,-.70,1.66,.24],[.56,0,-.42,.78,2.04,.42],[.72,0,-.53,.80,1.42,.53],
      [.80,.01,-.37,1.70,.11,-.22],[.80,.01,.22,1.70,.11,.37],[-1.02,2,-.50,.32,2.11,.50],
      [-1.02,1.02,-.48,-.94,2,-.41],[-1.02,1.02,.41,-.94,2,.48],
      [.28,1.1,-.48,.40,2,-.41],[.28,1.1,.41,.40,2,.48]]],
  };
  function portProp(id,model,x,y,z,quarter=0,color) {
    const [material,hulls]=portHulls[model];
    const yaw=quarter*Math.PI/2,c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw));
    const world=(u,v,w)=>[x+c*u+s*w,y+v,z-s*u+c*w];
    const extents=[0,0,0];
    for(const [index,[x0,y0,z0,x1,y1,z1]] of hulls.entries()) {
      const a=world(x0,y0,z0),b=world(x1,y1,z1);
      const min=a.map((v,k)=>Math.min(v,b[k])),max=a.map((v,k)=>Math.max(v,b[k]));
      brush(id+'-part-'+index,'cover',min,max,material,{render:false,cap:y1>.42});
      extents[0]=Math.max(extents[0],2*Math.max(x-min[0],max[0]-x));
      extents[1]=Math.max(extents[1],y1);
      extents[2]=Math.max(extents[2],2*Math.max(z-min[2],max[2]-z));
    }
    props.push({id,type:'port',model,position:[x,y,z],size:extents,yaw,color});
  }
  // The low/high pairs form distinct silhouettes visible from each approach.
  portProp('apron-backup-diesel','generator',53.4,0,7.75,0,'yellow');
  portProp('apron-reserve-can','jerry_can',54.77,0,7.52);
  portProp('apron-reagent-lower','ibc_tote',56.25,0,8.08);
  portProp('apron-reagent-upper','ibc_tote',56.25,1.145,8.08);
  portProp('apron-reagent-low','ibc_tote',57.55,0,8.18);
  portProp('security-freight-stack','crate_stack',54.9,0,90.2,1);
  portProp('security-transfer-load','tarp_cargo',56.95,0,90.05);
  portProp('security-entry-barrier','jersey_barrier',59.3,0,83.15);
  portProp('security-entry-cone','traffic_cone',61.35,0,83.15);

  portProp('silo-yard-lift','forklift',84.15,0,30.05,0,'yellow');
  portProp('silo-yard-delivery','tarp_cargo',86.96,0,30.08,1);
  portProp('silo-yard-barrier','jersey_barrier',75.9,0,67.45,1);
  portProp('silo-yard-cooling-lower','ibc_tote',77.15,0,69.9);
  portProp('silo-yard-cooling-upper','ibc_tote',77.15,1.145,69.9);
  portProp('silo-yard-cooling-low','ibc_tote',78.46,0,70.0);
  portProp('silo-yard-queue-cone','traffic_cone',75.95,0,65.4);
  portProp('west-delivery-stack','crate_stack',21.0,0,42.4);
  portProp('west-delivery-load','tarp_cargo',21.0,0,44.45,1);
  portProp('west-drain-barrier','jersey_barrier',13.45,0,36.7);

  portProp('lobby-outbound-load','tarp_cargo',36.75,0,72.3);
  portProp('lobby-outbound-stack','crate_stack',38.72,0,72.65);
  portProp('lobby-inspection-tote','ibc_tote',48.75,0,73.4);
  portProp('hall-reagent-lower','ibc_tote',54.1,0,34.1);
  portProp('hall-reagent-upper','ibc_tote',54.1,1.145,34.1);
  portProp('hall-reagent-low','ibc_tote',55.42,0,34.18);
  portProp('hall-service-diesel','generator',38.7,0,49.6,0,'yellow');
  portProp('hall-tool-chest','toolbox_cart',37.05,0,49.9,0,'red');
  portProp('core-pump-supply','generator',40.45,-5,36.6,1,'yellow');
  portProp('core-tools','toolbox_cart',40.55,-5,34.85,1,'red');
  portProp('core-spare-rotor-stack','crate_stack',52.6,-5,30.8);
  portProp('core-spares-load','tarp_cargo',54.7,-5,30.65);

  const zones=[], anchors={};
  function zone(id,name,x0,z0,x1,z1,anchor,minY,maxY) {
    anchors[id]=anchor;
    zones.push({id,name,min:[x0,z0],max:[x1,z1],minY,maxY,anchor});
  }
  zone('spawn_ct','North Cooling Apron',30,4,66,16,[46,0,10],0,4);
  zone('spawn_t','South Security Yard',26,82,66,95,[44,0,88],0,4);
  zone('t_lobby','Reactor Lobby',26,62,58,78,[43,0,70],0,5.8);
  zone('control_hut','Control Hut',38,54,48,62,[42,0,58],0,3.4);
  zone('breaker_squeaky','Breaker Door',50,54,58,62,[53.8,0,58],0,3.4);
  zone('site_a_reactor_hall','Upper Reactor Hall',32,26,62,54,[46,0,46],0,9.5);
  zone('site_a_rafters_heaven','A Rafters & Heaven',32,26,62,51,[52,4.5,28],4.5,9.5);
  zone('site_b_containment_core','Lower Containment Core',32,26,62,54,[45,-5,45],-5,-.38);
  zone('west_ramp_hall','West Ramp Room',10,26,32,62,[28,0,55],-5,5.5);
  zone('outside_yard_east','Outside Yard',62,26,94,82,[70,0,55],0,9);
  zone('outside_pipe_catwalk','Outside Pipe Catwalk',62,35,68,63,[65.5,4.5,45],4.5,9);
  zone('outside_garage','North-East Garage',66,12,90,26,[75,0,20],0,5);
  zone('secret_service_tunnel','Secret Stairs & Tunnel',62,30,80,51,[68,-5,32.7],-5,0);
  zone('ct_rot_heaven','Locker Stair',34,16,66,26,[44,0,21],0,7.4);
  zone('ct_rot_west_ramp','North-West Decon Link',14,14,38,26,[17.2,0,18],-5,4.5);
  const connections=[];
  const link=(from,to,...via)=>connections.push({from,to,via});
  link('spawn_t','t_lobby',[50.6,0,85.5],[50.6,0,83],[46,0,82.6],[44,0,80]);
  link('spawn_t','outside_yard_east',[63,0,85.4],[70,0,80]);
  link('t_lobby','west_ramp_hall',[29,0,65.3],[29,0,60]);
  link('t_lobby','control_hut',[42,0,63]);
  link('t_lobby','breaker_squeaky',[53.8,0,65]);
  link('control_hut','site_a_reactor_hall',[42,0,52]);
  link('breaker_squeaky','site_a_reactor_hall',[53.8,0,51],[49.3,0,50]);
  link('site_a_reactor_hall','site_a_rafters_heaven',[34.5,0,45],[34.5,4.5,29.6],[35.2,4.5,28]);
  link('site_a_reactor_hall','site_b_containment_core',[51.8,0,46],vent.shelf,vent.landing,[56,-5,49],[46,-5,49]);
  connections[connections.length-1].oneWay=true;
  link('site_a_reactor_hall','outside_yard_east',[51.8,0,42.8],[56,0,39.3],[65,0,39.3],[70,0,41]);
  link('west_ramp_hall','site_b_containment_core',[28,0,53],[28,-5,32],[29,-5,29.2],[34.5,-5,29.2],[38.5,-5,42]);
  link('outside_yard_east','outside_pipe_catwalk',[70,0,76.9],[66,0,76.4],[66,4.5,62.5]);
  link('outside_pipe_catwalk','site_a_rafters_heaven',[60,4.5,44.5],[60,4.5,28]);
  link('outside_yard_east','secret_service_tunnel',[77.5,0,52],[77.5,-5,35],[77.5,-5,32.7]);
  link('secret_service_tunnel','site_b_containment_core',[60,-5,32.7],[54,-5,34],[53,-5,42]);
  link('outside_yard_east','outside_garage',[71.5,0,49],[71.5,0,32],[81,0,28],[81,0,24]);
  link('spawn_ct','ct_rot_heaven',[44,0,16.5]);
  link('spawn_ct','ct_rot_west_ramp',[32.5,0,15.2],[30.5,0,17.5]);
  link('spawn_ct','outside_garage',[63,0,14.4],[67.5,0,14.4]);
  link('ct_rot_heaven','site_a_reactor_hall',[44,0,27.5],[41.9,0,32],[42.5,0,43.5]);
  link('ct_rot_heaven','site_a_rafters_heaven',[48.8,0,18],[49.2,0,17.05],[52,0,17.05],[52,4.5,26]);
  link('ct_rot_heaven','outside_garage',[47,0,22],[50,0,23.8],[59,0,23.8],[67,0,22]);
  link('ct_rot_west_ramp','west_ramp_hall',[17.2,0,26.5],[17.2,0,51.8],[18.5,0,57.8],[25.2,0,57.8]);
  link('ct_rot_west_ramp','site_b_containment_core',[17.2,0,22.4],[19,0,22.4],[33,-5,22.4],[35.3,-5,22.4],[35.3,-5,27],[38.5,-5,42]);
  const chokes = {a_hut_squeaky_entry:[42,0,53],west_ramp_top:[28,0,53],
    outside_mid_silos:[71,0,52.5],secret_stairs_entry:[77.5,0,51.6]};
  const spawns={OPS:[[40,0,10],[43,0,12],[46,0,10],[49,0,12],[52,0,10]],
    MRC:[[38,0,89],[41,0,87],[44,0,89],[47,0,87],[50,0,89]]};
  const sites={A:volume([38,-.1,32],[56,2.1,48]),B:volume([39,-5.1,33],[55,-2.9,47])};
  const buyZones={OPS:[volume([30,-.1,4],[66,2.2,16])],MRC:[volume([26,-.1,82],[66,2.2,95])]};
  return {boxes,ramps,props,crates,rails,doors,glass,vent,zones,anchors,connections,chokes,spawns,sites,buyZones};
}

function addIsotopeCollision(physics,layout) {
  const surfaces={concrete:'concrete',darkConcrete:'concrete',rock:'stone',tealSteel:'metal',metal:'metal',
    yellow:'metal',grate:'metal',wood:'wood',rubber:'rubber'};
  const batches=new Map();
  function face(points,normal,surface) {
    if(!batches.has(surface))batches.set(surface,[]);
    const vertices=batches.get(surface);
    for(let i=1;i+1<points.length;i++) {
      const [a,b,c]=[points[0],points[i],points[i+1]];
      const u=b.map((v,k)=>v-a[k]),v=c.map((value,k)=>value-a[k]);
      const dot=(u[1]*v[2]-u[2]*v[1])*normal[0]+(u[2]*v[0]-u[0]*v[2])*normal[1]+(u[0]*v[1]-u[1]*v[0])*normal[2];
      vertices.push(...a,...(dot>=0?b:c),...(dot>=0?c:b));
    }
  }
  function solid(id,min,max,surface,cap,noNav=false,playerOnly=false) {
    physics.addBox(min,max,{surface,tag:id,noNav,playerOnly});
    // Deny unreachable wall/prop/roof tops to the baked graph while keeping
    // the entirely separate upper and lower walkable surfaces underneath.
    const atWalkway = max[1]===0 || id.startsWith('locker-gallery-spandrel-') ||
      (max[1]===4.5 && id.startsWith('hall-east-'));
    if(cap && !atWalkway) {
      const [a,,b]=min,[c,top,d]=max,y=top+.036;
      face([[a,y,b],[c,y,b],[c,y,d],[a,y,d]],[0,-1,0],surface);
    }
  }
  for(const {id,min,max,material,cap,noNav,playerOnly} of layout.boxes)solid(id,min,max,surfaces[material],cap,noNav,playerOnly);
  for(const r of layout.ramps)for(const p of r.polys)face(p.points,p.normal,surfaces[r.material]);
  for(const [index,{a,b}] of layout.rails.entries()) {
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.5);
    for(let i=0;i<=count;i++) {
      const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*i/count);
      solid('rail-post-'+index+'-'+i,[x-.045,y,z-.045],[x+.045,y+1,z+.045],'metal',true);
    }
    // Four sides of a sloping or level rail. No full rectangular collider
    // under an incline: headroom below the flight remains usable.
    const dx=a[2]===b[2]?0:.04,dz=dx===0?.04:0;
    const ring=p=>[[p[0]-dx,p[1]+.93,p[2]-dz],[p[0]+dx,p[1]+.93,p[2]+dz],
      [p[0]+dx,p[1]+1.01,p[2]+dz],[p[0]-dx,p[1]+1.01,p[2]-dz]];
    const p=ring(a),q=ring(b);
    const normals=[[0,-1,0],[dx,0,dz],[0,1,0],[-dx,0,-dz]];
    for(let i=0;i<4;i++){const j=(i+1)%4;face([p[i],q[i],q[j],p[j]],normals[i],'metal');}
    face([p[2],p[3],q[3],q[2]].map(([x,y,z])=>[x,y+.036,z]),[0,-1,0],'metal');
  }
  for(const [surface,vertices] of batches)physics.addTriangles(Float32Array.from(vertices),
    Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  physics.addNavDrop([layout.vent.min[0]-.6,0,layout.vent.shelf[2]],layout.vent.shelf);
  physics.addNavDrop(layout.vent.shelf,layout.vent.landing);
  physics.build();
  return {crates:layout.crates};
}

export { addIsotopeCollision, createIsotopeLayout };
