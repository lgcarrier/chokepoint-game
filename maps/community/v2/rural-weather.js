// The package only selects light sources, bounded fog values and optionally
// one small cubemap, captured by the engine at the start of the session.
function check(ok,field) {
  if(!ok)throw Error('Invalid district lighting '+field);
}
const fields=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype &&
  Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const index=v=>Number.isInteger(v)&&number(v,0,16383);
const list=(row,n)=>Array.isArray(row)&&row.length<=n&&Object.keys(row).length===row.length;
const vector=(row,n)=>list(row,n)&&row.length===n&&row.every(v=>number(v,-512,512));

export function validateWeather(data,root) {
  check(fields(data,['exterior','interior','lampGroup','lamps','probe','mist']),'fields');
  const {exterior,interior,lampGroup,lamps,probe,mist}=data;
  check(number(exterior,.1,4)&&number(interior,.1,4),'ambient');
  check(index(lampGroup)&&list(lamps,192)&&lamps.length>0&&lamps.every(row=>vector(row,8)&&
    row.slice(3,6).every(c=>number(c,0,2))&&number(row[6],0,24)&&number(row[7],.05,32)),'sources');
  check(mist===null || (vector(mist,2)&&number(mist[1],.1,64)),'mist');
  if(probe!==null) {
    check(fields(probe,['center','subject','group','refresh'])&&index(probe.subject)&&
      index(probe.group)&&new Set([lampGroup,probe.subject,probe.group]).size===3 &&
      vector(probe.center,3)&&vector(probe.refresh,6)&&
      probe.refresh.slice(3).every((v,i)=>v>probe.refresh[i]),'probe');
  }
  if(root!==undefined) {
    const group=index=>root?.children?.[index];
    const available=group(lampGroup);
    check(available?.kind==='Group'&&!available.late&&
      available.children.filter(c=>c.kind==='PointLight'&&!c.late).length===4, 'lamp group');
    if(probe) {
      const rig=group(probe.group);
      check(group(probe.subject)?.kind==='Group'&&!group(probe.subject).late&&rig?.kind==='Group'&&!rig.late&&
        rig.children.length===4&&rig.children.every((obj,i)=>!obj.late&&
        (i%2 ? obj.kind==='Object3D' : obj.kind==='SpotLight'&&obj.cast&&obj.target===i+1)), 'spotlights');
    }
  }
  return data;
}
