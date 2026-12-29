import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {createLayout,addCollision} from '../maps/official/monsoon/layout.js';
import {structure} from '../maps/official/monsoon/structure.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';

// Passage witnesses from monsoon.jpeg + the fourteen links in the brief.
// Each crosses its own doorway, stair or island, without a pathfinder detour.
const passages=[
  ['Reception to Bar',2.5,2.5,[47,14],[41,20],[37,21]],
  ['Bar to A',2.5,3,[37,21],[32,21],[28,21],[26,29],[21,29]],
  ['Reception to Mid',2.5,1.5,[47,14],[47,25],[47,37],[47,48]],
  ['Reception to Garden',2.5,2.5,[47,14],[53,12.8],[58.6,13],[58.6,20],[60,21]],
  ['Garden through sliding doors to B',2.5,2.5,[60,21],[69,21],[70,29],[78,30]],
  ['Mid west arch to A',1.5,3,[47,48],[30,48],[30,35],[26,29],[21,29]],
  ['Mid east arch to B',1.5,2.5,[47,48],[65,48],[65,37],[70,36],[70,29],[78,30]],
  ['Pier to promenade',0,1.5,[42,86],[17,85],[17,69]],
  ['Promenade to A',1.5,3,[17,69],[17,55],[16,34],[21.1,33.5],[21,29]],
  ['Pier through garden gate to Mid',0,1.5,[42,86],[42,77],[40.25,69.5],[40.25,67.5],[45,65],[47,60],[47,48]],
  ['Pier to Lower Mid',0,-2.5,[42,86],[53,85],[53,60]],
  ['Lower Mid to Mid',-2.5,1.5,[53,60],[65,61.3],[65,48],[47,48]],
  ['Lower Mid to laundry',-2.5,-2.5,[53,60],[65,61.2],[69,60],[77,60]],
  ['Laundry to B',-2.5,2.5,[77,60],[84,57],[84,38],[82.5,31],[78,30]]
];
const l=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.monsoon),1.8);
addCollision(physics,l);
const {floor}=createDefusalLocations({physics},'Monsoon'),v=p=>new Vector3(...p),up=v([0,1,0]);
const m=CZ.movement,dt=1/120;
function run(y,route,speed=m.speed('combat_knife')){
  const pos=v([route[0][0],y,route[0][1]]),vel=new Vector3();
  let ticks=0,grounded=true;
  for(const [x,z] of route.slice(1)){
    let left=950;
    while(Math.hypot(x-pos.x,z-pos.z)>.23){
      assert.ok(--left,'Stalled at '+pos.toArray()+' going to '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      m.approach(vel,(x-pos.x)*k,(z-pos.z)*k,dt*(grounded?m.groundAcceleration:m.airAcceleration));
      vel.y-=m.gravity*dt/2;
      grounded=physics.moveCapsule(pos,vel,dt,.32,m.standHeight,true).onGround;
      if(!grounded)vel.y-=m.gravity*dt/2;
      ticks++;
      if(ticks%3===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),'Low clearance '+pos.toArray());
    }
  }
  return {pos,seconds:ticks*dt};
}
for(const [name,y,Y,...route] of passages)test('Monsoon '+name+' in both directions',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]]){
    const {pos}=run(start,path);
    assert.ok(Math.abs(pos.y-end)<.18,'Wrong landing '+pos.toArray());
  }
});
test('Monsoon spawns, objectives and all ten zone anchors share one navigation component',()=>{
  const debug=physics.matchDebug;
  assert.equal(l.zones.length,10);
  const goals=[...l.zones.map(z=>z.anchor),...l.hostages,l.rescueGoal,...Object.values(l.goals)];
  goals.forEach(p=>floor(...p));
  for(const side of ['MRC','OPS']){
    assert.equal(l.spawns[side].length,5);
    for(const p of l.spawns[side]){
      const start=floor(...p);
      assert.ok(!debug.capsuleBlocked(...p,.32,2.1));
      assert.ok(l.buyZones[side].some(b=>CZ.contains(b,start)));
      for(const t of goals)assert.ok(physics.nav.findPath(v(p),v(t)),'No path '+p+' to '+t);
    }
  }
  assert.equal(debug.stats().navTiming.components,1);
});
test('Monsoon screens all start pairs at eye and shoulder offsets',()=>{
  for(const a of l.spawns.OPS)for(const b of l.spawns.MRC)
    for(const h of [m.standingEye,m.crouchedEye])for(const k of [m.standingEye,m.crouchedEye])
      for(const dx of [-.31,0,.31])for(const dx2 of [-.31,0,.31]){
        const A=v(a).add(v([dx,h,0])),B=v(b).add(v([dx2,k,0]));
        assert.ok(physics.raycast(A,B.clone().sub(A).normalize(),A.distanceTo(B)),A.toArray()+' to '+B.toArray());
      }
});

test('Monsoon preserves the long lagoon peek, the palm lane and the short staff exit',()=>{
  function sight(from,to){
    const a=v(from).addScaledVector(up,m.standingEye),b=v(to).addScaledVector(up,m.standingEye);
    return physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b))?.surface;
  }
  // The east bridge crest and island see A. A small shift toward the
  // terrace steps brings the timber post between the players.
  assert.equal(sight([56.5,2.47,48],l.goals.A),undefined);
  assert.equal(sight([47,1.5,48],l.goals.A),undefined);
  assert.equal(sight([47,1.5,48],[27,3,30]),'wood');
  assert.equal(sight([16,3,34],[16,1.5,53]),undefined);
  assert.equal(sight([84,2.5,40],[83,2.5,30]),undefined);
  assert.equal(sight([84,2.5,40],l.goals.B),'concrete');
  assert.equal(sight([84,-2.5,54],l.goals.B),'concrete');
});

