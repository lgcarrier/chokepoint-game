// Subassemblies on closed faces and above the service clearances. All the
// gallery and access stair stations use the surveyed Y of their own slope.
export function serviceRoutes(k,m) {
  cliffTunnel(k,m);
  pressureGallery(k,m);
  safetyScreens(k,m);
  motorPool(k,m);
}

function cliffTunnel(k,{beam,box,face}) {
  const {dark,steel,teal,yellow,red,lamp,white}=k;
  const deck=z=>14-.875*(z-18);
  for(const s of [-1,1]){
    const x=90+3.72*s;
    const at=(z,h,d)=>[x-s*d,deck(z)+h,z];
    const line=(mat,h,d,r,a=18.1,b=33.93)=>beam(mat,at(a,h,d),at(b,h,d),r);
    // The ceramic band slopes with the stair. Stepped highlights mark the
    // ends of the eight framed bays, independent of the overhead fixtures.
    for(let i=0;i<=8;i++) {
      const z=18+2*i,a=Math.max(z-.995,18.01),b=Math.min(z+.995,33.99);
      const strip=(mat,h,H,d,tint=1)=>face(mat,[at(a,h,d),at(b,h,d),at(b,H,d),at(a,H,d)],[-s,0,0],tint);
      strip(teal,.35,2.21,.024,i%2?.86:1);
      strip(white,2.01,2.06,.03);strip(yellow,2.14,2.21,.03);
      if(i===0||i===8)continue;
      // Recessed wall lights with stepped bronze surrounds, conduit entry,
      // and lenses on both sides of each of the three landings.
      const y=deck(z);
      for(const [mat,w,bottom,top,d] of [[dark,.195,2.39,3.85,.095],[steel,.15,2.44,3.81,.117],
        [lamp,.09,2.56,3.69,.137],[teal,.21,2.37,2.56,.16],[teal,.21,3.69,3.87,.16]]){
        const a=x-d*s;box(mat,Math.min(x,a),y+bottom,z-w,Math.max(x,a),y+top,z+w);
      }
      for(const h of [2.82,3.43])beam(dark,[x-.15*s,y+h,z-.16],
        [x-.15*s,y+h,z+.16],.017);
      beam(dark,at(z,3.82,.044),at(z,4.27,.044),.033);
      beam(steel,at(z,4.03,.02),at(z,4.03,.247),.052);
    }
    for(const [mat,h] of [[dark,4.06],[red,4.27],[steel,4.47]])line(mat,h,.161,.058);
    line(teal,4.85,.38,.103);
    for(let i=0;i<8;i++){
      const z=19+2*i;
      beam(dark,at(z,3.82,.195),at(z,4.93,.195),.044);
      beam(steel,at(z,3.91,.11),at(z,4.93,.87),.062);
      beam(dark,at(z,4.93,.19),at(z,4.93,.93),.082);
      for(const h of [.41,1.93])beam(yellow,at(z,h,.12),at(z,h+.18,.12),.048);
    }
  }
  // Return the two cable trays into the chamber above the tunnel portal.
  for(const x of [88.56,91.44]){
    for(const s of [-1,1])beam(dark,[x+s*.17,18.69,18],[x+s*.17,4.69,34],.057);
    for(const t of [-.09,.09])beam(t<0?steel:teal,[x+t,18.74,18],[x+t,4.74,34],.062,.062,8);
    for(let z=18.4;z<34;z+=.8)beam(steel,[x-.21,deck(z)+4.63,z],[x+.21,deck(z)+4.63,z],.03);
  }
}

