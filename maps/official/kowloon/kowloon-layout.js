import { createQuebecSurvey } from '../../shared/basilique-layout.js';

// The survey is shared with Basilique. Metres, Y up, north toward decreasing Z.
// Ground, bridge and concourse are separate surfaces even at identical X/Z.
function createKowloonLayout(){
  const N='spawn_spec_ops_transit_plaza',S='spawn_mercs_intersection';
  const A='site_a_market_terrace',B='site_b_wet_market_hall',W='west_tenement_street';
  const M='mid_neon_market_alley',K='mid_overhead_catwalk',L='mid_subway_concourse';
  const C='north_plaza_connector_east',E='east_neon_back_alley';
  const road='wet_asphalt',paving='wet_concrete',steel='hollow_steel_catwalk';
  const hall='wet_market_tile_reverb',tile='subway_tile_reverb';
  const survey=createQuebecSurvey('Kowloon');
  const {floors,walls,props,boxes,faces,clips,roofs,rainFaces,shelters,volume,face,lift,grade,at,xyz,
    floor,wall,perimeter,prop}=survey;
  floor(N,'plaza',38,6,56,22,4,4,paving);
  floor(N,'west-gate',38,22,42,25,4,4,paving);
  floor(N,'terrace-steps',34,20,38,25,4.5,4,paving,0,'x');
  floor(C,'loading',56,16,64,30,4,4,paving);
  floor(A,'terrace',7,20,34,44,4.5,4.5,paving);
  floor(B,'hall',64,16,91,44,4,4,hall,6.5);
  floor(W,'long-steps',17,44,21,56,4.5,0,paving);
  floor(W,'street',10,56,28,82,0,0,road);
  floor(S,'crosswalk',24,82,65,96,0,0,road);
  floor(M,'service',43,22,48,34,4,0,paving);
  floor(M,'underpass',40,34,56,50,0,0,road);
  floor(M,'alley',40,50,50,52,0,0,road);
  floor(M,'stalls',35,52,50,62,0,0,road);
  floor(M,'night-market',35,62,56,82,0,0,road);
  floor(K,'west-span',34,34,37,40,4.5,4.2,steel,0,'x');
  floor(K,'bridge',37,34,62,40,4.2,4.2,steel);
  floor(K,'east-span',62,34,64,40,4.2,4,steel,0,'x');
  // The opening brief sends players from Mid to the high route. A separate
  // short flight preserves the uninterrupted north-south lane under the span.
  floor(K,'short-steps',37,40,40,52,4.2,0,steel);
  for(const f of floors.filter(f=>f.zone===K&&f.id!=='short-steps')){
    face(f.top.map(p=>lift(p,-.42)),[0,-1,0],'metal');
    shelters.push({id:f.id,min:[f.x0,-.1,f.z0],max:[f.x1,3.78,f.z1]});
  }

  floor(L,'entry',56,73,61,82,-4.5,0,tile);
  floor(L,'concourse',47,62,68,73,-4.5,-4.5,tile,4);
  floor(L,'escalators',50,50,55,62,0,-4.5,steel);
  floor(E,'tunnel',68,67,86,73,-4.5,-4.5,tile,4);
  floor(E,'lower-exit',76,56,82,67,0,-4.5,tile);
  floor(E,'back-alley',74,53,86,56,0,0,road);
  floor(E,'upper-exit',76,44,82,53,4,0,paving);

  // Generate independent wall runs for each side of a change of grade.
  // A trim strip on the high side must never bridge across the lower flight.
  perimeter((f,axis,side,plane,u,a,b)=>{
    const x=axis==='x',id=f.id+'-'+axis+side+'-'+u;
    const inward=x?[1-2*side,0,0]:[0,0,1-2*side];
    const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
    let kind='wall',h=3.25,d=.46;
    if(f.zone===K){kind='balcony';h=1.18;d=.15;}
    else if(f.zone===B){kind='arcade';h=6.5;}
    else if(f.ceiling){kind='station';h=f.ceiling;}
    else if(f.zone===L||f.id==='lower-exit'){kind='tile';h=5.65;d=.39;}
    else if(f.ya!==f.yb){kind='stair';h=1.45;}
    else if(length>=5&&(
      f.id==='street'&&x||f.id==='crosswalk'&&(side&&axis==='z'||x)||
      f.zone===A&&(!side||x&&u>=40)||f.zone===N&&(!side&&plane!==22||x&&side)||
      f.zone===M&&x&&!side&&plane===35||
      f.id==='back-alley'&&x||f.zone===C&&axis==='z'&&!side)){
      kind='shop';h=15.6+3.15*(Math.floor(plane+u)%4);
    }else if(f.zone===A||f.zone===C||f.id==='stalls'&&x||f.id==='night-market'&&x){
      h=1.52;
    }
    // At the stacked edge of the subway, the lower rail wall already
    // supplies the retaining face. The bridge has a clear underside.
    if(f.id==='underpass'&&x)h=3.76;
    if(f.id==='alley'&&x&&!side)h=1.5;
    if(f.id==='night-market'&&x&&side)h=1.38;
    if(f.id==='terrace'&&x&&side&&u===25)h=1.48;
    if(f.id==='underpass'&&axis==='z'&&plane===34)h=3.78;
    // Only carry footings below grade where no other floor occupies the
    // space. Otherwise a subway or under-bridge route would be sealed.
    const retaining=f.zone!==K&&f.zone!==L&&f.zone!==E&&f.zone!==M&&f.zone!==S;
    wall(id,a,b,h,d,kind,retaining);
    Object.assign(walls.at(-1),{inward,zone:f.zone});
    if(!retaining&&h<2){
      // Collision-only upper guard. Do not block sight through the rail
      // or create an obstacle downstairs where the deck crosses the road.
      const pad=d*.45;
      clips.push({min:[a[0]-pad,Math.min(a[1],b[1]),a[2]-pad],max:[b[0]+pad,Math.max(a[1],b[1])+3.1,b[2]+pad]});
    }
  });
  // Entry thresholds are specified by their actual openings, also used to
  // size the overhead frames. Trim returns stop at the clear opening.
  const gates=[];
  function gate(id,axis,plane,y,lo,hi,c,width,h,kind='wall'){
    const q=(u,v=0,t=0)=>axis==='x'?[plane+t,y+v,u]:[u,y+v,plane+t];
    const l=c-width/2,r=c+width/2;
    for(const [a,b] of [[lo,l],[r,hi]])if(b>a)wall(id+'-'+a,q(a),q(b),h,.46,kind);
    if(h>3.5){
      const min=q(l,3.46,-.23),max=q(r,h,.23);
      boxes.push({id,min,max,surface:'concrete'});
      gates.push({id,axis,plane,y,lo:l,hi:r,h,q,min,max});
    }
  }
  gate('west', 'x',34,4.5,20,25,22.5,4.2,2.32);
  gate('service','z',22,4,43,48,45.5,3.8,2.4);
  gate('dispatch','x',56,4,16,22,19,4.4,2.4);
  gate('loading','x',64,4,16,30,19.5,4.2,6.5,'arcade');
  gate('A-short','x',34,4.5,34,40,37,3.2,2.3);
  gate('B-short','x',64,4,34,40,37,3.2,6.5,'arcade');
  gate('exit','z',44,4,76,82,79,3.8,6.5,'arcade');
  gate('subway','z',82,0,56,61,58.5,4,1.5);
  gate('escalator','z',50,0,50,55,52.5,3.6,1.32);
  gate('east','x',68,-4.5,67,73,70,3.6,4,'station');
  gate('south','z',82,0,35,56,44.5,5,3.8);
  gate('turn','z',62,-4.5,50,55,52.5,4.2,4,'station');
  // Interrupt the view toward spawn without obstructing either stair.
  wall('tram-board',[41,4,18],[48.8,4,18],2.95,.56);
  wall('route-board',[39,0,73],[45.4,0,73],2.6,.38);
  wall('dispatch-booth',[59.7,4,16],[59.7,4,23.9],3,.48);
  wall('ticket-window',[53,4,19.3],[53,4,22],2.72,.44);
  wall('parcel-office',[10,0,62.4],[22,0,62.4],2.45,.52);
  wall('kiosk',[15.4,0,75.8],[28,0,75.8],2.25,.52);
  wall('compressors',[28,4.5,24.45],[28,4.5,40.5],1.68,.64);
  for(const x of [70,78,86])for(const z of [22.8,31.5,40.2]){
    // Keep the east landing clear beside the end column.
    if(x===78&&z>40)continue;
    prop('pillar',x,z,1,6.5,1,'concrete');
  }
  for(const x of [70,78,86])for(const z of [19.8,25.6,34.38]){
    prop('counter',x,z,1.6,1.18,3.6,'wood');
  }
  for(const [x,z] of [[66,26],[89,32],[89,38]])prop('counter',x,z,1.6,1.18,3.6,'wood');
  for(const [x,z] of [[41.7,43],[41.7,48],[36.5,55.6],[36.5,60],[38,65.5],[38,70.6],[38,77],
    [50.6,42.4],[50.6,47],[48.4,55.5],[48.4,60],[49.3,65.8],[49.3,71.2],[49.3,77.5]]){
    prop('stall',x,z,1.9,1.18,3.6,'wood');
    const y=3.16;
    rainFaces.push([[x-1.09,y,z-1.94],[x+1.09,y,z-1.94],[x+1.09,y,z+1.94],[x-1.09,y,z+1.94]]);
  }
  for(const x of [54,55.55,57.1,58.65,60.2])prop('turnstile',x,69.7,.55,1.1,1.8,'metal',-4);
  for(const [x,z] of [[50,66],[63,66],[63,71.5]])prop('pillar',x,z,1,4,1,'concrete',-4);
  for(const [x,z] of [[32,86],[58.8,91.8]])prop('van',x,z,5.4,2.3,2.1,'metal');
  for(const [x,z] of [[16.5,37.6],[19,37.6],[22,28.5],[26,34.5],[14.5,69],[26,77]])
    prop('tarp',x,z,2.4,1.4,1.8,'wood');
  for(const [x,z,w,h,d] of [[14.3,37.7],[12.7,37.7],[16,23],[16,24.6,1.4,2.4],[19.9,28.6],
    [24,41],[30,42],[30,31,2.2,1.75],[42,8],[43.6,8],[54,14],[39.3,12.4],[61.8,27],
    [66.7,41,2.4,1.4],[68.8,41],[83.8,39.8,2,1.6],[80.8,35.5,2.6,1.45],[84.3,22.7],[72.6,31.7],
    [12,61],[22.5,73,2.6,1.67],[36.8,68],[47,76],[53,44],[17.5,77.5]]){
    prop('crate',x,z,w||1.4,h||1.4,d||1.4,'wood');
  }
  const anchors={[N]:xyz(49,13),[S]:xyz(45,89),[A]:xyz(16.75,27.45),[B]:xyz(81,25.25),
    [C]:xyz(61.5,25),[W]:xyz(23.5,66),[K]:xyz(49,37),[M]:xyz(45.5,44),[L]:xyz(61.9,65,-4),[E]:xyz(79,70)};
  const zones=[[N,'Transit Plaza'],[S,'Neon Intersection'],[A,'Market Terrace'],[B,'Wet Market'],
    [C,'Loading Alley'],[W,'Tenement Street'],[M,'Night Market'],[K,'Footbridge'],[L,'Concourse'],[E,'East Stairs']]
    .map(([id,name])=>{
      const parts=floors.filter(f=>f.zone===id),extent=(fn,k)=>fn(...parts.map(f=>f[k]));
      return {id,name,anchor:anchors[id],min:[extent(Math.min,'x0'),extent(Math.min,'z0')],max:[extent(Math.max,'x1'),extent(Math.max,'z1')]};
    });
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(p=>xyz(...p))});}
  link(N,A,[40,16],[40,22],[34,22.5],[24,24.5]);
  link(N,M,[50,19.7],[45.5,22],[45.5,34,0],[45.5,37,0]);
  link(N,C,[56,19],[58,25]);
  link(C,B,[62,19.5],[64,19.5],[68,27.8],[73,28.5],[74,28.5]);
  link(A,K,[23,32.5],[26,39.2],[28,41.5],[30,39],[34,37]);
  link(K,B,[64,37],[74,37],[75,29],[81,29]);
  link(S,W,[36,89],[27,87],[26,82],[22,79],[13,75.8],[16.5,69.6]);
  link(W,A,[24,60],[19,56],[19,44],[21.5,40],[21,34]);
  link(S,M,[44.5,82],[46.8,79],[46.8,71],[45,62],[45,52]);
  link(S,L,[55,86],[58.5,82],[58.5,73,-4],[61.6,71,-4],[61.6,67,-4]);
  link(L,M,[52.5,65,-4],[52.5,62,-4],[52.5,50],[47,49]);
  link(L,E,[60,68,-4],[65,70,-4],[68,70]);
  link(E,B,[79,67],[79,56],[79,44],[82.9,38],[83,33],[81.5,32]);
  link(M,K,[44,54],[38.5,53.5],[38.5,52],[38.5,40],[38.5,37]);
  // Keep both groups behind the sides of the market entrance, including
  // when Midnight Signal moves the northern player onto the catwalk.
  const spawns={OPS:[[46,11],[48,9],[41.2,13.4],[49,10],[51,12]].map(p=>xyz(...p)),
    MRC:[[37,91.5],[36.5,93.5],[49.6,90.8],[49,87.4],[51,90]].map(p=>xyz(...p))};
  const sites={A:volume([16,4.37,26],[28,7,38]),B:volume([68,3.87,24],[82,6.5,36])};
  const buyZones={OPS:[volume([38,3.85,6],[56,7,22])],MRC:[volume([28,-.15,82],[64,3,96])]};
  const chokes={west:xyz(19,53),mid:xyz(45.5,37,0),exit:xyz(77.55,43.1)};
  const posts=[[23,39.5],[30.8,35.2],[46,37],[81,37.8],[68.4,34.6]].map(p=>xyz(...p));
  const hostages=[[17.7,31],[19.4,31],[80.6,27.8],[80.6,26.2]].map(p=>xyz(...p));
  return {floors,walls,faces,boxes,clips,gates,roofs,props,shelters,rainFaces,grade,at,zones,anchors,connections,
    spawns,sites,siteGoals:{A:anchors[A],B:anchors[B]},buyZones,chokes,posts,hostages,rescueGoal:xyz(45,90),
    rescueZones:[volume([35,-.15,85],[55,2.6,94])],ramps:floors.filter(f=>f.ya!==f.yb)};
}

export { createKowloonLayout };
