import { buildSwitchbackLandscape } from '../../shared/switchback-landscape.js';
import { buildSwitchbackManor } from './switchback-manor.js';

// Metres, Y up, north toward -Z. The collision hull and material batches share
// each floor and aperture, including the thin slabs between occupied storeys.
function switchbackNormal(points) {
  const [a,b,c]=points;
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
  const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
}

function createSwitchbackLayout() {
  const boxes=[],faces=[],glass=[],ramps=[];
  function box(id,min,max,material,options={}) {
    const b={id,min,max,material,collide:true,render:true,...options};
    boxes.push(b);
    if(b.kind==='wall' && b.trim!==false) {
      const reveal=.016;
      boxes.push({id:id+'-kickplate',wallId:id,material:'trim',kind:'trim',collide:false,render:true,
        min:[min[0]-reveal,min[1],min[2]-reveal],max:[max[0]+reveal,min[1]+.35,max[2]+reveal]});
    }
    return b;
  }
  function face(id,points,material,options={}) {
    const f={id,points,material,collide:false,render:true,normal:switchbackNormal(points),...options};
    faces.push(f);
    return f;
  }
  function ramp(id,x0,z0,x1,z1,axis,ya,yb,material,stairs=false,options={}) {
    const at=(x,z)=>ya+(yb-ya)*(axis==='x'?(x-x0)/(x1-x0):(z-z0)/(z1-z0));
    const p=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>[x,at(x,z),z]);
    const base=p.map(([x,y,z])=>[x,y-(options.thickness??.20),z]);
    const spec={collide:true,kind:'ramp',...options};
    face(id+'-deck',p,material,{...spec,normal:[0,1,0]});
    face(id+'-soffit',base,material,{...spec,normal:[0,-1,0]});
    for(let k=0;k<4;k++){
      const next=(k+1)%4;
      face(id+'-edge-'+k,[p[k],base[k],base[next],p[next]],material,
        {...spec,normal:[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]][k]});
    }
    const result={id,x0,z0,x1,z1,axis,ya,yb,stairs,material};
    if(stairs && Math.abs(yb-ya)>.1) {
      const n=Math.ceil(Math.abs(yb-ya)/.17);
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n,step=ya+(yb-ya)*(yb>ya?b:a);
        const bounds=t=>axis==='x'?[x0+(x1-x0)*t,z0]:[x0,z0+(z1-z0)*t];
        const [x,z]=bounds(a),[X,Z]=bounds(b);
        box(id+'-tread-'+i,[x,step-Math.abs(yb-ya)/n,z],[axis==='x'?X:x1,step+.008,axis==='z'?Z:z1],
          material,{kind:'tread',collide:false});
      }
    }
    ramps.push(result);
    return result;
  }
  const writer={box,face,ramp,glass(id,min,max,options={}){glass.push({id,min,max,...options});}};
  const landscape=buildSwitchbackLandscape(writer),manor=buildSwitchbackManor(writer);
  const anchors={...landscape.anchors,...manor.anchors};
  const connections=[...landscape.connections,...manor.connections];
  const zones=[
    ['spawn_spec_ops_base','Lower Road Turnout',28,84,72,96,0,4],
    ['switchback_road_lower','Lower Switchback Hairpin',32,60,72,84,0,6],
    ['switchback_road_upper','Upper Switchback & Motor Court',30,34,80,60,3.8,11],
    ['forest_trail_west','West Pine Trails',6,42,32,84,0,9],
    ['terraced_gardens_west','Terraced Manor Gardens',6,18,28,42,6,10],
    ['upper_pine_ridge','Northwest Pine Ridge',6,6,28,18,8,16],
    ['mountain_cave_east','Eastern Mountain Cave',70,52,95,84,0,8],
    ['sewer_conduit_east','Storm Sewer Conduit',70,27,90,52,4,7.8],
    ['manor_basement_mechanical','Basement Mechanical Room',42,14,76,32,4.5,7.9],
    ['manor_veranda_west','Glass Sunroom Veranda',28,16,38,34,8,11.5],
    ['manor_ground_floor','Manor Main Hall & Lounge',38,14,66,34,8,11.5],
    ['manor_garage_east','Two-Car Garage',66,16,80,34,8,11.5],
    ['manor_upper_floor','Upper Suite & Balcony',34,14,70,34,11.5,14.8],
    ['manor_roof_deck','Manor Roof & Skylight',34,14,70,34,14.8,21],
    ['manor_rear_terrace','North Retaining Wall Terrace',28,6,78,14,8,11],
  ].map(([id,name,x0,z0,x1,z1,y0,y1])=>({id,name,min:[x0,z0],max:[x1,z1],y0,y1,anchor:anchors[id]}));
  const xyz=([x,y,z])=>({x,y,z});
  const volume=(a,b)=>({min:xyz(a),max:xyz(b)});
  const spawns={OPS:[[42,0,90],[55.75,0,91.75],[57.4,0,90],[40.1,0,91.3],[54.8,0,89.6]],
    MRC:[[49,8,18],[52,8,19],[55,8,19],[56.5,8,24],[52,8,28]]};
  const sites={A:volume([42,7.95,18],[60,9.9,30]),B:volume([48,4.42,18],[66,6.5,28])};
  const buyZones={OPS:[volume([28,-.25,84],[72,2.6,96])],MRC:[volume([38,7.9,14],[66,10.6,34])]};
  return {landscape,manor,boxes,faces,ramps,glass,anchors,connections,zones,spawns,sites,buyZones,
    hostages:[[46,8,20],[54,11.5,20],[48,8,21.5],[54.4,11.5,22.5]],
    siteGoals:{A:anchors.manor_ground_floor,B:anchors.manor_basement_mechanical},
    rescueZones:[volume([38,-.2,86],[62,2.2,94])],rescueGoal:[50,0,90]};
}

