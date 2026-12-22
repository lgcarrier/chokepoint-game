import { nightshiftOfficeFurniture } from '../../shared/nightshift-art.js';

// Switchback is measured in metres with +Z toward the road. Every door, slab
// opening and stair below feeds the same world writer as the exterior terrain.
// Horizontal offsets from the storm-sewer axis and heights above its invert.
// The bore and its garage spandrel use the same surveyed cross-section.
function switchbackSewerProfile() {
  return [[-1.85,0],[-1.85,1.68],[-1.55,2.50],[-.94,3.05],[0,3.26],
    [.94,3.05],[1.55,2.50],[1.85,1.68],[1.85,0]];
}

function buildSwitchbackManor(writer) {
  const {box, ramp, face, glass} = writer;
  const furniture = [], sedans = [], boilers = [], lamps = [];
  const hall='manor_ground_floor', upper='manor_upper_floor', base='manor_basement_mechanical';
  const garage='manor_garage_east', veranda='manor_veranda_west', roof='manor_roof_deck', rear='manor_rear_terrace';
  function piece(id,x,y,z,X,Y,Z,material,kind='detail',collide=false,options={}) {
    return box(id,[x,y,z],[X,Y,Z],material,{kind,collide,...options});
  }
  function floor(id,x,z,X,Z,y,material,thickness=.23,kind='floor') {
    const slab=piece(id,x,y-thickness,z,X,y,Z,material,kind,true);
    if(y===8&&(id.startsWith('lounge-slab-')||id.startsWith('garage-slab-'))) {
      const a=Math.max(42,x),b=Math.min(76,X),c=Math.max(14,z),d=Math.min(32,Z),h=y-thickness-.008;
      if(b>a&&d>c)face(id+'-concrete-soffit',[[a,h,c],[b,h,c],[b,h,d],[a,h,d]],'concrete');
    }
    return slab;
  }
  // Slice structural floors into rectangular strips around the actual shafts.
  function floorWithHoles(id,x,z,X,Z,y,material,holes,kind='floor') {
    const edges=[...new Set([x,X,...holes.flatMap(h=>[h[0],h[2]])])].sort((a,b)=>a-b);
    let number=0;
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1], b=edges[i], mid=(a+b)/2;
      const openings=holes.filter(h=>h[0]<mid&&h[2]>mid).sort((p,q)=>p[1]-q[1]);
      let start=z;
      for(const h of openings) {
        if(h[1]>start)floor(id+'-'+number++,a,start,b,h[1],y,material,.22,kind);
        start=h[3];
      }
      if(start<Z)floor(id+'-'+number++,a,start,b,Z,y,material,.22,kind);
    }
  }
  // Openings are ordered along the wall. Glazed bays have an actual sill,
  // jambs, transom and solid panes. At breach points the pane is
  // registered with the engine's breakable-glass controller instead.
  function facade(id,axis,plane,a,b,y,top,mat,openings=[],depth=.32) {
    const alongX=axis==='x';
    function span(key,l,h,lo,hi,finish,kind='detail',collide=false,wide=depth) {
      if(h<=l||hi<=lo)return;
      const min=alongX?[l,lo,plane-wide/2]:[plane-wide/2,lo,l];
      const max=alongX?[h,hi,plane+wide/2]:[plane+wide/2,hi,h];
      if(kind==='breakable')glass(id+'-'+key,min,max);
      else box(id+'-'+key,min,max,finish,{kind,collide});
    }
    let cursor=a;
    for(const [i,[left,right,style,sill,head]] of openings.entries()){
      span('wall-'+i,cursor,left,y,top,mat,'wall',true);
      const key=style+'-'+i, isPane=style==='bay'||style==='breach';
      if(sill>0)span(key+'-sill',left,right,y,y+sill,mat,'wall',true);
      span(key+'-head',left,right,y+head,top,mat,'header',true);
      if(isPane) {
        span(key+'-glass',left+.06,right-.06,y+sill,y+head,'glass',
          style==='breach'?'breakable':'window',true,.055);
        if(sill)span(key+'-ledge',left-.05,right+.05,y+sill-.08,y+sill+.055,'cedar','detail',false,depth+.20);
        if(style==='bay') {
          const divisions=Math.max(2,Math.round((right-left)/1.3));
          for(let j=1;j<divisions;j++){
            const t=left+(right-left)*j/divisions;
            span(key+'-mullion-'+j,t-.038,t+.038,y+sill,y+head,'cedar','detail',false,depth*.55);
          }
          span(key+'-transom',left,right,y+head-.45,y+head-.40,'cedar','detail',false,depth*.55);
        }
      }
      span(key+'-left-jamb',left-.055,left+.055,y+sill,y+head,'cedar','detail',false,depth+.05);
      span(key+'-right-jamb',right-.055,right+.055,y+sill,y+head,'cedar','detail',false,depth+.05);
      span(key+'-lintel',left-.14,right+.14,y+head-.025,y+head+.14,'cedar','detail',false,depth+.085);
      cursor=right;
    }
    span('wall-end',cursor,b,y,top,mat,'wall',true);
  }
  function rail(id,axis,plane,start,end,y,material='cedar',height=.94) {
    const alongX=axis==='x';
    function run(key,l,r,low,high,width,mat,physical=false){
      if(alongX)piece(id+key,l,low,plane-width/2,r,high,plane+width/2,mat,'rail',physical);
      else piece(id+key,plane-width/2,low,l,plane+width/2,high,r,mat,'rail',physical);
    }
    run('-toe',start,end,y+.125,y+.225,.12,material);
    run('-cap',start,end,y+height-.12,y+height,.18,material,true);
    const major=Math.ceil((end-start)/2.4), n=major*5;
    for(let j=0;j<=n;j++){
      const t=start+(end-start)*j/n, post=j%5===0?.085:.042;
      run('-baluster-'+j,t-post,t+post,y+(j%5===0?0:.20),y+height-.09,post*2,material);
    }
  }
  function shaftRails(id,x,z,X,Z,y) {
    // Set the upper ends back from the landing so an escort can turn past
    // the cap with the full player-radius allowance.
    rail(id+'-west','z',x,z+.62,Z,y);
    rail(id+'-east','z',X,z+.62,Z,y);
    rail(id+'-end','x',Z,x,X,y);
  }
  function office(id,model,x,y,z,w,h,d,yaw=0) {
    furniture.push({model,position:[x,y,z],size:[w,h,d],yaw});
    const turn=Math.abs(Math.sin(yaw))>.9,hw=(turn?d:w)/2,hd=(turn?w:d)/2;
    box(id+'-hull',[x-hw,y,z-hd],[x+hw,y+h,z+hd],'wood',{kind:'prop',render:false,collide:true,solidBox:model==='visitor-sofa'});
  }
  function light(id,x,y,z,style='lantern') {
    lamps.push({id,position:[x,y-.22,z],style});
    piece(id+'-back',x-.24,y-.08,z-.19,x+.24,y,z+.19,'darkSteel');
    if(style==='strip'){
      piece(id+'-bar',x-1.04,y-.14,z-.12,x+1.04,y-.04,z+.12,'white');
      piece(id+'-tube',x-.95,y-.185,z-.078,x+.95,y-.14,z+.078,'amber');
    }else{
      piece(id+'-rod',x-.024,y-.29,z-.024,x+.024,y-.06,z+.024,'brass');
      piece(id+'-shade',x-.24,y-.47,z-.24,x+.24,y-.27,z+.24,'brass');
      piece(id+'-globe',x-.19,y-.52,z-.19,x+.19,y-.455,z+.19,'amber');
    }
  }

  // Continuous masonry under the inhabited floors. The podium reaches the
  // native terrain below the landscape cut, including the uphill terrace.
  const footing=-1;
  piece('veranda-foundation',28,footing,16,38,7.78,34,'fieldstone','wall',true);
  piece('west-hall-foundation',38,footing,14,42,7.78,34,'fieldstone','wall',true);
  piece('court-foundation',42,footing,32,80,7.78,34,'fieldstone','wall',true);
  // The final straight sewer run crosses beneath the east garage bay at
  // z=27, y=4.5. The stone spandrel follows the bore's actual profile at the
  // external cross-section; the uppermost arch has 3.26 m of headroom.
  const conduitX=80,conduitZ=27,invert=4.5,soffit=7.78,spread=1.92;
  piece('garage-north-footing',76,footing,14,conduitX,soffit,conduitZ-spread,'fieldstone','wall',true);
  piece('garage-south-footing',76,footing,conduitZ+spread,conduitX,soffit,32,'fieldstone','wall',true);
  piece('garage-invert-footing',76,footing,conduitZ-spread,conduitX,invert-.012,conduitZ+spread,'concrete','foundation',true);
  // Reveal only the edge of the invert at the façade. Its concrete walking
  // surface belongs to the conduit, so the two decks never flicker.
  face('garage-invert-edge',[[conduitX,invert,conduitZ-spread],[conduitX,invert,conduitZ+spread],
    [conduitX,invert-.012,conduitZ+spread],[conduitX,invert-.012,conduitZ-spread]],'concrete',{collide:true});
  const easement=[[-spread,0],...switchbackSewerProfile(),[spread,0]];
  for(let i=1;i<easement.length;i++) {
    const [a,h]=easement[i-1],[b,H]=easement[i];
    if(a===b)continue;
    face('garage-arch-spandrel-'+i,[[conduitX,soffit,conduitZ+a],[conduitX,soffit,conduitZ+b],
      [conduitX,invert+H,conduitZ+b],[conduitX,invert+h,conduitZ+a]],'fieldstone',{collide:true});
  }
  floor('mechanical-slab',42,14,76,32,4.5,'concrete',5.5);
  facade('mechanical-west','z',42,14,32,4.5,7.78,'concrete');
  facade('mechanical-north','x',14,42,76,4.5,7.78,'concrete');
  facade('mechanical-south','x',32,42,76,4.5,7.78,'concrete');
  facade('mechanical-east','z',76,14,32,4.5,7.78,'concrete',[[25.4,28.6,'duct',0,2.70]]);
  floorWithHoles('lounge-slab',38,14,66,34,8,'wood',[[41.9,18,45.1,28]]);
  floorWithHoles('garage-slab',66,16,80,34,8,'concrete',[[70,18,73,28]]);
  floor('veranda-deck',28,16,38,34,8,'wood',.22);
  floorWithHoles('suite-deck',34,14,70,34,11.5,'wood',[[59,18,62,28]]);
  floorWithHoles('maintenance-roof',33.8,13.65,70.3,34.25,14.8,'roof',[[48,20,53,25]],'roof');
  function interiorFlight(id,x,X,top,bottom,material) {
    ramp(id,x,18,X,28,'z',top,bottom,material,true);
    // Discrete risers and nosings share a material batch, while the actor
    // capsule and followers travel over a continuous structural flight.
    const steps=Math.ceil((top-bottom)/.175),rise=(top-bottom)/steps,run=10/steps;
    for(let i=0;i<steps;i++) {
      const z=18+i*run, y=top-i*rise;
      piece(id+'-tread-'+i,x,y-rise-.025,z,X,y+.004,z+run,material);
      piece(id+'-nosing-'+i,x+.04,y-.022,z+run-.03,X-.04,y+.009,z+run+.012,
        material==='wood'?'cedar':'steel');
    }
    // Side entry halfway up a flight leaves an escort standing against a
    // vertical stringer. The continuous handrail makes both ends the real
    // navigation portals, with enough landing room to round the newel post.
    const highZ=18.62, lowZ=27.86;
    const yAt=z=>top+(bottom-top)*(z-18)/10;
    for(const [side,plane] of [[-1,x+.075],[1,X-.075]]) {
      const guard=id+'-handrail-'+side,high=yAt(highZ),low=yAt(lowZ);
      const corners=[[plane,high,highZ],[plane,low,lowZ],[plane,low+.94,lowZ],[plane,high+.94,highZ]];
      face(guard+'-guard',corners,material,{collide:true,render:false});
      const finish=material==='wood'?'cedar':'steel';
      ramp(guard+'-cap',plane-.055,highZ,plane+.055,lowZ,'z',high+.96,low+.96,finish,false,
        {collide:false,thickness:.095});
      for(let j=0;j<=7;j++){
        const z=highZ+(lowZ-highZ)*j/7, y=yAt(z);
        piece(guard+'-post-'+j,plane-.045,y,z-.045,plane+.045,y+.91,z+.045,finish);
      }
    }
  }
  interiorFlight('mechanical-hall-flight',41.9,45.1,8,4.5,'concrete');
  interiorFlight('mechanical-garage-flight',70,73,8,4.5,'concrete');
  interiorFlight('grand-timber-flight',59,62,11.5,8,'wood');
  shaftRails('hall-stair-guard',41.9,18,45.1,28,8);
  shaftRails('garage-stair-guard',70,18,73,28,8);
  shaftRails('suite-stair-guard',59,18,62,28,11.5);

  // The service terrace falls gently to the two rear thresholds.
  piece('rear-court-footing',28,footing,6,80,8.24,12,'fieldstone','wall',true);
  floor('rear-court',28,6,80,12,8.5,'gravel',.26);
  // Carry the sloping threshold down to the same footing instead of leaving
  // a thin slab spanning the terrain cut. Its walking surface is unchanged.
  ramp('rear-court-stone-threshold',28,12,80,14,'z',8.5,8,'stone',true,{thickness:8.5-footing});
  piece('west-service-footing',28,footing,14,38,7.77,16,'fieldstone','wall',true);
  floor('west-veranda-landing',28,14,38,16,8,'stone');
  // The east doorstep is also the ceiling above the north end of the plant.
  floor('rear-service-doorstep',66,14,80,16,8,'stone',.22);
  facade('rear-wall','x',6,28,80,8.5,10.65,'fieldstone');
  facade('rear-west-return','z',28,6,12,8.5,9.58,'fieldstone',[[8.1,11.9,'open',0,1.08]]);
  facade('rear-east-return','z',80,6,12,8.5,9.58,'fieldstone');
  for(const x of [31,37.5,46,61.5,69,77]){
    piece('terrace-planter-'+x,x-.50,8.5,7,x+.50,9.03,8.03,'stone','prop',true,{solidBox:true});
    piece('terrace-shrub-'+x,x-.46,9.03,7.07,x+.46,9.65,7.95,'hedge');
  }

  const bay=(a,b,sill=.86,head=2.76)=>[a,b,'bay',sill,head];
  const door=(a,b,head=2.68)=>[a,b,'door',0,head];
  facade('main-porch','x',34,38,66,8,11.5,'fieldstone',
    [[39.2,41.8,'breach',0,2.75],bay(43.2,47.6),door(50.05,53.95,2.97),bay(56.4,60.7),bay(62.2,64.85)]);
  facade('hall-veranda','z',38,14,34,8,11.5,'plaster',
    [bay(17,20),door(20.9,25.1,2.94),bay(27.8,31.6)]);
  facade('hall-garage','z',66,14,34,8,11.5,'fieldstone',[door(23.8,26.2)]);
  facade('main-north','x',14,38,66,8,11.5,'fieldstone',
    [bay(39.6,43.5),bay(45.8,49.2),door(51.5,54.5),bay(57.5,61.2)]);
  facade('garage-south','x',34,66,80,8,11.5,'fieldstone',[door(70,76,2.50)]);
  facade('garage-east','z',80,16,34,8,11.5,'fieldstone',[bay(18,22,1.54),bay(28,32,1.54)]);
  facade('garage-north','x',16,66,80,8,11.5,'fieldstone',[door(70.8,73.2)]);
  for(let j=0;j<5;j++)piece('garage-shutter-'+j,70,10.52+j*.16,33.69,76,10.65+j*.16,34.14,'steel');
  for(const x of [70.16,75.84])
    piece('garage-guide-'+x,x-.06,8,33.66,x+.06,10.49,33.83,'darkSteel');
  for(const side of [-1,1]){
    const x=52+side*1.89;
    piece('open-oak-door-'+side,x-.088,8,32.48,x+.088,10.89,33.95,'cedar','door',true);
    piece('brass-door-pull-'+side,x-.11,9.0,32.62,x+.11,9.40,32.69,'brass');
  }

  facade('sunroom-south','x',34,28,38,8,11.18,'fieldstone',[bay(28.55,32.7,.48,2.98),bay(33.25,37.5,.48,2.98)]);
  facade('sunroom-west','z',28,16,34,8,11.18,'fieldstone',
    [bay(16.65,19.15,.48,2.98),[19.65,22.52,'breach',0,2.98],door(23.2,26.8,2.88),bay(27.46,33.37,.48,2.98)]);
  facade('sunroom-north','x',16,28,38,8,11.18,'fieldstone',[bay(28.55,32.7,.48,2.98),bay(33.25,37.5,.48,2.98)]);
  // Only the projected portion of the lean-to is glazed. The suite floor is
  // the actual ceiling above its inner four metres.
  ramp('sunroom-glazed-canopy',27.72,15.72,34,34.28,'x',11.20,12.42,'glass',false,{thickness:.075,noNav:true});
  for(let z=15.76;z<34.3;z+=1.69)
    ramp('sunroom-rafter-'+z,27.71,z-.045,34,z+.045,'x',11.26,12.48,'cedar',false,{thickness:.14,collide:false});
  for(const x of [27.78,29.8,31.88,33.91]){
    const y=11.23+(x-27.72)/6.28*1.22;
    piece('glazing-cap-'+x,x-.04,y,15.72,x+.04,y+.065,34.28,'brass');
  }
  for(const z of [16,34])
    face('sunroom-rake-'+z,[[27.84,11.16,z],[34,11.16,z],[34,12.41,z]],'glass',{collide:true});

  // The top-storey façade is recessed, leaving a continuous covered loggia.
  facade('suite-front','x',30.75,34,70,11.5,14.8,'cedar',
    [bay(35.3,39,.68,2.6),bay(40.2,43.75,.68,2.6),door(46.0,49.4),bay(50.9,54.5,.68,2.6),
      door(56.4,59.0),bay(60.4,63.1,.68,2.6),bay(65,68.5,.68,2.6)]);
  facade('suite-rear','x',14,34,70,11.5,14.8,'cedar',
    [bay(35.4,39.7),bay(42.5,46.9),bay(50.5,54.5),bay(58.5,63),bay(65,68.6)]);
  facade('suite-west','z',34,14,30.75,11.5,14.8,'cedar',[bay(17.2,21.6),bay(24.1,28.75)]);
  facade('suite-east','z',70,14,30.75,11.5,14.8,'cedar',[bay(18.4,22.6),bay(24,28.5)]);
  rail('front-loggia-balustrade','x',33.82,34.2,69.82,11.5);
  rail('west-loggia-balustrade','z',34.2,30.78,33.82,11.5);
  rail('east-loggia-balustrade','z',69.82,30.78,33.82,11.5);
  for(const x of [34.2,39.1,44.4,49.45,54.55,59.60,64.9,69.82]){
    piece('balcony-carved-pier-'+x,x-.13,11.5,33.63,x+.13,14.61,33.92,'cedar','wall',true);
    piece('balcony-post-collar-'+x,x-.195,13.97,33.57,x+.195,14.17,33.98,'wood');
  }
  for(const x of [38.25,44.75,49.45,54.55,61.0,65.75])
    piece('porch-pilaster-'+x,x-.11,8,34.14,x+.11,11.49,34.39,'fieldstone','wall',true);
  piece('porch-fascia',33.86,11.36,34.01,70.19,11.54,34.25,'cedar');
  piece('loggia-fascia',33.76,14.47,33.9,70.32,14.78,34.33,'cedar');

  // Steep intersecting slate gables bookend the low maintenance roof and
  // skylight. The ridge bridge reaches its walkable west apron at z=18.
  function gable(id,x,z,X,Z,eave,ridge,walkable=true){
    const mid=(x+X)/2;
    ramp(id+'-west',x,z,mid,Z,'x',eave,ridge,'roof',false,{thickness:.20,noNav:!walkable});
    ramp(id+'-east',mid,z,X,Z,'x',ridge,eave,'roof',false,{thickness:.20,noNav:!walkable});
    // The timber attic ceiling closes the volume under the two slate pitches.
    const soffit=eave+.055;
    face(id+'-attic-ceiling',[[x,soffit,z],[X,soffit,z],[X,soffit,Z],[x,soffit,Z]],'wood',{collide:true});
    for(const [end,sign] of [[z+.24,-1],[Z-.24,1]]){
      const skin=[[x+.28,eave-.13,end],[X-.28,eave-.13,end],[mid,ridge-.18,end]];
      face(id+'-gable-'+sign,sign>0?skin:skin.reverse(),'cedar',{collide:true});
      const frontLoft=id==='principal-gable'&&sign>0;
      for(let t=x+1;t<X-.55;t+=.55){
        const h=eave+(ridge-eave)*(1-Math.abs(t-mid)/(mid-x))-.24;
        if(h>eave+.06&&(!frontLoft||Math.abs(t-mid)>3.20))
          piece(id+'-batten-'+sign+'-'+t,t-.029,eave,end-.032,t+.029,h,end+.032,'wood');
      }
      // The walnut verge and recessed dormer glazing are visible from the road.
      for(const [a,b,ya,yb] of [[x,mid,eave,ridge],[mid,X,ridge,eave]])
        ramp(id+'-verge-'+sign+'-'+a,a,end-.13,b,end+.13,'x',ya-.035,yb-.035,'cedar',false,{thickness:.235,collide:false});
      if(frontLoft) {
        const l=mid-3.18,r=mid+3.18,sill=eave+.36,head=eave+2.38,zFace=end+.043;
        piece('gable-window-recess',l,sill,zFace,r,head,zFace+.035,'darkSteel');
        piece('gable-window-glass',l+.09,sill+.10,zFace+.037,r-.09,head-.10,zFace+.055,'glass');
        for(let j=0;j<=5;j++){
          const t=l+(r-l)*j/5;
          piece('gable-window-frame-'+j,t-.056,sill-.035,zFace+.045,t+.056,head+.035,zFace+.125,'cedar');
        }
        for(const y of [sill,sill+1.40,head])
          piece('gable-window-rail-'+y,l-.10,y-.055,zFace+.045,r+.10,y+.055,zFace+.14,'cedar');
      }
      piece(id+'-tie-'+sign,x+.18,eave-.19,end-.14,X-.18,eave+.06,end+.14,'cedar');
    }
    piece(id+'-ridge',mid-.098,ridge-.02,z-.04,mid+.098,ridge+.105,Z+.04,'darkSteel');
  }
  gable('principal-gable',40.2,25.45,63.8,35.18,14.85,19.35);
  gable('west-slate-wing',33.25,23.65,40.2,34.77,14.82,16.60);
  gable('east-slate-wing',63.8,23.65,70.8,34.77,14.82,16.58);
  gable('library-gable',53.8,13.05,68.6,20.2,14.82,17.28);
  gable('garage-coach-roof',69.7,15.4,80.65,34.64,11.53,14.03,false);
  floor('garage-roof-liner',70,16,80,34,11.5,'wood',.12,'roof');
  piece('chimney',63.8,14.75,19.82,64.95,18.78,20.92,'fieldstone','wall',true);
  piece('chimney-cap',63.65,18.76,19.69,65.1,18.93,21.05,'stone','prop',true);
  // A three-metre clear aperture remains below the single breakable pane.
  // No roof truss crosses this well after the glass shatters.
  glass('suite-skylight',[48,14.78,20],[53,14.83,25]);
  for(const x of [47.94,53.06])piece('skylight-curb-x-'+x,x-.065,14.60,19.90,x+.065,14.90,25.10,'darkSteel');
  for(const z of [19.94,25.06])piece('skylight-curb-z-'+z,47.88,14.60,z-.065,53.12,14.90,z+.065,'darkSteel');

  // Mechanical plant connects both enclosed flights. Plant equipment sits
  // on housekeeping pads, keeping the south service aisle clear to the duct.
  for(const x of [53.1,57.2]){
    boilers.push({x,y:4.5,z:19.2});
    box('boiler-hull-'+x,[x-1.14,4.5,17.56],[x+1.14,6.61,20.84],'steel',{kind:'prop',render:false,solidBox:true});
  }
  for(let i=0;i<3;i++){
    const x=61.7+i*1.38;
    piece('switchgear-'+i,x,4.5,14.45,x+1.25,6.73,15.34,'steel','prop',true,{solidBox:true});
    piece('switchgear-face-'+i,x+.05,4.58,15.341,x+1.20,6.62,15.378,'darkSteel');
    piece('switchgear-access-'+i,x+.115,4.65,15.38,x+1.135,6.52,15.41,'steel');
    piece('switchgear-plate-'+i,x+.23,6.11,15.415,x+.85,6.38,15.432,'white');
    piece('switchgear-handle-'+i,x+1.00,5.44,15.42,x+1.055,5.70,15.475,'brass');
  }
  for(const x of [50.5,56.5,66.2,73.8])light('mechanical-fixture-'+x,x,7.73,23,'strip');
  for(const x of [68,74.7])light('garage-fixture-'+x,x,11.26,30,'strip');
  sedans.push({id:'coach-saloon',position:[77.34,8,27.85],size:[2.16,1.48,4.72]});
  box('saloon-hull',[76.30,8,25.56],[78.38,9.39,30.14],'steel',{kind:'prop',render:false,solidBox:true});
  piece('service-bench',77.24,8.79,17.25,79.39,8.93,18.19,'wood','prop',true);
  for(const x of [77.35,79.23])for(const z of [17.36,18.07])
    piece('bench-leg-'+x+'-'+z,x-.05,8,z-.05,x+.05,8.79,z+.05,'steel','prop',true);
  piece('workshop-toolboard',77.13,9.33,16.20,79.58,10.48,16.29,'cedar');
  for(let j=0;j<8;j++){
    const x=77.37+j*.25;
    piece('tool-grip-'+j,x,9.49,16.31,x+.042,9.86+(j%3)*.09,16.38,'darkSteel');
    piece('tool-head-'+j,x-.044,9.83+(j%3)*.09,16.31,x+.084,9.95+(j%3)*.09,16.38,'steel');
  }

  // The lodge uses the same manufactured furnishings as the other indoor maps.
  office('hall-sofa','visitor-sofa',61.8,8,31.75,2.85,1.01,.91,Math.PI);
  office('north-reading-sofa','visitor-sofa',48.32,8,14.87,2.71,1.01,.93);
  office('west-reading-sofa','visitor-sofa',39.00,8,18.62,2.53,.95,.90,Math.PI/2);
  const readingTables=[[50.44,16.39,1.62,.71],[40.58,18.62,.68,1.45]];
  for(const [x,z,w,d] of readingTables) {
    piece('library-tabletop-'+x,x-w/2,8.40,z-d/2,x+w/2,8.49,z+d/2,'wood','prop',true,{solidBox:true});
    for(const side of [-1,1])for(const dir of [-1,1]) {
      const px=x+side*(w/2-.11),pz=z+dir*(d/2-.09);
      piece('library-table-leg-'+px+'-'+pz,px-.035,8,pz-.035,px+.035,8.40,pz+.035,'brass');
    }
    for(let j=0;j<3;j++)
      piece('lodge-book-'+x+'-'+j,x-.26+.015*j,8.49+j*.054,z-.115,x+.05+.015*j,8.54+j*.054,z+.108,
        ['darkSteel','fabric','red'][j]);
  }
  const artX=56.04,artZ=14.185;
  piece('landscape-print-frame',artX-1.12,9.04,artZ,artX+1.12,10.46,artZ+.075,'cedar');
  piece('landscape-print-paper',artX-1.065,9.09,artZ+.077,artX+1.065,10.41,artZ+.086,'paint');
  for(const [j,[col,baseline,crest]] of [
    ['stone',9.25,[.48,.76,.50,.92,.60,.87,.47]],['pine',9.16,[.40,.30,.53,.36,.74,.28,.33]],
  ].entries()) {
    for(let i=1;i<crest.length;i++){
      const l=artX-.98+(i-1)*1.96/6,r=l+1.96/6,plane=artZ+.09+j*.005;
      face('mountain-print-'+j+'-'+i,[[l,baseline,plane],[r,baseline,plane],[r,9.20+crest[i],plane],[l,9.20+crest[i-1],plane]],col);
    }
  }
  office('library-shelf','binder-bookcase',65.43,8,20.15,2.56,2.23,.51,-Math.PI/2);
  office('hall-planter','office-planter',55.63,8,32.56,.72,1.54,.72);
  office('sunroom-sofa','visitor-sofa',33.5,8,32.38,2.56,.97,.91,Math.PI);
  office('sunroom-citrus','office-planter',30.42,8,18.44,.91,1.67,.91);
  office('suite-bookcase','binder-bookcase',38.8,11.5,14.76,2.58,2.12,.46);
  office('suite-sofa','visitor-sofa',64.8,11.5,27.86,2.58,1.02,.94,Math.PI/2);
  office('study-table','pedestal-desk',41.5,11.5,27.18,1.85,.80,.87,Math.PI);
  office('suite-fern','office-planter',68.6,11.5,24.18,.85,1.56,.85);
  for(const x of [47.4,56.6,63.2])light('lounge-pendant-'+x,x,11.26,23.3);
  lamps.push({id:'hall-chandelier',position:[52.35,10.65,23.3],style:'lantern'});
  for(const x of [39.3,47.4,55.5,65])light('suite-pendant-'+x,x,14.49,27.15);
  for(const x of [30.65,35.4])light('conservatory-pendant-'+x,x,11.18,28.36);
  // An angled hearth, bedstead and layered textiles give each floor its own silhouette.
  piece('hall-hearth',38.30,8,27.03,39.55,8.27,30.16,'stone','prop',true);
  piece('hall-fireplace',38.30,8.26,27.24,39.08,11.25,29.95,'fieldstone','wall',true);
  piece('firebox',39.08,8.31,27.61,39.11,9.45,29.60,'darkSteel');
  piece('hearth-embers',39.11,8.4,27.97,39.14,8.60,29.23,'amber');
  piece('oak-mantel',38.31,9.59,27.10,39.30,9.78,30.07,'cedar');
  piece('hall-runner',49.2,8.005,26.5,54.8,8.016,32.15,'fabric');
  for(const x of [49.42,54.58])
    piece('runner-inlay-x-'+x,x-.026,8.016,26.72,x+.026,8.023,31.93,'brass');
  for(const z of [26.72,31.93])
    piece('runner-inlay-z-'+z,49.40,8.016,z-.026,54.60,8.023,z+.026,'brass');
  piece('suite-bed-base',36.42,11.5,17.65,39.07,11.90,20.58,'cedar','prop',true);
  piece('suite-headboard',36.38,11.84,17.5,39.11,12.73,17.72,'cedar','prop',true);
  piece('duvet',36.46,11.90,17.78,39.03,12.07,20.52,'white');
  piece('wool-throw',36.45,12.07,19.41,39.04,12.11,20.07,'fabric');
  for(const x of [36.78,37.96])
    piece('suite-pillow-'+x,x,12.07,17.88,x+.83,12.19,18.35,'white');
  for(const z of [17.55,23.95,29.72])
    for(const [x,X] of [[38.35,58.8],[62.25,65.70]])
      piece('hall-cross-timber-'+x+'-'+z,x,11.05,z-.095,X,11.27,z+.095,'cedar');
  for(const z of [17.45,27.78])
    piece('suite-cross-timber-'+z,34.24,14.39,z-.11,69.74,14.59,z+.11,'cedar');

  const anchors={
    [hall]:[52,8,24], [upper]:[54,11.5,22], [base]:[57,4.5,26.7],
    [garage]:[74,8,25.5], [veranda]:[33,8,24], [roof]:[45,14.8,22], [rear]:[52,8.5,10],
  };
  const connections=[];
  const link=(from,to,...via)=>connections.push({from,to,via});
  link(base,hall,[55,4.5,29.70],[43.5,4.5,29.70],[43.5,4.5,28],[43.5,8,18],[43.5,8,16.45],[47.7,8,16.45],[49.7,8,20.25]);
  link(base,garage,[59,4.5,29.65],[71.5,4.5,29.65],[71.5,4.5,28],[71.5,8,18],[71.5,8,16.82],[74.56,8,17.38],[74.56,8,21]);
  link(garage,hall,[74.68,8,29.74],[68.2,8,29.74],[67.55,8,25],[66,8,25],[64,8,25],[64,8,29.85],[56.15,8,29.85]);
  link(veranda,hall,[36.6,8,23],[38,8,23],[39.92,8,23],[40.30,8,29.82],[47.2,8,29.82]);
  link(hall,upper,[55.5,8,29.68],[60.5,8,29.68],[60.5,8,28],[60.5,11.5,18],[60.5,11.5,16.70],[55.70,11.5,17.15]);
  link(hall,rear,[52.9,8,18],[53,8,14],[53,8.5,12]);
  link(garage,rear,[74.62,8,21.23],[74.62,8,17.10],[72,8,17.0],[72,8,16],[72,8,14],[72,8.5,12],[70,8.5,10]);
  connections.push({from:roof,to:upper,via:[[46.75,14.8,22.5],[50.5,14.8,22.5],[50.5,11.5,22.5]],oneWay:true,one_way:true,glass:'suite-skylight'});
  return {anchors,connections,furniture,sedans,boilers,lamps};
}

