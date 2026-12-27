import '../rules/simulation.js';

export const MAX_REWIND_TICKS = 15;

// Metres above the feet. The movement hull controls passage under obstacles.
// Operators bend their legs when kneeling but their head stays full size.
const standing = {top:CZ.movement.standHeight, head:1.48, chest:1.02, stomach:.72, leg:.04};
const crouched = {top:1.26, head:.91, chest:.64, stomach:.43, leg:.04};
const crouchScale = crouched.top / standing.top;
export const hitScale = kneeling => kneeling ? crouchScale : 1;
export function isKneeling(actor, objective) {
  if (objective?.actor != null && objective.actor === actor.id) {
    if (objective.stance) return objective.stance === 'kneeling';
    if (objective.action === 'defuse') return true;
  }
  return !!actor.crouching;
}
const scaleOf = actor => actor.hitboxScale ?? hitScale(actor.crouching);
export function hitBounds(actor) {
  return actor.rewoundBounds ?? (scaleOf(actor) < 1 ? crouched : standing);
}

const standingSight = {head:1.62, shoulder:1.36, chest:1.22, leg:.52};
export const crouchedSight = {head:1.10, shoulder:.86, chest:.78, leg:.32, crown:crouched.top-.02};
// Non-player probes (e.g. dropped items) can supply their own scale.
export const chestAimHeight = actor => scaleOf(actor) === crouchScale
  ? crouchedSight.chest : standingSight.chest * scaleOf(actor);

// The operator is a camera-facing sprite. Use the same eight directions as
// the renderer (column 2 faces screen-left). Yaw is measured from world +Z.
export function spriteDirection(viewYaw, yaw, directions = 8) {
  const column = Math.round((viewYaw-yaw)*directions/(2*Math.PI));
  return ((column % directions) + directions) % directions;
}
export function poseYaw(actor, objective, fallback = actor.yaw ?? 0) {
  if (objective?.actor != null && objective.actor === actor.id) {
    const point = objective.action === 'plant' ? objective.plantTarget?.position :
      objective.action === 'defuse' ? objective.placement?.position || objective.position : null;
    if (point) {
      const x = point.x-actor.position.x, z = point.z-actor.position.z;
      if (x*x+z*z > .0001) return Math.atan2(x,z);
    }
  }
  return fallback;
}

