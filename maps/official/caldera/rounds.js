import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { roundMap } from './gameplay.js';

export function defusal(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Caldera',game=>roundMap(game));
}

export function hostage(G,config){
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:'Caldera',hostageCount:2,createMap:game=>roundMap(game,true),
    createBotObjective:createRescueBotObjectives,individualHostageMarkers:true,
    titlePremise:'Escort both hostages from the village square to the harbor landing.'
  });
}
