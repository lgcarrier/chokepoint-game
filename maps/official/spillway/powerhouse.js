import {hallGlass,hallOrnament} from './powerhouse-finish.js';

// The generating hall spans six crane bays. The existing trusses and the
// collision ceiling meet a wired safety screen at +12. Above it the concrete
// arch is continuous, including the portion above the two end fanlights.
const centre=82, halfSpan=15, bay=28/6, segments=30;
const arch=x=>-12.5+Math.sqrt(29*29-(x-centre)**2);
const crown=(x,z)=>[x,arch(x),z];
const north=33.06,south=62.94;

export function powerhouseCover() {
  return Array.from({length:segments},(_,i)=>{
    const x=centre-halfSpan+i;
    return [crown(x,north),crown(x,south),crown(x+1,south),crown(x+1,north)];
  });
}

function vault(T,k,{box,beam,face},stone) {
  const down=[0,-1,0],up=[0,1,0];
  // Extruded curved bands share endpoints even at the steep springings.
  function band(mat,z,Z,lo,hi,shade=1) {
    for(let x=67;x<97;x++){
      const p=(u,v,h)=>[u,arch(u)+h,v];
      const a=p(x,z,hi),b=p(x+1,z,hi),c=p(x+1,Z,hi),d=p(x,Z,hi);
      const A=p(x,z,lo),B=p(x+1,z,lo),C=p(x+1,Z,lo),D=p(x,Z,lo);
      face(mat,[a,b,c,d],up,shade);
      face(mat,[A,B,C,D],down,shade*.83);
      face(mat,[a,b,B,A],[0,0,-1],shade);
      face(mat,[d,c,C,D],[0,0,1],shade);
      if(x===67)face(mat,[a,d,D,A],[-1,0,0],shade);
      if(x===96)face(mat,[b,c,C,B],[1,0,0],shade);
    }
  }
  // Rolled zinc skin over the pale shuttered vault. Narrow ribs follow
  // the fall of the roof to side collection troughs.
  band(k.wall,north,south,-.32,0,1.08);
  for(const p of powerhouseCover()) {
    face(k.steel,p.map(([x,y,z])=>[x,y+.012,z]),up,1.22);
    const [x,y]=p[0];
    if(x>67)box(k.steel,x-.026,y-.021,north,x+.026,y+.047,south,{shade:.78});
  }
  // A folded ridge cap sheds rain over each standing seam.
  for(const s of [-1,1]) {
    const x=82+s*.39;
    face(k.steel,[[82,16.68,north],[82,16.68,south],[x,16.52,south],[x,16.52,north]],up);
  }
  for(let i=0;i<=6;i++) {
    const z=34+bay*i;
    band(k.steel,z-.075,z+.075,.004,.125);
    if(!i||i===6)continue;
    band(k.dark,z-.14,z+.14,-.6,-.31);
    for(let x=70;x<=94;x+=2) {
      const h=arch(x)-.54;
      beam(k.steel,[x,11.92,z],[x,h,z],.068);
      if(x<94)beam(k.steel,[x,12,z],[x+2,arch(x+2)-.57,z],.048);
      box(k.dark,x-.18,11.83,z-.14,x+.18,12.23,z+.14);
    }
  }
  // Daylight can be seen through a lightly tinted wired-glass ceiling.
  // The collision plane stops shots and grenades at the glass.
  const glass=new T.MeshBasicMaterial({name:'spillway-wired-glass',
    color:0x9aaea9,transparent:true,opacity:.115,depthWrite:false});
  face(glass,[[68,12.014,34],[96,12.014,34],[96,12.014,62],[68,12.014,62]],down);
  for(let x=68;x<=96;x+=2) {
    box(k.steel,x-.046,11.955,34,x+.046,12.052,62);
    if(x>68&&x<96)box(k.dark,x-.048,arch(x)-.42,33.8,x+.048,arch(x)-.26,62.2);
  }
  for(let j=0;j<6;j++) {
    const z=34+bay*(j+.5);
    box(k.steel,68,11.965,z-.035,96,12.026,z+.035);
  }
  // Seat the diagonal braces coming off the two end clerestories.
  for(const z of [35.48,60.52])box(k.steel,68,11.82,z-.09,96,11.98,z+.09);
  // Each pendant has two wire hangers. Tie the existing stems to cross rails.
  for(const z of [38,48,57])box(k.steel,68,11.91,z-.05,96,12,z+.05);
  for(const x of [67,97]) {
    const s=x<82?-1:1;
    box(stone,x-.23,11.56,32.95,x+.23,12.35,63.05);
    box(k.dark,x-.27,12.33,32.9,x+.27,12.45,63.1);
    box(k.trim,x-.26,11.5,33,x+.26,11.62,63);
    box(stone,x-.59*s-.52,11.76,33.38,x-.59*s+.52,12.44,62.62);
    for(const z of [34,43.3,57.3,62]) {
      const p=x+s*.23, drain=x+s*.16;
      beam(k.steel,[p,11.63,z],[p,10.7,z],.12,.12,8);
      beam(k.steel,[p,10.7,z],[drain,10.3,z],.12,.12,8);
      beam(k.steel,[drain,10.3,z],[drain,-1.35,z],.099,.099,8);
      for(let h=1;h<=10;h+=2.25) {
        box(k.dark,drain-.13,h,z-.132,drain+.13,h+.097,z+.132);
        box(k.steel,Math.min(drain,x-s*.57),h,z-.044,Math.max(drain,x-s*.57),h+.097,z+.044);
      }
    }
  }
  for(const s of [-1,1]) {
    const z=48+14.45*s;
    const depth=(x,y,d)=>[x,y,z+d*s];
    // Twin-sided arched head wall and a fanlight with radial mullions.
    for(let x=67;x<97;x++) {
      for(const [dir,d] of [[s,0],[-s,-.45]]) {
        face(stone,[depth(x,11.85,d),depth(x+1,11.85,d),
          depth(x+1,arch(x+1)-.26,d),depth(x,arch(x)-.26,d)],[0,0,dir],.91);
      }
    }
    const front=z+.55*s;
    band(stone,front-.32,front+.32,-.72,.21,1.07);
    band(k.trim,front-.36,front+.36,.19,.31);
    for(const [dir,d] of [[s,.04],[-s,-.49]]) {
      const at=(t,r)=>depth(82+10.5*Math.cos(t)*r,12.43+2.4*Math.sin(t)*r,d);
      const base=at(0,0);
      for(let i=0;i<24;i++) {
        const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
        face(k.glass,[base,at(a,1),at(b,1)],[0,0,dir],.88+.2*Math.sin(i*.71));
        for(const r of [1,.5])beam(k.dark,at(a,r),at(b,r),r===1?.093:.04);
        if(i%2===0)beam(k.steel,base,at(a,1),.046);
      }
      beam(k.dark,at(0,1),at(Math.PI,1),.092);
    }
    box(stone,67.05,11.78,Math.min(z,front)-.09,96.95,12.25,Math.max(z,front)+.09);
  }
}