// Screen-left/right offsets in cm from the foot pivot, sampled on the Vintage
// sheets. Rows run from front to back in 45° steps. Mirror the opposite side.
// Exclude barrels, backpacks and loose equipment. Cosmetic operator selection
// is local to each client, so all eight combat operators share one silhouette.
//                 Head   Shoulders  Arms   Upper waist  Hips    Knees   Shins
const operators = [
  [-20,20, -34,34, -41,41, -33,33, -30,30, -31,31, -32,32],
  [-28,14, -29,32, -42,36, -31,32, -28,28, -29,27, -32,32],
  [-30,12, -23,28, -44,31, -26,27, -20,22, -22,20, -23,23],
  [-28,14, -30,30, -43,34, -32,31, -28,28, -30,27, -33,32],
  [-20,20, -34,34, -41,41, -32,32, -30,30, -31,31, -32,32],
];
const crouchedOperators = [
  [-18,20, -30,32, -35,35, -35,34, -33,34, -33,37, -30,37],
  [-29,11, -28,33, -39,37, -41,39, -41,41, -39,40, -42,46],
  [-29,12, -23,32, -26,36, -33,40, -41,43, -41,39, -36,49],
  [-29,11, -26,34, -28,37, -35,40, -42,42, -41,40, -36,49],
  [-20,20, -30,32, -35,35, -35,34, -32,32, -33,36, -32,37],
];
const vip = [
  [-11,11, -28,29, -34,35, -33,34, -25,26, -25,26, -27,28],
  [-14,10, -22,30, -28,35, -30,33, -25,23, -23,25, -26,29],
  [-14,11, -13,21, -15,18, -15,18, -12,15, -11,15, -10,18],
  [-14,10, -21,28, -24,33, -28,30, -23,22, -20,25, -23,29],
  [-11,11, -28,29, -34,35, -33,34, -25,26, -25,26, -27,28],
];
// The VIP raises both hands beside the head. The last pair is the outer
// reach of the hands, which receive the normal upper-body multiplier.
const crouchedVip = [
  [-17,10, -42,32, -48,39, -23,24, -27,29, -32,29, -34,27, -30,21],
  [-30, 0, -50,25, -56,28, -23,26, -26,28, -36,19, -42,19, -47, 0],
  [-30, 0, -43,24, -39,30, -29,34, -37,35, -35,34, -36,44, -46, 0],
  [-30, 0, -52,26, -53,30, -34,33, -36,37, -34,34, -38,45, -47, 3],
  [-11,15, -39,42, -43,47, -26,28, -30,31, -30,33, -33,33, -24,27],
];
const civilians = [
  [-14,12, -26,25, -32,30, -30,28, -28,28, -23,22, -27,25],
  [-13,15, -20,24, -25,26, -26,20, -26,19, -20,23, -25,25],
  [-15,15, -17,17, -20,18, -19,15, -18,14, -14,17, -16,18],
  [-14,16, -18,22, -23,23, -25,19, -25,18, -19,22, -22,23],
  [-14,12, -27,26, -31,30, -30,28, -28,26, -23,22, -27,26],
];
// Torso widths from the seven classic hostages and the civilian cast.
const builds = new Map();
for (const [factor, names] of [
  [.86, 'miss_petals vera_vesper dr_nakamura jessica sleep_deprived_technician luna sofia diane quebec_guide lifeguard yoga_instructor rockstar runaway_bride librarian cowboy courier mime janitor leila priest marina'],
  [1.14, 'hostageA hostageB hostageC hostageD hostage scientist old_joe heidi big_hank maple_producer jean_guy retired_wrestler chef brother_matteo'],
  [1.32, 'silver_fox sea_captain bubba'],
]) {
  const profile = civilians.map(row=>row.map((x,i)=>i>=2 && i<10 ? x*factor : x));
  for (const name of names.split(' ')) builds.set(name,profile);
}
// A few civilians lean noticeably forward or back even at rest. The courier's
// backpack also displaces the entire body in side view. Leave the pack out.
for (const [names,shift] of [
  ['hostageA scientist foil_hat magician',-6], ['farid fiddler sunburned_tourist janitor',7], ['courier',-8],
]) for (const name of names.split(' ')) {
  const rows=(builds.get(name) || civilians).map(row=>row.slice());
  for (const i of [1,2,3]) {
    const offset=i===2 ? shift : shift*.75;
    rows[i][0]+=offset;
    rows[i][1]+=offset;
  }
  if (name==='courier') rows[2]=[-25,-2, -24,0, -26,0, -24,0, -20,0, -14,0, -17,4];
  builds.set(name,rows);
}

