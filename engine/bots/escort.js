// A single watch room can be covered from both ends. Keep sentries with
// clear sight of their sector and route rescuers around their teammates.
export function createEscortObjectives(G,options,createRescueBotObjectives){
  const {match,map,nav,tactical}=options;
  if(!tactical)return null;
  const rescueGoal=CZ.groundCenter(map.rescueZones[0]);
  const shared=createRescueBotObjectives({match,nav,tactical,map:{...map,rescueGoal}});
  const stations=new Map(),detours=new Map();
  let round;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const watches=(p,post)=>Math.abs(p.y-post.y)<.45&&distance(p,post)<8&&
    map.hostages.some(h=>distance(p,h)<3.5&&nav.lineOfSight(p,h))&&nav.lineOfSight(p,post);

  // Check the segments as well as the chosen waypoint. A bot already
  // touching an ally can move away, but must not move closer to it.
  function free(from,path,allies){
    for(const to of path){
      const dx=to.x-from.x,dz=to.z-from.z,length2=dx*dx+dz*dz;
      for(const ally of allies){
        const x=ally.x-from.x,z=ally.z-from.z;
        const t=Math.min(1,Math.max(0,(x*dx+z*dz)/(length2||1)));
        if(Math.hypot(x-t*dx,z-t*dz)<Math.min(.66,Math.hypot(x,z))-.01)return false;
      }
      from=to;
    }
    return true;
  }

  function escort(bot,order,route){
    const from=bot.position,time=match.state.elapsed,detour=detours.get(bot.id);
    if(detour?.hostageId===order.hostageId&&time<detour.until){
      if(detour.via&&distance(from,detour.via)>.35)
        return {...order,position:detour.via,interact:false};
      if(detour.via)detours.delete(bot.id);
      return order;
    }
    if(!route?.target||distance(route.target,order.position)>.65||distance(from,order.position)<5||
      route.stuck<.3&&route.state!=='failed')return order;
    const allies=match.state.players.filter(p=>p!==bot&&p.team===bot.team&&p.alive&&
      distance(from,p.position)<1.6&&Math.abs(from.y-p.position.y)<.65&&
      nav.lineOfSight(from,p.position)).map(p=>p.position);
    if(!allies.length)return order;
    const bypass={hostageId:order.hostageId,until:time+2};
    detours.set(bot.id,bypass);
    let best=Infinity;
    for(const via of nav.interactionPoints(from,3)){
      if(distance(from,via)<1.3||!nav.directWalk(from,via)||!free(from,[via],allies))continue;
      const local=nav.estimate(from,via,{profile:'fast'});
      if(!local.reachable||!free(from,local.path,allies))continue;
      const onward=nav.estimate(via,order.position,{profile:'fast'});
      if(!onward.reachable||!free(via,onward.path.slice(0,8),allies))continue;
      if(local.distance+onward.distance<best){
        best=local.distance+onward.distance;
        bypass.via=via;
      }
    }
    return bypass.via?{...order,position:bypass.via,interact:false}:order;
  }

  return {...shared,objective(bot,ordinal,roster,context){
    const order=shared.objective(bot,ordinal,roster,context);
    if(round!==match.state.round){
      stations.clear();detours.clear();round=match.state.round;
    }
    const route=context?.navStatus;
    if(order?.role==='rescue'||order?.role==='recover-hostage')return escort(bot,order,route);
    detours.delete(bot.id);
    if(order?.role!=='guard')return order;
    const post=order.guardPost,station=stations.get(bot.id);
    if(station){
      if(station.post===post&&distance(bot.position,station.position)<.65&&watches(bot.position,post))
        return {...order,position:{...bot.position},lookAt:post};
      stations.delete(bot.id);
    }
    if(!route?.target||distance(route.target,order.position)>.2||
      !(route.stuck>.3||route.state==='recovering'||route.state==='failed')||
      !watches(bot.position,post))return order;
    const {x,y,z}=bot.position;
    const node=G.physics.matchDebug.nearestNav(x,y,z);
    if(!node||distance(node,bot.position)>.8||!nav.directWalk(bot.position,node))return order;
    stations.set(bot.id,{post,position:{...bot.position}});
    return {...order,position:{...bot.position},lookAt:post};
  }};
}
