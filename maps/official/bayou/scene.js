import { installBayouDefusalRounds, installBayouHostageRounds } from './bayou-round-map.js';
import { bayouBackdrop, bayouConfigure, bayouGround } from './bayou-environment.js';
import { C1 } from './bayou-level.js';

export function createScene(mode) {
  const install = { hostage: installBayouHostageRounds, defusal: installBayouDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { bayouConfigure(); },
    level: C1, backdrop: bayouBackdrop, ground: bayouGround, installRounds: install[mode]
  };
}
