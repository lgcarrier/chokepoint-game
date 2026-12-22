// Installation-time preflight for validated cpmap/2 solids, in metres.
// A half navigation cell is short enough to sample every Furnace stair tread.
// The running game still builds its own graph and checks capsule movement.
const CELL = .375, RADIUS = .32, HEIGHT = 1.8, STEP = .42, EPS = 1e-6;

function contains({min,max}, x,z) {
  return min[0] <= x && x <= max[0] && min[2] <= z && z <= max[2];
}

function touches({min,max}, x,z) {
  const dx = Math.max(min[0]-x, 0, x-max[0]);
  const dz = Math.max(min[2]-z, 0, z-max[2]);
  return dx*dx + dz*dz < RADIUS*RADIUS - EPS;
}

// Resolve the highest support from the same 10 cm probe as the game. A
// raised floor finish can sit just above the nominal height of a post.
function standingPoint(brushes, point) {
  const [x,nominal,z] = point;
  const supports = brushes.filter(b => Math.abs(b.max[1]-nominal) <= .1+EPS);
  const y = Math.max(...supports.filter(b=>contains(b,x,z)).map(b=>b.max[1]));
  for (const [dx,dz] of [[0,0],[RADIUS,0],[-RADIUS,0],[0,RADIUS],[0,-RADIUS]]) {
    if (!supports.some(b => contains(b,x+dx,z+dz))) {
      throw new Error('Unsupported position at ' + point.join(', '));
    }
  }
  if (brushes.some(b => b.max[1] > y+EPS && b.min[1] < y+HEIGHT-EPS && touches(b,x,z))) {
    throw new Error('Obstructed position at ' + point.join(', '));
  }
  return [x,y,z];
}

export function validateRoutes(brushes, targets) {
  if (!targets.length || !brushes.length) throw new Error('Missing route positions or solids');
  const points = targets.map(point=>standingPoint(brushes,point));

  const x0 = Math.min(...brushes.map(b=>b.min[0])), z0 = Math.min(...brushes.map(b=>b.min[2]));
  const sizeX = Math.max(...brushes.map(b=>b.max[0])) - x0;
  const sizeZ = Math.max(...brushes.map(b=>b.max[2])) - z0;
  if (sizeX > 80+EPS || sizeZ > 80+EPS) throw new Error('Route grid exceeds map bounds');

  // One empty cell on every side prevents horizontal wrapping. Each column
  // holds a linked list of usable floor levels, including those under bridges.
  const width = Math.ceil(sizeX/CELL)+2, depth = Math.ceil(sizeZ/CELL)+2;
  const columns = new Array(width*depth);
  // Rasterize only the spans a box touches, one row at a time. Use a
  // conservative square footprint here: rounded corners could miss a narrow
  // opening between adjacent samples on the four-neighbour grid.
  const spans = brushes.map(box => ({
    box,
    first: Math.max(1,Math.ceil((box.min[0]-RADIUS+EPS-x0)/CELL+.5)),
    last: Math.min(width-2,Math.floor((box.max[0]+RADIUS-EPS-x0)/CELL+.5)),
  })).sort((a,b)=>b.box.max[1]-a.box.max[1]);
  const band = Array.from({length:width},()=>[]);
  const sizes = new Uint16Array(width), nearby = [];
  for (let row=1; row<depth-1; row++) {
    const z = z0+(row-.5)*CELL;
    sizes.fill(0);
    for (const {box,first,last} of spans) {
      if (z <= box.min[2]-RADIUS+EPS || z >= box.max[2]+RADIUS-EPS) continue;
      for (let col=first; col<=last; col++) band[col][sizes[col]++] = box;
    }
    for (let col=1; col<width-1; col++) {
      const x = x0+(col-.5)*CELL, index = row*width+col;
      // Sweep from the highest surface down. A step next to our feet may
      // touch the radius until it becomes too high to climb. A solid directly
      // over the centre always limits headroom. Visit each nearby box once.
      let ceiling = Infinity, pending = 0, count = 0;
      for (let i=0; i<sizes[col]; i++) {
        const box = band[col][i];
        const y = box.max[1];
        while (pending < count && nearby[pending].max[1] > y+STEP+EPS) {
          ceiling = Math.min(ceiling,nearby[pending++].min[1]);
        }
        if (contains(box,x,z)) {
          if (ceiling >= y+HEIGHT-EPS) columns[index] = {index,y,next:columns[index],seen:false};
          ceiling = Math.min(ceiling,box.min[1]);
        } else nearby[count++] = box;
      }
    }
  }

  function locate(point) {
    const [x,y,z] = point;
    // A legal point right beside a wall can round to a blocked cell. Attach
    // only to its own floor inside the footprint we checked above.
    const u = (x-x0)/CELL+.5, v = (z-z0)/CELL+.5;
    for (const row of [Math.floor(v),Math.ceil(v)]) {
      for (const col of [Math.floor(u),Math.ceil(u)]) {
        if (Math.hypot(col-u,row-v)*CELL > RADIUS+EPS) continue;
        for (let node=columns[row*width+col]; node; node=node.next) {
          if (Math.abs(node.y-y) <= EPS) return node;
        }
      }
    }
    throw new Error('No standing route at ' + point.join(', '));
  }
  const nodes = points.map(locate);
  const queue = [nodes[0]], offsets = [-1,1,-width,width];
  queue[0].seen = true;
  for (let i=0; i<queue.length; i++) {
    const {index,y} = queue[i];
    for (const offset of offsets) {
      for (let node=columns[index+offset]; node; node=node.next) {
        if (node.seen || Math.abs(node.y-y) > STEP+EPS) continue;
        node.seen = true;
        queue.push(node);
      }
    }
  }
  const missed = nodes.findIndex(node=>!node.seen);
  if (missed !== -1) throw new Error('Disconnected position at ' + targets[missed].join(', '));
}