// Expand the tables once. Splitting a group horizontally never changes its
// front-to-back reach. An outer arm or tucked knee keeps its own hit group.
const parts = ['head','chest','chest','stomach','stomach','leg','leg'];
const depths = [.18,.29,.29,.25,.25,.23,.23];
function profiles(rows, low, civilian = false) {
  const b = low ? crouched : standing;
  const heights = [b.top,b.head,low ? .79 : 1.28,b.chest,low ? .56 : .87,b.stomach,low ? .23 : .36,b.leg];
  return Array.from({length:8},(_,view)=>{
    const row = rows[view>4?8-view:view];
    const bands = [];
    function add(part, left, right, bottom, top, depth) {
      bands.push({part,left:(view>4?-right:left)/100,right:(view>4?-left:right)/100,bottom,top,depth});
    }
    for(let i=0;i<parts.length;i++) {
      const l=row[2*i], r=row[2*i+1], top=heights[i], bottom=heights[i+1];
      add(parts[i],l,r,bottom,top,depths[i]);
    }
    // Keep the shoulders, arms and knees out of the head/abdomen bonus.
    const handL=row[14]??row[0], handR=row[15]??row[1];
    add('chest',handL,row[0],b.head,b.head+.24,.18);
    add('chest',row[1],handR,b.head,b.head+.24,.18);
    const waist=bands[3], hip=bands[4];
    waist.side='chest';
    hip.side=low && !civilian ? 'leg' : 'chest';
    return bands;
  });
}
const playerShapes = [profiles(operators,false),profiles(crouchedOperators,true)];
const vipShapes = [profiles(vip,false),profiles(crouchedVip,true)];
const hostageShapes = new Map();
function bodyShapes(actor) {
  if (actor.isVip || actor.skin === 'vip') return vipShapes;
  if (actor.id?.startsWith?.('hostage-') || (!actor.team && actor.health!=null && actor.alive==null)) {
    const rows = builds.get(actor.skin) || civilians;
    if (!hostageShapes.has(rows)) hostageShapes.set(rows,[profiles(rows,false,true),profiles(rows,true,true)]);
    return hostageShapes.get(rows);
  }
  return playerShapes;
}
function viewBands(actor, viewYaw, objective) {
  const view = spriteDirection(viewYaw,poseYaw(actor,objective));
  const shapes = actor.shapes ?? bodyShapes(actor);
  const bounds = hitBounds(actor);
  if (bounds===standing || bounds===crouched) return shapes[Number(bounds===crouched)][view];
  // Fractional historical shots can fall between two different stances.
  const f=(standing.top-bounds.top)/(standing.top-crouched.top);
  const lerp=(a,b)=>a+(b-a)*f;
  return shapes[0][view].map((a,i)=>{
    const b=shapes[1][view][i];
    return {...(f<.5?a:b),left:lerp(a.left,b.left),right:lerp(a.right,b.right),
      top:lerp(a.top,b.top),bottom:lerp(a.bottom,b.bottom)};
  });
}

