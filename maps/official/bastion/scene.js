import { installBastionDefusalRounds, installBastionHostageRounds } from './bastion-round-map.js';
import { bastionConfigure, bastionGround } from './bastion-environment.js';
import { C1 } from './bastion-level.js';
import { bastionBackdrop } from '../../shared/bastion-sea.js';

export function createScene(mode) {
  const install = { defusal: installBastionDefusalRounds, hostage: installBastionHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { bastionConfigure(); },
    level: C1, backdrop: bastionBackdrop, ground: bastionGround, installRounds: install[mode]
  };
}
