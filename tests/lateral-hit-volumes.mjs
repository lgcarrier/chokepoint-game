import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { CPCombatRules } from '../engine/combat/firearms.js';
import { hitBounds, spriteDirection } from '../engine/simulation/hit-volumes.js';
import { hostageFrames } from '../engine/simulation/hostage-frames.js';

const roster = JSON.parse(readFileSync(new URL('../assets/vintage/roster.json',import.meta.url)));
const operator = {id:'OPS-0', team:'OPS', position:new Vector3(), alive:true, yaw:0};
// Project an offset onto the actor's plane, keeping the viewpoint stationary.
function shoot(actor, x, y, angle=0, range=15) {
  const eye=new Vector3(range*Math.sin(angle),y,range*Math.cos(angle));
  const dir=new Vector3(x*Math.cos(angle),y,-x*Math.sin(angle)).sub(eye).normalize();
  return CZ.firstBodyOnRay(eye,dir,range+1,[actor])?.part;
}

test('Every operator exposes shoulders, elbows and knees without adding new damage factors',()=>{
  for (const skin of [...roster.OPS,...roster.MRC]) {
    for (const crouching of [false,true]) {
      const actor={...operator,skin,crouching};
      const samples=crouching
        ? [[0,1.10,'head',4],[.29,.85,'chest',1],[.34,.72,'chest',1],
           [0,.5,'stomach',1.25],[.30,.50,'leg',.75],[.31,.34,'leg',.75]]
        : [[0,1.62,'head',4],[.32,1.34,'chest',1],[.39,1.13,'chest',1],
           [0,.93,'stomach',1.25],[.31,.93,'chest',1],[.29,.51,'leg',.75]];
      for(const [x,y,part,factor] of samples) {
        assert.equal(shoot(actor,x,y),part,skin+' at '+x+', '+y);
        assert.equal(CPCombatRules.hitgroupScale(part==='leg'?'legs':part),factor);
      }
      assert.equal(shoot(actor,.5,crouching ? .72 : 1.13),undefined);
      assert.equal(shoot(actor,0,crouching ? 1.27 : 1.84),undefined);
    }
  }
});

test('Front, rear and mirrored profiles follow the same eight views as the sprite',()=>{
  for(const crouching of [true,false]) {
    for(let i=0;i<8;i++) {
      const actor={...operator,crouching,yaw:.37};
      const angle=.37+i*Math.PI/4, h=crouching?1.10:1.62;
      assert.equal(spriteDirection(angle,actor.yaw),i);
      const sign=i>4?1:-1;
      assert.equal(shoot(actor,sign*.24,h,angle),i%4?'head':undefined);
      assert.equal(shoot(actor,-sign*.24,h,angle),undefined);
    }
  }
  const low={...operator,crouching:true};
  assert.equal(shoot(low,-.38,.49,Math.PI/2),'leg');
  assert.equal(shoot(low,.46,.15,Math.PI/2),'leg');
  assert.equal(shoot(low,-.60,.25,Math.PI/2),undefined);
  assert.equal(shoot(operator,-.86,1.2,Math.PI/2),undefined);
});

test('VIP hands intercept shots beside the head without producing a headshot',()=>{
  const vip={...operator,isVip:true};
  assert.equal(shoot(vip,.16,1.63),undefined);
  assert.equal(shoot(vip,.32,1.13),'chest');
  const protectedPose={...vip,crouching:true};
  for(const sign of [-1,1]) {
    const view=sign*Math.PI/2;
    assert.equal(shoot(protectedPose,-sign*.16,1.1,view),'head');
    assert.equal(shoot(protectedPose,-sign*.38,1.08,view),'chest');
    assert.equal(shoot(protectedPose,-sign*.38,1.23,view),undefined);
    assert.equal(shoot(protectedPose,sign*.28,.4,view),'leg');
  }
});

