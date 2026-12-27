// Southbound and northbound sets stop one metre apart along the platform.
// Door pairs register across both trains, preserving three transverse routes.
// All heights below are relative to the platform except the public callbacks.
const datum = -8.5;
const cars = [{ x:74, start:50 }, { x:78, start:51 }];
const doors = [54,61,68];
const deck = 3.3, flight = 8.5, land = 52.5;
const stairs = [66,86];
const columns = [[60,49],[60,60.2],[59.8,72.8],[69,64.4],[69,74.8],[89,48],[89,58],[89,69]];
const benches = [[56.83,47.5,1],[56.83,71.5,1],[91.17,52,-1],[91.17,61,-1],[91.17,72,-1]];

function bays(start) {
  const result=[];
  let z=start+.12;
  for(const end of [...doors.map(d=>d-1.1),start+21.88]) {
    result.push({z,end,mid:(end+z)/2,length:end-z});
    z=end+2.2;
  }
  return result;
}

export function platformLayout({box,ramp,crate}) {
  function solid(id,x,y,z,w,h,d,mat,surface='metal') {
    box(id,x-w/2,datum+y,z-d/2,x+w/2,datum+y+h,z+d/2,mat,surface);
  }
  for(const {x,start} of cars) {
    const id='train-'+x+'-';
    // The 36 cm chassis is a single step below the native 42 cm limit.
    solid(id+'floor',x,0,start+11,2.8,.36,22,'dark');
    solid(id+'roof',x,2.67,start+11,2.6,.17,22,'silver');
    for(const dir of [-1,1]) {
      solid(id+'cab-'+dir,x,.36,start+11+10.94*dir,2.8,2.31,.12,'silver');
      solid(id+'lintel-'+dir,x+1.36*dir,2.51,start+11,.08,.16,22,'silver');
      for(const [i,{z,end,mid,length}] of bays(start).entries()) {
        const key=id+dir+'-'+i, sx=x+dir*1.36;
        // Recessed windows. Shots pass through the 82 cm slot. A
        // crouched player cannot fit. The lower sheets take metal impacts.
        solid(key+'-sill',sx,.36,mid,.08,1.04,length,'silver');
        solid(key+'-head',sx,2.22,mid,.08,.29,length,'silver');
        for(const side of [-1,1]) {
          const edge=side===1?end-.29:z+.29;
          solid(key+'-reveal-'+side,sx,1.4,edge,.08,.82,.58,'silver');
        }
        solid(key+'-seat',x+dir*1.09,.36,mid,.46,.47,length-.74,null);
      }
    }
  }
  solid('overpass-deck',76,deck-.24,51,23,.24,3,'steel');
  solid('overpass-north',76,deck,49.55,23,1.08,.09,'glass','glass');
  solid('overpass-south',76,deck,52.45,17,1.08,.09,'glass','glass');
  for(const x of stairs) {
    const dir=x<76?-1:1;
    solid('overpass-post-'+x,x,0,50.4,.88,deck-.24,.88,'concrete','concrete');
    solid('overpass-return-'+x,x+1.45*dir,deck,51,.09,1.08,3,'glass','glass');
    ramp('overpass-flight-'+x,x-1.5,land,x+1.5,land+flight,datum+deck,datum,'steel','metal');
    // The sloping glass rail uses stepped collision segments, with the
    // continuous visual following the pitch of the actual stair stringer.
    for(const side of [-1,1])for(let i=0;i<12;i++) {
      const t=(i+.5)/12;
      solid('overpass-rail-'+x+'-'+side+'-'+i,x+1.45*side,deck*(1-t)-.14,
        land+flight*t,.09,1.22,flight/12,null,'glass');
    }
  }
  for(const [x,z] of columns)
    solid('platform-post-'+x+'-'+z,x,0,z,.92,7.5,.92,'tile','concrete');
  for(const [x,z,dir] of benches) {
    solid('platform-seat-'+z,x,0,z,.58,.47,3,null,'wood');
    solid('platform-back-'+z,x-.25*dir,.47,z,.08,.48,3,null,'wood');
  }
  for(const [x,z,w,h,d] of [
    [57.85,59.1,1.8,1.4,1.5],[58.1,60.55,1.3,1,1.35],[65,74.85,2,1.35,1.6],
    [82.75,76.25,1.5,1.5,1.5],[88.4,63.8,2.2,1.4,1.6],[68.5,46.6,1.7,1.7,1.7],
  ]) crate('platform-crate-'+x,x,datum,z,w,h,d);
}

