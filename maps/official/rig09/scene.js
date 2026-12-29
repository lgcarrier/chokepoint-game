import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createRig09RoundMap } from './rig09-round-map.js';
import { rig09Backdrop, rig09Configure, rig09Ground } from './rig09-environment.js';
import { C1 } from './rig09-level.js';

function installRig09DefusalRounds(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Rig 09',game=>createRig09RoundMap(game,'defusal'));
}

function installRig09HostageRounds(G,config){
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Rig 09',
    createMap:game=>createRig09RoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four crew members from the derrick and processing hall to the supply dock.'});
}

export function createScene(mode) {
  const install = { defusal: installRig09DefusalRounds, hostage: installRig09HostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { rig09Configure(); },
    level: C1, backdrop: rig09Backdrop, ground: rig09Ground, installRounds: install[mode]
  };
}
