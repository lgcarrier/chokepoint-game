import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { createMarqueeRoundMap, createMarqueeVipBots } from './marquee-round-map.js';
import { marqueeBackdrop, marqueeConfigure, marqueeGround } from './marquee-environment.js';
import { C1 } from './marquee-level.js';

function installMarqueeVipRounds(G,config) {
  const mission=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  const settings={...config,hostageSpeed:5.38,...(mission && {mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})};
  return installMatchRounds(G,settings,{
    mode:'vip',mapName:'Marquee',createMap:game=>createMarqueeRoundMap(game,'vip'),
    createBotObjective:createMarqueeVipBots,
    titlePremise:'Escort the VIP to the marquee limousine or the loading dock vans.',
  });
}

function installMarqueeHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:'Marquee',createMap:game=>createMarqueeRoundMap(game,'hostage'),
    createBotObjective:createRescueBotObjectives,individualHostageMarkers:true,
    titlePremise:'Bring the opera staff to the limousine or the loading dock vans.',
  });
}

export function createScene(mode) {
  const install = { vip: installMarqueeVipRounds, hostage: installMarqueeHostageRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { marqueeConfigure(); },
    level: C1, backdrop: marqueeBackdrop, ground: marqueeGround, installRounds: install[mode]
  };
}
