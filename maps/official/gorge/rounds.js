import {installDefusalRounds} from '../../../engine/defusal.js';
import {installMatchRounds} from '../../../engine/match.js';
import {gorgeBots,roundMap} from './gameplay.js';

export function hostage(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP.group==='solo';
  return installMatchRounds(G,{...config,hostageSpeed:4.9,...(solo&&{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})},{
    mapName:'Gorge',hostageCount:2,createMap:g=>roundMap(g,true),createBotObjective:gorgeBots,
    individualHostageMarkers:true,titlePremise:'Escort both hostages from the hillside church to the riverside dock.'});
}

export function defusal(G,config){
  return installDefusalRounds(G,config,'Gorge',g=>roundMap(g,false));
}
