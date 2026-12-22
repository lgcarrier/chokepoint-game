import {inflate} from './landscape.js';
import {validateDistrict} from './district-format.js';
export {validateDistrict};
export const districtLimit = 96*1024*1024;
export const isDistrict = data => data?.format==='cpmap/2' && data.kit==='district/1';
// IDs live on variants. Each arid variant has its own graphics, while
// the alpine rescue and remastered solo share the first edition.
export function districtEdition(pack,variant){
  if(!pack.editions)return undefined;
  const index=pack.variants.findIndex(v=>v.id===variant);
  if(index<0)throw Error('Invalid district variant');
  return pack.climate==='alpine'&&variant==='remaster'?0:index;
}
export async function districtBlocks(data,selected) {
  // The import checks all editions in order. At play time only decode the
  // requested buffers, keeping memory bounded by the active edition.
  if(data.editions&&selected===undefined){
    for(let i=0;i<data.editions.length;i++)await districtBlocks(data,i);
    return;
  }
  const {payload,sizes}=data.editions?data.editions[selected].graphics:data.graphics;
  const blocks=await inflate(payload,sizes);
  validateDistrict(data,blocks,selected);
  return blocks;
}
