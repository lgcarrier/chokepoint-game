import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { furnishLounge } from './lounge.js';

// The tapered ends are outside the mooring guards. +X is forward, +Z starboard.
const port=[[0,16],[.5,13],[2,10.5],[5,8.5],[9,7.4],[14,7],[90,7],[96,7.7],
  [101,9.2],[105,11.5],[108,15],[109.5,19],[110,24]];
export const hull=[...port,...port.slice(0,-1).reverse().map(([x,z])=>[x,48-z])];
const point=([x,y,z])=>({x,y,z});
const volume=(x,y,z,X,Z)=>({min:point([x,y-.15,z]),max:point([X,y+2.2,Z])});
const up=[0,1,0], down=[0,-1,0];
const P=3.8,H=7.6,E=-3.5;

// Cut the walking surface itself. A drawn stair opening over an uncut slab
// would leave both collision and the bot height field on the wrong deck.
function subtract(rects,[a,b,A,B]) {
  return rects.flatMap(([x,z,X,Z])=>{
    if(x>=A||X<=a||z>=B||Z<=b)return [[x,z,X,Z]];
    const i=Math.max(x,a),j=Math.min(X,A);
    return [[x,z,i,Z],[j,z,X,Z],[i,z,j,b],[i,B,j,Z]].filter(([l,t,r,s])=>l<r&&t<s);
  });
}

