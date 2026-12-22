import { installCloisterDefusalRounds, installCloisterHostageRounds } from './cloister-round-map.js';
import { cloisterBackdrop, cloisterConfigure, cloisterGround } from './cloister-environment.js';
import { C1 } from './cloister-level.js';

export function createScene(mode) {
  const install = { defusal: installCloisterDefusalRounds, hostage: installCloisterHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { cloisterConfigure(); },
    level: C1, backdrop: cloisterBackdrop, ground: cloisterGround, installRounds: install[mode]
  };
}
