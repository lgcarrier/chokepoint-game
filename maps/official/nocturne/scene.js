import { installNocturneDefusalRounds, installNocturneHostageRounds } from './nocturne-round-map.js';
import { nocturneBackdrop, nocturneConfigure, nocturneGround } from './nocturne-environment.js';
import { C1 } from './nocturne-level.js';

export function createScene(mode) {
  const install = { hostage: installNocturneHostageRounds, defusal: installNocturneDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { nocturneConfigure(); },
    level: C1, backdrop: nocturneBackdrop, ground: nocturneGround, installRounds: install[mode]
  };
}
