import {installDefusalRounds} from '../../../engine/defusal.js';
import {installMatchRounds} from '../../../engine/match.js';
import {createRescueBotObjectives} from '../../../engine/bots/rescue.js';
import {roundMap} from './gameplay.js';

export function defusal(G,config) {
  const solo = globalThis.__CHOKEPOINT_MAP?.group==='solo';
  const rules = solo ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config;
  return installDefusalRounds(G,rules,'Monsoon',game=>roundMap(game));
}

export function hostage(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:'Monsoon',hostageCount:2,individualHostageMarkers:true,
    createMap:game=>roundMap(game,true),createBotObjective:createRescueBotObjectives,
    titlePremise:'Escort both hostages from the bungalows to the arrival pier.',
  });
}
