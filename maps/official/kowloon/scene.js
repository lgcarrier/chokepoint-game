import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createKowloonRoundMap } from './kowloon-round-map.js';
import { kowloonBackdrop, kowloonConfigure, kowloonGround } from './kowloon-environment.js';
import { C1 } from './kowloon-level.js';

function installKowloonDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Kowloon',game=>createKowloonRoundMap(game,'defusal'));
}

function installKowloonHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Kowloon',
    createMap:game=>createKowloonRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four hostages from the market to the south intersection.'});
}

export function createScene(mode) {
  const install = { defusal: installKowloonDefusalRounds, hostage: installKowloonHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { kowloonConfigure(); },
    level: C1, backdrop: kowloonBackdrop, ground: kowloonGround, installRounds: install[mode]
  };
}