function pressureGallery(k,{beam,box}) {
  const {dark,teal,steel,red,yellow,lamp,white}=k;
  // Ceiling hangers support the long feed and return lines. Split flanges
  // follow the same centres as the penstock saddles below.
  for(const z of [48.6,49.03,54.66]) {
    const r=z<49?.154:.103;
    beam(z===48.6?teal:z===49.03?red:steel,[32.39,2.61,z],[59.68,2.61,z],r,r,12);
    for(const x of [32.48,59.55]) {
      box(dark,x-.068,2.31,z-.212,x+.068,3.31,z+.212);
      beam(steel,[x-.103,2.61,z],[x+.103,2.61,z],r+.029,r+.029,10);
    }
    for(let j=0;j<7;j++){
      const x=34.2+4.1*j;
      beam(dark,[x-.065,2.61,z],[x+.065,2.61,z],r+.042,r+.042,10);
      beam(yellow,[x+.065,2.61,z],[x+.122,2.61,z],r+.012,r+.012,10);
    }
  }
  for(let j=0;j<7;j++){
    const x=34.2+4.1*j;
    box(dark,x-.084,2.98,47.4,x+.084,3.32,55.75);
    box(steel,x-.153,2.95,47.4,x+.153,3.02,55.75);
    for(const z of [48.17,49.44,54.34,54.97])beam(steel,[x,2.35,z],[x,3.24,z],.027);
    for(const [a,b] of [[48.1,49.5],[54.27,55.04]])box(dark,x-.081,2.33,a,x+.081,2.413,b);
    box(steel,x-.074,-1.66,47.398,x+.074,2.98,47.48);
  }
  // Return the two wall conduits to the valve board on either side of the
  // ramp. Paint and shoulder stripes stop at the opening.
  for(const [a,b] of [[47.48,50.99],[54.01,55.49]]){
    box(teal,59.561,-1.65,a,59.604,.21,b);
    box(white,59.549,-.063,a,59.565,-.014,b);
    box(yellow,59.55,.16,a,59.566,.216,b);
  }
  box(dark,59.49,1.79,50.52,59.81,2.85,54.48);
  for(const s of [-1,1]){
    const z=52.5+1.60*s;
    box(steel,59.49,-2,z-.086,59.75,3.297,z+.086);
    box(k.hazard,59.475,-1.59,z-.087,59.502,-.52,z+.087);
    box(dark,59.47,.24,z-.07,59.55,1.54,z+.07);
    box(lamp,59.46,.32,z-.046,59.48,1.45,z+.046);
    const side=52.5+1.375*s;
    for(const [mat,y,r] of [[teal,1.04,.081],[white,1.20,.017],[yellow,1.285,.037]]){
      beam(mat,[60,-2+y,side],[67.93,-.0175+y,side],r);
    }
    beam(yellow,[60,-1.984,side-.21*s],[67.93,-.0015,side-.21*s],.028,.006);
    for(const x of [60.55,62.68,64.81,66.94]){
      const y=-2+(x-60)/4;
      box(dark,x-.043,y,side-.032,x+.043,3.3,side+.032);
      box(teal,x-.052,3.12,side-.12,x+.052,3.28,side+.12);
    }
  }
  for(const z of [56.29,59.71]){
    beam(teal,[32,3.36,z],[44,-2.64,z],.095,.12);
  }
  // The bridge tallies the gallery bays on the river-facing side.
  for(const x of [32.69,38.19,43.79,48.39,53.39,59.69]){
    box(teal,x-.146,-1.61,56.072,x+.146,2.65,56.117);
    for(const y of [-1.61,1.9,2.4])box(yellow,x-.154,y,56.11,x+.154,y+.093,56.138);
    box(dark,x-.19,1.22,56.11,x+.19,1.86,56.204);
    box(lamp,x-.067,1.27,56.19,x+.067,1.79,56.22);
  }
}