// Use the collision panels themselves to place the steel and rubber glazing
// channels. Double-sided bands at eye height keep the edges visible in a rush.
function shelter(layout,detail) {
  for(const {id,min:[x,,z],max:[X,Y,Z]} of layout.boxes) {
    if(!id.startsWith('shelter-'))continue;
    const along=X-x>Z-z, length=along?X-x:Z-z, height=Y-datum;
    const member=(mat,offset,y,w,h,d)=>detail(mat,(x+X)/2+(along?offset:0),y,
      (z+Z)/2+(along?0:offset),along?w:d,h,along?d:w);
    member('trim',0,.175,length,.35,.183);
    member('silver',0,.38,length,.068,.18);
    member('dark',0,height-.043,length,.095,.196);
    member('blue',0,1.39,length,.19,.163);
    member('white',0,1.51,length,.031,.164);
    const count=Math.ceil(length/2.1);
    for(let j=0;j<=count;j++){
      const t=length*(j/count-.5);
      member('silver',t,height/2,.085,height,.201);
      member('dark',t,.202,.136,.405,.235);
      member('steel',t,.405,.128,.152,.222);
      member('dark',t,height-.111,.109,.147,.225);
      for(const y of [.405,height-.11])member('silver',t,y,.044,.044,.245);
      if(j<count)for(const offset of [-.21,0,.21])
        member('white',t+length/(2*count)+offset,1.39,.1,.056,.167);
    }
  }
}

export function platformArt({G,part,sign,world,kit,layout,fixture}) {
  const detail=(material,x,y,z,...args)=>part(material,x,datum+y,z,...args);
  const label=(text,x,y,z,...args)=>sign(text,x,datum+y,z,...args);
  for(const car of cars) {
    train(detail,label,car,world,kit);
    carriageMetal(world,kit,detail,car);
    roofPlant(world,kit,detail,car);
  }
  shelter(layout,detail);
  overpass(detail,label);
  track(detail,world,kit,warningPaver(G.THREE));
  furniture(detail,label);
  trainHall(detail,label,world,kit,fixture);
}

function carriageMetal(world,kit,part,{x,start}) {
  const mid=start+11;
  // Carry Nightshift's scuffed deck finish through the aisle and across all
  // three paired doorways. These inlays sit flush with the collision deck.
  world.box(kit.deck,x-1.31,datum+.36,start+.12,x+1.31,datum+.364,start+21.88,{shade:.41});
  for(const z of doors) {
    world.box(kit.deck,x-2,datum+.036,z-1.08,x+2,datum+.055,z+1.08,{shade:.75});
    for(const dir of [-1,1]) {
      part('yellow',x,.369,z+dir*1.042,2.59,.009,.045);
      part('yellow',x,.056,z+dir*1.042,4,.008,.078);
      part('trim',x,2.653,z+dir*1.062,2.567,.062,.045);
    }
  }
  // Broad, graded contact around the running gear and under both cabs.
  for(let i=0;i<4;i++) {
    const w=1.48+i*.066;
    world.box(kit.rubber,x-w,datum+.006,start-.12-i*.098,
      x+w,datum+.022-i*.004,start+22.12+i*.098,{shade:.15+i*.24});
  }
  for(const dir of [-1,1]) {
    const out=d=>x+dir*d;
    part('black',out(1.407),.145,mid,.039,.29,21.98);
    part('#565d5f',out(1.415),.294,mid,.047,.059,21.98);
    for(const bogie of [start+1.4,start+20.6]) {
      part('rubber',out(1.438),.231,bogie,.104,.17,2.394);
      part('#505458',out(1.494),.252,bogie,.033,.067,2.213);
      for(const sign of [-1,1]) {
        const z=bogie+sign*.83;
        for(const [mat,a,b,r] of [[kit.trim,1.419,1.529,.197],[kit.rubber,1.521,1.546,.156],
          [kit.deck,1.541,1.584,.096],[kit.trim,1.58,1.605,.05]])
          world.beam(mat,[out(a),datum+.208,z],[out(b),datum+.208,z],r,r,14);
        part('black',out(1.526),.213,bogie+sign*.421,.103,.205,.239);
        for(let i=0;i<4;i++)
          part('#626869',out(1.58),.15+i*.041,bogie+sign*.421,.034,.022,.266);
      }
    }
    // Riveted waist panels and roof-line vents share the steel plate UVs.
    for(const {mid:z,length} of bays(start)) {
      const px=out(1.406),a=z-length/2+.028,b=z+length/2-.028;
      for(const [lo,hi] of [[.71,.971],[2.26,2.613]])
        world.face(kit.deck,[[px,datum+lo,a],[px,datum+hi,a],[px,datum+hi,b],[px,datum+lo,b]],[dir,0,0],.83);
      for(const d of [-1,1]) {
        const joint=z+d*(length/2-.55);
        part('#515d65',out(1.412),1.504,joint,.015,2.24,.017);
        for(const y of [.764,2.546])part('trim',out(1.417),y,joint-d*.075,.022,.033,.033);
      }
      for(let i=0;i<3;i++)part('rubber',out(1.415),2.357+.057*i,z,.021,.026,1.04);
    }
    // Hang the straps over the benches, clear of all three door pairs.
    for(const {z,length} of bays(start)){
      const n=Math.round((length-.84)/1.1);
      for(let j=0;j<n;j++){
        const u=z+.42+(j+.5)*(length-.84)/n;
        part('dark',out(.853),2.416,u,.037,.201,.051);
        part('yellow',out(.855),2.292,u,.046,.038,.184);
        for(const d of [-1,1])part('yellow',out(.855),2.351,u+.054*d,.042,.147,.032,-d*.64);
      }
    }
    part('trim',out(.37),2.647,mid,.047,.046,21.76);
  }
}
// Paired fan packs sit in the corrugations between doors. Keep the first
// bay clear of the bridge and use a low-profile grille on the roof.
function roofPlant(world,kit,part,{x,start}) {
  for(const z of [start+6.9,start+13.9,start+19.5]) {
    part('rubber',x,2.864,z,1.88,.05,2.35);
    part('steel',x,2.89,z,1.79,.086,2.26);
    part('trim',x,2.936,z,1.58,.02,1.82);
    for(const s of [-1,1]) {
      const u=x+s*.402;
      part('white',x+s*.87,2.944,z,.057,.042,2.16);
      world.lathe(kit.steel,u,datum+2.946,z-.36,[[0,.384],[.044,.368],[.044,.313],[.014,.313]],20);
      world.lathe(kit.rubber,u,datum+2.951,z-.36,[[0,.311],[.011,.311]],20);
      for(let i=0;i<7;i++) {
        const a=i*Math.PI*2/7;
        part('silver',u+.169*Math.cos(a),2.97,z-.36+.169*Math.sin(a),.247,.016,.084,0,-a+.31);
      }
      world.lathe(kit.trim,u,datum+2.965,z-.36,[[0,.111],[.029,.083]],12);
      for(let j=0;j<6;j++)part('silver',u,2.961,z+.205+j*.111,.711,.052,.054,.37);
    }
  }
}

