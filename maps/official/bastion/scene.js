import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createBastionRoundMap } from './bastion-round-map.js';
import { bastionConfigure, bastionGround } from './bastion-environment.js';
import { C1 } from './bastion-level.js';
import { bastionBackdrop } from '../../shared/bastion-sea.js';

function installBastionDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Bastion',game=>createBastionRoundMap(game,'defusal'));
}

function installBastionHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Bastion',
    createMap:game=>createBastionRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort all four hostages from the Zodiac dock to the north parapet.'});
}

export function createScene(mode) {
  const install = { defusal: installBastionDefusalRounds, hostage: installBastionHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { bastionConfigure(); },
    level: C1, backdrop: bastionBackdrop, ground: bastionGround, installRounds: install[mode]
  };
}
