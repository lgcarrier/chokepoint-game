import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { stationLayout, stationCollision } from '../maps/official/line42/layout.js';
import { createStationMap } from '../maps/official/line42/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=stationLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.line42),1.8);
const game={physics,level:{layout,...stationCollision(physics,layout)}};
const map=createStationMap(game,'defusal','defusal');
const surfaces=createDefusalPlantSurfaces(game,map);
const point=([x,y,z])=>({x,y,z});
const vector=p=>new Vector3(p.x,p.y,p.z);
const up=new Vector3(0,1,0);

// Independent survey from the cutaway. Each route crosses its own threshold,
// even where the graph can get to the same endpoint via a different lane.
const U=-4,L=-8.5;
const street=[47.5,0,10],tickets=[47.5,U,38.7],gate=[30,U,38.7],A=[14.4,U,40.65];
const west=[22,L,70.8],tube=[40,L,64.7],mid=[47.5,L,54.5],east=[82,U,35.6];
const B=[67.65,L,71.05],transfer=[62,L,83.4],control=[39.5,L,79.5];
const eastFoot=[81.8,L,49.8],arch=[56,L,54.5],reader=[52.5,U,34];
const aroundLockers=[[28.7,U,32],[25.8,U,29],[22,U,29],[18.6,U,34.6]];
const roundReturn=[[23.3,L,70.8],[25.55,L,70.8],[25.55,L,64.7]];
const roundShelter=[[56,L,64.7],[59,L,70],[59,L,73.75],[61.8,L,73.75]];
const routes={
  'street tickets':[street,[47.5,0,19.5],[48.8,U,30.5],[52.5,U,32.65],reader,[52.5,U,35.6],tickets],
  'tickets A':[tickets,gate,...aroundLockers,A],
  'tickets mid':[tickets,mid],
  'tickets east':[tickets,[64,U,38.6],[72,U,35.8],east],
  'east B':[east,eastFoot,[82,L,68],[70,L,68],B],
  'mid B':[mid,arch,[63.7,L,62.15],[71.6,L,62.5],[71.6,L,65.4],B],
  'A west':[A,[21.5,U,52],west],
  'west tube':[west,...roundReturn,tube],
  'tube B':[tube,...roundShelter,B],
  'control west':[control,[39.5,L,71.5],[27.5,L,71.5],west],
  'control transfer':[control,[49,L,83.4],transfer],
  'transfer B':[transfer,[62,L,74],B],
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
      if(roof)clearance=Math.min(clearance,roof.dist+.04);
      assert.ok(clearance>=2.10-1e-5,'Low headroom '+clearance+' at '+feet.toArray());
    }
    assert.ok(Math.abs(actor.position.y-y)<.16,'Wrong layer at '+[x,y,z]);
  }
  return {seconds:ticks/60,metres,clearance};
}

test('Line 42 connects all ten zones through the twelve specified portals in both directions',t=>{
  assert.deepEqual(layout.connections.map(c=>c.from+' '+c.to).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...new Set(Object.keys(routes).flatMap(k=>k.split(' ')))].sort());
  assert.deepEqual(layout.siteGoals,{A,B});
  let minimum=Infinity;
  for(const path of Object.values(routes))for(const direction of [path,path.toReversed()]) {
    const {clearance}=run(direction);
    minimum=Math.min(minimum,clearance);
  }
  t.diagnostic('Minimum overhead clearance across all 24 runs '+minimum.toFixed(2)+' m');
});

test('All three open gates work both ways and an escort can turn past the partition',()=>{
  for(const x of [52.5,55,57.5]){
    const path=[[x,U,32.5],[x,U,36]];
    run(path);
    run(path.toReversed());
  }
  // Replay the corner where the leader waited for a hostage against a reader.
  const nav=createMatchRoundNav({...game,THREE:{Vector3}},createStationMap(game,'hostage','hostage'),{tactical:true});
  const actor={id:'hostage-2',position:{x:51.461,y:U,z:32.925},onGround:true};
  const leader={x:52.375,y:U,z:39.108};
  for(let i=0;i<240&&CZ.distance(actor.position,leader)>1.2;i++)
    actor.position=nav.movePlayer(actor,leader,1/60,4.9);
  assert.ok(CZ.distance(actor.position,leader)<1.3);
});

test('The right escalator overlooks the west landing without exposing the entire platform',()=>{
  const top=new Vector3(49.75,U+1.68,41.7);
  assert.ok(physics.lineOfSight(top,new Vector3(58,L+1.68,56)));
  assert.equal(physics.lineOfSight(top,new Vector3(62,L+1.68,56)),false);
});

test('Both platforms connect via three paired train doorways and the elevated crossing',()=>{
  const crossings=[[[66,L,62.5],[66,-5.2,51],[86,-5.2,51],[86,L,62.5]]];
  for(const z of [54,61,68])crossings.push([[71,L,z],[74,-8.14,z],[78,-8.14,z],[81,L,z]]);
  for(const x of [45,47.5,50])crossings.push([[x,U,40],[x,L,53]]);
  for(const route of crossings) {
    run(route);
    run(route.toReversed());
  }
  const train=new Vector3(74,-8.14,51),bridge=new Vector3(74,-5.2,51);
  assert.equal(physics.lineOfSight(train,bridge),false);
  for(const p of [train,bridge]) {
    assert.ok(Math.abs(physics.groundHeight(p.x,p.z,p.y+.1)-p.y)<.001);
    assert.ok(Math.abs(physics.matchDebug.nearestNav(...p.toArray()).y-p.y)<.001);
  }
  assert.ok(physics.nav.findPath(train,bridge)?.length);
});