// One-piece moulded seat shells. The profile returns under the lip and
// up the back. The recessed join between seats catches a darker edge.
function seat(world,kit,x,side,z,pitch,priority) {
  const material=priority?kit.teal:kit.blue;
  const profile=[[.87,.777],[.86,.815],[.903,.846],[1.166,.82],[1.199,.856],
    [1.24,1.279],[1.273,1.322],[1.305,1.296],[1.303,.777]];
  const edge=s=>profile.map(([r,h])=>[x+side*r,datum+h,z+s*(pitch/2-.012)]);
  const a=edge(-1),b=edge(1);
  for(let i=1;i<profile.length;i++){
    const [u,v]=profile[i-1],[U,V]=profile[i];
    world.face(material,[a[i-1],a[i],b[i],b[i-1]],[side*(v-V),U-u,0],i===3?.79:1);
  }
  for(const [s,p] of [[-1,a],[1,b]]){
    const cap=indices=>world.face(material,indices.map(i=>p[i]),[0,0,s],.57);
    cap([0,1,2,3,8]);cap([8,3,4,5,6,7]);
  }
}

function train(part,sign,{x,start},world,kit) {
  const mid=start+11;
  const destination=x===74?'42  FRIMAS':'42  BASTION';
  const serial=x===74?'7412':'7816';
  // Form the roof shoulders around the narrower roof collider. The ridges
  // stop below the underside of the bridge even where the two overlap.
  for(let rib=-5;rib<=5;rib++)part('steel',x+rib*.217,2.851,mid,.036,.029,21.92);
  for(const side of [-1,1]) {
    const sx=d=>x+side*d;
    part('silver',sx(1.33),2.727,mid,.227,.151,22,0,0,-side*.79);
    part('dark',sx(1.4),2.645,mid,.033,.046,21.97);
    part('white',sx(.60),2.638,mid,.27,.072,21.76);
    part('#68767c',sx(.85),2.51,mid,.044,.044,21.45);
    part('blue',sx(1.421),2.598,mid,.044,.065,21.98);
    part('#eb8732',sx(1.424),2.551,mid,.027,.025,21.98);
    for(const z of doors){
      part('dark',sx(.292),2.657,z,.039,.062,1.68);
      part('black',sx(.17),2.651,z,.19,.052,1.52);
      for(let j=-6;j<=6;j++)part('#606f78',sx(.17),2.613,z+j*.111,.179,.049,.042,.36);
      part('dark',sx(1.303),2.58,z,.041,.148,1.499);
      sign('ATTENTION À LA MARCHE',sx(1.278),2.58,z,1.426,.115,-side*Math.PI/2,'#132537','#ffca69');
    }
    for(let j=0;j<7;j++) {
      const z=mid+(j-3)*3;
      part('light',sx(.6),2.592,z,.145,.028,2.78);
      part('silver',sx(.85),2.58,z,.045,.18,.045);
    }
    for(const {mid:z,length} of bays(start)) {
      const opening=length-1.16;
      // Blue enamel belt, curb strip and joined window rubbers.
      part('blue',sx(1.401),1.19,z,.024,.26,length);
      part('blue',sx(1.401),.996,z,.024,.043,length);
      part('#ec8835',sx(1.403),1.04,z,.019,.033,length);
      part('trim',sx(1.4),.535,z,.028,.35,length);
      part('trim',sx(1.32),.535,z,.028,.35,length);
      for(const y of [1.41,2.213])part('rubber',sx(1.36),y,z,.122,.076,opening+.11);
      for(const dir of [-1,1]){
        const edge=z+dir*opening/2;
        part('rubber',sx(1.36),1.81,edge,.122,.82,.06);
        for(const k of [-1,1])
          part('rubber',sx(1.36),1.81+k*.346,edge-dir*.055,.122,.148,.044,-dir*k*.78);
      }
      part('glass',sx(1.36),1.81,z,.013,.778,opening);
      part('steel',sx(1.36),2.096,z,.108,.036,opening);
      if(length>3)part('dark',sx(1.36),1.81,z,.118,.82,.086);
      // Longitudinal bench with individual cushions and end grab poles.
      const seats=Math.round((length-.74)/.537), pitch=(length-.74)/seats;
      part('steel',sx(1.13),.591,z,.342,.46,length-.78);
      part('silver',sx(1.095),.74,z,.47,.072,length-.74);
      for(let i=0;i<seats;i++) {
        const at=z+(i-(seats-1)/2)*pitch;
        seat(world,kit,x,side,at,pitch,i===0&&length>3);
      }
      for(const end of [-1,1]) {
        const at=z+end*(length/2-.426);
        world.beam(kit.yellow,[sx(.85),datum+.365,at],[sx(.85),datum+2.51,at],.026,.026,8);
        for(const y of [.42,1.054,2.451])part('steel',sx(.85),y,at,.061,.094,.062);
        part('silver',sx(1.05),1.053,at,.426,.043,.043);
      }
      part('dark',sx(.951),.52,z,.028,.201,length-.93);
      for(let j=0;j<3;j++)part('silver',sx(.929),.457+j*.058,z,.027,.023,length-1.03);
      if(length>3) {
        for(let row=0;row<4;row++)
          part('dark',sx(1.407),.783+row*.042,z,.016,.016,1.031);
        part('white',sx(1.31),2.383,z,.027,.281,3.47);
        part('blue',sx(1.287),2.386,z,.025,.041,3.18);
        for(let stop=-4;stop<=4;stop++)
          part(stop===0?'amber':'dark',sx(1.272),2.388,z+stop*.396,.018,.08,.08);
        const stops=['FRIMAS','MARCHÉ','LES FORGES','PORT','BASTION'];
        if((x===74)===(side>0))stops.reverse();
        sign(stops.join('          '),
          sx(1.268),2.471,z,3.302,.076,-side*Math.PI/2,'#c9d5db','#152639');
      }
    }
    for(const z of doors) {
      part('black',sx(1.365),2.549,z,.14,.072,2.32);
      part('light',sx(1.451),2.582,z,.015,.034,1.85);
      part('yellow',sx(1.334),.372,z,.123,.024,2.2);
      for(let j=0;j<3;j++)part('steel',sx(1.183-j*.082),.366,z,.045,.012,2.2);
      for(const dir of [-1,1]) {
        const edge=z+dir*1.1;
        part('rubber',sx(1.357),1.445,edge,.118,2.17,.052);
        part('#84949e',sx(1.423),1.445,edge+dir*.265,.048,2.17,.466);
        part('dark',sx(1.449),1.796,edge+dir*.265,.018,.956,.302);
        part('#3d555f',sx(1.46),1.796,edge+dir*.265,.017,.877,.241);
        part('blue',sx(1.45),1.19,edge+dir*.265,.024,.26,.45);
        part('trim',sx(1.45),.535,edge+dir*.265,.024,.35,.45);
        part('black',sx(1.47),.988,edge+dir*.182,.061,.236,.047);
        for(const h of [.862,1.113]){
          part('dark',sx(1.475),h,edge+dir*.182,.041,.044,.091);
          part('silver',sx(1.499),h,edge+dir*.182,.019,.023,.031);
        }
        part('silver',sx(1.456),.741,edge+dir*.277,.027,.08,.21);
        part('black',sx(1.475),.742,edge+dir*.277,.017,.034,.145);
        part('yellow',sx(1.447),1.467,edge+dir*.068,.019,2.089,.039);
        part('cyan',sx(1.452),2.4,edge+dir*.269,.021,.035,.21);
        part('black',sx(1.41),.187,edge+dir*.266,.022,.08,.435);
      }
      if(z===61)sign('42',sx(1.426),1.188,z+1.97,.33,.243,side*Math.PI/2,'#155596');
    }
    // Cab ends share the same tooling. The sign, lights and wipers follow
    // the direction of travel, with red tail markers at the trailing end.
    const nose=d=>mid+side*(11+d);
    const leading=(x===74)===(side>0);
    part('rubber',x,.164,nose(.043),2.786,.33,.102);
    part('#374046',x,.194,nose(.105),2.542,.146,.068);
    part('blue',x,1.19,nose(.012),2.8,.26,.024);
    part('trim',x,.535,nose(.012),2.8,.35,.024);
    part('rubber',x,1.704,nose(.034),2.452,1.712,.062);
    part('black',x,1.749,nose(.073),2.31,1.563,.043);
    part('steel',x,2.65,nose(.064),2.544,.082,.157);
    part('steel',x,.413,nose(.083),2.679,.133,.186);
    part('black',x,.248,nose(.132),.522,.214,.284);
    part('steel',x,.246,nose(.284),.276,.136,.117);
    part('rubber',x,.245,nose(.344),.394,.199,.045);
    part('steel',x,.246,nose(.377),.277,.151,.058);
    part('black',x,.246,nose(.406),.171,.087,.017);
    part('blue',x,1.061,nose(.117),2.39,.241,.061);
    part('#f59638',x,.924,nose(.124),2.39,.031,.042);
    part('silver',x,1.201,nose(.135),2.39,.033,.039);
    part('dark',x,.693,nose(.096),1.164,.277,.044);
    for(let j=-2;j<=2;j++)part('#657484',x,.699+j*.044,nose(.128),1.09,.018,.031);
    sign(serial,x,1.063,nose(.151),.508,.182,side>0?0:Math.PI,'#155596');
    sign(destination,x,2.378,nose(.108),1.734,.267,side>0?0:Math.PI,'#111c22','#ffc466');
    // The locked end partition and intercom face down the passenger aisle.
    part('trim',x,.535,nose(-.126),2.64,.35,.022);
    part('steel',x,1.476,nose(-.14),1.396,2.227,.084);
    part('white',x,1.455,nose(-.189),1.234,2.163,.025);
    part('trim',x,.535,nose(-.21),1.238,.35,.029);
    part('black',x,1.874,nose(-.208),.908,.903,.032);
    part('#233644',x,1.875,nose(-.229),.832,.813,.016);
    part('silver',x+.496*side,1.275,nose(-.237),.064,.32,.052);
    part('red',x-.916*side,1.72,nose(-.181),.256,.458,.139);
    part('white',x-.916*side,1.616,nose(-.263),.088,.088,.031);
    for(let j=0;j<4;j++)part('black',x-.916*side,1.762+j*.031,nose(-.256),.155,.012,.018);
    sign(destination,x,2.433,nose(-.218),1.144,.175,side>0?Math.PI:0,'#111c22','#ffc466');
    for(const dir of [-1,1]) {
      const cx=x+dir*.566;
      part('steel',cx,1.756,nose(.098),1.082,1.036,.067);
      part('#0c1822',cx,1.756,nose(.134),1.008,.973,.048);
      part('#172b39',cx,1.824,nose(.161),.953,.721,.016);
      part('#263e4d',cx,1.909,nose(.174),.113,.497,.016,0,0,-.527);
      part('#334959',cx+.123,1.909,nose(.174),.038,.497,.016,0,0,-.527);
      part('black',cx,2.134,nose(.182),.946,.061,.021);
      part('black',cx,1.304,nose(.176),.88,.056,.031);
      part('black',cx,1.509,nose(.195),.748,.034,.027,0,0,dir*.51);
      part('blue',x+dir*1.253,1.515,nose(.027),.225,1.992,.119,0,dir*side*.59);
      part('blue',x+dir*1.407,1.51,nose(-.203),.04,2.058,.411);
      part('silver',x+dir*1.142,1.747,nose(.134),.047,1.072,.031);
      part('black',cx-dir*.326,1.313,nose(.222),.133,.061,.034);
      part('silver',cx-dir*.185,1.407,nose(.219),.321,.021,.023,0,0,dir*.57);
      for(const h of [1.281,2.205])part('silver',cx+dir*.513,h,nose(.174),.035,.035,.033);
      part('dark',x+dir*.9,.767,nose(.048),.504,.275,.111);
      for(const u of [.79,1.011]){
        const point=d=>[x+dir*u,datum+.755,nose(d)];
        world.beam(kit.silver,point(.099),point(.157),.107,.107,14);
        world.beam(kit.rubber,point(.154),point(.169),.09,.09,14);
        world.beam(leading?kit.light:kit.red,point(.169),point(.182),.077,.077,14);
      }
      for(let j=0;j<3;j++)
        part('white',x+dir*(.476+.107*j),1.061,nose(.158),.054,.188,.019,0,0,-dir*.53);
      part('trim',x+dir*.427,.255,nose(.167),.075,.23,.092);
      part('red',x+dir*.427,.337,nose(.227),.099,.066,.073);
      part('amber',x+dir*1.091,.409,nose(.189),.198,.041,.026);
      part('amber',x+dir*1.051,2.381,nose(.114),.083,.085,.05);
    }
  }
}
function overpass(part,sign) {
  const pitch=Math.atan2(deck,flight), run=Math.hypot(deck,flight);
  for(const dir of [-1,1]) {
    const z=51+dir*1.45,w=dir===1?17:23;
    part('trim',76,deck+.175,z,w,.35,.122);
    part('silver',76,deck+.353,z,w,.032,.128);
    part('steel',76,deck+1.062,z,w,.096,.133);
    part('silver',76,deck+1.111,z,w,.035,.139);
    part('dark',76,deck-.133,z,w,.269,.179);
    part('#e78039',76,deck+1.048,z,w,.044,.142);
    part('light',76,deck+.312,z-dir*.064,w-.14,.029,.012);
    part('blue',76,deck+.006,z-dir*.329,w-.09,.014,.086);
    for(let i=0;i<=w;i++){
      const u=76-w/2+i;
      part('silver',u,deck+.559,z,.058,1.071,.117);
      part('steel',u,deck+.221,z,.115,.414,.158);
      part('dark',u,deck+.914,z,.078,.094,.141);
      part('white',u,deck+.914,z-dir*.077,.044,.048,.022);
    }
    for(const x of stairs) {
      // t is measured down the flight. The landing and sloping rails meet
      // at the same datum as their collision boxes, independent of incline.
      const edge=x+dir*1.45;
      for(const [mat,y,h,thickness] of [
        ['steel',-.018,.256,.161],['trim',.175,.35,.136],['glass',.704,.682,.082],
        ['silver',.356,.049,.129],['dark',1.06,.089,.142],['silver',1.11,.038,.145],
      ])part(mat,edge,deck/2+y,land+flight/2,thickness,h*Math.cos(pitch),run,pitch);
      for(let j=0;j<=8;j++) {
        const t=j/8;
        part('silver',edge,deck*(1-t)+.508,land+flight*t,.133,1.125,.07);
        part('steel',edge,deck*(1-t)+.216,land+flight*t,.172,.291,.122);
        part('light',edge-dir*.089,deck*(1-t)+.237,land+flight*t,.017,.042,.09);
      }
      const outer=x+(x===66?-1:1)*1.45;
      part('steel',outer,deck+.551,51+dir*.5,.122,1.048,.066);
    }
  }
  for(const x of stairs) {
    const edge=x+(x===66?-1:1)*1.45;
    part('trim',edge,deck+.175,51,.123,.35,3);
    part('silver',edge,deck+.353,51,.128,.033,3);
    part('silver',edge,deck+1.084,51,.133,.089,3);
    part('trim',x,.175,50.4,.96,.35,.96);
    part('steel',x,deck-.433,50.4,1.28,.386,1.29);
    part('blue',x,2.383,50.4,.94,.328,.94);
    for(const s of [-1,1]){
      part('steel',x+s*.399,1.294,50.4,.073,1.872,.908);
      part('amber',x,2.371,50.4+s*.478,.486,.053,.022);
    }
    part('yellow',x,.009,61.18,2.78,.018,.24);
    part('yellow',x,deck+.009,52.3,2.78,.018,.24);
    part('light',x,deck-.323,51.689,2.021,.07,.183);
    // Stair identification visible from the approach and across the hall.
    part('dark',x,deck+2.989,50,3.811,.579,.208);
    for(const side of [-1,1])part('steel',x+side*1.6,deck+3.743,50,.043,.914,.056);
    sign(x===66?'①   FRIMAS':'②   BASTION',x,deck+2.981,50.11,3.65,.47);
  }
  // The 17 m centre span is a box girder. Only flank supports extend into
  // the platform; preserve the clearance over the corrugated train roofs.
  for(let i=-4;i<=4;i++)part('dark',76+i*2,deck-.259,51,.124,.063,2.823);
  for(const x of [70,82])part('light',x,deck-.317,51,.218,.089,2.126);
  part('blue',76,deck+.259,52.527,10,.878,.093);
  part('dark',76,deck+.259,52.578,9.82,.744,.022);
  sign('←   ①   FRIMAS       42       BASTION   ②   →',76,deck+.264,52.599,9.52,.612);
}

