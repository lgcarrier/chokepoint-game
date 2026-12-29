import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { abyssLayout, abyssCollision } from '../maps/official/abyss/layout.js';
import { abyssMap, abyssBots } from '../maps/official/abyss/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';

import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=abyssLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.abyss),1.8);
const game={physics,level:{layout,...abyssCollision(physics,layout)}};
const map=abyssMap(game,'defusal','defusal');
const surfaces=createDefusalPlantSurfaces(game,map);
const point=([x,y,z])=>({x,y,z});
const vector=p=>new Vector3(p.x,p.y,p.z);
const up=new Vector3(0,1,0);

test('Abyss prepares opening site routes only for bomb defusal', () => {
  assert.equal(map.prepareSiteRoutes,true);
  for(const variant of ['hostage','abyss_pipe_extract','abyss_catwalk_lockdown']){
    const rescue=abyssMap(game,'hostage',variant);
    assert.ok(!rescue.prepareSiteRoutes);
    assert.equal(rescue.hostages.length,layout.hostages.length);
  }
});

// Mockup survey, independent of the bounds and nav graph. Every path
// must cross its own aperture, including the three gallery flights.
const north=[44,3,7],west=[40,3,17.7],lab=[18,2.5,22],reef=[82,2,22],kitchen=[57.5,3,17.9];
const mid=[49,.5,49],lower=[58,-2.8,54],forest=[17,0,64],east=[81,-1.5,55.8],atrium=[49,0,89];
const routes={
  'north west':[north,[40,3,7],west],
  'west lab':[west,[32,2.5,17.7],[27,2.5,19.7],[20,2.5,20],lab],
  'north mid':[north,[49.7,3,7],[49.7,3,22],[49.7,.5,30],mid],
  'north kitchen':[north,[57.5,3,7],kitchen],
  'kitchen reef':[kitchen,[62,3,17.9],[62,2,24.7],[66,2,24.7],[66,2,17.9],[70,2,17.9],[76,2,18.5],reef],
  'mid west':[mid,[49,.5,33],[41,.5,33],[41,.5,30],[41,3,22],west],
  'mid kitchen':[mid,[49,.5,33],[57.5,.5,33],[57.5,.5,30],[57.5,3,22],kitchen],
  'atrium forest':[atrium,[45.9,0,83],[17,0,83],forest],
  'forest lab':[forest,[17,0,60],[14,0,59],[14,2.5,44],[17.9,2.5,41],[17.9,2.5,31],[21.7,2.5,29],[21.7,2.5,25],lab],
  'atrium mid':[atrium,[49,0,80],[49,.5,75],mid],
  'atrium lower':[atrium,[58.7,0,85],[58.7,0,80],[58.7,-2.8,70],lower],
  'lower mid':[lower,[55.6,-2.8,50],[55.6,-2.8,46],[55.6,.5,34],[49,.5,33],mid],
  'lower east':[lower,[59,-2.8,53.7],[72,-1.5,53.7],[74,-1.5,55.8],east],
  'atrium east':[atrium,[58,0,83],[66,0,83],[80,-1.5,83],east],
  'east reef':[east,[81.8,-1.5,47],[81.8,2,36],[81.8,2,30],[85,2,28],[85,2,24],reef],
};
// Full standing movement with native acceleration, speed, gravity and grip.
// Only yaw and the forward key change. No snap or velocity reset at bends.
function run(path,weapon='combat_knife') {
  const actor={weapon,position:point(path[0])};
  const movement=createHumanMovement({physics,players:[]});
  movement.reset(actor);
  let ticks=0,metres=0,clearance=Infinity;
  for(const [x,y,z] of path.slice(1)) {
    const start=ticks;
    while(Math.hypot(x-actor.position.x,z-actor.position.z)>.18) {
      const prev=actor.position;
      assert.ok(ticks-start<600,'Stuck at '+JSON.stringify(prev)+' approaching '+[x,y,z]);
      actor.yaw=Math.atan2(x-prev.x,z-prev.z);
      movement.move(actor,{forward:1,right:0,jump:false,walk:false,crouch:false},1/60);
      ticks++;
      const feet=vector(actor.position);
      const step=feet.distanceTo(prev);
      assert.ok(step<.46,'Unexpected displacement at '+feet.toArray());
      metres+=step;
      const roof=physics.raycast(feet.addScaledVector(up,.04),up,12);
      assert.ok(roof,'Missing ceiling at '+feet.toArray());
      clearance=Math.min(clearance,roof.dist+.04);
      assert.ok(clearance>=2.10-1e-5,'Low headroom '+clearance+' at '+feet.toArray());
    }
    assert.ok(Math.abs(actor.position.y-y)<.16,'Wrong layer at '+[x,y,z]+' feet '+JSON.stringify(actor.position));
  }
  return {seconds:ticks/60,metres,clearance};
}

