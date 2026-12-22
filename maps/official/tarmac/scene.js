import { installTarmacDefusalRounds, installTarmacHostageRounds } from './tarmac-round-map.js';
import { tarmacBackdrop, tarmacConfigure, tarmacGround } from './tarmac-environment.js';
import { C1 } from './tarmac-level.js';

export function createScene(mode) {
  const install = { defusal: installTarmacDefusalRounds, hostage: installTarmacHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { tarmacConfigure(); },
    level: C1, backdrop: tarmacBackdrop, ground: tarmacGround, installRounds: install[mode]
  };
}
