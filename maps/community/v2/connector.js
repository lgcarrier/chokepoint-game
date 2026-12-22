// A short ledge between otherwise disconnected walkable components.
// A path may include the crossing, but the capsule still has to perform
// the takeoff, arc and landing. No actor is moved through collision.
export function createConnector(G,data){
  const {physics,THREE:{Vector3:V}}=G;
  const nav=physics.nav,find=nav.findPath.bind(nav);
  const upper=new V(...data.upper),lower=new V(...data.lower);
  const point=p=>new V(p.x,p.y,p.z);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const nearest=p=>physics.matchDebug.nearestNav(p.x,p.y,p.z);
  const component=p=>nearest(p)?.component;
  const top=component(upper),bottom=component(lower);
  if(top==null||bottom==null||top===bottom)throw Error('Invalid connector floors');
  const lanes=Array.from({length:data.lanes},(_,i)=>new V(lower.x+i*1.5,lower.y,lower.z));
  const crossingSpeed=Math.sign(upper.z-lower.z)*3.8;

  nav.findPath=function(from,to,options){
    const direct=find(from,to,options);
    if(direct)return direct;
    const a=component(from),b=component(to);
    let entry,exit;
    if(a===top&&b===bottom){entry=upper;exit=lower;}
    else if(a===bottom&&b===top){entry=lower;exit=upper;}
    else return null;
    const first=find(from,entry,options),last=find(exit,to,options);
    if(!first||!last)return null;
    const out=first.slice(),link=point(exit);
    link.connectorJump=a===bottom;
    out.push(link,...last);
    return out;
  };

  // Do not use a transient position in midair as a sentry post.
  function orders(strategy,tactical){
    if(!tactical||!strategy)return;
    const choose=strategy.objective;
    strategy.objective=(...args)=>{
      const order=choose(...args),p=order?.position;
      if(!p||!['postplant','site-defense','defuse-cover'].includes(order.role)||
         p.y>=upper.y-.12||p.y<=lower.y+.12||Math.abs(p.z-upper.z)>1.6||
         p.x<lower.x-1||p.x>lower.x+lanes.length*1.5)return order;
      if(Math.abs(physics.groundHeight(p.x,p.z,p.y+.12)-p.y)<.12)return order;
      const foot=nearest(p);
      return foot&&distance(foot,p)<1&&physics.canStand(point(foot),1.8,.32)
        ? {...order,position:{x:foot.x,y:foot.y,z:foot.z}} : order;
    };
  }

  function navigation(base,tactical){
    const crossings=new Map(),alignments=new Map(),advanced=new Set();
    const {movePlayer:move,reset,beginFrame,status}=base;
    let occupants=[];
    function launchPoint(actor){
      const free=lanes.filter(lane=>!occupants.some(other=>other!==actor&&other.team===actor.team&&
        Math.abs(other.position.y-lane.y)<1.2&&distance(other.position,lane)<1));
      return (free.length?free:lanes).reduce((best,p)=>
        Math.abs(p.x-actor.position.x)<Math.abs(best.x-actor.position.x)?p:best);
    }
    function jump(actor,flight,dt){
      const pos=point(actor.position);
      // Midpoint gravity keeps a tactical jump consistent at 20, 30 and 60 Hz.
      // The basic controller keeps its ordinary end-of-step velocity.
      const vy=tactical?flight.vy-21*dt*.5:Math.max(-30,flight.vy-21*dt);
      flight.vy=tactical?flight.vy-21*dt:vy;
      const velocity=new V((flight.x-pos.x)*4,vy,crossingSpeed);
      const hit=physics.moveCapsule(pos,velocity,dt,.32,1.8,true);
      flight.time+=dt;
      if((hit.onGround&&flight.time>.2)||flight.time>2)crossings.delete(actor.id??actor);
      return {x:pos.x,y:pos.y,z:pos.z};
    }
    function walk(actor,target,dt,speed,options){
      if(!tactical)return move(actor,target,dt,speed,options);
      let center=alignments.get(actor.id);
      if(center&&distance(actor.position,center)<=.035){
        alignments.delete(actor.id);center=null;
      }
      // Finish the current grid edge when rounding a corner too early
      // would leave the actor against a wall.
      const route=status(actor),next=route.waypoint;
      if(!center&&route.stuck>=.15&&next&&distance(actor.position,next)<1.6&&
         !nav.clearLine(point(actor.position),point(next))){
        const n=nearest(actor.position);
        if(n&&distance(n,actor.position)>.035&&distance(n,actor.position)<.26&&
           nav.clearLine(point(actor.position),point(n))&&nav.clearLine(point(n),point(next))){
          center=point(n);alignments.set(actor.id,center);
        }
      }
      return move(actor,center||target,dt,speed,options);
    }
    if(tactical)base.beginFrame=(participants,options)=>{
      occupants=participants.filter(p=>p.alive!==false&&p.position);
      advanced.clear();
      for(const actor of participants){
        const flight=crossings.get(actor.id);
        if(!flight)continue;
        if(!actor.alive){crossings.delete(actor.id);continue;}
        // Even a stationary order must complete the trajectory in progress.
        actor.position=jump(actor,flight,options.dt);
        advanced.add(actor.id);
      }
      beginFrame(participants,options);
    };
    base.movePlayer=(actor,target,dt,speed,options)=>{
      const key=actor.id??actor;
      if(advanced.has(key))return actor.position;
      const flight=crossings.get(key);
      if(flight)return jump(actor,flight,dt);
      if(component(actor.position)!==bottom||component(target)!==top)return walk(actor,target,dt,speed,options);
      const lane=tactical?launchPoint(actor):lower;
      if(distance(actor.position,lane)>.08)return walk(actor,lane,dt,speed,options);
      const takeoff={x:lane.x,vy:Math.sqrt(42),time:0};
      crossings.set(key,takeoff);
      return jump(actor,takeoff,dt);
    };
    base.status=actor=>crossings.has(actor?.id??actor)?{state:'special'}:status(actor);
    base.reset=()=>{
      crossings.clear();advanced.clear();alignments.clear();occupants=[];reset();
    };
  }
  return {navigation,orders,diagnostics:()=>({
    upper:upper.toArray(),lower:lower.toArray(),upperComponent:top,lowerComponent:bottom
  })};
}
