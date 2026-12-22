import { CP_WEAPON_DATA } from '../../../engine/combat/arsenal.js';

// Ordered triangle soups use the existing player, bullet and navigation solver.
// A demolition group is solid until its site's charge detonates.
const labels = ['A', 'B'];
const teams = ['OPS', 'MRC'];
const surfaces = new Set(['concrete', 'wood', 'metal', 'dirt', 'stone', 'tile', 'sand', 'grass', 'gravel', 'ladder', 'water', 'glass', 'grate', 'vent', 'rubber']);
const number = (v, limit=256) => Number.isFinite(v) && Math.abs(v)<=limit;
const array = (v, lo, hi=lo) => Array.isArray(v) && v.length>=lo && v.length<=hi;
const vector = (v, n=3) => array(v,n) && v.every(x=>number(x));

function check(ok, name) {
  if (!ok) throw Error('Invalid terrain ' + name);
}
function fields(value, keys) {
  check(value && Object.getPrototypeOf(value)===Object.prototype &&
    Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)), 'fields');
}
function ordered({min,max}) {
  check(vector(min) && vector(max) && min.every((v,i)=>max[i]-v>=.005),'bounds');
}
export function validateConvexZone(value) {
  fields(value,['min','max','cells']);
  ordered(value);
  check(array(value.cells,1,8) && value.cells.every(cell=>array(cell,4,16) &&
    cell.every(plane=>vector(plane,4) && Math.abs(Math.hypot(plane[0],plane[1],plane[2])-1)<.001)), 'planes');
}

export function validateTerrain(data, { dense = false, sphericalBuyZones = false } = {}) {
  const keys=['bounds','playerStart','cameras','collision','crates','sites','teams','water','contacts'];
  const inside=validateSurfaces(data,keys,dense ? 384 : 256);
  fields(data.teams,teams);
  for (const team of teams) {
    const entry=data.teams[team];
    fields(entry,['starts','buyZones']);
    check(array(entry.starts,5,32) && entry.starts.every(s=>vector(s) && inside(s)), 'spawns');
    if (sphericalBuyZones && entry.buyZones?.[0]?.center) {
      check(array(entry.buyZones,1,32), 'spherical buy zones');
      for (const b of entry.buyZones) {
        fields(b,['center','radius']);
        check(vector(b.center) && inside(b.center) && number(b.radius,24) && b.radius>=.5,'buy sphere');
      }
    } else {
      check(array(entry.buyZones,1,8), 'buy zones');
      entry.buyZones.forEach(validateConvexZone);
    }
  }
  fields(data.sites,labels);
  for (const key of labels) {
    const site=data.sites[key];
    validateConvexZone(site);
    check(inside(site.min) && inside(site.max) && site.max[0]-site.min[0]<=24 &&
      site.max[2]-site.min[2]<=24 && site.max[1]-site.min[1]<=10,'site bounds');
  }
  const {A,B}=data.sites;
  check(A.max.some((x,i)=>x<=B.min[i] || B.max[i]<=A.min[i]),'overlapping sites');
  return data;
}

