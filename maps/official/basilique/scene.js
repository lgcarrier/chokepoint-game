import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createBasiliqueRoundMap, createBasiliqueVipBots } from './basilique-round-map.js';
import { basiliqueConfigure, basiliqueGround } from '../../shared/basilique-environment.js';
import { C1 } from './basilique-level.js';
import { basiliqueBackdrop } from './basilique-landscape.js';

function installBasiliqueDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Basilique',game=>createBasiliqueRoundMap(game,'defusal'));
}

function installBasiliqueVipRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:5.38},{
    mode:'vip',mapName:'Basilique',createMap:game=>createBasiliqueRoundMap(game,'vip'),
    createBotObjective:createBasiliqueVipBots,
    titlePremise:'Escort the VIP from the sanctuary to the vans on the boulevard.',
  });
}

export function createScene(mode) {
  const install = { defusal: installBasiliqueDefusalRounds, vip: installBasiliqueVipRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { basiliqueConfigure(); },
    level: C1, backdrop: basiliqueBackdrop, ground: basiliqueGround, installRounds: install[mode]
  };
}
