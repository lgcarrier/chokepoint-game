import { installDefusalRounds } from '../../../engine/defusal.js';
import { createWhiteoutRoundMap } from './whiteout-round-map.js';
import { whiteoutBackdrop, whiteoutConfigure } from './whiteout-environment.js';
import { C1 } from './whiteout-level.js';
import { chasmGround } from '../../shared/chasm-environment.js';

function installWhiteoutRounds(G,config) {
  const single=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,single ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Whiteout',createWhiteoutRoundMap);
}

export function createScene(mode) {
  const install = { defusal: installWhiteoutRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { whiteoutConfigure(); },
    level: C1, backdrop: whiteoutBackdrop, ground: chasmGround, installRounds: install[mode]
  };
}
