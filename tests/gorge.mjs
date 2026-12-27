import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {createLayout,addCollision} from '../maps/official/gorge/layout.js';
import {masonry} from '../maps/official/gorge/masonry.js';
import {gorgeBots,roundMap} from '../maps/official/gorge/gameplay.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';

const l=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.gorge),1.8);
addCollision(physics,l);
const {floor}=createDefusalLocations({physics},'Gorge'),vec=p=>new Vector3(...p),up=vec([0,1,0]);
const movement=CZ.movement,dt=1/120,speed=movement.speed('combat_knife');

// Hand-traced passage probes, independent of pathfinding. Each XZ polyline
// starts and ends on a flat landing and must cross its specific threshold.
const routes=[
  ['square to stepped town',-2,2.5,[22,71],[23,62],[23,45]],
  ['stepped town to high',2.5,8,[23,45],[15,43],[15,23],[17,18],[43,18]],
  ['stepped town to market',2.5,2.5,[23,45],[35,44],[49,44]],
  ['square to low',-2,-1.8,[22,71],[35,72],[51,72]],
  ['high to sanctuary west door',8,9.5,[43,18],[58,18],[58,12.5],[65,12.5]],
  ['market to alleys',2.5,4.5,[49,44],[68,44],[75,45]],
  ['market to shop via riverfront',2.5,1.5,[49,44],[62,44],[62,64],[74,64],[74,71]],
  ['low to shop',-1.8,1.5,[51,72],[66,71],[74,71]],
  ['shop to alleys',1.5,4.5,[74,71],[81,71],[81,45],[75,45]],
  ['alleys to sanctuary south door',4.5,9.5,[75,45],[71,43],[71,39],[69,37],[69,21],[66,19],[66,12]],
  ['alleys to municipal gate',4.5,8.5,[75,45],[84,43],[84,28]],
  ['yard to church terrace',8.5,9.5,[84,28],[82,22],[66,21],[66,15]],
  ['extraction to square',-3.5,-2,[36,96],[36,84],[25,83],[22,71]]
];

function walk(y,route){
  const pos=vec([route[0][0],y,route[0][1]]),velocity=new Vector3();
  let grounded=true,ticks=0;
  for(const [x,z] of route.slice(1)){
    let remaining=1200;
    while(Math.hypot(x-pos.x,z-pos.z)>.235){
      assert.ok(--remaining,'Blocked at '+pos.toArray()+' approaching '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      movement.approach(velocity,(x-pos.x)*k,(z-pos.z)*k,
        dt*(grounded?movement.groundAcceleration:movement.airAcceleration));
      velocity.y-=movement.gravity*dt/2;
      grounded=physics.moveCapsule(pos,velocity,dt,.32,movement.standHeight,true).onGround;
      if(!grounded)velocity.y-=movement.gravity*dt/2;
      if(++ticks%3===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),
        'Low clearance at '+pos.toArray());
    }
  }
  return {pos,seconds:ticks*dt};
}
for(const [name,y,Y,...route] of routes)test('Gorge '+name+' both directions',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]]){
    const {pos}=walk(start,path);
    assert.ok(Math.abs(pos.y-end)<.2,'Wrong landing '+pos.toArray());
  }
});

test('Gorge has exactly three crossings, three sheltered interiors and a single connected navigation graph',()=>{
  const {matchDebug,nav}=physics,{navNodes,navTiming}=matchDebug.stats();
  assert.equal(navTiming.components,1);
  const spans=l.slabs.filter(s=>s.kind==='floor'&&s.top[0][0]<48&&s.top[2][0]>48);
  assert.deepEqual(spans.map(s=>s.id),['arch','market','low']);
  assert.equal(l.zones.length,9);
  assert.equal(l.hostages.length,2);
  const targets=[...l.zones.map(z=>z.anchor),...l.hostages,l.rescueGoal,...Object.values(l.goals)];
  for(const a of targets)floor(...a);
  for(const team of ['OPS','MRC']){
    assert.equal(l.spawns[team].length,5);
    for(const a of l.spawns[team]){
      assert.ok(CZ.contains(l.buyZones[team][0],floor(...a)));
      const report=matchDebug.navigationReport(vec(a),targets.map(vec));
      assert.equal(report.reachable,navNodes);
      assert.ok(report.targets.every(t=>t.reachable));
      for(const b of targets)assert.ok(nav.findPath(vec(a),vec(b)));
    }
  }
  for(const [p,ceiling] of [[[66,10,12],15.5],[[48,3,44],6.7],[[74,2,72],5.7]])
    assert.ok(Math.abs(physics.raycast(vec(p),up,10).point.y-ceiling)<.001);
  for(const [id,goal] of Object.entries(l.goals)){
    assert.ok(CZ.contains(l.sites[id],vec(goal)));
    assert.ok(!CZ.contains(l.sites[id],vec(goal).addScaledVector(up,3)));
  }
});

test('Gorge starts are screened at both stances and shoulder offsets',()=>{
  const heights=[movement.standingEye,movement.crouchedEye];
  for(const ops of l.spawns.OPS)for(const mrc of l.spawns.MRC)
    for(const h of heights)for(const k of heights)for(const x of [-.31,0,.31])for(const z of [-.31,0,.31]){
      const a=vec(ops).add(vec([x,h,0])),b=vec(mrc).add(vec([z,k,0]));
      assert.ok(physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b)),a.toArray()+' to '+b.toArray());
    }
});

