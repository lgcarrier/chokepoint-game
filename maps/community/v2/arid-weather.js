// Dust is local to a set of entrances. The renderer accepts one light shaft.
// Lamps reference point lights in the already validated scene, in traversal order.
function check(condition, field) {
  if (!condition) throw Error('Invalid district arid ' + field);
}
const list=(array,max)=>Array.isArray(array) && array.length<=max &&
  Object.keys(array).length===array.length;
const shape=value=>list(value,6) && value.length===6 &&
  value.every(n=>Number.isFinite(n) && Math.abs(n)<=512);

export function validateWeather(data,root) {
  const keys=['sky','label','lamps','dust','volume'];
  if(data?.sky==='cirrus')keys.push('initial');
  check(data && Object.getPrototypeOf(data)===Object.prototype &&
    Object.keys(data).length===keys.length && keys.every(key=>Object.hasOwn(data,key)), 'fields');
  const {sky,label,lamps,dust,volume}=data;
  check(typeof label==='string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(label), 'label');
  check(sky==='clear'||sky==='wisps'||sky==='cirrus','sky');
  check(list(dust,24) && dust.every(area=>shape(area) &&
    area.slice(3).every(radius=>radius>0 && radius<=32)), 'dust');
  check(volume===null || (shape(volume) &&
    volume.slice(3).every((max,index)=>max>volume[index])), 'volume');
  check(list(lamps,64) && new Set(lamps).size===lamps.length &&
    lamps.every(id=>Number.isInteger(id) && id>=0 && id<64), 'lamps');
  if(sky==='cirrus'){
    check(list(data.initial,64)&&data.initial.length===lamps.length&&
      data.initial.every(pair=>list(pair,2)&&pair.length===2&&pair.every(Number.isFinite)&&
        pair[0]>=0&&pair[0]<=32&&pair[1]>=.05&&pair[1]<=64),'base lights');
  }
  if(root!==undefined) {
    const stack=[root],seen=new Set();
    let count=0;
    while(stack.length) {
      const node=stack.pop();
      check(node && !seen.has(node) && Array.isArray(node.children) &&
        seen.size+stack.length+node.children.length<65536, 'lamp graph');
      seen.add(node);
      if(node.kind==='PointLight')count++;
      stack.push(...node.children);
    }
    check(lamps.every(id=>id<count),'lamp reference');
  }
  return data;
}
