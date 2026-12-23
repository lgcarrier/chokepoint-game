import { matchPerformance } from '../../../engine/performance.js';
import { createProvingLayout } from './proving-layout.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { buildProvingArt } from './proving-art.js';
import { createProvingWeather } from './proving-environment.js';

// The scrimmage uses the same architecture without the practice C4 or drills.
async function C1(G,scrimmage=false){
  matchPerformance(G);
  const i=G,T=G.THREE,V=p=>new T.Vector3(...p);
  const map=createProvingLayout(scrimmage),root=new T.Group();
  root.name='proving-grounds';G.scene.add(root);
  for(const {bounds} of map.ladders){
    const min=bounds.min.slice(),max=bounds.max.slice();
    for(const j of [0,2]){min[j]-=.42;max[j]+=.42;}
    G.physics.addLadder(min,max);
  }
  let activeLadder=null, ladderLatch=null, ladderCooldown=0;
  // Latch the player outside the ladder's thin face. The normal controller still
  // handles input, but cannot carry the player straight through the climb volume.
  function updateLadder(p,dt){
    ladderCooldown=Math.max(0,ladderCooldown-dt);activeLadder=null;
    const move=i.input?.move||{x:0,y:0},radius=.32,height=p.crouching?(p.tuning?.crouchHeight??1.15):(p.tuning?.standHeight??1.8);
    const detach=()=>{ladderLatch=null;ladderCooldown=.3;};
    if(ladderLatch){
      const a=ladderLatch,L=a.L;
      // Reset/teleport, strafing and jumping all relinquish the ladder.
      if(Math.abs(p.pos[a.axis]-a.anchor)>1.2||Math.abs(p.pos.y-a.y)>2||p.pos[a.tangent]<L.min[a.tangent]||p.pos[a.tangent]>L.max[a.tangent]||Math.abs(move.x)>.25||i.input?.pressed?.('jump')){
        if(i.input?.pressed?.('jump'))p.vel.y=Math.max(p.vel.y,Math.sqrt(42));
        detach();return;
      }
    }
    if(!ladderLatch&&ladderCooldown<=0&&Math.abs(move.y)>.1&&Math.abs(move.x)<.25){
      for(let index=0;index<i.physics.ladders.length;index++){
        const L=i.physics.ladders[index],q=p.pos;
        if(q.x<L.min.x||q.x>L.max.x||q.z<L.min.z||q.z>L.max.z||q.y+1<L.min.y||q.y>L.max.y+.75)continue;
        const raw=map.ladders[index].bounds,axis=raw.max[0]-raw.min[0]<raw.max[2]-raw.min[2]?'x':'z',n=axis==='x'?0:2,tangent=axis==='x'?'z':'x';
        const center=(raw.min[n]+raw.max[n])*.5,side=Math.sign(q[axis]-center)||1;
        const anchor=(side<0?raw.min[n]:raw.max[n])+side*(radius+.035);
        // At a top landing, walking away from the edge must not relatch.
        const toward=-side*(p.forward?.[axis]||0)*move.y;
        if(toward<.15&&Math.abs(p.pitch)<.45)continue;
        const candidates=[-1,1].map(sign=>{
          const at=q.clone();at[axis]=(sign<0?raw.min[n]:raw.max[n])+sign*(radius+.24);
          const floor=i.physics.groundHeight(at.x,at.z,L.max.y+.7);
          return {sign,floor,score:Math.abs(floor-L.max.y)};
        }).filter(c=>c.floor>=L.max.y-.65&&c.floor<=L.max.y+.7).sort((a,b)=>a.score-b.score);
        const top=candidates[0]||{sign:-side,floor:L.max.y};
        const descending=(p.pitch<-.18?-1:1)*move.y<-.1,atTop=q.y>=L.max.y-.12;
        ladderLatch={L,axis,tangent,anchor:descending&&atTop?q[axis]:anchor,side,y:q.y,phase:descending&&atTop?'mount':'climb',topSign:top.sign,topFloor:top.floor,raw,n};
        break;
      }
    }
    if(!ladderLatch)return;
    const a=ladderLatch,L=a.L,dir=(p.pitch<-.18?-1:1)*move.y;
    p.pos[a.axis]=a.anchor;p.pos.y=a.y;
    p.vel[a.axis]=0;p.vel.y=0;
    // A generous grab volume must not leave the body standing on the side rim
    // of a narrow duct. Center the capsule within the actual ladder width;
    // explicit strafe input above still releases the grip immediately.
    const tangentIndex=a.tangent==='x'?0:2,low=a.raw.min[tangentIndex]+radius+.025,high=a.raw.max[tangentIndex]-radius-.025;
    const centered=low<=high?T.MathUtils.clamp(p.pos[a.tangent],low,high):(low+high)*.5;
    if(Math.abs(centered-p.pos[a.tangent])>.002){
      const velocity=V([0,0,0]);velocity[a.tangent]=T.MathUtils.clamp((centered-p.pos[a.tangent])/dt,-2,2);
      i.physics.moveCapsule(p.pos,velocity,dt,radius,height,false);
      a.anchor=p.pos[a.axis];a.y=p.pos.y;
    }
    if(a.phase==='exit'&&dir<-.1)a.phase='mount';
    if(a.phase==='mount'){
      // Descending from a landing first crosses the edge at its real height;
      // lowering directly would collide with the floor beneath the player.
      if(dir<-.1){
        const side=-a.topSign,target=(side<0?a.raw.min[a.n]:a.raw.max[a.n])+side*(radius+.035);
        const velocity=V([0,0,0]);velocity[a.axis]=side*2.6;
        i.physics.moveCapsule(p.pos,velocity,dt,radius,height,true);
        a.anchor=p.pos[a.axis];a.y=p.pos.y;
        if((a.anchor-target)*side>=0){a.phase='climb';a.side=side;}
      }else if(dir>.1)a.phase='exit';
    }
    if(a.phase==='climb'){
      if(dir<-.1&&a.y<=L.min.y+.035){p.onGround=false;detach();return;}
      const vertical=V([0,Math.abs(dir)>.1?dir*3.2:0,0]);
      i.physics.moveCapsule(p.pos,vertical,dt,radius,height,false);
      a.y=p.pos.y;
      // Stop at real ceiling geometry. No direct y jump through the duct floor.
      const climbTop=Math.max(L.max.y+.025,a.topFloor+.025);
      if(dir>.1&&a.y>=climbTop){a.y=p.pos.y=climbTop;a.phase='exit';}
    }
    if(a.phase==='exit'&&dir>.1){
      // The top floor may slope beyond the last rung. Use the ordinary capsule
      // step/slope solver to move onto it, keeping every collision active.
      const velocity=V([0,0,0]);velocity[a.axis]=a.topSign*2.6;
      i.physics.moveCapsule(p.pos,velocity,dt,radius,height,true);
      a.anchor=p.pos[a.axis];a.y=p.pos.y;
      const edge=(a.topSign<0?a.raw.min[a.n]:a.raw.max[a.n])+a.topSign*(radius+.22);
      if((a.anchor-edge)*a.topSign>=0&&i.physics.groundHeight(p.pos.x,p.pos.z,p.pos.y+.12)>=p.pos.y-.18){p.vel[a.axis]=a.topSign*1.5;p.onGround=true;detach();return;}
    }
    activeLadder=L;p.vel.y=0;p.onGround=true;
  }

  addBasiliqueCollision(G.physics,map);
  const art=buildProvingArt(G,map,root),weather=createProvingWeather(G,root,map,art);
  const shots={
    overview:[69,92,208,70,0,63],
    armory:[70,1.68,68,70,4.2,47],
    gallery:[53,5.88,68,74,6.3,54],
    glass:[70,1.68,72,70,11,57],
    command:[68,9.18,59,57,2,64],
    rack:[65,1.68,56,61.7,1.43,52],
    range:[47,1.68,22,71,1.7,17],
    sniper:[43,5.48,15,70,1,19],
    panels:[76,1.68,33,82,1.47,33.4],
    course:[42,1.68,60,35,1.35,57],
    catwalk:[18,5.28,55,32,3.7,51],
    street:[99,1.68,58,121,3.3,61],
    bridge:[97,5.68,60,115,5,59],
    roof:[105,9.68,47,118,4.6,60],
    canyon:[55,-2.32,91,23,1,88],
    summit:[20,8.18,86,42,0,92],
    trough:[53,-2.32,105,25,-3.7,104],
    ring:[82,-.32,92,99,-7,98],
    pit:[96,-7.32,102,96,-4,88],
    trim:[69,1.68,44,66,.41,42]
  };
  const stats={tris:art.triangles,meshes:art.staticDraws,props:map.props.length,brushes:map.boxes.length,
    ramps:map.ramps.length,crates:0,doors:0,breakables:0};
  function diagnostics(){
    return {map:'proving-grounds',geometry:stats,inventory:art.inventory,weather:weather.snapshot(),
      walls:map.walls.length,baseboards:art.wallBands.length,ladder:!!activeLadder,nav:G.physics.matchDebug.stats()};
  }
  function cutaway(enabled){art.cutaway(enabled);weather.cutaway(enabled);}
  window.__proving={shots,layout:map,diagnostics,cutaway,overviewLens:{fov:35,exposure:1}};
  const down=V([0,-1,0]),origin=V([0,0,0]);
  return {root,layout:map,stats,weather,diagnostics,playerStart:{pos:V(map.start),yaw:0},
    ...(!scrimmage && {practiceSite:{pos:V(map.site),radius:6}}),
    objectives:[],enemySpawns:[],extraction:null,coverPoints:[],placed:[],zones:map.zones,
    cinematicPath:['gallery','armory','sniper','catwalk','bridge','canyon','ring'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:map.shelters.map(s=>({min:V(s.min),max:V(s.max)})),
    skylights:[],shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    vantage:{stairsFoot:V([56,0,59]),roof:V([104,8,47])},
    get onLadder(){return !!activeLadder;},groundSurfaceAt(x,z){
      const y=(G.player?.pos?.y??0)+.43;
      return G.physics.raycast(origin.set(x,y,z),down,32)?.surface||'concrete';
    },
    reset(){ladderLatch=null;activeLadder=null;ladderCooldown=0;},
    update(dt){
      if(G.game?.state==='playing'&&G.player?.alive)updateLadder(G.player,dt);
      art.update(dt);weather.update(dt);
    }
  };
}

export { C1 };
