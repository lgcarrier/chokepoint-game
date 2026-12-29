import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createTarmacRoundMap } from './tarmac-round-map.js';
import { tarmacBackdrop, tarmacConfigure, tarmacGround } from './tarmac-environment.js';
import { C1 } from './tarmac-level.js';

function installTarmacDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Tarmac',game=>createTarmacRoundMap(game,'defusal'));
}

function installTarmacHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Tarmac',
    createMap:game=>createTarmacRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four hostages from the lounge and cargo apron to the curbside vans.'});
}

export function createScene(mode) {
  const install = { defusal: installTarmacDefusalRounds, hostage: installTarmacHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { tarmacConfigure(); },
    level: C1, backdrop: tarmacBackdrop, ground: tarmacGround, installRounds: install[mode]
  };
}
