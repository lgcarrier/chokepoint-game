
// Pick actual standing floors behind the authored open windows. A view ends
// on a second navigable floor outdoors, and must clear the sill, railings and
// street furniture at the same height used by the bot's perception system.
function createNocturneWindowPosts(G,nav) {
  const {physics,level,THREE:{Vector3}}=G;
  const posts=[];
  const point=(x,y,z)=>({x,y,z});
  function standingFloor(x,z,ceiling) {
    const y=physics.groundHeight(x,z,ceiling);
    if(!Number.isFinite(y)||y<-4||!physics.canStand(new Vector3(x,y,z),1.8,.32))return null;
    const node=physics.matchDebug.nearestNav(x,y,z);
    return node&&Math.abs(node.y-y)<.22&&Math.hypot(x-node.x,z-node.z)<.8?point(x,y,z):null;
  }
  function resolve(room,opening,index) {
    const [wx,sill,wz]=opening.position,dx=opening.axis==='x'?opening.sign:0,dz=opening.axis==='z'?opening.sign:0;
    for(const inset of [.78,1.05,1.4,.55,1.85])for(const lateral of [0,-.2,.2,-.55,.55,-.9,.9,-1.2,1.2]) {
      const position=standingFloor(wx-dx*inset+dz*lateral,wz-dz*inset+dx*lateral,sill+.10);
      if(!position||sill-position.y>1.19||position.y<room.base-.15)continue;
      // Check the footprint strictly so an exterior nav node across a thin wall
      // cannot become the waiting spot for a narrow shop window.
      const {min,max}=room.bounds;
      if(position.x<min[0]+.32||position.x>max[0]-.32||position.z<min[2]+.32||position.z>max[2]-.32)continue;
      for(const out of [9,15,23,30,6])for(const skew of [0,.14,-.14,.28,-.28,.55,-.55,.8,-.8]) {
        // A side-on view may clear furniture under a sill. Require the ray
        // to cross this frame; an adjacent open doorway is not a window view.
        const acrossAtFrame=out*(lateral+inset*skew)/(inset+out);
        if(Math.abs(acrossAtFrame)>opening.width/2-.05)continue;
        const target=standingFloor(wx+dx*out+dz*out*skew,wz+dz*out+dx*out*skew,sill+1.5);
        if(target && nav.lineOfSight(position,target,1.62,1.35) && nav.lineOfSight(position,target,1.22,1.35))return {
          id:room.id+'-window-'+(index+1),houseId:room.id,position,lookAt:target,opening
        };
      }
    }
    return null;
  }
  for(const room of level.layout.houses) {
    const openings=room.windows||[room.window];
    openings.forEach((opening,index)=>{
      const post=resolve(room,opening,index);
      if(post)posts.push(post);
    });
  }
  return posts;
}

