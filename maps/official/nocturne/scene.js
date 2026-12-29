import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createNocturneRoundMap, createNocturneHostageBots } from './nocturne-round-map.js';
import { nocturneBackdrop, nocturneConfigure, nocturneGround } from './nocturne-environment.js';
import { C1 } from './nocturne-level.js';

function installNocturneHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.side;
  const settings = {...config, hostageSpeed:4.9, ...(mission && {mp_maxrounds:1, mp_halftime:0})};
  return installMatchRounds(G, settings, {
    mapName:'Nocturne', createMap:game => createNocturneRoundMap(game, 'hostage', globalThis.__CHOKEPOINT_MAP),
    createBotObjective:createNocturneHostageBots, individualHostageMarkers:true,
    titlePremise:'Escort all four manor hostages across the village to the bridge, or defend the manor.',
  });
}

function installNocturneDefusalRounds(G, config) {
  return installDefusalRounds(G, config, 'Nocturne', game => createNocturneRoundMap(game,'defusal'));
}

export function createScene(mode) {
  const install = { hostage: installNocturneHostageRounds, defusal: installNocturneDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { nocturneConfigure(); },
    level: C1, backdrop: nocturneBackdrop, ground: nocturneGround, installRounds: install[mode]
  };
}
