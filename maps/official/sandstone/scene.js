import { installDefusalRounds } from '../../../engine/defusal.js';
import { createSandstoneRoundMap } from './sandstone-round-map.js';
import { installSandstoneWeather, sandstoneBackdrop, sandstoneConfigure } from './sandstone-environment.js';
import { configureDesertDaylight } from '../../shared/desert-daylight.js';
import { C1 } from './sandstone-level.js';
import { drydockGround } from '../../shared/drydock-environment.js';

function installSandstoneRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  return installDefusalRounds(G,mission ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Sandstone',createSandstoneRoundMap);
}

export function createScene(mode) {
  const install = { defusal: installSandstoneRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { sandstoneConfigure();configureDesertDaylight(new URLSearchParams(location.search).get('hour')); },
    level: async G=>installSandstoneWeather(G,await C1(G)), backdrop: sandstoneBackdrop, ground: drydockGround, installRounds: install[mode]
  };
}