export function validateSurfaces(data,keys,densityLimit=256,{layeredContacts=false,snow=false}={}) {
  // Optional, stable per-weapon salts preserve seeded bot preferences when
  // item labels change. These never set prices or weapon stats.
  if (data && Object.hasOwn(data,'affinitySeeds')) {
    keys.push('affinitySeeds');
    const seeds=data.affinitySeeds;
    check(seeds && Object.getPrototypeOf(seeds)===Object.prototype &&
      Object.keys(seeds).length<=Object.keys(CP_WEAPON_DATA.guns).length, 'weapon seeds');
    for (const [id,bytes] of Object.entries(seeds)) {
      check(Object.hasOwn(CP_WEAPON_DATA.guns,id) && array(bytes,1,32) &&
        bytes.every(n=>Number.isInteger(n) && n>=0 && n<=255), 'weapon seed');
    }
  }
  fields(data,keys);
  fields(data.bounds,['min','max']);
  ordered(data.bounds);
  const inside = point => point.every((x,i)=>x>=data.bounds.min[i] && x<=data.bounds.max[i]);
  check(vector(data.playerStart,4) && Math.abs(data.playerStart[3])<=2*Math.PI &&
    inside(data.playerStart.slice(0,3)), 'start');
  check(array(data.cameras,1,32) && data.cameras.every(c=>vector(c,6) &&
    Math.hypot(c[0]-c[3],c[1]-c[4],c[2]-c[5])>.01), 'cameras');

  // Mirror the solver's 2 m bins after conversion to Float32. Limit both
  // total bin references and local density before allocating the real grid.
  const density = new Uint16Array(257*257);
  let triangles=0, binReferences=0;
  function geometry(p) {
    check(array(p,9,32768*9) && p.length%9===0 && (triangles+=p.length/9)<=32768, 'triangle count');
    for(let i=0;i<p.length;i+=9) {
      for(let j=i;j<i+9;j++) check(number(p[j]),'coordinate');
      const bin = j=>Math.floor(Math.fround(p[i+j]) / 2)+128;
      const x=bin(0),y=bin(3),z=bin(6),u=bin(2),v=bin(5),w=bin(8);
      const x0=Math.min(x,y,z),x1=Math.max(x,y,z),z0=Math.min(u,v,w),z1=Math.max(u,v,w);
      binReferences += (x1-x0+1)*(z1-z0+1);
      check(binReferences<=160000,'collision footprint');
      for(let a=z0;a<=z1;a++) for(let b=x0;b<=x1;b++)
        check(++density[a*257+b]<=densityLimit,'collision density');
    }
  }
  check(array(data.collision,1,1024), 'surface count');
  for (const batch of data.collision) {
    fields(batch,['positions','surface']);
    check(surfaces.has(batch.surface),'material');
    geometry(batch.positions);
  }
  check(array(data.crates,0,32),'crate count');
  const fixed=triangles;
  for(const crate of data.crates) {
    fields(crate,['min','max','site','positions']);
    ordered(crate);
    geometry(crate.positions);
    check(labels.includes(crate.site) && triangles-fixed<=1024 && crate.positions.every((x,i)=>
      x>=crate.min[i%3]-.001 && x<=crate.max[i%3]+.001), 'crate collision');
  }
  check(array(data.water,0,64) && array(data.contacts,0,512),'contact materials');
  for (const box of data.water) {
    fields(box,['min','max']);
    ordered(box);
  }
  for (const batch of data.contacts) {
    if (layeredContacts && Object.hasOwn(batch,'base')) {
      fields(batch,['positions','surface','base']);
      check(surfaces.has(batch.base),'base material');
    } else fields(batch,['positions','surface']);
    check(surfaces.has(batch.surface)||batch.surface==='asphalt'||(snow&&batch.surface==='snow'),'contact material');
    geometry(batch.positions);
  }
  return inside;
}

// Select the closest layer under the feet. Walkable art can use a different
// contact sound from its supporting collider, especially on bridges.
export function contactsAt(G, terrain) {
  const index=new Map(), cell=x=>Math.floor(x / 4);
  const key=(x,z)=>x*256+z;
  for (const {positions:p,surface,base} of terrain.contacts) {
    for (let i=0;i<p.length;i+=9) {
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=p.slice(i,i+9);
      const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if (Math.abs(det)<.001) continue;
      const face={ax,ay,az,bx,by,bz,cx,cy,cz,det,surface,base};
      for (let x=cell(Math.min(ax,bx,cx));x<=cell(Math.max(ax,bx,cx));x++) {
        for (let z=cell(Math.min(az,bz,cz));z<=cell(Math.max(az,bz,cz));z++) {
          const k=key(x,z);
          if (!index.has(k)) index.set(k,[]);
          index.get(k).push(face);
        }
      }
    }
  }
  return ({x,y,z},detailed)=>{
    for(const {min,max} of terrain.water) {
      if(x>=min[0] && x<=max[0] && z>=min[2] && z<=max[2] && y>=min[1]-.35 && y<=max[1]+.12)
        return detailed && max[1]-y>.6 ? 'water_deep' : 'water';
    }
    if (Math.abs(y)<.2 && G.ground?.isPuddle?.(x,z)) return 'water';
    let best=.18, result=null;
    for(const t of index.get(key(cell(x),cell(z))) || []) {
      const material=detailed ? t.surface : CPAudioSFX.surface(t.base??t.surface);
      if (!detailed && material==='concrete') continue;
      const a=((t.bz-t.cz)*(x-t.cx)+(t.cx-t.bx)*(z-t.cz))/t.det;
      const b=((t.cz-t.az)*(x-t.cx)+(t.ax-t.cx)*(z-t.cz))/t.det;
      const c=1-a-b;
      if (Math.min(a,b,c)<-.0001) continue;
      const gap=Math.abs(y-(a*t.ay+b*t.by+c*t.cy));
      if (gap<best) {best=gap;result=material;}
    }
    return result;
  };
}