// Laminated, orange-edged steel ribs spring from both side walls. The first
// rib sits between the east stair enclosure and the bridge.
function trainHall(part,sign,world,kit,fixture) {
  const copper='#e47b36',enamel='#265376';
  for(const z of [49.16,57.62,69.56,76.42]){
    part(enamel,74,6.61,z,31,.462,.312);
    part('steel',74,6.857,z,31,.1,.561);
    part(copper,74,6.346,z,31,.119,.545);
    for(let i=0;i<=16;i++){
      const x=59+i*1.875;
      part('dark',x,6.605,z,.093,.399,.438);
      if(i<16)part('amber',x+.936,6.277,z,1.711,.028,.075);
    }
    for(const side of [-1,1]){
      const ax=74+15.5*side;
      // A curved haunch returns the flange to a bearing at the wall.
      for(let i=0;i<9;i++){
        const step=Math.PI/18,a=step*(i+.5);
        const arc=(m,r,h,w)=>part(m,ax+side*r*Math.sin(a),4.43+r*Math.cos(a),z,
          2*(r+h/2)*Math.tan(step/2)+.002,h,w,0,0,-side*a);
        arc(enamel,2.18,.462,.312);
        arc('steel',2.427,.10,.561);
        arc(copper,1.916,.119,.545);
        arc('amber',1.847,.028,.075);
      }
      part('steel',74+side*17.686,4.359,z,.618,.155,.723);
      part(enamel,74+side*17.801,4.033,z,.349,.526,.667);
      part('amber',74+side*17.616,4.051,z,.046,.273,.35);
      fixture(74+side*17.5,datum+4,z,0xff994f,.29);
    }
  }
  // Cable trays with bolted saddles and a pair of district heating mains.
  for(const x of [61.7,72.5,79.5,86.4]){
    part('trim',x,7.241,61,.968,.075,33.98);
    for(const s of [-1,1]){
      const u=x+s*.196;
      world.beam(s<0?kit.steel:kit.silver,[u,datum+7.068,44],[u,datum+7.068,78],.142,.142,10);
      for(const z of [46.38,52.09,62.27,71.71,75.26])
        world.beam(kit.dark,[u,datum+7.068,z-.067],[u,datum+7.068,z+.067],.174,.174,10);
    }
    for(let i=0;i<10;i++){
      const z=45.3+i*3.47;
      part('dark',x,6.894,z,.931,.052,.091);
      for(const s of [-1,1])part('steel',x+s*.413,7.171,z,.041,.63,.081);
    }
  }
  // Enamel cassettes and vertical lighting set a rhythm across the piers.
  for(const [x,z] of columns){
    part('dark',x,2.778,z,.988,.087,.988);
    part(copper,x,2.272,z,.984,.061,.984);
    for(const s of [-1,1]){
      part(enamel,x+s*.484,4.763,z,.039,3.867,.578);
      part('amber',x+s*.508,4.748,z,.018,3.677,.072);
      for(const t of [-1,1]){
        part('silver',x+s*.512,4.761,z+t*.289,.069,3.892,.037);
        part('dark',x+s*.402,4.78,z+t*.471,.064,3.93,.084);
        part(copper,x+s*.398,6.319,z+t*.547,.205,.114,.178);
      }
    }
  }
  // Each end wall is legible from the other side of the overpass. Both
  // clocks read the actual fixed local hour selected for the level.
  for(const side of [-1,1]){
    const z=r=>61+side*(17-r);
    const y=5.025,point=r=>[76,datum+y,z(r)];
    part('dark',76,y,z(.095),8.96,1.739,.17);
    for(const s of [-1,1]){
      const x=76+s*2.74;
      part(enamel,x,y,z(.182),3.333,1.593,.072);
      for(const t of [-1,1])part(copper,x,y+t*.651,z(.23),3.217,.095,.054);
      sign(s===side?'LES FORGES':'LIGNE 42',x,y,z(.228),3.097,.871,side>0?Math.PI:0);
      fixture(x,datum+y,z(.368),0xffbb71,.42);
    }
    world.beam(kit.steel,point(.174),point(.303),1.028,1.028,48);
    world.beam(kit.black,point(.298),point(.337),.937,.937,48);
    world.beam(kit.light,point(.331),point(.366),.878,.878,48);
    const radial=(angle,r,width,length,offset,m)=>part(m,76+r*Math.sin(angle),y+r*Math.cos(angle),
      z(offset),width,length,.034,0,0,-angle);
    for(let i=0;i<12;i++)radial(i*Math.PI/6,.718,.058,.169,.394,'dark');
    radial(0,.243,.061,.767,.429,'black');
    radial(-side*(globalThis.CZDesertDaylight?.hour??19)*Math.PI/6,.174,.098,.566,.461,'black');
    world.beam(kit.red,point(.46),point(.511),.083,.083,12);
  }
}