(function (root) {
  const CZ = root.CZ = root.CZ || {};
  CZ.standingHitHeight = standing.top;
  CZ.crouchingHitHeight = crouched.top;
  // Intersect the same stance volumes for projectiles, sight and occupied posts.
  CZ.firstBodyOnRay = function (origin, direction, limit, actors, ignoreId, ignoreHuman = false, objective, eye = origin) {
    const {x, y, z} = direction;
    let closest = null;
    for (const actor of actors) {
      if (!actor.position || actor.rescued || !(actor.alive ?? actor.health > 0) ||
          (ignoreId != null && actor.id === ignoreId) || (ignoreHuman && actor.human)) continue;
      const p = actor.position;
      const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
      const lateral = dx*z - dz*x;
      // Largest outer extent is the VIP's elbow (.56 m plus .29 m depth).
      if (lateral*lateral > (.56**2+.29**2)*(x*x+z*z)) continue;
      // After a wall exit the segment starts at the wall. Keep the same
      // orientation and lateral origin as the original firing eye.
      const ex=p.x-eye.x, ez=p.z-eye.z, range=Math.sqrt(ex*ex+ez*ez);
      const nx=range ? ex/range : 0, nz=range ? ez/range : -1;
      const flat=eye===origin ? range : dx*nx+dz*nz;
      const offset=eye===origin ? 0 : dx*nz-dz*nx;
      // Local X is the horizontal screen axis, local Z points into the sprite.
      const u=nx*z-nz*x, v=nx*x+nz*z;
      if ((v<=0 && flat>.29) || (v>=0 && flat<-.29)) continue;
      const bands=viewBands(actor,range ? Math.atan2(-ex,-ez) : 0,objective);
      for (const band of bands) {
        const {left,right,bottom,top,depth} = band;
        if (left===right) continue;
        const low = dy+bottom, high = dy+top;
        if ((!u && (left>offset || right<offset)) || (!v && Math.abs(flat)>depth) || (!y && (low>0 || high<0))) continue;
        const ax = u ? (left-offset)/u : -Infinity, bx = u ? (right-offset)/u : Infinity;
        const az = v ? (flat-depth)/v : -Infinity, bz = v ? (flat+depth)/v : Infinity;
        const ay = y ? low/y : -Infinity, by = y ? high/y : Infinity;
        const enter = Math.max(Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz));
        const leave = Math.min(Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz));
        const dist = enter>=0 ? enter : leave;
        if (leave>=enter && dist>=0 && dist<=limit && (!closest || dist<closest.dist)) {
          const part=band.side && Math.abs(offset+u*dist)>.25 ? band.side : band.part;
          closest={actor,part,dist};
        }
      }
    }
    return closest;
  };
  CZ.createRoundHitVolumes = function (T, getMatch) {
    let targets = [];
    let history, latest, windowTicks, shotTicks;
    function reset() {
      history = latest = shotTicks = undefined;
      const {players, objective} = getMatch().state;
      targets = players.concat(objective.hostages || []);
      for (const actor of players) {
        if (actor.human) continue;
        actor.crouchBlend = 0;
        actor.hitboxScale = 1;
      }
    }
    function update(dt) {
      const {players, objective} = getMatch().state;
      const delta = Math.min(1, Math.max(0, dt) / .1);
      for (const actor of players) {
        if (actor.human) continue;
        const kneeling = isKneeling(actor, objective);
        const progress = actor.crouchBlend || 0;
        actor.crouchBlend = actor.alive && kneeling ? Math.min(1, progress + delta) : Math.max(0, progress - delta);
        // The view eases independently of the discrete sprite and hit zones.
        actor.hitboxScale = hitScale(kneeling);
      }
    }
    function raycast(origin, direction, maxDistance = Infinity, ignoreId = null, eye = origin, bodies = targets) {
      const hit = CZ.firstBodyOnRay(origin, direction, maxDistance, bodies, ignoreId, ignoreId == null,
        bodies===targets ? getMatch().state.objective : undefined,eye);
      if (hit) hit.point = new T.Vector3(origin.x+direction.x*hit.dist, origin.y+direction.y*hit.dist, origin.z+direction.z*hit.dist);
      return hit;
    }

    // The network host records only finished ticks, after stance updates and
    // separation. Reuse the ring's storage and never store mutable positions.
    function record(tick, maxTicks) {
      if (!Number.isSafeInteger(tick) || tick < 0 || !Number.isInteger(maxTicks) ||
          maxTicks < 1 || maxTicks > MAX_REWIND_TICKS) throw RangeError('Invalid hit history window');
      shotTicks = undefined;
      if (!history || maxTicks !== windowTicks || tick !== latest+1) history = new Array(maxTicks+1);
      windowTicks = maxTicks;
      latest = tick;
      const frame = history[tick % history.length] ??= [];
      for (let i=0; i<targets.length; i++) {
        const actor = targets[i], pose = frame[i] ??= {};
        pose.alive = !actor.rescued && (actor.alive ?? actor.health > 0);
        if (!pose.alive) continue;
        const {x,y,z} = actor.position;
        pose.x = x;
        pose.y = y;
        pose.z = z;
        pose.bounds = hitBounds(actor);
        pose.yaw = poseYaw(actor,getMatch().state.objective);
        pose.shapes = bodyShapes(actor);
      }
    }

    // The host supplies the render tick for each shooter independently. This
    // metadata never comes from the movement or weapon input object.
    function setShotTicks(ticks) { shotTicks = ticks; }
    function rewindShot(id) {
      const tick = shotTicks?.[id];
      if (!history || !Number.isFinite(tick) || tick < 0 || tick < latest-windowTicks || tick > latest) return;
      const from = history[Math.floor(tick) % history.length];
      const to = history[Math.ceil(tick) % history.length];
      if (!from || !to) return;
      const fraction = tick - Math.floor(tick);
      const lerp = (a,b) => a + (b-a)*fraction;
      const bodies = [];
      for (let i=0; i<targets.length; i++) {
        const actor = targets[i], a = from[i], b = to[i];
        if (actor.id === id || !a.alive || !b.alive) continue;
        // Interpolate each landmark once per shot, including for buckshot.
        const lo = a.bounds, hi = b.bounds;
        const rewoundBounds = lo === hi ? lo : {
          top:lerp(lo.top,hi.top), head:lerp(lo.head,hi.head), chest:lerp(lo.chest,hi.chest),
          stomach:lerp(lo.stomach,hi.stomach), leg:lerp(lo.leg,hi.leg),
        };
        const turn = b.yaw-a.yaw;
        bodies.push({
          id:actor.id, source:actor,
          position:{x:lerp(a.x,b.x),y:lerp(a.y,b.y),z:lerp(a.z,b.z)},
          yaw:a.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*fraction,
          shapes:fraction<.5 ? a.shapes : b.shapes, rewoundBounds,
          // A previous shooter or pellet may already have killed this actor.
          get alive() { return !actor.rescued && (actor.alive ?? actor.health > 0); },
        });
      }
      return {tick, raycast(origin,direction,limit,eye) {
        const hit = raycast(origin,direction,limit,id,eye,bodies);
        if (hit) hit.actor = hit.actor.source;
        return hit;
      }};
    }
    function sampleClear(observer,target,from,sample,direction,clearSegment) {
      const distance=sample.distanceTo(from);
      if (distance<1e-5) return false;
      direction.set((sample.x-from.x)/distance,(sample.y-from.y)/distance,(sample.z-from.z)/distance);
      const first=raycast(from,direction,distance+.005,observer.id);
      return first?.actor===target && clearSegment(from,sample);
    }
    function seesSample(observer,target,eyeHeight,clearSegment,point) {
      if (!point) return false;
      const a=observer.position, from=new T.Vector3(a.x,a.y+eyeHeight(observer),a.z);
      return sampleClear(observer,target,from,new T.Vector3(point.x,point.y,point.z),new T.Vector3(),clearSegment);
    }
    // Optical sight starts at the eyes. Return a point actually seen, which
    // may differ from both the actor's centre and what the muzzle can reach.
    function visiblePoint(observer, target, eyeHeight, clearSegment, inView) {
      if (!observer?.position || !target?.position || target.rescued ||
          !(target.alive ?? target.health > 0) || observer === target) return null;
      const a=observer.position, b=target.position;
      const marks=hitBounds(target)===crouched ? crouchedSight : standingSight;
      const from=new T.Vector3(a.x,a.y+eyeHeight(observer),a.z);
      const dx=b.x-a.x, dz=b.z-a.z, flat=Math.hypot(dx,dz) || 1;
      const sample=new T.Vector3(), dir=new T.Vector3();
      function exposed(height, side=0) {
        sample.set(b.x+side*dz/flat,b.y+height,b.z-side*dx/flat);
        return (!inView || inView(sample)) && sampleClear(observer,target,from,sample,dir,clearSegment);
      }
      if (exposed(marks.chest) || exposed(marks.head) ||
          exposed(marks.shoulder,-.23) || exposed(marks.shoulder,.23) || exposed(marks.leg) ||
          (marks.crown && exposed(marks.crown))) return sample;
      // A shoulder, elbow, offset head or knee can peek out behind cover.
      // In this coordinate frame positive "side" points to screen-left.
      const bands=viewBands(target,Math.atan2(-dx,-dz),getMatch().state.objective);
      for (const i of [0,1,2,5]) {
        const band=bands[i], height=(band.top+band.bottom)/2;
        if (exposed(height,-band.left-.025) || exposed(height,-band.right+.025)) return sample;
      }
      return null;
    }
    return {reset, update, raycast, visiblePoint, seesSample, record, setShotTicks, rewindShot};
  };
})(globalThis);