test('The entire navigation graph, both teams and both objective floors are connected and safe',t=>{
  const {navNodes,navTiming}=physics.matchDebug.stats();
  assert.equal(navTiming.components,1);
  for(const start of [control,street])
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
  assert.ok(!CZ.contains(map.sites.B,{x:66,y:-5.2,z:57}));
});

test('Rescue locations and both solo missions use the correct objectives and buy zones',()=>{
  const rescue=createStationMap(game,'hostage','hostage');
  assert.equal(rescue.hostages.length,4);
  assert.ok(rescue.rescueZones.some(zone=>CZ.contains(zone,rescue.rescueGoal)));
  for(const h of rescue.hostages) {
    assert.ok(physics.canStand(vector(h),2.1,.32));
    assert.ok(physics.nav.findPath(vector(h),vector(rescue.rescueGoal))?.length);
    assert.ok(physics.nav.findPath(vector(rescue.rescueGoal),vector(h))?.length);
  }
  for(const [variant,team] of [['line42_platform_hold','OPS'],['line42_turnstile_breach','MRC']]) {
    const mission=createStationMap(game,'defusal',variant);
    assert.equal(mission.missionTeam,team);
    assert.deepEqual(Object.keys(mission.sites),['B']);
    const spawn=mission.spawns[team][0];
    assert.ok(mission.buyZones[team].some(zone=>CZ.contains(zone,spawn)));
    assert.ok(physics.nav.findPath(vector(spawn),vector(mission.siteGoals.B))?.length);
    const match=CZ.createMatch({config:MATCH_ROUND_CONFIG,map:mission,mode:'defusal',playerTeam:team,seed:18});
    assert.equal(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'),true);
    match.tick(1/60,{},match.state.freezeRemaining);
    mission.onLive?.(match);
    if(team==='MRC')assert.equal(match.state.objective.carrier,match.getPlayer('human').id);
  }
});

test('Footsteps distinguish the stacked train deck, tiled hall, street, control room and service tube',()=>{
  for(const [at,range] of [[street,18],[tickets,26],[control,20],[tube,29],
      [[47.5,-6.25,47],28],[[74,-8.14,51],25],[[74,-5.2,51],28]]) {
    const event={type:'step',position:point(at)};
    assert.equal(map.playFootfall(event,e=>e).range,range);
    map.playFootfall({...event,walking:true},()=>assert.fail('audible walking at '+at));
  }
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

test('Line 42 controls opening times at both objectives from all ten spawns',t=>{
  const knife='combat_knife';
  for(const [team,spawns] of Object.entries(map.spawns)){
    const ops=team==='OPS',rifle=ops?'kestrel_m4':'kz_47';
    const measure=(route,label,first)=>{
      const result=timedRoute(route,knife);
      if(first)t.diagnostic(team+' '+label+'  '+result.metres.toFixed(1)+' m, knife '+
        result.seconds.toFixed(2)+' s, rifle '+timedRoute(route,rifle).seconds.toFixed(2)+' s');
      return result;
    };
    for(const [index,spawn] of spawns.entries()){
      const start=vector(spawn).toArray();
      const a=measure([start,A],'A',!index),b=measure([start,B],'B',!index);
      const tolerance=(ops || index===0) ? .5 : 1;
      assert.ok(Math.abs(a.seconds-(ops?5.2:13.4))<=tolerance,team+' '+index+' A '+a.seconds);
      assert.ok(Math.abs(b.seconds-(ops?7.3:13.6))<=tolerance,team+' '+index+' B '+b.seconds);
      if(ops){
        const ratio=a.metres/b.metres;
        assert.ok(ratio>=.65&&ratio<=.80,'Spec Ops A/B distance ratio '+ratio);
      }
      if(!index)for(const [name,target] of Object.entries({gate,mid,eastFoot}))measure([start,target],name,true);
    }
  }
});

test('Line 42 keeps both rotations and the return through Control above 11.5 seconds',t=>{
  for(const [name,path] of Object.entries({
    direct:[A,B],tube:[A,tube,B],concourse:[A,gate,mid,B],control:[A,control,B],flank:[arch,tube,A],
  })){
    const fastest=timedRoute(path,'combat_knife');
    const rifle=timedRoute(path,name==='flank'?'kz_47':'kestrel_m4');
    t.diagnostic(name+'  '+fastest.metres.toFixed(1)+' m, knife '+fastest.seconds.toFixed(2)+' s, rifle '+rifle.seconds.toFixed(2)+' s');
    assert.ok(fastest.seconds>=11.5,name+' shortcut');
    if(name==='direct'||name==='tube')assert.ok(Math.abs(fastest.seconds-12.5)<=.6);
  }
});