test('Abyss connects all ten zones through the fifteen specified portals in both directions',t=>{
  assert.deepEqual(layout.connections.map(c=>c.from+' '+c.to).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...new Set(Object.keys(routes).flatMap(k=>k.split(' ')))].sort());
  assert.deepEqual(layout.siteGoals,{A:lab,B:reef});
  let minimum=Infinity;
  for(const path of Object.values(routes))for(const direction of [path,path.toReversed()]) {
    const {clearance}=run(direction);
    minimum=Math.min(minimum,clearance);
  }
  t.diagnostic('Minimum overhead clearance across all 30 runs '+minimum.toFixed(2)+' m');
});

test('The entire navigation graph, both teams and both objective floors are connected and safe',t=>{
  const {navNodes,navTiming}=physics.matchDebug.stats();
  assert.equal(navTiming.components,1);
  for(const start of [atrium,north])
    assert.equal(physics.matchDebug.navigationReport(new Vector3(...start)).reachable,navNodes);
  t.diagnostic(navNodes+' reachable navigation nodes');
  for(const [team,spawns] of Object.entries(map.spawns)) {
    assert.equal(spawns.length,5);
    for(const p of spawns) {
      assert.ok(physics.canStand(vector(p),2.1,.32));
      assert.ok(map.buyZones[team].some(zone=>CZ.contains(zone,p)));
      for(const q of spawns)if(q!==p)assert.ok(CZ.distance(p,q)>.64);
      for(const goal of Object.values(map.siteGoals))
        assert.ok(physics.nav.findPath(vector(p),vector(goal))?.length);
    }
  }
  const eyes=p=>[.762,1.68].flatMap(height=>[-.3,0,.3].map(offset=>
    new Vector3(p.x+offset,p.y+height,p.z)));
  for(const ops of map.spawns.OPS)for(const mrc of map.spawns.MRC)
    for(const a of eyes(ops))for(const b of eyes(mrc))assert.equal(physics.lineOfSight(a,b),false);
  for(const [site,position] of Object.entries(map.siteGoals)) {
    const actor={position,yaw:0},target=surfaces.select(actor,site,'standing');
    assert.equal(target.surface,'floor');
    assert.ok(CZ.contains(map.sites[site],target.position));
    assert.ok(surfaces.canMaintainPlant(actor,site,target));
    assert.ok(surfaces.canUsePlantedBomb(actor,target,.8));
  }

});

test('Both levels of Mid have separate support, audio, overhead and ballistics',()=>{
  const below=[49,-2.8,49];
  for(const at of [mid,below]){
    const eye=new Vector3(...at).addScaledVector(up,1.68);
    assert.ok(Math.abs(physics.raycast(eye,new Vector3(0,-1,0),3).dist-1.68)<.01);
    assert.ok(physics.raycast(eye,up,4));
  }
  assert.equal(physics.lineOfSight(new Vector3(49,-1,49),new Vector3(49,2,49)),false);
  assert.equal(physics.lineOfSight(new Vector3(49,2.18,49),new Vector3(49,1.68,86)),true);
  for(const [at,range] of [[forest,18],[lab,21],[reef,20],[atrium,22],[mid,26],[below,27],[east,27],[north,29]]){
    const event={type:'step',position:point(at)};
    assert.equal(map.playFootfall(event,e=>e).range,range);
    map.playFootfall({...event,walking:true},()=>assert.fail('audible walk at '+at));
  }
});
test('Both solo rescues preserve both hostages and the atrium trigger',()=>{
  for(const [variant,team] of [['abyss_pipe_extract','OPS'],['abyss_catwalk_lockdown','MRC']]){
    const mission=abyssMap(game,'hostage',variant);
    assert.equal(mission.missionTeam,team);
    assert.equal(mission.hostages.length,2);
    assert.ok(mission.rescueZones.some(zone=>CZ.contains(zone,mission.rescueGoal)));
    for(const h of mission.hostages){
      assert.ok(physics.canStand(vector(h),2.1,.32));
      assert.ok(physics.nav.findPath(vector(h),vector(mission.rescueGoal))?.length);
      assert.ok(physics.nav.findPath(vector(mission.rescueGoal),vector(h))?.length);
    }
    const match=CZ.createMatch({config:MATCH_ROUND_CONFIG,map:mission,mode:'hostage',playerTeam:team,seed:18});
    assert.equal(match.buy('human','smoke_grenade'),true);
  }
});
test('Guards hold two per wing and rotate to the appropriate cutoffs only after pickup',()=>{
  const rescue=abyssMap(game,'hostage','hostage');
  const players=Array.from({length:5},(_,id)=>({id,team:'MRC'}));
  const hostages=[{},{}],match={state:{players,objective:{hostages}}};
  const orders=abyssBots({match,map:rescue,nav:physics.nav});
  const posts=()=>players.map(bot=>orders.objective(bot).position);
  const [w1,w2,mid,e1,e2]=rescue.guardPositions;
  const [falls,tunnel,pump]=rescue.intercept;
  assert.deepEqual(posts(),[w1,w2,mid,e1,e2]);
  hostages[0].leader='escort';
  assert.deepEqual(posts(),[w1,w2,tunnel,falls,e2]);
  hostages[0].rescued=true;
  hostages[1].leader='escort';
  assert.deepEqual(posts(),[w1,pump,tunnel,e1,e2]);
  hostages[1].leader=null;
  assert.deepEqual(posts(),rescue.guardPositions);
});