function safetyScreens(k,{box,beam,face}) {
  const {steel,teal,white,red,dark,yellow}=k;
  // Stored rescue rings with four reflective tabs and a standoff grab line.
  // These screen brackets, including the line, project under 20 cm.
  for(const [a,b,y,z,h] of [[46,51.3,-3.5,69,2.55],[51,56,-6.5,83,2.35]]){
    const front=z+.3;
    for(const x of [a+.13,b-.13]){
      box(dark,x-.11,y,front,x+.11,y+h,front+.081);
      box(k.hazard,x-.104,y+.41,front+.081,x+.104,y+1.88,front+.093);
    }
    box(teal,a,y+h-.153,front,b,y+h,front+.057);
    box(steel,a,y+h-.03,z-.321,b,y+h+.034,z+.38);
    // The reverse approach descends to the apron.
    box(teal,a,y+h-.19,z-.339,b,y+h-.025,z-.298);
    for(const u of [a+.18,b-.18]){
      box(dark,u-.084,y+.06,z-.37,u+.084,y+h-.14,z-.292);
      for(const level of [.61,.96,1.31])box(yellow,u-.086,y+level,z-.379,u+.086,y+level+.17,z-.364);
    }
    for(let j=0;j<3;j++){
      const u=a+1.47+j*.92, sign=a===46?1:-1;
      for(const t of [-1,1]){
        const p=(v,w)=>[u+v*sign,y+1.22+w*t,z-.312];
        face(white,[p(-.32,.44),p(-.08,.44),p(.32,0),p(.08,0)],[0,0,-1],.87);
      }
    }
    const x=a+1.15,Y=y+1.29;
    box(dark,x-.31,Y-.44,front,x+.31,Y+.44,front+.05);
    for(const side of [-1,1]) {
      const u=x+side*.206;
      box(steel,u-.034,Y-.48,front,u+.034,Y+.13,front+.114);
    }
    const at=(i,r)=>[x+r*Math.sin(i*Math.PI/12),Y+r*Math.cos(i*Math.PI/12),front+.119];
    for(let i=0;i<24;i++){
      beam(i%6<2?white:red,at(i,.393),at(i+1,.393),.087,.087,8);
      const rope=t=>at(t,t%6<2?.46:.512);
      beam(white,rope(i),rope(i+1),.014);
    }
    // Reflective direction chevrons lead around the two staggered screens.
    const s=a===46?1:-1;
    for(let j=0;j<3;j++){
      const u=a+2.49+j*.72;
      for(const t of [-1,1]){
        const p=(v,w)=>[u+s*v,Y+t*w,front+.021];
        face(yellow,[p(-.37,.57),p(-.064,.57),p(.39,0),p(.084,0)],[0,0,1]);
      }
    }
  }
}

// Flush enamel fleet numbers line up with the stripes on the lower apron.
// The conduit and housings stay on the wall behind the rescue starts.
function motorPool(k,{box,beam}) {
  const {dark,teal,white,yellow,steel,lamp}=k;
  for(const y of [-5.82,-5.68])beam(steel,[30.1,y,105.44],[61.9,y,105.44],.041,.041,8);
  box(teal,30,-5.46,105.46,62,-5.21,105.55);
  box(yellow,30,-5.391,105.451,62,-5.339,105.466);
  const segments=['abcedf','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg'];
  for(let i=1;i<=7;i++){
    const x=29.5+4*i;
    box(teal,x-.78,-7.65,105.455,x+.78,-5.94,105.502);
    for(const s of [-1,1]){
      const u=x+s*.703;
      box(white,u-.014,-7.61,105.449,u+.014,-6.01,105.457);
      box(dark,x+s*1.83-.04,-5.97,105.366,x+s*1.83+.04,-5.55,105.51);
    }
    for(const y of [-6.02,-7.53])box(white,x-.71,y,105.449,x+.71,y+.026,105.457);
    for(const [name,u,v] of [['a',0,1],['b',-1,.5],['c',-1,-.5],['d',0,-1],['e',1,-.5],['f',1,.5],['g',0,0]]){
      if(!segments[i].includes(name))continue;
      const X=x+.276*u,Y=-6.765+.472*v,w=u?.065:.304,h=u?.22:.059;
      box(white,X-w,Y-h,105.446,X+w,Y+h,105.456);
    }
    box(dark,x-.54,-5.97,105.28,x+.54,-5.8,105.5);
    box(lamp,x-.42,-5.994,105.31,x+.42,-5.965,105.42);
  }
}
