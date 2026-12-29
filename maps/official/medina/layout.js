import {addTerraceCollision} from '../../shared/terrace-collision.js';
import {placeStock} from './stock.js';

// Plan origin NW. Absolute elevations distinguish the four overlapping
// supports at the souk, bazaar, gallery and tannery.
const rect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
const lift=([x,y,z],h)=>[x,y+h,z];
const point=([x,y,z])=>({x,y,z});
const volume=(min,max)=>({min:point(min),max:point(max)});

export function createLayout(){
  const slabs=[],walls=[],arches=[],rails=[],houses=[],props=[],crates=[],boxes=[],lamps=[],rainFaces=[];
  function solid(id,kind,material,top,bottom,surface='stone'){
    const s={id,kind,material,top,bottom,surface};
    slabs.push(s);
    if(kind==='wall')walls.push(s);
    return s;
  }
  function floor(id,x,z,X,Z,y,m='cobble',surface='cobble',base=-7){
    return solid(id,'floor',m,rect(x,z,X,Z,y),rect(x,z,X,Z,base),surface);
  }
  function wall(x,z,X,Z,y,h,m='plaster',id='house'){
    return solid(id,'wall',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y),m==='wood'?'wood':'stone');
  }
  function house(x,z,X,Z,y,h,front,m='plaster'){
    houses.push({x,z,X,Z,y,h,front,m});
    wall(x,z,X,Z,y,h,m);
    solid('footing','base','darkStone',rect(x,z,X,Z,y),rect(x,z,X,Z,-7));
  }
  function roof(x,z,X,Z,y,h=.48,m='brick'){
    solid('roof','roof',m,rect(x,z,X,Z,y+h),rect(x,z,X,Z,y),m==='wood'?'wood':'stone');
  }
  // Rails guard actual drops. Masonry and half-height wood curbs share
  // the local grade with the staircase and its individual trim returns.
  function rail(a,b,style='timber',stepped=false){
    const dx=a[2]===b[2]?0:.108,dz=dx?0:.108,h=style==='timber'?.37:.62;
    const edge=([x,y,z],s)=>[x+dx*s,y,z+dz*s];
    const bottom=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
    if(dz)bottom.reverse();
    const m=style==='timber'?'wood':'plaster';
    solid('parapet','wall',m,bottom.map(p=>lift(p,h)),bottom,m==='wood'?'wood':'stone').stepped=stepped;
    rails.push({a,b,h,style});
  }
  const rim=(x,z,X,Z,y,style)=>rail([x,y,z],[X,y,Z],style);
  function steps(id,x,z,X,Z,y,Y,axis=2,style='open',m='limestone'){
    const s=floor(id,x,z,X,Z,y,m,style==='vault'?'vault':m==='wood'?'wood':'stair');
    for(const p of s.top)if(p[axis]===(axis===2?Z:X))p[1]=Y;
    Object.assign(s,{axis,stairs:true});
    const j=axis===2?1:3;
    for(const [a,b,side] of [[s.top[0],s.top[j],-1],[s.top[4-j],s.top[2],1]]){
      if(style==='open'){rail(a,b,'timber',true);continue;}
      const out=p=>p.map((v,i)=>i===2-axis?v+side*.36:v);
      const bottom=[a,b,out(b),out(a)];
      if((axis===2)===(side<0))bottom.reverse();
      const topY=Math.max(y,Y)+(style==='vault'?4.35:style==='low'?1.19:4.75);
      solid('stringer','wall',m==='brick'?'brick':'plaster',bottom.map(([x,,z])=>[x,topY,z]),bottom).stepped=true;
    }
  }
  // [direction of travel, centre XZ, half opening, crown Y, rise, depth]
  const arch=(axis,x,z,r,y,rise,d,m='limestone')=>arches.push([axis,x,z,r,y,rise,d,m]);
  function gate(axis,x,z,r,y,h=3.95,d=1,m='plaster'){
    arch(axis,x,z,r,y+h,h-2.55,d);
    const a=axis===2?r:d/2,b=axis===2?d/2:r;
    roof(x-a,z-b,x+a,z+b,y+h,1.22,m);
  }
  const pier=(x,z,y,h,w=.55,m='limestone')=>wall(x-w/2,z-w/2,x+w/2,z+w/2,y,h,m,'pier');
  const timber=(id,x,z,X,Z)=>floor(id,x,z,X,Z,4.8,'wood','wood',4.53);

  // Riad. The colonnade is recessed on three sides with a clear path
  // past the fountain towards each of the three planted arches.
  floor('riad',36,6,58,22,2.5,'mosaic','tile');
  house(36,1,58,6,2.5,8.4,'S','marble');
  house(32,6,36,22,2.5,7.8,'E','marble');
  house(58,6,64,10,2.5,7,'W');
  house(58,16,60,22,2.5,7,'W');
  house(40,22,46,33,2.5,6.5,'NW');
  house(50,22,57.5,32,2.5,6.1,'NE');
  for(let i=0;i<=5;i++){
    const x=38+3.6*i;
    pier(x,8,2.5,3.94,.52,'marble');
    if(i<5)arch(2,x+1.8,8,1.54,6.39,1.22,.54,'marble');
  }
  roof(36,6,58,8.32,6.39,.35,'wood');
  gate(2,38,22,2,2.5);gate(2,48,22,2,2.5);
  gate(0,58,13,3,2.5,4.6);
  wall(57.5,22,58,22.45,2.5,6.1);
  steps('riad-alley',46,22,50,34,2.5,1.5,2,'street');
  floor('souk-gate',46,34,50,36,1.5);
  wall(40,33,46,36,1.5,5.7);wall(50,32,56,36,1.5,6.7);
  gate(2,48,35.5,2,1.5,4.2);

  // A Short meets the souk bridge at its west abutment. The stair to A
  // runs west from the half landing adjoining the riad.
  floor('short',36,22,40,30,2.5,'wood','wood');
  wall(32,22,36,26,2.5,5.82);
  steps('short-steps',32,26,36,30,4.5,2.5,0,'open','wood');
  steps('footbridge',36,30,40,37,2.5,4.8,2,'open','wood');
  floor('abutment',36,37,40,40,4.8,'wood','wood');
  rim(36,37,36,40,4.8);rim(40,37,40,40,4.8);
  // Site A. Separate supports, rather than a slab through the stair.
  const terrace=(id,x,z,X,Z,y=4.5)=>floor(id,x,z,X,Z,y,'adobe','adobe');
  terrace('drying',10,18,32,24,6.8);
  terrace('west-roof',10,24,12,36);
  steps('drying-stairs',12,24,16,30,6.8,4.5,2,'open');
  terrace('tannery',16,24,32,36);
  terrace('landing',12,30,16,36);
  terrace('apron',6,36,32,42);
  wall(16,23.6,32,24,4.5,2.3,'plaster','retaining');
  wall(10,23.6,12,24,4.5,2.3,'plaster','retaining');
  rim(16,24,23,24,6.8);rim(26,24,32,24,6.8);
  house(7,10,19,18,6.8,5.3,'S');
  house(19,12,32,18,6.8,4.45,'S','clay');
  house(5,18,10,24,6.8,4.18,'E');
  house(5,24,10,36,4.5,4.6,'E');
  wall(32,18,32.42,24,6.8,4);
  wall(32,24,32.42,26,4.5,4.1);
  wall(32,30,32.42,35.6,4.5,2.2);
  rim(32,35.6,32,42,4.5,'stone');
  wall(31.45,35.6,32,37.3,4.5,1.55,'clay');
  wall(31.42,39.1,32,42,4.5,1.03);
  wall(14,42,22,42.58,4.5,1.31);wall(22,42,32,42.58,4.5,2.03,'clay');
  wall(5.5,36,6,42,4.5,1.19);wall(6,35.54,10,36,4.5,1.65);
  wall(19,34.9,22.5,35.49,4.5,1.29);
  wall(27.5,27,28.25,29.1,4.5,1.65,'clay');
  wall(16.95,29.4,17.67,30.24,4.5,2.34,'clay');

  // West. The two landings are offset enough to screen the long route.
  steps('spice-stairs',6,42,14,56,4.5,0,2,'low');
  floor('spice',6,56,14,72,0);
  floor('silks',14,64,22,72,0);
  floor('spice-bend',14,72,22,82,0);
  floor('west-gate',14,82,28,88,0);
  house(0,35.95,5.6,57,0,9.2,'E','clay');
  house(14.4,43,23,56,0,7.2,'W');
  wall(5.6,56,6,57,0,6);house(1,57,6,66,0,5.6,'E');house(0,66,6,73,0,6.7,'E','clay');
  house(14,56,22,64,0,6.75,'WS','clay');
  house(6,72,14,79,0,5.1,'NE');
  house(6,79,14,88,0,7.9,'E');
  house(22,64,31,74,0,7.8,'W');
  house(22,74,28,82,0,5.65,'WS','clay');
  house(14,88,28,95,0,5.6,'N');
  gate(2,18,81.5,4,0,5.6);gate(0,28,85,3,0,4.6);
  gate(2,10,56.5,4,0,5.25);

  // North gallery. The low turn goes straight to the vats, while the
  // flight behind the gallery leads onto the L-shaped timber overlook.
  floor('gallery-entry',58,10,68,16,2.5,'wood','wood');
  house(64,5,78,10,2.5,7.4,'S');
  wall(60,9.6,64,10,2.5,5.3);
  steps('gallery-steps',60,16,64,26,2.5,1.5,2,'street');
  floor('vat-entry',60,26,64,30,1.5,'flagstone','wet');
  wall(59.5,26,60,30,1.5,6.45);
  wall(57.5,30,64,36,1.5,7.32,'clay');
  wall(64,16,64.5,26,1.5,7.55);
  wall(64.5,16,92,16.5,1.5,3.3);
  // The landing occupies the break in the north wall above the vats.
  wall(64.5,16,78,16.5,4.8,4.25);wall(86,16,92,16.5,4.8,4.25);
  wall(68,10,78,12,2.5,6.55);
  steps('gallery-rise',68,12,78,16,2.5,4.8,0,'open','wood');
  floor('gallery-head',78,12,86,16.5,4.8,'wood','wood',4.53);
  wall(78,11.45,86,12,4.8,4.25);wall(86,12,86.55,16,4.8,4.25);
  gate(0,64,28,2,1.5,4.45);
  floor('basin',64,16.5,92,44,1.5,'flagstone','wet');
  timber('gallery',64.5,16.5,92,20);
  timber('gallery-east',88,20,92,36);
  // Gallery balusters stop below the shooter's downward sightline.
  for(const [x,z,X,Z] of [[64.5,20,88,20],[88,20,88,36],[88,36,92,36]]){
    const w=x===X?.094:0,d=w?0:.094;
    wall(x-w,z-d,X+w,Z+d,4.8,.35,'wood','parapet');
    for(const y of [5.28,5.76])boxes.push({kind:'gallery-rail',surface:'wood',
      min:[x-w,y-.037,z-d],max:[X+w,y+.037,Z+d]});
  }
  for(const x of [65,69.6,74.2,78.8,83.4,88])pier(x,19.78,1.5,3.03,.36,'wood');
  for(const z of [24,28,32,35.8])pier(88.22,z,1.5,3.03,.36,'wood');
  roof(64.5,16,92,20.45,8.18,.32,'wood');roof(87.6,20.45,92,36.4,8.18,.32,'wood');
  house(92,16,99,27,1.5,8.55,'W');
  house(92,27,98,44,1.5,7.55,'W','clay');
  house(64,44,74,50,1.5,6.22,'N');house(74,44,79.64,50,1.5,5.33,'N','clay');
  house(86.36,44,93,53,1.5,6.9,'N');
  wall(60,40,64,44,1.5,6.45);
  floor('dye-arch',60,36,64,40,1.5,'flagstone','wet');
  gate(0,62,38,2,1.5,4.17,4);
  gate(2,83,44,3,1.5,4.42);

  // Central square. A vault actually continues under the paving. The
  // bridge spans the open market and passes above the stair mouth.
  const souk=(x,z,X,Z)=>floor('souk',x,z,X,Z,1.5,'cobble','cobble',1.18);
  souk(40,36,46,40);souk(46,36,60,40);souk(36,40,60,46);
  souk(36,46,38,60);souk(44,46,56,60);souk(38,56,44,60);
  souk(56,56,60,60);
  timber('bridge',36,40,60,44);
  timber('bridge-head',56,44,60,46);
  rim(40,40,60,40,4.8);rim(36,40,36,44,4.8);rim(36,44,56,44,4.8);
  rim(56,44,56,46,4.8);rim(60,40,60,46,4.8);
  steps('souk-stair',56,46,60,56,4.8,1.5,2,'open','wood');
  wall(35.46,40,36,60,1.5,3.03);wall(36,39.55,40,40,1.5,3.03);
  wall(39.62,36,40,39.55,1.5,3.03);
  wall(56,35.45,58,36,1.5,5.55);
  wall(60,44,60.52,60,1.5,6.48);
  wall(36,60,43.9,64,1.5,4.5);
  wall(43.9,60,54.4,60.52,1.5,4.6);house(54.4,60,60,64,1.5,5.1,'N');
  for(const x of [41,54])for(const z of [40.25,43.75])pier(x,z,1.5,3.03,.32,'wood');
  steps('bazaar-rise',38,46,44,56,1.5,-2,2,'open');
  rim(38,56,44,56,1.5,'stone');
  for(const x of [37.84,44.16])rim(x,49,x,56,1.5,'stone');
  // Retaining the plaza along the two open sides of the stairwell.
  wall(37.64,46,38,56,-2,3.5,'brick','retaining');
  wall(44,46,44.36,56,-2,3.5,'brick','retaining');
  floor('lower-landing',38,56,44,62,-2,'brick','vault');
  floor('bazaar',44,56,54,74,-2,'brick','vault');
  wall(37.45,56,38,62,-2,3.18,'brick');
  wall(38,62,44,62.5,-2,3.18,'brick');
  wall(44,62,44.5,74,-2,3.78,'brick');
  wall(44,55.5,54,56,-2,3.18,'brick');
  wall(54,56,54.5,66,-2,3.7,'brick');wall(54,70,54.5,74,-2,3.7,'brick');
  wall(44,74,46,74.5,-2,3.7,'brick');wall(52,74,54,74.5,-2,3.7,'brick');
  roof(38,60,54,62,1.18,.31);roof(44.5,62,54,74,1.74,.55);
  arch(0,41,59,3,1.18,.84,6,'brick');
  arch(2,49,59,5,1.18,.8,6,'brick');
  arch(2,49.25,68,4.75,1.74,1.14,12,'brick');
  for(const z of [62.6,65.4,70.6,73.44]){
    for(const x of [45.06,53.44])pier(x,z,-2,3.74,1,'brick');
    arch(2,49.25,z,3.69,1.54,1.29,1.02);
  }
  // Blind cross passage connects both covered approaches.
  steps('drain',54,66,62,70,-2,-3,0,'vault','brick');
  floor('drain',62,66,76,70,-3,'brick','vault');
  for(const z of [65.5,70])wall(62,z,76,z+.5,-3,4.7,'brick');
  roof(54,66,76,70,1.54);
  arch(0,65,68,2,1.54,1.23,22,'brick');
  for(const x of [54.5,60,66,72,75.5])arch(0,x,68,2,1.38,1.15,.54);

  // Curing cellar. The descending vault springs from the outside of
  // the stair, keeping its exit visible in both directions.
  steps('cellar-exit',80,44,86,56,1.5,-3,2,'vault','brick');
  for(let j=0;j<4;j++){
    const z=44+j*3,y=5.95-j*1.125;
    roof(80,z,86,z+3,y,1.16);
    arch(2,83,z+1.5,3,y,1.54,3,'brick');
  }
  floor('curing',76,56,86,82,-3,'brick','vault');
  floor('cellar-turn',68,82,86,88,-3,'brick','vault');
  wall(75.5,56,76,66,-3,4.7,'brick');wall(75.5,70,76,82,-3,4.7,'brick');
  wall(86,56,86.5,88,-3,4.7,'brick');wall(68,88,86,88.5,-3,4.7,'brick');
  wall(76,55.5,80,56,-3,5.5,'brick');wall(68,81.5,76,82,-3,4.7,'brick');
  roof(76,56,86,88,1.63,1.05);roof(68,82,76,88,1.63,1.05);
  arch(2,81,72,5,1.63,1.65,32,'brick');arch(0,72,85,3,1.63,1.65,8,'brick');
  for(const z of [57,61,65,71,76,81,87.26]){
    for(const x of [76.6,85.4])pier(x,z,-3,4.63,1.2,'brick');
    arch(2,81,z,3.8,1.42,1.93,1.24);
  }
  steps('cellar-mouth',58,82,68,88,0,-3,0,'vault','brick');
  roof(58,82,68,88,4.1,.66);arch(0,63,85,3,4.1,1.51,10,'brick');
  gate(0,58,85,3,0,3.93);

  // South stone gate.
  floor('gate',28,82,58,96,0);
  steps('bazaar-mouth',46,74,52,82,-2,0,2,'vault','brick');
  roof(46,74,52,82,4.2,.74);arch(2,49,78,3,4.2,1.51,8,'brick');
  gate(2,49,82,3,0,4.12);
  house(28,76,38,82,0,6.05,'S');house(38,74.6,45.64,82,0,8.12,'S','clay');
  house(52.36,74.6,58,82,0,8.12,'S','clay');
  house(22,88,28,96,0,6.8,'E');house(58,88,64,96,0,5.85,'W');
  wall(28,96,58,96.78,0,4.8);
  roof(46,73.65,52,74,2.29,1.94);roof(68,82,68.35,88,2.68,1.45);
  roof(44.5,61.75,54,62,1.49,.26);
  const spawns={OPS:[[44,2.5,12],[41,2.5,14],[51,2.5,11],[49,2.5,18],[42,2.5,18]],
    MRC:[[43,0,89],[39,0,88],[48,0,88],[47,0,91],[41,0,92]]};
  const buyZones={OPS:[volume([36,2.38,6],[58,4.55,22])],MRC:[volume([28,-.12,82],[58,2.05,96])]};
  const goals={A:[22,4.5,31],B:[76,1.5,35]};
  const sites={A:volume([16,4.4,24],[28,6.4,36]),B:volume([68,1.4,30],[82,3.4,42])};
  const hostages=[[44,2.5,9.55],[47,2.5,9.55]],rescueGoal=[43,0,93];
  const rescueZones=[volume([36,-.1,90.5],[51,2.2,95.8])];
  const zones=[
    ['spawn_spec_ops_riad','Riad',36,6,58,22,spawns.OPS[0]],
    ['spawn_mercs_medina_gate','Medina Gate',28,82,58,96,spawns.MRC[0]],
    ['site_a_tannery_rooftops','Tannery Roofs',10,18,32,42,goals.A],
    ['site_b_dye_vats','Dye Vats',64,16,92,44,goals.B],
    ['west_spice_alley','Spice Alley',6,42,28,88,[10,0,68]],
    ['north_rooftop_bridge_short','A Short',32,22,40,40,[38,2.5,28]],
    ['mid_souk_bridges','Souk',36,36,60,60,[48,1.5,39]],
    ['mid_bazaar_underpass','Bazaar',38,46,54,82,[49,-2,59]],
    ['north_tannery_gallery','Cedar Gallery',58,10,68,30,[62,2.5,13]],
    ['east_curing_cellar','Curing Cellar',68,44,86,88,[81,-3,68]]
  ].map(([id,name,x,z,X,Z,anchor])=>({id,name,min:[x,z],max:[X,Z],anchor}));
  const layout={slabs,walls,arches,rails,houses,props,crates,boxes,lamps,rainFaces,
    spawns,buyZones,goals,sites,hostages,rescueGoal,rescueZones,zones};
  placeStock(layout);
  return layout;
}

export function addCollision(physics,layout){
  // The outer terrace overlooks a sealed block of roofs, beyond play.
  // Keep the coping low enough for grenades and fire over Spice Alley.
  for(const [min,max] of [
    [[31.94,6.7,30],[32.42,11,42]],[[26,9.7,23.94],[32.42,12,24.06]],
    [[5.5,5.69,36],[6,11,56]],[[14,5.81,42],[32.4,11,42.58]],[[14,5.69,42],[14.4,11,56]],
    [[64.5,5.15,19.94],[88.1,8,20.06]],[[87.94,5.15,20],[88.06,8,36]],
    [[88,5.15,35.94],[92,8,36.06]]
  ])
    physics.addBox(min,max,{surface:'stone',tag:'medina-edge',noNav:true,playerOnly:true});
  addTerraceCollision(physics,layout,layout.arches,'medina-edge');
}
