import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createSwitchbackRoundMap, createSwitchbackHostageBots } from './switchback-round-map.js';
import { switchbackBackdrop, switchbackConfigure, switchbackGround } from './switchback-environment.js';
import { C1 } from './switchback-level.js';

function installSwitchbackHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  const settings = {...config,hostageSpeed:4.9};
  if (mission) Object.assign(settings,{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200});
  return installMatchRounds(G,settings,{
    mapName:'Switchback',createMap:game=>createSwitchbackRoundMap(game, 'hostage', globalThis.__CHOKEPOINT_MAP),
    createBotObjective:createSwitchbackHostageBots,individualHostageMarkers:true,
    titlePremise:'Escort all four manor hostages to the lower road turnout.',
  });
}

function installSwitchbackDefusalRounds(G, config) {
  return installDefusalRounds(G,config,'Switchback',game=>createSwitchbackRoundMap(game,'defusal'));
}

export function createScene(mode) {
  const install = { hostage: installSwitchbackHostageRounds, defusal: installSwitchbackDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { switchbackConfigure(); },
    level: C1, backdrop: switchbackBackdrop, ground: switchbackGround, installRounds: install[mode]
  };
}
