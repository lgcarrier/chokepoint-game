import { installKowloonDefusalRounds, installKowloonHostageRounds } from './kowloon-round-map.js';
import { kowloonBackdrop, kowloonConfigure, kowloonGround } from './kowloon-environment.js';
import { C1 } from './kowloon-level.js';

export function createScene(mode) {
  const install = { defusal: installKowloonDefusalRounds, hostage: installKowloonHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { kowloonConfigure(); },
    level: C1, backdrop: kowloonBackdrop, ground: kowloonGround, installRounds: install[mode]
  };
}
