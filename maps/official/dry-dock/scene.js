import { installDefusalRounds } from '../../../engine/defusal.js';
import { createDrydockRoundMap } from './drydock-round-map.js';
import { drydockBackdrop, drydockConfigure, drydockGround, drydockSky } from '../../shared/drydock-environment.js';
import { C1 } from './drydock-level.js';

function installDrydockRounds(G, config) {
  return installDefusalRounds(G, config, 'Dry Dock', createDrydockRoundMap);
}

export function createScene(mode) {
  const install = { defusal: installDrydockRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { drydockConfigure();drydockSky(); },
    level: C1, backdrop: drydockBackdrop, ground: drydockGround, installRounds: install[mode]
  };
}