// The edge strip is 45 cm wide. Bake the bevel and wear together so the
// domes still catch grazing light without thousands of individual meshes.
function warningPaver(T) {
  const w=192,h=512,albedo=new Uint8Array(4*w*h),normal=new Uint8Array(4*w*h);
  let seed=42;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4,u=(i+.5)*.45/w,v=(j+.5)*1.2/h;
    const x=u%.05-.025,z=v%.05-.025,d=Math.hypot(x,z);
    const bevel=Math.max(0,1-Math.abs(d-.012)/.005);
    const slope=bevel*.78,scale=127/Math.sqrt(1+slope*slope);
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const grain=seed/4294967296-.5;
    const wear=Math.min(1,Math.max(0,(.015-d)*160));
    const joint=Math.min(v,1.2-v)<.004;
    const value=(joint?.42:.88)+.085*wear-.14*bevel+grain*.129;
    albedo[k]=Math.min(255,255*value);albedo[k+1]=182*value;albedo[k+2]=25+wear*43;albedo[k+3]=255;
    normal[k]=128+scale*slope*x/d;normal[k+1]=128+scale*slope*z/d;
    normal[k+2]=128+scale;normal[k+3]=255;
  }
  function map(data){
    const t=new T.DataTexture(data,w,h);
    if(data===albedo)t.colorSpace=T.SRGBColorSpace;
    t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=8;
    t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    return t;
  }
  return new T.MeshStandardMaterial({name:'line42-warning',map:map(albedo),normalMap:map(normal),roughness:.55});
}

