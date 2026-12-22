import {desertTerrain} from './desert-fixture.js';

// A small defusal map with spherical buying areas and two ambient sources.
export function factoryTerrain(){
  const {cover,crateIds,...t}=desertTerrain();
  for(const team of Object.values(t.teams))
    team.buyZones=team.starts.map(center=>({center,radius:3}));
  t.audio=[
    {id:'hall',position:[4,2,6],synth:'waltz',eqProfile:'muffled_wall',range:8,gain:.12},
    {id:'patio',position:[-5,1,-6],synth:'flamenco',eqProfile:'open_window',range:9,gain:.12}
  ];
  t.visitor=[3,4,5];
  t.crates=[];t.doors=[];t.breakables=[];t.ladders=[];t.hazards=[];
  return t;
}

// An upper plaza and a lower trench with a short vertical lip between them.
export function railTerrain(){
  const t=factoryTerrain();
  t.connector={upper:[-2,0,-.75],lower:[-2,-.9,.75],lanes:3};
  t.audio=[
    {id:'singer',position:[3,2,6],synth:'bird',triggered:true,range:10,gain:.12},
    {id:'flight',position:[5,4,-6],synth:'flyby',triggered:true,range:14,gain:.11}
  ];
  const floor=(z0,z1,y)=>[-12,y,z0,-12,y,z1,12,y,z1,-12,y,z0,12,y,z1,12,y,z0];
  t.collision=[{surface:'concrete',positions:[...floor(-12,0,0),...floor(0,12,-.9)]}];
  t.playerStart=[-9,0,-5,0];
  for(const team of Object.values(t.teams)){
    team.starts=team.starts.map(([x,y,z])=>[x,y,z-5]);
    team.buyZones=team.starts.map(center=>({center,radius:3}));
  }
  return t;
}
