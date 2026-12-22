import { installCanopyDefusalRounds, installCanopyHostageRounds } from './canopy-round-map.js';
import { canopyBackdrop, canopyConfigure, canopyGround } from './canopy-environment.js';
import { C1 } from './canopy-level.js';

export function createScene(mode) {
  const install = { hostage: installCanopyHostageRounds, defusal: installCanopyDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { canopyConfigure(); },
    level: C1, backdrop: canopyBackdrop, ground: canopyGround, installRounds: install[mode]
  };
}
