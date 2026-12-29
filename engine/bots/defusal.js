
function createDefusalBotObjectives({match,map,seed=713,defuseApproaches,nav,tactical=false}) {
  const sites=['A','B'].filter(id=>map.siteGoals[id]);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const copy=p=>({x:p.x,y:p.y,z:p.z});
  const nearest=(roster,team,position)=>roster.filter(p=>p.team===team && p.alive)
    .sort((a,b)=>distance(a.position,position)-distance(b.position,position) || String(a.id).localeCompare(String(b.id)))[0];
  const stage=(position,ordinal,fallback)=>{
    const points=map.staging?.(position) || [];
    return copy(points[ordinal%points.length] || fallback || position);
  };
  let reservationRound=null, defusingPlayerId=null, retrieverId=null;
  let approachedPlacement=null, approach=null;
  const assignments=new Map(), teamOrders=new Map(), alternatives=new Map();
  const layouts=new Map(), recentSites=[];
  let roundSite;
  let opening;
  function sample(key) {
    let value=(2166136261 ^ seed)>>>0;
    for(let i=0;i<key.length;i++) value=Math.imul(value^key.charCodeAt(i),16777619);
    value=Math.imul(value^(value>>>16),0x85ebca6b);
    return ((value^(value>>>13))>>>0)/4294967296;
  }
  function chooseSite(round, preview=false) {
    if(sites.length===1)return sites[0];
    const bias=recentSites.reduce((sum,site)=>sum+(site==='A'?-.075:.075),0);
    const selected=sample('site/'+round)<.5+bias?'A':'B';
    if(preview)return selected;
    recentSites.push(selected);
    if(recentSites.length>4)recentSites.shift();
    return selected;
  }
  const weaponFamily=p=>globalThis.CZ?.weaponProfile?.(p.weapon)?.category??'Pistol';

  function siteLayout(site,center) {
    const key=[site,center.x,center.y,center.z,nav.mapRevision?.()].join('/');
    if(layouts.has(key))return layouts.get(key);
    const posts=[];
    const siteCenter=map.siteGoals[site];
    for(const p of [...(map.sitePositions?.[site]??[]),...(map.staging?.(siteCenter,true)??[])]) {
      if(Math.hypot(p.x-center.x,p.z-center.z)<1.7||posts.some(q=>distance(q,p)<1))continue;
      posts.push(p);
    }
    const candidates=posts.map(post=>{
      const radius=distance(post,center);
      // A post can also watch across the site. Sample a bounded set of distinct
      // directions and verify that the look target is visible from standing height.
      const angles=new Set(), directions=[];
      for(const q of [...posts].sort((a,b)=>distance(post,b)-distance(post,a))) {
        if(q===post)continue;
        const angle=Math.round(Math.atan2(q.z-post.z,q.x-post.x)*4/Math.PI);
        if(angles.has(angle))continue;
        angles.add(angle);
        if(nav.lineOfSight?.(post,q)!==false)directions.push(q);
        if(angles.size>=5)break;
      }
      return {post,radius,directions};
    });
    if(layouts.size>=8)layouts.delete(layouts.keys().next().value);
    layouts.set(key,candidates);
    return candidates;
  }
  function workerFor(team,roster,bomb) {
    const planting=team==='OPS', position=planting?bomb.position:bomb.dropped;
    const check=player=>planting?match.mode.canDefuse(player):match.mode.canRecover(player);
    const rosterNow=match.state.players??roster, current=rosterNow.find(p=>p.id===bomb.actor);
    const duration=p=>planting?(p.hasDefusalKit?match.config.kitDefuseTime:match.config.defuseTime):0;
    if(planting&&bomb.action==='defuse'&&current?.alive&&check(current)&&
      (current.human||Math.max(0,(bomb.required??duration(current))-bomb.progress)<bomb.fuse)) {
      return {id:current.id,foot:current.position,interacting:true};
    }
    const now=match.state.elapsed??0,previous=assignments.get(team);
    const candidates=roster.filter(p=>p.team===team&&p.alive&&!p.human);
    const key=[team,position.x,position.y,position.z,bomb.placement?.surface??'',nav.mapRevision?.(),
      ...candidates.map(p=>p.id+':'+!!p.hasDefusalKit+':'+(nav.status?.(p)?.state==='failed')).sort()].join('/');
    if(previous?.key===key&&now<previous.expires)return previous.winner;
    let winner=null;
    const range=planting?match.config.defuseDistance:match.config.pickupDistance;
    const placement=planting && bomb.placement;
    let common;
    const feetFor=p=>{
      if (placement && defuseApproaches) {
        if (placement.surface !== 'floor') return defuseApproaches(placement,p.position);
        return common ??= defuseApproaches(placement,p.position);
      }
      return common ??= nav.interactionPoints?.(position,range) ?? [position];
    };
    for(const p of candidates) {
      const immediate=check(p), state=nav.status?.(p);
      const actionTime=duration(p);
      const points=immediate?[p.position]:feetFor(p).filter(foot=>check({...p,position:foot}))
        .sort((a,b)=>distance(p.position,a)-distance(p.position,b));
      for(const foot of points) {
        if(!immediate&&state?.state==='failed'&&state.target&&distance(state.target,foot)<.65)continue;
        const eta=immediate?0:nav.estimate(p.position,foot,{profile:'fast',speed:match.speed?.(p)??3.8}).seconds;
        const total=eta+actionTime;
        if(!Number.isFinite(total))continue;
        if(!winner||total<winner.total-.05||Math.abs(total-winner.total)<=.05&&
          (p.id===previous?.winner?.id||winner.id!==previous?.winner?.id&&String(p.id)<String(winner.id)))winner={id:p.id,total,foot:copy(foot)};
        break;
      }
    }
    assignments.set(team,{key,expires:now+.75,winner});
    return winner;
  }

  function teamOrder(bot,roster,bomb,siteId,previewNav) {
    const now=match.state.elapsed??0;
    const friends=roster.filter(p=>p.team===bot.team);
    const key=[match.state.round,bomb.planted?'planted':'advance',siteId,bomb.carrier??'',bot.team,nav.mapRevision?.(),
      ...friends.filter(p=>p.alive).map(p=>p.id+':'+weaponFamily(p)).sort()].join('/');
    let team=teamOrders.get(bot.team);
    if(team?.key===key)return team.orders.get(bot.id);
    const salt=bot.team+'/'+match.state.round+'/';
    const full=friends.sort((a,b)=>sample(salt+a.id)-sample(salt+b.id));
    const members=full.filter(p=>p.alive),orders=new Map(),taken=[];
    const assignmentScope=[match.state.round,bomb.planted?'planted':'advance',siteId,bot.team,
      nav.mapRevision?.(),...(bomb.planted&&bomb.position?[bomb.position.x,bomb.position.y,bomb.position.z]:[])].join('/');
    const retained=team?.scope===assignmentScope?team.orders:null;
    const keep=p=>{
      const order=retained?.get(p.id);
      return order?.family===weaponFamily(p)?order:null;
    };
    for(const p of members) {
      const old=keep(p);
      if(old)taken.push({...old.post,site:old.site});
    }
    for(const [rank,p] of members.entries()) {
      const old=keep(p),site=old?.site??(!bomb.planted&&p.team==='OPS'?sites[full.indexOf(p)%sites.length]:siteId);
      const center=bomb.planted&&bomb.position?bomb.position:map.siteGoals[site];
      const family=weaponFamily(p),taste=match.botEconomy?.preference?.(p);
      let post=old?.post,lookAt=old?.lookAt;
      if(!post) {
        const occupied=taken.filter(q=>q.site===site),bearing=q=>Math.atan2(q.z-center.z,q.x-center.x);
        const ideal=family==='Sniper'?18:family==='Shotgun'?4:7+6*(taste?.patience??.5);
        const viewWeight=taste?.family===family ? .7 : .45;
        const candidates=[];
        for(const option of siteLayout(site,center)) {
          const q=option.post;
          if(occupied.some(other=>distance(q,other)<2))continue;
          const view=option.directions.reduce((best,target)=>
            !best||Math.abs(distance(q,target)-ideal)<Math.abs(distance(q,best)-ideal)?target:best,null);
          const crowd=occupied.reduce((n,other)=>n+Math.max(0,Math.cos(bearing(q)-bearing(other))-.15)*13,0);
          const score=Math.abs(option.radius-ideal)+.23*distance(p.position,q)+crowd+
            (view ? Math.abs(distance(q,view)-ideal)*viewWeight : 9)+sample(salt+p.id+'/'+q.x+'/'+q.z)*6;
          candidates.push({post:q,view,score});
        }
        candidates.sort((a,b)=>a.score-b.score);
        const selected=candidates.find(q=>(previewNav??nav).estimate(p.position,q.post,{profile:'fast'}).reachable);
        post=selected?.post;
        lookAt=selected?.view;
        post=post??p.position;
        taken.push({...post,site});
      }
      orders.set(p.id,{site,family,post:copy(post),lookAt:copy(lookAt??center),
        partner:members[rank%2===0?rank+1:rank-1]?.id,waitUntil:old?.waitUntil??now+.35+1.6*sample(salt+p.id+'/wait')});
    }
    if(!previewNav)teamOrders.set(bot.team,{key,scope:assignmentScope,orders});
    return orders.get(bot.id);
  }
  function reachableOrder(bot,role,desired) {
    const key=[role,desired.x,desired.y,desired.z,nav.mapRevision?.()].join('/');
    const entry=alternatives.get(bot.id),old=entry?.key===key?entry:null,state=nav.status?.(bot);
    if(old&&(state?.state!=='failed'||!state.target||distance(state.target,old.position)>.7))return old.position;
    if(state?.state!=='failed'||!state.target||distance(state.target,old?.position??desired)>.7)return desired;
    const choices=role==='plant'?nav.interactionPoints?.(desired,2):map.staging?.(desired);
    const taken=(match.state.players??[]).filter(p=>p.alive&&p.id!==bot.id&&p.team===bot.team);
    for(const position of choices??[]) {
      if(distance(position,state.target)<.7||taken.some(p=>distance(p.position,position)<.85))continue;
      if(role==='plant'&&match.mode.siteFor?.({...bot,position})!==match.mode.siteFor?.({...bot,position:desired}))continue;
      if(nav.estimate(bot.position,position,{profile:'fast'}).reachable) {
        alternatives.set(bot.id,{key,position:copy(position)});
        return position;
      }
    }
    // A support assignment can hold a real standing position when every
    // entry to its preferred post is occupied. Team changes release the order.
    return role==='plant'?desired:bot.position;
  }
  function tacticalObjective(bot,roster,bomb,chosen,context) {
    const siteId=bomb.site??chosen,site=map.siteGoals[siteId];
    const order=teamOrder(bot,roster,bomb,siteId);
    if(!order)return null;
    const support=(role,position=order.post)=>({role,position:copy(reachableOrder(bot,role,position)),lookAt:copy(order.lookAt)});
    if(bomb.planted&&bot.team==='OPS'||bomb.dropped&&bot.team==='MRC') {
      const planted=bomb.planted,worker=workerFor(bot.team,roster,bomb);
      if(worker?.id!==bot.id) {
        if(!planted)return support('bomb-support');
        const partner=roster.find(p=>p.id===order.partner&&p.alive);
        const timeToFinish=worker?.interacting?Math.max(0,(bomb.required??0)-(bomb.progress??0)):worker?.total??Infinity;
        const slack=bomb.fuse-timeToFinish,now=match.state.elapsed??0;
        if(partner&&partner.id!==worker?.id&&!worker?.interacting&&slack>2&&now<order.waitUntil&&
          distance(bot.position,partner.position)>7&&distance(bot.position,bomb.position)>8)
          return {...support('retake-regroup',bot.position),navigation:{profile:'fast'}};
        return {...support('defuse-cover'),navigation:{profile:slack<2?'fast':'safe',urgent:slack<2}};
      }
      const role=planted?'defuse':'recover-bomb';
      const slack=planted ? bomb.fuse-(worker.total??0) : Infinity;
      if(planted&&!worker.interacting) {
        // Deciding who could finish first does not commit their hands or reveal an enemy.
        const threat=context?.visualThreat;
        const supportNearby=(match.state.players??roster).some(p=>p.id!==bot.id&&p.team===bot.team&&p.alive&&
          distance(p.position,bot.position)<10&&nav.lineOfSight?.(p.position,bot.position)!==false);
        const boldness=context?.personality?.boldness??.5;
        const lastChance=slack<1.1+boldness;
        if(slack<=0)return support('retake-hold');
        if(threat&&(!lastChance||(!supportNearby&&boldness<.58)))
          return {role:'contest-site',position:copy(bot.position),lookAt:copy(threat),navigation:{profile:'safe'}};
      }
      if(planted&&match.mode.canDefuse(bot))return {role,position:copy(bot.position),
        lookAt:copy(bomb.position),interact:true,mustAdvance:true,navigation:{profile:'fast',urgent:true}};
      const duration=planted?(bot.hasDefusalKit?match.config.kitDefuseTime:match.config.defuseTime):0;
      let profile='fast';
      if(planted&&context?.knowledge?.contacts?.length) {
        const safe=nav.estimate(bot.position,worker.foot,{profile:'safe',knowledge:context.knowledge,speed:match.speed?.(bot)??3.8});
        if(safe.reachable&&safe.seconds+duration+.5<bomb.fuse)profile='safe';
      }
      return {role,position:copy(worker.foot),mustAdvance:true,navigation:{profile,urgent:!planted||slack<3}};
    }
    if(bomb.planted)return support('postplant');
    if(bot.team==='OPS')return support('site-defense');
    const partner=roster.find(p=>p.alive&&p.id===order.partner);
    const now=match.state.elapsed??0,nearDeadline=(match.state.remaining??Infinity)<15;
    if(!nearDeadline&&now<order.waitUntil&&partner&&distance(bot.position,partner.position)>7&&
      distance(bot.position,site)>8) return {...support('regroup',bot.position),navigation:{profile:'fast'}};
    if(bomb.carrier===bot.id)return {role:'plant',position:copy(reachableOrder(bot,'plant',site)),interact:true,mustAdvance:true,
      navigation:{profile:nearDeadline?'fast':'safe',urgent:nearDeadline}};
    const carrier=(match.state.players??roster).find(p=>p.alive&&p.id===bomb.carrier);
    if(carrier&&distance(carrier.position,site)>10)
      return support('bomb-escort',stage(carrier.position,Math.max(0,roster.indexOf(bot)),carrier.position));
    return support('bomb-escort');
  }
  function objective(bot,ordinal,roster,context) {
    const state=match.state, bomb=state.objective;
    if (!bomb || bomb.kind !== 'defusal') return null;
    if (reservationRound !== state.round) {
      if(reservationRound!==null&&state.round<reservationRound)recentSites.length=0;
      reservationRound=state.round;
      if(tactical) {
        roundSite=map.targetSite || chooseSite(state.round);
        opening=map.createOpening?.({match,site:roundSite,seed,round:state.round});
      }
      defusingPlayerId=null; retrieverId=null; assignments.clear();teamOrders.clear();alternatives.clear();
    }
    const chosen=map.targetSite || sites[(Math.max(1,state.round || 1)-1+(Number(seed)>>>0))%sites.length];
    if(tactical&&nav?.estimate) {
      const assignment=opening?.(bot,context);
      return assignment || tacticalObjective(bot,roster,bomb,roundSite,context);
    }
    const site=map.siteGoals[chosen];
    if (bomb.planted && bomb.position) {
      if (bot.team==='OPS') {
        let defusingPlayer=roster.find(p=>p.id===defusingPlayerId && p.alive);
        if (!defusingPlayer) { defusingPlayer=nearest(roster,'OPS',bomb.position); defusingPlayerId=defusingPlayer?.id; }
        if (defusingPlayer?.id!==bot.id)
          return {role:'defuse-cover',position:stage(bomb.position,ordinal,map.siteGoals[bomb.site]),lookAt:copy(map.spawns.MRC[0])};
        if (match.mode.canDefuse(bot))
          return {role:'defuse',position:copy(bot.position),lookAt:copy(bomb.position),
            interact:true,mustAdvance:true};
        if (bomb.placement && defuseApproaches) {
          if (approachedPlacement !== bomb.placement) {
            approachedPlacement = bomb.placement;
            approach = defuseApproaches(approachedPlacement,bot.position)[0] ?? bomb.position;
          }
          return {role:'defuse',position:copy(approach),mustAdvance:true};
        }
        return {role:'defuse',position:copy(bomb.position),mustAdvance:true};
      }
      return {role:'postplant',position:stage(bomb.position,ordinal,map.siteGoals[bomb.site]),lookAt:copy(map.spawns.OPS[0])};
    }
    if (bot.team==='MRC') {
      if (bomb.dropped) {
        let retriever=roster.find(p=>p.id===retrieverId && p.alive);
        if (!retriever) { retriever=nearest(roster,'MRC',bomb.dropped); retrieverId=retriever?.id; }
        if (retriever?.id===bot.id) return {role:'recover-bomb',position:copy(bomb.dropped),mustAdvance:true};
        return {role:'bomb-support',position:stage(bomb.dropped,ordinal,site),lookAt:copy(map.spawns.OPS[0])};
      }
      retrieverId=null;
      if (bomb.carrier===bot.id) return {role:'plant',position:copy(site),interact:true,mustAdvance:true};
      const carrier=match.state.players?.find(p=>p.id===bomb.carrier && p.alive);
      const destination=carrier?.human ? carrier.position : site;
      return {role:'bomb-escort',position:stage(destination,ordinal,site),lookAt:copy(map.spawns.OPS[0])};
    }
    const defended=sites[ordinal%sites.length], positions=map.sitePositions?.[defended] || [];
    return {role:'site-defense',position:copy(positions[Math.floor(ordinal/sites.length)%positions.length] || map.siteGoals[defended]),lookAt:copy(map.spawns.MRC[0])};
  }
  function blocksCombat(bot,target) {
    if (!target?.interact || !['plant','defuse'].includes(target.role)) return false;
    const bomb=match.state.objective;
    // The approach to the brick can leave the navigation stopping radius.
    // The committed action still owns the operator's hands at that point.
    if (bomb.actor===bot.id && bomb.action===target.role) return true;
    if (distance(bot.position,target.position) > (match.config?.interactionDistance || 2.5)*.6) return false;
    if (target.role==='defuse') return bomb.planted && bot.team==='OPS';
    if (bomb.carrier!==bot.id || bot.team!=='MRC' || bomb.planted) return false;
    return Object.values(map.sites || {}).some(b=>bot.position.x>=b.min.x && bot.position.x<=b.max.x &&
      bot.position.y>=b.min.y && bot.position.y<=b.max.y && bot.position.z>=b.min.z && bot.position.z<=b.max.z);
  }
  // Prime the static perimeter and spawn routes. The real opening still
  // picks its site, orders and wait times from the live roster and clock.
  function prepareSiteRoutes(paths,watch) {
    const {round,players,objective:bomb}=match.state;
    const roster=players.filter(p=>!p.human&&p.alive);
    if(!roster.length)return;
    const site=map.targetSite||chooseSite(round,true);
    for(const team of ['OPS','MRC']) {
      const bot=roster.find(p=>p.team===team);
      if(bot)teamOrder(bot,roster,bomb,site,paths);
    }
    // Match separation order when probing the approaches to attacker spawn.
    const approach=map.spawns.OPS[0];
    roster.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    for(const p of roster)if(p.team==='MRC') {
      if(p.id===bomb.carrier)paths.findPath(p.position,map.siteGoals[site],{profile:'safe'});
      watch.chooseWatchPost(p.position,p.position,{radius:0,approach});
    }
  }
  return {objective,blocksCombat,prepareSiteRoutes};
}

export { createDefusalBotObjectives };