// West wall. Horizontal trim and jamb returns break at the same slot as
// the collision brush, so the lower gallery and the bridge stay open.
function west(k,{box,beam},stone) {
  for(let i=0;i<=6;i++) {
    const z=34+bay*i;
    const foot=i===3?9:i===4?3.7:-13.8;
    // At the bridge return keep the projection within the capsule radius.
    const edge=i===4?67.32:66.99;
    box(stone,edge,foot,z-.24,67.59,11.84,z+.24);
    box(k.trim,edge-.06,foot,z-.29,67.59,foot+.32,z+.29);
    box(stone,66.84,11.08,z-.38,67.55,11.7,z+.38);
  }
  for(const [z,Z,y,h] of [[45,50,4,7.6],[51,54,0,3.4]]) {
    for(const u of [z-.17,Z+.17]) {
      box(k.dark,67.32,y,u-.14,67.61,h,u+.14);
      box(k.hazard,67.29,y+.22,u-.14,67.35,y+1.47,u+.14);
    }
    box(k.dark,66.51,h,z-.45,67.61,h+.2,Z+.45);
    box(k.lamp,66.72,h-.033,z+.53,66.89,h,Z-.53);
    for(const u of [z-.23,Z+.23])beam(k.steel,[66.62,h,u],[67.53,h-.8,u],.051);
  }
  // Paired air intakes above the lower door. The drip sill and rain hood
  // project less than the collision radius into the upper approach.
  for(const z of [50.94,53.17]) {
    box(k.trim,67.4,5.15,z,67.57,7.4,z+1.67);
    box(k.dark,67.37,5.23,z+.09,67.41,7.31,z+1.58);
    for(let i=0;i<13;i++){
      const h=5.28+i*.154;
      beam(k.steel,[67.34,h,z+.12],[67.34,h,z+1.55],.062,.036);
    }
    box(stone,67.27,7.4,z-.08,67.58,7.52,z+1.75);
    box(k.steel,67.3,5.13,z-.04,67.56,5.19,z+1.71);
  }
  // Auxiliary switchgear bay on the blind face between the dam stairs
  // and the hall. Its roof stops below the existing clerestory sill.
  box(stone,63.86,-14,34.3,67.56,8.06,43.81,{shade:.91});
  box(k.trim,63.63,3.55,34.09,67.61,3.97,44.02);
  box(k.wall,63.54,8,34.02,67.61,8.32,44.09);
  box(k.dark,63.49,8.32,34,67.6,8.41,44.15);
  for(const z of [35.12,39.12]) {
    box(k.dark,63.79,4.51,z,63.87,7.45,z+3.18);
    for(let j=0;j<14;j++)box(k.steel,63.69,4.6+j*.193,z+.09,63.8,4.69+j*.193,z+3.09);
  }
  box(k.dark,64.37,4.01,43.8,66.66,7.31,43.9);
  for(let i=0;i<16;i++)box(k.teal,64.51,4.13+i*.18,43.89,66.52,4.29+i*.18,43.97);
  box(k.wall,63.7,3.82,43.81,67.53,4,45.08);
  for(const x of [64,67])beam(k.steel,[x,2.52,43.81],[x,3.88,44.93],.072);
  for(const x of [64.22,66.98])beam(k.dark,[x,4,44.9],[x,5.1,44.9],.042);
  for(const y of [4.6,5.08])beam(k.steel,[64.2,y,44.9],[67,y,44.9],.037);
  box(k.dark,64.44,8.4,36.32,65.96,9.17,38.45);
  for(let i=0;i<6;i++)box(k.steel,64.41,8.47+i*.106,36.34,64.47,8.5+i*.106,38.43);
}

