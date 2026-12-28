// Offline equipment artwork. Units are the same as the full-body pose guide.
// +Z points forward, +Y up, +X to the character's left. The origin sits in the
// gripping hand, or midway between the palms for the two carried objectives.
export const supportSpacing = {c4:38, defusal_kit:36};

const steel = 0x8c8474, edge = 0xe0d7bd, iron = 0x393630, black = 0x1d1e1d;
const turn = Math.PI * 2;
function line(g, points, width, color) {
  for (let i=1; i<points.length; i++) g.rod(points[i-1],points[i],width,color);
}

function knife(g) {
  // Short grip with a dark crossguard. The fuller and bevel are visible from
  // both sides, with a thin bright edge even at the shallow yaw angles.
  g.rod([0,0,-11],[0,0,10],6.3,iron);
  for (let z=-9; z<9; z+=3.4) g.rod([0,0,z],[0,0,z+2.5],7,0x514b41);
  g.rod([0,0,-12],[0,0,-10],7.4,steel);
  g.box([0,0,10],[5,16,2.3],iron);
  g.box([0,0,10.8],[5.3,15.4,.6],steel);
  g.prism([[4.6,10],[4.6,29],[3.3,31],[3,35],[4.1,42],[.2,39],
    [-2.6,35],[-4.2,31],[-4.6,24],[-4.6,12],[-3,11],[-3,10]],2.3,0x92897d);
  for (const side of [-1,1]) {
    g.prism([[-4.5,13],[-4.45,28],[-4.1,31],[-2.6,35],[.2,39],[4,42],
      [.1,37],[-1.6,32],[-2,26],[-2,14]],.22,0xdcd9ce,1.14*side);
    g.prism([[.8,14],[.8,25],[1.6,27],[2.4,25],[2.4,14]],.3,0x4a4642,1.15*side);
  }
  line(g,[[0,4.65,11],[0,4.65,29],[0,3.4,31],[0,3.1,35],[0,4.1,42]],.75,edge);
}

function grenade(g,id,stage) {
  // The thrown object has its own world sprite. Only draw it in the hand
  // while it is being carried or readied.
  if (stage==='throw' || stage==='after_throw') return;
  const band=(y0,y1,d,color)=>g.rod([0,y0,4],[0,y1,4],d,color);
  if (id==='frag_grenade') {
    g.oval([0,7,4],[16,20,16],0x24241e);
    // Molded ribs wrapping the silhouette, split by the red ID stripe.
    for (const [height,radius] of [[.5,5],[5,6.9],[10,6.7],[14,4.6]]) {
      for (let i=0;i<8;i++) {
        const a=turn*i/8, x=Math.sin(a)*radius, z=4+Math.cos(a)*radius;
        g.box([x,height,z],[radius*.72,3.8,3],i%2 ? 0x585648 : 0x504d42,[0,i*45,0]);
      }
    }
    band(6.8,8.5,17.2,0xd32a18);
  } else {
    const stun=id==='stun_grenade';
    band(-4,16,14,stun ? 0xc4b89d : 0x405c6c);
    band(-4.6,-3,14.3,steel);
    band(15.5,17,14.3,steel);
    if (stun) {
      band(4.5,11.2,14.2,0x1464ad);
      for (let i=0;i<6;i++) {
        const a=turn*i/6;
        for (const y of [1,8,14]) g.oval([7*Math.sin(a),y,4+7*Math.cos(a)],[1.9,2.3,1.9],black);
      }
    } else {
      band(12,14.5,14.2,0xe3dabe);
    }
  }
  band(16,20.5,7.8,iron);
  band(17,18,8.1,steel);
  g.box([1,21,4],[10,2.25,5],steel);
  line(g,[[5,21,4],[9,15,4],[9,3,4]],1.7,0xb2a58d);
  g.rod([3.7,20.8,5],[3.7,20.8,9],1.45,steel);
  const ring=[];
  for(let i=0;i<=10;i++) {
    const a=turn*i/10;
    ring.push([3.7+Math.cos(a)*3.55,17.5+Math.sin(a)*3.55,9]);
  }
  line(g,ring,1.15,edge);
}

function charge(g) {
  for (const x of [-14,0,14]) {
    g.box([x,0,0],[13.8,17,15],0xd4b58b);
    g.box([x,7.3,7.5],[13.6,1.4,.6],0xead2aa);
    g.box([x,-7.5,7.5],[13.6,1,.6],0xb99366);
    // Wrapped ends of the cream parcels.
    for (const s of [-1,1]) g.rod([x,0,7.55],[x+6*s,7,7.55],.6,0xb29067);
  }
  g.box([0,0,0],[42.5,5.1,15.5],iron);
  for(const x of [-14,0,14]) g.box([x,0,0],[4.7,17.6,16.1],0x32302a);
  // Hint at the inset controls in the menu image. Tilt the painted panel
  // toward the upper hemisphere so it reads against both gloves head-on.
  g.box([0,4.2,8.5],[15,16,5],0x272824,[-22,0,0]);
  g.box([0,4.7,11],[14,15,1.6],0x534c3e,[-22,0,0]);
  g.box([0,9,10.6],[11.5,3.2,1.1],0x1a211b,[-22,0,0]);
  for (const y of [1,3.5,6]) for (const x of [-4,-1.2,1.6])
    g.box([x,y,12.4+(4.7-y)*.4],[2,1.8,.85],edge,[-22,0,0]);
  g.oval([4.5,5.7,12],[2.7,2.7,2.2],black);
  line(g,[[-5,-2,12],[-4,-5,12],[-2,-6,12],[0,-5,12],[.5,-2,12]],1.2,0xae2d18);
  line(g,[[-2,-2,13],[-1,-6,13],[1,-7,13],[4,-6,13],[5,-2,13]],1.2,0x2a6ca5);
}

