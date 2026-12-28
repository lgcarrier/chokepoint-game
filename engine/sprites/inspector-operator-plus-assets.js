// Alternate C-series mounts have independent atlas caches, but use the
// installed renderer's tile decoder, motion page cache and drawing surface.
import {createVintageAssets} from './atlas.js';
export {unpack} from './operator-pages.js';

const params=new URLSearchParams(location.search);
const live=params.get('pilot')==='live';
const source=live?params.get('art'):new URL(import.meta.url).search.slice(1);
const version=['cpp','cppp','cpppp'].includes(source)?source:'plus';
const base=createVintageAssets('/__'+version+'/');
export const {motion,atlasBytes}=base;

// Keep the original live pilot's first-shot preload for benchmark parity.
// Non-pilot uniforms can fall back to installed sheets on this mount. Their
// supplements are only served by the regular game, never these study URLs.
const available=live&&version!=='plus'
  ? new Set(document.querySelector('meta[name="operator-'+version+'"]').content.split(' ')):null;
const combatRows=new WeakMap(),warming=new WeakSet();
function prepareMotion(atlas,row){
  if(!atlas.frames.supplement||warming.has(atlas)||atlas.motionReady)return;
  let rows=combatRows.get(atlas.frames);
  if(!rows){
    const key=atlas.actorImage.slice(0,-5);
    if(available?!available.has(key):!key.startsWith('cold_front-'))return;
    rows=new Set();
    for(const [name,{row:start,count}] of Object.entries(atlas.frames.actions)){
      if(!/(fire(Left)?|hit|reload)$/i.test(name))continue;
      for(let i=start;i<start+count;i++)rows.add(i);
    }
    combatRows.set(atlas.frames,rows);
  }
  if(!rows.has(row))return;
  warming.add(atlas);
  motion(atlas).then(()=>warming.delete(atlas),error=>console.warn('C+ keeps the stationary action',error));
}

export const VintageAssets={
  ...base,
  applyActorFrame(mesh,atlas,row,column,surface){
    base.applyActorFrame(mesh,atlas,row,column,surface);
    if(live)prepareMotion(atlas,row);
  }
};
