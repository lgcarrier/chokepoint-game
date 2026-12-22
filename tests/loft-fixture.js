import {square} from './district-fixture.js';

export function loftTerrain(){
  const {terrain:t}=square();
  for(const key of ['pool','lamps','animals','destructibles','vantage','extraction','enemySpawns',
    'zones','interiorBoxes','relays','guards','radius'])delete t[key];
  const area=(x,z)=>({
    min:[x-2,0,z-3],max:[x+2,2,z+3],
    cells:[[[1,0,0,x+2],[-1,0,0,2-x],[0,0,1,z+3],[0,0,-1,3-z],[0,1,0,2],[0,-1,0,0]]]
  });
  for(const [team,starts] of Object.entries(t.teams))
    t.teams[team]={starts,buyZones:[area(starts[0][0],0)]};
  t.hostages=[[5,0,-7],[6,0,-7],[5,0,7],[6,0,7]];
  t.rescue=[area(-8,-7),area(-8,7)];
  t.visitor=[1,2,3];
  t.doors=[];t.breakables=[];t.ladders=[];
  t.audio[0].eqProfile='pa_ceiling';t.audio[0].synth='waltz';
  t.contacts=[{surface:'snow',positions:t.collision[0].positions}];
  return t;
}
