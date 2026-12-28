import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { ferryLayout, ferryCollision } from '../maps/official/ferry/layout.js';
import { createFerryMap } from '../maps/official/ferry/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import { observeGameplaySound } from '../engine/simulation/sounds.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=ferryLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.ferry),1.8);
const game={physics,level:{layout,...ferryCollision(physics,layout)}};
const map=createFerryMap(game,'defusal','defusal');
const surfaces=createDefusalPlantSurfaces(game,map);
const point=([x,y,z])=>({x,y,z});
const vector=p=>new Vector3(p.x,p.y,p.z);
const up=new Vector3(0,1,0);

// Independently trace the doors shown in the passenger ferry drawing, including
// intermediate landings. A path between zone centres can take a different flight.
const U=3.8,L=-3.5,H=7.6;
const stern=[8,0,28],bridge=[78,H,21],A=[46,U,18],B=[77,0,27],mid=[61,U,24.5],
  long=[36,U,10],short=[60,U,14],starboard=[65,U,37],lane=[48,0,34.8],engine=[53,L,30];
const landing=[[63,U,26.4],[68.5,U,26.4],[68.5,U,28.8],[55,0,28.8]];
const routes={
  'bridge short':[bridge,[75,H,14],short],
  'short A':[short,[53,U,15],A],
  'bridge mid':[bridge,[75,H,24],mid],
  'bridge starboard':[bridge,[80,H,30.6],[75,H,33.8],[62,U,33.8],[62,U,38],starboard],
  'starboard B':[starboard,[66,U,37.2],[79,0,37.2],[79,0,30.5],B],
  'A mid':[A,[46,U,24.6],mid],
  'mid B':[mid,...landing,[55,0,23],[60,0,22],[60,0,15.8],[80,0,15.8],[80,0,18.9],
    [74,0,18.9],[75,0,23],B],
  'mid engine':[mid,...landing,[54,0,26.4],[40,L,26.4],[40,L,28.9],[44,L,28.9],engine],
  'engine B':[engine,[53,L,21.4],[74,0,21.4],[75,0,23],B],
  'stern long':[stern,[25.6,0,15],[25.6,0,10.3],[12,U,10.3],[12,U,14.4],[29,U,14.4],[29,U,10],long],
  'long A':[long,[40.7,U,10],[40.7,U,15],A],
  'stern lane':[stern,[15,0,32],[29,0,35.6],[44,0,35.6],lane],
  'lane engine':[lane,[44,0,35.6],[30.5,0,35.6],[30.5,0,31.4],[44,L,31.4],engine],
  'lane B':[lane,[63,0,35.4],[72,0,34],B]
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

test('Ferry connects all ten zones through the fourteen specified portals in both directions',t=>{
  assert.deepEqual(layout.connections.map(c=>c.from+' '+c.to).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...new Set(Object.keys(routes).flatMap(k=>k.split(' ')))].sort());
  assert.deepEqual(layout.siteGoals,{A,B});
  let minimum=Infinity;
  for(const path of Object.values(routes))for(const direction of [path,path.toReversed()]) {
    const {clearance}=run(direction);
    minimum=Math.min(minimum,clearance);
  }
  t.diagnostic('Minimum overhead clearance across all 28 runs '+minimum.toFixed(2)+' m');
});

test('The entire navigation graph, both teams and both objective floors are connected and safe',t=>{
  const {navNodes,navTiming}=physics.matchDebug.stats();
  assert.equal(navTiming.components,1);
  for(const start of [bridge,stern])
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
  assert.ok(!CZ.contains(map.sites.B,{x:77,y:3.8,z:27}));
});