test('Monsoon has two usable storeys at the pool lip, covered rooms and open arches',()=>{
  const floors=(x,z)=>physics.matchDebug.floorsAt(x,z);
  assert.ok(physics.matchDebug.stats().navLayers>0);
  assert.ok(floors(48,59).includes(-2.5)&&floors(48,59).includes(1.5));
  for(const [x,y,z,ceiling] of [[48,-2.5,59,.75],[53,-2.5,66,.75],[77,-2.5,60,.75],
    [78,2.5,30,6.2],[47,1.5,48,5.05],[47,2.5,14,7.2]]){
    assert.ok(physics.nav.isWalkable(x,z,y));
    assert.ok(Math.abs(physics.raycast(v([x,y+.12,z]),up,10).point.y-ceiling)<.01);
  }
  for(const p of [[48,1.6,59],[37.5,2.56,48],[56.5,2.56,48],[21,3.1,29],[42,.1,97]]){
    assert.ok(!physics.raycast(v(p),up,10));
  }
  for(const [id,p] of Object.entries(l.goals)){
    assert.ok(CZ.contains(l.sites[id],v(p)));
    assert.ok(!CZ.contains(l.sites[id],v(p).addScaledVector(up,2.5)));
  }
  for(const route of [[[16.5,19.5],[10.5,19.5]],[[10.5,19.5],[16.5,19.5]]]){
    const a=route[0][0]>13;
    assert.ok(Math.abs(run(a?3:2.49,route).pos.y-(a?2.49:3))<.12);
  }
});

test('Monsoon batches the 35 cm kickplate along every wall face, including individual stair returns',()=>{
  const palette=new Proxy({},{get:(_,key)=>key});
  const materials=new Set();
  const bands=structure(l,palette,{box(){},beam(){},face:(m,points,n,shade)=>{
    if(shade===.63)assert.equal(m,'darkStone');
    else materials.add(m);
  }});
  assert.ok(materials.has('darkStone'));
  let i=0;
  for(const wall of l.walls)for(let edge=0;edge<4;edge++){
    const a=wall.bottom[edge],b=wall.bottom[(edge+1)%4];
    const count=wall.stepped?Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.175)):1;
    for(let j=0;j<count;j++){
      const [left,right,R,L]=bands[i++];
      for(const [p,q,r] of [[left,L,j],[right,R,j+1]]){
        assert.ok(Math.abs(q[1]-p[1]-.35)<1e-7);
        for(let axis=0;axis<3;axis++){
          const f=(axis===1&&wall.stepped?j+.5:r)/count;
          assert.ok(Math.abs(p[axis]-(a[axis]+f*(b[axis]-a[axis])))<.009);
        }
      }
    }
  }
  assert.equal(bands.length,i);
});

// These are centre-to-centre runs from the primary slots, at rest with
// knife equipped. Keep velocity through bends and use no teleport at joins.
test('Monsoon opening splits and the two rotations stay within their route budgets',t=>{
  function chain(...numbers){
    return numbers.flatMap((n,i)=>{
      const path=passages[Math.abs(n)-1].slice(3);
      return (n<0?path.reverse():path).slice(i?1:0);
    });
  }
  function clock(label,y,points){
    const seconds=run(y,points).seconds;
    t.diagnostic(label+' '+seconds.toFixed(2)+' s');
    return seconds;
  }
  const length=path=>path.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-path[i][0],z-path[i][1]),0);
  const ratio=length(chain(1,2))/length(chain(4,5));
  assert.ok(ratio>=.65 && ratio<=.8,'Reception route distance ratio '+ratio);
  const north=chain(4).slice(1);
  const a=clock('OPS to A',2.5,chain(1,2)),b=clock('OPS to B',2.5,chain(4,5));
  assert.ok(Math.abs(a-5.2)<.50 && Math.abs(b-7.3)<.50);
  assert.ok(a/b>=.65 && a/b<=.8);
  assert.ok(Math.abs(clock('MRC to A',0,chain(8,9))-13.4)<.5);
  assert.ok(Math.abs(clock('MRC to B via lagoon',0,chain(10,7))-13.5)<.5);
  const rotation=clock('A to B via reception',3,[...chain(-2),...north,...chain(5).slice(1)]);
  assert.ok(rotation>=11.5&&Math.abs(rotation-12.5)<.6);
  assert.ok(clock('A to B via lagoon',3,chain(-6,7))>=11.5);
  assert.ok(Math.abs(clock('Lower Mid to A',-2.5,chain(12,6))-12.6)<.6);

  // Track the remaining draft deltas separately. Preserve the three exits
  // and the five-metre staff ascent even though they lengthen the B run.
  clock('MRC to B via laundry',0,chain(11,13,14));
  clock('OPS to Mid',2.5,chain(3));clock('MRC to Mid',0,chain(10));
  clock('OPS to palm stair foot',2.5,[...chain(1,2),[21,33.5],[16,34],[16,46]]);
  clock('MRC to palm stair foot',0,[...chain(8),[17,55],[16,46]]);
  clock('OPS to staff stair head',2.5,[...chain(4,5),[82.5,31],[84,40]]);
  clock('MRC to staff stair head',0,[...chain(11,13),[84,57],[84,40]]);
});
