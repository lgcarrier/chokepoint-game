import { installRig09DefusalRounds, installRig09HostageRounds } from './rig09-round-map.js';
import { rig09Backdrop, rig09Configure, rig09Ground } from './rig09-environment.js';
import { C1 } from './rig09-level.js';

export function createScene(mode) {
  const install = { defusal: installRig09DefusalRounds, hostage: installRig09HostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { rig09Configure(); },
    level: C1, backdrop: rig09Backdrop, ground: rig09Ground, installRounds: install[mode]
  };
}
