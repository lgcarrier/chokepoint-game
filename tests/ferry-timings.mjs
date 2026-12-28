import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { ferryLayout, ferryCollision } from '../maps/official/ferry/layout.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import '../engine/rules/buy.js';

const layout=ferryLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.ferry),1.8);
ferryCollision(physics,layout);
const {A,B}=layout.siteGoals,{mid,engine}=layout.anchors;
const knife='combat_knife',rifles={OPS:'kestrel_m4',MRC:'kz_47'};
const input={forward:1,right:0,jump:false,walk:false,crouch:false};

// A choke is the opening in the actual bulkhead, not the lane's anchor.
function door(to,back) {
  const {x,y,z}=layout.doors.find(d=>d.to===to&&d.back===back);
  return [x,y,z];
}

// The grid planner may break ties differently from either end. Trim each
// candidate only where the layered nav solver accepts a direct walk.
function route(from,to) {
  const nodes=physics.nav.findPath(from,to,{profile:'direct'});
  assert.ok(nodes,'No route to '+to.toArray());
  const path=[from,...nodes,to],result=[from];
  for(let i=0;i<path.length-1;){
    let j=path.length-1;
    while(j>i+1&&!physics.nav.clearLine(path[i],path[j]))j--;
    result.push(path[j]);
    i=j;
  }
  return result;
}

// Start standing at rest. Carry velocity through turns with no jumping,
// strafing or teleporting. Reject a stalled trial or a wrong-deck arrival.
function run(path,weapon,turn) {
  const {x,y,z}=path[0],actor={weapon,position:{x,y,z}};
  const movement=createHumanMovement({physics,players:[]});
  movement.reset(actor);
  let ticks=0,metres=0;
  for(const target of path.slice(1)){
    const reach=target===path.at(-1) ? .18 : turn;
    let closest=Infinity,last=ticks;
    while(true){
      const p=actor.position,d=Math.hypot(target.x-p.x,target.z-p.z);
      if(d<reach&&Math.abs(target.y-p.y)<.25)break;
      if(d<closest-.002){closest=d;last=ticks;}
      if(ticks-last>40||ticks>2100)return null;
      actor.yaw=Math.atan2(target.x-p.x,target.z-p.z);
      movement.move(actor,input,1/60);
      ticks++;
      const step=Math.hypot(actor.position.x-p.x,actor.position.z-p.z),rise=Math.abs(actor.position.y-p.y);
      assert.ok(step<=.2&&rise<=.46,'Unexpected displacement at '+JSON.stringify(p));
      metres+=Math.hypot(step,rise);
    }
  }
  return {seconds:ticks/60,metres};
}

// Fastest completed trial of the sampled paths, not a theoretical optimum.
function measure(start,goal,team) {
  const a=new Vector3(...start),b=new Vector3(...goal);
  const paths=[route(a,b),route(b,a).reverse()];
  function fastest(weapon) {
    let best;
    for(const path of paths)for(const turn of [.18,.45,.65]){
      const trial=run(path,weapon,turn);
      if(trial&&(!best||trial.seconds<best.seconds||trial.seconds===best.seconds&&trial.metres<best.metres))best=trial;
    }
    assert.ok(best,'No completed '+weapon+' run from '+start+' to '+goal);
    return best;
  }
  return {...fastest(knife),rifle:fastest(rifles[team]).seconds};
}

// Compare knife times to the original draft and report both
// loadouts. Run node tests/ferry-timings.mjs --strict-targets for balance QA.
test('Ferry unopposed first-slot arrivals, rotation and lower flank at 60 Hz',t=>{
  const misses=[];
  function check(ok,label,required=false) {
    if(!ok)misses.push(label);
    t.diagnostic((ok?'IN RANGE ':'MISSED ')+label);
    if(required)assert.ok(ok,label);
  }
  t.diagnostic(Object.entries({knife,...rifles}).map(([id,weapon])=>
    id+' '+weapon+' '+CZ.movement.speed(weapon,false,false,false,false).toFixed(3)+' m/s').join(', '));
  function compare(team,label,start,end,target,tolerance=.5) {
    const result=measure(start,end,team),delta=result.seconds-target;
    check(Math.abs(delta)<=tolerance+1e-8,team+' '+label+' '+result.metres.toFixed(1)+' m, knife '+
      result.seconds.toFixed(2)+' s, rifle '+result.rifle.toFixed(2)+' s, knife target '+target.toFixed(1)+
      ' ± '+tolerance+' s, Δ '+(delta>0?'+':'')+delta.toFixed(2)+' s');
    return result;
  }
  for(const team of ['OPS','MRC']){
    const start=layout.spawns[team][0],ops=team==='OPS';
    const a=compare(team,'A',start,A,ops?5.2:13.5);
    const b=compare(team,'B',start,B,ops?7.3:13.6);
    compare(team,'port lounge door',start,door('A','long'),ops?7.8:9.3);
    compare(team,'atrium',start,mid,ops?4.2:8.3);
    compare(team,'vehicle bulkhead',start,door('B','stern'),ops?7.3:9.6);
    if(ops){
      const ratio=a.metres/b.metres;
      assert.ok(ratio>=.65&&ratio<=.80,'Bridge approaches to A and B drifted out of proportion');
      check(ratio>=.65&&ratio<=.80,'OPS A/B distance ratio '+ratio.toFixed(3)+' (target 0.65–0.80)',true);
    }
  }
  const direct=compare('OPS','A → B',A,B,12.4,.6);
  compare('MRC','engine room → A',engine,A,12.6,.6);
  const reverse=measure(B,A,'OPS');
  t.diagnostic('OPS B → A knife '+reverse.seconds.toFixed(2)+' s, rifle '+reverse.rifle.toFixed(2)+' s');
  const rotation=Math.min(direct.seconds,reverse.seconds);
  assert.ok(rotation>=11.5,'Rotation below the 11.5 s minimum');
  check(rotation>=11.5,'Shortest measured rotation '+rotation.toFixed(2)+' s (minimum 11.5 s)',true);
  t.diagnostic(misses.length+' of 14 draft balance checks outside target');
  if(process.argv.includes('--strict-targets'))assert.deepEqual(misses,[]);
});
