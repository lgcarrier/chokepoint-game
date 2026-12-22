// The game owns the lamp pool, the two ambient sounds and their ranges.
// Map data only locates sources and selects bounded, numeric light settings.
const list=(a,n)=>Array.isArray(a)&&a.length<=n&&Object.keys(a).length===a.length;
const between=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const rgb=v=>Number.isInteger(v)&&between(v,0,0xffffff);
const point=p=>p.slice(0,3).every(x=>between(x,-512,512));

export function validateWeather(data,root) {
  const check=ok=>{if(!ok)throw Error('Invalid interior lighting')};
  check(data&&Object.getPrototypeOf(data)===Object.prototype&&Object.keys(data).length===5&&
    ['fixtures','ambient','bounce','light','idle'].every(k=>Object.hasOwn(data,k)));
  const {fixtures,ambient,bounce,light,idle}=data;
  check(list(fixtures,256)&&fixtures.length>0&&fixtures.every(p=>list(p,3)&&p.length===3&&point(p)));
  check(list(ambient,16)&&ambient.every(p=>list(p,4)&&p.length===4&&point(p)&&typeof p[3]==='boolean'));
  check(list(bounce,3)&&bounce.length===3&&rgb(bounce[0])&&rgb(bounce[1])&&between(bounce[2],.01,3));
  check(rgb(idle)&&list(light,4)&&light.length===4&&light.slice(0,3).every(x=>between(x,0,2))&&
    between(light[3],0,12));
  if(root!==undefined) {
    const pool=root?.children?.filter(o=>o.kind==='PointLight');
    check(pool?.length===Math.min(4,Math.max(2,fixtures.length))&&
      pool.every(o=>!o.cast&&!o.late&&o.distance>0&&o.distance<=32));
  }
  return data;
}