function track(part,world,kit,warning) {
  // Embedded maintenance crossings let the two carriage aisles share a
  // transverse path without requiring a jump or an invisible bridging slab.
  world.box(kit.deck,72,datum,44,80,datum+.006,78,{shade:.185});
  for(const {x,start} of cars) {
    for(let i=0;i<49;i++) {
      const z=44.2+i*.7;
      // A stopped set covers the entire sleeper and its rail fastenings.
      if(z>start+.11 && z<start+21.89)continue;
      part('#292523',x,.012,z,3.1,.012,.213);
      for(const dir of [-1,1]){
        part('#514b44',x+dir*.781,.022,z,.277,.012,.131);
        for(const side of [-1,1]){
          const u=x+dir*.781+side*.105;
          part('trim',u,.034,z,.052,.018,.103);
          part('silver',u,.046,z,.032,.017,.038);
        }
      }
    }
    for(const dir of [-1,1]){
      part('black',x+dir*.781,.027,61,.149,.018,34);
      part('#716860',x+dir*.781,.04,61,.089,.018,34);
      const z=dir===1?77.96:44.04;
      // Arched shutters at the end of each bore. The portal lip projects
      // out from the backing wall. These are visibly closed track ends.
      part('black',x,1,z,3.48,2,.065);
      for(let j=0;j<21;j++) {
        const r=1.739,joint=j*Math.PI/20;
        const dx=(j-10)*.164,dy=Math.sqrt(r*r-dx*dx);
        part('black',x+dx,1.999+dy/2,z,.1644,dy,.065);
        part(j%2?'concrete':'steel',x+1.839*Math.cos(joint),2+1.839*Math.sin(joint),
          z-dir*.045,.264,.286,.178,0,0,joint);
      }
      for(let k=0;k<20;k++) {
        const y=.095+k*.155;
        const half=Math.sqrt(1.71**2-Math.max(0,y-2)**2);
        part('dark',x,y,z-dir*.06,2*half,.046,.053);
      }
      for(const side of [-1,1]){
        part('concrete',x+side*1.838,1,z-dir*.045,.265,2,.172);
        part('trim',x+side*1.838,.175,z-dir*.045,.296,.35,.196);
        part('steel',x+side*1.39,1.267,z-dir*.104,.065,2.534,.072);
        part('red',x+side*1.39,2.521,z-dir*.148,.09,.117,.043);
      }
      part('dark',x,2.16,z-dir*.114,3.39,.116,.192);
      for(let i=-4;i<=4;i++)
        part('yellow',x+i*.355,2.162,z-dir*.217,.104,.144,.024,0,0,.45);
    }
  }
  for(const edge of [71.65,80.35]) {
    part('yellow',edge,.009,61,.45,.018,34);
    const uv=[[0,0],[1,0],[1,34/1.2],[0,34/1.2]];
    world.face(warning,uv.map(([u,v])=>[edge+(u-.5)*.45,datum+.021,44+v*1.2]),[0,1,0],1,uv);
    for(const strip of [-1,1]) {
      part('dark',edge+.239*strip,.013,61,.028,.024,34);
    }
  }
}