export function createTerrain(G, terrain, root, breakables=[]) {
  const { physics, THREE:{Vector3} } = G;
  const indices=p=>Uint32Array.from({length:p.length/3},(_,i)=>i);
  for (const {positions,surface} of terrain.collision)
    physics.addTriangles(new Float32Array(positions),indices(positions),surface);

  check(breakables.length===terrain.crates.length,'demolition groups');
  const groups=terrain.crates.map(({positions})=>{
    const group=physics.addMovingTriangles(new Float32Array(positions),indices(positions),'wood');
    physics.setTriangleNavigation(group,true);
    return group;
  });
  function setSolid(index, solid) {
    breakables[index].visible=solid;
    physics.setTrianglesEnabled(groups[index],solid);
  }
  function reset() {
    groups.forEach((_,i)=>setSolid(i,true));
  }
  G.events.on('match:roundEvent',event=>{
    if (event.type==='roundStart') reset();
    if (event.type==='bombExploded') terrain.crates.forEach((c,i)=>{
      if (c.site===event.site) setSolid(i,false);
    });
  });

  physics.build();
  const [x,y,z,yaw]=terrain.playerStart;
  const floor=physics.groundHeight(x,z,y+.25);
  check(Number.isFinite(floor),'unsupported start');
  const pos=new Vector3(x,floor,z);
  const horizontal=([x,,z])=>[x,z];
  const stats={doors:0,breakables:groups.length,ladders:0};
  const diagnostics=()=>({sourceGeometry:stats,nav:physics.matchDebug.stats(),doors:[],
    breakables:groups.map((g,i)=>({id:i,dead:!g.enabled}))});
  return {
    root, contactMaterial:contactsAt(G,terrain), playerStart:{pos,yaw}, extraction:{pos:pos.clone(),radius:2},
    objectives:[], enemySpawns:[], coverPoints:[], placed:[], stats, diagnostics,
    cinematicPath:terrain.cameras.map(c=>({pos:c.slice(0,3),look:c.slice(3)})),
    zones:[{name:'yard',min:horizontal(terrain.bounds.min),max:horizontal(terrain.bounds.max)}],
    interiorBoxes:[],skylights:[],shedLights:[],vantage:{stairsFoot:pos.clone(),roof:pos.clone()},
    groundSurfaceAt(x,z) {
      const feet=G.player?.pos?.y ?? 20;
      return physics.raycast(new Vector3(x,feet+.5,z),new Vector3(0,-1,0),20)?.surface || 'concrete';
    },
    reset, update() {},
  };
}

export function zoneBox({min,max,cells,center,radius}) {
  if (center) {
    const [x,y,z]=center;
    return {min:{x:x-radius,y:y-radius,z:z-radius},max:{x:x+radius,y:y+radius,z:z+radius},spawnCenter:{x,y,z}};
  }
  return {cells, min:{x:min[0],y:min[1]-.01,z:min[2]}, max:{x:max[0],y:max[1],z:max[2]}};
}

