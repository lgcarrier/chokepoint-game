// A fixed pool shades each view. The number of fixtures in the building
// does not increase the renderer's per-pixel light count.
const list=(a,n)=>Array.isArray(a)&&a.length<=n&&Object.keys(a).length===a.length;
const between=(v,low,high)=>Number.isFinite(v)&&v>=low&&v<=high;
const vector=(a,min,max)=>list(a,3)&&a.length===3&&a.every(n=>between(n,min,max));

export function validateWeather(data,root) {
  const check=ok=>{if(!ok)throw Error('Invalid hillside lighting')};
  check(data&&Object.getPrototypeOf(data)===Object.prototype&&Object.keys(data).length===5&&
    ['sources','color','power','radius','fade'].every(k=>Object.hasOwn(data,k)));
  const {sources,color,power,radius,fade}=data;
  check(list(sources,256)&&sources.length>0&&sources.every(p=>vector(p,-512,512)));
  check(vector(color,0,2)&&between(power,0,24)&&between(radius,.05,32)&&between(fade,.05,radius));
  if(root!==undefined){
    const lamps=root?.children?.filter(o=>o.kind==='PointLight');
    check(lamps?.length===4&&lamps.every(o=>!o.late&&!o.cast&&between(o.distance,.05,32)));
  }
  return data;
}
