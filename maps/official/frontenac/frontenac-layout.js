import { createQuebecSurvey } from '../../shared/basilique-layout.js';

// A cross-section through the terrace has two real floors. All thresholds,
// cover and roof footprints below are in the same metres as the FPS hull.
function createFrontenacLayout(){
  const N='spawn_spec_ops_courtyard',S='spawn_mercs_petit_champlain',P='south_cliff_landing';
  const A='site_a_bastion_terrace',B='site_b_grand_ballroom',W='west_breakneck_stairs';
  const K='north_courtyard_west',M='mid_dufferin_boardwalk',R='mid_fort_st_louis_crypt';
  const C='north_courtyard_east',E='east_funicular_shaft';
  const snow='snowy_cobblestone',wood='hollow_dufferin_boardwalk',hall='ballroom_marble_reverb';
  const crypt='archaeological_crypt_reverb',rail='funicular_shaft_reverb';
  const survey=createQuebecSurvey('Frimas');
  const {floors,walls,portals,props,boxes,faces,clips,roofs,rainFaces,shelters,volume,face,lift,grade,at,xyz,
    floor,wall,gate,perimeter,prop}=survey;
  floor(N,'court',38,8,54,26,6,6,snow);
  floor(N,'allee',42,26,54,38,6,6,snow);
  floor(N,'court-steps',42,38,54,42,6,5.5);
  floor(K,'archway',33,16,38,26,6,6,snow);
  floor(K,'short',30,16,33,26,6.5,6,snow,0,'x');
  floor(C,'gallery',54,16,68,26,6,6,hall,4);
  floor(A,'bastion',6,18,30,40,6.5);
  floor(B,'ballroom',68,14,94,38,6,6,hall,7.5);
  floor(M,'dufferin',24,42,76,56,5.5,5.5,wood);
  floor(M,'timber-steps',24,40,29,42,6.5,5.5);
  floor(M,'hall-steps',69,38,75,42,6,5.5);
  floor(W,'west-upper',17,40,24,48,6.5,5.5);
  floor(W,'west-fork',17,48,24,55,5.5);
  floor(W,'west-flight',17,55,24,66,5.5,1.5);
  floor(W,'switchback',17,66,32,71,1.5);
  floor(W,'west-lower',25,71,32,78,1.5,-1.5);
  floor(P,'landing',24,78,61,83,-1.5);
  floor(P,'top-flight',40,83,52,89,-1.5,-4);
  floor(P,'half-landing',40,89,52,91,-4);
  floor(P,'lower-flight',40,91,52,96,-4,-7);
  floor(S,'plaza',34,96,66,112,-7,-7,snow);
  floor(S,'rue',66,96,87,104,-7,-7,snow);
  floor(R,'crypt',47,48,61,71,-1.5,-1.5,crypt,6.3);
  floor(R,'vestibule',38,71,61,78,-1.5,-1.5,crypt,4.2);
  floor(R,'excavation',40,56,46,71,5.5,-1.5,crypt);
  floor(R,'service',61,59,70,65,-1.5,-1.5,crypt,3.65);
  floor(R,'incline',70,59,79,65,-1.5,0,crypt,3.65,'x');
  const platformZ=48.4;
  floor(E,'station',79,38,87,platformZ,6,6,rail,3.65);
  floor(E,'upper-track',79,platformZ,87,59,6,0,rail,3.65);
  floor(E,'junction',79,59,87,65,0,0,rail,3.65);
  floor(E,'lower-track',79,65,87,89,0,-7,rail);
  floor(E,'ticket-hall',79,89,87,96,-7,-7,rail,4.15);
  // Unbroken ceiling under the timber, with a separate exit at its south edge.
  const deck=floors.find(f=>f.id==='dufferin');
  face(deck.top.map(v=>lift(v,-.17)),[0,-1,0]);

  perimeter((f,axis,sign,plane,u,a,b)=>{
    const z=axis==='z',id=f.id+'-'+axis+sign+'-'+u;
    const hotel=f.zone===N||f.zone===K||f.zone===C||f.zone===B||
      (f.zone===A&&!z&&sign)||(f===deck&&z&&!sign&&u>=29&&u<69);
    const shops=f.zone===S&&z&&!sign;
    const kind=hotel?'facade':f.ceiling?'tunnel':shops?'shop':f.zone===A?'rampart':
      f.zone===S?'fence':f===deck||f.zone===W||f.id==='lower-track'?'balcony':'stair';
    const h=hotel?(f.zone===B?13.5:10)-Math.min(a[1],b[1]):f.ceiling||
      ({fence:2,shop:7.2,balcony:1.25,rampart:1.3,stair:1.15})[kind];
    // Leave the lower crypt open underneath the promenade railing.
    if(f===deck&&z&&sign&&a[0]===46){
      for(const [x,X,base] of [[46,47,-9],[47,61,4.8],[61,76,-9]])
        wall(id+'-'+x,[x,5.5,56],[X,5.5,56],h,.22,kind,true,base);
      return;
    }
    const footing=-9;
    wall(id,a,b,h,kind==='fence'||kind==='balcony'?.22:.54,kind,true,footing);
    if(kind==='rampart'){
      const count=Math.round((b[axis==='x'?2:0]-u)/3.4);
      for(let i=0;i<count;i++){
        const t=(i+.5)/count,x=a[0]+(b[0]-a[0])*t,v=a[2]+(b[2]-a[2])*t;
        const q=(l,H)=>[x+(z?l:0),a[1]+h+H,v+(z?0:l)];
        face([q(-.82,0),q(.82,0),q(.82,.52),q(-.82,.52)],z?[0,0,1]:[1,0,0]);
      }
    }
  });
  gate('northwest','x',38,6,16,26,20,4.2,3.65,4);
  gate('a-short','x',30,6.5,18,26,22,4.4,3.55,4);
  gate('boardwalk','z',42,5.5,42,54,48,4.2,4.03,4.5);
  gate('gallery-door','x',54,6,16,26,20,4.6,3.64,4);
  gate('ballroom-west','x',68,6,16,26,23,4.4,3.62,7.5);
  gate('timber','z',40,6.5,24,29,26.5,4,3.88);
  gate('ballroom-steps','z',38,6,69,75,72,4.2,4.6,7.5);
  gate('west-stair','z',40,6.5,17,24,20,4.4,3.76);
  gate('cliff','z',96,-7,40,52,46,5.5,4.65,7.2);
  gate('west-turn','z',78,-1.5,25,32,28,4.2,3.72);
  gate('fork','x',24,5.5,48,55,51,4,3.65);
  gate('crypt-door','z',78,-1.5,38,61,49,3.8,3.65,4.2);
  gate('crypt-exit','z',56,5.5,40,46,43,3.4,3.31);
  gate('service-door','x',61,-1.5,59,65,62,3.2,3.28,6.3);
  gate('rail-door','x',79,0,59,65,62,3.2,3.3,3.65);
  gate('lower-arch','z',96,-7,79,87,83,4,3.78,4.15);
  gate('ballroom-south','z',38,6,79,87,83,4,3.3,7.5);
  // Low partitions separate the digs from the archway.
  wall('relic-wall',[49,-1.5,68],[49,-1.5,72],4.2,.54,'tunnel');
  gate('excavation-door','z',71,-1.5,49,61,54,4.2,3.64,6.3);
  gate('crypt-inner','x',49,-1.5,64,68,66,3.2,3.4,6.3);

  wall('stage-wing',[84,6,18],[84,6,33.5],2.7,.42,'screen');
  const kiosks=[[11,6.5,31,2.4],[54,5.5,50,3.25]];
  for(const [x,y,z,r] of kiosks){
    const outline=[];
    for(let i=0;i<8;i++){
      const t=(i+.5)*Math.PI/4,u=x+r*Math.sin(t),v=z+r*Math.cos(t);
      prop('standard',u,v,.26,3.58,.26,'metal');
      outline.push([u,y+3.55,v]);
    }
    face(outline,[0,-1,0],'metal');rainFaces.push(outline);
  }
  for(const x of [73,89])for(const z of [18,26,34])prop('pier',x,z,1.4,5.1,1.4);
  for(const [x,z] of [[50,52],[58,52],[50,60],[58,60]])prop('column',x,z,1.16,4.35,1.16,'stone',0);
  for(const x of [39,60])prop('van',x,103,5.4,2.3,2.1,'metal');
  for(const [x,z] of [[45.72,43.43],[50.28,43.43],[24.35,38.68],[28.65,38.68]])
    prop('timber',x,z,.25,3.18,2.04,'wood');
  for(const [x,z,w,h,d,limit] of [
    [12,21,2.27,1.55,1.9],[23,26.55,2.12,1.48,1.6],[25.7,28.1,1.62,1.23,1.52],[14.9,37,2.72,1.37,1.61],
    [19,53.5,1.52,1.32,1.52],[30.45,67.5,1.45,1.42,1.4],[36.6,81.4,2.7,1.39,1.5],[59,79.3,1.75,1.15,1.65],
    [31.5,46.8,2.34,1.56,1.6],[38,53.4,1.6,1.28,1.55],[63.7,44,2.7,1.38,1.76],[69.1,51.3,1.5,1.27,1.5],
    [43.9,29,2.1,1.47,1.64],[51,34,2.4,1.55,1.95],[40.4,14.7,1.7,1.3,1.5],[61.4,23.8,2.4,1.65,1.6],
    [78,21.8,2.34,1.65,2.67],[85,24,1.6,1.51,2],[85,26,1.5,1.24,1.54],[76,31,2.34,1.38,1.75],
    [91.6,19.7,1.64,1.18,1.6],[80.5,42.1,1.42,1.38,1.54],[85.65,60.5,1.65,1.56,1.6],
    [80.5,91,1.4,1.34,1.6],[59.4,56,1.42,1.34,1.6,0],[52,64.3,1.56,1.4,1.55],[67.5,60.4,1.47,1.3,1.56],
    [66.2,100.6,2.34,1.5,1.74],[51.2,108.8,1.63,1.32,1.54]
  ])prop('crate',x,z,w,h,d,'wood',limit);
  for(const [x,z] of [[22.4,34.7],[10.1,26.2],[33.7,54.6],[57,81.93]])prop('sandbags',x,z,3.1,1.18,1,'sand');
  for(const [x,z] of [[7.1,22.4],[37,23.8],[53,30],[75,47],[35.15,108.4],[69.25,26.5],[92.9,31]])
    prop('bench',x,z,.78,1.03,2.6,'wood');
  for(const [x,z,fire] of [[27.8,32,1],[40,24,1],[32.9,79.3,1],[56,97.4,1],[59,54,1],
    [48,58,0],[40.1,73,0],[80,64,0],[85.8,39,0],[81,94.5,0],[24.9,50,0],[69.5,36.5,0]])
    prop(fire?'fire-barrel':'flare',x,z,fire?.76:.16,fire?1.03:.18,fire?.76:.16,'metal');

  const anchors={[N]:xyz(46,18),[S]:xyz(48,101),[P]:xyz(46,80.5),[A]:xyz(16,29),[B]:xyz(86.5,28.6),
    [K]:xyz(35,21),[W]:xyz(21,51),[M]:xyz(48,49),[R]:xyz(54,54,0),[E]:xyz(83,62),[C]:xyz(61,20)};
  const zones=[
    [N,'Cour d’honneur'],[S,'Le P’tit Grelot'],[P,'Cap Cristal'],[A,'Bastion'],[B,'Grand Ballroom'],
    [W,'Escalier Tire-Mollets'],[K,'West Archway'],[M,'Terrasse des Flocons'],[R,'Fort Givre'],
    [C,'East Gallery'],[E,'Funiculaire']
  ].map(([id,name])=>{
    const parts=floors.filter(f=>f.zone===id),extent=(fn,k)=>fn(...parts.map(f=>f[k]));
    return {id,name,min:[extent(Math.min,'x0'),extent(Math.min,'z0')],max:[extent(Math.max,'x1'),extent(Math.max,'z1')],anchor:anchors[id]};
  });
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(q=>xyz(...q))});}
  link(N,K,[38,20]);
  link(K,A,[30,22],[21,22]);
  link(N,M,[48,26],[48,42]);
  link(N,C,[54,20]);
  link(C,B,[68,23],[75,23],[81,26],[82.5,34.5]);
  link(M,A,[30,50],[26.5,44],[26.5,40],[26.5,32]);
  link(M,B,[54,45],[72,46],[72,38],[81,35]);
  link(S,P,[46,96],[46,87]);
  link(P,W,[28,78],[28,69],[21,69],[21,58]);
  link(W,M,[24,51],[33,51]);
  link(W,A,[20,40]);
  link(P,R,[49,78],[54,71]);
  link(R,M,[54,66],[49,66],[48,74],[43,74],[43,56]);
  link(R,E,[54,62],[61,62],[79,62]);
  link(S,E,[63,99],[83,99],[83,96],[83,84]);
  link(E,B,[83,50],[83,38]);
  const spawns={OPS:[[43,11],[44.5,9],[45,18.5],[46,9.3],[52.5,20]].map(q=>xyz(...q)),
    MRC:[[41,98.7],[46,97],[50,101],[57,100],[65.45,97]].map(q=>xyz(...q))};
  const sites={A:volume([12,6.37,24],[24,9,36]),B:volume([74,5.87,20],[88,8.5,32])};
  const buyZones={OPS:[volume([38,5.85,8],[54,8.5,26])],MRC:[volume([34,-7.15,96],[66,-4.5,112])]};
  const chokes={west:xyz(20,51.5),mid:xyz(46,45),exit:xyz(83,platformZ)};
  const posts=[[18,34.5],[25,23.4],[46.8,51.5],[85.3,34.7],[74.35,22.12]].map(q=>xyz(...q));
  const guardViews=[[20,40],[46,90],[54,71],[83,50],[46,96]].map(q=>xyz(...q));
  // Alternate the Bastion and the ballroom's screened east aisle so the
  // first two rescue assignments send a team to each pair.
  const hostages=[xyz(14.5,25),xyz(86.5,29),xyz(17,25),xyz(88.75,29.5)];
  return {floors,walls,faces,boxes,clips,portals,roofs,props,shelters,rainFaces,grade,at,zones,anchors,connections,
    spawns,sites,siteGoals:{A:anchors[A],B:anchors[B]},buyZones,chokes,posts,guardViews,kiosks,hostages,vipSpawn:xyz(46,14.2),vipGoal:xyz(48,107),
    ramps:floors.filter(f=>f.ya!==f.yb)};
}

export { createFrontenacLayout };
