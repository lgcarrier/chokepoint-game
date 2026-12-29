// Stable row IDs are shared by simulation, snapshots, renderer and rewind.
// Clip rows in a sheet are local. Only the compact ID crosses the wire.
import {actions,sheets} from './operator-data.js';

const byVariant=new Map(),frames=[],base=[];
for(const [variant,index,start] of sheets){
  const clips=actions[index];
  byVariant.set(variant,{clips,start});
  for(const [clip,{row,count,strideCount}] of Object.entries(clips)){
    for(let frame=0;frame<count;frame++){
      const id=start+row+frame;
      frames[id]={variant,clip,frame};
      // The level page reuses stationary action keys until the optional
      // moving reaction page is present. Hit stage two is the ready gait.
      const stage=strideCount && Math.floor(frame/strideCount);
      const deferred=strideCount && (clip.endsWith('Reload') || (clip.endsWith('Hit') && stage===0));
      const action=clip.endsWith('Reload')?'reload':'hit';
      const pose=clip.startsWith('crouch')?'crouch'+action[0].toUpperCase()+action.slice(1):action;
      base[id]=deferred?start+clips[pose].row+stage:id;
    }
  }
}
export function operatorClips(variant){return byVariant.get(variant)?.clips;}
export function operatorRow(variant,clip,frame){
  const sheet=byVariant.get(variant),action=sheet?.clips[clip];
  if(Number.isInteger(frame)&&frame>=0&&frame<action?.count)return sheet.start+action.row+frame;
}
export const operatorFrameInfo=row=>frames[row];
export const operatorBaseRow=row=>base[row];
