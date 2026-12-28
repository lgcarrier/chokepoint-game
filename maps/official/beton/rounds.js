import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { betonName, createBetonMap } from './gameplay.js';

export function installDefusal(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  const settings=solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config;
  return installDefusalRounds(G,settings,betonName,game=>createBetonMap(game));
}

export function installHostage(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:betonName,createMap:game=>createBetonMap(game,'hostage'),
    createBotObjective:createRescueBotObjectives,hostageCount:2,individualHostageMarkers:true,
    titlePremise:'Escort both residents from the duplex to the riverfront colonnade.',
  });
}
