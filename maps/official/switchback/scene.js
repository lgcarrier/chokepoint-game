import { installSwitchbackDefusalRounds, installSwitchbackHostageRounds } from './switchback-round-map.js';
import { switchbackBackdrop, switchbackConfigure, switchbackGround } from './switchback-environment.js';
import { C1 } from './switchback-level.js';

export function createScene(mode) {
  const install = { hostage: installSwitchbackHostageRounds, defusal: installSwitchbackDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { switchbackConfigure(); },
    level: C1, backdrop: switchbackBackdrop, ground: switchbackGround, installRounds: install[mode]
  };
}