// A tool in use points forward. In the pouch it stands upright. These two
// local bases keep the jaws and instrument display consistent in both poses.
function toolFrame(g, carried, cx) {
  const at=(x,y,z)=>carried ? [cx+x,z+4,1+y] : [x,4+y,z];
  return {
    box(x,y,z,w,h,d,color) {
      g.box(at(x,y,z),carried?[w,d,h]:[w,h,d],color);
    },
    stroke(x0,z0,x1,z1,w,color,y=0) {
      g.rod(at(x0,y,z0),at(x1,y,z1),w,color);
    }
  };
}

function pliers(g,carried) {
  const t=toolFrame(g,carried,9);
  for(const s of [-1,1]) {
    t.stroke(5*s,-6,2.6*s,7,3.5,0xc33317);
    t.stroke(2.6*s,6,-2.7*s,14,2.9,steel);
    t.stroke(-2.7*s,14,-1*s,20,2.7,0xc5b79f);
  }
  t.box(0,0,10.5,5.5,5,5,steel);
  t.box(0,2.6,10.5,2,.6,2,iron);
}

function reader(g,carried) {
  const t=toolFrame(g,carried,-7.8);
  t.box(0,0,5,14,7,21,iron);
  t.stroke(-4.6,14,-4.6,22.5,2.3,black);
  t.box(0,3.55,9,12,1,10,0x514e3b);
  t.box(0,4.1,9,9.5,.7,7,0x09b6d2);
  t.box(0,4.5,11,8,.6,1,0x85eeed);
  for (const x of [-3,0,3]) for (const z of [0,2.5]) t.box(x,3.6,z,2,1,1.5,steel);
}

function kit(g,stage) {
  if (stage==='pliers') return pliers(g,false);
  if (stage==='reader') return reader(g,false);
  // Rounded gussets and piping on the olive canvas pouch.
  g.box([0,-2,0],[26,16,16],0x484528);
  g.box([0,6,0],[26,1,16],black);
  for(const x of [-13,13]) {
    g.rod([x,-10,0],[x,6,0],16,0x54512b);
    g.rod([x,6,0],[x,6.5,0],16,black);
  }
  g.box([0,-2,8],[26,13,2.1],0x666338);
  g.rod([-15,5,8.6],[15,5,8.6],2.2,0x888151);
  line(g,[[-14,4,8.6],[-14,-7,8.6],[-12,-9,8.6],[12,-9,8.6],[14,-7,8.6],[14,4,8.6]],1.2,0x93865d);
  g.box([10.5,2.2,9.6],[2.2,5.8,1.2],steel,[0,0,-18]);
  pliers(g,true);
  reader(g,true);
}

function shield(g,raised) {
  // The plate, viewport and rear handle are fixed together. The left hand
  // itself moves the shield from its carried position up to the sightline.
  function panel(width,height,z,depth,color) {
    const r=5;
    g.box([0,-5,z],[width-2*r,height,depth],color);
    g.box([0,-5,z],[width,height-2*r,depth],color);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const x=i*(width/2-r), y=-5+j*(height/2-r);
      g.rod([x,y,z-depth/2],[x,y,z+depth/2],2*r,color);
    }
  }
  panel(60,104,13,5.5,0x272721);
  panel(57,101,13,6.5,0x726955);
  panel(55,99,13,7.3,0x233840);
  for (const side of [-1,1]) {
    for (const x of [-23,23]) for (const y of [-50,40]) {
      g.oval([x,y,13+3.8*side],[3.8,3.8,1.4],0x15191a);
      g.oval([x,y,13+4.45*side],[2.3,2.3,1],steel);
    }
    g.box([0,23,13+4.2*side],[29,15,2.8],black);
    g.box([0,23,13+5.5*side],[27,13,1.3],0x504838);
    g.box([0,23,13+6.2*side],[23,10,.9],raised?0x779db2:0x63879a);
    for (const x of [-7,-4]) {
      g.rod([x-3,18.7,13+6.65*side],[x+3,27.3,13+6.65*side],x===-7?1.9:.8,0xb4d8e6);
    }
  }
  // Interior bracing and grip at the local origin.
  for (const y of [-15,11]) {
    g.box([0,y,8],[18,7,4],iron);
    g.box([0,y,3.4],[4,4,10],0x645d49);
  }
  g.rod([0,-15,0],[0,11,0],4.5,0x453e30);
}

export function drawEquipment(g,id,{raised=false,stage='idle'}={}) {
  switch (id) {
    case 'combat_knife': return knife(g);
    case 'stun_grenade':
    case 'frag_grenade':
    case 'smoke_grenade': return grenade(g,id,stage);
    case 'c4': return charge(g);
    case 'defusal_kit': return kit(g,stage);
    case 'ballistic_shield': return shield(g,raised);
    case 'unarmed': return;
    default: throw new RangeError('Unknown operator equipment '+id);
  }
}