test('Gorge kickplates follow every wall and stair return in the existing dark stone batch',t=>{
  const k=new Proxy({},{get:(_,key)=>key});
  const faces=[],otherFinishes=new Set();
  const strips=masonry(l,k,{
    box:m=>otherFinishes.add(m),beam:m=>otherFinishes.add(m),
    face:(m,p,n,shade)=>{if(shade===.67)faces.push({m,p});else otherFinishes.add(m);}
  });
  assert.equal(faces.length,strips.length);
  assert.ok(faces.every(({m,p},i)=>m==='darkStone'&&p===strips[i]&&otherFinishes.has(m)));
  let i=0;
  const near=(a,b)=>assert.ok(Math.abs(a-b)<.011,a+' vs '+b);
  for(const wall of l.walls)for(let edge=0;edge<4;edge++){
    const a=wall.bottom[edge],b=wall.bottom[(edge+1)%4];
    const count=wall.stepped?Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.185)):1;
    for(let j=0;j<count;j++){
      const [left,right,upperRight,upperLeft]=strips[i++];
      for(const [foot,top,k] of [[left,upperLeft,j],[right,upperRight,j+1]]){
        assert.ok(Math.abs(top[1]-foot[1]-.35)<1e-8);
        for(const axis of [0,1,2]){
          const t=axis===1&&wall.stepped?(j+.5)/count:k/count;
          near(foot[axis],a[axis]+(b[axis]-a[axis])*t);
        }
      }
    }
  }
  assert.equal(i,strips.length);
  t.diagnostic(l.walls.length+' walls and parapets, '+strips.length+' strips');
});

const game={THREE:{Vector3},physics,level:{layout:l}};
test('Gorge round assignments, hostage count, rescue trigger and buy permissions',t=>{
  const original=globalThis.__CHOKEPOINT_MAP;
  t.after(()=>{globalThis.__CHOKEPOINT_MAP=original;});
  for(const [variant,team] of [['gorge_church_siege','OPS'],['gorge_high_ground_hold','MRC'],['hostage'],['defusal']]){
    globalThis.__CHOKEPOINT_MAP={variant};
    const rescue=variant!=='defusal',map=roundMap(game,rescue);
    assert.equal(map.missionTeam,team);
    for(const side of ['OPS','MRC'])for(const p of map.spawns[side])assert.ok(map.buyZones[side].some(z=>CZ.contains(z,p)));
    if(rescue){
      assert.equal(map.hostages.length,2);
      for(const p of map.hostages){
        assert.ok(!CZ.contains(map.rescueZones[0],p));
        assert.ok(physics.nav.findPath(vec([p.x,p.y,p.z]),vec(l.rescueGoal)));
      }
      assert.ok(CZ.contains(map.rescueZones[0],map.rescueGoal));
      assert.ok(!map.spawns.OPS.some(p=>CZ.contains(map.rescueZones[0],p)));
    }else{
      assert.equal(map.spawns.MRC[0].x,l.spawns.OPS[0][0]);
      for(const id of ['A','B'])assert.ok(CZ.contains(map.sites[id],map.siteGoals[id]));
    }
  }
});

test('Gorge audible run distances follow the seven routes and walking stays silent',()=>{
  const map=roundMap(game,true);
  for(const [x,y,z,range] of [[22,-2,71,19],[23,.25,57.5,21],[40,8,18,20],[49,2.5,44,24],
    [51,-1.8,72,17],[74,1.5,71,22],[66,9.5,15,26]]){
    const e={type:'step',position:{x,y,z},loudness:.9};
    assert.ok(Math.abs(map.playFootfall(e,e=>e.range)*.9-range)<1e-5);
    map.playFootfall({...e,walking:true},()=>assert.fail('audible walk'));
  }
});

test('Gorge spreads defenders and redirects the three outer guards after recruitment',()=>{
  const map=roundMap(game,true);
  const players=['MRC','OPS'].flatMap(team=>map.spawns[team].map((position,i)=>({position,team,id:team+i})));
  const match={state:{players,objective:{hostages:map.hostages.map(position=>({position,health:100}))},roundElapsed:7}};
  const {objective}=gorgeBots({map,match});
  const orders=()=>players.map((p,i)=>objective(p,i%5,players).position);
  const opening=orders();
  assert.deepEqual(opening.slice(0,5),map.guardPositions);
  assert.deepEqual(opening.slice(5),[0,1,2,0,1].map(n=>map.approaches[n][0]));
  match.state.objective.hostages[0].leader='OPS0';
  assert.deepEqual(players.slice(0,5).map((p,i)=>objective(p,i,players).position),
    [...map.guardPositions.slice(0,2),...map.intercept]);
});

test('Gorge projectiles pass under the patrol chassis and through the arches, not through cover',()=>{
  const ray=(p,d,n)=>physics.raycast(vec(p),vec(d),n);
  assert.equal(ray([11,-1,77],[0,0,1],5).surface,'metal');
  assert.ok(!ray([11,-1.85,77],[0,0,1],5));
  assert.equal(ray([11-4.85*.294,-1.85,77],[0,0,1],5).surface,'metal');
  assert.equal(ray([63,10.42,12.5],[0,0,1],2).surface,'wood');
  assert.equal(ray([57.5,11.1,9],[1,0,0],4).surface,'stone');
  assert.ok(!ray([57.5,11.1,12.5],[1,0,0],5));
  assert.equal(ray([57.5,12.66,11.02],[1,0,0],4).surface,'stone');
});
