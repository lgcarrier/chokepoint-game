import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { furnishings } from './interiors.js';

// Survey in metres, +Z south. Every landing and flight owns four edges.
// Pair only explicitly connected edges, never adjacent storeys in plan view.
export function abyssLayout() {
  const floors=[],slabs=[],ramps=[],walls=[],roofs=[],boxes=[],props=[],faces=[],clips=[];
  const rails=[],guards=[],portals=[],vault=[];
  const box=(id,x,y,z,X,Y,Z,material,surface='metal')=>{
    const b={id,min:[x,y,z],max:[X,Y,Z],material,surface};
    boxes.push(b);
    return b;
  };
  const wall=(...args)=>walls.push(box(...args));
  const roof=(id,x,z,X,Z,y)=>roofs.push(box(id+'-lid',x,y,z,X,y+.26,Z,'ceiling','concrete'));
  function prop(id,kind,x,y,z,w,h,d,material,surface='metal'){
    props.push({id,kind,x,y,z,w,h,d});
    box(id,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,material,surface);
  }
  const finish={lab:['tile','tile'],reef:['sapele','wood'],garden:['wood','wood'],plant:['deck','metal'],
    service:['wet','concrete'],public:['floor','tile'],tube:['ocean','tile']};
  function floor(id,kind,x,z,X,Z,ya,ceiling,yb=ya,across=false) {
    const [material,surface]=finish[kind];
    const top=[[x,ya,z],[x,across?ya:yb,Z],[X,yb,Z],[X,across?yb:ya,z]];
    const bottom=top.map(([x,y,z])=>[x,y-.30,z]);
    faces.push({points:top,normal:[0,1,0],surface,walkable:true});
    faces.push({points:bottom,normal:[0,-1,0],surface});
    const edges=[];
    for(const [i,normal] of [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]].entries()){
      const j=(i+1)%4;
      faces.push({points:[top[i],bottom[i],bottom[j],top[j]],normal,surface});
      const axis=i%2?2:0,along=2-axis;
      const [a,b]=top[i][along]<top[j][along]?[top[i],top[j]]:[top[j],top[i]];
      edges.push({axis,along,at:a[axis],sign:normal[axis],start:a[along],end:b[along],ya:a[1],yb:b[1],open:[]});
    }
    const f={id,x,z,X,Z,ya,yb,across,kind,ceiling,edges,material,surface};
    floors.push(f);
    if(ya===yb)slabs.push({id,min:[x,ya-.30,z],max:[X,ya,Z],material,surface});
    else ramps.push({...f,count:Math.ceil(Math.abs(ya-yb)/.17)});
    if(ceiling!=null)roof(id,x,z,X,Z,ceiling);
    return f;
  }
  const lid=f=>f.ceiling??(f.kind==='garden'?12:f.kind==='plant'?11:0);
  function join(a,b,label,back,h=2.95){
    for(const e of a.edges)for(const f of b.edges){
      if(e.axis!==f.axis||e.at!==f.at||e.sign===f.sign||e.ya!==f.ya||f.yb!==e.yb)continue;
      const start=Math.max(e.start,f.start),end=Math.min(e.end,f.end);
      if(start>=end)continue;
      e.open.push([start,end]);f.open.push([start,end]);
      const {axis,sign,at,ya:y}=e;
      const top=Math.max(lid(a),lid(b));
      const soffit=label?y+h:Math.min(a.ceiling??Infinity,b.ceiling??Infinity);
      if(label)portals.push({label,back,axis,sign,at,start,end,y,h});
      if(soffit<top) {
        const lo=at-.115,hi=at+.115;
        const [x,z,X,Z]=axis===0?[lo,start,hi,end]:[start,lo,end,hi];
        box(a.id+'-'+b.id+'-header',x,soffit,z,X,top,Z,'concrete','concrete');
      }
      return;
    }
    throw Error('Missing shared edge '+a.id+' / '+b.id);
  }
  // The high crosswalk wraps two open filter wells. The east service
  // corridor doubles back around the return manifold before the kitchen.
  const lab=floor('laboratory','lab',8,14,32,36,2.5,9);
  const west=floor('airlock','plant',32,16,38,19.4,2.5,7,3,true);
  const left=floor('west-walk','plant',38,9,43,22,3,null);
  const north=floor('filtration','plant',38,4,60,9,3,null);
  const center=floor('crosswalk','plant',48,9,51.6,22,3,null);
  const right=floor('east-walk','plant',55,9,60,22,3,null);
  const bypass=floor('bypass','plant',60,16,63.75,19.8,3,7);
  const returnSteps=floor('return','plant',60,19.8,63.75,23,3,7,2);
  const turn=floor('turn','plant',60,23,68,26.5,2,7);
  const reef=floor('restaurant','reef',68,12,94,36,2,9);
  const kitchen=floor('kitchen','plant',64.25,16,68,23,2,7);
  join(north,left);join(north,right);join(north,center);
  // Structural piers narrow the two outer approaches to 3.6 and 3.8 m.
  wall('west-riser',38,3,8.64,39.4,11,9.36,'steel');
  wall('east-riser',58.8,3,8.64,60,11,9.36,'steel');
  join(lab,west,'FILTRATION','LABORATOIRE  01');
  join(west,left,'PASSERELLE','LABORATOIRE  01');
  join(bypass,returnSteps);join(returnSteps,turn);join(turn,kitchen);
  roof('filters',38,4,60,22,11);
  box('pit-bottom',38,-2,4,60,-1.75,22,'concrete');
  for(const [x,X] of [[43,48],[51.6,55]]){
    wall('well-back-'+x,x,-1.75,22,X,11,22.18,'concrete','concrete');
    for(const u of [x-.16,X])box('well-side-'+u,u,-1.75,9,u+.16,2.7,22,'concrete');
    box('well-north-'+x,x,-1.75,8.84,X,2.7,9,'concrete');
  }
  const gallery=floor('gallery','public',38,29,60,36,.5,6);
  for(const [top,x,X,name] of [[left,38.8,42.2,'LABORATOIRE  01'],[center,48,51.6,'FILTRATION'],[right,55.8,59.2,'RESTAURANT  02']]){
    const r=floor(top.id+'-steps','plant',x,22,X,29,3,8,.5);
    join(top,r,'REQUINS',name,3.35);
    join(gallery,r,name,'GALERIE',3.5);
  }

  // Decks in the garden are separate from the stream bed. Guards stop
  // jumps into scenery but leave the open space above them clear for fire.
  const entry=floor('boardwalk','garden',15,76,30,86,0,null);
  const bridge=floor('bridge','garden',15,63,19,76,0,null);
  const overlook=floor('falls','garden',11,56,22,63,0,null);
  const ascent=floor('timber-steps','garden',12,46,16,56,2.5,null,0);
  const vista=floor('treetop','garden',10,36,23,46,2.5,null);
  roof('canopy',4,36,30,86,12);
  box('stream-bed',4,-2.3,36,30,-2,86,'rock','stone');
  wall('forest-west',3.75,-2,36,4,12,86,'rock','stone');
  wall('forest-east',30,-2,36,30.22,12,80,'rock','stone');
  wall('forest-south',4,-2,86,30,12,86.2,'rock','stone');
  wall('forest-north-west',4,-2,35.8,8,12,36,'rock','stone');
  for(const [x,X] of [[8,16],[19.8,30]]){
    box('lab-foundation-'+x,x,-2,35.8,X,2.5,36,'rock','stone');
    box('lab-parapet-'+x,x,9,35.8,X,12,36,'rock','stone');
  }
  join(entry,bridge);join(bridge,overlook);join(overlook,ascent);join(ascent,vista);
  opening(vista,3,16,19.8);
  opening(lab,1,16,19.8,'FORÊT TROPICALE','LABORATOIRE  01');
  box('forest-header',16,9,35.8,19.8,12,36,'rock');

  // Upper and lower Mid share the same XZ over 16 m. The offset hatch
  // rises inside its own dry shaft on the east side of the acrylic vault.
  const atrium=floor('tickets','public',30,80,66,96,0,8);
  const portal=floor('portal','public',47,76,51,80,.5,5,0);
  const foyer=floor('foyer','public',43,62,55,76,.5,6);
  const tunnel=floor('shark','tube',46,36,52,62,.5,null);
  const staff=floor('staff','service',57,71,60.4,80,-2.8,3.65,0);
  const pump=floor('pumps','service',46,46,60.4,71,-2.8,.1);
  const hatch=floor('hatch','service',54,36,57.2,46,.5,3.75,-2.8);
  const pipe=floor('pipe','service',60.4,52,72,55.4,-2.8,1.65,-1.5,true);
  opening(atrium,0,80.6,85,'FORÊT TROPICALE','BILLETTERIE');
  opening(entry,2,80.6,85);
  box('exhibit-return',29.8,8,80,30,12,86,'rock');
  join(atrium,portal,'TUNNEL DES REQUINS','BILLETTERIE',3.5);
  join(portal,foyer);join(foyer,tunnel);join(tunnel,gallery);
  join(atrium,staff,'POMPES','BILLETTERIE');
  join(staff,pump);join(pump,hatch);
  join(hatch,gallery,'GALERIE','POMPES',2.86);
  join(pump,pipe,'ENTRETIEN','POMPES',2.65);
  // The service link crosses the tank edge under a shallow concrete sill.
  for(const [x,z,w,d] of [[51.7,52.5,1.4,10.2],[55.9,62.8,1.4,9.6],[47,66,1.4,7.4]])
    prop('pump-'+x,'filter',x,-2.8,z,w,1.8,d,null);
  prop('foyer-island','kiosk-bank',45,.5,69,2.6,1.3,3.5,'dado');
  prop('foyer-stock','crate',53.1,.5,65,1.8,1.6,1.6,'wood','wood');

  // Two parallel aisles behind the service risers meet again at the
  // lower valve gallery, just before the climb to the restaurant.
  const east=floor('east-entry','service',66,81,78,84.8,0,4,-1.5,true);
  const south=floor('boilers','service',78,69,94,86,-1.5,3);
  const plant=floor('valves','service',72,46,94,58,-1.5,3);
  const stairs=floor('backstairs','service',80,36,83.6,46,2,5.5,-1.5);
  join(atrium,east,'ENTRETIEN','BILLETTERIE');
  join(east,south,'FILTRATION','BILLETTERIE');
  for(const x of [78,88]){
    const run=floor('service-'+x,'service',x,58,x+5,69,-1.5,2.65);
    join(south,run);join(run,plant);
  }
  join(pipe,plant);join(plant,stairs);
  join(stairs,reef,'RESTAURANT  02','ENTRETIEN');
  for(const [x,z,d] of [[83,77,9],[90.6,80,10],[78.5,50.1,7],[86.4,53.4,8],[93,51.9,10.8]])
    prop('valve-'+x,'filter',x,-1.5,z,1.4,1.8,d,null);
  for(const [x,z] of [[84.8,71.5],[86.6,75],[74.1,48.2],[90.4,55.7],[39.2,30.4],[53.4,30.5]])
    prop('supply-'+x,'crate',x,x<65?.5:-1.5,z,1.8,1.46,1.6,'wood','wood');
  furnishings(prop);

  function opening(floor,edge,a,b,label,back,h=2.95){
    const e=floor.edges[edge];
    e.open.push([a,b]);
    if(label){
      const {axis,sign,at,ya:y}=e;
      portals.push({label,back,axis,sign,at,start:a,end:b,y,h});
      const [x,z,X,Z]=axis===0?[at-.1,a,at+.1,b]:[a,at-.1,b,at+.1];
      box(label,x,y+h,z,X,lid(floor),Z,'concrete','concrete');
    }
  }
  // Shared edges where only a portion of the adjoining room is open.
  opening(right,2,16,19.8,'CUISINE','PASSERELLE');
  opening(bypass,0,16,19.8);
  opening(kitchen,2,16,19.8,'RESTAURANT  02','CUISINE');
  opening(reef,0,16,19.8);
  box('reef-header',67.9,7,16,68.1,9,19.8,'linen');
  opening(reef,3,69,93);
  wall('reef-sill',69,2,11.78,93,2.55,12,'dark');
  box('reef-acrylic',69,2.55,11.8,93,8.6,12,null,'concrete');
  box('reef-cap',69,8.6,11.78,93,9,12,'steel');
  for(const z of [36,62]){
    // Close the two crescents outside the actual curved opening.
    const dir=z===36?1:-1;
    for(let i=0;i<32;i++){
      const a=Math.PI*i/32,b=Math.PI*(i+1)/32;
      const x=49+3*Math.cos(a),X=49+3*Math.cos(b);
      const points=[[x,1.1+3*Math.sin(a),z],[X,1.1+3*Math.sin(b),z],[X,6,z],[x,6,z]];
      faces.push({points,normal:[0,0,dir],surface:'metal'});
      vault.push({points,normal:[0,0,dir]});
      if(z===36){
        const [lo,hi]=points;
        faces.push({points:[lo,hi,[hi[0],hi[1],62],[lo[0],lo[1],62]],
          normal:[-Math.cos((a+b)/2),-Math.sin((a+b)/2),0],surface:'concrete'});
      }
    }
  }
  for(const x of [45.82,52])wall('sill-'+x,x,.5,36,x+.18,1.1,62,'steel');

  function span(f,e,a,b){
    if(b-a<1e-5||f===tunnel)return;
    const {axis,at,sign,ya,yb}=e;
    const id=f.id+'-'+axis+'-'+sign+'-'+a;
    const catwalk=f.ceiling==null&&f.kind==='plant';
    const border=catwalk&&(axis===0?(at===38||at===60):(at===4||at===22));
    const garden=f.kind==='garden';
    const gate=garden&&at===36&&axis===2;
    if(gate||garden&&(at===86||at===30))return;
    const xy=(u,y,v=at)=>axis===0?[v,y,u]:[u,y,v];
    const railing=garden||catwalk&&!border;
    const depth=sign*(railing?.08:.22);
    const lo=Math.min(at,at+depth),hi=Math.max(at,at+depth);
    const [x,,z]=xy(a,0,lo),[X,,Z]=xy(b,0,hi);
    if(railing){
      const rail=[...xy(a,ya),...xy(b,yb)];
      (garden?rails:guards).push(rail);
      const n=ya===yb?1:Math.ceil(Math.abs(ya-yb)/.17);
      for(let i=0;i<n;i++){
        const y=ya+(yb-ya)*(i+.5)/n;
        const p=xy(a+(b-a)*i/n,y,lo),q=xy(a+(b-a)*(i+1)/n,y+1.25,hi);
        box(id+'-rail-'+i,...p,...q,null,garden?'wood':'metal');
        clips.push({min:p,max:[q[0],y+3.6,q[2]]});
      }
      return;
    }

    const mat=f.kind==='service'||catwalk?'concrete':f.kind==='plant'?'steel':f===reef?'linen':'tile';
    const top=lid(f);
    wall(id,x,Math.min(ya,yb),z,X,top,Z,mat,'concrete');
    if(ya!==yb)walls.at(-1).grade={ya,yb,across:f.across,count:Math.ceil(Math.abs(ya-yb)/.17)};
  }
  for(const f of floors)for(const edge of f.edges){
    let start=edge.start;
    for(const [a,b] of edge.open.sort((p,q)=>p[0]-q[0])){
      span(f,edge,start,a);start=b;
    }
    span(f,edge,start,edge.end);
  }

  const point=([x,y,z])=>({x,y,z});
  const volume=(x,y,z,X,Z)=>({min:point([x,y-.12,z]),max:point([X,y+2.2,Z])});
  const anchors={north:[44,3,7],west:[35,2.75,17.7],lab:[18,2.5,22],reef:[82,2,22],
    kitchen:[66,2,22.8],mid:[49,.5,49],lower:[49,-2.8,55],forest:[17,0,64],east:[81,-1.5,55.8],atrium:[49,0,89]};
  const zones=[
    ['north','Filtration',38,4,60,22],['west','Passerelle',32,14,43,29],
    ['lab','Laboratoire marin',8,14,32,36],['reef','Restaurant',68,12,94,36],
    ['kitchen','Cuisine',55,12,68,29],['lower','Pompes',46,36,72,80,-3,.05],
    ['mid','Tunnel des requins',38,22,60,80,.05,8],
    ['forest','Forêt tropicale',4,36,30,86],['east','Entretien',68,36,94,86],
    ['atrium','Billetterie',30,80,66,96],
  ].map(([id,name,x,z,X,Z,minY=-3,maxY=12])=>({id,name,min:[x,z],max:[X,Z],minY,maxY,anchor:anchors[id]}));
  const connections=['north west','west lab','north mid','north kitchen','kitchen reef','mid west','mid kitchen',
    'atrium forest','forest lab','atrium mid','atrium lower','lower mid','lower east','atrium east','east reef']
    .map(s=>{const [from,to]=s.split(' ');return {from,to};});
  const spawns={MRC:[[45.31,3,6.43],[43.8,3,6],[46.3,3,6],[44.5,3,7.3],[45.7,3,7.3]],
    OPS:[[49,0,92],[47.4,0,92],[50.6,0,92],[48.2,0,90.5],[49.8,0,90.5]]};
  return {boxes,props,slabs,faces,roofs,ramps,walls,portals,vault,rails,guards,clips,zones,connections,anchors,spawns,
    buyZones:{MRC:[volume(38,3,4,60,9)],OPS:[volume(30,0,80,66,96)]},
    sites:{A:volume(13,2.5,18,23,26),B:volume(77,2,19.6,87,25)},
    siteGoals:{A:anchors.lab,B:anchors.reef},hostages:[anchors.lab,anchors.reef],
    rescueGoal:anchors.atrium,rescueZones:[volume(42,0,84,56,92)]};
}
export const abyssCollision=(physics,layout)=>addBasiliqueCollision(physics,layout,'abyss-guard');
