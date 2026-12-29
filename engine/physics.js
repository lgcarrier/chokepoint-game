import { Vector3 as W } from '../vendor/three/three.module.min.js';
import { asVector3, STEP_HEIGHT as STEP } from './simulation/collision.js';

// One synchronous search at a time per world. Reuse the high-water mark of
// the heap, including duplicate entries when a cheaper route is discovered.
// Equal scores keep their old order (parent first, then the left child).
function createFrontier() {
  const ids = [], scores = [];
  let size = 0;
  function push(id, score) {
    let i = size++;
    while (i) {
      const parent = (i - 1) >> 1;
      if (scores[parent] <= score) break;
      ids[i] = ids[parent];
      scores[i] = scores[parent];
      i = parent;
    }
    ids[i] = id;
    scores[i] = score;
  }
  function pop() {
    const out = ids[0], id = ids[--size], score = scores[size];
    let i = 0;
    while (i * 2 + 1 < size) {
      let child = i * 2 + 1;
      if (child + 1 < size && scores[child + 1] < scores[child]) child++;
      if (scores[child] >= score) break;
      ids[i] = ids[child];
      scores[i] = scores[child];
      i = child;
    }
    ids[i] = id;
    scores[i] = score;
    return out;
  }
  return { push, pop, reset() { size = 0; }, get size() { return size; } };
}

// On the standard half- and three-quarter-metre grids, cell centers and
// their differences are exact multiples of 1/8 m. For arbitrary custom
// grids keep evaluating the original coordinates to preserve tie breaks.
function gridDistances({w,h,cell,minX,minZ}) {
  if (!Number.isInteger(cell * 4) || !Number.isInteger(minX * 8) || !Number.isInteger(minZ * 8) ||
      Math.max(Math.abs(minX),Math.abs(minZ)) + Math.max(w,h)*cell > 2**48) return null;
  const distances = new Float64Array(w * h);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++)
    distances[z*w+x] = Math.hypot(x*cell,z*cell);
  return distances;
}

/* Chokepoint collision adapter. Metres, Y-up, capsule position is the feet.
 * Geometry and navigation use the same triangles. The graph retains a node
 * for every walkable vertical layer instead of flattening the warehouse roofs.
 */
