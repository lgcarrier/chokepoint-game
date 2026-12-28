import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { betonLayout, betonCollision } from '../maps/official/beton/layout.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import '../engine/rules/buy.js';

const layout=betonLayout(), physics=addTrianglePhysics(createBoxPhysics(worlds.beton),1.8);
betonCollision(physics,layout);
const {A,B,garage,sky}=layout.anchors;
const gate=[18,7.5,46],front=[78,7.5,44];
const knife='combat_knife',rifles={OPS:'kestrel_m4',MRC:'kz_47'};
const input={forward:1,right:0,jump:false,walk:false,crouch:false};
const speed=weapon=>CZ.movement.speed(weapon,false,false,false,false);

// A* can break ties differently from each end. Compare both candidates
// after cutting corners only where the native layered solver allows it.
function routes(points) {
  const stops=points.map(p=>new Vector3(...p));
  function leg(a,b) {
    const nodes=physics.nav.findPath(a,b,{profile:'direct'});
    assert.ok(nodes,'Unreachable checkpoint '+b.toArray());
    const path=[a,...nodes,b],result=[a];
    for(let i=0;i<path.length-1;){
      let j=path.length-1;
      while(j>i+1&&!physics.nav.clearLine(path[i],path[j]))j--;
      result.push(path[j]);
      i=j;
    }
    return result;
  }
  return [false,true].map(reverse=>stops.slice(1).flatMap((to,i)=>{
    const from=stops[i],path=reverse?leg(to,from).reverse():leg(from,to);
    return path.slice(1).map(p=>({p,checkpoint:p===to}));
  }));
}

// A stationary player starts running on the first live tick, carrying
// velocity through turns. Timings exclude buying, bots, firing and planting.
function sprint([x,y,z],path,weapon,turn) {
  const actor={weapon,position:{x,y,z}},movement=createHumanMovement({physics,players:[]});
  movement.reset(actor);
  let ticks=0,metres=0;
  for(const {p,checkpoint} of path) {
    let closest=Infinity,last=ticks;
    while(true){
      const from=actor.position,d=Math.hypot(p.x-from.x,p.z-from.z);
      if(d<(checkpoint ? .18 : turn)&&Math.abs(from.y-p.y)<.25)break;
      if(d<closest-.002){closest=d;last=ticks;}
      if(ticks-last>40||ticks>2100)return null;
      actor.yaw=Math.atan2(p.x-from.x,p.z-from.z);
      movement.move(actor,input,1/60);
      ticks++;
      const displacement=Math.hypot(actor.position.x-from.x,actor.position.y-from.y,actor.position.z-from.z);
      assert.ok(displacement<.46,'Unexpected displacement at '+JSON.stringify(from));
      metres+=displacement;
    }
  }
  return {seconds:ticks/60,metres};
}

function measure(points,team) {
  const paths=routes(points);
  function fastest(weapon) {
    let best;
    for(const path of paths)for(const turn of [.18,.48,.72]){
      const run=sprint(points[0],path,weapon,turn);
      if(run&&(!best||run.seconds<best.seconds||run.seconds===best.seconds&&run.metres<best.metres))best=run;
    }
    assert.ok(best,'No sprint completed through '+JSON.stringify(points));
    return best;
  }
  return {...fastest(knife),rifle:fastest(rifles[team]).seconds};
}

// Clock first-slot runs to site centres and the top of each stair, excluding
// buying and firefights. Keep draft deviations visible on every test run.
test('Béton route timings at native speed',t=>{
  const misses=[];
  t.diagnostic(Object.entries({knife,...rifles}).map(([id,weapon])=>
    id+' '+weapon+' '+speed(weapon).toFixed(3)+' m/s').join(', '));
  function compare(name,team,points,target,tolerance=.5){
    const run=measure(points,team),difference=run.seconds-target;
    if(Math.abs(difference)>tolerance+1e-8)misses.push(name);
    t.diagnostic(name+' '+run.metres.toFixed(1)+' m, knife '+run.seconds.toFixed(2)+' s, rifle '+run.rifle.toFixed(2)+
      ' s, target '+target.toFixed(1)+' ± '+tolerance+' s, Δ '+(difference>0?'+':'')+difference.toFixed(2)+' s');
    return run;
  }
  for(const team of ['OPS','MRC']){
    const start=layout.spawns[team][0],ops=team==='OPS';
    const a=compare(team+' A',team,[start,A],ops?5.2:13.6);
    const b=compare(team+' B',team,[start,B],ops?7.3:13.8);
    compare(team+' garden stair',team,[start,gate],ops?7.8:9.4);
    compare(team+' skybridge',team,[start,sky],ops?4.3:8.5);
    compare(team+' east exit',team,[start,front],ops?7.3:9.8);
    if(ops){
      const ratio=a.metres/b.metres;
      t.diagnostic('OPS A/B distance ratio '+ratio.toFixed(3));
      if(ratio<.65||ratio>.8)misses.push('ratio');
    }
  }
  const rotation=compare('A → B','OPS',[A,B],12.4,.6);
  compare('Garage → court → A','MRC',[garage,[52,3.5,53],sky,A],12.7,.6);
  if(Math.min(rotation.seconds,measure([B,A],'OPS').seconds)<11.5)misses.push('minimum rotation');
  t.diagnostic('Outside draft targets: '+misses.length);
  assert.deepEqual(misses,[]);
});
