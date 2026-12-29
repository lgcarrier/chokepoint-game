import { hostageBlocker, hostageSpacing } from './rescue.js';

// Automatic doors should respond to every living round participant. During
// ordinary missions (or before rounds initialize), preserve the native player.
function matchRoundDoorNear(G, center, floorY) {
  const close = p => p && Math.hypot(p.x-center.x,p.z-center.z)<2.9 && Math.abs(p.y-floorY)<2.3;
  const state=G.matchRounds?.state;
  if (!state) return !!(G.player?.alive && close(G.player.pos));
  return !!(state.players?.some(p=>p.alive && close(p.position)) ||
    state.objective?.hostages?.some(h=>h.health>0 && !h.rescued && close(h.position)));
}

// Walk via the same layered graph and capsule solver used by Match.
function createMatchRoundNav(G, map, {tactical=false}={}) {
  const physics=G.physics, V=G.THREE.Vector3, routes=new Map();
  let searches=0, failures=0;
  const metrics={blocks:0,recoveries:0,recoveryFailures:0,waits:0,replans:0,laneQueries:0,distinctLanes:0,laneChanges:0,laneVisits:0};
  const laneHistory=new Map(),announcedLanes=new Map();
  let laneBudget=1,laneTime=0,session=null;
  const frame=new Map(),rightOfWay=new Map();
  // Installed per match only while observing or driving a bot. Routes stay
  // owned by navigation through changes of controller.
  let motor = null;
  function attachMotor(adapter) {
    motor = adapter;
    return () => { if (motor === adapter) motor = null; };
  }
  const mapRevision=()=>physics.nav.revision??0;
  const idOf=actor=>actor.id??actor;
  const living=a=>a?.position&&a.alive!==false&&!a.rescued&&(a.health===undefined||a.health>0);
  const vec=p=>new V(p.x,p.y,p.z);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function findPath(from,to,options) {
    searches++;
    const a=vec(from),b=vec(to);
    let path=physics.nav.findPath(a,b,options);
    if(!path&&!options?.lanePenalty&&options?.profile==='safe'&&physics.nav.lastSearchStatus==='budget') {
      searches++;
      path=physics.nav.findPath(a,b,{...options,profile:'fast'});
      if(path)Object.defineProperty(path,'actualProfile',{value:'fast'});
    }
    if(!path)failures++;
    return path;
  }
  function estimate(from,to,options={}) {
    const profile=options.profile??'fast';
    const path=findPath(from,to,{...options,profile});
    const unavailable={reachable:false,distance:Infinity,seconds:Infinity,path:null};
    if(!path?.length)return {...unavailable,reachable:physics.nav.lastSearchStatus==='budget'?null:false,reason:physics.nav.lastSearchStatus??'unreachable'};
    const start=vec(from),end=vec(to);
    if(!physics.nav.clearLine(start,path[0])||!physics.nav.clearLine(path[path.length-1],end))
      return {...unavailable,reason:'endpoint'};
    let last=start,length=0;
    for(const node of [...path,end]) {
      length+=Math.hypot(last.x-node.x,last.y-node.y,last.z-node.z);
      last=node;
    }
    return {reachable:true,distance:length,seconds:length/Math.max(.01,options.speed??3.8),profile:path.actualProfile??profile,path};
  }

  function interactionPoints(center,range) {
    const points=[];
    for(const radius of [0,range*.55,range*.85])for(let i=0;i<(radius?8:1);i++) {
      const x=center.x+Math.cos(i*Math.PI/4)*radius,z=center.z+Math.sin(i*Math.PI/4)*radius;
      const n=physics.matchDebug?.nearestNav(x,center.y,z);
      if(!n||Math.abs(n.y-center.y)>range||distance(n,center)>range||
        points.some(p=>distance(n,p)<.12&&Math.abs(n.y-p.y)<.4))continue;
      if(physics.canStand(vec(n),1.8,.32))points.push({x:n.x,y:n.y,z:n.z});
    }
    return points;
  }

  function beginFrame(participants,{anchoredId=null,dt=1/60}={}) {
    laneBudget=1;
    laneTime+=dt;
    frame.clear();
    for(const a of participants.filter(living)) {
      const key=idOf(a),state=routes.get(key);
      if(state?.landHold>0)state.landHold=Math.max(0,state.landHold-dt);
      if(state?.state==='failed')state.cooldown=Math.max(0,state.cooldown-dt);
      frame.set(key,{id:key,position:{...a.position},team:a.team,leader:a.leader,
        anchored:!!a.human||a.id===anchoredId,escort:!!state?.escort,urgent:!!state?.urgent,
        waited:state?.waited??0,target:state?.target});
    }
    for(const [key,pair] of rightOfWay) {
      const a=frame.get(pair.a),b=frame.get(pair.b);
      if(!a||!b||distance(a.position,b.position)>1.15||Math.abs(a.position.y-b.position.y)>1)
        rightOfWay.delete(key);
    }
    for(const [id,claim] of announcedLanes)
      if(!frame.has(id)||claim.until<=laneTime)announcedLanes.delete(id);
  }

  // Positive means a keeps its course and b yields. Compare pre-movement state.
  function priority(a,b) {
    return Number(!!a.anchored)-Number(!!b.anchored)||Number(!!a.escort)-Number(!!b.escort)||
      Number(!!a.urgent)-Number(!!b.urgent)||a.waited-b.waited||String(b.id).localeCompare(String(a.id));
  }

  function keepsCourse(a,b) {
    // The same operator can switch to picking up another captive mid-escort.
    // Their own followers must still yield when the operator doubles back.
    if (!a.team && a.leader===b.id) return false;
    if (!b.team && b.leader===a.id) return true;
    const [first,second]=String(a.id)<String(b.id)?[a,b]:[b,a];
    const key=JSON.stringify([first.id,second.id]);
    const facts=[!!first.anchored,!!second.anchored,!!first.escort,!!second.escort,!!first.urgent,!!second.urgent].join('/');
    let pair=rightOfWay.get(key);
    if(!pair||pair.facts!==facts) {
      pair={a:first.id,b:second.id,facts,winner:priority(first,second)>=0?first.id:second.id};
      rightOfWay.set(key,pair);
    }
    return pair.winner===a.id;
  }

  function obstacle(actor,goal) {
    const self=frame.get(idOf(actor));
    if(!self)return null;
    const dx=goal.x-self.position.x,dz=goal.z-self.position.z,len=Math.hypot(dx,dz);
    if(len<.025)return null;
    let nearest=null,closest=Infinity;
    for(const other of frame.values()) {
      if(other===self||self.team&&other.team&&self.team!==other.team||
        Math.abs(other.position.y-self.position.y)>.9)continue;
      const x=other.position.x-self.position.x,z=other.position.z-self.position.z;
      const ahead=(x*dx+z*dz)/len,lateral=Math.abs(x*dz-z*dx)/len;
      if(ahead<-.04||ahead>Math.min(.78,len+.09)||lateral>.46)continue;
      const d=Math.hypot(x,z);
      if(d<closest||d===closest&&String(other.id)<String(nearest?.id)) {nearest=other;closest=d;}
    }
    return nearest;
  }

  function correction(pos,goal) {
    const dx=goal.x-pos.x,dz=goal.z-pos.z,len=Math.hypot(dx,dz)||1;
    for(const [x,z] of [[-dz,dx],[dz,-dx],[-dx,-dz]]) {
      const p=vec(pos);p.x+=.5*x/len;p.z+=.5*z/len;
      p.y=physics.groundHeight(p.x,p.z,pos.y+.43);
      if(Number.isFinite(p.y)&&Math.abs(p.y-pos.y)<=.42&&physics.canStand(p,1.8,.32)&&
        physics.nav.clearLine(pos,p)&&![...frame.values()].some(a=>
          Math.abs(a.position.y-p.y)<1&&distance(a.position,pos)>.12&&distance(a.position,p)<.48))return p;
    }
    return null;
  }

  // Each route tick resolves the actor's hull against the map, including the
  // final part of a jump after the destination or the decision changes.
  function advance(actor, pos, state, goal, dt, speed) {
    const rules = CZ.movement;
    if(state.entryAir&&!actor.onGround)goal=state.entryAir;
    const dx = goal ? goal.x - pos.x : 0, dz = goal ? goal.z - pos.z : 0;
    const length = Math.hypot(dx, dz);
    const rise = goal ? goal.y - pos.y : 0;
    // A marked traversal, recovery or yield is always resolved by navigation.
    // The optional command affects only this tick's desired planar velocity.
    const input = motor && !state.entryAir && !state.jumpTarget && !state.incident &&
      !state.landHold && !goal?.dropLanding && Math.abs(rise)<=.42 &&
      state.state!=='waiting' && state.state!=='failed' && motor.motion(actor);
    const grounded = actor.onGround;
    if (actor.team && actor.onGround && goal && goal===state.entryAir) {
      state.verticalVelocity=rules.jumpImpulse;
      state.tuck=!actor.crouching;
      actor.onGround=false;
    } else if (actor.team && actor.onGround && length < 2 && rise > .42 && rise <= rules.jumpHeight + rules.tuck) {
      state.jumpTarget = {...goal};
      state.verticalVelocity = rules.jumpImpulse;
      state.tuck = !actor.crouching && rise > rules.jumpHeight;
      actor.onGround = false;
    } else if (input?.jump && actor.onGround) {
      state.verticalVelocity = rules.jumpImpulse;
      actor.onGround = false;
    } else if (state.tuck && !actor.onGround && !actor.crouching) {
      const tucked = pos.clone();
      tucked.y += rules.tuck;
      if (physics.canStand(tucked, rules.crouchHeight, .32)) {
        pos.y = tucked.y;
        actor.crouching = true;
      }
      state.tuck = false;
    }
    // Tucking in air preserves the horizontal speed carried through takeoff.
    if (!actor.onGround && actor.crouching && state.horizontal)
      speed = Math.max(speed, Math.hypot(state.horizontal.x, state.horizontal.z));
    // A short landing may be narrower than a full-speed airborne stopping
    // distance. Brake for that marked waypoint with the ordinary air control.
    if (goal?.dropLanding) speed=Math.min(speed,Math.sqrt(2*rules.airAcceleration*length));
    const travel = length > .012 ? Math.min(speed, length / dt) / length : 0;
    const height = !actor.team ? 1.8 : actor.crouching ? rules.crouchHeight : rules.standHeight;
    const halfGravity = rules.gravity * dt / 2;
    const velocity = new V(dx * travel, state.verticalVelocity - halfGravity, dz * travel);
    if (input) {
      const s = Math.sin(actor.yaw), c = Math.cos(actor.yaw);
      const scale = speed / Math.max(1, Math.hypot(input.forward, input.right));
      velocity.x = (s * input.forward - c * input.right) * scale;
      velocity.z = (c * input.forward + s * input.right) * scale;
    }
    // Collision and acceleration both change velocity in-place below. A
    // blocked strafe is still a strafe command, and a coasting stop is idle.
    if (motor) motor.record(actor,velocity.x,velocity.z,speed,grounded && !actor.onGround,input);
    if (actor.team && (goal || state.horizontal || input)) {
      const horizontal = state.horizontal ??= new V();
      rules.approach(horizontal, velocity.x, velocity.z,
        dt * (actor.onGround === false ? rules.airAcceleration : rules.groundAcceleration));
      velocity.x = horizontal.x;
      velocity.z = horizontal.z;
    }
    const hit = physics.moveCapsule(pos, velocity, dt, .32, height, true, tactical && !!actor.team && !actor.human);
    if (state.horizontal) state.horizontal.set(velocity.x, 0, velocity.z);
    actor.onGround = !!hit.onGround;
    actor.groundSurface = hit.surface;
    if (hit.onGround) {
      state.jumpTarget = null;
      if(state.entryAir){
        state.entryAir=null;
        state.landHold=.35;
        metrics.entryLandings=(metrics.entryLandings||0)+1;
      }
    }
    state.verticalVelocity = hit.onGround ? 0 : Math.max(-40, velocity.y - halfGravity);
  }

  function validateEntryJump(actor,landing) {
    if(!actor.onGround||!landing)return false;
    const from=actor.position, rules=CZ.movement, d=distance(from,landing);
    if(d<1.15||d>4.5||Math.abs(from.y-landing.y)>.28||
        !physics.nav.clearLine(vec(from),vec(landing)))return false;
    // A moving teammate can enter the space between the decision and takeoff.
    const dx=landing.x-from.x,dz=landing.z-from.z;
    const velocity=routes.get(idOf(actor))?.horizontal;
    if(!velocity||(velocity.x*dx+velocity.z*dz)/d<1)return false;
    if(tactical) {
      // A tucked jump can carry the capsule beyond a short landing. Reject
      // entries that would strand it on a crate or across an unwalkable drop.
      const speed=Math.hypot(velocity.x,velocity.z);
      const flight=(rules.jumpImpulse+Math.sqrt(rules.jumpImpulse**2+
        2*rules.gravity*(rules.tuck+from.y-landing.y)))/rules.gravity;
      const coast=Math.min(speed/rules.airAcceleration,Math.max(0,flight-d/speed));
      const extra=coast*(speed-.5*rules.airAcceleration*coast);
      if(extra>.05 && !physics.nav.clearLine(vec(landing),
        new V(landing.x+extra*dx/d,landing.y,landing.z+extra*dz/d)))return false;
    }
    for(const other of frame.values()) {
      if(other.id===idOf(actor)||Math.abs(other.position.y-from.y)>1.1)continue;
      const t=Math.max(0,Math.min(1,((other.position.x-from.x)*dx+(other.position.z-from.z)*dz)/(d*d)));
      if(Math.hypot(other.position.x-from.x-t*dx,other.position.z-from.z-t*dz)<.82)return false;
    }
    const floor=physics.groundHeight(landing.x,landing.z,landing.y+.15);
    if(!Number.isFinite(floor)||Math.abs(floor-landing.y)>.18)return false;
    for(let i=0;i<=8;i++){
      const t=i/8;
      const base=from.y+(landing.y-from.y)*t;
      const rise=4*t*(1-t)*rules.jumpHeight;
      const airborne=i>0&&i<8;
      const h=airborne||i===8 ? rules.crouchHeight : rules.standHeight;
      const probe=new V(from.x+dx*t,base+rise+(airborne?rules.tuck:0),from.z+dz*t);
      if(!physics.canStand(probe,h,.32))return false;
    }
    return true;
  }

  function localMove(actor,state,goal,options) {
    if(state.entryAir)return state.entryAir;
    const landing=options?.entryJump;
    if(landing&&landing!==state.entryAttempt) {
      state.entryAttempt=landing;
      if(validateEntryJump(actor,landing)){
        state.entryAir=landing;
        state.localGoal=landing;
        metrics.entryJumps=(metrics.entryJumps||0)+1;
        return landing;
      }
    }
    if(!landing)state.entryAttempt=null;
    const lane=options?.laneGoal;
    if(lane&&goal&&actor.onGround && distance(actor.position,lane)>.2) {
      state.localGoal=lane;
      return lane;
    }
    if(state.localGoal) {
      // Reconnect from the physical endpoint instead of walking back to a
      // cell that the offset just bypassed.
      state.age=Infinity;
      state.localGoal=null;
    }
    return options?.waitForAlly?null:goal;
  }

  function nearbyLedge(pos, target) {
    const rise = target.y - pos.y;
    return rise > .42 && rise <= CZ.movement.jumpHeight + CZ.movement.tuck &&
      distance(pos, target) < 2 && Math.abs(physics.groundHeight(target.x, target.z, target.y + .02) - target.y) < .04;
  }

  // Compare real paths only when a bot commits to a sufficiently long trip.
  // A few samples are enough to reject a cosmetic bend inside an open room.
  function distinctPassage(primary,alternative) {
    for(const fraction of [.35,.5,.65]) {
      const a=primary[Math.floor(primary.length*fraction)];
      let closest=null,gap=Infinity;
      for(const p of alternative) {
        const d=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
        if(d<gap){gap=d;closest=p;}
      }
      if(gap>3.2&&!lineOfSight(a,closest))return {primary:a,alternative:closest};
    }
    return null;
  }
  function visibleDepth(path) {
    let depth=0;
    for(const fraction of [.25,.5,.75]) {
      const index=Math.floor(path.length*fraction),origin=path[index];
      const far=path[Math.min(path.length-1,index+18)];
      if(lineOfSight(origin,far))depth+=distance(origin,far);
    }
    return depth/3;
  }
  function selectLane(actor,from,target,options,primary) {
    const style=options.routeStyle;
    const length=points=>{
      let total=0,last=from;
      for(const p of points){total+=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);last=p;}
      return total+distance(last,target);
    };
    if(!primary?.length||primary.length<12||distance(from,target)<12)return null;
    laneBudget--;metrics.laneQueries++;
    const middle=primary[Math.floor(primary.length*(style.pivot<.5?.4:.6))];
    const penalty={x:middle.x,y:middle.y,z:middle.z,radius:Math.min(16,Math.max(5,Math.round(length(primary)*.24)))};
    const alternative=findPath(from,target,{...options,lanePenalty:penalty});
    if(!alternative?.length||length(alternative)>length(primary)*(1.3+style.patience*.2)+2)return null;
    const lanes=distinctPassage(primary,alternative);
    if(!lanes)return null;
    metrics.distinctLanes++;
    let threshold=.5;
    if(style.family==='Sniper'||style.family==='Shotgun') {
      const delta=visibleDepth(alternative)-visibleDepth(primary);
      threshold+=Math.max(-.33,Math.min(.33,delta/15))*(style.family==='Sniper'?1:-1);
    }
    const proximity=(p,q)=>Math.abs(p.y-q.y)<1.3?Math.max(0,1-distance(p,q)/4):0;
    const bias=p=>proximity(p,lanes.primary)-proximity(p,lanes.alternative);
    for(const visit of laneHistory.get(actor.id)??[]) {
      const age=style.round-visit.round;
      if(age>=0&&age<4)threshold+=bias(visit.position)*.3/(1+age*.4);
    }
    for(const [id,claim] of announcedLanes)
      if(id!==actor.id&&claim.team===actor.team&&claim.until>laneTime)threshold+=bias(claim.position)*.36;
    const alternate=style.choice<Math.max(.04,Math.min(.96,threshold));
    if(alternate)metrics.laneChanges++;
    return {penalty:alternate?penalty:null,path:alternate?alternative:primary,
      marker:alternate?lanes.alternative:lanes.primary};
  }

  function tacticalMove(actor,target,dt,speed,options) {
    const pos=vec(actor.position),key=idOf(actor);
    const profile=options.profile==='safe'?'safe':'fast',knowledge=options.knowledge;
    const signature=JSON.stringify([profile,profile==='safe'?knowledge?.id:null,
      profile==='safe'?knowledge?.revision:null,profile==='safe'?knowledge?.contacts?.slice(0,8).map(c=>Math.round((c.weight??1)*4)):null,
      options.routeStyle?.key,mapRevision()]);
    let state=routes.get(key);
    if(!state) {state={age:Infinity,stuck:0,waited:0,verticalVelocity:0,state:'moving'};routes.set(key,state);}
    state.escort=!!options.escort;state.urgent=!!options.urgent;
    const movedTarget=!state.target||distance(state.target,target)>.65||Math.abs(state.target.y-target.y)>.5;
    if(state.avoid){
      const other=frame.get(state.avoid.id);
      if(!other||distance(other.position,state.avoid.position)>.5||distance(pos,state.avoid.position)>2)
        state.avoid=null;
    }
    const style=options.routeStyle;
    if(style && (!state.lanePlan||state.lanePlan.key!==style.key||state.lanePlan.revision!==mapRevision()||
        distance(target,state.lanePlan.target)>6||Math.abs(target.y-state.lanePlan.target.y)>1.5)) {
      state.lanePlan={key:style.key,target:{...target},revision:mapRevision(),pending:true,penalty:null};
      announcedLanes.delete(key);
    } else if(!style) {
      state.lanePlan=null;
      announcedLanes.delete(key);
    }
    const changed=movedTarget||state.signature!==signature||state.options?.intention!==options.intention;
    const blockers=[...frame.values()].filter(a=>a.id!==key&&Math.abs(a.position.y-pos.y)<1&&
      distance(a.position,pos)<1).map(a=>[a.id,Math.round(a.position.x*2),Math.round(a.position.z*2)].join(':')).sort().join(',');
    let suppressed=false;
    if(state.state==='failed') {
      if(!frame.size)state.cooldown=Math.max(0,state.cooldown-dt);
      // The retry window belongs to the obstructed destination. A new order
      // (including a reachable alternate post) can start moving immediately.
      suppressed=!movedTarget&&(state.cooldown>0||(!changed&&state.failedBlockers===blockers));
      if(!suppressed){state.stuck=0;state.age=Infinity;state.incident=null;state.state='moving';}
    }
    const landingPending=state.path?.[state.index]?.dropLanding;
    if(!suppressed&&(changed||state.age>2&&!state.incident&&!landingPending||state.lanePlan?.pending&&laneBudget>0&&!state.incident)) {
      state.target={...target};state.signature=signature;
      state.options={...options,profile,avoid:state.avoid?.position,lanePenalty:state.lanePlan?.penalty};
      state.path=findPath(pos,target,state.options);state.index=0;state.age=0;
      if(!state.path&&state.lanePlan?.penalty) {
        state.lanePlan.penalty=state.options.lanePenalty=null;
        state.path=findPath(pos,target,state.options);
      }
      if(state.lanePlan?.pending&&laneBudget>0) {
        state.lanePlan.pending=false;
        const choice=selectLane(actor,pos,target,state.options,state.path);
        if(choice) {
          state.path=choice.path;
          state.lanePlan.penalty=state.options.lanePenalty=choice.penalty;
          state.lanePlan.marker=choice.marker;
          announcedLanes.set(key,{team:actor.team,position:choice.marker,until:laneTime+5});
        }
      }
      if(movedTarget){state.stuck=0;state.incident=null;state.waited=0;}
    }
    state.age+=dt;
    let goal=target,next=state.path?.[state.index];
    if(next) {
      while(state.index<state.path.length-1&&distance(pos,next)<.25&&Math.abs(pos.y-next.y)<.65&&
        (!next.dropLanding || actor.onGround && Math.abs(pos.y-next.y)<.12))
        next=state.path[++state.index];
      goal=state.index===state.path.length-1&&distance(pos,next)<.32&&physics.nav.clearLine(pos,vec(target))?target:next;
    }
    // Match movement requests use a 3-D .05 m tolerance. Keep the capsule
    // moving for the final centimetres so that a legitimate command can finish.
    // The graph samples the floor at the centre of a cell. The grounded
    // capsule can rest a few centimetres higher on the same sloping surface.
    const heightTolerance=actor.onGround ? .12 : .04;
    const arrived=distance(pos,target)<.04&&Math.abs(pos.y-target.y)<heightTolerance;
    const traffic=arrived?null:obstacle(actor,goal);
    const yields=traffic&&!keepsCourse(frame.get(key),traffic);
    if(state.incident&&state.incident.blocker&&state.incident.blocker!==traffic?.id&&!state.incident.correction)
      state.incident=null;
    if(!suppressed&&!arrived&&!state.incident&&state.stuck>=.8) {
      metrics.blocks++;state.incident={elapsed:0,blocker:traffic?.id,replanned:false,baseline:null};
      if(yields) {
        // The regular graph is static. Preserve this local occupancy across
        // replans until the teammate moves or the capsule has gone past.
        state.avoid={id:traffic.id,position:{...traffic.position}};
        state.options={...state.options,avoid:state.avoid.position};
        const detour=findPath(pos,target,state.options);
        if(detour?.length) {
          state.path=detour;state.index=0;state.age=0;
          state.incident.replanned=true;state.incident.baseline={...pos};metrics.replans++;
        } else state.incident.correction=correction(pos,goal);
      } else if(!traffic)state.incident.correction=correction(pos,goal);
    }
    let moveGoal=state.path?.length || nearbyLedge(pos,target) ? goal : state.jumpTarget;
    if(yields) {
      if(state.state!=='waiting'&&state.state!=='recovering')metrics.waits++;
      state.waited+=dt;
      moveGoal=null;
    }
    if(state.incident&&!suppressed) {
      const incident=state.incident;incident.elapsed+=dt;
      if(incident.correction&&distance(pos,incident.correction)<.045)incident.correction=null;
      if(incident.correction)moveGoal=incident.correction;
      else if(!incident.replanned) {
        state.path=findPath(pos,target,state.options);state.index=0;state.age=0;
        incident.replanned=true;metrics.replans++;
        incident.baseline={...pos};
        moveGoal=yields?null:state.path?.[0];
      }
      if(incident.elapsed>=3) {
        metrics.recoveryFailures++;state.state='failed';state.cooldown=3;state.failedBlockers=blockers;
        state.incident=null;suppressed=true;
      }
    }
    if(arrived){state.stuck=0;state.incident=null;state.state='arrived';}
    else if(!suppressed)state.state=state.incident?'recovering':yields?'waiting':'moving';
    if(suppressed||arrived||speed<=0)moveGoal=null;
    // A tactical firing position needs a controlled stop, not a full-speed
    // crossing followed by a reversal. Bound the next speed by the remaining
    // braking distance, including the step taken before the next correction.
    // advance() applies the same acceleration limit as an opposing input.
    if(options.combatStop && moveGoal && actor.onGround && !state.incident && !state.entryAir &&
        !moveGoal.dropLanding && Math.abs(pos.y-target.y)<.4) {
      const gap=distance(pos,target);
      if(gap<1 && physics.nav.clearLine(pos,vec(target))) {
        moveGoal=target;
        const a=CZ.movement.groundAcceleration, halfStep=a*dt*.5;
        speed=Math.min(speed,Math.sqrt(2*a*gap+halfStep*halfStep)-halfStep);
      }
    }
    const before=pos.clone();
    advance(actor,pos,state,localMove(actor,state,moveGoal,suppressed||yields||state.incident?null:options),dt,speed);
    const progress=distance(pos,before);
    const lane=state.lanePlan;
    if(lane?.marker&&!lane.visited&&progress>.004) {
      const claim=announcedLanes.get(key);
      if(claim)claim.until=laneTime+5;
      if(Math.abs(pos.y-lane.marker.y)<1.1&&distance(pos,lane.marker)<1.25) {
        lane.visited=true;metrics.laneVisits++;
        const recent=laneHistory.get(key)??[];
        recent.push({round:style.round,position:{x:pos.x,y:pos.y,z:pos.z}});
        if(recent.length>6)recent.shift();
        laneHistory.set(key,recent);
        announcedLanes.delete(key);
      }
    }
    if(!arrived&&!suppressed&&speed>0)state.stuck=progress<Math.min(.01,speed*dt*.1)?state.stuck+dt:0;
    if(state.incident?.replanned&&!yields&&state.incident.baseline&&distance(pos,state.incident.baseline)>.22) {
      state.incident=null;state.state='moving';metrics.recoveries++;
    }
    if(progress>.01&&!yields)state.waited=0;
    return {x:pos.x,y:pos.y,z:pos.z};
  }
  function movePlayer(actor,target,dt,speed,options={}) {
    if(tactical&&!actor.human&&actor.team)return tacticalMove(actor,target,dt,speed,options??{});
    const pos=vec(actor.position), key=actor.id ?? actor;
    if (!actor.team && target.localStep) {
      // Waiting and sidestepping must not snap to graph nodes, go around
      // a partition, walk off a ledge or replace the current escort route.
      const end=vec(target), length=distance(pos,end);
      if (!(length>0 && dt>0)) return actor.position;
      // A shortened stride starts at the capsule's uphill support height.
      // clearLine checks the floor at the destination's centre instead.
      const maxStep=.14;
      end.y=physics.groundHeight?.(end.x,end.z,pos.y+maxStep) ?? end.y;
      if (!Number.isFinite(end.y) || !physics.nav.clearLine(pos,end)) return actor.position;
      const scale=Math.min(speed,length/dt)/length;
      const velocity=new V((end.x-pos.x)*scale,-.1,(end.z-pos.z)*scale);
      const contact=physics.moveCapsule(pos,velocity,dt,.32,1.8,true);
      if (!contact.onGround || contact.hitWall || Math.abs(pos.y-actor.position.y)>maxStep) return actor.position;
      return {x:pos.x,y:pos.y,z:pos.z};
    }
    let state=routes.get(key);
    if(!state || distance(state.target,target)>.65 || Math.abs(state.target.y-target.y)>.5 || state.age>2 && !state.path?.[state.index]?.dropLanding || state.stuck>.8) {
      state={...state,target:{...target},path:findPath(pos,target),index:0,age:0,stuck:0,verticalVelocity:state?.verticalVelocity ?? 0}; routes.set(key,state);
    }
    state.age+=dt;
    let goal=actor.team && nearbyLedge(pos,target) ? target : state.jumpTarget;
    if(state.path?.length) {
      while(state.index<state.path.length-1 && distance(pos,state.path[state.index])<.25) {
        const next=state.path[state.index];
        if(next.dropLanding && (!actor.onGround || Math.abs(pos.y-next.y)>.12)) break;
        // The graph can insert a short connector around a corner. The
        // following civilian must clear the wall before cutting that turn.
        if(!actor.team && actor.leader && distance(pos,next)>.015 &&
           !physics.nav.clearLine(pos,state.path[state.index+1])) break;
        state.index++;
      }
      goal=state.path[state.index];
      // The final graph node is already snapped to the target's valid floor.
      if(state.index===state.path.length-1 && physics.nav.clearLine(pos,vec(target))) goal=target;
      // At a tight turn the capsule can still catch on a corner that the
      // sampled graph edge misses. Take a checked step to clear the lip.
      if(!actor.team && actor.leader && actor.onGround && state.stuck>.12 && !goal.dropLanding)
        goal=correction(pos,goal) ?? goal;
    }
    // Continue falling through the native swept capsule even if the graph
    // cannot resolve an airborne position after leaving a stair or ledge.
    const before=pos.clone();
    advance(actor,pos,state,localMove(actor,state,goal,options),dt,speed);
    state.stuck=distance(before,pos)<Math.min(.01,speed*dt*.1)?state.stuck+dt:0;
    return {x:pos.x,y:pos.y,z:pos.z};
  }
  // Bounded, collision-resolved spacing for living players and hostages.
  // The human and a stationary player defusing the bomb stay put during spacing.
  function separateActors(participants,dt,anchoredId=null) {
    if (!(dt>0)) return;
    const living=participants.filter(a=>a?.position && a.alive!==false &&
      !a.rescued && (a.health===undefined || a.health>0));
    if(tactical)living.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const remaining=new Map(living.map(a=>[a,dt*1.2]));
    const anchored=actor=>actor.human || anchoredId!==null && actor.id===anchoredId;
    function push(actor,x,z,amount) {
      if(anchored(actor)) return;
      const step=Math.min(amount,remaining.get(actor));
      if (!(step>0)) return;
      const pos=vec(actor.position),before=pos.clone();
      physics.moveCapsule(pos,new V(x*step/dt,-.1,z*step/dt),dt,.28,actor.team ? (actor.crouching ? CZ.movement.crouchHeight : CZ.movement.standHeight) : 1.8,true);
      // A late player nudge must not undo the space left by the escort.
      if(!actor.team && hostageBlocker(living,actor,before,pos))return;
      remaining.set(actor,Math.max(0,remaining.get(actor)-distance(before,pos)));
      actor.position={x:pos.x,y:pos.y,z:pos.z};
    }
    for(let pass=0;pass<2;pass++)for(let i=0;i<living.length;i++)for(let j=i+1;j<living.length;j++){
      const a=living[i],b=living[j];
      if(Math.abs(a.position.y-b.position.y)>1)continue;
      let dx=a.position.x-b.position.x,dz=a.position.z-b.position.z;
      const spacing=!a.team && !b.team ? hostageSpacing : .58;
      const d=Math.hypot(dx,dz); if(d>=spacing-1e-8)continue;
      if(d<1e-6){const angle=((i+1)*2.399963229728653+(j+1)*.61803398875);dx=Math.cos(angle);dz=Math.sin(angle);}
      else {dx/=d;dz/=d;}
      const correction=spacing-d;
      if(tactical) {
        const rank=p=>({...frame.get(idOf(p)),id:idOf(p),anchored:!!anchored(p),waited:frame.get(idOf(p))?.waited??0});
        const yields=keepsCourse(rank(a),rank(b))?b:a;
        if(yields===a)push(a,dx,dz,correction);
        else push(b,-dx,-dz,correction);
        continue;
      }
      push(a,dx,dz,correction*(anchored(b)?1:.5));
      push(b,-dx,-dz,correction*(anchored(a)?1:.5));
    }
  }
  function lineOfSight(from,to,fromHeight=1.2,toHeight=1.2) {
    const a=vec(from),b=vec(to); a.y+=fromHeight;b.y+=toHeight;
    const d=b.clone().sub(a), length=d.length();
    if(length<.001)return true;
    d.multiplyScalar(1/length); const hit=physics.raycast(a,d,length);
    return !hit || hit.dist>=length-.02;
  }
  function settle(actor,dt) {
    const speed=motor?.idleSpeed(actor) || 0;
    let state=routes.get(idOf(actor));
    if (!state && speed) {
      state={target:{...actor.position},age:Infinity,stuck:0,waited:0,verticalVelocity:0,state:'idle'};
      routes.set(idOf(actor),state);
    }
    if(!state)return;
    if(!speed&&actor.onGround&&!(Math.hypot(state.horizontal?.x||0,state.horizontal?.z||0)>.001))return;
    const pos=vec(actor.position);
    advance(actor,pos,state,null,dt,speed);
    actor.position={x:pos.x,y:pos.y,z:pos.z};
  }
  function status(actor) {
    const s=routes.get(actor?.id??actor);
    return {state:s?.state??'idle',profile:s?.path?.actualProfile??s?.options?.profile??'fast',target:s?.target&&{...s.target},
      waypoint:s?.path?.[s.index]??null,entryAir:!!s?.entryAir,landingCrouch:(s?.landHold??0)>0,
      lane:s?.lanePlan?.penalty?'alternate':'direct',waited:s?.waited??0,stuck:s?.stuck??0};
  }
  function upcomingPath(actor) {
    const state=routes.get(idOf(actor));
    return state?.path?.slice(state.index,state.index+9)??[];
  }
  function velocity(actor) {
    const s=routes.get(idOf(actor));
    return s ? {x:s.horizontal?.x??0, y:s.verticalVelocity??0, z:s.horizontal?.z??0} : null;
  }
  function handoff(actor, motion) {
    const id = idOf(actor);
    routes.delete(id);
    announcedLanes.delete(id);
    for (const [key,pair] of rightOfWay) {
      if (pair.a===id || pair.b===id) rightOfWay.delete(key);
    }
    if (motion) routes.set(id, {
      age:Infinity, stuck:0, waited:0, state:'idle',
      horizontal:new V(motion.x,0,motion.z), verticalVelocity:motion.y,
    });
  }
  return {findPath,estimate,upcomingPath,interactionPoints,validateEntryJump,velocity,handoff,attachMotor,
    landingCrouch:actor=>(routes.get(idOf(actor))?.landHold??0)>0,
    directWalk:(from,to)=>physics.nav.clearLine(vec(from),vec(to)),passageKey:p=>physics.nav.passageKey?.(p)??null,movePlayer,settle,separateActors,lineOfSight,beginFrame,status,mapRevision,
    reset:matchState=>{
      if(!matchState||session!==matchState)laneHistory.clear();
      session=matchState;routes.clear();frame.clear();rightOfWay.clear();announcedLanes.clear();laneTime=0;
    },diagnostics:()=>({searches,failures,...metrics,activeRoutes:routes.size})};
}

export { createMatchRoundNav };
