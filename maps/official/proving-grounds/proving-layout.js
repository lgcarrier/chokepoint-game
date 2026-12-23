import { createQuebecSurvey } from '../../shared/basilique-layout.js';

// Proving Grounds • world metres, +X east, +Z south, Y at the soles.
// All decks, including the bridges, carry a ceiling on their underside.
function createProvingLayout(scrimmage=false){
  const survey=createQuebecSurvey('Proving Grounds');
  const {floors,walls,face,faces,boxes,roofs,props,shelters,lift,rainFaces}=survey;
  const box=(id,min,max,surface)=>boxes.push({id,min,max,surface});
  const rails=[],doors=[],targets=[],racks=[],refill=[],ladders=[],dome=[];
  const zones=[
    ['hub','Armory',50,42,90,78],['north','Ballistics',38,6,102,38],
    ['west','CQB',6,39,44,70],['east','Urban village',96,39,134,74],
    ['pit','Retake pit',76,78,118,114],['canyon','Acoustic canyon',14,76,58,112]
  ].map(([id,name,x,z,X,Z])=>({id,name,min:[x,z],max:[X,Z]}));
  let zone='hub';
  const up=[0,1,0],down=[0,-1,0];
  function deck(id,x,z,X,Z,y,finish='concrete',Y=y,axis='z',surface){
    const material=surface||({ply:'wood',grate:'metal',asphalt:'concrete',polish:'concrete',rope:'wood',gravel:'gravel'}[finish]||finish);
    survey.floor(zone,id,x,z,X,Z,y,Y,material,0,axis);
    const f=floors.at(-1),t=f.top,thickness=finish==='rope'?.10:.23;
    f.finish=finish;
    f.bottom=t.map(p=>lift(p,-thickness));
    face(f.bottom,down,material);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      face([t[j],t[k],f.bottom[k],f.bottom[j]],[[ -1,0,0],[0,0,1],[1,0,0],[0,0,-1]][j],material);
    }
    return f;
  }
  function roof(x,z,X,Z,y,low=0,finish='concrete'){
    const base=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],top=base.map(p=>lift(p,.36));
    roofs.push({zone,base,top,finish});
    face(base,down);face(top,up);rainFaces.push(top);
    shelters.push({min:[x,low-.1,z],max:[X,y,Z]});
  }
  function wall(x,z,X,Z,y,h,kind='concrete',d=.4,Y=y,cut=false){
    const index=faces.length;
    survey.wall(zone+'-'+walls.length,[x,y,z],[X,Y,Z],h,d,kind);
    const w=walls.at(-1);
    Object.assign(w,{zone,cut});
    const surface=({ply:'wood',steel:'metal',glass:'glass',sheet:'metal',brick:'brick',drywall:'wood'})[kind]||'concrete';
    for(let i=index;i<faces.length;i++)faces[i].surface=surface;
    face(w.ring,down,surface);
    return w;
  }
  function rail(x,z,X,Z,y,Y=y,style='safety'){
    const a=[x,y,z],b=[X,Y,Z],height=1.1;
    rails.push({a,b,style});
    const normal=[Z-z,0,x-X];
    // Stop capsules at the two horizontal pipes, leaving open air between them.
    for(const h of [.52,1.04])face([lift(a,h),lift(b,h),lift(b,h+.065),lift(a,h+.065)],normal,'metal');
  }
  function flight(id,x,z,X,Z,y,Y,axis='z',finish='grate',style='safety'){
    const f=deck(id,x,z,X,Z,y,finish,Y,axis);
    if(axis==='z')for(const a of [x,X])rail(a,z,a,Z,y,Y,style);
    else for(const a of [z,Z])rail(x,a,X,a,y,Y,style);
    return f;
  }
  function item(kind,x,y,z,w,h,d,surface='metal',yaw=0){
    const id=kind+'-'+props.length,position=[x,y,z],size=[w,h,d];
    const obj={id,kind,position,size,yaw,zone};
    props.push(obj);
    box(id,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],surface);
    return obj;
  }
  function target(kind,x,y,z,yaw,extra={}){
    targets.push({id:zone+'-'+targets.length,kind,position:[x,y,z],yaw,...extra});
  }
  function gate(x,z,y,width,yaw,label){
    doors.push({x,z,y,width,yaw,label});
  }
  const pi=Math.PI;
  deck('rotunda',50,42,90,78,0,'polish');
  // Paired apertures share the same structural piers. The upper deck closes
  // the space over each lower threshold except at the single-storey gates.
  for(const x of [50,90]){
    const east=x===90,w=east?2.25:1.8;
    for(const [a,b] of [[42,60-w],[60+w,78]])wall(x,a,x,b,0,9);
    if(!east)wall(x,60-w,x,60+w,3.35,5.65);
    else wall(x,60-w,x,60+w,7.35,1.65);
    gate(x,60,0,w*2,east?-pi/2:pi/2,east?'03   URBAN':'02   CQB');
  }
  for(const [a,b] of [[50,67.6],[72.4,90]])wall(a,42,b,42,0,9);
  wall(67.6,42,72.4,42,7.35,1.65);
  gate(70,42,0,4.8,0,'01   RANGE');
  for(const [a,b] of [[50,53],[57,79],[82.8,90]])wall(a,78,b,78,0,9,'concrete',.4,0,true);
  for(const [a,b,text] of [[53,57,'05   CANYON'],[79,82.8,'04   PIT']]){
    wall(a,78,b,78,3.35,5.65,'concrete',.4,3.35,true);
    gate((a+b)/2,78,0,b-a,pi,text);
  }
  deck('mezz-n',50,42,90,48,4.2,'grate');
  deck('mezz-s',50,72,90,78,4.2,'grate');
  for(const x of [50,86]){
    deck('mezz-'+x,x,48,x+4,72,4.2,'grate');
    const l=x===50?54:82;
    flight('armory-'+x,l,48,l+4,58,4.2,0);
    rail(x===50?54:86,48,x===50?54:86,72,4.2,4.2,'glass');
  }
  rail(58,48,74,48,4.2,4.2,'glass');rail(78,48,82,48,4.2,4.2,'glass');
  rail(54,72,86,72,4.2,4.2,'glass');
  // Hanging command room and return bridge.
  flight('pod-stair',74,48,78,56,4.2,7.5);
  deck('command',65,56,78,64,7.5,'polish');
  for(const [x,z,X,Z] of [[65,56,74,56],[65,56,65,64],[65,64,78,64],[78,56,78,64]])
    wall(x,z,X,Z,7.5,3.04,'glass',.12);
  roof(65,56,78,64,10.54,7.5,'steel');
  for(const [x,z,yaw] of [[62,52,0],[78,52,0],[62,68,pi],[78,68,pi]]){
    racks.push(item('rack',x,0,z,4.2,2.7,.84,'metal',yaw));
    item('bench',x,0,z+Math.cos(yaw)*1.85,3.4,.96,.85);
  }
  for(const x of [52,88])for(const z of [45,75])item('crate_stack',x,0,z,2.4,1.7,1.75,'wood');
  // Elliptical dome over a rectilinear perimeter. Fascia panels infill the
  // four corner spandrels. Collision and rain use these exact glass facets.
  for(const x of [65.8,69,72.2])item('console',x,7.5,63.12,1.48,1.34,.66);
  for(const x of [52,88])for(const z of [49,56,64,71])item('locker',x===52?50.75:89.25,0,z,.82,2.62,3.7);
  const n=48;
  function point(i,j){
    const a=i*2*pi/n,c=Math.cos(a),s=Math.sin(a),t=j*pi/16;
    const r=j<0?1/Math.max(Math.abs(c),Math.abs(s)):j===8?.065:Math.cos(t);
    return [70+20*c*r,9+7*Math.sin(Math.max(0,t)),60+18*s*r];
  }
  for(let i=0;i<n;i++)for(let j=-1;j<=8;j++){
    const points=j<8?[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]:
      [point(i,8),point(i+1,8),[70,16,60]];
    dome.push({i,j,points});face(points,down,'glass');rainFaces.push(points);
  }
  shelters.push({min:[50,-.1,42],max:[90,9,78]});
  zone='north';
  deck('range',38,6,102,38,0);
  deck('blast',67.6,38,72.4,42,0);
  deck('tunnel',68.5,36.5,71.5,42,4.2,'grate');
  for(const x of [67.6,72.4])wall(x,38,x,42,0,7.5,'steel');
  roof(67.6,38,72.4,42,7.5);
  wall(38,6,102,6,0,9);
  for(const x of [38,102])wall(x,6,x,38,0,9);
  for(const [a,b] of [[38,67.6],[72.4,102]])wall(a,38,b,38,0,9,'concrete',.4,0,true);
  wall(67.6,38,72.4,38,7.35,1.65);
  roof(38,6,102,38,9);
  deck('gallery',38,6,47,32,3.8,'grate');
  flight('gallery-steps',47,28,57,32,3.8,0,'x');
  rail(47,6,47,28,3.8);
  deck('crosswalk',43.5,33.5,68.5,36.5,3.8,'grate',4.2,'x');
  deck('gallery-link',43.5,32,47,33.5,3.8,'grate');
  deck('turn',68.5,33.5,71.5,36.5,4.2,'grate');
  rail(43.5,32,43.5,36.5,3.8);rail(38,32,43.5,32,3.8);
  rail(47,33.5,68.5,33.5,3.856,4.2);rail(43.5,36.5,68.5,36.5,3.8,4.2);
  rail(68.5,33.5,71.5,33.5,4.2);rail(71.5,33.5,71.5,42,4.2);rail(68.5,36.5,68.5,42,4.2);
  for(const z of [10,14,18,22,26])for(const x of [58,73,98]){
    const move=x===98&&(z===14||z===22);
    target(move?'moving':'steel',x,0,z,-pi/2,move?{move:{axis:[0,0,1],amplitude:1.25}}:{});
  }
  for(const [z,mat] of [[30.3,'drywall'],[33.3,'sheet'],[36.3,'concrete']]){
    wall(82,z-1.2,82,z+1.2,0,2.6,mat,mat==='sheet'?.15:mat==='drywall'?.2:.35);
    target('panel',85,0,z,-pi/2);
  }
  for(const z of [9,17,25])item('sandbags',45.8,3.8,z,1.05,.82,3,'sand');
  zone='west';
  deck('course',6,39,44,70,0,'ply');deck('entry',44,58.2,50,61.8,0);
  for(const z of [58.2,61.8])wall(44,z,50,z,0,3.6,'steel',.25);
  roof(44,58.2,50,61.8,3.6);roof(6,39,44,70,8);
  wall(6,39,44,39,0,8);wall(6,39,6,70,0,8);
  wall(44,39,44,58.2,0,8);wall(44,61.8,44,70,0,8);wall(44,58.2,44,61.8,3.35,4.65);
  for(const [a,b] of [[6,16.9],[19.1,44]])wall(a,70,b,70,0,8,'brick',.4,0,true);
  wall(16.9,70,19.1,70,3,5,'brick',.4,3,true);
  flight('up-course',10,41,20,45,3.6,0,'x');
  flight('down-course',29,64,39,68,3.6,0,'x');
  // Observation cutout at centre and two stairwells.
  for(const rect of [[6,39,44,41],[6,41,10,45],[20,41,44,45],[6,45,44,50],[6,50,20,58],
    [30,50,44,58],[6,58,44,64],[6,64,29,68],[39,64,44,68],[6,68,44,70]]){
    deck('course-'+floors.length,...rect,3.6,'ply');
  }
  for(const [x,z,X,Z] of [[10,41,20,41],[10,45,20,45],[20,41,20,45],[29,64,39,64],[29,68,39,68],[39,64,39,68],
    [20,50,30,50],[20,58,30,58],[20,50,20,58],[30,50,30,58]])rail(x,z,X,Z,3.6,3.6,'glass');
  for(const [y,parts] of [[0,[[36,52,36,62],[26,58,26,70],[16,46,16,55],
    [6,58,13,58],[16,58,26,58],[20,48,35,48],[29,48,29,54],[36,45,44,45],[32,39,32,42]]],
    [3.6,[[14,45,14,53],[6,56,11,56],[16,59,16,66],[23,60,23,63],
      [23,45,23,48],[32,45,32,54],[35,54,44,54],[36,58,36,63],[26,65,26,70]]]]){
    for(const r of parts)wall(...r,y,3.13,'ply',.18);
  }
  for(const [x,z,a,safe] of [[38,54,0],[32,67,1],[28,61,1,1],[33,50,0],[18,51,1],[24,41,0,1],
    [10,54,0],[18,61,0],[9,64,1,1]])target(safe?'safe':'hostile',x,0,z,a*pi/2);
  for(const [x,z,a,safe] of [[9,48,2],[18,54,3],[24,46,3,1],[37,47,3],[42,60,3,1],[24,67,2],[15,62,1]])
    target(safe?'safe':'hostile',x,3.6,z,a*pi/2);
  for(const [x,y,z] of [[42,0,68],[27,0,67],[8,0,51],[14,0,59],[32,3.6,43],[41,3.6,56],[17,3.6,68]]){
    item('tire_stack',x,y,z,.96,1.14,.96,'rubber');
    item('crate_wood',x+1.15,y,z,1.1,.92,1.1,'wood');
  }
  zone='east';
  deck('street',96,39,134,74,0,'asphalt');
  deck('street-gate',90,57.75,96,62.25,0,'asphalt');
  for(const z of [57.75,62.25])wall(90,z,96,z,0,4.2,'concrete',.25);
  for(const z of [39,74])wall(96,z,134,z,0,2.8,'concrete',.4,0,z===74);
  wall(134,39,134,74,0,2.8);wall(96,39,96,57.75,0,2.8);wall(96,62.25,96,74,0,2.8);
  for(const [x,z,X,Z] of [[99,40,111,55],[120,40,132,55],[101,64,111,72],[120,64,129,72]]){
    // The houses are solid facade sets, with actual playable roof decks.
    for(const r of [[x,z,X,z],[x,Z,X,Z],[x,z,x,Z],[X,z,X,Z]])wall(...r,0,8,'brick',.25);
    deck('rooftop-'+x+'-'+z,x,z,X,Z,8,'concrete');
    box('block-'+x+'-'+z,[x,0,z],[X,7.7,Z],'brick');

  }
  deck('skyway',90,58.6,96,61.4,4.2,'grate',4,'x');
  for(const z of [58.6,61.4])wall(90,z,96,z,4.2,2.9,'glass',.12,4);
  roof(90,58.6,96,61.4,7.1,4,'steel');
  deck('bridge',96,58.6,133.5,61.4,4,'grate');
  for(const x of [106,124])deck('spur-'+x,x,55,x+4,58.6,4,'grate');
  deck('stair-lip',112,61.4,115,62,4,'grate');
  flight('street-steps',112,62,115,72,4,0);
  deck('top-lip',116,56,119,58.6,4,'grate');
  flight('rooftop-steps',116,46,119,56,8,4);
  deck('crossover',111,42,120,46,8,'grate');
  for(const [l,r] of [[96,106],[110,116],[119,124],[128,133.5]])rail(l,58.6,r,58.6,4,4,'glass');
  for(const [l,r] of [[96,97],[100,112],[115,130.5]])rail(l,61.4,r,61.4,4,4,'glass');
  rail(133.5,58.6,133.5,61.4,4);rail(111,42,120,42,8);rail(111,46,116,46,8);
  for(const [x,z] of [[100,56.5],[128,62.5]])refill.push(item('refill',x,0,z,1.6,1.12,1.12,'wood'));
  for(const x of [97,130.5])flight('rear-'+x,x,61.4,x+3,70,4,8);
  deck('west-far',97,70,101,72,8,'grate');
  deck('east-far',129,70,133.5,72,8,'grate');
  const smokePads=[{id:'alley',position:[115,0,50]},{id:'bridge',position:[115,4,60]}];

  zone='pit';
  deck('arena',76,78,118,114,-9);
  for(const x of [76,118])wall(x,78,x,114,-9,10.1);
  wall(76,114,118,114,-9,10.1,'concrete',.4,-9,true);
  wall(76,78,118,78,-9,8.85);
  for(const [a,b] of [[76,79],[82.8,118]])wall(a,78,b,78,-.15,1.25);
  // Leave an actual stair opening in the buried roof. The soffit at +1.1
  // keeps the upper observation ring usable even at its north landing.
  roof(76,78,79,84,1.1,-9);roof(82.8,78,118,84,1.1,-9);roof(76,84,118,114,1.1,-9);
  flight('bunker',79,78,82.8,84,0,-2);
  for(const x of [79,82.8])wall(x,78,x,84,0,1.1);
  for(const y of [-2,-5.4]){
    const id=y===-2?'upper':'middle';
    for(const [x,z,X,Z] of [[76,84,118,88],[76,88,84,106],[110,88,118,106],[76,106,118,114]])
      deck(id+'-'+x+'-'+z,x,z,X,Z,y,'grate');
    const spans=y===-2?[[76,79],[82.8,86],[96,118]]:[[76,86],[96,100],[110,118]];
    for(const [a,b] of spans)deck(id+'-return-'+a,a,78,b,84,y,'grate');
    for(const p of [[84,88,110,88],[84,106,110,106],[84,88,84,106],[110,88,110,106]])rail(...p,y);
    for(const x of [77,117])for(const z of [91,104])item('crate_wood',x,y,z,1.2,1.18,1.2,'wood');
  }
  flight('pit-upper',86,79.5,96,84,-2,-5.4,'x');
  flight('pit-lower',100,79.5,110,84,-5.4,-9,'x');
  // Block the empty side of each stair well, without capping either flight.
  rail(86,84,96,84,-2);rail(96,79.5,96,84,-2);rail(86,79.5,86,84,-5.4);
  rail(100,84,110,84,-5.4);rail(110,79.5,110,84,-5.4);
  for(const x of [85,96,107])item('console',x,-9,107,1.48,1.34,.66);
  const retake=[{position:[81,-5.4,96]},{position:[113,-2,96]}];
  for(const x of [83,111])for(const z of [89,105])item('column',x,-9,z,1.8,3.37,1.8,'concrete');
  // Widen the existing bunker supports into blast walls for the two buy
  // zones. Opponents must leave spawn through the north or south lane first.
  if(scrimmage)for(const x of [84,109])item('column',x,-9,96,1.8,3.37,6.6,'concrete');
  for(const [x,z,kind] of [[89,90,'crate_stack'],[106,100,'crate_stack'],[104,89,'crate_wood'],[88,102,'crate_wood']])
    item(kind,x,-9,z,2.2,1.65,1.7,'wood');
  for(const z of [94,98])item('barrel',78,-9,z,.84,1.15,.84);
  zone='canyon';
  for(const [l,r] of [[14,16.9],[19.1,58]])wall(l,76,r,76,-4,3.9);

  wall(14,112,58,112,-4,5,'concrete',.4,-4,true);
  for(const x of [14,58])wall(x,76,x,112,-4,5);
  deck('basin',14,76,58,103,-4,'gravel');
  deck('runout',14,108,58,112,-4,'gravel');
  for(const [x,X] of [[14,18],[54,58]])deck('path-'+x,x,103,X,108,-4,'gravel');
  for(const [i,m] of ['concrete','wood','grate','water'].entries())deck('test-'+m,18+9*i,103,27+9*i,108,-4,m);
  flight('canyon',53,78,57,86.5,0,-4,'z','concrete');
  flight('escape',16.9,70,19.1,76,0,-4);
  for(const x of [16.9,19.1])wall(x,70,x,76,0,1.15,'steel',.17,-4);
  // Suspended timber run and tower. The ladder is a shortcut beside a
  // navigable series of switchbacks, so no walkable platform is isolated.
  flight('rappel',19,88,22,98,0,-4);
  deck('tower-base',16,84,22,88,0,'grate');
  deck('rope-bridge',22,85,46,87.5,0,'rope');
  deck('bridge-east',46,84,50,89,0,'ply');
  flight('bridge-exit',46,89,50,99,0,-4,'z','ply');
  for(const z of [85,87.5])rail(22,z,46,z,0,0,'rope');
  flight('tower-one',16,88,18.8,96,0,3.25);
  deck('tower-mid',16,96,22,99,3.25,'grate');
  flight('tower-two',19,88,22,96,6.5,3.25);
  deck('summit',16,84,22,88,6.5,'grate');
  for(const y of [0,6.5]){
    rail(16,84,16,88,y);rail(16,84,18.25,84,y);rail(19.75,84,22,84,y);
  }
  rail(22,84,22,88,6.5);rail(16,88,19,88,6.5);
  rail(16,96,16,99,3.25);rail(16,99,22,99,3.25);rail(22,96,22,99,3.25);
  rail(46,84,50,84,0);rail(50,84,50,89,0);
  ladders.push({bounds:{min:[18.3,-4,83.84],max:[19.7,6.5,83.99]}});
  for(const x of [16.18,21.82,46.18,49.82])for(const z of [84.2,87.8])
    item('post',x,-4,z,.24,x<25?10.5:4,.24);
  for(const [i,h] of [.61,1,1.37].entries())item('hurdle',28+i*5,-4,97,1.3,h,3,'wood');
  // Close the outward edge of the compound above the low parapets only.
  // Player clips are transparent to sight lines and utility trajectories.
  for(const {a,b,height,zone} of walls){
    if(!(zone==='east'&&height===2.8||zone==='canyon'&&[3.9,5].includes(height)))continue;
    // The eastern end of the north retaining wall sits under the hub.
    const endX=zone==='canyon'&&a[2]===76&&b[2]===76?Math.min(49.94,b[0]+.06):b[0]+.06;
    survey.clips.push({min:[a[0]-.06,a[1]+height-.1,a[2]-.06],max:[endX,13,b[2]+.06]});
  }
  for(const [x,X] of [[99,111],[120,132]])rail(x,40,X,40,8);
  for(const [x,X] of [[97,111],[120,133.5]])rail(x,72,X,72,8);
  for(const x of [99,132])rail(x,40,x,55,8);
  for(const x of [97,133.5])rail(x,70,x,72,8);
  const flares=[[26,-4,81,'fire'],[125,0,62.7,'fire'],[52,-4,100,'flare'],[84,-9,99,'flare'],[111,-5.4,104,'flare']];
  for(const [x,y,z,type] of flares)if(type==='fire')box('fire-'+x,[x-.45,y,z-.45],[x+.45,y+.7,z+.45],'metal');
  const connections=[
    ['hub','north','blast',[70,0,40]],['hub','north','tunnel',[70,4.2,40]],
    ['hub','west','entry',[47,0,60]],['hub','east','street-gate',[93,0,60]],
    ['hub','east','skyway',[93,4.1,60]],['hub','pit','bunker',[81,-1,81]],
    ['hub','canyon','canyon',[55,-2,82.25]],['west','canyon','escape',[18,-2,73]]
  ].map(([from,to,id,via])=>({from,to,id,via}));
  return {...survey,zones,connections,rails,doors,dome,ladders,targets,racks,refill,smokePads,retake,flares,
    start:[70,0,60],site:[96,-9,96],ramps:floors.filter(f=>f.ya!==f.yb)};
}

export { createProvingLayout };