export function addTrianglePhysics(o, navHeight = 1.5, splitClimb = false) {
  const tris = [], bins = new Map(), movingGroups = [], CELL = 2, EPS = 0.002;
  const counters = { rays: 0, rayTriangles: 0, movements: 0, substeps: 0, navSearches: 0, navExpanded: 0, navCacheHits: 0, navDisconnected: 0, navDynamicGroups: 0, navDynamicGroupsRejected: 0 };
  const clock = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  const pathCache = new Map(), dangerFields = new Map(), passages = new Map(), passageProbes = new Map();
  let geometryRevision = 0, lastSearchStatus = 'idle';
  function invalidateNavigation() {
    geometryRevision++;
    pathCache.clear();
    dangerFields.clear();
    passages.clear();
    passageProbes.clear();
  }
  const navTiming = { rasterMs: 0, prewarmMs: 0, edges: 0, components: 0, totalMs: 0 };
  const key = (x, z) => x + ',' + z;
  const vec = (x, y, z) => new W(x, y, z);
  const boxes = () => o.boxes || [];
  let stamp = 0, marks = [], navNodes = [], navCells = [], navGrid = null;
  function addBin(x, z, id) {
    const k = key(x, z); let ids = bins.get(k);
    if (!ids) bins.set(k, ids = []);
    ids.push(id);
  }
  function rectangle(minx, maxx, minz, maxz) {
    const out = [], token = ++stamp;
    for (let z = Math.floor(minz / CELL); z <= Math.floor(maxz / CELL); z++)
      for (let x = Math.floor(minx / CELL); x <= Math.floor(maxx / CELL); x++) {
        const ids = bins.get(key(x, z)); if (!ids) continue;
        for (const id of ids) if (marks[id] !== token) { marks[id] = token; out.push(id); }
      }
    return out;
  }
  function local(x, z, r = 0) { return rectangle(x-r, x+r, z-r, z+r); }
  let hasSlopeSweeps=false;
  o.addTriangles = function (pos, idx, surface = 'concrete', {noNav=false,sweepSlopes=false} = {}) {
    if(sweepSlopes)hasSlopeSweeps=true;
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k]*3, b = idx[k+1]*3, c = idx[k+2]*3;
      const T = { ax:pos[a], ay:pos[a+1], az:pos[a+2], bx:pos[b], by:pos[b+1], bz:pos[b+2], cx:pos[c], cy:pos[c+1], cz:pos[c+2], surface };
      if(noNav)T.noNav=true;
      const ux=T.bx-T.ax, uy=T.by-T.ay, uz=T.bz-T.az, vx=T.cx-T.ax, vy=T.cy-T.ay, vz=T.cz-T.az;
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, len=Math.hypot(nx,ny,nz);
      if (len < 1e-9) continue;
      if(sweepSlopes&&ny/len>=.65&&ny/len<.999)T.sweepSlopes=true;
      Object.assign(T, {nx:nx/len, ny:ny/len, nz:nz/len,
        minx:Math.min(T.ax,T.bx,T.cx), maxx:Math.max(T.ax,T.bx,T.cx),
        miny:Math.min(T.ay,T.by,T.cy), maxy:Math.max(T.ay,T.by,T.cy),
        minz:Math.min(T.az,T.bz,T.cz), maxz:Math.max(T.az,T.bz,T.cz)});
      const id=tris.length; tris.push(T);
      for(let z=Math.floor(T.minz/CELL);z<=Math.floor(T.maxz/CELL);z++)
        for(let x=Math.floor(T.minx/CELL);x<=Math.floor(T.maxx/CELL);x++) addBin(x,z,id);
    }
    return tris.length;
  };
  // Moving brushes share the exact same triangle solver as static walls.
  // Their native graph portals stay open for planning; actual player/bullet
  // collision follows their current translation, without filling hollow lifts.
  o.addMovingTriangles = function(pos,idx,surface='metal') {
    const first=tris.length;o.addTriangles(pos,idx,surface);
    const ids=Array.from({length:tris.length-first},(_,n)=>first+n);
    const original=ids.map(id=>{tris[id].noNav=true;return {...tris[id]};});
    const group={ids,original,offset:[0,0,0],enabled:true,transformKey:null};
    for(const id of ids)tris[id].movingGroup=group;
    refreshMovingBounds(group);
    movingGroups.push(group);
    return group;
  };
  function unbinTriangle(id,t){
    for(let z=Math.floor(t.minz/CELL);z<=Math.floor(t.maxz/CELL);z++)for(let x=Math.floor(t.minx/CELL);x<=Math.floor(t.maxx/CELL);x++){
      const name=key(x,z),bucket=bins.get(name),at=bucket?.indexOf(id);if(at>=0){bucket.splice(at,1);if(!bucket.length)bins.delete(name);}
    }
  }
  function binTriangle(id,t){
    for(let z=Math.floor(t.minz/CELL);z<=Math.floor(t.maxz/CELL);z++)for(let x=Math.floor(t.minx/CELL);x<=Math.floor(t.maxx/CELL);x++)addBin(x,z,id);
  }
  function refreshMovingBounds(group){
    const bounds={minx:Infinity,miny:Infinity,minz:Infinity,maxx:-Infinity,maxy:-Infinity,maxz:-Infinity};
    for(const id of group.ids)for(const axis of 'xyz'){
      bounds['min'+axis]=Math.min(bounds['min'+axis],tris[id]['min'+axis]);
      bounds['max'+axis]=Math.max(bounds['max'+axis],tris[id]['max'+axis]);
    }
    group.bounds=bounds;
  }
  // Apply an absolute rigid transform to source-space triangles. Rotation,
  // bullets, capsule contacts and support all share the same rebucketed data.
  o.transformTriangles=function(group,{pivot=[0,0,0],axis=[0,1,0],angle=0,offset=[0,0,0]}={}){
    if(![...pivot,...axis,angle,...offset].every(Number.isFinite))throw new Error('Nonfinite brush transform');
    const len=Math.hypot(...axis);if(len<1e-9)throw new Error('Brush rotation requires a nonzero axis');
    const signature=[...pivot,...axis,angle,...offset].join(',');if(group.transformKey===signature)return;
    const [x,y,z]=axis.map(n=>n/len),c=Math.cos(angle),s=Math.sin(angle),q=1-c;
    const rotate=(a,b,d)=>[(c+x*x*q)*a+(x*y*q-z*s)*b+(x*z*q+y*s)*d,(y*x*q+z*s)*a+(c+y*y*q)*b+(y*z*q-x*s)*d,(z*x*q-y*s)*a+(z*y*q+x*s)*b+(c+z*z*q)*d];
    for(let k=0;k<group.ids.length;k++){
      const id=group.ids[k],t=tris[id],base=group.original[k];if(group.enabled)unbinTriangle(id,t);
      for(const prefix of ['a','b','c']){
        const v=rotate(base[prefix+'x']-pivot[0],base[prefix+'y']-pivot[1],base[prefix+'z']-pivot[2]);
        for(let a=0;a<3;a++)t[prefix+'xyz'[a]]=v[a]+pivot[a]+offset[a];
      }
      const normal=rotate(base.nx,base.ny,base.nz);[t.nx,t.ny,t.nz]=normal;
      for(const a of 'xyz'){t['min'+a]=Math.min(t['a'+a],t['b'+a],t['c'+a]);t['max'+a]=Math.max(t['a'+a],t['b'+a],t['c'+a]);}
      if(group.enabled)binTriangle(id,t);
    }
    group.offset=offset.slice();group.transformKey=signature;
    refreshMovingBounds(group);
    if(group.navBlocking)invalidateNavigation();
  };
  o.setTrianglesEnabled=function(group,enabled){
    enabled=!!enabled;if(group.enabled===enabled)return;
    for(const id of group.ids){if(enabled)binTriangle(id,tris[id]);else unbinTriangle(id,tris[id]);}
    group.enabled=enabled;
    if(group.navBlocking)invalidateNavigation();
  };
  // Closed automatic doors remain candidate portals. Once open, their leaves
  // may occupy the adjacent room: opt those exact triangles into replanning.
  o.setTriangleNavigation=function(group,blocking){
    blocking=!!blocking;if(!!group.navBlocking===blocking)return;
    group.navBlocking=blocking;invalidateNavigation();
  };
  o.translateTriangles = function(group,offset) {
    if(group.transformKey!==null){o.transformTriangles(group,{offset});return;}
    if(offset.every((v,n)=>v===group.offset[n]))return;
    for(let k=0;k<group.ids.length;k++){
      const id=group.ids[k],t=tris[id],base=group.original[k];
      if(group.enabled)unbinTriangle(id,t);
      for(const prefix of ['a','b','c']){t[prefix+'x']=base[prefix+'x']+offset[0];t[prefix+'y']=base[prefix+'y']+offset[1];t[prefix+'z']=base[prefix+'z']+offset[2];}
      for(const edge of ['min','max']){t[edge+'x']=base[edge+'x']+offset[0];t[edge+'y']=base[edge+'y']+offset[1];t[edge+'z']=base[edge+'z']+offset[2];}
      if(group.enabled)binTriangle(id,t);
    }
    group.offset=offset.slice();
    refreshMovingBounds(group);
    if(group.navBlocking)invalidateNavigation();
  };
  o.movingGroundHeight = function(group,x,z,ceiling=50) {
    if(!group.enabled)return -Infinity;
    let y=-Infinity;for(const id of group.ids){const t=tris[id];if(t.ny<.65)continue;const h=heightOn(t,x,z);if(h!==null&&h<=ceiling+EPS)y=Math.max(y,h);}return y;
  };
  o.ladders = [];
  o.addLadder = (min,max) => { const L={min:asVector3(min),max:asVector3(max)};o.ladders.push(L);return L; };

  // Amanatides-Woo traversal visits only grid cells crossed by the ray.
  function rayCandidates(origin, dir, limit) {
    let x=Math.floor(origin.x/CELL), z=Math.floor(origin.z/CELL);
    const sx=Math.sign(dir.x), sz=Math.sign(dir.z), dx=sx?CELL/Math.abs(dir.x):Infinity, dz=sz?CELL/Math.abs(dir.z):Infinity;
    let tx=sx?((x+(sx>0?1:0))*CELL-origin.x)/dir.x:Infinity;
    let tz=sz?((z+(sz>0?1:0))*CELL-origin.z)/dir.z:Infinity;
    const out=[], token=++stamp;
    for(let steps=0;steps<2048;steps++) {
      const ids=bins.get(key(x,z));
      if(ids) for(const id of ids) if(marks[id]!==token){marks[id]=token;out.push(id);}
      if(Math.min(tx,tz)>limit || (!sx&&!sz)) break;
      if(tx<tz){x+=sx;tx+=dx;}else{z+=sz;tz+=dz;}
    }
    return out;
  }
  function rayTriangles(origin, dir, limit, ids, checkingExit) {
    let best=limit, hit=null;
    for(const id of ids) {
      const T=tris[id];
      const ux=T.bx-T.ax,uy=T.by-T.ay,uz=T.bz-T.az,vx=T.cx-T.ax,vy=T.cy-T.ay,vz=T.cz-T.az;
      const px=dir.y*vz-dir.z*vy,py=dir.z*vx-dir.x*vz,pz=dir.x*vy-dir.y*vx, det=ux*px+uy*py+uz*pz;
      if(Math.abs(det)<1e-9)continue;
      const inv=1/det,ax=origin.x-T.ax,ay=origin.y-T.ay,az=origin.z-T.az;
      const u=(ax*px+ay*py+az*pz)*inv;if(u < -1e-7 || u > 1+1e-7)continue;
      const qx=ay*uz-az*uy,qy=az*ux-ax*uz,qz=ax*uy-ay*ux;
      const v=(dir.x*qx+dir.y*qy+dir.z*qz)*inv;if(v < -1e-7 || u+v > 1+1e-7)continue;
      const d=(vx*qx+vy*qy+vz*qz)*inv;
      if (d<=1e-5 || d>=limit) continue;
      // Two solids can share a face. A simultaneous entry into the next
      // solid blocks a bullet exit, even if rounding puts it a fraction
      // of a nanometre farther away in a different JS runtime.
      if (checkingExit && hit && Math.abs(d-best)<1e-9) {
        if (det>0) hit=T;
        best=Math.min(best,d);
      } else if (d<best) {best=d;hit=T;}
    }
    return hit?{dist:best,point:vec(origin.x+dir.x*best,origin.y+dir.y*best,origin.z+dir.z*best),normal:vec(hit.nx,hit.ny,hit.nz),surface:hit.surface,box:null,tri:hit}:null;
  }
  const originalRay=o.raycast.bind(o), originalGround=o.groundHeight.bind(o);
  o.raycast=function(origin,dir,maxd=500,checkingExit=false){
    const old=originalRay(origin,dir,maxd),cap=old?old.dist:maxd,ids=rayCandidates(origin,dir,cap);
    counters.rays++;counters.rayTriangles+=ids.length;
    const hit=rayTriangles(origin,dir,cap,ids,checkingExit);return hit||old;
  };
  function heightOn(T,x,z) {
    if(x<T.minx-EPS||x>T.maxx+EPS||z<T.minz-EPS||z>T.maxz+EPS||Math.abs(T.ny)<1e-7)return null;
    const ax=T.bx-T.ax,az=T.bz-T.az,bx=T.cx-T.ax,bz=T.cz-T.az,px=x-T.ax,pz=z-T.az,det=ax*bz-az*bx;
    if(Math.abs(det)<1e-10)return null;
    const u=(px*bz-pz*bx)/det,v=(ax*pz-az*px)/det;
    if(u< -1e-6||v< -1e-6||u+v>1+1e-6)return null;
    return T.ay-((x-T.ax)*T.nx+(z-T.az)*T.nz)/T.ny;
  }
  function floorAt(x,z,ceiling,ids,realOnly=false,candidates) {
    let y=realOnly?-Infinity:originalGround(x,z,ceiling,candidates),surface='concrete';
    for(const id of ids||local(x,z)) {
      const T=tris[id];if((realOnly&&T.noNav)||T.ny<0.65||T.miny>ceiling+EPS)continue;
      const h=heightOn(T,x,z);if(h!==null&&h<=ceiling+EPS&&h>y){y=h;surface=T.surface;}
    }
    if(realOnly)for(const b of boxes())if(!b.bulletOnly&&!b.noNav&&x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z&&b.max.y<=ceiling+EPS&&b.max.y>y){y=b.max.y;surface=b.surface;}
    return {y,surface};
  }
  function ceilingAt(x,z,minimum,ids,ignoreNoNav=false,candidates=boxes()) {
    let y=Infinity;
    for(const id of ids||local(x,z)){
      const T=tris[id];if((ignoreNoNav&&T.noNav)||T.ny>-.65||T.maxy<minimum-EPS)continue;
      const h=heightOn(T,x,z);if(h!==null&&h>=minimum-EPS&&h<y)y=h;
    }
    for(const b of candidates)if(!b.bulletOnly&&!(ignoreNoNav&&b.noNav)&&x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z&&b.min.y>=minimum-EPS&&b.min.y<y)y=b.min.y;
    return y;
  }
  o.groundHeight=(x,z,ceiling=50)=>floorAt(x,z,ceiling).y;
  o.groundHeightTriOnly=(x,z,ceiling=50)=>{
    let y=-Infinity;for(const id of local(x,z)){const T=tris[id];if(T.ny<.65)continue;const h=heightOn(T,x,z);if(h!==null&&h<=ceiling+EPS&&h>y)y=h;}
    return Number.isFinite(y)?y:null;
  };
  // Triangle/vertical-slice intersection. Unlike the draft, triangle edges and
  // corners collide too; projection outside a triangle is not discarded.
  function slice(T,y) {
    const pts=[],p=[[T.ax,T.ay,T.az],[T.bx,T.by,T.bz],[T.cx,T.cy,T.cz]];
    for(let k=0;k<3;k++){
      const a=p[k],b=p[(k+1)%3];
      if(Math.abs(a[1]-y)<1e-7)pts.push([a[0],a[2]]);
      if((a[1]<y&&b[1]>y)||(a[1]>y&&b[1]<y)){const t=(y-a[1])/(b[1]-a[1]);pts.push([a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t]);}
    }
    if(!pts.length)return null;
    let a=pts[0],b=a,d=0;for(const p of pts){const q=(p[0]-a[0])**2+(p[1]-a[1])**2;if(q>d){d=q;b=p;}}
    return [a,b];
  }
  // Cross-section of the current collision world for the heading-up HUD.
  o.radarWalls = function(height, moving, path) {
    function add(t) {
      if (Math.abs(t.ny) > .65 || height < t.miny || height > t.maxy) return;
      const segment = slice(t, height);
      if (!segment) return;
      path.moveTo(...segment[0]);
      path.lineTo(...segment[1]);
    }
    if (moving) {
      for (const group of movingGroups) if (group.enabled) for (const id of group.ids) add(tris[id]);
      for (const box of boxes()) {
        const {min, max} = box;
        if (!box.bulletOnly && min.y < height && height < max.y)
          path.rect(min.x, min.z, max.x - min.x, max.z - min.z);
      }
    } else {
      for (const tri of tris) if (!tri.movingGroup) add(tri);
    }
  };
  function wallContact(T,x,y,z,r,h) {
    if(Math.abs(T.ny)>.65||T.maxy<=y+EPS||T.miny>=y+h-EPS||x<T.minx-r||x>T.maxx+r||z<T.minz-r||z>T.maxz+r)return null;
    const lo=Math.max(y+.015,T.miny),hi=Math.min(y+h-.015,T.maxy);
    if(hi<lo)return null;
    const heights=[lo,hi,(lo+hi)*.5];
    for(const v of [T.ay,T.by,T.cy])if(v>lo&&v<hi)heights.push(v);
    let best=null;
    for(const sy of heights){
      const seg=slice(T,sy);if(!seg)continue;const [a,b]=seg,dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
      const t=len?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/len)):0;
      let nx=x-a[0]-dx*t,nz=z-a[1]-dz*t,d=Math.hypot(nx,nz);if(d>=r)continue;
      if(d>1e-7){nx/=d;nz/=d;}else{const l=Math.hypot(T.nx,T.nz);nx=T.nx/l;nz=T.nz/l;}
      if(!best||d<best.d)best={nx,nz,d,push:r-d+EPS};
    }
    return best;
  }
  function blockedAt(x,y,z,r,h,ids,ignoreNoNav=false) {
    for(const id of ids||local(x,z,r))if(!(ignoreNoNav&&tris[id].noNav)&&wallContact(tris[id],x,y,z,r,h))return true;
    for(const b of boxes()){
      if(b.bulletOnly||(ignoreNoNav&&b.noNav)||b.max.y<=y+EPS||b.min.y>=y+h-EPS)continue;
      const dx=x-Math.max(b.min.x,Math.min(b.max.x,x)),dz=z-Math.max(b.min.z,Math.min(b.max.z,z));
      if(dx*dx+dz*dz<r*r)return true;
    }
    return false;
  }
  // Support probes must reach diagonal curbs and stair risers before the
  // cylinder's wall contact stops its acceleration. Flat floors retain five
  // probes; slopes use a cached ring, and nearby climbable risers add probes
  // along their exact horizontal normals (a finite ring can still miss a lip).
  const radialSupport=new Map();
  function slopeFootprint(rad){
    let samples=radialSupport.get(rad);
    if(!samples){samples=[[0,0],...Array.from({length:16},(_,n)=>[Math.cos(n*Math.PI/8)*rad,Math.sin(n*Math.PI/8)*rad])];radialSupport.set(rad,samples);}
    return samples;
  }
  // All support probes in this substep share the swept footprint. Only
  // reject boxes outside its XZ bounds. The exact point and height tests
  // still run in their original order, including doors and movable boxes.
  function supportBoxes(oldX,oldZ,x,z,r) {
    const all=boxes();
    if(all.length<8)return all;
    const near=[], x0=Math.min(oldX,x)-r,x1=Math.max(oldX,x)+r;
    const z0=Math.min(oldZ,z)-r,z1=Math.max(oldZ,z)+r;
    for (const b of all) {
      if(b.max.x<x0||b.min.x>x1||b.max.z<z0||b.min.z>z1)continue;
      near.push(b);
    }
    return near;
  }
  o.moveCapsule=function(pos,vel,dt,rad=.32,height=1.8,stepUp=true,stepOverLip=false){
    counters.movements++;
    const out={onGround:false,hitWall:false,hitCeil:false,surface:'concrete'};
    if(!(dt>0))return out;
    // Include vertical travel: falling and jumping must not tunnel through slabs.
    const count=Math.min(256,Math.max(1,Math.ceil(Math.hypot(vel.x,vel.y,vel.z)*dt/Math.max(.04,rad*.4))));
    const tick=dt/count, baseSamples=[[0,0],[rad,0],[-rad,0],[0,rad],[0,-rad]];
    substeps: for(let sub=0;sub<count;sub++){
      counters.substeps++;
      const oldY=pos.y,oldX=pos.x,oldZ=pos.z,wasRising=vel.y>0;
      const supportIds=local(oldX+vel.x*tick,oldZ+vel.z*tick,rad+.03);
      const onSlope=supportIds.some(id=>{const t=tris[id];return t.ny>.65&&t.ny<.999&&t.miny<=oldY+STEP&&t.maxy>=oldY-STEP;});
      let samples=onSlope?slopeFootprint(rad):baseSamples;
      let stepSamples;
      for(const id of supportIds){const t=tris[id];if(Math.abs(t.ny)>=.65||t.maxy<=oldY+EPS||t.maxy>oldY+STEP+EPS||t.miny>oldY+.025)continue;
        const m=Math.hypot(t.nx,t.nz),dx=t.nx/m*rad,dz=t.nz/m*rad;
        stepSamples??=[];
        if(stepSamples.some(s=>Math.abs(s[0]-dx)<.0001&&Math.abs(s[1]-dz)<.0001))continue;
        stepSamples.push([dx,dz],[-dx,-dz]);
      }
      if(stepSamples)samples=samples.concat(stepSamples);
      const near=supportBoxes(oldX,oldZ,oldX+vel.x*tick,oldZ+vel.z*tick,rad+EPS);
      let support=-Infinity;
      for(const [dx,dz] of samples) support=Math.max(support,floorAt(oldX+dx,oldZ+dz,oldY+.025,undefined,false,near).y);
      const grounded=!wasRising&&oldY-support<.06;
      pos.x+=vel.x*tick;pos.z+=vel.z*tick;
      let ids=local(pos.x,pos.z,rad+.02);
      // A horizontal ceiling edge also blocks entry when the body cannot fit;
      // it need not have a separate vertical trim triangle at the opening.
      let entryCeil=Infinity;for(const [dx,dz] of samples)entryCeil=Math.min(entryCeil,ceilingAt(pos.x+dx,pos.z+dz,oldY+.025,ids,false,near));
      if(entryCeil<oldY+height-EPS&&ceilingAt(oldX,oldZ,oldY+.025)-oldY>=height-EPS){
        // A thin board protruding from a low ledge has a downward face in
        // front of its riser. Validate the top under each overlapping probe
        // before the ceiling check discards an otherwise walkable graph edge.
        let canStep=stepOverLip&&grounded&&stepUp&&entryCeil<=oldY+STEP+EPS;
        let top=oldY;
        if(canStep)for(const [dx,dz] of samples){
          const x=pos.x+dx,z=pos.z+dz,underside=ceilingAt(x,z,oldY+.025,ids);
          if(underside>=oldY+height-EPS)continue;
          const floor=floorAt(x,z,oldY+STEP,ids).y;
          if(floor<=oldY+EPS||floor<underside-EPS){canStep=false;break;}
          top=Math.max(top,floor);
        }
        if(canStep)canStep=!blockedAt(pos.x,top,pos.z,rad,height,ids)&&samples.every(([dx,dz])=>
          ceilingAt(pos.x+dx,pos.z+dz,top+.025,ids)>=top+height+EPS);
        if(!canStep){pos.x=oldX;pos.z=oldZ;vel.x=vel.z=0;out.hitWall=true;ids=local(pos.x,pos.z,rad+.02);}
      }
      const lift=grounded&&stepUp?STEP:EPS;
      let floor=-Infinity,surface='concrete';
      for(const [dx,dz] of samples){const f=floorAt(pos.x+dx,pos.z+dz,oldY+lift,ids,false,near);if(f.y>floor){floor=f.y;surface=f.surface;}}
      let ceil=Infinity;for(const [dx,dz] of samples)ceil=Math.min(ceil,ceilingAt(pos.x+dx,pos.z+dz,oldY+height-.02,ids,false,near));
      // Step only from support and with enough headroom. No mid-air floor snap.
      if(grounded&&stepUp&&floor>oldY+EPS&&floor<=oldY+STEP+EPS&&floor+height<ceil-EPS)pos.y=floor;
      const beforeX=pos.x,beforeZ=pos.z;
      for(let pass=0;pass<4;pass++){
        let moved=false;
        for(const id of ids){const c=wallContact(tris[id],pos.x,pos.y,pos.z,rad,height);if(!c)continue;pos.x+=c.nx*c.push;pos.z+=c.nz*c.push;const vn=vel.x*c.nx+vel.z*c.nz;if(vn<0){vel.x-=c.nx*vn;vel.z-=c.nz*vn;}out.hitWall=moved=true;}
        for(const b of boxes()){
          if(b.bulletOnly||b.max.y<=pos.y+EPS||b.min.y>=pos.y+height-EPS)continue;
          const cx=Math.max(b.min.x,Math.min(b.max.x,pos.x)),cz=Math.max(b.min.z,Math.min(b.max.z,pos.z));
          let nx=pos.x-cx,nz=pos.z-cz,d=Math.hypot(nx,nz);if(d>=rad)continue;
          if(d>1e-7){nx/=d;nz/=d;pos.x+=nx*(rad-d+EPS);pos.z+=nz*(rad-d+EPS);}else{
            const sides=[pos.x-b.min.x,b.max.x-pos.x,pos.z-b.min.z,b.max.z-pos.z],m=Math.min(...sides),k=sides.indexOf(m);nx=k===0?-1:k===1?1:0;nz=k===2?-1:k===3?1:0;pos.x+=nx*(m+rad+EPS);pos.z+=nz*(m+rad+EPS);
          }
          const vn=vel.x*nx+vel.z*nz;if(vn<0){vel.x-=nx*vn;vel.z-=nz*vn;}out.hitWall=moved=true;
        }
        if(!moved)break;
      }
      // Wall responses can push the body outside the projected footprint.
      const shifted=beforeX!==pos.x||beforeZ!==pos.z;
      const finalBoxes=shifted?boxes():near;
      const after=shifted?local(pos.x,pos.z,rad+.02):ids;floor=-Infinity;ceil=Infinity;
      for(const [dx,dz] of samples){const f=floorAt(pos.x+dx,pos.z+dz,Math.max(oldY,pos.y)+(grounded&&stepUp?STEP:EPS),after,false,finalBoxes);if(f.y>floor){floor=f.y;surface=f.surface;}ceil=Math.min(ceil,ceilingAt(pos.x+dx,pos.z+dz,oldY+height-.025,after,false,finalBoxes));}
      const next=pos.y+vel.y*tick;
      // On a steep ascent the deck can rise faster than jumping feet.
      // Sweep the centre of the feet against the actual inclined plane,
      // even before the apex. Never catch a player coming from underneath.
      if(hasSlopeSweeps&&onSlope&&!grounded)for(const id of after){
        const t=tris[id];
        if(!t.sweepSlopes)continue;
        const y=heightOn(t,pos.x,pos.z);
        if(y===null||next>y||y+height>ceil)continue;
        const rise=-((pos.x-oldX)*t.nx+(pos.z-oldZ)*t.nz)/t.ny;
        if(rise<=0||oldY<y-rise-EPS)continue;
        pos.y=y;vel.y=0;out.onGround=true;out.surface=t.surface;
        continue substeps;
      }
      if(wasRising&&next+height>=ceil){pos.y=ceil-height-EPS;vel.y=0;out.hitCeil=true;out.onGround=false;}
      else if(!wasRising&&(next<=floor+EPS||(grounded&&stepUp&&next-floor<.1))){pos.y=floor;vel.y=0;out.onGround=true;out.surface=surface;}
      else {pos.y=next;out.onGround=false;}
    }
    return out;
  };

  const originalBuild=o.build.bind(o),originalGrid=o.nav._grid.bind(o.nav);
  const NAV_RADIUS=.32,NAV_HEIGHT=navHeight;
  const frontier=createFrontier();
  let costs, prev, travel, distances;
  function dynamicSegment(a,b){
    if (!movingGroups.length) return true;
    // Most graph edges are nowhere near an open door. Reject only groups
    // outside the swept navigation capsule, then retain the exact sampled
    // triangle test. Bounds follow every absolute rotation/translation, even
    // while a brush is disabled; they never replace collision geometry.
    const pad=NAV_RADIUS+EPS,minx=Math.min(a.x,b.x)-pad,maxx=Math.max(a.x,b.x)+pad;
    const minz=Math.min(a.z,b.z)-pad,maxz=Math.max(a.z,b.z)+pad;
    const miny=Math.min(a.y,b.y)+.03-EPS,maxy=Math.max(a.y,b.y)+NAV_HEIGHT-.03+EPS;
    const active=[];
    for(const group of movingGroups){
      if(!group.enabled||!group.navBlocking)continue;counters.navDynamicGroups++;
      const box=group.bounds;
      if(box.maxx<minx||box.minx>maxx||box.maxz<minz||box.minz>maxz||box.maxy<miny||box.miny>maxy){counters.navDynamicGroupsRejected++;continue;}
      active.push(group);
    }
    if(!active.length)return true;
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.16));
    for(let k=0;k<=steps;k++){
      const t=k/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
      for(const group of active)for(const id of group.ids)if(wallContact(tris[id],x,y+.03,z,NAV_RADIUS,NAV_HEIGHT-.06))return false;
    }
    return true;
  }
  function cellIndex(x,z){if(!navGrid)return -1;const a=Math.floor((x-navGrid.minX)/navGrid.cell),b=Math.floor((z-navGrid.minZ)/navGrid.cell);return a<0||b<0||a>=navGrid.w||b>=navGrid.h?-1:b*navGrid.w+a;}
  function nearest(x,y,z,range=2){
    const cell=cellIndex(x,z);if(cell<0)return null;
    let best=null,score=Infinity;const cx=cell%navGrid.w,cz=Math.floor(cell/navGrid.w),r=Math.ceil(range/navGrid.cell);
    for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
      const xx=cx+dx,zz=cz+dz;if(xx<0||zz<0||xx>=navGrid.w||zz>=navGrid.h)continue;
      for(const id of navCells[zz*navGrid.w+xx]||[]){const n=navNodes[id],dy=Math.abs(n.y-y);if(dy>1.3||!dynamicSegment(n,n))continue;const s=(n.x-x)**2+(n.z-z)**2+dy*dy*4;if(s<score){score=s;best=n;}}
    }return best;
  }
  function walkSegment(a,b){
    const d=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(d/.22));let prev=a.y;
    for(let k=1;k<=steps;k++){
      const t=k/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,ids=local(x,z,NAV_RADIUS);
      const f=floorAt(x,z,prev+STEP+.015,ids,true).y;
      if(!Number.isFinite(f)||f<prev-.5||Math.abs(f-(a.y+(b.y-a.y)*t))>1||ceilingAt(x,z,f+.05,ids,true)-f<NAV_HEIGHT||blockedAt(x,f+STEP+.01,z,NAV_RADIUS,NAV_HEIGHT-STEP-.02,ids,true))return false;
      prev=f;
    }return Math.abs(prev-b.y)<.15;
  }
  // An authored drop joins two physically supported points. Upward movement
  // and all ordinary horizontal edges still use the continuous walk test.
  const navDrops = [];
  o.addNavDrop = (takeoff,landing) => {
    if (![...takeoff,...landing].every(Number.isFinite) || landing[1] >= takeoff[1]-STEP)
      throw new Error('Navigation drop requires a lower landing');
    navDrops.push({takeoff:[...takeoff],landing:[...landing]});
  };
  function neighbours(n){
    if(n.edges)return n.edges;const out=[],cx=n.cell%navGrid.w,cz=Math.floor(n.cell/navGrid.w);
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dz)continue;const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=navGrid.w||z>=navGrid.h)continue;
      for(const id of navCells[z*navGrid.w+x]||[]){const q=navNodes[id];if(Math.abs(q.y-n.y)>navGrid.cell*1.25+.1)continue;if(walkSegment(n,q))out.push(id);}
    }n.edges=out;return out;
  }
  o.build=function(){
    const started=clock();invalidateNavigation();
    originalBuild();const g=originalGrid();navGrid=g;navCells=Array.from({length:g.w*g.h},()=>[]);navNodes=[];
    g.blocked.fill(1);
    for(let cz=1;cz<g.h-1;cz++)for(let cx=1;cx<g.w-1;cx++){
      const cell=cz*g.w+cx,x=g.minX+(cx+.5)*g.cell,z=g.minZ+(cz+.5)*g.cell,ids=local(x,z,NAV_RADIUS),heights=[];
      for(const id of ids){const T=tris[id];if(T.noNav||T.ny<.65)continue;const h=heightOn(T,x,z);if(h!==null&&!heights.some(y=>Math.abs(y-h)<.025))heights.push(h);}
      for(const b of boxes())if(!b.bulletOnly&&!b.noNav&&x>b.min.x&&x<b.max.x&&z>b.min.z&&z<b.max.z&&!heights.some(y=>Math.abs(y-b.max.y)<.025))heights.push(b.max.y);
      for(const y of heights){
        if(ceilingAt(x,z,y+.025,ids,true)-y<NAV_HEIGHT||blockedAt(x,y+STEP+.01,z,NAV_RADIUS,NAV_HEIGHT-STEP-.02,ids,true))continue;
        const n={id:navNodes.length,cell,x,y,z,column:cx,row:cz*g.w,firstEdge:0,edges:null,component:-1};navNodes.push(n);navCells[cell].push(n.id);g.blocked[cell]=0;
      }
    }
    for (const {takeoff,landing} of navDrops) {
      const endpoint = p => {
        const n=nearest(...p,g.cell);
        if (!n || Math.abs(n.y-p[1])>.12 || Math.hypot(n.x-p[0],n.z-p[2])>g.cell)
          throw new Error('Navigation drop has no supported node at '+p.join(','));
        return n;
      };
      const from=endpoint(takeoff),to=endpoint(landing);
      (from.dropDestinations ??= new Set()).add(to.id);
      if (!neighbours(from).includes(to.id)) from.edges.push(to.id);
    }
    navTiming.rasterMs=clock()-started;
    // Warm geometric edge checks while the loading screen is still visible.
    // Weak components provide a safe rejection test even if a future ledge
    // produces a one-way edge: different components can never have a route.
    const parent=Int32Array.from({length:navNodes.length},(_,k)=>k);
    const root=id=>{while(parent[id]!==id){parent[id]=parent[parent[id]];id=parent[id];}return id;};
    let edgeCount=0;
    for(const n of navNodes)for(const id of neighbours(n)){
      edgeCount++;const a=root(n.id),b=root(id);if(a!==b)parent[b]=a;
    }
    const labels=new Map();
    for(const n of navNodes){const id=root(n.id);if(!labels.has(id))labels.set(id,labels.size);n.component=labels.get(id);}
    // Geometry is immutable until the next build. Moving obstructions and
    // each bot's tactical costs are still checked on every expansion.
    costs=new Float64Array(navNodes.length);
    prev=new Int32Array(navNodes.length);
    distances=gridDistances(g);
    travel=new Float64Array(edgeCount);
    let edge=0;
    for(const n of navNodes){
      n.firstEdge=edge;
      for(const id of n.edges){
        const q=navNodes[id];
        const length=Math.hypot(q.x-n.x,q.z-n.z);
        travel[edge++]=splitClimb ? length : length+Math.abs(q.y-n.y)*.5;
      }
    }
    navTiming.edges=edgeCount;navTiming.components=labels.size;
    navTiming.totalMs=clock()-started;navTiming.prewarmMs=navTiming.totalMs-navTiming.rasterMs;
  };
  const ensure=()=>{if(!navGrid)o.build();};
  function materializePath(ids,from,start){
    if(ids===null)return null;
    let previous=start;
    const points=ids.map(id=>{
      const n=navNodes[id],p=vec(n.x,n.y,n.z);
      if (previous.dropDestinations?.has(id)) p.dropLanding=true;
      previous=n;
      return p;
    });
    // A caller may stand away from the snapped graph node (for example after
    // sliding against a corner). Do not skip the connector and send it through
    // that corner toward the next node. Recheck per call, including cache hits:
    // the cached graph route is shared by different positions in the same cell.
    if(points[0]?.dropLanding || points.length&&Math.hypot(from.x-start.x,from.z-start.z)>.05&&(!walkSegment(from,points[0])||!dynamicSegment(from,points[0]))&&walkSegment(from,start)&&dynamicSegment(from,start))points.unshift(vec(start.x,start.y,start.z));
    return points;
  }
  // Costs are stamped onto nearby nodes on the same floor before A* starts.
  // Share only across identical observations. Recycling the oldest table
  // avoids a hash lookup per edge and a new large allocation per contact.
  function dangerField(options) {
    const knowledge=options?.knowledge;
    if(options?.profile!=='safe'||!knowledge?.contacts?.length)return null;
    const contacts=knowledge.contacts.filter(c=>c?.position&&Number.isFinite(c.position.x)&&
      Number.isFinite(c.position.y)&&Number.isFinite(c.position.z)).slice(0,8).map(c=>({
        position:{x:Math.round(c.position.x*2)/2,y:Math.round(c.position.y*2)/2,z:Math.round(c.position.z*2)/2},
        weight:Math.round(Math.max(0,Math.min(1,c.weight??1))*4)/4
      }));
    if(!contacts.length)return null;
    const signature=JSON.stringify([knowledge.id,knowledge.revision,contacts.map(c=>
      [c.position.x,c.position.y,c.position.z,c.weight??1])]);
    if(dangerFields.has(signature))return dangerFields.get(signature);
    const limit=Math.max(1,Math.min(32,Math.floor(4*1024*1024/(8*navNodes.length))));
    let danger;
    if(dangerFields.size>=limit){
      const oldest=dangerFields.keys().next().value;
      danger=dangerFields.get(oldest).costs;
      dangerFields.delete(oldest);
      danger.fill(0);
    } else danger=new Float64Array(navNodes.length);
    const radius=6,cellRadius=Math.ceil(radius/navGrid.cell);
    for(const contact of contacts) {
      const p=contact.position,cell=cellIndex(p.x,p.z);
      if(cell<0)continue;
      const cx=cell%navGrid.w,cz=Math.floor(cell/navGrid.w);
      for(let z=Math.max(0,cz-cellRadius);z<=Math.min(navGrid.h-1,cz+cellRadius);z++)
        for(let x=Math.max(0,cx-cellRadius);x<=Math.min(navGrid.w-1,cx+cellRadius);x++)
          for(const id of navCells[z*navGrid.w+x]) {
            const n=navNodes[id],d=Math.hypot(n.x-p.x,n.z-p.z);
            if(Math.abs(n.y-p.y)>1.25||d>=radius)continue;
            const weight=Math.max(0,Math.min(1,contact.weight??1))*(1-d/radius)*5;
            danger[id]=Math.max(danger[id]||0,weight);
          }
    }
    const field={signature,costs:danger};
    dangerFields.set(signature,field);
    return field;
  }
  // Local yielding may route around an ally already occupying a graph node.
  // A capsule starting in contact is allowed to step out of the occupied disk.
  function occupiedEdge(a,b,occupant) {
    if(Math.min(a.y,b.y)>occupant.y+1||Math.max(a.y,b.y)<occupant.y-1)return false;
    const dx=b.x-a.x,dz=b.z-a.z,sx=a.x-occupant.x,sz=a.z-occupant.z;
    const start=sx*sx+sz*sz,dot=sx*dx+sz*dz,radius2=.76*.76;
    if(start<radius2&&dot>=0)return false;
    const t=Math.max(0,Math.min(1,-dot/(dx*dx+dz*dz||1)));
    return (sx+t*dx)**2+(sz+t*dz)**2<radius2;
  }
  // A soft price on one part of the original path lets A* discover an
  // alternate passage. A single-entrance room stays entirely traversable.
  function laneCost(node,lane) {
    if(!lane||Math.abs(node.y-lane.y)>1.5)return 0;
    const dx=node.x-lane.x,dz=node.z-lane.z;
    const fraction=(dx*dx+dz*dz)/(lane.radius*lane.radius);
    return fraction<1 ? (1-fraction)*8 : 0;
  }
  o.nav={
    cell:o.nav.cell,
    isWalkable(x,z,y){ensure();const c=cellIndex(x,z);if(c<0)return false;return (navCells[c]||[]).some(id=>y===undefined||Math.abs(navNodes[id].y-y)<.8);},
    passageKey(position){
      ensure();
      const probe=cellIndex(position.x,position.z)+':'+Math.round(position.y*2);
      if(passageProbes.has(probe))return passageProbes.get(probe);
      const start=nearest(position.x,position.y,position.z);
      if(!start)return null;
      if(passages.has(start.id)){const key=passages.get(start.id);passageProbes.set(probe,key);return key;}
      const block=n=>[Math.floor(n.x/4),Math.floor(n.z/4),Math.floor((n.y+.4)/2.5)].join(',');
      const tile=block(start),queue=[start],seen=new Set([start.id]);
      for(let i=0;i<queue.length;i++)for(const id of neighbours(queue[i])){
        const node=navNodes[id];
        if(!seen.has(id)&&block(node)===tile){seen.add(id);queue.push(node);}
      }
      const key=tile+':'+Math.min(...seen);
      for(const id of seen)passages.set(id,key);
      passageProbes.set(probe,key);return key;
    },
    get revision(){return geometryRevision;},
    get lastSearchStatus(){return lastSearchStatus;},
    findPath(from,to,options){
      ensure();lastSearchStatus='unreachable';const start=nearest(from.x,from.y,from.z),goal=nearest(to.x,to.y,to.z);if(!start||!goal)return null;
      if(start.component!==goal.component){counters.navDisconnected++;return null;}
      const field=dangerField(options);
      const avoid=options?.avoid;
      const lane=options?.lanePenalty;
      const cacheKey=[start.id,goal.id,options?.profile||'classic',field?.signature||'',
        avoid?[avoid.x,avoid.y,avoid.z].join(','):'',lane?[lane.x,lane.y,lane.z,lane.radius].join(','):''].join(':');
      if(pathCache.has(cacheKey)){
        const ids=pathCache.get(cacheKey);pathCache.delete(cacheKey);pathCache.set(cacheKey,ids);counters.navCacheHits++;
        lastSearchStatus=ids?'found':'unreachable';
        return materializePath(ids,from,start);
      }
      const remember=ids=>{pathCache.set(cacheKey,ids);if(pathCache.size>128)pathCache.delete(pathCache.keys().next().value);};
      counters.navSearches++;
      const vertical=options?.profile ? .5 : 1;
      const heuristic=n=>(distances
        ? distances[Math.abs(n.row-goal.row)+Math.abs(n.column-goal.column)]
        : Math.hypot(n.x-goal.x,n.z-goal.z))+Math.abs(n.y-goal.y)*vertical;
      // Costs are nonnegative. +Infinity means unseen, -Infinity closed.
      // Only discovered nodes can be backtracked, so prev needs no fill.
      costs.fill(Infinity);
      costs[start.id]=0;
      frontier.reset();
      frontier.push(start.id,heuristic(start));
      const dynamic=movingGroups.length>0, danger=field?.costs;
      let visits=0,settled=false;
      while(frontier.size&&visits<18000){
        visits++;
        const id=frontier.pop(), base=costs[id];
        if(base===-Infinity)continue;
        if(id===goal.id){settled=true;break;}
        costs[id]=-Infinity;
        const n=navNodes[id];
        for(let k=0;k<n.edges.length;k++){
          const next=n.edges[k];
          if(costs[next]===-Infinity)continue;
          const q=navNodes[next];
          if(avoid&&occupiedEdge(n,q,avoid)||dynamic&&!dynamicSegment(n,q))continue;
          const step=travel[n.firstEdge+k];
          // On stepped routes, floating-point grouping determines which
          // equally short branch wins. Preserve the mission's accumulation order.
          const climb=splitClimb ? Math.abs(q.y-n.y)*.5 : 0;
          const cost=!danger&&!lane ? base+step+climb :
            base+(step+climb)*(1+(danger ? danger[next]||0 : 0)+(lane?laneCost(q,lane):0));
          if(cost<costs[next]){costs[next]=cost;prev[next]=id;frontier.push(next,cost+heuristic(q));}
        }
      }
      counters.navExpanded+=visits;
      if(!settled && frontier.size && (!Number.isFinite(costs[goal.id])||options?.profile)){
        lastSearchStatus='budget';return null;
      }
      if(!Number.isFinite(costs[goal.id])){remember(null);return null;}
      lastSearchStatus='found';
      const path=[];for(let id=goal.id;id!==start.id&&id>=0;id=prev[id])path.push(id);path.reverse();
      if(!path.length)path.push(goal.id);remember(path);
      return materializePath(path,from,start);
    },
    randomPoint(from,radius){ensure();const start=nearest(from.x,from.y,from.z);if(!start)return null;for(let k=0;k<30;k++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*radius,n=nearest(from.x+Math.cos(a)*r,from.y,from.z+Math.sin(a)*r,.8);if(n&&n.component===start.component&&Math.abs(n.y-from.y)<.8)return vec(n.x,n.y,n.z);}return vec(start.x,start.y,start.z);},
    clearLine(from,to){ensure();return walkSegment(from,to)&&dynamicSegment(from,to);},
    _grid(){ensure();return {...navGrid,layered:true,nodeCount:navNodes.length};}
  };
  o.canStand=(pos,height=1.8,rad=.32)=>{
    const ids=local(pos.x,pos.z,rad);
    if(blockedAt(pos.x,pos.y+.015,pos.z,rad,height-.03,ids))return false;
    for(const [dx,dz] of [[0,0],[rad,0],[-rad,0],[0,rad],[0,-rad]]) if(ceilingAt(pos.x+dx,pos.z+dz,pos.y+.015,ids)-pos.y<height-.01)return false;
    return true;
  };
  // Head-preserving airborne hull resize, opt-in for map controllers. A duck
  // tucks the feet into the existing standing hull; expanding lowers them only
  // as far as source support permits and never forces the head into a ceiling.
  // No accumulated offset is stored, so landing and reset need no compensation.
  o.resizeCapsule=(pos,fromHeight,toHeight,airborne=false,rad=.32)=>{
    if(!(fromHeight>0&&toHeight>0))return false;
    if(fromHeight===toHeight)return true;
    const next=vec(pos.x,pos.y+(airborne?fromHeight-toHeight:0),pos.z);
    if(airborne&&toHeight>fromHeight){
      let support=-Infinity;
      for(const [dx,dz] of slopeFootprint(rad))support=Math.max(support,floorAt(pos.x+dx,pos.z+dz,pos.y+.025).y);
      next.y=Math.max(next.y,support);
    }
    if(!o.canStand(next,toHeight,rad))return false;
    pos.y=next.y;return true;
  };
  o.matchDebug={
    stats:()=>({...counters,triangles:tris.length,bins:bins.size,navNodes:navNodes.length,navLayers:navCells.filter(a=>a.length>1).length,navTiming:{...navTiming},cachedPaths:pathCache.size}),
    floorsAt:(x,z)=>{const out=[];for(const id of local(x,z)){const T=tris[id];if(T.ny<.65)continue;const y=heightOn(T,x,z);if(y!==null&&!out.some(h=>Math.abs(h-y)<.025))out.push(y);}return out.sort((a,b)=>a-b);},
    capsuleBlocked:(x,y,z,r=.32,h=1.8)=>blockedAt(x,y,z,r,h)||ceilingAt(x,z,y+.01)-y<h,
    navigationReport:(from,targets=[])=>{ensure();const start=nearest(from.x,from.y,from.z),seen=new Set(),queue=start?[start.id]:[];if(start)seen.add(start.id);for(let k=0;k<queue.length;k++)for(const id of neighbours(navNodes[queue[k]]))if(!seen.has(id)){seen.add(id);queue.push(id);}return {reachable:seen.size,targets:targets.map(t=>{const goal=nearest(t.x,t.y,t.z);let best=null,d=Infinity;for(const id of seen){const n=navNodes[id],ds=Math.hypot(n.x-t.x,n.y-t.y,n.z-t.z);if(ds<d){d=ds;best=n;}}return {target:t,reachable:!!goal&&seen.has(goal.id),closest:best?{x:best.x,y:best.y,z:best.z,distance:d}:null};})};},
    nearestNav:(x,y,z)=>{ensure();const n=nearest(x,y,z);return n?{x:n.x,y:n.y,z:n.z,id:n.id,component:n.component}:null;}
  };
  return o;
}

// Preserve the browser adapter signature for existing map loaders.
export function sAP(physics, game, navHeight, splitClimb) {
  return addTrianglePhysics(physics, navHeight, splitClimb);
}
