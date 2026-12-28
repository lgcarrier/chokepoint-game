import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { depanneurLayout } from './depanneur.js';

const up=[0,1,0],down=[0,-1,0],point=([x,y,z])=>({x,y,z});
export const volume=(x,y,z,X,Z)=>({min:point([x,y-.15,z]),max:point([X,y+2.25,Z])});

// Subtract each stairwell from its parent floor, without spanning earlier cuts.
function subtract(rects,[a,b,A,B]){
  return rects.flatMap(([x,z,X,Z])=>{
    if(a>=X||b>=Z||A<=x||B<=z)return [[x,z,X,Z]];
    const i=Math.max(a,x),j=Math.min(A,X);
    return [[x,z,i,Z],[j,z,X,Z],[i,z,j,b],[i,B,j,Z]].filter(([x,z,X,Z])=>X>x&&Z>z);
  });
}
export function ruelleLayout(){
  const boxes=[],walls=[],blocks=[],faces=[],slabs=[],infill=[],roofs=[],props=[],ramps=[],rails=[],rainFaces=[];
  function box(id,x,y,z,X,Y,Z,material='redBrick',surface='concrete'){
    const b={id,min:[x,y,z],max:[X,Y,Z],material,surface};
    boxes.push(b);
    return b;
  }
  function wall(...args){const w=box(...args);walls.push(w);return w;}
  function roof(...args){roofs.push(box(...args));}
  function prop(id,kind,x,y,z,w,h,d,material=null,surface='metal'){
    props.push({id,kind,x,y,z,w,h,d,position:[x,y,z],size:[w,h,d]});
    box(id,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,material,surface);
  }
  function face(points,normal,surface,walkable=false){
    faces.push({points,normal,surface,walkable});
    if(walkable)rainFaces.push(points);
  }
  function slab(id,x,y,z,X,Y,Z,material,surface){
    const p=[[x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z]],q=p.map(([x,,z])=>[x,y,z]);
    face(p,up,surface,true);face(q,down,surface);
    [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]].forEach((n,i)=>{
      const j=(i+1)%4;face([p[i],p[j],q[j],q[i]],n,surface);
    });
    slabs.push({id,min:[x,y,z],max:[X,Y,Z],material,surface});
  }
  function block(id,x,z,X,Z,h,material,front){
    const b=wall(id,x,0,z,X,h,Z,material);
    blocks.push({...b,front});
  }
  function fence(x,z,X,Z,h=2.28){
    wall('fence-'+walls.length,x,0,z,X,h,Z,'fence','wood');
  }
  function rail(x,z,X,Z,y=3.4){
    const b=box('rail-'+rails.length,x-.044,y,z-.044,X+.044,y+1.02,Z+.044,null,'metal');
    rails.push({x,z,X,Z,y,box:b});
  }
  // Residences fill the inaccessible lots. North-west passage at x28..32,
  // Mid mouth at x44..48.4, rear delivery entrance at z21..24.6.
  const red='redBrick',gold='ochreBrick',sage='sageBrick';
  block('yard-0',8,6,15,24,10.6,red,'S');
  block('yard-1',15,6,22,24,10.25,gold,'S');
  block('yard-2',22,6,28,24,10.45,sage,'SE');
  block('yard-3',36,24,44,32,10.6,red,'WE');
  block('yard-4',36,32,42,40,10.35,gold,'WE');
  block('passage',32,18,44,24,10.5,red,'NW');
  block('mouth',48.4,18,57,28,10.25,sage,'NW');
  block('delivery',61.8,6,66,20,7.3,gold,'W');
  block('boulevard',66,6,92,18,9.9,red,'W');
  block('duplex',53.6,28,66,40,9.7,red,'W');
  block('service',57,26,66,28,6.7,gold,'N');
  block('east-link',54,40,61,58,3.1,gold,'W');
  block('east-shop',54,58,61,76,10.2,sage,'EW');
  block('west-shop',28,50,37,76,9.7,red,'EW');
  block('alley-end',28,76,46,80,7.2,gold,'NS');
  block('alley-end-east',49.4,76,64,80,10.4,red,'NS');
  block('west-corner',8,53,14,78,10.6,sage,'E');
  block('west-garage',24,59,28,75,6.8,gold,'W');
  block('east-corner',83,56,92,78,10.6,red,'W');
  block('garage',64,68,72,80,7.3,gold,'ES');
  fence(8,49.8,18,50);fence(22.2,49.8,36.2,50);
  fence(36,40,36.2,41);fence(36,45,36.2,49.8);
  fence(61,40,66,40.2);fence(65.8,40.2,66,44);
  // The outer streets continue visually past the playing limits.
  for(const [x,z,X,Z] of [[7.78,6,8,96],[8,5.78,92,6],[92,6,92.22,96],[8,96,92,96.22]])fence(x,z,X,Z,2.6);

  // Open wells at the high ends of the three flights. The pavement covers
  // only the final 2.7 m of descent, leaving at least 2.1 m at the lip.
  const wells=[[40,53,43.2,60.3],[46,72.7,49.4,80],[65,55,68.2,62.3]];
  const spirals=[['mid-iron',48,54.2],['shop-iron',87.8,48.2]];
  const cuts=[...wells,[66,18,92,44],[11.2,27.2,14,35.2],[61,50,64,58],
    ...spirals.map(([,x,z])=>[x,z-4.2,x+4.2,z+4.2])];
  const roads=[[8,80,92,82],[8,94,92,96],[8,50,16,80],[24,50,36,80],[74,47,82,80]];
  const paving=[
    [8,6,92,24,'flagstone','concrete'],[8,24,36,50,'yard','asphalt'],
    [8,50,36,80,'asphalt','asphalt'],[36,24,54,80,'asphalt','asphalt'],
    [54,24,92,80,'flagstone','concrete'],[8,80,92,96,'asphalt','asphalt']
  ];
  for(const [x,z,X,Z,m,s] of paving){
    const pieces=[...cuts,...roads].reduce(subtract,[[x,z,X,Z]]);
    for(const [a,b,A,B] of pieces)slab('street-'+slabs.length,a,-.3,b,A,0,B,m,s);
  }
  for(const [x,z,X,Z] of roads){
    const east=x===74;
    slab('sidewalk-'+x+'-'+z,x,-.3,z,X,0,Z,east?'asphalt':'flagstone',east?'asphalt':'concrete');
  }
  slab('dep-floor',66,-.3,18,92,0,44,'tile','tile');
  depanneurLayout({wall,box,slab,roof,prop,rainFaces});

  // Each flight uses the same cross-sections for the tread builder and the
  // solver. A faceted helical ramp supports the capsule between the iron nosings.
  function flight(id,count,section,surface){
    const cuts=Array.from({length:count+1},(_,i)=>section(i/count));
    ramps.push({id,cuts,surface});
    for(let i=0;i<count;i++){
      const [a,b]=cuts[i],[c,d]=cuts[i+1];
      face([a,b,d],up,surface,true);face([a,d,c],up,surface,true);
      if(surface==='cellar')continue;
      for(const [p,q,s] of [[a,c,-1],[b,d,1]]){
        const normal=[s*(b[0]-a[0]),0,s*(b[2]-a[2])];
        const at=(p,y)=>[p[0],y,p[2]];
        face([p,q,at(q,0),at(p,0)],normal,surface);
        face([p,q,at(q,q[1]+1),at(p,p[1]+1)],normal,'metal');
      }
    }
    if(surface!=='cellar'){
      const [a,b]=cuts.at(-1);
      face([a,b,[b[0],0,b[2]],[a[0],0,a[2]]],[0,0,-1],surface);

    }
  }
  function straight(id,x,X,start,end,surface){
    flight(id,21,t=>{
      const y=surface==='cellar'?-3.5*t:3.4*t,z=start+(end-start)*t;
      return [[x,y,z],[X,y,z]];
    },surface);
  }
  for(const [id,x,X,start,end] of [['bulkhead',40,43.2,53,63],['south',46,49.4,80,70],['service',65,68.2,55,65]]){
    straight(id,x,X,start,end,'cellar');
    const z=Math.min(start,end),Z=Math.max(start,end);
    for(const a of [x-.2,X]){
      const side=wall(id+'-side-'+a,a,-3.5,z,a+.2,0,Z,'cellar');
      side.grade={start,end};
      const lip=start+Math.sign(end-start)*7.3;
      rail(a+.1,Math.min(start,lip),a+.1,Math.max(start,lip),0);
    }
    const lip=start+Math.sign(end-start)*7.3;
    rail(x-.1,lip,X+.1,lip,0);
  }
  slab('cellar-floor',39,-3.8,63,65,-3.5,70,'cellar','cellar');
  slab('service-floor',65,-3.8,65,69,-3.5,70,'cellar','cellar');
  for(const [x,z,X,Z] of [[38.7,63,39,70],[39,62.7,40,63],[43.2,62.7,65,63],
    [64.8,63,65,65],[68.2,64.7,69,65],[69,65,69.3,70],[39,70,46,70.3],[49.4,70,69,70.3],
    [51.8,63,52.4,65],[51.8,68.5,52.4,70],[58.5,68,60.4,70],[44,63,45,64.5]])
    wall('cellar-'+walls.length,x,-3.5,z,X,-.3,Z,'cellar');
  box('arch',51.8,-.92,65,52.4,-.3,68.5,'cellar');

  fence(44.5,72.25,50.5,72.55,3.7);
  const deck=(id,x,z,X,Z)=>slab(id,x,3.13,z,X,3.4,Z,'wood','wood');
  deck('porch',8,24,32.8,27.2);deck('balcony',32.8,24,36,49.8);
  straight('porch',11.2,14,35.2,27.2,'wood');
  rail(8,27.2,11.2,27.2);rail(14,27.2,32.8,27.2);rail(28,24,32,24);
  rail(32.8,27.2,32.8,49.8);rail(32.8,49.8,36,49.8);
  rail(36,40,36,44);
  deck('bridge',36,44,61,50);deck('landing',61,44,64,50);
  deck('mid-top',45,50,48,52.4);rail(45,50,45,52.4);rail(45,52.4,48,52.4);
  deck('dep-top',85,44,87.8,46.4);rail(85,44,85,46.4);rail(85,46.4,87.8,46.4);
  // Fill the corners and central well of the rectangular pavement cut.
  // No duplicate ground nodes below the spiral or the straight stairs.
  for(const [id,x,z] of spirals){
    const at=(i,r)=>[x+Math.sin(Math.PI*i/24)*r,0,z+Math.cos(Math.PI*i/24)*r];
    flight(id,24,t=>[1.8,4.2].map(r=>[x+Math.sin(Math.PI*t)*r,3.4*t,z+Math.cos(Math.PI*t)*r]),'metal');
    const edge=i=>at(i,4.2/Math.max(Math.sin(Math.PI*i/24),Math.abs(Math.cos(Math.PI*i/24))));
    const fill=points=>{
      const mid=id==='mid-iron';
      face(points,up,mid?'asphalt':'concrete',true);
      infill.push({points,material:mid?'asphalt':'flagstone'});
    };
    for(let i=0;i<24;i++){
      fill([[x,0,z],at(i,1.8),at(i+1,1.8)]);
      const outer=[at(i,4.2),at(i+1,4.2)];
      if((i+1)%12)outer.push(edge(i+1));
      if(i%12)outer.push(edge(i));
      fill(outer);
    }
  }
  straight('interior',61,64,58,50,'wood');
  // Apartment windows have real openings above the sill. The south door
  // leads out to the iron balcony. The east flight is enclosed down to grade.
  for(const [z,parts] of [[44,[[36,40],[43,49],[52,64]]],[49.75,[[36,39],[42,45],[48,54],[57,61]]]]){
    for(const [x,X] of parts)wall('loft-'+walls.length,x,3.4,z,X,6.6,z+.25,'redBrick');
    for(let i=1;i<parts.length;i++){
      const x=parts[i-1][1],X=parts[i][0];
      if(x!==45)wall('sill-'+x,x,3.4,z,X,4.32,z+.25,'plaster');
      box('lintel-'+x,x,6.05,z,X,6.6,z+.25,'redBrick');
    }
  }
  wall('return',63.75,3.4,44.25,64,6.6,50,'plaster');
  wall('hall',54,3.4,44.25,54.25,6.6,46.65,'plaster');
  wall('stair-left',60.8,0,50,61,6.6,58,'plaster').grade={start:58,end:50};
  wall('stair-right',64,0,50,64.2,6.6,58,'redBrick').grade={start:58,end:50};
  roof('loft-roof',36,6.6,44,64.2,6.88,50,'cellar');
  roof('stair-roof',60.8,6.6,50,64.2,6.88,58,'cellar');
  box('stair-header',61,2.96,57.7,64,6.6,58,'redBrick');
  // A retaining fence keeps the two street levels separate under the deck.
  fence(53.8,40,54,58,3.13);fence(60.8,40,61,50,3.13);

  prop('loft-books','shelf',58,3.4,44.48,3.2,2.30,.46,null,'wood');
  const crate=(x,z,w,h,d,y=0)=>prop('case-'+props.length,'crate',x,y,z,w,h,d,'wood','wood');
  for(const [x,z,w,d] of [[12.2,44.8,4.6,3.6],[28.4,33.6,3.8,4.2],[25.6,54.5,3.8,3.3],[43.8,35.4,3.3,4.2],[51.9,66,3.5,4.3]])
    wall('shed-'+walls.length,x-w/2,0,z-d/2,x+w/2,2.65,z+d/2,'shed','wood');
  for(const c of [[15.2,40,2.4,1.4,1.8],[25,35,1.8,1.96,2],[27.4,42.6,2.4,1.46,1.9],
    [15.8,59.4,2.8,1.4,1.6],[22.8,71,2.2,1.74,2],[40.6,47.6,2.3,1.38,1.5],
    [51.6,35,2.6,1.86,2.1],[73.8,64,2.8,1.43,2.1],[81.8,55,2.3,2.03,2.1],
    [69.2,47.6,2.1,1.65,1.7],[56,64,2.3,1.5,1.8,-3.5],[42,68.9,1.8,1.2,1.6,-3.5],
    [37.5,45.2,1.6,1.3,1.4,3.4],[58.5,48.95,1.8,1.4,1.2,3.4]])crate(...c);
  prop('corner-planter','hedge',90.59,0,44.85,2.7,1.1,1.45,null,'wood');
  for(const [x,z] of [[37.5,89],[62,89],[25.9,80.6],[72.3,80.6]])
    prop('van-'+x,'van',x,0,z,5.4,2.3,2.1);
  for(const [x,z] of [[33.8,12],[54.5,12],[10,86],[82,91]])prop('bench-'+x,'bench',x,0,z,.78,.99,2.6,null,'wood');
  for(const [x,z] of [[38.5,9],[51.5,9],[57.8,15],[31.2,15],[9.2,36],[31,48.3],[10,51.8],
    [16.4,66],[26,78],[51.2,29.2],[52.4,42],[38.2,61],[69.8,52],[81,61],[81.2,75],[16,92],[30,82],[70,93],[89,85]]){
    prop('maple-'+props.length,'tree',x,0,z,.42,8.8+Math.sin(x)*1.2,.42,null,'wood');
  }
  for(const [x,z] of [[16.8,48],[22.9,52],[44.6,30],[43,38.3],[51.3,62],[62.4,25.4],[82,78],[72.4,45.5],[27.2,57.4]])
    prop('bin-'+props.length,'bin',x,0,z,.78,1.2,.88);
  for(const [x,z] of [[30,9],[42,16],[52.3,16],[60.5,20],[15,54],[23,68],[16,81],[34,82],[56,81],
    [82,82],[74,71],[81.6,47],[53,31],[44,59.5],[50,74],[29.6,40.4]])
    prop('lamp-'+props.length,'lamp',x,0,z,.26,4.2,.26);

  const anchors={north:[46,0,12],south:[50,0,91],A:[20,0,36],B:[78,0,30],
    west:[20,0,64],mid:[46,0,39],sky:[46,3.4,47],cellar:[47.7,-3.5,66.7],rear:[59,0,22.8],east:[78,0,60]};
  const zones=[
    ['north','Boulevard',28,6,61.8,18],['south','Intersection',8,80,92,96],
    ['A','Cour arrière • A',8,24,36,50],['B','Dépanneur • B',66,18,92,44],
    ['west','Rue ouest',8,50,28,80],['mid','Ruelle verte',36,18,54,76],
    ['sky','Passerelle',36,44,64,52.4,3.2,6.6],['cellar','Sous-sol',39,53,69,80,-3.8,-.3],
    ['rear','Livraison',57,18,66,26],['east','Rue du commerce',61,40,92,80]
  ].map(([id,name,x,z,X,Z,minY=-.2,maxY=8])=>({id,name,min:[x,z],max:[X,Z],minY,maxY,anchor:anchors[id]}));
  const connections=['north A','north mid','north rear','rear B','mid A','mid sky','sky A','sky east',
    'south west','west A','south cellar','cellar mid','cellar east','south east','east B']
    .map(pair=>{const [from,to]=pair.split(' ');return {from,to};});
  return {boxes,walls,slabs,faces,blocks,ramps,roofs,rails,rainFaces,props,infill,clips:[],zones,anchors,connections,
    spawns:{OPS:[anchors.north,[43,0,12],[49,0,12],[44.5,0,10],[47.5,0,10]],
      MRC:[anchors.south,[47,0,91],[53,0,91],[48.5,0,93],[51.5,0,93]]},
    buyZones:{OPS:[volume(38,0,6,56,18)],MRC:[volume(32,0,81,68,96)]},
    sites:{A:volume(14,0,30,26,42),B:volume(72,0,24,84,36)},siteGoals:{A:anchors.A,B:anchors.B},
    hostages:[[78,0,26],[80,0,26]],rescueGoal:[50,0,87],rescueZones:[volume(42,0,84,60,94)]};
}

export function ruelleCollision(physics,layout){
  // The shared builder caps props with a downward face 35 mm above
  // their top. A retaining wall ending flush with the pavement must
  // remain solid below street level without a cap in the walking lane.
  const boxes=[];
  for(const b of layout.boxes){
    if(b.grade&&b.max[1]===0)physics.addBox(b.min,b.max,{surface:b.surface,tag:b.id});
    else boxes.push(b);
  }
  return addBasiliqueCollision(physics,{...layout,boxes},'ruelle-guard');
}