export function ferryLayout() {
  const boxes=[],slabs=[],faces=[],clips=[],walls=[],rails=[],ramps=[],props=[],shelters=[],doors=[];
  function box(id,x,y,z,X,Y,Z,material=null,surface='metal',cut=false) {
    const block={id,min:[x,y,z],max:[X,Y,Z],material,surface,cut};
    boxes.push(block);
    return block;
  }
  function wall(id,x,y,z,X,Y,Z,material='white',cut=false) {
    const w=box(id,x,y,z,X,Y,Z,material,'metal',cut);
    walls.push(w);
    return w;
  }
  function face(points,normal,surface,walkable=false){faces.push({points,normal,surface,walkable});}
  function floor(id,y,rect,material,surface,holes=[],cut=false) {
    for(const [x,z,X,Z] of holes.reduce(subtract,[rect])){
      const top=[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]],bottom=top.map(([a,,b])=>[a,y-.3,b]);
      face(top,up,surface,true);
      face(bottom,down,'metal');
      [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]].forEach((n,i)=>{
        const j=(i+1)%4;
        face([top[i],top[j],bottom[j],bottom[i]],n,'metal');
      });
      slabs.push({id,min:[x,y-.3,z],max:[X,y,Z],material,surface,cut});
    }
  }
  function shelter(x,y,z,X,Y,Z){shelters.push({min:[x,y,z],max:[X,Y,Z]});}
  function prop(id,kind,x,y,z,w,h,d,surface='wood',yaw=0) {
    props.push({id,kind,x,y,z,w,h,d,surface,yaw});
    const shell=(name,offset,width,base,height)=>box(name,x+offset-width/2,y+base,z-d/2,
      x+offset+width/2,y+height,z+d/2,null,surface);
    const dir=Math.cos(yaw);
    if(kind==='sedan'){
      shell(id,0,w,0,.92);
      shell(id+'-cabin',-.1*dir,2.4,.92,h);
    }else if(kind==='truck'){
      shell(id,-1.2*dir,w-2.4,0,h);
      shell(id+'-cab',(w/2-1.2)*dir,2.4,0,2.54);
    }else shell(id,0,w,0,h);
  }
  // A movement-only guard backs the actual shot-blocking posts and bars.
  function rail(x,y,z,X,Z,Y=y,cut=false) {
    const a=[x,y,z],b=[X,Y,Z],n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/1.85));
    rails.push({a,b,n,cut});
    const at=(u,h)=>[x+u*(X-x),y+u*(Y-y)+h,z+u*(Z-z)];
    const strip=(i,j,l,r)=>face([at(i,l),at(j,l),at(j,r),at(i,r)],[Z-z,0,x-X],'metal');
    strip(0,1,0,.35);strip(0,1,.675,.72);strip(0,1,1.07,1.14);
    for(let i=0;i<=n;i++)strip(Math.max(0,(i-.02)/n),Math.min(1,(i+.02)/n),.35,1.08);
    clips.push({min:[x-.055,Math.min(y,Y)-.01,z-.055],max:[X+.055,Math.max(y,Y)+3.2,Z+.055]});
  }
  // All landings connect at grade. Close the underside of each run at its
  // upper end so the controller cannot wedge into the wedge under a stair.
  function flight(id,x,z,X,Z,ya,yb,well=true) {
    const top=[[x,ya,z],[x,ya,Z],[X,yb,Z],[X,yb,z]],lo=Math.min(ya,yb),hi=Math.max(ya,yb);
    const surface='hollow_steel_stairs';
    face(top,up,surface,true);
    const high=ya>yb?x:X;
    face([[high,lo,z],[high,lo,Z],[high,hi,Z],[high,hi,z]],[high===x?-1:1,0,0],'metal');
    for(const side of [z,Z]){
      face([[x,ya,side],[X,yb,side],[high,lo,side]],[0,0,side===z?-1:1],'metal');
      rail(x,ya,side,X,side,yb);
      if(well)rail(x,hi,side,X,side);
    }
    if(well)rail(high===x?X:x,hi,z,high===x?X:x,Z);
    ramps.push({id,top,x,z,X,Z,ya,yb,count:Math.ceil((hi-lo)/.17),surface,well});
  }
  function door(x,y,z,axis,width,to,back,h=2.72) {
    doors.push({x,y,z,axis,width,to,back,h});
    const dx=axis==='x'?.125:width/2,dz=axis==='z'?.125:width/2;
    box('lintel-'+to,x-dx,y+h,z-dz,x+dx,y+(y===P?3.35:3.5),z+dz,'white');
  }
  // Each bank is an actual opening in the bulkhead. Thin marine glazing
  // stops bullets and the player, and the sill gets the same plinth as a wall.
  function windows(id,axis,at,y,from,to,cut=false) {
    const x=axis==='x',top=y===P?7.15:3.5;
    const bounds=(a,b,l,r,t=.125)=>x?[at-t,l,a,at+t,r,b]:[a,l,at-t,b,r,at+t];
    wall(id+'-sill',...bounds(from,to,y,y+.85),'white',cut);
    box(id+'-header',...bounds(from,to,y+2.68,top),'white','metal',cut);
    const count=Math.max(1,Math.round((to-from)/2.65));
    for(let i=0;i<=count;i++){
      const p=from+(to-from)*i/count;
      box(id+'-frame-'+i,...bounds(p-.105,p+.105,y+.85,y+2.68),'white','metal',cut);
    }
    box(id+'-glass',...bounds(from,to,y+.85,y+2.68,.018),'pane','glass',cut);
  }

  const apron='weathered_steel_deck',car='heavy_ribbed_steel_deck',tile='linoleum_tile_deck',engine='engine_steel_grating_reverb';
  const aft=[32,30,42,32.8],mid=[42,25,51,27.8],fore=[62,20,72,22.8];
  const atrium=[57,27,67,30.6],bow=[67,35.55,77,38.65],stern=[14,8.5,24,12.1];
  floor('apron',0,[5,9,28,39],'deck',apron,[stern]);
  floor('apron-port',0,[10,8.5,28,9],'deck',apron,[stern]);
  floor('vehicles',0,[28,9,96,39],'plate',car,[aft,mid,fore,atrium,bow,[28,9,51,29]]);
  box('port-davit',18,3.5,4,28,P,8.25);
  box('starboard-davit',18,3.5,36.3,28,P,41);
  shelter(18,0,36.3,28,3.5,39);
  shelter(28,0,9,96,3.5,39);
  for(const x of [10.19,13.7,19.3,24.3])box('support-'+x,x-.07,0,16.08,x+.07,3.5,16.22);
  rail(5,0,9,5,39);rail(5,0,39,28,39);rail(5,0,9,10,9);
  rail(10,0,8.5,10,9);rail(10,0,8.5,14,8.5);rail(24,0,8.5,28,8.5);
  rail(28,0,8.5,28,9);

  // Deck 01. The service core splits the two vehicle approaches.
  wall('service-core',28,0,9,42,3.5,29);
  wall('service-north',42,0,9,51,3.5,25);
  wall('service-south',42,0,27.8,51,3.5,29);
  box('service-ceiling',42,2.85,25,51,3.5,27.8,'white');
  wall('stern-ramp',27.875,0,29,28.125,3.5,32.4);
  wall('stern-return',27.875,0,37.6,28.125,3.5,39,'white',true);
  door(28,0,35,'x',5.2,'garage','stern',3.1);
  wall('north-shell',51,0,9,96,3.5,9.3);
  wall('forward-shell',95.7,0,9.3,96,3.5,39);
  wall('aft-shell',28,0,38.75,62,3.5,39,'white',true);
  windows('gunwale','z',38.875,0,62,95.7,true);
  wall('aft-firedoor',50.75,0,29,51,3.5,30.8);
  wall('keel',51,0,30.8,62,3.5,31.1);
  wall('arch-return',61.875,0,31.1,62.125,3.5,33);
  wall('arch-sill',61.875,0,37.8,62.125,3.5,38.75,'white',true);
  door(62,0,35.4,'x',4.8,'B','stern',3.16);
  wall('forward-firedoor',61.875,0,9.3,62.125,3.5,14);
  wall('engine-core',61.875,0,17.6,62.125,3.5,20);
  wall('engine-return',61.875,0,22.8,62.125,3.5,27);
  door(62,0,15.8,'x',3.6,'B','atrium');
  // The lower stair foot is protected on both sides from the car lanes.
  wall('mid-guard',57,0,26.75,67.15,3.5,27);
  wall('bow-guard',66.8,0,35.3,77,3.5,35.55);
  wall('bow-return',66.8,0,35.55,67,3.5,38.75);
  wall('car-divider',62.125,0,17.6,78.4,3.5,17.84);
  wall('mid-pump',51,0,9.3,56,3.5,19);
  for(const [x,z] of [[35,34],[45,33],[56,36.9],[66,12],[66,24.8],[70,32],[76,18.4],[81,32],[87,18],[92,29]])
    wall('column-'+x+'-'+z,x-.43,0,z-.43,x+.43,3.5,z+.43,'stripe');

  // Lower Mid. The inside stair runs back toward the car-deck landing.
  floor('engine',E,[42,18,62,36.5],'grate',engine,[mid]);
  floor('engine-turn',E,[38,23,42,30],'grate',engine);
  box('engine-lid',38,-.30,23,42,-.08,29,'cream');
  box('engine-lid-aft',42,-.30,18,51,-.08,25,'cream');
  box('engine-lid-aft-return',42,-.30,27.8,51,-.08,29,'cream');
  box('engine-lid-mid',57,-.30,27,62,-.08,30.6,'cream');
  shelter(32,E,18,72,-.3,36.5);
  wall('engine-port',42,E,17.75,62,-.3,18,'cream');
  wall('engine-aft',41.75,E,18,42,-.3,23,'cream');
  wall('engine-turn-west',37.75,E,23,38,-.3,30,'cream');
  wall('engine-turn-port',38,E,22.75,42,-.3,23,'cream');
  wall('engine-turn-return',38,E,29.75,42,-.3,30,'cream');
  wall('engine-aft-return',41.75,E,32.8,42,-.3,36.5,'cream');
  wall('engine-near',42,E,36.5,62,-.3,36.8,'cream',true);
  wall('engine-fore',62,E,18,62.25,-.3,20,'cream');
  wall('engine-fore-return',62,E,22.8,62.25,-.3,36.5,'cream');
  flight('aft-hatch',...aft,0,E);
  flight('companionway',...mid,E,0);
  flight('forward-hatch',...fore,E,0);

  // The outside stair doubles back along the port side. The open stern
  // remains visible below this return landing. No walkable ceiling caps.
  flight('stern-stair',...stern,P,0,false);
  floor('turn',P,[10,8.5,14,16.4],'deck',apron);
  floor('return',P,[14,12.1,28,16.4],'deck',apron);
  rail(10,P,8.5,14,8.5);rail(10,P,8.5,10,16.4);rail(10,P,16.4,28,16.4);
  rail(14,P,12.1,28,12.1);
  floor('long',P,[28,7.5,54,12.1],'deck',apron);
  floor('lounge',P,[30,12.1,54,30],'tile',tile);
  rail(28,P,7.5,54,7.5);rail(28,P,7.5,28,12.1);
  rail(28,P,16.4,30,16.4);
  floor('foyer',P,[28,12.1,30,16.4],'deck',apron);
  // Covered service gallery and side walkway beyond the public areas.
  box('aft-canopy',28,3.5,16.4,30,P,39,'white','metal',true);
  box('south-gallery',30,3.5,30,54,P,39,'white','metal',true);
  windows('port-aft','z',12,P,30,39);
  windows('port-forward','z',12,P,42.4,54);
  windows('salon-aft','x',30,P,12,30);
  windows('river','z',30,P,30,54,true);
  wall('lounge-jamb',53.875,P,12,54.125,7.15,13.5,'cream');
  wall('galley',53.875,P,16.7,54.125,7.15,23,'cream');
  wall('lounge-return',53.875,P,26.8,54.125,7.15,30,'cream');
  door(40.7,P,12,'z',3.4,'A','long');
  door(54,P,15.1,'x',3.2,'short','A');
  door(54,P,24.9,'x',3.8,'atrium','A');
  box('cafe-roof',29.8,7.15,11.8,54.15,7.48,30.2,'white','metal',true);
  shelter(30,P,12,54,7.15,30);

  // Three parallel departures from the bridge. The funnel isolates the
  // centre stair from the short route. The B stair turns back at starboard.
  floor('short',P,[54,9,64,18],'deck',apron);
  rail(54,P,7.5,54,12);rail(54,P,9,64,9);
  rail(64,P,9,64,12);rail(64,P,15.4,64,18);
  wall('funnel-base',54.125,P,18,64,7.45,21.5);
  floor('mid',P,[54,18,70,32],'tile',tile,[atrium,[54,18,64,21.5],[64,22.2,70,25.8]]);
  box('funnel-support',54,3.5,18,64,P,21.5,'white');
  wall('mid-riser',64,P,18,70,7.45,22.2);

  wall('mid-fwd',69.75,P,25.8,70,7.45,32);
  rail(54,P,32,70,32,P,true);
  rail(54,P,30,54,32);
  floor('starboard',P,[60,32,96,40],'deck',apron,[bow,[64,32.1,74,35.35]]);
  box('stair-soffit',64,3.5,32.1,74,P-.08,35.35,'white');
  rail(60,P,32,60,40);rail(60,P,40,96,40);rail(96,P,32,96,40);
  box('sponson',54,3.5,32,60,P,39,'white','metal',true);
  box('bridge-support',64,3.5,9,96,P-.08,18,'white');
  box('bridge-engineering',70,3.5,18,96,P-.08,32,'white');
  wall('bridge-house',74,P,12,96,7.3,32);
  wall('mid-house',70,P,18,74,7.3,22.2);
  wall('mid-house-south',70,P,25.8,74,7.3,32);
  flight('atrium-stair',...atrium,0,P);
  flight('vehicle-stair',...bow,P,0);
  floor('bridge',H,[74,12,96,36.2],'deck',apron);
  flight('port-stair',64,12,74,15.4,P,H,false);
  flight('centre-stair',64,22.2,74,25.8,P,H,false);
  flight('starboard-stair',64,32.1,74,35.35,P,H,false);
  for(const [a,b] of [[15.4,22.2],[25.8,32.1]])rail(74,H,a,74,b);
  rail(74,H,35.35,74,36.2);rail(74,H,12,96,12);rail(74,H,36.2,96,36.2);rail(96,H,12,96,36.2);
  wall('bridge-locker',74,H,27.8,78.8,H+1.74,29.5,'cream');
  wall('wheelhouse',86,H,16,94,11.5,32);
  shelter(74,P,32,96,7.3,36.2);

  furnishLounge(prop);
  const vehicle=(id,kind,x,z,w,h,d,yaw=0)=>prop(id,kind,x,0,z,w,h,d,'metal',yaw);
  for(const z of [17.9,36.2])vehicle('van-'+z,'van',17,z,5.4,2.32,2.15,Math.PI);
  for(const [i,[x,z]] of [[35,37.3],[47,37.2],[57,32.7],[69,12],[83,37.2],[90,36.5],[84,14],[90,25],[90,32.5]].entries())
    vehicle('car-'+i,'sedan',x,z,4.8,1.52,1.94,i%3?Math.PI:0);
  vehicle('delivery','truck',81,21.2,8.4,3.15,2.55,Math.PI);
  for(const [i,[x,z]] of [[46,21],[47,34.5],[56,24.8],[58,34.5]].entries())
    prop('diesel-'+i,'diesel',x,E,z,4.2,2.1,1.8,'metal');
  for(const [x,y,z,w,h] of [[22,0,29,2,1.6],[24,0,29,1.8,2.4],[32,P,8.5,1.58,1.35],
    [51,P,10.7,1.65,1.54],[61,P,16.8,1.5,1.4],[58,P,22.6,1.6,1.42],
    [83,H,15,2,1.5],[84,H,30,1.85,1.42],[40,0,33.65,1.6,1.56],[52,0,33.3,1.4,1.42],
    [58,0,20.4,1.6,1.5],[71,0,24.6,1.8,1.52],[73,0,24.6,1.8,2.46],[83,0,28.4,1.7,1.54],
    [85,0,28.4,1.7,2.22],[92,0,12,2,1.52],[60,E,29.4,1.5,1.42]])
    prop('cargo-'+x+'-'+z,'crate',x,y,z,w,h,w);

  const anchors={bridge:[78,H,21],stern:[8,0,28],A:[46,P,18],B:[77,0,27],long:[36,P,10],
    short:[60,P,14],mid:[61,P,24.5],engine:[53,E,30],starboard:[65,P,37],lane:[48,0,34.8]};
  const zones=[
    ['bridge','Passerelle',74,12,96,36.2,H,14],['stern','Poupe',5,8,28,39,0,P],
    ['A','Cafétéria • A',30,12,54,30,P,H],['B','Pont-garage • B',62,9,96,39,0,P],
    ['long','Promenade bâbord',10,7,54,16.4,0,H],['short','Escalier bâbord',54,9,74,18,P,H],
    ['mid','Atrium',51,9,74,32,0,H],['engine','Salle des machines',32,18,72,36.5,E,0],
    ['starboard','Escalier tribord',60,32,96,40,P,H],['lane','Rampe',28,29,62,39,0,P]
  ].map(([id,name,x,z,X,Z,minY,maxY])=>({id,name,min:[x,z],max:[X,Z],minY:minY-.1,maxY,anchor:anchors[id]}));
  const connections=['bridge short','short A','bridge mid','bridge starboard','starboard B','A mid',
    'mid B','mid engine','engine B','stern long','long A','stern lane','lane engine','lane B']
    .map(pair=>{const [from,to]=pair.split(' ');return {from,to};});
  return {hull,boxes,slabs,faces,clips,walls,rails,ramps,props,shelters,doors,anchors,zones,connections,
    spawns:{OPS:[anchors.bridge,[79,H,22],[78,H,23],[79,H,20],[78,H,19]],
      MRC:[anchors.stern,[7,0,27],[8,0,26],[7,0,29],[8,0,30]]},
    sites:{A:volume(40,P,14,51,22),B:volume(70,0,20,84,32)},siteGoals:{A:anchors.A,B:anchors.B},
    buyZones:{OPS:[volume(74,H,12,96,36.2)],MRC:[volume(5,0,9,26,39)]},
    hostages:[[74,0,29],[76,0,29],[78,0,29],[80,0,29]],
    rescueGoal:anchors.stern,rescueZones:[volume(5,0,20,14,33)]};
}

export const ferryCollision=(physics,layout)=>addBasiliqueCollision(physics,layout,'ferry-guard');
