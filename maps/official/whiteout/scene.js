import { installWhiteoutRounds } from './whiteout-round-map.js';
import { whiteoutBackdrop, whiteoutConfigure } from './whiteout-environment.js';
import { C1 } from './whiteout-level.js';
import { chasmGround } from '../../shared/chasm-environment.js';

export function createScene(mode) {
  const install = { defusal: installWhiteoutRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { whiteoutConfigure(); },
    level: C1, backdrop: whiteoutBackdrop, ground: chasmGround, installRounds: install[mode]
  };
}
