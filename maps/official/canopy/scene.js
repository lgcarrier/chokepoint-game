import { installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createCanopyRoundMap, createCanopyHostageBots } from './canopy-round-map.js';
import { canopyBackdrop, canopyConfigure, canopyGround } from './canopy-environment.js';
import { C1 } from './canopy-level.js';

function installCanopyHostageRounds(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installMatchRounds(G,{...config,hostageSpeed:4.9,...(solo&&{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})},{
    mapName:'Canopy',createMap:game=>createCanopyRoundMap(game,'hostage'),createBotObjective:createCanopyHostageBots,
    individualHostageMarkers:true,titlePremise:globalThis.__CHOKEPOINT_MAP?.variant==='canopy_hangar_snatch'
      ?'Lead the captives from the signal hangar to the jungle clearing.'
      :'Lead the captives from the temple and signal hangar to the jungle clearing.'});
}
function installCanopyDefusalRounds(G,config){
  return installDefusalRounds(G,config,'Canopy',game=>createCanopyRoundMap(game,'defusal'));
}

export function createScene(mode) {
  const install = { hostage: installCanopyHostageRounds, defusal: installCanopyDefusalRounds };
  if (!Object.hasOwn(install,mode)) throw Error('Unsupported mission');
  return {
    configure() { canopyConfigure(); },
    level: C1, backdrop: canopyBackdrop, ground: canopyGround, installRounds: install[mode]
  };
}