function addSwitchbackCollision(physics,layout) {
  const surfaceFor={fieldstone:'stone',marble:'tile',gravel:'gravel',soil:'dirt',asphalt:'asphalt',grass:'grass',rock:'stone',granite:'stone',
    wood:'wood',cedar:'wood',bark:'wood',plaster:'plaster',steel:'metal',darkSteel:'metal',glass:'glass',brass:'metal',roof:'slate_roof',
    hedge:'grass',pine:'wood',trim:'concrete',fabric:'carpet'};
  const groups=new Map();
  function polygon(points,normal,surface,contactOnly) {
    const key=surface+'-'+Boolean(contactOnly);
    if(!groups.has(key))groups.set(key,{surface,contactOnly,vertices:[]});
    const vertices=groups.get(key).vertices;
    for(let j=1;j<points.length-1;j++) {
      const a=points[0],b=points[j],c=points[j+1],n=switchbackNormal([a,b,c]);
      const flip=n.reduce((sum,v,k)=>sum+v*normal[k],0)<0;
      vertices.push(...a,...(flip?c:b),...(flip?b:c));
    }
  }
  for(const b of layout.boxes) {
    if(!b.collide)continue;
    const surface=b.surface||surfaceFor[b.material]||'concrete';
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    const p=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
    const walkTop=b.walkable??(!b.noNav && ['floor','platform','deck','roof','ramp','ground','stairs'].includes(b.kind));
    if(b.solidBox) {
      physics.addBox(b.min,b.max,{surface,tag:b.id});
      if(!walkTop)polygon([[x,Y+.035,z],[X,Y+.035,z],[X,Y+.035,Z],[x,Y+.035,Z]],[0,-1,0],surface,false);
      continue;
    }
    // Bin large quantities of scenery as triangles, so capsule and nav queries
    // only visit the geometry in nearby cells. Keep obstacle flanks in the graph.
    for(const [idx,normal] of [[[0,1,2,3],[0,-1,0]],[[0,4,5,1],[0,0,-1]],[[3,2,6,7],[0,0,1]],
      [[0,3,7,4],[-1,0,0]],[[1,5,6,2],[1,0,0]],[[4,7,6,5],[0,1,0]]])
      polygon(idx.map(i=>p[i]),normal,surface,normal[1]===1&&!walkTop);
  }
  for(const f of layout.faces)if(f.collide)
    polygon(f.points,f.normal,f.surface||surfaceFor[f.material]||'concrete',f.noNav===true && f.normal[1]>0);
  for(const {vertices,surface,contactOnly} of groups.values()) {
    const args=[Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface];
    if(contactOnly)physics.addMovingTriangles(...args);
    else physics.addTriangles(...args);
  }
  const drop=layout.connections.find(e=>e.from==='manor_roof_deck'&&e.to==='manor_upper_floor');
  if(drop)physics.addNavDrop(drop.takeoff||[47,14.8,22.5],drop.landing||[50.5,11.5,22.5]);
  physics.build();
  return {crates:[]};
}

export { addSwitchbackCollision, createSwitchbackLayout, switchbackNormal };