function riverFront(k,{box,beam,face},stone,opal) {
  // The apron projects farther at tailwater level. Each pier has a wide
  // battered foot, a stringcourse and a cap taking the barrel thrust.
  box(stone,67.26,-13.9,61.98,96.82,-.28,62.9,{shade:.67});
  box(k.trim,67.02,-.51,61.96,97.02,.07,63.32);
  box(stone,66.98,.04,62.32,97,.45,63.15);
  for(let i=0;i<=6;i++) {
    const x=68+bay*i, a=x-.46,b=x+.46;
    const v=(u,y,z)=>[u,y,z];
    const A=v(a,-.38,63.33),B=v(b,-.38,63.33),
      C=v(b+.27,-13.85,65.15),D=v(a-.27,-13.85,65.15);
    face(stone,[A,B,C,D],[0,0,1],.72);
    for(const [p,q,s] of [[A,D,-1],[B,C,1]])
      face(stone,[p,q,[q[0],q[1],62],[p[0],p[1],62]],[s,0,0],.6);
    box(stone,a,.18,62.36,b,11.61,63.1);
    box(k.trim,a-.08,.1,62.33,b+.08,1.04,63.18);
    box(stone,a-.13,10.94,62.32,b+.13,11.95,63.22);
    box(k.trim,a+.27,1.61,63.1,b-.27,7.61,63.15);
    if(i===6)break;
    const l=x+.55,r=x+bay-.55;
    // Deep lintels, real projecting frames and individual glass panes.
    box(k.dark,l,1.11,62.45,r,7.25,62.56);
    for(let j=0;j<5;j++)for(let h=0;h<6;h++){
      const u=l+j*(r-l)/5,y=1.28+h*.96;
      face(opal,[[u+.04,y,62.58],[u+(r-l)/5-.04,y,62.58],
        [u+(r-l)/5-.04,y+.88,62.58],[u+.04,y+.88,62.58]],[0,0,1],
        1,[[5*i+j,h],[5*i+j+1,h],[5*i+j+1,h+1],[5*i+j,h+1]]);
    }
    for(let j=0;j<=5;j++){
      const u=l+j*(r-l)/5;
      box(k.steel,u-.032,1.13,62.56,u+.032,7.19,62.69);
    }
    for(const y of [1.19,4.12,7.07])box(k.steel,l,y,62.55,r,y+.07,62.73);
    box(stone,l-.08,.93,62.42,r+.08,1.17,62.99);
    box(k.trim,l-.09,7.16,62.43,r+.09,7.4,63.08);
    box(stone,l-.07,8.39,62.44,r+.07,8.62,62.91);
    // Recessed service vents on the downstream foundation.
    box(k.dark,l,-7.38,62.89,r,-2.27,62.95);
    for(let j=0;j<11;j++)box(k.steel,l+.06,-7.12+j*.43,62.94,r-.06,-6.98+j*.43,63.09,{shade:.47});
    box(k.trim,l-.11,-7.73,62.88,r+.11,-7.4,63.51);
  }
  box(k.grate,67.35,-1.47,62.91,96.9,-1.24,65.11);
  for(let i=0;i<=12;i++){
    const x=68+bay*i/2;
    beam(k.dark,[x,-1.3,64.99],[x,-.16,64.99],.046);
    beam(k.dark,[x,-2.37,63.01],[x,-1.44,64.99],.093);
  }
  for(const y of [-.63,-.18])beam(k.yellow,[68,y,64.99],[96,y,64.99],.036);
  // Step the east abutment back into the cliff instead of a straight edge.
  for(let i=0;i<3;i++) {
    box(stone,96.1,-14,38+i*7,103-i*1.3,3.7-i*1.2,63.1+i*.88,{shade:.82});
  }
}

