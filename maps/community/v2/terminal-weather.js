// Bounded triangle lists, with a separate budget for the work performed by
// the coverage and roof rasterizer at its largest supported resolution.
import {validateApron} from './harbor-apron.js';

function check(ok, key) {
  if (!ok) throw Error('Invalid cpmap/2 terminal ' + key);
}
const number = (v,min,max)=>Number.isFinite(v) && v>=min && v<=max;
const list = (values,min,max)=>Array.isArray(values) && values.length<=90000 &&
  values.length%9===0 && Object.keys(values).length===values.length && values.every(v=>number(v,min,max));

export function validateWeather(data) {
  const keys=['apron','positions','shelters','seaY','shoreline','eastZ','westZ','rain','name'];
  check(data && typeof data==='object' && Object.getPrototypeOf(data)===Object.prototype &&
    Object.keys(data).length===keys.length && keys.every(k=>Object.hasOwn(data,k)),'fields');
  const {apron,positions,shelters,seaY,shoreline,eastZ,westZ,rain,name}=data;
  validateApron(apron);
  check(!apron.marks.length && !apron.tyrePairs.length && !apron.tyreCurves.length &&
    !apron.scuffs.length, 'pavement layers');
  check(typeof name==='string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(name),'label');
  check(number(shoreline,1,512) && number(seaY,-32,-0.01) && number(eastZ,-512,512) &&
    number(westZ,-512,512) && number(rain,0,1),'water');
  check(list(positions,-512,512) && positions.length>0 && list(shelters,-512,512),'geometry');
  const scale=1024/apron.mask.size;
  let cells=0;
  for(const positions of [data.positions,shelters]) {
    for(let i=0;i<positions.length;i+=9) {
      const extent=j=>Math.max(positions[j],positions[j+3],positions[j+6])-
        Math.min(positions[j],positions[j+3],positions[j+6]);
      cells+=(2+extent(i)*scale)*(2+extent(i+2)*scale);
      check(cells<=8000000,'raster budget');
    }
  }
  return data;
}
