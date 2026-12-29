import {addTerraceCollision} from '../../shared/terrace-collision.js';
import {isotopeRainCover} from '../../shared/isotope-storm.js';

// The mockup is viewed from the pier. X east, Z south, Y up, metres.
// Floor and wall vertices are in upward order, including the sloping vaults.
const rect=(x,z,X,Z,y,Y=y)=>[[x,y,z],[x,Y,Z],[X,Y,Z],[X,y,z]];
const lift=([x,y,z],h)=>[x,y+h,z];
const point=([x,y,z])=>({x,y,z});
const volume=(a,b)=>({min:point(a),max:point(b)});

export function createLayout(){
  const slabs=[],walls=[],rails=[],roofs=[],props=[],crates=[],boxes=[],lamps=[],palms=[];
  function solid(id,kind,material,top,bottom,surface='concrete'){
    const s={id,kind,material,top,bottom,surface};
    slabs.push(s);
    if(kind==='wall')walls.push(s);
    return s;
  }
  const deck=(id,x,z,X,Z,y,surface='tile',base=-6)=>
    solid(id,'floor',surface,rect(x,z,X,Z,y),rect(x,z,X,Z,base),surface);
  const wall=(id,x,z,X,Z,y,h,m='plaster',Y=y)=>
    solid(id,'wall',m,rect(x,z,X,Z,y+h,Y+h),rect(x,z,X,Z,y,Y),m==='wood'?'wood':'concrete');
  function roof(id,x,z,X,Z,y,m='wood',Y=y){
    const bottom=rect(x,z,X,Z,y,Y);
    const s=solid(id,'roof',m,bottom.map(p=>lift(p,.24)),bottom,m==='wood'?'wood':'concrete');
    roofs.push(s);
  }
  function rail(a,b,style='glass',stepped=false){
    const w=style==='stone'?.17:.085,h=style==='stone'?.71:.37;
    const edge=([x,y,z],s)=>a[0]===b[0]?[x+w*s,y,z]:[x,y,z+w*s];
    const bottom=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
    if(a[2]===b[2])bottom.reverse();
    const timber=style==='timber'||style==='quay';
    const s=solid('rail','wall',timber?'wood':'limestone',bottom.map(p=>lift(p,h)),bottom,timber?'wood':'stone');
    s.stepped=stepped;
    rails.push({a,b,h,style});
  }
  const rim=(x,z,X,Z,y,style)=>rail([x,y,z],[X,y,Z],style);
  function stairs(id,x,z,X,Z,y,Y,style='stone'){
    const service=style==='service';
    const s=deck(id,x,z,X,Z,y,service?'service':'tile');
    s.top=rect(x,z,X,Z,y,Y);
    s.stairs=true;
    for(const u of [x,X]){
      if(service)wall('retaining',u-.16,z,u+.16,Z,y,3.36,'cement',Y).stepped=true;
      else rail([u,y,z],[u,Y,Z],style,true);
    }
    if(service)roof(id,x-.16,z,X+.16,Z,y+3.25,'cement',Y+3.25);
  }
  function prop(kind,x,y,z,w,h,d,surface='wood'){
    props.push({kind,x,y,z,w,h,d});
    const min=[x-w/2,y,z-d/2],max=[x+w/2,y+h,z+d/2];
    if(kind!=='crate')return boxes.push({min,max,surface,kind});
    crates.push(volume(min,max));
    // A hollow case has two skins along the shot, not a metre of solid oak.
    for(let axis=0;axis<3;axis++)for(const high of [false,true]){
      const a=min.slice(),b=max.slice();
      if(high)a[axis]=b[axis]-.085;else b[axis]=a[axis]+.085;
      boxes.push({min:a,max:b,surface,kind});
    }
  }
  function palm(x,y,z){
    prop('planter',x,y,z,2.3,.60,2.3,'concrete');
    palms.push([x,y+.60,z]);
    boxes.push({kind:'palm',surface:'wood',min:[x-.2,y+.6,z-.2],max:[x+.2,y+5,z+.2]});
  }
  function canopy(id,x,z,X,Z,y,h){
    roof(id,x-.65,z-.65,X+.65,Z+.65,y+h);
    for(const u of [x,X])for(const v of [z,Z])prop('post',u,y,v,.32,h,.32);
    lamps.push([(x+X)/2,y+h-.56,(z+Z)/2]);
  }
  function crate(x,y,z,stack=false){
    prop('crate',x,y,z,1.55,1.33,1.5);
    if(stack)prop('crate',x+.08,y+1.33,z,1.22,1.1,1.2);
  }

  // Reception, the two garden links and the independent central descent.
  deck('reception',38,6,60,24,2.5);
  wall('hotel',38,6,60,9,2.5,5.5);
  canopy('portico',41,10,57,17,2.5,4.7);
  prop('desk',49,2.5,10.7,5,1.2,1.1,'concrete');
  for(const x of [38,60])rim(x,9,x,18,2.5,'stone');
  rim(38,24,44,24,2.5,'stone');rim(50,24,60,24,2.5,'stone');
  for(const x of [41,52.2])palm(x,2.5,22.62);
  // The garden turns behind a freestanding stone screen. Keep the
  // north opening wide enough for the operator and both followers.
  wall('garden-screen',54,14,55,24,2.5,3.18,'limestone');
  deck('bar-path',34,18,38,24,2.5);
  const short=deck('bar-steps',32,18,34,24,3);
  short.top[2][1]=short.top[3][1]=2.5;
  short.stairs=true;short.east=true;
  roof('pergola',32,17.8,38.5,24.2,6.1);
  for(const z of [18,24]){
    rim(34,z,38,z,2.5,'stone');
    rail([32,3,z],[34,2.5,z],'stone',true);
    rim(60,z,64,z,2.5,'stone');
  }
  deck('garden',60,18,64,24,2.5);
  stairs('reception-steps',44,24,50,30,2.5,1.5);
  deck('north-bank',42,30,52,36,1.5);
  for(const x of [42,52])rim(x,30,x,36,1.5,'stone');
  rim(42,30,44,30,1.5);rim(50,30,52,30,1.5);
  rim(42,36,44,36,1.5);rim(50,36,52,36,1.5);

  // A sunken lounge beside the infinity weir. Three short risers put
  // seated cover below the bar sightline without closing the return.
  deck('lounge',8,16,13,21,2.49);
  const lounge=deck('lounge-steps',13,16,15,21,2.49);
  lounge.top[2][1]=lounge.top[3][1]=3;
  lounge.stairs=lounge.east=true;
  for(const z of [16,21]){
    const style=z===16?'stone':'glass';
    rim(8,z,13,z,2.49,style);
    rail([13,2.49,z],[15,3,z],style,true);
  }
  deck('bar',15,16,32,21,3);
  deck('terrace',16,21,32,33,3);
  deck('south-deck',8,33,32,36,3);
  rim(15,16,32,16,3,'stone');rim(8,16,8,21,2.49);rim(8,33,8,36,3);
  rim(15,21,16,21,3);rim(16,21,16,33,3);rim(8,33,16,33,3);
  rim(32,16,32,18,3);rim(32,24,32,36,3);
  rim(8,36,13,36,3);rim(19,36,28,36,3);
  canopy('bar',17,17,26,22,3,3.7);
  prop('bar',21,3,20.55,6,1.25,1.5,'concrete');
  prop('banquette',10.5,2.49,17.68,4,.88,2.2);
  for(const x of [9.46,11.17])prop('chaise',x,3,34.48,1,.91,2.14);
  for(const x of [18.75,20.25,21.75,23.25])prop('stool',x,3,21.9,.54,.83,.54);
  for(const x of [28.2,30.12])prop('chaise',x,1.5,52.23,1,.91,2.14);
  crate(17.8,3,30.7,true);crate(19.4,3,31.1);crate(29.4,3,25.8,true);
  prop('counter',23.8,3,34.6,4,1.16,1.1,'concrete');
  palm(30.45,3,17.35);
  stairs('palm-stairs',13,36,19,46,3,1.5);
  deck('promenade',8,46,24,76,1.5);
  for(const x of [8,24])rim(x,46,x,76,1.5,'stone');
  rim(8,46,13,46,1.5);rim(19,46,24,46,1.5);
  rim(8,76,14,76,1.5);rim(20,76,24,76,1.5);
  stairs('beach-steps',14,76,20,82,1.5,0);
  for(const [x,z] of [[12,51],[20,60],[12,70]]){
    canopy('daybed',x-1.92,z-2,x+1.92,z+2,1.5,2.95);
    prop('banquette',x,1.5,z,3.35,.78,2.65);
  }
  for(const [x,z] of [[21.4,49],[10.4,59],[21.7,70]])palm(x,1.5,z);
  crate(14,1.5,56,true);crate(19.9,1.5,65);

  // The E-W arches are six shallow chord pairs. No hidden floor in water.
  stairs('pool-steps',28,36,32,42,3,1.5);
  deck('west-bank',27,42,32,54,1.5);
  rim(27,42,28,42,1.5);rim(27,42,27,54,1.5,'stone');rim(27,54,32,54,1.5);
  deck('gazebo',43,44,51,52,1.5,'bridge',1.12);
  canopy('gazebo',44,45,50,51,1.5,3.55);
  for(const x of [32,43,51,62]){
    const bank=x===32||x===62;
    rim(x,x===32?42:44,x,46,1.5,bank?'glass':'timber');
    if(x!==62)rim(x,50,x,bank?54:52,1.5,bank?'glass':'timber');
  }
  for(const z of [44,52]){
    rim(43,z,44,z,1.5,'timber');rim(50,z,51,z,1.5,'timber');
  }
  for(const [start,end] of [[36,44],[52,60]]){
    deck('causeway',44,start,50,end,1.5,'tile',1.08);
    for(const x of [44,50])rim(x,start,x,end,1.5);
  }
  for(const x of [32,51]){
    const point=(i,z)=>[x+11*i/12,1.5+.97*Math.sin(Math.PI*i/12),z];
    for(let i=0;i<12;i++){
      const top=[point(i,46),point(i,50),point(i+1,50),point(i+1,46)];
      solid('arch','floor','bridge',top,top.map(p=>lift(p,-.24)),'bridge');
      for(const z of [46,50])rail(point(i,z),point(i+1,z),'timber');
    }
  }
  deck('east-bank',62,44,68,50,1.5);
  stairs('spa-steps',62,40,68,44,2.5,1.5);
  rim(68,44,68,50,1.5,'stone');rim(62,50,63,50,1.5);rim(67,50,68,50,1.5);
  // East stair occupies the opening in the tunnel roof.
  stairs('mid-exit',63,50,67,60,1.5,-2.5,'service');

  // Bungalow suites. Thin timber dividers are separate from the masonry.
  deck('spa',64,16,92,40,2.5,'wood');
  deck('veranda',62,33,64,40,2.5,'wood');
  rim(62,33,62,40,2.5);rim(62,33,64,33,2.5);
  for(const [x,z,X,Z] of [[64,16,92,16.4],[64,16.4,64.4,19],[64,23,64.4,33],
    [91.6,16.4,92,40],[68,39.6,82,40],[86,39.6,91.6,40],[64,33,68,33.35],
    [68,33.35,68.35,34.5],[68,38,68.35,39.6],[81,32.5,81.4,36.5]])
    wall('suite',x,z,X,Z,2.5,3.7);
  for(const [x,z,X,Z] of [[67,24,68.6,24.2],[72,24,78,24.2],[81.5,24,88,24.2],
    [73,24.2,73.2,28],[73,31,73.2,36.5],[77,32.5,81,32.7],[85.5,26,85.7,34],
    [74,16.4,74.2,21],[83.5,19,83.7,24]])wall('screen',x,z,X,Z,2.5,3.7,'wood');
  roof('spa-west',63.36,15.45,74,33.5,6.2);
  roof('spa-north',74,15.45,92.65,24.25,6.2);
  roof('therapy',74,24.25,92.65,33.5,6.2);
  roof('spa-south',68,33.5,92.65,40.4,6.2);
  for(const [x,z] of [[69,20],[78,20],[88,20],[69,30],[78,30],[88,30],[77,37],[86,37]])
    lamps.push([x,5.6,z]);
  for(const x of [76,81,88])prop('massage',x,2.5,18.55,1.17,.88,2.62);
  prop('plinth',81.65,2.5,27.55,2.8,1.2,1.6,'concrete');
  prop('plinth',67.15,2.5,27,2.7,1.24,1.65,'concrete');
  crate(75,2.5,34.4,true);crate(88,2.5,35);
  prop('desk',89.5,2.5,29.45,2.8,1.1,1.2,'concrete');

  // Arrival. A stepped screen protects both formations from opening shots.
  deck('arrival',14,82,56,91,0,'pier');
  deck('jetty',39,91,45,101,0,'pier',-.38);
  for(const x of [14,56])rim(x,82,x,91,0,'stone');
  rim(14,91,39,91,0);rim(45,91,56,91,0);
  for(const x of [39,45])rim(x,91,x,101,0,'quay');
  rim(39,101,45,101,0,'quay');
  wall('gate',20,81.7,39,82,0,2.8,'limestone');
  wall('gate',45,81.7,50,82,0,2.8,'limestone');
  canopy('gate',38.85,81.4,45.15,83.3,0,3.35);
  crate(35.8,0,83.2,true);crate(49,0,83.55);
  palm(25,0,89.4);
  stairs('garden-steps',39,76,45,82,1.5,0);
  deck('garden-gate',37,60,50,76,1.5,'tile',1.04);
  rim(37,60,44,60,1.5,'stone');rim(37,60,37,76,1.5,'stone');
  rim(37,76,39,76,1.5);rim(45,76,50,76,1.5);
  rim(50,60,50,76,1.5,'stone');
  wall('totem',41.27,68,50,69,1.5,3.48,'limestone');
  wall('totem',37,62,43.65,63,1.5,3.1,'limestone');
  palm(47.7,1.5,72);palm(38.7,1.5,66.4);

  // The pool's south lip and garden are a real second storey above service.
  stairs('staff-entrance',50,72,56,82,-2.5,0,'service');
  deck('staff',50,64,56,72,-2.5,'service');
  deck('lower',45,56,63,64,-2.5,'service');
  deck('turn',63,60,67,64,-2.5,'service');
  deck('service-door',67,56,74,64,-2.5,'service');
  deck('laundry',74,54,91,65,-2.5,'service');
  roof('staff',50,64,56,72,.75,'cement');
  roof('lower',45,56,63,64,.75,'cement');
  roof('turn',63,60,67,64,.75,'cement');
  roof('east',67,56,74,64,.75,'cement');
  roof('laundry',74,54,91,65,.75,'cement');
  stairs('back-stairs',82,40,86,54,2.5,-2.5,'service');
  for(const p of [[49.82,64,50.14,72],[55.86,64,56.18,72],[44.85,56,45.18,64],
    [45,55.83,63,56.17],[45,63.83,50,64.17],[56,63.83,74,64.17],
    [67,55.83,74,56.17],[69,56,69.42,58.2],[69,61.8,69.42,64],
    [73.85,54,74.18,56],[73.85,64,74.18,65],[74,53.83,82,54.17],
    [86,53.83,91,54.17],[90.82,54,91.15,65],[74,64.83,91,65.17]])
    wall('basement',...p,-2.5,3.25,'cement');
  for(const [x,z] of [[58.6,57.1],[72,62.7],[78,56.8],[82,62.9],[88.8,57.2]])
    prop('cart',x,-2.5,z,2.6,1.5,1.2,'metal');
  for(const x of [76,79,86.5,89.5])prop('washer',x,-2.5,64,2.54,2.16,1.4,'metal');
  for(const p of [[53,.53,69],[53,.53,60],[61,.53,60],[71,.53,60],[77,.53,60],[85,.53,60],
    [84,3.03,47],[53,1.78,77],[65,2.53,55]])lamps.push([...p,0xe0faff,3.7]);

  boxes.push({min:[68.94,.12,58.1],max:[69.48,.75,61.9],surface:'metal',kind:'lintel'},
    {min:[63.87,5.81,18.94],max:[64.45,6.2,23.06],surface:'wood',kind:'lintel'});
  const spawns={OPS:[[47,2.5,14],[44,2.5,13],[52,2.5,13],[49,2.5,16],[52.8,2.5,16.8]],
    MRC:[[42,0,86],[39,0,88],[45,0,88],[36,0,86],[48,0,86]]};
  const buyZones={OPS:[volume([38,2.4,9],[60,4.75,20])],MRC:[volume([28,-.1,82],[56,2.3,91])]};
  const goals={A:[21,3,29],B:[78,2.5,30]};
  const sites={A:volume([16.2,2.9,22],[27,4.92,34]),B:volume([72,2.4,24],[84,4.42,36])};
  const hostages=[[76,2.5,27],[79.5,2.5,28]],rescueGoal=[42,0,88],rescueZones=[volume([37,-.1,85],[47,2.2,96])];
  const zones=[
    ['spawn_spec_ops_reception','Marble Reception',38,6,60,24,spawns.OPS[0]],
    ['spawn_mercs_beach_pier','Arrival Pier',14,82,56,101,spawns.MRC[0]],
    ['site_a_infinity_pool','Infinity Pool',8,16,32,36,goals.A],
    ['site_b_bungalow_cluster','Bungalow Spa',64,16,92,40,goals.B],
    ['west_cabana_promenade','Cabana Promenade',8,36,24,82,[17,1.5,69]],
    ['north_bar_terrace_short','Lounge Bar',32,18,38,24,[37,2.5,21]],
    ['mid_lagoon_bridges','Lagoon Bridges',27,36,68,60,[47,1.5,48]],
    ['mid_service_underpass','Lower Mid',45,56,69,82,[53,-2.5,60]],
    ['north_spa_walkway','Spa Garden',60,18,64,24,[61,2.5,21]],
    ['east_laundry_tunnel','Staff Laundry',69,40,91,65,[77,-2.5,60]]
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  return {slabs,walls,rails,roofs,props,crates,boxes,lamps,palms,spawns,buyZones,goals,sites,hostages,rescueGoal,rescueZones,zones};
}

export function addCollision(physics,layout){
  addTerraceCollision(physics,layout,[],'monsoon-guard');
}

// Include the upper deck, stepped tunnel lid and eaves for both rain and hearing.
export function rainCover(layout,T){
  const rainFaces=layout.slabs.map(s=>s.top).concat(layout.rainFaces ?? []);
  return isotopeRainCover(T,{boxes:layout.boxes,rainFaces,ramps:[],glass:[]},
    {size:512,origin:-8,span:128,bottom:-6,range:24});
}