function operatingFloor(k,{box,beam,face}) {
  // Ventilated rear doors on the two freestanding control desks. The
  // controls themselves face the generators, on the opposite side.
  for(const [x,z,w,s] of [[90,60.075,5.25,1],[74,34.875,4.8,-1]]) {
    box(k.steel,x-w/2,1.63,z-.03,x+w/2,1.71,z+.03);
    for(let i=-2;i<=2;i++) {
      const u=x+i*w/5, a=w/10-.025;
      box(k.steel,u-a,.13,z-.018,u+a,1.57,z+.018,{shade:.77});
      const v=z+s*.024;
      for(let j=0;j<5;j++) {
        const h=1.11+j*.065;
        box(k.dark,u-.33,h,v-.009,u+.33,h+.033,v+.009);
      }
      box(k.yellow,u-.055,.84,v-.009,u+.055,.92,v+.009);
      box(k.dark,u+a-.095,.67,v-.013,u+a-.06,.85,v+.013);
    }
  }
  // Each exciter has an annular service deck. Keep a gap above the front
  // control panel. The toe rail and posts sit on the steel lip at +2.32.
  for(const x of [78,88]) {
    const point=(i,h,r=2.43)=>[x+Math.sin(i*Math.PI/16)*r,h,44+Math.cos(i*Math.PI/16)*r];
    for(let i=1;i<=31;i++) {
      if(i%3===1) {
        beam(k.dark,point(i,2.31),point(i,2.42),.064);
        beam(k.yellow,point(i,2.36),point(i,3.26),.032);
      }
      if(i===31)break;
      for(const y of [2.39,2.82,3.26])
        beam(k.yellow,point(i,y),point(i+1,y),y===2.39?.021:.031,y===2.39?.067:.031);
    }
    // Bolted removable shoes between the painted circle and stator skirt.
    for(let i=0;i<32;i++) {
      const p=(j,r)=>point(j,.012,r);
      face(i%2?k.grate:k.steel,[p(i,2.73),p(i,3.06),p(i+.99,3.06),p(i+.99,2.73)],[0,1,0],.78);
    }
  }
  // Cable trench covers and the two flush steel borders sit below the
  // objective paint. Space the pulls at the actual plate boundaries.
  for(const x of [74.1,94.5]) {
    box(k.grate,x-.29,-.01,35,x+.29,.012,61);
    for(const u of [x-.3,x+.3])box(k.steel,u-.022,.002,35,u+.022,.018,61);
    for(let z=35;z<61;z+=1.3) {
      box(k.dark,x-.28,.01,z,x+.28,.014,z+.02);
      box(k.dark,x-.08,.012,z+.09,x+.08,.018,z+.14);
    }
  }
  // Two instrument racks sit against the blind east wall, between the
  // existing deep ventilation louvres. No part projects past their plinth.
  for(const z of [43.52,52.48]) {
    for(const h of [.45,3.85,6.68])box(k.dark,95.82,h,z-1.77,96,h+.105,z+1.77);
    for(let i=-2;i<=2;i++){
      const u=z+i*.58;
      beam(i===0?k.teal:k.steel,[95.8,.44,u],[95.8,7.77,u],.069,.069,8);
      box(k.steel,95.66,.36,u-.268,95.94,2.02,u+.268);
      box(k.teal,95.62,.41,u-.24,95.67,1.97,u+.24);
      box(k.dark,95.605,1.29,u-.18,95.63,1.78,u+.18);
      for(let j=-1;j<=1;j++) {
        const v=u+j*.101;
        box(j===0?k.lamp:j===1?k.red:k.yellow,95.59,1.55,v-.025,95.61,1.63,v+.025);
      }
    }
  }
  // Narrow steel headers tie the end-wall posts together under the glazing.
  for(const z of [34.12,61.88]){
    box(k.dark,68,7.72,z-.1,96,7.99,z+.1);
    box(k.steel,68,7.68,z-.15,96,7.76,z+.15);
    for(let j=0;j<6;j++) {
      const x=68+(j+.5)*bay;
      box(k.steel,x-1.26,7.41,z-.14,x+1.26,7.74,z+.14);
      box(k.lamp,x-1.15,7.38,z-.11,x+1.15,7.42,z+.11);
    }
  }
}