// Resolve spawns and posts against the current gameplay grid. Multiple levels
// can occupy the same X/Z, so test actual feet, head clearance and reachability.
export function roundLocations(G, terrain, teamSize, {createDefusalLocations,createDefusalPlantSurfaces}) {
  const {physics,THREE:{Vector3}}=G;
  const {matchDebug:nav}=physics;
  const vector=({x,y,z})=>new Vector3(x,y,z);
  const canStand=p=>Number.isFinite(p.y) && physics.canStand(vector(p),1.8,.32);
  const separated=(p,points,r)=>points.every(q=>Math.abs(p.y-q.y)>=1.8 || Math.hypot(p.x-q.x,p.z-q.z)>=r);
  const near=(a,b)=>a && Math.hypot(a.x-b.x,a.z-b.z)<=1.1 && Math.abs(a.y-b.y)<=.3;
  const reaches=(a,b)=>near(physics.nav.findPath(vector(a),vector(b))?.at(-1),b);
  const spawns={},buyZones={};
  for (const team of teams) {
    const entry=terrain.teams[team];
    const starts=spawns[team]=[];
    buyZones[team]=entry.buyZones.map(zoneBox);
    for (const [x,originY,z] of entry.starts) {
      const y=physics.groundHeight(x,z,originY+.025);
      const p={x,y,z};
      if (canStand(p) && originY-y<=1.3 && buyZones[team].some(b=>CZ.contains(b,p)) &&
          separated(p,starts,.64) && near(nav.nearestNav(x,y,z),p)) starts.push(p);
      if (starts.length===teamSize) break;
    }
    check(starts.length===teamSize,'unsupported team spawns');
  }
  const sites={A:zoneBox(terrain.sites.A),B:zoneBox(terrain.sites.B)};
  const crates=terrain.crates.map(zoneBox);
  const {staging}=createDefusalLocations(G,window.__CHOKEPOINT_MAP.name);
  const plant=createDefusalPlantSurfaces(G,{sites,crates});
  const siteGoals={},sitePositions={};
  for (const key of labels) {
    const {min,max}=sites[key];
    const cx=(min.x+max.x)/2,cz=(min.z+max.z)/2;
    const distance=p=>Math.hypot(p.x-cx,p.z-cz);
    const columns=Math.ceil((max.x-min.x)/1.1),rows=Math.ceil((max.z-min.z)/1.1);
    const candidates=new Map();
    for (let j=0;j<rows;j++) for (let i=0;i<columns;i++) {
      const x=min.x+(i+.5)*(max.x-min.x)/columns;
      const z=min.z+(j+.5)*(max.z-min.z)/rows;
      for (const y of nav.floorsAt(x,z)) {
        if (!CZ.contains(sites[key],{x,y,z})) continue;
        const node=nav.nearestNav(x,y,z);
        if (!near(node,{x,y,z}) || !CZ.contains(sites[key],node)) continue;
        candidates.set(node.id,{x:node.x,y:node.y,z:node.z});
      }
    }
    const ordered=[...candidates.values()].filter(canStand).sort((a,b)=>distance(a)-distance(b) || a.y-b.y);
    const players=[...spawns.OPS,...spawns.MRC];
    const goal=ordered.slice(0,32).find(position=>
      plant.select({position},key,'standing')?.surface==='floor' && players.every(p=>reaches(p,position)));
    check(goal,'unreachable planting site '+key);
    const posts=[goal];
    const addPosts=points=>{
      for(const p of points) {
        if(posts.length===teamSize) break;
        if(separated(p,posts,1.8) && reaches(goal,p) && reaches(p,goal)) posts.push(p);
      }
    };
    addPosts(ordered.slice(0,64));
    if (posts.length<teamSize) addPosts(staging(goal));
    siteGoals[key]=goal;
    sitePositions[key]=posts;
  }
  return {spawns,buyZones,sites,siteGoals,sitePositions,staging,crates,affinitySeeds:terrain.affinitySeeds};
}

export async function installRounds(G,config,terrain) {
  // The launcher imports the validator before a world exists.
  const api=await import('../../../engine/defusal.js');
  return api.installDefusalRounds(G,config,window.__CHOKEPOINT_MAP.name,
    game=>roundLocations(game,terrain,config.teamSize,api));
}
