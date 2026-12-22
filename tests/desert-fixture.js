import {square} from './district-fixture.js';

function zone(x,z){
  return {min:[x-2,-1,z-3],max:[x+2,2,z+3],cells:[[
    [-1,0,0,2-x],[1,0,0,x+2],[0,-1,0,1],[0,1,0,2],[0,0,-1,3-z],[0,0,1,z+3]
  ]]};
}
const team=x=>({starts:[-2,-1,0,1,2].map(z=>[x,0,z]),buyZones:[zone(x,0)]});
const crate=(site,z)=>({site,min:[2,0,z],max:[3,1,z+1],positions:[2,0,z,2,1,z,3,1,z,2,0,z,3,1,z,3,0,z]});

// A square with two demolition targets and one sheltered strip along its west end.
export function desertTerrain(){
  const {bounds,cameras,collision,playerStart}=square().terrain;
  return {
    bounds,cameras,collision,playerStart,contacts:[],water:[],affinitySeeds:{},
    teams:{OPS:team(-9),MRC:team(9)},sites:{A:zone(0,-6),B:zone(0,6)},
    crates:[crate('A',-5),crate('B',5)],crateIds:['box_a','box_b'],
    visitor:{defusal:[4,8],remaster:[1,2]},
    cover:[
      {loose:1,positions:collision[0].positions.slice()},
      {loose:0,positions:[-12,4,-12,-12,4,12,-4,4,12,-12,4,-12,-4,4,12,-4,4,-12]},
    ],
    audio:[{id:'breeze',synth:'wind',position:[0,2,0],gain:.08,range:14}],
  };
}
