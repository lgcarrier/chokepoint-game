// Sound events are fixed game cues. Maps provide locations and bounded
// timing values, never sample paths or executable callbacks.
const list=(a,n)=>Array.isArray(a)&&a.length<=n&&Object.keys(a).length===a.length;
const fields=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const between=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const point=p=>list(p,3)&&p.length===3&&p.every(v=>between(v,-512,512));

export function validateWeather(data,root) {
  const check=ok=>{if(!ok)throw Error('Invalid freight lighting or ambience')};
  check(fields(data,['lamps','hum','wind','triggers']));
  const {lamps,hum,wind,triggers}=data;
  check(list(lamps,256)&&lamps.every(point));
  for(const positions of [hum,wind])check(list(positions,32)&&positions.every(point));
  check(list(triggers,2));
  const names=new Set();
  for(const event of triggers){
    check(fields(event,['id','pos','min','max','delay','wait']));
    const {id,pos,min,max,delay,wait}=event;
    check((id==='jet'||id==='wren')&&!names.has(id)&&point(pos)&&point(min)&&point(max)&&
      min.every((n,i)=>n<max[i])&&between(wait,1,600)&&between(delay,0,Math.min(30,wait)));
    names.add(id);
  }
  if(root!==undefined){
    const pool=root?.children?.filter(o=>o.kind==='PointLight');
    check(pool?.length===4&&pool.every(o=>!o.late&&!o.cast&&between(o.distance,.05,32)));
  }
  return data;
}
