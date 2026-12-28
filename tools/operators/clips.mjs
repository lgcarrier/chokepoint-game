// The displayed frame for an action on the move is stage * steps + step.
// A completed reaction returns to the exact ready pose at the current stride.
import {firearms} from './firearms.mjs';

const locomotion={
  idle:[2,2.4],walk:[8,12],run:[8,15],crouch:[2,2.5],crouchWalk:[8,10],jump:[4,7],crouchJump:[4,7]
};
const cap=name=>name[0].toUpperCase()+name.slice(1);
export function performanceFor(skin,variant){
  const shield=variant.startsWith('ballistic_shield');
  const item=shield?'ballistic_shield':variant;
  const companion=shield?variant.slice(item.length+1)||'kron_p28':null;
  const knife=(companion||item)==='combat_knife';
  const actions={},rows=[];
  function clip(name,fps,count,pose,steps=1){
    actions[name]={row:rows.length,count,fps};
    if(steps>1)actions[name].strideCount=steps;
    for(let i=0;i<count;i++)rows.push({skin,item,companion,...pose(i%steps,Math.floor(i/steps))});
  }
  for(const raised of shield?[false,true]:[false]) {
    for(const [gait,[count,fps]] of Object.entries(locomotion)){
      const label=raised?'raised'+(gait==='idle'?'':cap(gait)):gait;
      clip(label,fps,count,(_,step)=>({gait,step,raised}));
    }
  }
  function action(event,count,fps){
    for(const [gait,[length,cadence]] of Object.entries(locomotion)){
      const steps=length===2?1:length;
      const name=gait==='idle'?event:gait+cap(event);
      clip(name,steps===1?fps:cadence,count*steps,(step,stage)=>{
        const ready=stage===1&&(event==='hit'||(!knife&&event.startsWith('fire')));
        return ready?{gait,step}:{gait,step,event,stage};
      },steps);
    }
  }
  action('hit',2,10);
  if(knife)action('fire',3,9);
  else if(shield||firearms[item]){
    action('fire',2,12);
    if(item==='moretti_twin_40')action('fireLeft',2,12);
    action('reload',3,3.3);
  }else if(item.endsWith('_grenade')){
    action('prime',1,1/.45);
    action('throw',2,2/.65);
  }
  if(item==='unarmed'||item==='defusal_kit'||item==='c4'){
    const reach=(event,count=2)=>clip(event,3.5,count,(_,stage)=>({
      gait:event==='objective'||event.endsWith('Kneeling')?'crouch':'idle',event,stage,step:stage
    }));
    reach('objective',3);
    if(item!=='c4')for(const level of ['LowStanding','Standing','RaisedKneeling','RaisedStanding'])
      reach('objective'+level);
    if(item==='unarmed'){
      reach('objectiveShelfStanding');
      reach('objectiveOverheadKneeling');
      clip('death',7,4,(_,stage)=>({event:'death',stage}));
    }
  }
  return {actions,rows};
}
