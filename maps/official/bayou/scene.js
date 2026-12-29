import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createBayouRoundMap, createBayouHostageBots } from './bayou-round-map.js';
import { bayouBackdrop, bayouConfigure, bayouGround } from './bayou-environment.js';
import { C1 } from './bayou-level.js';

function installBayouHostageRounds(G,config) {
  const settings={...config,hostageSpeed:4.9};
  if(globalThis.__CHOKEPOINT_MAP?.group==='solo')Object.assign(settings,{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200});
  return installMatchRounds(G,settings,{mapName:'Bayou',createMap:game=>createBayouRoundMap(game, 'hostage', globalThis.__CHOKEPOINT_MAP),
    createBotObjective:createBayouHostageBots,individualHostageMarkers:true,
    titlePremise:'Bring the sawmill and smuggler compound hostages to the airboat landing.'});
}

function installBayouDefusalRounds(G,config) {
  return installDefusalRounds(G,config,'Bayou',game=>createBayouRoundMap(game,'defusal'));
}

export function createScene(mode) {
  const install = { hostage: installBayouHostageRounds, defusal: installBayouDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { bayouConfigure(); },
    level: C1, backdrop: bayouBackdrop, ground: bayouGround, installRounds: install[mode]
  };
}
