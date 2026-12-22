// A ladder is a physical volume. Mount, climb and leave it through the
// capsule solver so low ceilings and neighboring floors remain solid.
export function createLadders(G,bounds,{straightExit=false,sideExit=!straightExit,landingMargin=.22,deepWall=false}={}){
  const T=G.THREE,V=p=>new T.Vector3(...p);
  for(const b of bounds){
    const min=b.min.slice(),max=b.max.slice();
    for(const i of [0,2]){min[i]-=.42;max[i]+=.42;}
    G.physics.addLadder(min,max);
  }
  let activeLadder=null, ladderLatch=null, ladderCooldown=0;
  // Latch the player outside the ladder's thin face. The normal controller still
  // handles input, but cannot carry the player straight through the climb volume.
  function updateLadder(p,dt){
    ladderCooldown=Math.max(0,ladderCooldown-dt);activeLadder=null;
    const move=G.input?.move||{x:0,y:0},radius=.32,height=p.crouching?(p.tuning?.crouchHeight??1.15):(p.tuning?.standHeight??1.8);
    const detach=()=>{ladderLatch=null;ladderCooldown=.3;};
    if(ladderLatch){
      const a=ladderLatch,L=a.L;
      // Reset/teleport, strafing and jumping all relinquish the ladder.
      if(Math.abs(p.pos[a.axis]-a.anchor)>1.2||Math.abs(p.pos.y-a.y)>2||p.pos[a.tangent]<L.min[a.tangent]||p.pos[a.tangent]>L.max[a.tangent]||Math.abs(move.x)>.25||G.input?.pressed?.('jump')){
        if(G.input?.pressed?.('jump'))p.vel.y=Math.max(p.vel.y,Math.sqrt(42));
        detach();return;
      }
    }
    if(!ladderLatch&&ladderCooldown<=0&&Math.abs(move.y)>.1&&Math.abs(move.x)<.25){
      for(let index=0;index<G.physics.ladders.length;index++){
        const L=G.physics.ladders[index],q=p.pos;
        if(q.y+(deepWall?height:1)<L.min.y||q.y>L.max.y+.75)continue;
        if(!deepWall&&(q.x<L.min.x||q.x>L.max.x||q.z<L.min.z||q.z>L.max.z))continue;
        const raw=bounds[index],axis=raw.max[0]-raw.min[0]<raw.max[2]-raw.min[2]?'x':'z',n=axis==='x'?0:2,tangent=axis==='x'?'z':'x';
        const center=(raw.min[n]+raw.max[n])*.5,side=Math.sign(q[axis]-center)||1;
        const j=tangent==='x'?0:2,mid=(raw.min[j]+raw.max[j])*.5;
        if(deepWall&&(Math.abs(q[axis]-center)>1.5||Math.abs(q[tangent]-mid)>(raw.max[j]-raw.min[j])*.5+.55))continue;
        // Deep facades can have ledges against the ladder. Choose an anchor
        // that clears the entire run on this side without cutting through them.
        function clearAnchor(which){
          const edge=which<0?raw.min[n]:raw.max[n];
          if(!deepWall)return edge+which*(radius+.035);
          for(let offset=radius+.035;offset<=1.04;offset+=.05){
            const value=edge+which*offset,probe=q.clone();
            probe[axis]=value;probe[tangent]=mid;
            let clear=true;
            for(let y=L.min.y;y<=L.max.y-.05;y+=.35){
              probe.y=y;
              if(!G.physics.canStand(probe,height,radius)){clear=false;break;}
            }
            if(clear)return value+which*.08;
          }
          return null;
        }
        const anchor=clearAnchor(side);
        if(anchor===null)continue;
        // At a top landing, walking away from the edge must not relatch.
        const toward=-side*(p.forward?.[axis]||0)*move.y;
        if(toward<.15&&Math.abs(p.pitch)<.45)continue;
        const candidates=[-1,1].map(sign=>{
          const at=q.clone();at[axis]=(sign<0?raw.min[n]:raw.max[n])+sign*(radius+.24);
          const floor=G.physics.groundHeight(at.x,at.z,L.max.y+.7);
          return {sign,floor,score:Math.abs(floor-L.max.y)};
        }).filter(c=>c.floor>=L.max.y-.65&&c.floor<=L.max.y+.7).sort((a,b)=>a.score-b.score);
        const top=candidates[0]||{sign:-side,floor:L.max.y};
        const descending=(p.pitch<-.18?-1:1)*move.y<-.1,atTop=q.y>=L.max.y-.12;
        ladderLatch={L,axis,tangent,anchor:descending&&atTop?q[axis]:anchor,side,y:q.y,phase:descending&&atTop?'mount':'climb',topSign:top.sign,topFloor:top.floor,raw,n,mountTarget:clearAnchor(-top.sign)};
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
    if(a.phase!=='sideExit'&&Math.abs(centered-p.pos[a.tangent])>.002){
      const velocity=V([0,0,0]);velocity[a.tangent]=T.MathUtils.clamp((centered-p.pos[a.tangent])/dt,-2,2);
      G.physics.moveCapsule(p.pos,velocity,dt,radius,height,false);
      a.anchor=p.pos[a.axis];a.y=p.pos.y;
    }
    if(a.phase==='exit'&&dir<-.1)a.phase='mount';
    if(a.phase==='mount'){
      // Descending from a landing first crosses the edge at its real height;
      // lowering directly would collide with the floor beneath the player.
      if(dir<-.1){
        const side=-a.topSign,target=a.mountTarget??((side<0?a.raw.min[a.n]:a.raw.max[a.n])+side*(radius+.035));
        const velocity=V([0,0,0]);velocity[a.axis]=side*2.6;
        G.physics.moveCapsule(p.pos,velocity,dt,radius,height,true);
        a.anchor=p.pos[a.axis];a.y=p.pos.y;
        if((a.anchor-target)*side>=0){a.phase='climb';a.side=side;}
      }else if(dir>.1)a.phase='exit';
    }
    if(a.phase==='climb'){
      if(dir<-.1&&a.y<=L.min.y+.035){p.onGround=false;detach();return;}
      const vertical=V([0,Math.abs(dir)>.1?dir*3.2:0,0]);
      const contact=G.physics.moveCapsule(p.pos,vertical,dt,radius,height,false);
      a.y=p.pos.y;
      if(deepWall&&dir<-.1&&contact.onGround&&a.y<L.max.y-.3){p.onGround=true;detach();return;}
      // Stop at real ceiling geometry. No direct y jump through the duct floor.
      const climbTop=Math.max(L.max.y+.025,a.topFloor+.025);
      if(dir>.1&&a.y>=climbTop){a.y=p.pos.y=climbTop;a.phase='exit';}
    }
    if(a.phase==='exit'&&dir>.1){
      // The top floor may slope beyond the last rung. Use the ordinary capsule
      // step/slope solver to move onto it, keeping every collision active.
      const landingFloor=straightExit?-Infinity:G.physics.groundHeight(p.pos.x,p.pos.z,p.pos.y+.02);
      const settle=landingFloor>=a.topFloor-.1&&p.pos.y-landingFloor>.02&&p.pos.y-landingFloor<.55;
      const velocity=V([0,settle?-3.2:0,0]);velocity[a.axis]=a.topSign*2.6;
      const beforeAxis=p.pos[a.axis];
      G.physics.moveCapsule(p.pos,velocity,dt,radius,height,true);
      a.anchor=p.pos[a.axis];a.y=p.pos.y;
      // The vent ladder has a crouched landing along its narrow side. Do
      // not cross the overhead slab; select a supported lateral floor.
      if(sideExit&&p.crouching&&Math.abs(a.anchor-beforeAxis)<.002){
        const options=[-1,1].map(sign=>{const q=p.pos.clone();q[a.tangent]+=sign*.85;const floor=G.physics.groundHeight(q.x,q.z,p.pos.y+.3);return {sign,floor};}).filter(q=>Math.abs(q.floor-p.pos.y)<.25);
        if(options.length){a.phase='sideExit';a.exitSign=options[0].sign;}
      }
      const edge=(a.topSign<0?a.raw.min[a.n]:a.raw.max[a.n])+a.topSign*(radius+landingMargin);
      if((a.anchor-edge)*a.topSign>=0&&G.physics.groundHeight(p.pos.x,p.pos.z,p.pos.y+.12)>=p.pos.y-.18){p.vel[a.axis]=a.topSign*1.5;p.onGround=true;detach();return;}
    }
    if(a.phase==='sideExit'&&dir>.1){
      const velocity=V([0,0,0]);velocity[a.tangent]=a.exitSign*2.6;velocity[a.axis]=a.side*.8;
      G.physics.moveCapsule(p.pos,velocity,dt,radius,height,true);a.anchor=p.pos[a.axis];a.y=p.pos.y;
      const floor=G.physics.groundHeight(p.pos.x,p.pos.z,p.pos.y+.12);
      if(Math.abs(floor-p.pos.y)<.12){p.onGround=true;detach();return;}
    }
    activeLadder=L;p.vel.y=0;p.onGround=true;
  }

  return {
    get active(){return !!activeLadder;},
    reset(){ladderLatch=null;activeLadder=null;ladderCooldown=0;},
    update:updateLadder,
  };
}
