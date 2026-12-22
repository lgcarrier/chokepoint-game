// A harbour surface is numeric terrain, ordered paint layers and tyre marks.
// Shape-specific bounds limit both the canvas workload and the GPU uniforms.
function check(valid, field) {
  if (!valid) throw Error('Invalid cpmap/2 apron ' + field);
}
function fields(obj, keys) {
  return obj && typeof obj === 'object' && Object.getPrototypeOf(obj) === Object.prototype &&
    Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k));
}
const number = (v, min=-512, max=512) => Number.isFinite(v) && v >= min && v <= max;
const list = (a, max) => Array.isArray(a) && a.length <= max && Object.keys(a).length === a.length;
const vector = (a, n, min, max) => list(a,n) && a.length === n && a.every(v=>number(v,min,max));
const ordered = a => a.every((x,i)=>i===0 || x-a[i-1] >= 0.01);
const paint = value => value === 0 || value === 1;
const width = value => number(value,0.01,3);

function validMark(mark) {
  if (!list(mark,8)) return false;
  const [kind,a,b,c,d,e,f,g] = mark;
  if (kind === 'label') {
    return mark.length === 7 && typeof a === 'string' && /^[A-Z0-9 .-]{1,24}$/.test(a) &&
      number(b) && number(c) && number(d,0.1,6) && number(e,-6.29,6.29) && paint(f);
  }
  if (!number(a) || !number(b)) return false;
  if (kind === 'arrow') return mark.length === 5 && (c === 1 || c === -1) && paint(d);
  if (!number(c) || !number(d)) return false;
  const rectangle = c>a && d>b;
  switch (kind) {
    case 'line':
      return width(e) && paint(f) && (mark.length === 7 ||
        (mark.length === 8 && vector(g,2,0.1,128)));
    case 'frame':
      return mark.length === 7 && rectangle && width(e) && paint(f);
    case 'band':
      return mark.length === 6 && rectangle && paint(e);
    case 'ring':
      return mark.length === 7 && c>0 && d>0 && width(e) && paint(f);
    case 'hatch': {
      if (!rectangle || !paint(e)) return false;
      if (mark.length!==6 && !(mark.length===8 && number(f,0.1,64) && width(g))) return false;
      return (c-a + (d-b)) / (f ?? 1.1) <= 128;
    }
    default:
      return false;
  }
}

export function validateApron(data) {
  check(fields(data,['mask','area','plane','hull','eave','concrete','rutBounds','rutCenters','rutFades',
    'puddles','marks','tyrePairs','tyreCurves','scuffs']), 'fields');
  const {mask,area,plane,hull,eave,concrete,rutBounds,rutCenters,rutFades,puddles,
    marks,tyrePairs,tyreCurves,scuffs} = data;
  check(fields(mask,['x0','z0','size']) && number(mask.x0) && number(mask.z0) &&
    number(mask.size,4,512), 'wetness mask');
  check(fields(area,['x0','z0','w','h']) && number(area.x0) && number(area.z0) &&
    number(area.w,4,512) && number(area.h,4,512), 'paint area');
  check(vector(plane,4) && plane[0]>0 && plane[1]>0, 'plane');
  check(vector(hull,5) && hull.slice(2).every(v=>v>0), 'hull');
  check(vector(eave,4) && eave[1]>eave[0] && eave[2]>0, 'eave');
  check(vector(concrete,2) && ordered(concrete), 'concrete');
  check(vector(rutBounds,2) && ordered(rutBounds) && vector(rutCenters,4) &&
    vector(rutFades,4) && ordered(rutFades), 'ruts');
  check(list(puddles,64) && puddles.every(p=>vector(p,5) && number(p[2],0.01,128) &&
    number(p[3],0.01,128) && number(p[4],0,1)), 'puddles');
  check(list(marks,256) && marks.every(validMark), 'markings');
  check(list(tyrePairs,128) && tyrePairs.every(t=>vector(t,6) && number(t[5],0,1)), 'tyre tracks');
  check(list(tyreCurves,128) && tyreCurves.every(t=>vector(t,7) && number(t[6],0,1)), 'curved tracks');
  check(list(scuffs,256) && scuffs.every(t=>vector(t,6) && width(t[4]) && number(t[5],0,1)), 'scuffs');
  return data;
}