export function buildPowerhouse(G,root,kit,mesh) {
  // Reuse the concrete normal and aggregate maps. A warmer binder and
  // mineral wash along vertical joints distinguish the hall from the dam.
  const stone=kit.wall.clone();
  stone.name='spillway-powerhouse-limestone';
  stone.color.setHex(0xe4dbc9);
  stone.customProgramCacheKey=()=>'spillway-limestone-runoff';
  stone.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hallPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhallPosition=position;');
    shader.fragmentShader='varying vec3 hallPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      #ifdef USE_MAP
      vec2 elevation=vec2(hallPosition.x+hallPosition.z,hallPosition.y);
      float runoff=texture2D(map,elevation*vec2(.43,.036)).r;
      float tide=1.-smoothstep(-11.8,-8.2,hallPosition.y+runoff*1.5);
      float wash=1.-smoothstep(-1.5,3.5,hallPosition.y);
      diffuseColor.rgb*=mix(vec3(.75+runoff*.92-.19*wash),vec3(.23,.31,.29),tide);
      #endif
    `);
  };
  vault(G.THREE,kit,mesh,stone);
  west(kit,mesh,stone);
  const opal=hallGlass(G.THREE,mesh,bay,window.CZSpillwayClimate);
  riverFront(kit,mesh,stone,opal);
  hallOrnament(G.THREE,kit,mesh,bay);
  operatingFloor(kit,mesh);
}
