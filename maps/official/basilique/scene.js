import { installBasiliqueDefusalRounds, installBasiliqueVipRounds } from './basilique-round-map.js';
import { basiliqueConfigure, basiliqueGround } from '../../shared/basilique-environment.js';
import { C1 } from './basilique-level.js';
import { basiliqueBackdrop } from './basilique-landscape.js';

export function createScene(mode) {
  const install = { defusal: installBasiliqueDefusalRounds, vip: installBasiliqueVipRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { basiliqueConfigure(); },
    level: C1, backdrop: basiliqueBackdrop, ground: basiliqueGround, installRounds: install[mode]
  };
}