// Survey routes independently of the room-centre clearance walks above.
// Find paths from both ends and skip intermediate grid points only if the
// layered navigation solver confirms a straight walk. A path still has to
// work under actual acceleration and collision at 60 Hz.
function timedRoute(points,weapon) {
  const stops=points.map(p=>new Vector3(...p));
  function walk(from,to) {
    const path=[from,...physics.nav.findPath(from,to,{profile:'direct'}),to];
    const result=[from];
    for(let i=0;i<path.length-1;){
      let j=path.length-1;
      while(j>i+1&&!physics.nav.clearLine(path[i],path[j]))j--;
      result.push(path[j]);
      i=j;
    }
    return result;
  }
  const paths=[false,true].map(reverse=>stops.slice(1).flatMap((end,i)=>{
    const start=stops[i];
    const path=reverse?walk(end,start).reverse():walk(start,end);
    return path.slice(1);
  }));
  const movement=createHumanMovement({physics,players:[]});
  function attempt(path,turn) {
    const actor={weapon,position:point(points[0])};
    movement.reset(actor);
    let ticks=0,metres=0,horizontal=0;
    for(const target of path) {
      let closest=Infinity,last=ticks;
      const reach=stops.includes(target) ? .18 : turn;
      while(true){
        const p=actor.position;
        const d=Math.hypot(target.x-p.x,target.z-p.z);
        if(d<reach&&Math.abs(p.y-target.y)<.26)break;
        if(d<closest-.002){closest=d;last=ticks;}
        if(ticks-last>33||ticks>1800)return null;
        actor.yaw=Math.atan2(target.x-p.x,target.z-p.z);
        movement.move(actor,{forward:1,right:0,jump:false,walk:false,crouch:false},1/60);
        ticks++;
        const step=Math.hypot(actor.position.x-p.x,actor.position.z-p.z);
        const rise=Math.abs(actor.position.y-p.y);
        assert.ok(step<=.2&&rise<=.46);
        horizontal+=step;
        metres+=Math.hypot(step,rise);
      }
    }
    return {seconds:ticks/60,metres,horizontal};
  }
  let best;
  for(const reach of [.18,.45,.65]) {
    for(const path of paths) {
      const run=attempt(path,reach);
      if(run&&(!best||run.seconds<best.seconds||run.seconds===best.seconds&&run.metres<best.metres))best=run;
    }
    // A sprint within 130 ms of the horizontal speed limit needs no further corner trials.
    if(best&&best.seconds-best.horizontal/CZ.movement.speed(weapon,false,false,false,false)<.13)break;
  }
  assert.ok(best,'No completed run through '+JSON.stringify(points));
  return best;
}


test('Opening survey from each spawn, knife equipped',t=>{
  const {spawns}=abyssMap(game,'hostage');
  for(const [team,starts] of Object.entries(spawns)){
    for(const [i,p] of starts.entries()){
      const start=vector(p).toArray();
      const stops=i===0?[lab,reef,[17,0,69],[14,1.5,50],[49,.5,36],[81.8,2,36]]:[lab,reef];
      const measured=stops.map(goal=>timedRoute([start,goal],'combat_knife'));
      const targets=team==='MRC'?[5.2,7.3]:[13.4,13.5];
      targets.forEach((target,j)=>assert.ok(Math.abs(target-measured[j].seconds)<=.5,team+' '+i+' to H'+(j+1)));
      if(team==='MRC'){
        const ratio=measured[0].metres/measured[1].metres;
        assert.ok(ratio>=.65&&ratio<=.8);
      }
      t.diagnostic(team+' '+i+' '+measured.map(m=>m.seconds.toFixed(2)).join(' / ')+' s · H1/H2 '+(measured[0].metres/measured[1].metres).toFixed(3));
    }
  }
  const rotation=timedRoute([lab,reef],'combat_knife');
  assert.ok(rotation.seconds>=11.5&&Math.abs(rotation.seconds-12.5)<=.6);
  t.diagnostic('Rotation '+JSON.stringify(rotation));
});
