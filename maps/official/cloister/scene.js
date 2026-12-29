import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createCloisterRoundMap } from './cloister-round-map.js';
import { cloisterBackdrop, cloisterConfigure, cloisterGround } from './cloister-environment.js';
import { C1 } from './cloister-level.js';

function installCloisterDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Cloister',game=>createCloisterRoundMap(game,'defusal'));
}
function installCloisterHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Cloister',
    createMap:game=>createCloisterRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the abbey captives from the bell tower and wine cellar to the village gate.'});
}

export function createScene(mode) {
  const install = { defusal: installCloisterDefusalRounds, hostage: installCloisterHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { cloisterConfigure(); },
    level: C1, backdrop: cloisterBackdrop, ground: cloisterGround, installRounds: install[mode]
  };
}
