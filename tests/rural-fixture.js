import {square} from './district-fixture.js';

// A small synthetic rescue and patrol map, shared by all three editions.
export function ruralTerrain(){
  const {terrain:t}=square();
  for(const key of ['pool','lamps','animals','destructibles','vantage'])delete t[key];
  t.relays=[-6,0,6].map((x,i)=>({id:'relay_'+i,label:'Post '+i,pos:[x,0,4],yaw:0,zone:'plaza'}));
  t.enemySpawns=[-8,-5,-2,2,5,8].map(x=>['ground','plaza',[x,0,7]]);
  t.enemySpawns.push(['air','plaza',[0,2,8]]);
  t.doors=[];t.breakables=[];t.ladders=[];
  t.visitor={hostage:[1],restored:[2],remaster:[3]};
  t.premise='Escort the civilians to the square.';
  t.radius=3;
  t.audio[0].eqProfile='am_radio';t.audio[0].breakable=true;
  t.baseCount=t.collision.length;
  t.collision.push({surface:'metal',positions:[8,0,9,8,1,9,9,1,9]});
  return t;
}
