import {validateWebp} from './presentation.js';

// The animation controller indexes eight poses per direction. These are the
// only two rigs that it can drive, and the two elevation ladders it expects.
const rigs = {
  hound: {
    elevations:[-35,0,35,75],
    poses:['stand','walk0','walk1','walk2','walk3','brace','collapse','wreck']
  },
  gull: {
    elevations:[-82,-48,-16,16,48,82],
    poses:['hover0','hover1','hover2','hover3','lost0','lost1','lost2','lost3']
  }
};
const files = Object.entries(rigs).flatMap(([type,rig])=>rig.elevations.map(a=>type+'-'+a+'.webp'));

function check(test,what) {
  if (!test) throw Error('Invalid cpmap/2 solo sprites '+what);
}
function fields(obj,keys) {
  check(obj && Object.getPrototypeOf(obj)===Object.prototype &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k)),'fields');
}
const same = (a,expected) => Array.isArray(a) && a.length===expected.length && expected.every((v,i)=>a[i]===v);
const size = (x,limit) => Number.isInteger(x) && x>0 && x<=limit;

export function validateRobots(data) {
  fields(data,['atlas','sheets']);
  const {atlas,sheets}=data;
  fields(atlas,['cell','directions','types']);
  fields(atlas.types,Object.keys(rigs));
  fields(sheets,files);
  check(size(atlas.cell,512) && atlas.directions===12,'grid');
  let pixels=0;
  for (const [kind,rig] of Object.entries(rigs)) {
    const plan=atlas.types[kind];
    fields(plan,['span','center','elevations','poses','sheets']);
    check(Number.isFinite(plan.span) && plan.span>0 && plan.span<=5 &&
      Number.isFinite(plan.center) && Math.abs(plan.center)<=2,'registration');
    check(same(plan.poses,rig.poses) && same(plan.elevations,rig.elevations) &&
      Array.isArray(plan.sheets) && plan.sheets.length===rig.elevations.length,'poses');
    for (const [i,sheet] of plan.sheets.entries()) {
      fields(sheet,['width','height','file','frames']);
      const {width,height,file,frames}=sheet;
      check(file===kind+'-'+rig.elevations[i]+'.webp','sheet name');
      check(size(width,4096) && size(height,4096) &&
        (pixels+=width*height)<=56*1024*1024,'pixel budget');
      check(Array.isArray(frames) && frames.length===atlas.directions*rig.poses.length,'frame count');
      for (const frame of frames) {
        check(Array.isArray(frame) && frame.length===6 &&
          frame.every(n=>Number.isInteger(n) && n>=0),'frame');
        const [sx,sy,w,h,x,y]=frame;
        check(w>0 && h>0 && sx+w<=width && sy+h<=height &&
          x+w<=atlas.cell && y+h<=atlas.cell,'frame bounds');
      }
      validateWebp(sheets[file],2*1024*1024,width,height,'sprite sheet');
    }
  }
  return data;
}

export function robotAtlas(data) {
  validateRobots(data);
  // Sheet names are lookup keys only. Never turn package strings into URLs.
  const images=new Map(files.map(name=>[name,'data:image/webp;base64,'+data.sheets[name]]));
  return {
    atlas:data.atlas,
    sheet(filename) {
      check(images.has(filename),'unknown sheet');
      return images.get(filename);
    }
  };
}
