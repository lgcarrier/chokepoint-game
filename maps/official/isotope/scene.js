import { installDefusalRounds } from '../../../engine/defusal.js';
import { createIsotopeRoundMap } from './isotope-round-map.js';
import { isotopeBackdrop, isotopeConfigure, isotopeGround } from './isotope-environment.js';
import { C1 } from './isotope-level.js';

function installIsotopeRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  return installDefusalRounds(G, mission ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Isotope', game => createIsotopeRoundMap(game, globalThis.__CHOKEPOINT_MAP?.variant));
}

export function createScene(mode) {
  const install = { defusal: installIsotopeRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { isotopeConfigure(); },
    level: C1, backdrop: isotopeBackdrop, ground: isotopeGround, installRounds: install[mode]
  };
}