function buildSwitchbackManorProps(G,root,manor,kit,draw) {
  // A jacketed pair of cylindrical hydronic boilers with burner doors, gauges,
  // valves and overhead return pipes reads through the south maintenance aisle.
  for(const {x,y,z} of manor.boilers){
    draw.box(kit.concrete,x-1.26,y,z-1.68,x+1.26,y+.18,z+1.68);
    for(const dz of [-.90,.92]){
      draw.box(kit.steel,x-1.03,y+.18,z+dz-.15,x+1.03,y+.245,z+dz+.15);
      draw.box(kit.darkSteel,x-.77,y+.24,z+dz-.10,x+.77,y+.54,z+dz+.10);
      for(const sign of [-1,1]){
        draw.beam(kit.steel,[x+sign*.73,y+.29,z+dz],[x+sign*.86,y+.81,z+dz],.077,.13,4);
        draw.lathe(kit.brass,x+sign*.94,y+.244,z+dz,[[0,.055],[.041,.055]],6);
      }
    }
    const center=y+1.27, near=z+1.33, far=z-1.24;
    draw.beam(kit.darkSteel,[x,center,far],[x,center,near],.99,.99,24);
    for(const offset of [-1.18,-.01,1.23])
      draw.beam(kit.steel,[x,center,z+offset-.052],[x,center,z+offset+.052],1.022,1.022,24);
    draw.beam(kit.steel,[x,center,near],[x,center,near+.072],.775,.775,24);
    draw.beam(kit.darkSteel,[x,center,near+.075],[x,center,near+.14],.61,.61,20);
    draw.beam(kit.amber,[x,center,near+.142],[x,center,near+.155],.437,.437,24);
    for(let j=-2;j<=2;j++){
      const offset=j*.13,w=Math.sqrt(.437*.437-offset*offset);
      draw.box(kit.darkSteel,x-w,center+offset-.037,near+.157,x+w,center+offset+.037,near+.19);
    }
    for(let j=0;j<10;j++){
      const t=j*Math.PI/5,xx=x+.69*Math.cos(t),yy=center+.69*Math.sin(t);
      draw.beam(kit.brass,[xx,yy,near+.072],[xx,yy,near+.112],.04,.04,6);
    }
    draw.beam(kit.steel,[x,center+.86,z-.31],[x,y+2.71,z-.31],.18,.18,12);
    draw.beam(kit.steel,[x,y+2.71,z-.31],[x,y+2.71,z-3.40],.18,.18,12);
    draw.beam(kit.brass,[x+.50,center+.72,z+.75],[x+.50,y+2.48,z+.75],.058,.058,10);
    draw.beam(kit.darkSteel,[x+.50,y+2.46,z+.69],[x+.50,y+2.46,z+.80],.15,.15,14);
    draw.beam(kit.white,[x+.50,y+2.46,z+.80],[x+.50,y+2.46,z+.82],.128,.128,14);
    draw.beam(kit.darkSteel,[x+.50,y+2.46,z+.825],[x+.56,y+2.52,z+.825],.011);
  }
  draw.beam(kit.steel,[53.1,7.21,15.8],[65.2,7.21,15.8],.18,.18,12);
  // Hung supply and return headers, with expansion couplings at each support.
  for(const [i,z] of [21.6,22.07].entries()) {
    const y=7.34-i*.14,mat=i?kit.steel:kit.red;
    draw.beam(mat,[51,y,z],[69.4,y,z],.115,.115,16);
    for(const x of [52,55.6,59.2,62.8,66.4,69]){
      draw.beam(kit.darkSteel,[x-.052,y,z],[x+.052,y,z],.141,.141,12);
      draw.beam(kit.steel,[x,y+.10,z],[x,7.77,z],.024,.024,6);
    }
  }
  const cx=52.35,cz=23.3,ringY=10.55;
  const wheel=Array.from({length:8},(_,j)=>[cx+Math.cos(j*Math.PI/4)*.93,ringY,cz+Math.sin(j*Math.PI/4)*.93]);
  for(const [j,p] of wheel.entries()){
    draw.beam(kit.brass,p,wheel[(j+1)%wheel.length],.044,.061,6);
    if(j%2===0)draw.beam(kit.darkSteel,[cx,11.23,cz],p,.017,.017,6);
    draw.lathe(kit.darkSteel,p[0],ringY,p[2],[[0,.068],[.11,.068]],8);
    draw.lathe(kit.amber,p[0],ringY+.105,p[2],[[0,.040],[.112,.035],[.147,.013]],8);
  }
  return nightshiftOfficeFurniture(G,root,manor.furniture);
}

export { buildSwitchbackManor, buildSwitchbackManorProps, switchbackSewerProfile };
