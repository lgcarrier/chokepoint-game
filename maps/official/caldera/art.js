import {harborRose} from './inlay.js';
import {riverFinishes,dressTimber} from '../gorge/finishes.js';
import {islandFinishes,patina} from './finishes.js';
import {signs} from './wayfinding.js';
import {village} from './village.js';
import {masonry,stairLights} from './masonry.js';
import {furnishings} from './cellar.js';

export function buildArt(G,root,l,k,mesh){
  riverFinishes(G.THREE,k);
  islandFinishes(G.THREE,k);
  k.enamel.color.setHex(0x154d82);
  k.shutter.color.setHex(0x1b5ca2);
  k.limestone.color.setRGB(.97,1.08,1.15);
  k.darkStone.color.setRGB(.36,.44,.54);
  // Keep the light, baked pool and cage together on the high side of
  // each soffit step. These positions are used only by the scene.
  for(const p of l.sconces)if(p[2]===41.5||p[2]===48.5)p[2]-=.31;
  const baseboards=masonry(l,k,mesh);
  harborRose(G.THREE,mesh);
  furnishings(l,k,mesh,G.THREE);
  village(G,root,l,k,mesh);
  signs(G.THREE,l,k,mesh);
  patina(G.THREE,l,k,1-window.CZCalderaClimate.daylight,stairLights(l,k,mesh));
  return {baseboards,finish(){
    dressTimber(G.THREE,root.children.find(o=>o.material===k.wood).geometry);
  }};
}
