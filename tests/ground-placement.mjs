import test from 'node:test';
import assert from 'node:assert/strict';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { groundPlacement } from '../engine/sprites/ground-placement.js';
import { worlds } from '../maps/official/worlds.js';
import { createFrontenacCollision } from '../maps/official/frontenac/frontenac-gameplay.js';

const physics = addTrianglePhysics(createBoxPhysics(worlds.frontenac),1.8);
createFrontenacCollision(physics);
const rifle = {width:1.06,depth:.32};
const opts = {physics,seed:19,...rifle};
const close = (a,b) => assert.ok(Math.abs(a-b) < .0001, a+' vs '+b);
const plaza = {x:45.35,y:-7,z:98.6};
const arenaPhysics = () => addTrianglePhysics(createBoxPhysics({bounds:[-3,3,-3,3],min:[-3,-5,-3],max:[3,4,3]}));

test('manual drop stays at the Frimas pickup and does not alter match data', () => {
  const drop = {item:'kz_47',position:plaza,owner:'human',ammo:{ammo:13}};
  const players = [{id:'human',position:plaza,alive:true,yaw:1.87}];
  const input = {drop,players,drops:[drop]};
  const before = structuredClone(input);
  const pose = groundPlacement({...opts,...input});
  assert.deepEqual(groundPlacement({...opts,...input}),pose);
  assert.deepEqual(input,before);
  close(pose.x,plaza.x); close(pose.y,plaza.y); close(pose.z,plaza.z);
  close(pose.normal[1],1);
  assert.ok(Math.abs(pose.yaw-players[0].yaw) <= .52);
});

test('a fallen operator leaves a primary and sidearm on opposite sides of the body', () => {
  for (const yaw of [0,1.2,Math.PI,4.7]) {
    const drops = ['kestrel_m4','volk_9x19'].map(item => ({item,position:plaza,owner:null}));
    const players = [{alive:false,position:{...plaza,x:plaza.x+.02},yaw}];
    const main = groundPlacement({...opts,drops,players,drop:drops[0]});
    const pistol = groundPlacement({...opts,drops,players,drop:drops[1],width:.25,depth:.17,
      reserved:[{...main,...rifle}]});
    const lateral = a => Math.cos(yaw)*(a.x-plaza.x)-Math.sin(yaw)*(a.z-plaza.z);
    close(lateral(main),.55); close(lateral(pistol),-.55);
    assert.ok(Math.abs(Math.cos(main.yaw-yaw)) < .18);
  }
});

test('a third item clears the body, primary and pistol without leaving pickup range', () => {
  for (const item of ['c4','defusal_kit']) for (const yaw of [0,.35,Math.PI,4.6]) {
    const drops = ['apex_338','rh_45_covert'].map(item => ({item,position:plaza}));
    const players = [{alive:false,yaw,position:plaza}], reserved = [];
    for (const [drop,width,depth] of [[drops[0],1.23,.36],[drops[1],.44,.19]]) {
      const pose = groundPlacement({...opts,drop,players,drops,width,depth,reserved});
      reserved.push({...pose,width,depth});
    }
    const pose = groundPlacement({...opts,drop:{item,position:plaza},players,drops,width:.38,depth:.30,reserved});
    const dx = pose.x-plaza.x, dz = pose.z-plaza.z;
    assert.ok(Math.hypot(dx,dz) <= .65);
    assert.ok(dx*Math.cos(yaw)-dz*Math.sin(yaw) < -.45);
    for (const other of reserved) assert.ok(Math.hypot(pose.x-other.x,pose.z-other.z) > .4);
  }
});

test('multiple manual drops at one point respect already displayed weapons', () => {
  const drops = ['kz_47','kz_47','kz_47'].map(item => ({item,position:plaza}));
  const reserved = [];
  for (const drop of drops) {
    const pose = groundPlacement({...opts,drop,drops,reserved});
    for (const prior of reserved)
      assert.ok(Math.hypot(prior.x-pose.x,prior.z-pose.z) > rifle.depth);
    reserved.push({...pose,...rifle});
  }
});

test('Frimas keeps the crypt and boardwalk separate and aligns the resting face with a ramp', () => {
  for (const y of [-1.5,5.5]) {
    const drop = {item:'moretti_twin_40',position:{x:52,y,z:53}};
    const pose = groundPlacement({...opts,drop,width:.42,depth:.36});
    close(pose.y,y);
  }
  const drop = {item:'kz_47',position:{x:46,y:-5.2,z:93}};
  const pose = groundPlacement({...opts,drop});
  close(pose.normal[0],0); close(pose.normal[2]/pose.normal[1],.6);
  close(pose.y,-5.2);
});

test('a thin wall or balcony edge blocks a lateral offset without selecting the floor below', () => {
  for (const wall of [true,false]) {
    const arena = arenaPhysics();
    arena.addBox([-3,-5,-3],[3,-4,3]);
    arena.addBox([-3,-.2,-3],[wall?3:.34,0,3]);
    if (wall) arena.addBox([.34,0,-3],[.36,3,3]);
    const drop = {item:'kestrel_m4',position:{x:0,y:0,z:0}};
    const players = [{alive:false,yaw:0,position:drop.position}];
    const pose = groundPlacement({...opts,drop,physics:arena,players});
    close(pose.x,-.55); close(pose.y,0);
  }
});

test('the entire rifle clears a right-angle corner for any approach', () => {
  const arena = arenaPhysics();
  arena.addBox([-3,-.2,-3],[3,0,3]);
  arena.addBox([.34,0,-3],[.36,3,3]);
  arena.addBox([-3,0,.34],[3,3,.36]);
  const drop = {item:'kestrel_m4',position:{x:0,y:0,z:0}};
  for (let i=0;i<36;i++) {
    const players = [{alive:false,yaw:i*Math.PI/18,position:drop.position}];
    const pose = groundPlacement({...opts,drop,physics:arena,players});
    const c = Math.abs(Math.cos(pose.yaw)), s = Math.abs(Math.sin(pose.yaw));
    assert.ok(pose.x+(c*rifle.width+s*rifle.depth)/2 < .34);
    assert.ok(pose.z+(s*rifle.width+c*rifle.depth)/2 < .34);
  }
});

test('the slanted surface keeps the offset inside the three-dimensional pickup radius', () => {
  const arena = arenaPhysics();
  arena.addTriangles([-3,-2.4,-3,-3,-2.4,3,3,2.4,3,3,2.4,-3],[0,1,2,0,2,3]);
  const drop = {item:'kestrel_m4',position:{x:0,y:0,z:0}};
  const players = [{alive:false,yaw:0,position:drop.position}];
  const pose = groundPlacement({...opts,drop,physics:arena,players});
  assert.ok(Math.hypot(pose.x,pose.y,pose.z) <= .65);
  close(pose.y,pose.x*.8);
  close(pose.normal[0]/pose.normal[1],-.8);
});
