import { installProvingDrills } from './proving-drills.js';
import { provingBackdrop, provingConfigure, provingGround } from './proving-environment.js';
import { C1 } from './proving-level.js';
import { installDefusalRounds } from '../../../engine/defusal.js';
import { createProvingRoundMap } from './proving-round-map.js';

export function createScene(mode) {
  const install = {
    practice: G => { G.provingDrills = installProvingDrills(G); },
    defusal: (G, config) => installDefusalRounds(G, config, 'Proving Grounds', createProvingRoundMap),
  };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { provingConfigure(); },
    level: G => C1(G, mode === 'defusal'), backdrop: provingBackdrop, ground: provingGround, installRounds: install[mode]
  };
}
