import { installIsotopeRounds } from './isotope-round-map.js';
import { isotopeBackdrop, isotopeConfigure, isotopeGround } from './isotope-environment.js';
import { C1 } from './isotope-level.js';

export function createScene(mode) {
  const install = { defusal: installIsotopeRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { isotopeConfigure(); },
    level: C1, backdrop: isotopeBackdrop, ground: isotopeGround, installRounds: install[mode]
  };
}
