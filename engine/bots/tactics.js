import { crouchedSight } from '../simulation/hit-volumes.js';

function createMatchBotTactics(G,map,nav) {
  const physics=G.physics,V=G.THREE.Vector3;
  const stats={coverQueries:0,flankQueries:0,pathChecks:0,rayChecks:0,sampleCacheHits:0,watchQueries:0,watchCacheHits:0};
  const samples=new Map(),prepared=new Map(),openings=new Map(),edges=new Map();
  const watchZones=new Map(), approachPaths=new Map(), components=new WeakMap();
  let spawnComponents=null, sampleRevision=-1;
  const vec=p=>new V(p.x,p.y,p.z);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const eye=(p,h=1.2)=>new V(p.x,p.y+h,p.z);
  function visible(a,b,height=1.2){
    stats.rayChecks++; const from=eye(a),to=eye(b,height),d=to.clone().sub(from),length=d.length();
    if(length<.001)return true;
    d.multiplyScalar(1/length);const hit=physics.raycast(from,d,length);
    return !hit||hit.dist>=length-.03;
  }
  function refreshSamples(){
    const revision=physics.nav.revision??0;
    if(revision!==sampleRevision){samples.clear();prepared.clear();openings.clear();edges.clear();watchZones.clear();approachPaths.clear();spawnComponents=null;sampleRevision=revision;}
  }
  function candidate(x,y,z){
    refreshSamples();
    const key=[x,y,z].map(v=>Math.round(v*10)).join(',');
    let p=samples.get(key);
    if(p===undefined){const n=physics.matchDebug.nearestNav(x,y,z);
      p=n&&Math.hypot(n.x-x,n.z-z)<=.8&&Math.abs(n.y-y)<=.55?{x:n.x,y:n.y,z:n.z}:null;
      if(p && n.component!=null)components.set(p,n.component);
      if(samples.size>=2048)samples.delete(samples.keys().next().value);samples.set(key,p);
    }else stats.sampleCacheHits++;
    if(!p)return null;
    if(!physics.canStand(vec(p),1.8,.32))return null;
    return p;
  }
  const reserved=(p,exclude)=>exclude.some(q=>q&&Math.abs(p.y-(q.position||q).y)<.8&&dist(p,q.position||q)<1.4);
  function wallDistance(p,dx,dz,height,limit) {
    refreshSamples();
    const key=[Math.round(p.x*2),Math.round(p.y*2),Math.round(p.z*2),
      Math.round(Math.atan2(dx,dz)*8/Math.PI),height,limit].join('/');
    if(edges.has(key))return edges.get(key);
    stats.rayChecks++;
    const d=physics.raycast(eye(p,height),new V(dx,0,dz),limit)?.dist??limit;
    if(edges.size>=1024)edges.delete(edges.keys().next().value);
    edges.set(key,d);
    return d;
  }

  // Aim stays on the sector while a short, walkable lateral offset improves
  // cover or opens the line around a teammate. All candidates rejoin this path.
  function travelLane(origin,route,side,allies,avoid) {
    const ahead=route?.find(p=>dist(origin,p)>2.7);
    const rejoin=route?.at(-1);
    if(!ahead||Math.abs(ahead.y-origin.y)>.35||Math.abs(rejoin.y-origin.y)>.4)return null;
    // After a lateral offset the path may still start at cells beside or
    // behind the capsule. Only steer away again on a forward route segment.
    const remaining=dist(origin,rejoin);
    if((ahead.x-origin.x)*(rejoin.x-origin.x)+(ahead.z-origin.z)*(rejoin.z-origin.z)<=0)return null;
    const length=dist(origin,ahead),dx=(ahead.x-origin.x)/length,dz=(ahead.z-origin.z)/length;
    const teammate=allies.find(p=>Math.abs(p.y-origin.y)<.9&&dist(p,origin)<3.8&&
      (p.x-origin.x)*dx+(p.z-origin.z)*dz>-.2&&Math.abs((p.x-origin.x)*dz-(p.z-origin.z)*dx)<1.3);
    let best=null,score=0;
    for(const sign of [side,-side]) {
      const sx=sign*dz,sz=-sign*dx;
      const wall=wallDistance(ahead,sx,sz,1,3.3);
      const reach=teammate?2.3:wall-.85;
      if(!teammate&&(wall>=3.3||reach<.55))continue;
      const away=candidate(ahead.x+sx*reach,ahead.y,ahead.z+sz*reach);
      if(!away||dist(away,rejoin)>remaining-.35||Math.abs(away.y-origin.y)>.35||reserved(away,allies)||
          avoid&&dist(away,avoid)<1||!physics.nav.clearLine(vec(origin),vec(away))||
          !physics.nav.clearLine(vec(away),vec(rejoin)))continue;
      const detour=dist(origin,away)+dist(away,rejoin)-length-dist(ahead,rejoin);
      if(detour>(teammate?2.3:1.35))continue;
      const value=(wall<3.3?1:0)+(teammate?Math.min(4,dist(away,teammate)):0)-Math.max(0,detour)*.4;
      if(value>score){score=value;best={position:away,lookAt:rejoin};}
    }
    return best;
  }

  function protectedPost(anchor,lookAt,allies) {
    const length=dist(anchor,lookAt);
    if(length<1)return null;
    const dx=(lookAt.x-anchor.x)/length,dz=(lookAt.z-anchor.z)/length;
    const score=p=>{
      if(wallDistance(p,dx,dz,1.55,3)<Math.min(length,2.8))return -Infinity;
      return 2.4-Math.min(wallDistance(p,-dx,-dz,1,2.4),
        wallDistance(p,dz,-dx,1,2.4),wallDistance(p,-dz,dx,1,2.4));
    };
    let best=null,bestScore=score(anchor)+.3;
    for(const [side,back] of [[1.8,0],[-1.8,0],[0,1.6],[1.35,1.35],[-1.35,1.35]]) {
      const p=candidate(anchor.x+side*dz-back*dx,anchor.y,anchor.z-side*dx-back*dz);
      if(!p||reserved(p,allies)||!physics.nav.clearLine(vec(anchor),vec(p)))continue;
      const value=score(p)-.14*dist(p,anchor);
      if(value>bestScore&&value>.25){best=p;bestScore=value;}
    }
    return best;
  }

  function stepOut(origin,lookAt,side,allies,avoid) {
    const length=dist(origin,lookAt);
    if(length<1)return null;
    const dx=(lookAt.x-origin.x)/length,dz=(lookAt.z-origin.z)/length;
    for(const sign of [side,-side]) {
      const p=candidate(origin.x+sign*dz*1.5,origin.y,origin.z-sign*dx*1.5);
      if(p&&dist(p,origin)>.7&&!reserved(p,allies)&&(!avoid||dist(p,avoid)>1)&&
          physics.nav.clearLine(vec(origin),vec(p))&&visible(p,lookAt))return p;
    }
    return null;
  }
  function path(from,to,options){
    stats.pathChecks++;const nodes=nav.findPath(from,to,options);if(!nodes?.length)return null;
    let last=from,length=0;for(const p of nodes){length+=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);last=p;}
    if(dist(last,to)>.9||Math.abs(last.y-to.y)>.5)return null;
    length+=dist(last,to);return {path:nodes.map(p=>({x:p.x,y:p.y,z:p.z})),pathLength:length};
  }
  function findCover(origin,threat,options={}){
    stats.coverQueries++;if(!origin||!threat)return null;
    const rayStart=stats.rayChecks,rayBudget=Math.min(96,options.rayBudget??96);
    const exclude=options.exclude||[],limit=Math.min(12,Math.max(3,options.maxDistance||10)),candidates=[],seen=new Set();
    // Ordered nearest-first; each position must protect at standing eye height.
    outer: for(const radius of [2,4,6,8,10]) {if(radius>limit)break;
      for(let i=0;i<12;i++){
        if(stats.rayChecks-rayStart>=rayBudget)break outer;
        const angle=i*Math.PI/6,p=candidate(origin.x+Math.cos(angle)*radius,origin.y,origin.z+Math.sin(angle)*radius);
        if(!p||reserved(p,exclude))continue;const key=p.x+','+p.y+','+p.z;if(seen.has(key))continue;seen.add(key);
        const crouching=visible(threat,p)||visible(threat,p,1.65);
        if(stats.rayChecks-rayStart>=rayBudget)break outer;
        if(crouching&&(!options.allowLow||visible(threat,p,crouchedSight.crown)))continue;
        // Peek points are nearby standing positions with a clear capsule link.
        for(let k=0;k<8;k++){
          if(stats.rayChecks-rayStart>=rayBudget)break outer;
          const a=Math.atan2(threat.z-p.z,threat.x-p.x)+Math.PI/2+[0,4,1,3,5,7,2,6][k]*Math.PI/4;
          const peek=candidate(p.x+Math.cos(a)*1.2,p.y,p.z+Math.sin(a)*1.2);
          if(!peek||dist(p,peek)<.5||dist(p,peek)>1.8||!physics.nav.clearLine(vec(p),vec(peek)))continue;
          if(visible(threat,peek)){candidates.push({cover:p,peek,crouching,straight:dist(origin,p)});break;}
        }
      }
      if(candidates.length>=5)break;
    }
    candidates.sort((a,b)=>a.straight-b.straight);
    let best=null;for(const c of candidates.slice(0,5)){
      const route=path(origin,c.cover,options.profile?options:undefined);if(!route||route.pathLength>Math.max(4,c.straight*2.5))continue;
      if(!best||route.pathLength<best.pathLength)best={cover:c.cover,peek:c.peek,crouching:c.crouching,...route};
    }return best;
  }
  function findFlank(origin,threat,options={}){
    stats.flankQueries++;if(!origin||!threat)return null;
    const exclude=options.exclude||[],dx=origin.x-threat.x,dz=origin.z-threat.z,d=Math.hypot(dx,dz);
    if(d<2)return null;
    const base=Math.atan2(dz,dx),choices=[],seen=new Set(),requested=options.side;
    for(const side of (requested===-1||requested===1?[requested]:[-1,1]))for(const angle of [Math.PI/2,Math.PI*2/3])for(const radius of [5,8,11]){
      const a=base+side*angle,p=candidate(threat.x+Math.cos(a)*radius,threat.y,threat.z+Math.sin(a)*radius);
      if(!p||reserved(p,exclude)||dist(origin,p)<3)continue;const key=p.x+','+p.z;if(seen.has(key))continue;seen.add(key);
      // A useful flank can actually observe the remembered position on arrival.
      if(!visible(p,threat))continue;
      choices.push({position:p,side,straight:dist(origin,p)});
    }
    choices.sort((a,b)=>a.straight-b.straight);let best=null;
    for(const c of choices.slice(0,6)){
      const route=path(origin,c.position);if(!route||route.pathLength>Math.max(10,c.straight*2.2)||route.pathLength>45)continue;
      // Reject routes cutting through the remembered threat before reaching a
      // flank: checking segments also catches crossings between graph nodes.
      let prev=origin,unsafe=false;
      for(const q of route.path){
        const vx=q.x-prev.x,vz=q.z-prev.z,len=vx*vx+vz*vz;
        const t=len?Math.max(0,Math.min(1,((threat.x-prev.x)*vx+(threat.z-prev.z)*vz)/len)):0;
        if(Math.hypot(prev.x+vx*t-threat.x,prev.z+vz*t-threat.z)<3){unsafe=true;break;}
        prev=q;
      }
      if(unsafe)continue;
      // Prefer an early lateral move over advancing directly into close fire.
      const early=route.path.find(q=>dist(origin,q)>1)||route.path[route.path.length-1];
      const ex=early.x-origin.x,ez=early.z-origin.z,el=Math.hypot(ex,ez);
      const direct=el?((threat.x-origin.x)*ex+(threat.z-origin.z)*ez)/(d*el):0;
      const score=route.pathLength+(d<12&&direct>.75?6:0);
      if(!best||score<best._score)best={position:c.position,side:c.side,...route,_score:score};
    }if(best)delete best._score;return best;
  }
  // Watch route corners in travel order. A remembered observation is copied
  // into the list only near the corresponding portion of the route.
  function watchPoints(route,knowledge) {
    const points=[],contacts=knowledge?.contacts??[];
    if(!route?.length)return points;
    const add=p=>{if(p&&!points.some(q=>dist(q,p)<1&&Math.abs(q.y-p.y)<.8)&&points.length<8)
      points.push({x:p.x,y:p.y,z:p.z});};
    for(let i=0;i<route.length;i++) {
      const p=route[i],prior=route[i-1],next=route[i+1];
      for(const contact of contacts)if(contact.position&&Math.abs(contact.position.y-p.y)<1.25&&
        dist(contact.position,p)<5)add(contact.position);
      if(!prior||!next)continue;
      const ux=p.x-prior.x,uz=p.z-prior.z,vx=next.x-p.x,vz=next.z-p.z;
      if(ux*vx+uz*vz<.8*Math.hypot(ux,uz)*Math.hypot(vx,vz))add(next);
    }
    add(route.at(-1));
    return points;
  }

  // Find a newly visible opening alongside the actual upcoming path. In
  // open ground adjacent viewpoints agree, so there is nothing to inspect.
  function travelWatch(origin,route,style,checked) {
    const ahead=route?.find(p=>dist(origin,p)>2.1);
    if(!ahead||Math.abs(ahead.y-origin.y)>1.3)return null;
    const travel=dist(origin,ahead),dx=(ahead.x-origin.x)/travel,dz=(ahead.z-origin.z)/travel;
    const far=route.at(-1),bend=dist(origin,far)>3&&
      (dx*(far.x-ahead.x)+dz*(far.z-ahead.z))<.8*dist(ahead,far);
    refreshSamples();
    const key=[Math.round(origin.x),Math.round(origin.y*2),Math.round(origin.z),
      Math.round(Math.atan2(dx,dz)*8/Math.PI),bend,style.family==='Shotgun'].join('/');
    let options=openings.get(key);
    if(!options) {
      stats.watchQueries++;
      options=[];
      const behind=candidate(origin.x-2*dx,origin.y,origin.z-2*dz);
      for(const side of [-1,1]) {
        const reach=style.family==='Shotgun'?2.4:3.4;
        const p=candidate(ahead.x+side*dz*reach,ahead.y,ahead.z-side*dx*reach);
        if(!p||!visible(origin,p))continue;
        if(bend||behind&&!visible(behind,p))options.push(p);
      }
      if(openings.size>=256)openings.delete(openings.keys().next().value);
      openings.set(key,options);
    } else stats.watchCacheHits++;
    const preferred=options.length>1&&style.pivot>=.5?[options[1],options[0]]:options;
    return preferred.find(p=>!checked.has(nav.passageKey?.(p))&&visible(origin,p))??null;
  }

  // Forecast an opening from the route and static geometry only. A side cell
  // that is already clear belongs to travelWatch. A solid corridor, an
  // inaccessible alcove and a wall that continues past the probe do not count.
  function travelCorner(origin,route,style,checked,heights) {
    const ahead=route?.find(p=>dist(origin,p)>=3);
    if(!ahead || Math.abs(ahead.y-origin.y)>.65 || dist(origin,ahead)>4.6)return null;
    const length=dist(origin,ahead),dx=(ahead.x-origin.x)/length,dz=(ahead.z-origin.z)/length;
    const end=route.at(-1);
    if((end.x-origin.x)*dx+(end.z-origin.z)*dz<=0)return null;
    const reach=style.family==='Shotgun'?2.4:3.4;
    const preferred=style.pivot<.5?-1:1;
    for(const side of [preferred,-preferred]) {
      const p=candidate(ahead.x+side*dz*reach,ahead.y,ahead.z-side*dx*reach);
      if(!p)continue;
      const aimPoint={x:p.x,y:p.y+passageHeight,z:p.z};
      if(!watchBlocker(origin,aimPoint,heights) || watchBlocker(ahead,aimPoint,heights) ||
          (checked.size && checked.has(nav.passageKey?.(p))) || !physics.nav.clearLine(vec(ahead),vec(p)))continue;
      const center={x:ahead.x,y:ahead.y+passageHeight,z:ahead.z};
      return watchBlocker(origin,center,heights)?null:{center,aimPoint,position:p,dx,dz};
    }
    return null;
  }

  // Re-evaluate the visible edge at planning cadence, never per render frame.
  // Three subdivisions give ~40 cm resolution across a rifle's side probe.
  function cornerAim(origin,corner,heights) {
    const {center,aimPoint,dx,dz}=corner;
    if((center.x-origin.x)*dx+(center.z-origin.z)*dz<-.55)return null;
    if(!watchBlocker(origin,aimPoint,heights))return {aimPoint,open:true};
    if(watchBlocker(origin,center,heights))return null;
    let clear=center,blocked=aimPoint;
    for(let i=0;i<3;i++) {
      const mid={x:(clear.x+blocked.x)/2,y:(clear.y+blocked.y)/2,z:(clear.z+blocked.z)/2};
      if(watchBlocker(origin,mid,heights))blocked=mid;
      else clear=mid;
    }
    return {aimPoint:clear,open:false};
  }

  function rayDistance(from, direction, length) {
    stats.rayChecks++;
    return physics.raycast(from,direction,length)?.dist ?? length;
  }

  function segmentBlocker(position, aimPoint, options, source) {
    const height = source === 'eye' ? options.eyeHeight ?? (options.crouching ? .81 : 1.63)
      : options.muzzleHeight ?? (options.crouching ? .68 : 1.27);
    const from=eye(position,height), direction=vec(aimPoint).sub(from), length=direction.length();
    if (length<.03) return null;
    direction.multiplyScalar(1/length);
    const world=rayDistance(from,direction,length);
    const ally=options.allies?.length && globalThis.CZ?.firstBodyOnRay?.(from,direction,Math.min(length,world),options.allies);
    const distance=ally ? ally.dist : world;
    if (distance>=length-.025) return null;
    const point={x:from.x+direction.x*distance,y:from.y+direction.y*distance,z:from.z+direction.z*distance};
    return {kind:ally?'ally':'world',distance,point,source,...(ally ? {actorId:ally.actor.id} : {})};
  }
  function barrelBlocker(position,aimPoint,options={}) {
    return segmentBlocker(position,aimPoint,options,'muzzle');
  }
  function watchBlocker(position,aimPoint,options={}) {
    return barrelBlocker(position,aimPoint,options) || segmentBlocker(position,aimPoint,options,'eye');
  }

  const fanSize=48, rangeLimit=16, passageHeight=1.35;
  const rank={open:1,corner:2,landing:3,route:3,door:4,authored:5};
  function opening(floor,rank) {
    return {aimPoint:{x:floor.x,y:floor.y+passageHeight,z:floor.z},rank,
      openingId:[Math.round(floor.x/1.5),Math.round(floor.y),Math.round(floor.z/1.5)].join('/')};
  }
  const bearings=Array.from({length:fanSize},(_,i)=>new V(Math.cos(i*2*Math.PI/fanSize),0,Math.sin(i*2*Math.PI/fanSize)));

  // A clear ray by itself can end on empty air. Require two neighbouring
  // walkable cells on the far side, including for windows on another floor.
  function componentAt(p) {
    return physics.matchDebug.nearestNav(p.x,p.y,p.z)?.component;
  }
  function accessibleFloor(floor,localComponent) {
    const component=components.get(floor);
    if (component == null || (component>=0 && component===localComponent)) return true;
    if (!spawnComponents) {
      const spawns=Object.values(map.spawns??{}).flat();
      spawnComponents=new Set(spawns.map(componentAt).filter(c=>c>=0));
    }
    return component>=0 && spawnComponents.has(component);
  }
  function passageFloor(x,y,z,dx,dz,localComponent) {
    const p=candidate(x,y,z);
    if (!p || !accessibleFloor(p,localComponent)) return null;
    for (const [sx,sz] of [[dx,dz],[dz,-dx],[-dz,dx]]) {
      const nx=p.x+sx*1.2,nz=p.z+sz*1.2;
      const ny=physics.groundHeight(nx,nz,p.y+.9);
      const next=Number.isFinite(ny)&&Math.abs(ny-p.y)<.9&&candidate(nx,ny,nz);
      if (next && dist(p,next)>.55 && physics.nav.clearLine(vec(p),vec(next))) return p;
    }
    return null;
  }
  function discoverWatchZone(center) {
    refreshSamples();
    const key=[Math.round(center.x/2),Math.round(center.y),Math.round(center.z/2)].join('/');
    const cached=watchZones.get(key);
    if (cached && Math.abs(cached.center.y-center.y)<.55 &&
        (dist(cached.center,center)<.05 || physics.nav.clearLine(vec(cached.center),vec(center)))) {
      stats.watchCacheHits++; return cached.ports;
    }
    stats.watchQueries++;
    const from=eye(center,passageHeight);
    const depths=bearings.map(d=>rayDistance(from,d,rangeLimit));
    const ports=[],localComponent=componentAt(center);
    function add(angle,depth,rank,ground) {
      const dx=Math.cos(angle),dz=Math.sin(angle),x=center.x+dx*depth,z=center.z+dz*depth;
      const y=ground??physics.groundHeight(x,z,center.y+1);
      if (!Number.isFinite(y) || Math.abs(y-center.y)>6.5) return;
      const floor=passageFloor(x,y,z,dx,dz,localComponent);
      if (!floor) return;
      const aimPoint={x:floor.x,y:floor.y+passageHeight,z:floor.z};
      if (ports.some(q=>q.rank>=rank&&Math.abs(q.aimPoint.y-aimPoint.y)<1&&dist(q.aimPoint,aimPoint)<1.5)) return;
      ports.push(opening(floor,rank));
    }
    // Abrupt depth steps reveal the two jambs of a door, or a corner
    // revealing a branch. Smooth variations along a flat wall do not.
    const step=(near,far)=>near>1 && far-near>Math.max(2.2,.40*near);
    for (let i=0;i<fanSize;i++) {
      const before=depths[(i+fanSize-1)%fanSize],first=depths[i];
      if (!step(before,first)) continue;
      let width=1;
      while(width<9 && depths[(i+width)%fanSize]>before+1.8) width++;
      const last=depths[(i+width-1)%fanSize],after=depths[(i+width)%fanSize];
      const both=width<9 && step(after,last) && Math.abs(after-before)<3;
      const middle=(i+(both ? (width-1)/2 : .5))*2*Math.PI/fanSize;
      const depth=Math.min(first-.7,(both ? Math.max(before,after) : before)+1.3);
      if(depth>2.25) add(middle,depth,both?rank.door:rank.corner);
    }
    for (let i=0;i<fanSize;i++) {
      const after=depths[(i+1)%fanSize];
      if (step(after,depths[i])) add((i-.4)*2*Math.PI/fanSize,Math.min(depths[i]-.7,after+1.3),rank.corner);
    }
    // Look for elevated and descending landings on the navigation mesh.
    // Samples are in world coordinates and retested from each candidate post.
    for (let i=0;i<fanSize;i+=3) {
      const d=bearings[i],angle=i*2*Math.PI/fanSize;
      for (const reach of [5,9]) {
        const x=center.x+d.x*reach,z=center.z+d.z*reach;
        const y=physics.groundHeight(x,z,center.y+5.8);
        if (!Number.isFinite(y) || Math.abs(y-center.y)<1.05 || Math.abs(y-center.y)>5.8) continue;
        add(angle,reach,rank.landing,y);
      }
      // On open ground prefer a sightline down a usable route. Keep this
      // below all identified doors, landings and revealed corners.
      if (i%6===0 && depths[i]>10) add(angle,Math.min(9,depths[i]-3),rank.open);
    }
    ports.sort((a,b)=>b.rank-a.rank);
    if (watchZones.size>=192) watchZones.delete(watchZones.keys().next().value);
    watchZones.set(key,{center:{...center},ports});
    return ports;
  }

  // The last part of a static map route distinguishes a traversed entrance
  // from a dead end beside a similar-looking crate. No actor data is used.
  function entryRoute(center,approach) {
    if (!approach || dist(center,approach)<4) return [];
    const key=[Math.round(center.x/3),Math.round(center.y),Math.round(center.z/3),
      Math.round(approach.x),Math.round(approach.y),Math.round(approach.z)].join('/');
    if (approachPaths.has(key)) return approachPaths.get(key);
    stats.pathChecks++;
    const path=nav.findPath(approach,center);
    const nearby=[];
    if(path?.length && dist(path.at(-1),center)<1.1) {
      for(let i=path.length-1;i>=0 && nearby.length<12;i--) {
        const p=path[i], reach=dist(p,center);
        if(reach>17) break;
        if(reach>=4 && (!nearby.length || dist(p,nearby.at(-1))>1)) nearby.push({x:p.x,y:p.y,z:p.z});
      }
    }
    if (approachPaths.size>=128) approachPaths.delete(approachPaths.keys().next().value);
    approachPaths.set(key,nearby);
    return nearby;
  }

  function crossesFrame(p,aim,frame,options) {
    const axis=frame.axis,side=axis==='x'?'z':'x';
    const [x,sill,z]=frame.position, plane=axis==='x'?x:z, middle=axis==='x'?z:x;
    const forward=aim[axis]-p[axis];
    if(forward*frame.sign<=0) return false;
    const t=(plane-p[axis])/forward;
    if(t<=0 || t>=1 || Math.abs(p[side]+t*(aim[side]-p[side])-middle)>frame.width/2-.025) return false;
    for(const height of [options.eyeHeight??1.63,options.muzzleHeight??1.27]) {
      const y=p.y+height+(aim.y-p.y-height)*t;
      if(y<sill+.01 || y>sill+frame.height-.01) return false;
    }
    return true;
  }
  function chooseWatchPost(origin,anchor,options={}) {
    if (!origin || !anchor) return null;
    refreshSamples();
    const radius=Math.max(0,Math.min(3.5,options.radius??2.4));
    const posts=[],allies=options.allies??[],claims=options.claims??[],bias=options.bias??.5;
    const addPost=p=>{
      if (!p || posts.some(q=>dist(p,q)<.45) || reserved(p,allies) ||
          (dist(p,origin)>.3 && !physics.nav.clearLine(vec(origin),vec(p)))) return;
      posts.push(p);
    };
    if (Math.abs(origin.y-anchor.y)<.65 && dist(origin,anchor)<=radius+.15 &&
        physics.canStand(vec(origin),options.crouching ? .91 : 1.8,.32)) addPost({...origin});
    if (radius>0) {
      addPost(candidate(anchor.x,anchor.y,anchor.z));
      for(let i=0;i<8;i++){
        const d=bearings[i*6];
        const p=candidate(anchor.x+d.x*radius*.85,anchor.y,anchor.z+d.z*radius*.85);
        if (p && dist(anchor,p)<=radius+.05) addPost(p);
      }
    }
    if (!posts.length) return null;
    const primary=posts[0], ports=[...discoverWatchZone(primary)];
    const hint=options.hint,frame=options.frame,localComponent=componentAt(primary);
    const maxReach=options.authored?36:24;
    if (hint && dist(primary,hint)>2 && dist(primary,hint)<=maxReach) {
      const length=dist(primary,hint),dx=(hint.x-primary.x)/length,dz=(hint.z-primary.z)/length;
      const floor=passageFloor(hint.x,hint.y,hint.z,dx,dz,localComponent);
      // Authored window rays can miss a narrow frame when snapped sideways
      // to the centre of the nearest navigation cell.
      if (floor) {
        const entry=opening(options.authored && physics.canStand(vec(hint),1.8,.32) ? hint : floor,
          options.authored ? rank.authored : rank.open);
        ports.push(entry);
        // A sill can mask the centre of a person while leaving their upper
        // body in view, especially when the street is below the window.
        if (frame) ports.push({...entry,rank:entry.rank-.05,
          aimPoint:{...entry.aimPoint,y:entry.aimPoint.y+.19}});
      }
    }
    if (frame) {
      const [cx,sill,cz]=frame.position,dx=frame.axis==='x'?frame.sign:0,dz=frame.axis==='z'?frame.sign:0;
      for (const depth of [7,12,18]) for (const skew of [0,-.3,.3]) {
        const x=cx+depth*(dx+dz*skew),z=cz+depth*(dz-dx*skew);
        const y=physics.groundHeight(x,z,sill+1.5);
        if (!Number.isFinite(y)) continue;
        const floor=passageFloor(x,y,z,dx,dz,localComponent);
        if (floor) ports.push(opening(floor,rank.door));
      }
    }
    const approach=entryRoute(primary,options.approach);
    // From the hold point, walk the route backwards to the first bend that
    // conceals the rest of the approach. Its visible lip is a valid entrance.
    let lip=null;
    for(const p of approach) {
      const aimPoint={x:p.x,y:p.y+passageHeight,z:p.z};
      if (watchBlocker(primary,aimPoint,{...options,allies:[]})) {
        if (lip) break;
      } else lip=p;
    }
    if (lip) ports.push(opening(lip,rank.route));
    let best=null,score=-Infinity;
    function evaluate(choices) {
      // Score cheaply first so only competitive pairs need two live traces.
      const pairs=[];
      for (const port of choices) for (const p of posts) {
        const a=port.aimPoint, reach=dist(p,a);
        if (reach<2 || reach>maxReach+2 || Math.abs(a.y-p.y)>10 ||
            (frame && !crossesFrame(p,a,frame,options))) continue;
        const dx=(a.x-p.x)/reach,dz=(a.z-p.z)/reach;
        const reservedOpening=claims.some(c=>c?.openingId===port.openingId ||
          c?.aimPoint && (Math.abs(c.aimPoint.y-a.y)<1.4 && dist(c.aimPoint,a)<3.2));
        const toward=hint ? ((hint.x-p.x)*dx+(hint.z-p.z)*dz)/Math.max(.1,dist(hint,p)) : 0;
        const personal=.15*Math.cos(Math.atan2(dz,dx)-bias*2*Math.PI);
        // A second unclaimed door wins among equivalent openings; a single
        // proper doorway still wins over an unclaimed outdoor fallback.
        // A mapped arrival route is additional evidence for the opening,
        // especially in open courtyards with many cosmetic recessed walls.
        const onRoute=approach.some(q=>Math.abs(q.y+passageHeight-a.y)<1.15 && dist(q,a)<2.4);
        let value=port.rank*5+(onRoute?5.5:0)-(reservedOpening?7:0)+toward*1.4+personal;
        value-=.26*dist(p,anchor)+.30*dist(p,origin);
        if (dist(p,origin)<.15) value+=1.35;
        if(claims.some(c=>c?.position&&dist(c.position,p)<1.35)) value-=3;
        if (value+.7>score) pairs.push({port,p,dx,dz,value});
      }
      pairs.sort((a,b)=>b.value-a.value);
      const firstRay=stats.rayChecks;
      for (const {port,p,dx,dz,value} of pairs) {
        if (value+.7<=score || stats.rayChecks-firstRay>=96) break;
        const a=port.aimPoint;
        if (watchBlocker(p,a,options)) continue;
        // The centre and at least one shoulder of a player-sized opening
        // must be visible. A single line grazing a crate is insufficient.
        const nearSide={x:a.x+.22*dz,y:a.y,z:a.z-.22*dx};
        if (watchBlocker(p,nearSide,options) &&
            watchBlocker(p,{x:a.x-.22*dz,y:a.y,z:a.z+.22*dx},options)) continue;
        const back=wallDistance(p,-dx,-dz,1,2.4);
        const shelter=back<1.85 ? .7 : Math.min(wallDistance(p,dz,-dx,1,2.4),wallDistance(p,-dz,dx,1,2.4))<1.85 ? .4 : 0;
        if (value+shelter<=score) continue;
        score=value+shelter;
        best={position:{...p},aimPoint:{...port.aimPoint},openingId:port.openingId};
      }
    }
    evaluate(ports);
    // When the arriving bot is tucked behind a crate, a nearby unobstructed
    // viewpoint can reveal a doorway absent from its first geometry sample.
    if ((!best || score<14) && posts.length>1) {
      const alternate=posts.slice(1).sort((a,b)=>dist(primary,b)-dist(primary,a))[0];
      evaluate(discoverWatchZone(alternate));
    }
    return best;
  }

  function findPost(origin,options={}) {
    if(!origin)return null;
    const threat=options.threat??options.knowledge?.contacts?.[0]?.position;
    const centers=(options.centers?.length?options.centers:[origin]).slice(0,4);
    const exclude=options.exclude??[],rayStart=stats.rayChecks;
    const choices=[];
    for(const center of centers) {
      const snapped=candidate(center.x,center.y,center.z);
      if(!snapped)continue;
      const key=[sampleRevision,snapped.x,snapped.y,snapped.z].join('/');
      let posts=prepared.get(key);
      if(!posts) {
        posts=[{...snapped}];
        for(const radius of [2,4])for(let i=0;i<8;i++) {
          const angle=i*Math.PI/4,p=candidate(center.x+Math.cos(angle)*radius,center.y,center.z+Math.sin(angle)*radius);
          if(p&&!posts.some(q=>dist(q,p)<.5))posts.push(p);
        }
        if(prepared.size>=128)prepared.delete(prepared.keys().next().value);
        prepared.set(key,posts);
      }
      for(const pos of posts)if(!reserved(pos,exclude)&&physics.canStand(vec(pos),1.8,.32))
        choices.push({pos,proximity:dist(pos,origin)});
    }
    choices.sort((a,b)=>a.proximity-b.proximity);
    for(const {pos} of choices.slice(0,24)) {
      let peek=null,crouching=false;
      if(threat) {
        if(stats.rayChecks-rayStart>=94)break;
        crouching=visible(threat,pos)||visible(threat,pos,1.65);
        if(crouching&&(!options.allowLow||visible(threat,pos,crouchedSight.crown)))continue;
        for(let i=0;i<8&&stats.rayChecks-rayStart<96;i++) {
          const a=Math.atan2(threat.z-pos.z,threat.x-pos.x)+Math.PI/2+[0,4,1,3,5,7,2,6][i]*Math.PI/4;
          const exit=candidate(pos.x+1.2*Math.cos(a),pos.y,pos.z+1.2*Math.sin(a));
          if(exit&&dist(pos,exit)>.5&&dist(pos,exit)<1.85&&physics.nav.clearLine(vec(pos),vec(exit))&&visible(threat,exit)){
            peek=exit;break;
          }
        }
        if(!peek)continue;
      }
      const route=path(origin,pos,{profile:options.profile??'safe',knowledge:options.knowledge});
      if(!route)continue;
      const watch=watchPoints(route.path,options.knowledge);
      return {position:{...pos},cover:{...pos},crouching,peek:peek&&{...peek},lookAt:threat??watch.at(-1)??centers[0],
        watchPoints:watch,...route};
    }
    // Share the original local search budget across the prepared and fallback pass.
    if(threat&&stats.rayChecks-rayStart<96){
      const local=findCover(origin,threat,{...options,rayBudget:96-(stats.rayChecks-rayStart)});
      if(local)return {...local,position:local.cover,lookAt:{...threat},watchPoints:watchPoints(local.path,options.knowledge)};
    }
    return null;
  }
  return {findCover,findFlank,findPost,watchPoints,travelWatch,travelCorner,cornerAim,travelLane,protectedPost,stepOut,chooseWatchPost,watchBlocker,barrelBlocker,diagnostics:()=>({...stats})};
}

export { createMatchBotTactics };
