import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Vector3 } from '../vendor/three/three.module.min.js';
import '../engine/simulation/hit-volumes.js';
import { createMatchBotCombat } from '../engine/bots/combat.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { operatorBaseRow, operatorRow } from '../engine/simulation/operator-frames.js';
import { operatorPart } from '../engine/simulation/operator-shapes.js';
import { operatorPivot } from '../engine/sprites/operator-pose.js';

// Avoid exact half-pixel tangencies that round either way after rotation.
const sampleOffset = .501;

// Shoot at a native pixel on the renderer's actual YXZ quad. Keep the
// transform independent of the simulation's inverse projection.
function scene(variant, clip, frame, view, degrees) {
  const pivot = operatorPivot(clip,frame+1);
  const pitch = degrees*Math.PI/180;
  const facing = Math.abs(degrees)===90 ? 0 : .71;
  const flat = Math.abs(degrees)===90 ? 0 : 6*Math.cos(pitch);
  const eye = new Vector3(flat*Math.sin(facing),pivot+6*Math.sin(pitch),flat*Math.cos(facing));
  const position = new Vector3(2.4,3.15,-4.7);
  eye.add(position);
  const actor = {id:'op', alive:true, skin:'gi_7', weapon:variant, position,
    yaw:facing-view*Math.PI/4, crouching:pivot===.63, operatorRow:operatorRow(variant,clip,frame)};
  assert.ok(actor.operatorRow!=null, `${variant}/${clip}/${frame}`);
  const tilt = Math.sign(degrees)*Math.max(0,Math.abs(degrees)-69)*Math.PI/180;
  const rotation = new Euler(-tilt,facing,0,'YXZ');
  const centre = position.clone().add(new Vector3(0, (.92-.5)*2.25, 0));
  function aim(x,y) {
    return new Vector3(x-192,128-y,0).multiplyScalar(2.25/256)
      .applyEuler(rotation).add(centre).sub(eye);
  }
  return {actor,eye,aim};
}

test('Inclined and vertical shots follow the visible frame, including gaps and asymmetric profiles',()=>{
  const poses = [
    ['unarmed','idle',1], ['moretti_twin_40','crouchWalkFireLeft',3],
    ['smoke_grenade','jumpThrow',2], ['combat_knife','runFire',12],
    ['defusal_kit','objectiveRaisedKneeling',1], ['ballistic_shield','raisedCrouch',1],
    ['kestrel_m4_suppressed','crouchJumpReload',6], ['rh_45_covert','walkHit',5],
  ];
  for (const degrees of [-90,-87,-76,-69,-43,0,43,69,76,87,90]) {
    const groups = new Set();
    for (const pose of poses) for (let view=0; view<8; view++) {
      const {actor,eye,aim} = scene(...pose,view,degrees);
      // Live seats use the resident drawing for a deferred moving action.
      const row = operatorBaseRow(actor.operatorRow);
      for (let y=12+sampleOffset; y<244; y+=11) for (let x=96+sampleOffset; x<294; x+=9) {
        const expected = operatorPart(row,view,x,y);
        groups.add(expected);
        const hit = CZ.firstBodyOnRay(eye,aim(x,y).normalize(),10,[actor]);
        assert.equal(hit?.part,expected,`${pose} view ${view} pitch ${degrees} at ${x},${y}`);
      }
    }
    assert.deepEqual(groups,new Set([undefined,'head','chest','stomach','leg']));
  }
});

test('Cover limits inclined shots and wall exits keep the original eye and screen axes',()=>{
  for (const degrees of [-82,47,79]) {
    const view = 6;
    const {actor,eye,aim} = scene('kestrel_m4','crouchWalk',3,view,degrees);
    let contacts = 0;
    for (let y=74+sampleOffset; y<239; y+=7) for (let x=115+sampleOffset; x<270; x+=7) {
      const dir = aim(x,y);
      const distance = dir.length();
      dir.normalize();
      const exit = eye.clone().addScaledVector(dir,distance-1);
      const expected = operatorPart(actor.operatorRow,view,x,y);
      const trace = limit=>CZ.firstBodyOnRay(exit,dir,limit,[actor],null,false,undefined,eye);
      assert.equal(trace(.5),null);
      const hit = trace(1.1);
      assert.equal(hit?.part,expected,`exit pitch ${degrees} at ${x},${y}`);
      if (!hit) continue;
      const direct = CZ.firstBodyOnRay(eye,dir,distance+.1,[actor]);
      assert.ok(Math.abs(direct.dist-(distance-1+hit.dist))<1e-7);
      contacts++;
    }
    assert.ok(contacts>0);
  }
});

test('A bot directly above or below can see and hit an exposed side of the frame',()=>{
  for (const pitch of [-90,90]) {
    const {actor,eye} = scene('unarmed','idle',0,0,pitch);
    const observer = {id:'observer',position:eye,team:'MRC',weapon:'kestrel_m4'};
    const state = {players:[actor],objective:{}};
    const volumes = CZ.createRoundHitVolumes({Vector3},()=>({state}));
    actor.team = 'OPS';
    volumes.reset();
    const eyeHeight = ()=>0;
    const clear = (_,to)=>to.x>actor.position.x+.12;
    const sample = volumes.visiblePoint(observer,actor,eyeHeight,clear);
    assert.ok(sample,`expected a side sample at ${pitch}°`);
    assert.ok(volumes.seesSample(observer,actor,eyeHeight,clear,sample));
    const ray = sample.clone().sub(eye).normalize();
    assert.equal(CZ.firstBodyOnRay(eye,ray,10,[actor])?.actor,actor);
    assert.equal(volumes.visiblePoint(observer,actor,eyeHeight,()=>false),null);
    const combat = createMatchBotCombat({THREE:{Vector3},physics:{raycast:()=>null}},{
      eyeHeight, getMatch:()=>({state,random:()=>.5}), raycastActors:volumes.raycast,
    });
    assert.ok(combat.canFire(observer,actor,sample));
    const direction = new Vector3(0,-Math.sign(pitch),0);
    const shot = combat.resolveShot(observer,{direction,profile:CP_WEAPON_DATA.guns.kestrel_m4});
    assert.equal(shot.hits[0]?.targetId,actor.id);
  }
});

test('A narrow opening can expose a sleeve or crown without exposing a joint centre',()=>{
  const actor = {id:'target',alive:true,position:new Vector3(),team:'OPS',weapon:'unarmed',yaw:0};
  const observer = {id:'observer',position:new Vector3(0,0,6)};
  const state = {players:[actor],objective:{}};
  const volumes = CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  const visible = clear=>volumes.visiblePoint(observer,actor,()=>1.68,clear);
  for (const side of [-1,1]) {
    const sample = visible((_,p)=>side*p.x>.37&&p.y>1.02);
    assert.ok(sample);
    const eye = new Vector3(0,1.68,6);
    assert.equal(volumes.raycast(eye,sample.sub(eye).normalize(),10,observer.id)?.part,'chest');
    assert.equal(visible((_,p)=>side*p.x>.45),null);
  }
  assert.ok(visible((_,p)=>p.y>1.78));
  assert.equal(visible((_,p)=>p.y>1.85),null);
});
