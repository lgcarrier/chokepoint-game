import {resortFinishes} from './finishes.js';
import {structure} from './structure.js';
import {buildCoast} from './coast.js';
import {pavilions,slidingDoors} from './pavilions.js';
import {fixtures} from './fixtures.js';
import {bridgeLanterns} from './environment.js';
import {wayfinding} from './wayfinding.js';
import {deckDetails} from './deck-details.js';

export function buildArt(G,root,layout,k,mesh){
  resortFinishes(G.THREE,k,layout);
  const baseboards=structure(layout,k,mesh);
  deckDetails(G.THREE,layout,k,mesh);
  bridgeLanterns(layout,k,mesh);
  const coast=buildCoast(G,root,layout,k,mesh);
  pavilions(layout,k,mesh);
  fixtures(layout,k,mesh,G.THREE);
  wayfinding(G.THREE,layout,k,mesh);
  const doors=slidingDoors(G,root,k,mesh);
  return {baseboards,reset:doors.reset,update(dt){coast.update(dt);doors.update(dt);}};
}
