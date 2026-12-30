import { CP_WEAPON_DATA } from '../combat/arsenal.js';

// Visual placement only. Keep the authoritative pickup at the operator's feet.
const down = {x:0, y:-1, z:0};
const sameSpot = (a,b) => b && Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z) < .08;

// Test both sets of rectangle axes so even two long rifles can lie side by side.
function overlaps(a,b) {
  if (Math.abs(a.y-b.y) > .45) return false;
  const dx = b.x-a.x, dz = b.z-a.z;
  const c = Math.abs(Math.cos(a.yaw-b.yaw)), s = Math.abs(Math.sin(a.yaw-b.yaw));
  function crosses(p,q) {
    const u = Math.cos(p.yaw), v = Math.sin(p.yaw);
    return 2*Math.abs(dx*u-dz*v) < p.width+c*q.width+s*q.depth+.05 &&
      2*Math.abs(dx*v+dz*u) < p.depth+c*q.depth+s*q.width+.05;
  }
  return crosses(a,b) && crosses(b,a);
}

function blocked(physics,a,b) {
  const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z, d = Math.hypot(x,y,z);
  return d > .001 && physics.raycast({x:a.x,y:a.y+.045,z:a.z}, {x:x/d,y:y/d,z:z/d}, d+.01);
}

// Sample the floor near the feet, never from above the map. Use its plane
// to predict corner heights on ramps, rejecting ledges and walls.
function fits(physics,point,width,depth) {
  const {x,y,z,yaw,normal:[nx,ny,nz]} = point;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const u of [-width/2,width/2]) for (const v of [-depth/2,depth/2]) {
    const dx = u*c+v*s, dz = v*c-u*s;
    const floor = y-(nx*dx+nz*dz)/ny;
    const support = physics.groundHeight(x+dx,z+dz,floor+.1);
    if (!Number.isFinite(support) || Math.abs(support-floor) > .02 ||
        blocked(physics,point,{x:x+dx,y:floor,z:z+dz})) return false;
  }
  return true;
}

export function groundPlacement({drop,drops=[],players=[],physics,width,depth,seed=0,network=false,reserved=[]}) {
  const p = drop.position;
  const body = players.find(a => a && !a.alive && sameSpot(p,a.position));
  const paired = drops.some(other => other !== drop && sameSpot(p,other.position));
  const side = CP_WEAPON_DATA.guns[drop.item]?.category === 'Pistol' ? -1 : 1;
  // Derive a fixed angle without consuming the match RNG or depending on a camera.
  let hash = seed ^ Math.round(p.x*100) ^ (Math.round(p.z*100)<<16);
  for (const ch of drop.item) hash = Math.imul(hash ^ ch.charCodeAt(0),16777619);
  const turn = hash / 0x80000000;
  // A new guest may first see a drop long after the owner has turned away.
  const owner = network || !drop.owner ? null : players.find(a => a?.id === drop.owner);
  const axis = body?.yaw ?? owner?.yaw ?? turn*Math.PI;
  const yaw = (body ? axis-side*Math.PI/2 + turn*.17 : axis + turn*.52)
    + (drop.item === 'ballistic_shield' ? Math.PI/2 : 0);
  const floor = physics.groundHeight(p.x,p.z,p.y+.12);
  // Cover a crouch jump (1.60 m), without snapping across a missing floor.
  const base = {x:p.x,y:floor,z:p.z};
  const fallback = {...base,yaw,normal:[0,1,0]};
  if (!Number.isFinite(floor) || floor < p.y-1.65) return {...fallback,y:p.y};

  function pose(distance,bearing,angle) {
    const x = p.x+distance*Math.cos(bearing), z = p.z-distance*Math.sin(bearing);
    const y = physics.groundHeight(x,z,floor+distance+.07);
    if (!Number.isFinite(y) || Math.hypot(distance,y-floor) > .65 || blocked(physics,base,{x,y,z})) return;
    const n = physics.raycast({x,y:y+.025,z},down,.06)?.normal;
    const normal = n?.y >= .65 ? [n.x,n.y,n.z] : [0,1,0];
    const point = {x,y,z,yaw:angle,normal};
    if (!reserved.some(other => overlaps({...point,width,depth},other)) &&
        fits(physics,point,width,depth)) return point;
  }

  // The fallen figure lies along its last heading. Put the rifle and pistol
  // on opposite sides, within the existing .65 m automatic pickup radius.
  if (!body && !paired) {
    const centered = pose(0,axis,yaw);
    if (centered) return centered;
  }
  // The kit or charge is placed after both weapon slots. Leave the long
  // axis of the body clear. Try beside the pistol before the crowded side.
  if (body && (drop.item === 'defusal_kit' || drop.item === 'c4')) {
    for (const flip of [Math.PI,0]) for (const offset of [.74,-.74]) {
      const point = pose(.64,axis+flip+offset,axis+.07*turn);
      if (point) return point;
    }
  }
  const lateral = (body ? axis : yaw+Math.PI/2)+(side < 0 ? Math.PI : 0);
  for (const drift of [0,.45,-.45]) for (const flip of [0,Math.PI]) {
    const point = pose(body ? .55 : .44,lateral+drift+flip,yaw+flip);
    if (point) return point;
  }
  // Tight corners may require both moving away from a wall and turning.
  for (const i of [1,3,5,7,0,2,4,6]) {
    const bearing = i*Math.PI/4;
    const point = pose(.44,bearing,bearing+Math.PI/2);
    if (point) return point;
  }
  for (const angle of [0,Math.PI/2,Math.PI/4,-Math.PI/4]) {
    const point = pose(0,axis,yaw+angle);
    if (point) return point;
  }
  return fallback;
}
