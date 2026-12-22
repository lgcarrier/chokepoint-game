import { installFrontenacDefusalRounds, installFrontenacVipRounds } from './frontenac-round-map.js';
import { frontenacBackdrop, frontenacConfigure, frontenacGround } from './frontenac-environment.js';
import { C1 } from './frontenac-level.js';

export function createScene(mode) {
  const install = { defusal: installFrontenacDefusalRounds, vip: installFrontenacVipRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { frontenacConfigure(); },
    level: C1, backdrop: frontenacBackdrop, ground: frontenacGround, installRounds: install[mode]
  };
}
