import { createFrontenacRoundMap } from './frontenac-gameplay.js';
import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

function createFrontenacVipBots({match,map,seed=0}) {
  let objective,route,index;
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.15;
  return {objective(bot,ordinal,roster,context) {
    const state=match.state;
    if(state.objective!==objective) {
      objective=state.objective;
      route=map.routes[((state.round+seed-1)>>>0)%map.routes.length];
      index=0;
    }
    if(bot.team==='MRC') {
      const slot=ordinal%map.guardPositions.length;
      return {role:'guard',position:map.guardPositions[slot],lookAt:map.guardViews[slot]};
    }
    const {vip}=objective;
    const gap=CZ.distance(bot.position,vip.position);
    if(vip.leader===bot.id) {
      if(gap>5)return {role:'escort',position:{...bot.position}};
      while(index<route.length&&near(bot.position,route[index]))index++;
      const status=context?.navStatus;
      if(route[index]&&status?.state==='failed'&&status.target&&near(status.target,route[index]))index++;
      return {role:'escort',position:route[index]||map.rescueGoal,walking:false};
    }
    const leader=vip.human?vip:match.getPlayer(vip.leader);
    if(gap<3.1)return {role:'escort-support',position:{...bot.position},lookAt:map.rescueGoal};
    return {role:'escort-support',position:{...vip.position},walking:gap<5,teammateId:leader?.id};
  }};
}

function installFrontenacDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Frimas',game=>createFrontenacRoundMap(game,'defusal',globalThis.__CHOKEPOINT_MAP?.variant));
}

function installFrontenacHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mode:'hostage',mapName:'Frimas',createMap:game=>createFrontenacRoundMap(game,'hostage'),
    createBotObjective:createRescueBotObjectives,individualHostageMarkers:true,
    titlePremise:'Escort two hostages from the Bastion and two from the ballroom to the vans in Le P’tit Grelot.',
  });
}

function installFrontenacVipRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:5.38},{
    mode:'vip',mapName:'Frimas',createMap:game=>createFrontenacRoundMap(game,'vip'),
    createBotObjective:createFrontenacVipBots,
    titlePremise:'Escort the VIP from the courtyard to the vans in Le P’tit Grelot.',
  });
}

export { installFrontenacDefusalRounds, installFrontenacHostageRounds, installFrontenacVipRounds };
