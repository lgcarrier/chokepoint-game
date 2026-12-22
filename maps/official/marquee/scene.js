import { installMarqueeHostageRounds, installMarqueeVipRounds } from './marquee-round-map.js';
import { marqueeBackdrop, marqueeConfigure, marqueeGround } from './marquee-environment.js';
import { C1 } from './marquee-level.js';

export function createScene(mode) {
  const install = { vip: installMarqueeVipRounds, hostage: installMarqueeHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { marqueeConfigure(); },
    level: C1, backdrop: marqueeBackdrop, ground: marqueeGround, installRounds: install[mode]
  };
}