test('Rescue locations and both solo missions use the correct objectives and buy zones',()=>{
  const rescue=createFerryMap(game,'hostage','hostage');
  assert.equal(rescue.hostages.length,4);
  const session=CZ.createMatch({config:MATCH_ROUND_CONFIG,map:rescue,mode:'hostage',playerTeam:'OPS',seed:18});
  const cast=session.state.objective.hostages.map(h=>h.skin);
  assert.equal(new Set(cast).size,4);
  assert.ok(cast.some(skin=>rescue.hostageCast.theme.includes(skin)));
  assert.ok(rescue.rescueZones.some(zone=>CZ.contains(zone,rescue.rescueGoal)));
  for(const h of rescue.hostages) {
    assert.ok(physics.canStand(vector(h),2.1,.32));
    assert.ok(physics.nav.findPath(vector(h),vector(rescue.rescueGoal))?.length);
    assert.ok(physics.nav.findPath(vector(rescue.rescueGoal),vector(h))?.length);
  }
  for(const [variant,team] of [['ferry_bridge_watch','OPS'],['ferry_stern_breach','MRC']]) {
    const mission=createFerryMap(game,'defusal',variant);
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

test('Steel decks separate stacked rooms, exposure and footstep sounds',()=>{
  const probes=[
    [stern,22,'metal'],[A,21,'stone'],[B,25,'metal'],[[19,U/2,10.3],28,'vent'],[engine,29,'grate']
  ];
  for(const [pos,radius,material] of probes){
    const step={type:'step',position:point(pos),loudness:1.08};
    let observed;
    map.playFootfall(step,event=>{
      assert.equal(event.audioMaterial,material);
      if(pos===engine)assert.equal(event.eqProfile,'stone_vault');
      if(pos===B)assert.equal(event.eqProfile,'glass_gallery');
      observeGameplaySound({observeSound:s=>observed=s},'live',event,event.position);
    });
    assert.ok(Math.abs(observed.radius-radius)<1e-6);
    map.playFootfall({...step,walking:true},()=>assert.fail('Walking must be silent'));
  }
  for(const [x,z,low,high] of [[53,30,L,0],[78,23,0,H],[46,18,L,U]]) {
    const a=new Vector3(x,low+1.68,z),b=new Vector3(x,high+1.68,z);
    assert.ok(!physics.lineOfSight(a,b));
    assert.ok(!physics.lineOfSight(b,a));
  }
  for(const [pos,height] of [[A,3.35],[B,3.5],[engine,3.2],[stern,null],[bridge,null]]){
    const roof=physics.raycast(new Vector3(...pos).addScaledVector(up,.07),up,16);
    if(height==null)assert.ok(!roof);
    else assert.ok(Math.abs(roof.dist+.07-height)<.01,'Unexpected overhead at '+pos);
  }
});

test('Opening orders cover both sites and Mid, then release to normal objective play',()=>{
  const players=['OPS','MRC'].flatMap(team=>Array.from({length:5},(_,i)=>({
    id:team+i,team,position:map.spawns[team][i]})));
  for(const [site,seed,lanes] of [['A',2,['port','port','port','mid','mid']],
    ['B',2,Array(5).fill('cars')],['B',1,['engine','engine','cars','cars','cars']]]){
    const match={state:{players,objective:{},remaining:80,roundElapsed:5}};
    const assign=map.createOpening({match,site,round:1,seed});
    const guards=players.slice(0,5).map(bot=>assign(bot).position);
    assert.equal(guards.filter(p=>p.x<54&&p.y>3).length,2);
    assert.equal(guards.filter(p=>p.x>=54&&p.y>3).length,1);
    assert.equal(guards.filter(p=>p.y<.1).length,2);
    assert.deepEqual(players.slice(5).map(bot=>assign(bot).role).sort(),lanes.map(id=>'ferry-'+id).sort());
    for(const bot of [players[0],players[8]]){
      const target=assign(bot).position;
      assert.equal(assign(bot,{navStatus:{state:'failed',target}}),null);
      assert.equal(assign(bot),null);
    }
    match.state.objective.planted=true;
    for(const player of players)assert.equal(assign(player),null);
  }
});
