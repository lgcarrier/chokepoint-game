import { installProvingDrills } from './proving-drills.js';
import { provingBackdrop, provingConfigure, provingGround } from './proving-environment.js';
import { C1 } from './proving-level.js';

export function createScene(mode) {
  const install = { practice: G=>{G.provingDrills=installProvingDrills(G)} };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { provingConfigure(); },
    level: C1, backdrop: provingBackdrop, ground: provingGround, installRounds: install[mode]
  };
}
