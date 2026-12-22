import { createQuebecSurvey } from '../../shared/basilique-layout.js';

// North is -Z. Sea -6, supply pier -4, pumps +0.5, process and drill
// floors +6, flight deck +10. The two cable runs meet UNDER the truss.
function createRig09Layout(){
  const N='spawn_spec_ops_helipad',S='spawn_mercs_boat_dock',A='site_a_derrick_deck',B='site_b_processing_hall';
  const W='west_exterior_rig_stairs',K='north_control_catwalk_west',M='mid_truss_catwalk';
  const L='mid_lower_pipe_gallery',C='north_control_catwalk_east',E='east_subdeck_stairs';
  const deck='helipad_steel_deck',pier='wet_steel_pier',grate='heavy_steel_grating',stairs='hollow_steel_grating';
  const steel='hollow_steel_catwalk',pump='pipe_gallery_metal_reverb',hall='industrial_hall_steel_reverb';
  const survey=createQuebecSurvey('Rig 09');
  const {floor,floors,wall,walls,face,faces,boxes,clips,perimeter,prop,props,xyz,volume}=survey;
  floor(N,'flight',38,6,60,24,10,10,deck);
  floor(K,'short',28,18,38,24,6,10,steel,0,'x');
  floor(K,'short-turn',23,18,28,24,6,6,steel);
  floor(C,'gantry-stairs',60,12,70,18,10,6,steel,0,'x');
  floor(C,'gantry-turn',70,12,82,18,6,6,steel);
  floor(A,'drill',8,24,36,52,6,6,grate);
  floor(B,'process',64,18,92,46,6,6,hall,8.5);
  floor(M,'control',46,24,52,36,10,6,steel);
  floor(M,'truss',36,36,64,45,6,6,steel);
  floor(S,'pier',38,80,64,96,-4,-4,pier);
  floor(S,'quay',25,80,38,87,-4,-4,pier);
  floor(W,'lower-west',25,70,31,80,.5,-4,stairs);
  floor(W,'winch-deck',12,64,34,70,.5,.5,stairs);
  floor(W,'upper-west',14,52,20,64,6,.5,stairs);
  floor(L,'cargo',47,70,53,80,.5,-4,pump,4.3);
  floor(L,'pump',34,59,64,70,.5,.5,pump,4.3);
  floor(L,'hatch',47,45,53,59,6,.5,stairs);
  floor(L,'port',39,45,45,59,.5,.5,pump,4.3);
  floor(L,'starboard',55,45,61,59,.5,.5,pump,4.3);
  floor(L,'underpass',39,36,61,45,.5,.5,pump,4.3);
  floor(E,'manifold',64,59,86,70,.5,.5,pump,4.3);
  floor(E,'riser',69,46,75,59,6,.5,pump,4.3);

  // A toe plate, two safety rails and their intermittent stanchions stop
  // shots only on steel. The continuous movement guard prevents sea falls.
  function guard(id,a,b){
    const h=1.14,d=.14;
    wall(id,a,b,.35,d,'rail');
    const w=walls.at(-1),dx=b[0]-a[0],dz=b[2]-a[2],n=Math.ceil(Math.hypot(dx,dz)/2.1);
    w.posts=n;w.height=h;
    const at=(u,v)=>[a[0]+u*dx,a[1]+u*(b[1]-a[1])+v,a[2]+u*dz];
    const strip=(u,v,l,r)=>face([at(u,l),at(v,l),at(v,r),at(u,r)],[dz,0,-dx],'metal');
    for(const y of [.67,h])strip(0,1,y-.029,y+.029);
    for(let j=0;j<=n;j++)strip(j/n-.014/n,j/n+.014/n,.35,h);
    clips.push({min:a.map((p,i)=>Math.min(p,b[i])-(i===1?.02:.07)),
      max:b.map((p,i)=>Math.max(p,a[i])+(i===1?4:.07))});
  }
  perimeter((f,axis,side,plane,u,a,b)=>{
    const id=f.id+'-'+axis+side+'-'+u;
    if(f.ceiling)wall(id,a,b,f.ceiling,.32,'bulkhead');
    else guard(id,a,b);
    Object.assign(walls.at(-1),{floor:f.id,inward:axis==='x'?[1-2*side,0,0]:[0,0,1-2*side]});
  });
  // A maintenance gantry along the north and east walls of B. Its deck
  // and stair soffit stop rounds. Leave the passage from Control clear below.
  floor(B,'north-walk',64.8,18.3,91.2,21.25,9.45,9.45,steel);
  floor(B,'east-walk',88.1,21.25,91.2,28,9.45,9.45,steel);
  floor(B,'access',88.1,28,91.2,37.5,9.45,6,stairs);
  for(const f of floors.slice(-3))face(f.top.map(p=>survey.lift(p,-.55)),[0,-1,0],'metal');
  function edge(id,a,b){guard(id,a,b);walls.at(-1).floor='gallery-rail';}
  edge('b-south',[64.8,9.45,21.25],[88.1,9.45,21.25]);
  edge('b-west',[64.8,9.45,18.3],[64.8,9.45,21.25]);
  edge('b-north',[64.8,9.45,18.3],[91.2,9.45,18.3]);
  edge('b-outboard',[91.2,9.45,18.3],[91.2,9.45,28]);
  edge('b-inboard',[88.1,9.45,21.25],[88.1,9.45,28]);
  for(const x of [88.1,91.2]){
    edge('b-access-'+x,[x,9.45,28],[x,6,37.5]);
    face([[x,6,28],[x,9.45,28],[x,6,37.5]],[x<90?-1:1,0,0],'metal');
  }
  face([[88.1,6,28],[91.2,6,28],[91.2,9.45,28],[88.1,9.45,28]],[0,0,-1],'metal');
  // Exclude the sealed triangular stair plinth from the navigation grid.
  face([[88.1,6.11,28],[91.2,6.11,28],[91.2,6.11,36.9],[88.1,6.11,36.9]],[0,-1,0],'metal');
  const gates=[];
  function portal(id,axis,plane,y,start,end,center,width,height,label,back){
    const q=(u,v=0,t=0)=>axis==='x'?[plane+t,y+v,u]:[u,y+v,plane+t];
    const lo=center-width/2,hi=center+width/2;
    for(const [a,b] of [[start,lo],[hi,end]])if(b>a){
      if(height)wall(id+'-'+a,q(a),q(b),height,.32,'bulkhead');
      else guard(id+'-'+a,q(a),q(b));
    }
    const min=q(lo,3.2,-.16),max=q(hi,height||3.74,.16);
    boxes.push({id,min,max,surface:'metal'});
    gates.push({id,axis,plane,center,width,y,height,q,min,max,label,back});
  }
  // Sign facing the negative axis names the destination on the positive side.
  portal('west-bridge','x',38,10,18,24,21,3.6,0,'Control','Derrick');
  portal('derrick','z',24,6,23,28,25.5,3.8,0,'Derrick','Helipad');
  portal('control','z',24,10,46,52,49,3.8,0,'Truss','Helipad');
  portal('east-bridge','x',60,10,12,18,15,3.6,0,'Process','Control');
  portal('gantry','z',18,6,70,82,79.8,3.8,8.5,'Process','Helipad');
  portal('truss','x',36,6,36,45,40,3.2,0,'Truss','Derrick');
  portal('process','x',64,6,36,45,40,3.2,8.5,'Process','Truss');
  portal('dock-west','z',80,-4,25,31,28,4,0,'Pier','Crane');
  portal('drill-stairs','z',52,6,14,20,17,3.8,0,'Crane','Derrick');
  portal('cargo','z',80,-4,47,53,50,4.4,4.3,'Pier','Gallery');
  portal('hatch','z',45,6,47,53,50,3.4,0,'Gallery','Truss');
  portal('crane','x',34,.5,64,70,67,3.2,4.3,'Gallery','Crane');
  portal('manifold','x',64,.5,59,70,62,3.6,4.3,'Manifold','Gallery');
  portal('separator','z',46,6,69,75,72,3.6,8.5,'Manifold','Process');
  boxes.push({id:'pump-head',min:[47,2.95,58.98],max:[53,4.8,59.19],surface:'metal'});
  // Port and starboard cable runs stay open below the crossing.
  for(const f of faces)if(f.surface==='stone')f.surface='metal';
  const put=(kind,x,z,w,h,d,surface='metal',y)=>prop(kind,x,z,w,h,d,surface,y);
  const crate=(x,z,w=1.6,h=1.45,d=1.6)=>put('crate',x,z,w,h,d,'wood');
  const can=(x,z,w=6,d=2.4)=>put('container',x,z,w,2.6,d,'metal');
  const cabinet=(x,z)=>put('cabinet',x,z,2.4,2,1);
  const motor=(x,z,y)=>put('pump',x,z,4,1.6,2,'metal',y);
  put('tower',55.5,10.8,5.4,7.4,5.4);
  put('generator',43.4,20.9,3.1,1.75,1.55);
  crate(58,21);cabinet(50,7.2);
  // The tapered derrick is open around the drive house. Trace the four
  // individual feet so there is a real path between the braces and the winch.
  props.push({id:'mast',kind:'derrick',position:[20,6,30],size:[9,30,9]});
  for(const x of [16,24])for(const z of [26,34])
    boxes.push({id:'foot-'+x+'-'+z,min:[x-.5,6,z-.5],max:[x+.5,10,z+.5],surface:'metal'});
  boxes.push({id:'hoist',min:[17.5,6,27.5],max:[22.5,9,32.5],surface:'metal'});
  for(const [x,z] of [[11,27],[32,50]])put('crane',x,z,2.6,13,2.6);
  put('pipes',11,45,3.2,1.65,6);
  put('pipes',13.5,36,3.2,1.65,6);
  put('winch',20,35.9,4.2,2,2.4);
  put('winch',27.8,34.6,4.2,2,2.4);
  can(32,29,2.4,6);can(20,45.6);
  crate(16.5,36.6,2.2,1.4,1.8);
  crate(26,46,2.2,1.4,1.8);crate(28.4,46);
  crate(33.9,36.6);crate(13,31);
  put('barrel-red',9,36,.7,.98,.7);
  put('barrel',9,37,.7,.98,.7);
  const tank=(x,z,turn=false)=>put('separator',x,z,turn?2.4:6.5,2.6,turn?6.5:2.4);
  tank(70,22.7);tank(86.8,22.7);tank(86.3,34,true);
  tank(67.8,35.8);tank(74.5,35.8);tank(85.4,42.5);
  cabinet(67,29);cabinet(80.7,27);cabinet(89,44.8);
  tank(76.3,41.5,true);crate(86,28.7);crate(68,43.5);crate(70,43.5);
  put('generator',74.7,31.4,3,1.85,1.6);
  can(41,37.7);can(58,43.2);
  crate(45,43.4);crate(54,37.5);
  can(42.4,82.1);can(60,82.1);
  put('pallet_stack',40,93.5,2,1.15,1.5,'wood');
  crate(55,83.1,2.2,1.4,1.8);crate(36,81.6);
  put('generator',62,92,2.8,1.6,1.6);
  put('winch',23,65.6,4.2,2,2.4);
  crate(13.5,68.6);crate(31.9,68.8);
  motor(38,61);motor(45,63.7);motor(58,68.3);
  motor(46,40,.5);motor(54,40,.5);
  cabinet(37,69);cabinet(61.5,60);
  motor(70,64);motor(82,68);cabinet(83,60.4);
  crate(75,66.4);crate(76.7,66.4);
  // Under-deck structural legs sit outside every lower route.
  const legs=[];
  for(const [xs,zs,y] of [[[10,33],[26,50],6],[[66,90],[20,44],6],[[40,58],[8,22],10],
    [[36,63],[38],5.44],[[36,63],[56],.5],[[36,62],[60,68],.5],[[66,84],[61,68],.5],[[14,32],[65,69],.5],
    [[39,63],[81,95],-4],[[26,36],[81,86],-4],[[63.5],[8],10]])
    for(const x of xs)for(const z of zs)legs.push([x,z,y]);
  const anchors={[N]:xyz(47,16),[S]:xyz(49,89),[A]:xyz(17,33),[B]:xyz(83.5,29),[W]:xyz(28,67),
    [K]:xyz(25.5,21),[M]:xyz(50,40),[L]:xyz(50,64),[C]:xyz(79,15),[E]:xyz(72,62)};
  const zones=[[N,'Helipad'],[S,'Supply Pier'],[A,'Derrick A'],[B,'Processing B'],[W,'West Crane'],[K,'A Short'],
    [M,'Truss Bridge'],[L,'Pipe Gallery'],[C,'Control Gantry'],[E,'East Manifold']].map(([id,name])=>{
      const parts=floors.filter(f=>f.zone===id),extent=(fn,k)=>fn(...parts.map(f=>f[k]));
      return {id,name,anchor:anchors[id],min:[extent(Math.min,'x0'),extent(Math.min,'z0')],max:[extent(Math.max,'x1'),extent(Math.max,'z1')]};
    });
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(p=>xyz(...p))});}
  link(N,K,[41,17],[38,21],[28,21]);
  link(K,A,[25.5,24],[26,31],[25,37]);
  link(N,M,[49,24],[49,36]);
  link(N,C,[60,15],[70,15]);
  link(C,B,[79.8,18],[79,26]);
  link(A,M,[23.2,33],[23.5,37],[29,40],[36,40]);
  link(M,B,[64,40],[80.9,40],[80.9,34]);
  link(S,W,[38,84.8],[28,84],[28,80],[28,70]);
  link(W,A,[17,67.5],[17,64],[17,52],[21,49],[24,43],[23.5,37],[23.3,33]);
  link(S,L,[50,80],[50,70]);
  link(L,M,[50,59],[50,45]);
  link(L,W,[41,67],[34,67]);
  link(L,E,[55,62],[64,62],[70,62]);
  link(E,B,[72,59],[72,46],[72,38.8],[81,38.8],[81,34]);
  const spawns={OPS:[[39.8,21],[45,14],[47,16],[51.6,17.4],[49,13.5]].map(p=>xyz(...p)),
    MRC:[[45,91],[47,91],[49,91.5],[51,92],[53,92]].map(p=>xyz(...p))};
  const sites={A:volume([16,5.87,32],[28,8,44]),B:volume([70,5.87,28],[84,8,40])};
  const buyZones={OPS:[volume([38,9.85,6],[60,12.5,24])],MRC:[volume([38,-4.15,80],[64,-1.5,96])]};
  const chokes={west:xyz(17,52),mid:anchors[M],exit:xyz(71.4,45)};
  const posts=[[15.2,42],[32,38.6],[54,41],[74,38],[68,38.8]].map(p=>xyz(...p));
  const hostages=[[20.5,40],[24.4,40],[78,32],[81,32]].map(p=>xyz(...p));
  return {...survey,gates,zones,anchors,connections,spawns,sites,siteGoals:{A:anchors[A],B:anchors[B]},legs,
    buyZones,chokes,posts,hostages,rescueGoal:xyz(49,89),rescueZones:[volume([38,-4.15,86],[62,-1.5,95])],
    ramps:floors.filter(f=>f.ya!==f.yb)};
}

export { createRig09Layout };
