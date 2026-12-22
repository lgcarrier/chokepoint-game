import {desertTerrain} from './desert-fixture.js';
import {ruralTerrain} from './rural-fixture.js';

export function oasisTerrain(){
  const {cover,teams,sites,audio,collision}=desertTerrain();
  const {bounds,playerStart,cameras,zones,enemySpawns,relays,extraction}=ruralTerrain();
  for(const team of Object.values(teams))team.buyZones=team.buyZones.map(({min,max})=>({min,max}));
  return {
    bounds,playerStart,cameras,collision,zones,enemySpawns,relays,extraction,cover,teams,audio,
    contacts:[],crates:[],water:[],interiorBoxes:[[-2,0,-2,2,3,2]],vantage:[[1,0,1],[2,1,3]],
    visitor:{defusal:[1],standard:[2]},affinitySeeds:{},cargo:[],
    sites:{A:{min:sites.A.min,max:sites.A.max},B:{min:sites.B.min,max:sites.B.max}},
    siteGoals:{A:[0,.1,-6],B:[0,.1,6]},ledge:{min:[-1,.9,-5],max:[1,1.1,-4.6]}
  };
}