test('Every live rescue frame follows its atlas crown and exposes the four damage groups',()=>{
  const skins=[...roster.hostages,...Object.keys(roster.vintageNPCs).filter(k=>k!=='mr_whiskers')];
  assert.deepEqual(Object.keys(hostageFrames).sort(),skins.sort());
  let active=0, fallen=0;
  for (const skin of skins) {
    const {grid,frames}=JSON.parse(readFileSync(new URL('../assets/vintage/roster/'+skin+'.json',import.meta.url)));
    const actor={id:'hostage-0',skin,position:new Vector3(),yaw:0};
    const state={players:[],objective:{hostages:[actor]}};
    const volumes=CZ.createRoundHitVolumes({Vector3},()=>({state}));
    volumes.reset();
    for (const [mode,clip] of Object.entries(grid.actions)) {
      actor.health=mode==='death' ? 0 : 100;
      for (let frame=0;frame<clip.count;frame++) for (let view=0;view<grid.directions;view++) {
        actor.hostagePose={mode,frame};
        const angle=view*Math.PI/4;
        const tick=active+fallen;
        volumes.record(tick,4);
        volumes.setShotTicks({shooter:tick});
        const past=volumes.rewindShot('shooter');
        const eye=new Vector3(15*Math.sin(angle),.85,15*Math.cos(angle));
        if (!actor.health) {
          assert.equal(shoot(actor,0,.85,angle),undefined);
          assert.equal(past.raycast(eye,new Vector3(0,.85,0).sub(eye).normalize(),16),null);
          fallen++;
          continue;
        }
        const key=[skin,mode,frame,view].join('/');
        const [,left,top,right]=frames[(clip.row+frame)*grid.columns+view];
        const crown=(grid.cellHeight*grid.footY-top)*grid.worldHeight/grid.cellHeight;
        const bounds=hitBounds(actor,angle);
        assert.ok(Math.abs(bounds.top-crown)<=.005,key);
        const sx=grid.worldWidth/grid.cellWidth;
        for (const [y,part] of [[bounds.head+.14,'head'],[(bounds.head+bounds.chest)/2,'chest'],
          [(bounds.chest+bounds.stomach)/2,'stomach'],[.235,'leg']]) {
          let found=false;
          for (let x=(left-grid.cellWidth/2)*sx;x<(right-grid.cellWidth/2)*sx;x+=.02) {
            if (shoot(actor,x,y,angle)!==part) continue;
            eye.y=y;
            const dir=new Vector3(x*Math.cos(angle),y,-x*Math.sin(angle)).sub(eye).normalize();
            assert.equal(past.raycast(eye,dir,16)?.part,part,key);
            found=true;
            break;
          }
          assert.ok(found,key+' '+part);
        }
        assert.equal(shoot(actor,0,crown+.01,angle),undefined,key);
        active++;
      }
    }
  }
  assert.deepEqual([active,fallen],[4720,1416]);
});

test('Rescue profiles track the face and both shins without filling gaps or the delivery pack',()=>{
  const hostage={id:'hostage-0',position:new Vector3(),health:100,yaw:0};
  const rosa={...hostage,skin:'nonna_rosa',leader:'OPS-0'};
  assert.equal(shoot(rosa,0,1.16),'head');
  assert.equal(shoot(rosa,0,.99),'head');
  assert.equal(shoot(rosa,0,1.65),undefined);
  assert.equal(shoot({...rosa,rescued:true},0,1.16),undefined);
  const fox={...hostage,skin:'silver_fox'};
  for (const sign of [-1,1]) {
    const view=-sign*Math.PI/2;
    fox.hostagePose={mode:'idle',frame:1};
    assert.equal(shoot(fox,sign*.24,1.15,view),undefined);
    assert.equal(shoot(fox,sign*.04,1.15,view),'chest');
    fox.hostagePose={mode:'follow',frame:0};
    assert.equal(shoot(fox,sign*.23,1.56,view),'head');
    assert.equal(shoot(fox,-sign*.12,1.56,view),undefined);
    fox.hostagePose={mode:'walk',frame:0};
    assert.equal(shoot(fox,0,.23,view),undefined);
    assert.equal(shoot(fox,sign*.39,.23,view),'leg');
    assert.equal(shoot(fox,-sign*.32,.71,view),'chest');
    fox.hostagePose.frame=1;
    assert.equal(shoot(fox,0,.23,view),'leg');
    fox.hostagePose={mode:'hit',frame:0};
    assert.notEqual(shoot(fox,sign*.12,1.56,view),'head');
  }
  assert.equal(shoot({...hostage,skin:'bubba'},.38,1.12),'chest');
  assert.equal(shoot({...hostage,skin:'yoga_instructor'},.38,1.12),undefined);
  assert.equal(shoot({...hostage,skin:'courier'},-.22,1.59,Math.PI/2),'head');
  assert.equal(shoot({...hostage,skin:'courier'},.10,1.12,Math.PI/2),undefined);
});