// Temporary positioning only. The caller supplies the mode's fully resolved
// order, so critical work, personal combat and radio can take ownership again.
function createNocturneWindowBots({G,map,match,nav,seed=713}) {
  const posts=createNocturneWindowPosts(G,nav);
  const assignments=new Map(),attempts=new Map(),teamReady=new Map();
  const counts={assigned:0,arrived:0,completed:0,expired:0,interrupted:0};
  const supportRoles=new Set(['guard','site-defense','regroup','bomb-escort','escort-support']);
  // On the ordinary rescue map one member of the opening push can watch a
  // shopfront en route. The two campaign openings keep their scripted lanes.
  if(!map.missionTeam)for(const lane of ['parvis','balcony','east'])supportRoles.add('nocturne-'+lane);
  let round,objectiveState,lastNow;
  function reset() {
    assignments.clear();attempts.clear();teamReady.clear();
    round=match.state.round;objectiveState=match.state.objective;lastNow=undefined;
  }
  function sample(key) {
    let h=(2166136261^(seed>>>0))>>>0;
    for(const c of round+'/'+key)h=Math.imul(h^c.charCodeAt(0),16777619);
    h=Math.imul(h^(h>>>16),2246822507);
    return ((h^(h>>>13))>>>0)/4294967296;
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
  function release(a,reason,now) {
    assignments.delete(a.team);
    counts[reason]++;
    const attempt=attempts.get(a.botId);
    attempt.next=now+14+sample(a.key+'/rest')*9;
    teamReady.set(a.team,now+4+sample(a.key+'/team-rest')*5);
  }
  function expire(state,now) {
    for(const a of assignments.values()) {
      const owner=state.players.find(p=>p.id===a.botId);
      if(!owner?.alive)release(a,'interrupted',now);
      else if(a.status==='holding'&&now>=a.leaveAt)release(a,'completed',now);
      else if(a.status==='approach'&&now>=a.arriveBy)release(a,'expired',now);
    }
  }
  function eligible(bot,base,context,assignment) {
    const s=match.state,o=s.objective;
    if(s.phase!=='live'||s.remaining<28||bot.human||!bot.alive||!supportRoles.has(base?.role)||
       base.interact||base.mustAdvance||base.navigation?.urgent||context?.priority)return false;
    const committed=assignment?.botId===bot.id;
    // Finish the last few metres into the room during distant contact. Aim
    // and fire still track the visible opponent while the actor takes cover.
    if(context?.visualThreat&&(!committed||dist(bot.position,assignment.post.position)>11||
       dist(bot.position,context.visualThreat)<8))return false;
    if(map.missionTeam&&s.roundElapsed<38)return false;
    if(o.planted||o.dropped||o.actor||o.resolution||o.carrier===bot.id)return false;
    if(o.hostages?.some(h=>h.used||h.leader||h.rescued))return false;
    return s.players.filter(p=>p.alive&&p.team===bot.team).length>=(committed?2:3);
  }
  function choose(bot,base,key) {
    const busy=new Set([...assignments.values()].map(a=>a.post.houseId));
    const players=match.state.players;
    const choices=[];
    for(const post of posts) {
      if(busy.has(post.houseId)||players.some(p=>p.id!==bot.id&&p.team===bot.team&&p.alive&&dist(p.position,post.position)<1.25))continue;
      const from=dist(bot.position,post.position),to=dist(post.position,base.position);
      if(from>41||from+to-dist(bot.position,base.position)>35)continue;
      choices.push({post,score:from+.31*to+sample(key+'/'+post.id)*25});
    }
    choices.sort((a,b)=>a.score-b.score);
    // Shortlist before asking the layered navigation graph for travel time.
    let best;
    for(const {post,score} of choices.slice(0,3)) {
      const trip=nav.estimate(bot.position,post.position,{profile:'fast',speed:match.speed?.(bot)||4.5});
      // A room directly overhead can require a long detour to the stairs.
      // Score its walking distance alongside the seeded street preference.
      const rank=score+trip.distance-dist(bot.position,post.position);
      if(trip.reachable&&trip.seconds<13&&(!best||rank<best.rank))best={post,seconds:trip.seconds,rank};
    }
    return best;
  }
  function objective(bot,base,context) {
    const state=match.state,now=context?.now??state.elapsed;
    if(round!==state.round||objectiveState!==state.objective)reset();
    lastNow=now;
    expire(state,now);
    let a=assignments.get(bot.team);
    if(!eligible(bot,base,context,a)) {
      if(a?.botId===bot.id)release(a,'interrupted',now);
      return base;
    }
    if(a&&a.botId!==bot.id)return base;
    if(a) {
      const failed=context?.navStatus;
      if(failed?.state==='failed'&&failed.target&&dist(failed.target,a.post.position)<.8) {
        release(a,'interrupted',now);return base;
      }
      if(a.status==='approach'&&dist(bot.position,a.post.position)<.83&&
         nav.lineOfSight(bot.position,a.post.lookAt,1.62,1.35) && nav.lineOfSight(bot.position,a.post.lookAt,1.22,1.35)) {
        a.status='holding';a.leaveAt=now+4+sample(a.key+'/dwell')*4;counts.arrived++;
      }
    } else {
      if(now<(teamReady.get(bot.team)??0))return base;
      let attempt=attempts.get(bot.id);
      if(!attempt) {
        attempt={next:now+.25+sample(bot.id+'/start')*2.3,number:0};
        attempts.set(bot.id,attempt);
      }
      if(now<attempt.next)return base;
      const key=bot.team+'/'+bot.id+'/'+attempt.number++;
      attempt.next=now+4+sample(key+'/retry')*5;
      if(sample(key+'/visit')>.70)return base;
      const choice=choose(bot,base,key);
      if(!choice)return base;
      a={botId:bot.id,team:bot.team,key,post:choice.post,status:'approach',leaveAt:null,
        arriveBy:now+Math.max(4,Math.min(19,choice.seconds*1.65+2.75))};
      assignments.set(bot.team,a);counts.assigned++;
    }
    return {role:'nocturne-window',position:a.post.position,lookAt:a.post.lookAt,watchOpening:true,
      frame:a.post.opening,windowId:a.post.id,houseId:a.post.houseId};
  }
  function cancel(bot) {
    const a=assignments.get(bot.team);
    if(a?.botId===bot.id)release(a,'interrupted',lastNow??match.state.elapsed);
  }
  function diagnostics() {
    return {postCount:posts.length,counts:{...counts},assignments:[...assignments.values()].map(a=>({
      botId:a.botId,team:a.team,postId:a.post.id,houseId:a.post.houseId,position:a.post.position,lookAt:a.post.lookAt,
      status:a.status,arriveBy:a.arriveBy,leaveAt:a.leaveAt
    }))};
  }
  return {objective,posts,reset,cancel,diagnostics};
}

export { createNocturneWindowBots };
