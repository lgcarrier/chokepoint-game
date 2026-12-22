import { installFurnaceRounds } from './furnace-round-map.js';
import { furnaceBackdrop, furnaceConfigure, furnaceGround } from './furnace-environment.js';
import { C1 } from './furnace-level.js';

export function createScene(mode) {
  const install = { defusal: installFurnaceRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { furnaceConfigure(); },
    level: C1, backdrop: furnaceBackdrop, ground: furnaceGround, installRounds: install[mode]
  };
}
