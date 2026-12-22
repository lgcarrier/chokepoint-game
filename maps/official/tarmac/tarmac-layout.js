import { createQuebecSurvey } from '../../shared/basilique-layout.js';
import { addTarmacAircraft } from './tarmac-aircraft.js';

// Metres, Y up. The conveyor loop runs beneath the glazed bridge.
function createTarmacLayout(){
  const N='spawn_spec_ops_security',S='spawn_mercs_curbside',A='site_a_departure_lounge',B='site_b_cargo_tarmac';
  const W='west_concourse_corridor',M='mid_glass_jetway',L='mid_baggage_conveyor_tunnel';
  const C='north_security_connector_east',E='east_baggage_sortation';
  const tile='terminal_terrazzo_reverb',steel='hollow_jetway_steel',belt='baggage_tunnel_concrete_reverb';
  const apron='tarmac_concrete',road='tarmac_asphalt';
  const survey=createQuebecSurvey('Tarmac');
  const {floors,walls,boxes,props,face,rainFaces,shelters,volume,grade,at,xyz,floor,wall,perimeter,prop}=survey;
  floor(N,'security',38,6,56,23,4,4,tile,5);
  floor(N,'checkpoint',34,18,38,23,4,4,tile,5);
  floor(N,'link',44,23,50,36,4,4,tile,3.8);
  floor(C,'airlock',56,12,64,17,4,4,apron);
  floor(C,'air-stair',56,17,64,27,4,0,apron);
  floor(C,'gate',56,27,64,33,0,0,apron);
  floor(A,'lounge',8,18,34,44,4,4,tile,5.5);
  floor(M,'jetway',34,36,66,44,4,4,steel,3.6);
  floor(M,'turn',60,44,66,50,4,4,steel,3.6);
  floor(E,'service',66,44,76,50,4,0,steel,3.6,'x');
  floor(E,'upper',76,42,91,50,0,0,belt,4.5);
  floor(E,'cargo',77,50,84,61,0,-3.5,belt,4.5);
  floor(E,'sort',66,61,91,74,-3.5,-3.5,belt,4.5);
  floor(B,'apron',64,12,96,42,0,0,apron);
  floor(W,'escalator',14,44,21,56,4,0,tile,5.5);
  floor(W,'concourse',8,56,29,82,0,0,tile,5.5);
  floor(S,'curb',21,82,64,96,0,0,road);
  floor(L,'drop',47,74,54,82,-3.5,0,belt,3.8);
  floor(L,'belts',38,61,66,74,-3.5,-3.5,belt,3.8);
  floor(L,'central',47,44,52,61,4,-3.5,steel,3.6);
  floor(L,'belt-west',39,44,45,61,-3.5,-3.5,belt,3.8);
  floor(L,'belt-east',54,44,60,61,-3.5,-3.5,belt,3.8);
  floor(L,'underpass',39,33,60,44,-3.5,-3.5,belt,3.8);

  perimeter((f,axis,side,plane,u,a,b)=>{
    const x=axis==='x',id=f.id+'-'+axis+side+'-'+u;
    let kind='panel',height=f.ceiling,depth=.36;
    if(f.zone===B||f.zone===S||f.zone===C){
      kind='mesh';height=2.65;depth=.2;
      if(f.zone===C&&x&&!side || f.zone===S&&!x&&!side){kind='panel';height=4.85;depth=.36;}
      if(f.zone===B&&x&&!side&&u<27){kind='panel';height=3.1;}
    }
    if(f.zone===M||f.id==='link'||f.zone===A&&(x&&!side||x&&u===23||!x&&!side)||
      f.id==='concourse'&&x||f.id==='security'&&!side&&!x||f.id==='upper'&&x&&side)kind='glass';
    if(f.id==='curb'&&!x&&!side)kind='glass';
    if(f.id==='escalator')kind='escalator';
    if(f.id==='apron'&&x&&!side&&u>=33)height=2.55;
    // The last bay is an open observation slot over the aircraft. Clip the
    // opening for movement but allow vision through it, including the jambs.
    const lookout=id==='jetway-z0-50';
    if(lookout){
      wall(id,a,b,.86,depth,'lookout');
      walls.at(-1).head=height;
      survey.clips.push({min:[50,4,35.82],max:[66,7.6,36.18]});
      boxes.push({id:'lookout-head',min:[50,6.96,35.82],max:[66,7.6,36.18],surface:'metal'});
      for(let i=0;i<=6;i++){
        const x=50+16*i/6;
        face([[x-.055,4.86,36],[x+.055,4.86,36],[x+.055,6.96,36],[x-.055,6.96,36]],[0,0,1],'metal');
      }
    }else wall(id,a,b,height,depth,kind);
    Object.assign(walls.at(-1),{inward:x?[1-2*side,0,0]:[0,0,1-2*side],floor:f.id});
  });
  const gates=[];
  function portal(id,axis,plane,y,start,end,center,width,height,label,back){
    const q=(u,v=0,t=0)=>axis==='x'?[plane+t,y+v,u]:[u,y+v,plane+t];
    const lo=center-width/2,hi=center+width/2;
    for(const [a,b] of [[start,lo],[hi,end]])if(b-a>.001)wall(id+'-'+a,q(a),q(b),height,.36,'panel');
    const min=q(lo,3.03,-.18),max=q(hi,height,.18);
    boxes.push({id,min,max,surface:'metal'});
    gates.push({id,axis,plane,center,width,y,height,q,min,max,label,back});
  }
  portal('checkpoint','x',34,4,18,23,20.5,4.2,5.5,'Sûreté','Portes A');
  portal('bridge','z',23,4,44,50,47,3.8,5,'Sûreté','Passerelle');
  portal('stairs','x',56,4,12,17,14.5,4.4,5,'Aire B','Sûreté');
  portal('airside','x',64,0,27,33,30,5,3.9,'Fret B','Sûreté');
  portal('a-short','x',34,4,36,44,39.8,3.4,5.5,'Passerelle','Portes A');
  portal('east','x',66,4,44,50,47,3.2,3.6,'Tri • B','Passerelle');
  portal('departures','z',82,0,21,29,25,5.2,5.5,'Départs','Sortie');
  portal('a-long','z',44,4,14,21,17.5,4.2,5.5,'Portes A','Départs');
  portal('bag-drop','z',82,0,47,54,50.5,4,4.85,'Bagages','Sortie');
  portal('central','z',44,4,47,52,49.5,3.4,3.6,'Passerelle','Bagages');
  portal('sorting','x',66,-3.5,61,74,65,3.8,4.5,'Tri • B','Bagages');
  portal('cargo','z',42,0,76,91,79.5,4.4,4.5,'Fret B','Bagages');
  // The drop-off canopy is a physical roof. The road beyond it stays wet.
  const canopy=[[21,4.3,82],[64,4.3,82],[64,4.3,86],[21,4.3,86]];
  face(canopy,[0,-1,0],'metal');
  rainFaces.push(canopy.map(p=>survey.lift(p,.29)));
  shelters.push({id:'canopy',min:[21,-.1,82],max:[64,4.3,86]});

  wall('queue',[18.2,4,29],[24.7,4,29],1.28,.41,'panel');
  wall('freight',[72.3,0,25.4],[72.3,0,33.2],1.95,.9,'panel');
  wall('flight-board',[9,0,72],[21,0,72],2.68,.62,'board');
  wall('check-in',[15,0,63],[29,0,63],2.45,.54,'board');
  wall('dispatch',[66,-3.5,68],[73,-3.5,68],2.56,.42,'panel');
  wall('baggage-office',[85,-3.5,61],[85,-3.5,69],3.8,.42,'panel');
  function place(kind,x,z,w,h,d,yaw=0,surface='metal'){
    prop(kind,x,z,w,h,d,surface);
    props.at(-1).yaw=yaw;
  }
  for(const x of [22,30,38,46,55,63])place('pillar',x,85.45,.74,4.3,.74);
  for(const [x,z] of [[14,24],[14,34],[26,24],[26,34],[12,60],[26,68],[12,77]])place('pillar',x,z,1,5.5,1,0,'concrete');
  for(const [x,z] of [[34,87.6],[54.5,87.6]])place('van',x,z,5.4,2.3,2.1);
  for(const [x,z] of [[69.77,24.8],[90,36.8]])place('tug',x,z,3.4,1.75,1.7);
  for(const [x,z] of [[69,34.3],[71.5,34.3],[74,34.3],[80,25.5],[84,30],[86.5,30],[89,30],[86,39],[70,70],[72.5,70],[88,48]])
    place('uld',x,z,2.2,1.8,1.7);
  for(const [x,z,yaw=0] of [[14,20],[23,20],[28,20],[42,17],[52.6,18],[17.5,64,0],[21,64,0],[24.5,64,0]])
    place('desk',x,z,3,1.25,1.2,yaw,'wood');
  for(const [x,z,yaw=0] of [[11,27],[15,27],[11,28.3,Math.PI],[15,28.3,Math.PI],[10.5,36],[14.25,36],[24,36],[28,36],
    [24,37.3,Math.PI],[28,37.3,Math.PI],[11,67],[11,68.3,Math.PI],[12,78],[16,78],[40,84],[60,84]])
    place('seats',x,z,3.6,1.1,.85,yaw);
  for(const [x,z] of [[10,21],[32,26],[10,40],[25.4,57.5],[27,77],[16,73.5],[41,8]])place('planter',x,z,1.2,2.7,1.2);
  for(const [x,z] of [[41,49],[41,55.3],[58,49],[58,55.3],[44,66.2],[40,67]]){
    place('belt',x,z,1.4,1.1,6,Math.PI/2);
  }
  for(const [x,z] of [[47,35.5],[53.4,35.5],[59,63],[59,71],[70.6,62.5],[80,72.4]])
    prop('belt',x,z,6,1.1,1.4,'metal',-3.5);
  for(const [x,z] of [[47,18],[49.7,18]]){
    props.push({kind:'scanner',id:'scanner-'+x,position:[x,4,z],size:[2.2,2.6,.8]});
    for(const s of [-1,1])boxes.push({id:'scanner-'+x+'-'+s,min:[x+s*.97-.13,4,z-.4],max:[x+s*.97+.13,6.28,z+.4],surface:'metal'});
    boxes.push({id:'arch-'+x,min:[x-1.1,6.28,z-.4],max:[x+1.1,6.6,z+.4],surface:'metal'});
  }
  for(const [x,z] of [[18,24],[19.6,24],[30,30],[30,31.6],[23,32],[24.6,32],[31,42],[39.5,10],[39.5,11.6],[54.2,21.6],
    [10,74],[11.6,74],[27,59],[39.5,72],[40,37],[63,72],[87,66],[88.6,66],[87,44],[92,24],[92,25.6],[67,40]])
    prop('crate',x,z,1.45,1.42,1.45,'wood');
  addTarmacAircraft(survey);

  const anchors={[N]:xyz(46,11),[S]:xyz(45,91),[A]:xyz(18,25.6),[B]:xyz(78.6,23.3),
    [W]:xyz(23,68),[M]:xyz(49.5,39.8),[L]:xyz(50,66),[C]:xyz(60,29.8),[E]:xyz(79,65)};
  const zones=[[N,'Airside Security'],[S,'Departures Curb'],[A,'Departure Lounge'],[B,'Cargo Apron'],
    [W,'West Concourse'],[M,'Glass Jetway'],[L,'Lower Baggage'],[C,'Airside Gate'],[E,'East Sortation']]
    .map(([id,name])=>{
      const parts=floors.filter(f=>f.zone===id),extent=(fn,k)=>fn(...parts.map(f=>f[k]));
      return {id,name,anchor:anchors[id],min:[extent(Math.min,'x0'),extent(Math.min,'z0')],max:[extent(Math.max,'x1'),extent(Math.max,'z1')]};
    });
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(p=>xyz(...p))});}
  link(N,A,[41,14],[39,20.5],[34,20.5],[31,23],[24,26.6]);
  link(N,M,[47,18],[47,23],[47,36]);
  link(N,C,[56,14.5],[60,16],[60,27]);
  link(C,B,[64,30],[69,30],[70,35.9],[77.6,35.9],[78,29]);
  link(A,M,[21.5,34],[21,40],[34,39.8]);
  link(M,E,[63,40],[63,47],[66,47],[76,47],[81,47],[81,50],[81,61]);
  link(S,W,[40,90],[26,90],[25,82],[25,74]);
  link(W,A,[14,67],[13,63],[15,58],[17.5,56],[17.5,44],[18.5,38]);
  link(S,L,[49,86],[50.5,82],[50.5,74]);
  link(L,M,[49.5,61],[49.5,44]);
  link(L,E,[56,65],[66,65],[74,65]);
  link(E,B,[81,61],[81,50],[79.5,42],[81,34],[78,30]);
  const spawns={OPS:[[43,10],[45,11.5],[47,14.4],[49,10],[50.3,11]].map(p=>xyz(...p)),
    MRC:[[39.5,89.5],[43.3,90],[45,91],[48,90],[52,86.2]].map(p=>xyz(...p))};
  const sites={A:volume([14,3.87,24],[26,6.5,36]),B:volume([72,-.13,22],[86,1.95,34])};
  const buyZones={OPS:[volume([38,3.85,6],[56,6.5,23])],MRC:[volume([28,-.15,82],[64,2.5,96])]};
  const chokes={west:xyz(16.4,45),mid:anchors[M],exit:xyz(79.4,44)};
  const posts=[[18.8,39],[31,36],[55,39],[77,35],[79,28]].map(p=>xyz(...p));
  const hostages=[[17.5,32],[20.5,32],[77.8,32],[80.8,32]].map(p=>xyz(...p));
  return {...survey,gates,canopy,zones,anchors,connections,spawns,sites,siteGoals:{A:anchors[A],B:anchors[B]},
    buyZones,chokes,posts,hostages,rescueGoal:xyz(45,91),rescueZones:[volume([35,-.15,86],[55,2.6,95])],
    ramps:floors.filter(f=>f.ya!==f.yb)};
}

export { createTarmacLayout };
