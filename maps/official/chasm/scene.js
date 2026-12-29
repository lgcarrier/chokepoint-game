import { installDefusalRounds } from '../../../engine/defusal.js';
import { createChasmRoundMap } from './chasm-round-map.js';
import { chasmBackdrop, chasmConfigure, chasmGround } from '../../shared/chasm-environment.js';
import { C1 } from './chasm-level.js';

function installChasmRounds(G, config) {
  return installDefusalRounds(G, config, 'Chasm', createChasmRoundMap);
}

export function createScene(mode) {
  const install = { defusal: installChasmRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { chasmConfigure(); },
    level: C1, backdrop: chasmBackdrop, ground: chasmGround, installRounds: install[mode]
  };
}
