import {createChasmMesher} from '../../shared/chasm-art.js';
import {createCloisterMaterials} from '../../shared/cloister-masonry.js';
import {riverFinishes,dressTimber} from '../gorge/finishes.js';
import {masonry} from '../gorge/masonry.js';
import {crate} from '../gorge/props.js';
import {ceramics,courtyard,directions} from './ceramics.js';
import {architecture} from './architecture.js';
import {district} from './district.js';
import {finish} from './finish.js';
import {atelier} from './atelier.js';
import {surfaces} from './surfaces.js';
import {inlay} from './inlay.js';
import {terraces} from './terraces.js';

export function buildArt(G,root,layout){
  const T=G.THREE,k=createCloisterMaterials(G),mesh=createChasmMesher(T,k);
  riverFinishes(T,k);
  k.mosaic=k.pavement;k.cloth=k.marble;
  Object.assign(k,ceramics(T));
  surfaces(T,k,layout);
  inlay(T,k);
  const skyline=new T.Group();skyline.name='medina-skyline';root.add(skyline);
  const timber=[],slabs=[];
  for(const s of layout.slabs){
    if(s.kind==='stock')continue;
    (s.stairs&&s.material==='wood'?timber:slabs).push(s);
  }
  // Substitute only this slab's upper face. Its edge and underside use
  // the same masonry pass as the rest of the neighbourhood.
  const riad=slabs.find(s=>s.id==='riad');
  const baseboards=masonry({slabs,rails:layout.rails},k,{...mesh,
    face(m,points,...args){
      if(points===riad.top) courtyard(k,mesh,riad,layout.props.find(p=>p.kind==='fountain'));
      else mesh.face(m,points,...args);
    }
  });
  masonry({slabs:timber,rails:[]},{...k,limestone:k.wood,darkStone:k.wood},mesh);
  for(const p of layout.props)if(p.kind==='crate')crate(k,mesh,p);
  architecture(layout,k,mesh);
  terraces(T,k,mesh,layout.houses);
  atelier(G,layout,k,mesh);
  district(G,skyline,k,mesh);
  directions(k,mesh,layout);
  finish(T,layout,k,1-window.CZMedinaClimate.daylight);
  mesh.build(root);
  dressTimber(T,root.children.find(o=>o.material===k.wood).geometry);
  return {kit:k,baseboards};
}
