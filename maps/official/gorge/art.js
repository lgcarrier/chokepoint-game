import {masonry} from './masonry.js';
import {buildProps} from './props.js';
import {buildCrossings} from './crossings.js';
import {buildVillage} from './village.js';
import {buildLandscape} from './landscape.js';
import {ceramics} from './ceramics.js';
import {municipal} from './municipal.js';
import {riverFinishes,riverPatina} from './finishes.js';

const shade=(m,name,r,g,b)=>{
  const copy=m.clone();
  copy.name='gorge-'+name;copy.color.setRGB(r,g,b);
  copy.customProgramCacheKey=m.customProgramCacheKey;
  return copy;
};

export function buildArt(G,root,layout,k,mesh){
  const started=performance.now();
  riverFinishes(G.THREE,k);
  k.ceramics=ceramics(G.THREE,k);
  k.ochre=shade(k.plaster,'sunflower',.93,.73,.48);
  k.blue=shade(k.plaster,'lagoon',.34,.66,.74);
  k.salmon=shade(k.plaster,'clay',.95,.49,.34);
  k.riverstone=shade(k.limestone,'quay',.65,.88,1.04);
  k.darkStone.color.setRGB(.36,.44,.48);
  k.olive=shade(k.iron,'patrol',.19,.198,.116);
  for(const [finish,keys] of Object.entries({
    wood:['wood','shutter'],stone:['limestone','darkStone','marble','pavement'],deck:['cobble','gravel','riverstone'],
    cement:['plaster','ochre','blue','salmon'],steel:['iron','brass','olive']
  }))for(const key of keys)k[key].userData.cpFinish=finish;
  const finishesMs=performance.now()-started;
  const baseboards=masonry(layout,k,mesh);
  buildCrossings(layout,k,mesh);
  buildProps(G,layout,k,mesh);
  buildVillage(G,layout,k,mesh);
  municipal(G.THREE,k,mesh);
  riverPatina(G.THREE,k,layout,1-window.CZGorgeClimate.daylight);
  const update=buildLandscape(G,root,k,mesh,layout);
  return {baseboards,update,finishesMs};
}
