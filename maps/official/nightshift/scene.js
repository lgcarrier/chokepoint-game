import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createNightshiftRoundMap, createNightshiftHostageBots } from './nightshift-round-map.js';
import { nightshiftBackdrop, nightshiftConfigure, nightshiftGround } from './nightshift-environment.js';
import { C1 } from './nightshift-level.js';

function installNightshiftHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  const settings = {...config, hostageSpeed:4.9};
  if (mission) Object.assign(settings,{mp_maxrounds:1, mp_halftime:0, mp_startmoney:3200});
  return installMatchRounds(G,settings,{
    mapName:'Nightshift',createMap:game=>createNightshiftRoundMap(game, 'hostage', globalThis.__CHOKEPOINT_MAP),
    createBotObjective:createNightshiftHostageBots,individualHostageMarkers:true,
    titlePremise:'Escort the employees to South Plaza, or defend the executive wing.',
  });
}

function installNightshiftDefusalRounds(G, config) {
  return installDefusalRounds(G,config,'Nightshift',game=>createNightshiftRoundMap(game,'defusal'));
}

export function createScene(mode) {
  const install = { hostage: installNightshiftHostageRounds, defusal: installNightshiftDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { nightshiftConfigure(); },
    level: C1, backdrop: nightshiftBackdrop, ground: nightshiftGround, installRounds: install[mode]
  };
}
