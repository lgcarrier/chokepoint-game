import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createStationMap, stationName } from './gameplay.js';

export function installDefusal(G,config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group==='solo';
  const settings = mission ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config;
  return installDefusalRounds(G,settings,stationName,game=>createStationMap(game,'defusal'));
}

export function installHostage(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:stationName, createMap:game=>createStationMap(game,'hostage'),
    createBotObjective:createRescueBotObjectives, individualHostageMarkers:true,
    titlePremise:'Escort the station staff from the mezzanine and ticket hall to Transit Control.',
  });
}