function furniture(part,sign) {
  for(const [x,z] of columns) {
    part('trim',x,.175,z,.972,.35,.972);
    part('silver',x,.357,z,.977,.038,.977);
    part('blue',x,2.522,z,.968,.414,.968);
    part('steel',x,6.978,z,1.308,.474,1.308);
    part('concrete',x,7.353,z,1.924,.292,1.924);
    for(const side of [-1,1]) {
      part('silver',x+side*.456,3.543,z,.031,6.373,.955);
      part('dark',x,2.181,z+side*.469,.315,.114,.047);
      part('light',x,2.183,z+side*.498,.253,.062,.034);
      sign('42',x,2.52,z+side*.489,.706,.376,side>0?0:Math.PI,'#155596');
    }
  }
  for(const [x,z,dir] of benches) {
    for(let j=0;j<5;j++)
      part('wood',x+dir*(.22-.112*j),.448,z,.099,.065,3);
    for(let j=0;j<3;j++)
      part('wood',x-dir*(.221+.025*j),.619+.142*j,z,.066,.12,3,0,0,dir*.134);
    for(const side of [-1,1]) {
      part('steel',x,.226,z+side*1.209,.175,.438,.09);
      part('steel',x,.056,z+side*1.209,.59,.1,.137);
      part('dark',x-dir*.293,.601,z+side*1.209,.068,.688,.072);
      part('steel',x,.391,z+side*1.209,.586,.073,.09);
      part('dark',x,.669,z+side*1.4,.48,.061,.067);
      part('dark',x+dir*.189,.585,z+side*1.4,.078,.221,.067);
    }
    part('dark',x-.768*dir,1.954,z,.084,.739,4.484);
    sign('LIGNE 42',x-.719*dir,1.962,z,4.3,.613,dir*Math.PI/2);
  }
}