test('Historical shots use the recorded VIP and hostage poses and skip rescued civilians',()=>{
  const player={...operator,isVip:true,crouching:true,yaw:-Math.PI/2};
  const hostage={id:'hostage-0',position:new Vector3(2,0,0),health:100,skin:'bubba',yaw:0};
  const state={players:[player],objective:{hostages:[hostage]}};
  const volumes=CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  volumes.update(.1);
  volumes.record(1,4);
  player.crouching=false;
  player.yaw=0;
  hostage.skin='courier';
  hostage.yaw=-Math.PI/2;
  volumes.update(.1);
  volumes.record(2,4);
  volumes.setShotTicks({shooter:1});
  const past=volumes.rewindShot('shooter');
  for(const [actor,x,y,part] of [[player,-.38,1.08,'chest'],[player,-.20,1.08,'head'],[hostage,.38,1.12,'chest']]) {
    const eye=new Vector3(actor.position.x,y,15), dir=new Vector3(x,0,-15).normalize();
    assert.equal(past.raycast(eye,dir,16)?.part,part);
    assert.notEqual(volumes.raycast(eye,dir,16)?.part,part);
    actor.rescued=true;
    assert.equal(past.raycast(eye,dir,16),null);
    actor.rescued=false;
  }
});

test('A wall exit does not rotate the target, and the closest limb stops a bullet',()=>{
  const target={...operator,yaw:-Math.PI/2};
  const eye=new Vector3(0,1.63,6);
  const ray=new Vector3(-.25,0,-6).normalize();
  const atWall=eye.clone().addScaledVector(ray,5.6);
  const hit=CZ.firstBodyOnRay(eye,ray,8,[target]);
  const exit=CZ.firstBodyOnRay(atWall,ray,1,[target],null,false,null,eye);
  assert.equal(exit.part,'head');
  assert.ok(Math.abs(exit.dist+5.6-hit.dist)<1e-9);
  assert.equal(CZ.firstBodyOnRay(eye,ray,5.6,[target]),null);
  const near={...operator,position:new Vector3(.37,0,3)};
  const line=new Vector3(0,0,-1);
  eye.y=1.15;
  assert.equal(CZ.firstBodyOnRay(eye,line,8,[operator,near]).actor,near);
  assert.equal(CZ.firstBodyOnRay(eye,line,8,[operator,{...near,alive:false}]).actor,operator);
});

test('Sight finds exposed lateral edges, but a solid screen still hides the whole target',()=>{
  const observer={...operator,id:'observer',position:new Vector3(0,0,8)};
  const target={...operator};
  const state={players:[observer,target],objective:{}};
  const volumes=CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  const seen=clear=>volumes.visiblePoint(observer,target,()=>1.62,(_,point)=>clear(point));
  assert.ok(seen(p=>p.x>.35 && p.y>1));
  assert.equal(seen(p=>p.x>.45),null);
  target.crouching=true;
  volumes.update(.1);
  assert.ok(seen(p=>p.y<.44 && p.x>.30));
  state.objective={actor:target.id,action:'defuse',position:new Vector3(-1,0,0),stance:'kneeling'};
  assert.ok(seen(p=>p.x<-.23 && p.y>1));
  assert.equal(seen(()=>false),null);
});
