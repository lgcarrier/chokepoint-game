import { installNightshiftDefusalRounds, installNightshiftHostageRounds } from './nightshift-round-map.js';
import { nightshiftBackdrop, nightshiftConfigure, nightshiftGround } from './nightshift-environment.js';
import { C1 } from './nightshift-level.js';

export function createScene(mode) {
  const install = { hostage: installNightshiftHostageRounds, defusal: installNightshiftDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { nightshiftConfigure(); },
    level: C1, backdrop: nightshiftBackdrop, ground: nightshiftGround, installRounds: install[mode]
  };
}
