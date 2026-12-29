import {createQuebecSurvey} from '../../shared/basilique-layout.js';

// World metres, Y up. North is -Z. Every landing has a level of its own,
// including the two places where the drawing lifts a roof to show the floor.
export function yokochoLayout(){
  const N='spawn_spec_ops_shrine_alley',S='spawn_mercs_taxi_stand';
  const A='site_a_retro_arcade',B='site_b_karaoke_hall',W='west_izakaya_backstreet';
  const K='north_arcade_stairs',M='mid_shotengai_arcade',L='mid_subway_underpass';
  const C='north_torii_connector',E='east_karaoke_basement';
  const road='wet_asphalt',tile='subway_tile_reverb',steel='metal_fire_stairs';
  const lino='arcade_linoleum',carpet='karaoke_carpet_tile',service='concrete_basement_reverb';
  const survey=createQuebecSurvey('Yokocho');
  const {floors,walls,props,boxes,clips,roofs,face,rainFaces,shelters,lift,volume,xyz,floor,perimeter,wall,prop}=survey;
  floor(N,'shrine',38,6,56,22,0,0,road);
  floor(K,'alley',36,16,38,22,.5,0,road,0,'x');
  floor(K,'fire-foot',32,16,36,22,.5,.5,road);
  floor(K,'fire',32,22,36,29,.5,4,steel);
  floor(K,'fire-landing',32,29,36,33,4,4,steel);
  floor(K,'short',36,22,40,38,0,0,road);
  floor(A,'arcade',12,16,32,38,.5,.5,lino);
  floor(A,'coins',8,16,12,22,.5,.5,lino);
  floor(A,'foyer',8,32,12,38,.5,.5,lino);
  floor(A,'inside-flight',8,22,12,32,4,.5,steel);
  floor(A,'gallery',8,16,32,22,4,4,lino);
  floor(A,'balcony',27,22,32,33,4,4,lino);
  floor(W,'porch',17.8,38,22.2,42,.5,0,road);
  floor(W,'lanterns',12,42,26,84,0,0,road);
  floor(S,'taxi',22,84,78,96,0,0,road);
  floor(C,'torii',56,16,66,32,0,0,road);
  floor(C,'bar-entry',66,18,68,22,0,.5,road,0,'x');
  floor(B,'karaoke',68,12,94,36,.5,.5,carpet,6);
  floor(M,'north',46,22,50.4,32,0,0,road);
  floor(M,'crosswalk',40,32,60,40,0,0,road);
  floor(M,'bridge',40,40,55,50,0,0,road);
  floor(M,'apron',45,50,55,52,0,0,road);
  floor(M,'landing',45,52,60,56,0,0,road);

  // Turn back under the glass street before climbing the parallel east
  // flight. A continuous slab separates feet, fire, sounds and weather.
  floor(L,'south-flight',48,74,52.2,84,-3.2,0,tile);
  floor(L,'junction',45,44,53,74,-3.2,-3.2,tile,2.94);
  floor(L,'subway-bend',45,40,60,44,-3.2,-3.2,tile,2.94);
  floor(L,'return',55,44,60,52,-3.2,0,tile);
  floor(L,'fast',40,50,45,60,0,-3.2,tile);
  floor(L,'fast-bend',40,60,45,66,-3.2,-3.2,tile,2.94);
  floor(L,'utility',53,60,72,64,-3.2,-3.2,tile,3);
  floor(E,'basement',72,46,84,74,-3.2,-3.2,service,3.4);
  floor(E,'b-stairs',79,36,83,46,.5,-3.2,service,3.4);
  floor(E,'taxi-stairs',74,74,78,84,-3.2,0,service,3.4);
  // The subway roof immediately below the roadway ends at street grade.
  for(const r of roofs)if(r.zone===L)r.top=r.base.map(v=>lift(v,.24));

  const gates=[];
  function header(id,axis,plane,lo,hi,y,h,clear=3.15){
    const q=(u,v,t)=>axis==='x'?[plane+t,v,u]:[u,v,plane+t];
    const min=q(lo,y+clear,-.2),max=q(hi,y+h,.2);
    gates.push({id,min,max,axis});
    boxes.push({id,min,max,surface:'concrete'});
  }
  function boundary(id,a,b,h,kind='wall',inward,zone,depth=.4){
    wall(id,a,b,h,depth,kind);
    Object.assign(walls.at(-1),{zone,inward});
    if(h<2.1)clips.push({min:[a[0]-.05,Math.min(a[1],b[1]),a[2]-.05],
      max:[b[0]+.05,Math.max(a[1],b[1])+2.7,b[2]+.05]});
  }
  perimeter((f,axis,s,plane,u,a,b)=>{
    const x=axis==='x',inward=x?[1-2*s,0,0]:[0,0,1-2*s];
    const {id,zone}=f,length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(id==='short'&&!x&&!s&&u===36)return;
    if(zone===A||zone===K&&x&&plane===32)return; // split shell with two doors, below
    if(zone===K&&x&&plane===36&&u>=22&&u<33&&id==='short')return;
    const lower=zone===L||zone===E;
    const rail=id==='fire'||id==='fire-landing';
    const retaining=id==='short'&&x&&!s&&u>=33;
    const edge=(['apron','landing'].includes(id)&&x&&(!s||plane===55))||(id==='bridge'&&x&&s)||(id==='crosswalk'&&!x&&s&&u===55);
    const lawn=zone===N&&!x&&!s;
    const kind=rail||edge?'balcony':lawn?'garden':zone===B?'karaoke':lower?zone===L?'station':'service':
      f.ya!==f.yb?'stair':length>=3&&!retaining?'shop':'wall';
    const h=lawn?1.1:rail||edge?1.15:f.ceiling|| (lower?3.3:kind==='shop'?12+3*(Math.floor(plane+u)%3):4.8);
    boundary(id+'-'+axis+s+'-'+u,a,b,h,kind,inward,zone,rail?.14:.4);
  });
  // Close the exposed side below the external flight and landing.
  for(const [a,b] of [[22,29],[29,33]]){
    const p=[36,0,a],q=[36,0,b],h=a===22?.5:4;
    boundary('stringer-'+a,p,q,h,'stringer',[1,0,0],K,.14);
    if(a===22)face([[36,.5,22],[36,.5,29],[36,4,29]],[1,0,0],'metal');
  }
  // Three halls share the arcade's enclosing walls. Split at the upper
  // threshold so the lower floor can pass under it without entering the street.
  const run=(id,x,z,X,Z,y=.5,h=7,kind='arcade',d=.4)=>boundary(id,[x,y,z],[X,y,Z],h,kind,null,A,d);
  run('north-wall',8,16,32,16);
  run('west-wall',8,16,8,38);
  run('south-left',8,38,17.8,38);run('south-right',22.2,38,32,38);
  run('east-lintel',32,16,32,17.5);run('east-spine',32,21,32,29);
  run('below-door',32,29,32,32.5,.5,3.5);run('east-end',32,32.5,32,38);
  header('arcade-front','z',38,17.8,22.2,.5,7,4.65);
  header('arcade-rear','x',32,17.5,21,.5,7,2.98);
  header('fire-head','x',32,29,32.5,4,3.5,2.86);
  header('booth-entry','x',68,18,22,.5,6);
  header('bar-stairs','z',36,79,83,.5,6);
  run('north-rail',12,22,27,22,4,1.04,'balcony',.11);
  run('east-rail',27,22,27,33,4,1.04,'balcony',.11);
  run('return-rail',27,33,32,33,4,1.04,'balcony',.11);
  boundary('stair-rail',[12,4,22],[12,.5,32],1.04,'balcony',null,A,.11);
  face([[12,.5,22],[12,4,22],[12,.5,32]],[1,0,0],'concrete');
  const ceiling=[[8,7.5,16],[8,7.5,38],[32,7.5,38],[32,7.5,16]];
  face(ceiling,[0,-1,0]);rainFaces.push(ceiling);
  roofs.push({id:'arcade',base:ceiling,top:ceiling.map(v=>lift(v,.42)),zone:A});
  shelters.push({id:'arcade',min:[8,.4,16],max:[32,7.5,38]});
  for(const f of floors.filter(f=>['gallery','balcony'].includes(f.id)))face(f.top.map(p=>lift(p,-.32)),[0,-1,0],'concrete');
  // Rib and pane geometry use the same arch profile as the projectile hull.
  const panes=[];
  const arch=(i,z)=>[45+10*i/16,4.65+1.35*Math.sin(i*Math.PI/16),z];
  for(let i=0;i<16;i++){
    const pane=[arch(i,32),arch(i,46),arch(i+1,46),arch(i+1,32)];
    face(pane,[0,-1,0],'glass');panes.push(pane);rainFaces.push(pane);
  }
  shelters.push({id:'canopy',min:[45,-.05,32],max:[55,4.65,46]});

  // A few short frontages force turns without closing either lane.
  function screen(id,x,z,X,Z,zone,h=3.4,kind='wall'){
    const y=zone===E||zone===L?-3.2:0;
    boundary(id,[x,y,z],[X,y,Z],h,kind,null,zone);
  }
  screen('kitchen',12,71,20,71,W);
  screen('snack',18,54,26,54,W);
  screen('deliveries',61.5,16,61.5,23.6,C,3.6);
  screen('bridge-sign',46,36,49,36,M,2.48);
  screen('switch-room',72,54,79,54,E,3.4,'service');
  screen('stores',78,68,84,68,E,3.4,'service');
  screen('ticket',49,57,53,57,L,2.94,'station');

  function cabinet(x,z,nx,nz,y=.5){
    prop('cabinet',x,z,nx?.74:4.2,1.85,nx?4.2:.74,'wood',y);
    props.at(-1).facing=[nx,nz];
  }
  for(const y of [.5,4]){
    for(const x of [11.5,16.2,20.9,25.6])cabinet(x,16.68,0,1,y);
    cabinet(31.31,24.5,-1,0,y);
  }
  cabinet(31.31,19.25,-1,0,4);
  cabinet(12.76,25.2,1,0);cabinet(15.9,31.7,0,1);cabinet(24.5,30.6,0,1);
  cabinet(22.6,22.7,0,1);cabinet(28.6,35,0,-1);
  for(const [x,z] of [[13,21.6],[20,21.6],[27.4,21.6],[27.4,27],[27.4,32.6]])prop('pillar',x,z,.8,3.18,.8,'concrete',.5);
  for(const x of [74,80,86,92])prop('booth',x,14.7,.18,2.8,5,'wood');
  for(const x of [71,77,83,89])prop('boothSeat',x,13,4.75,1.22,1.13,'wood');
  boxes.push({id:'booth-hood',min:[68.2,3.3,12.2],max:[92,3.47,17.3],surface:'wood'});
  prop('bar',90,24,1.1,1.2,6,'concrete');
  for(let z=22;z<=26;z++)prop('stool',88.72,z,.5,.82,.5,'metal');
  for(const [x,z] of [[43.5,7],[50.5,7],[59,17.4],[59,22.6]])prop('torii',x,z,.53,4.62,.53,'wood');
  for(const z of [32.6,39.5,45.8])for(const x of [45,55])prop('column',x,z,.28,4.65,.28,'metal');
  prop('van',41,12,5.4,2.3,2.1,'metal');
  for(const [x,z] of [[33,86],[45,93.6],[63,86.5],[72,93]])prop('taxi',x,z,4.6,1.49,1.8,'metal');
  for(const [x,z,nx,nz] of [[19,70.3,0,-1],[19.4,54.7,0,1],[25.25,61,-1,0],[48,35.3,0,-1],
    [50.6,57.7,0,1],[45.73,47.5,1,0],[83.33,59,-1,0],[60.77,19.7,-1,0],[46.2,84.74,0,1]]){
    prop('vending',x,z,nx?.9:2.4,1.99,nx?2.4:.9,'metal',z===47.5?-3:undefined);
    props.at(-1).facing=[nx,nz];
  }
  for(const [x,z,w=1.36,h=1.42,d=1.36] of [[14,36.25],[25.5,34.8],[29.8,28.6],[75,18.72,2.6],[76,27.7],
    [85,28.7,2.6,1.36],[86,32.4],[72.7,31.6],[89,18.5],[53.7,12],[54,14],[63.2,30],
    [14,48],[24.85,76],[41.2,43],[52.8,42],[59,34],[52,66],[73,58],[83,49],[80,65],[73,71]])
    prop('crate',x,z,w,h,d,'wood',z===28.6?.5:undefined);

  const anchors={[N]:xyz(47,13),[S]:xyz(50,90),[A]:xyz(20,27),[B]:xyz(81,24),
    [W]:xyz(21,64),[K]:xyz(34,19),[C]:xyz(59,26),[M]:xyz(51,39),[L]:xyz(48,62),[E]:xyz(76,62)};
  const zones=[[N,'Shrine Alley'],[S,'Taxi Stand'],[A,'Retro Arcade'],[B,'Karaoke Hall'],[K,'Fire Stairs'],
    [C,'Torii Alley'],[W,'Lantern Street'],[M,'Shotengai Bridge'],[L,'Subway Junction'],[E,'Service Basement']]
    .map(([id,name])=>{
      const parts=floors.filter(f=>f.zone===id),edge=(op,key)=>op(...parts.map(f=>f[key]));
      return {id,name,anchor:anchors[id],min:[edge(Math.min,'x0'),edge(Math.min,'z0')],max:[edge(Math.max,'x1'),edge(Math.max,'z1')]};
    });
  const connections=[];
  const link=(from,to,...via)=>connections.push({from,to,via:via.map(q=>xyz(...q))});
  link(N,K,[38,19]);link(K,A,[34,22],[34,30.6],[29,30.6],[29,20,4],[10,20,4],[10,33],[20,34]);
  link(N,M,[48,22],[48,31],[51,33]);
  link(N,C,[56,20],[57.35,20],[57.35,24]);link(C,B,[64,26],[64,20],[68,20],[72,20],[78,22]);
  link(M,C,[56.8,37],[58,32]);link(M,K,[44,37],[39,35],[38.9,23],[38.9,19]);
  link(S,W,[36,89],[24,87],[24,82],[23,68]);
  link(W,A,[16,59],[16,52],[20,44],[20,38],[20,34]);
  link(S,L,[50,84],[50,74],[48,68]);
  link(L,M,[42.5,62],[42.5,48],[47,44,0]);
  link(L,E,[53,62],[72,62]);link(S,E,[68,90],[76,87],[76,74],[76,66]);
  link(E,B,[81,57],[81,46],[81,36],[81,30]);
  const spawns={OPS:[[47,13],[44.8,10],[48.4,10],[45,14.8],[51,13]].map(p=>xyz(...p)),
    MRC:[[50,90],[46,88],[53,89],[48,92],[55,92]].map(p=>xyz(...p))};
  const sites={A:volume([14,.37,21],[26,2.9,32]),B:volume([74,.37,18],[88,2.9,30])};
  const buyZones={OPS:[volume([38,-.15,6],[56,2.6,22])],MRC:[volume([38,-.15,84],[66,2.6,96])]};
  const posts=[[17.7,27],[21.6,20.8,4],[51,39],[78.8,28],[78,20]].map(p=>xyz(...p));
  const postViews=[[20,38],[20,37],[54,52],[81,36],[68,20]].map(p=>xyz(...p));
  const hostages=[[18,29],[20,29],[79,26],[81,26]].map(p=>xyz(...p));
  return {...survey,gates,panes,arch,anchors,zones,connections,sites,spawns,buyZones,posts,postViews,hostages,
    siteGoals:{A:anchors[A],B:anchors[B]},rescueGoal:anchors[S],rescueZones:[volume([40,-.15,85],[60,2.6,94])],
    chokes:{west:xyz(16,54),mid:anchors[M],exit:xyz(81,44),junction:anchors[L]},ramps:floors.filter(f=>f.ya!==f.yb)};
}
