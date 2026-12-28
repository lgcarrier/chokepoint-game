// Paint one complete figure per unique performance key. An event's recovery
// can reference exactly the same drawing as a locomotion tick. Never merge
// two skins, weapons, handednesses, event stages or shield positions.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {skins,variants} from '../bake.mjs';
import {performanceFor} from '../clips.mjs';
import {CP_WEAPON_DATA} from '../../../engine/combat/arsenal.js';

export const base=fileURLToPath(new URL('../../../output/whole-operators/',import.meta.url));
export const root=join(base,'d8-roster');
export const elevations=['level','above','below','top','bottom'];
export const directions=view=>view==='top'||view==='bottom'?1:8;
export const slots=elevations.reduce((sum,view)=>sum+directions(view),0);
export const guns=Object.fromEntries(Object.entries(CP_WEAPON_DATA.guns).map(([id,g])=>[id,{name:g.name,category:g.category}]));
export {skins,variants};

const performances=new Map();
export function performance(skin,item){
  if(!skins.includes(skin)||!variants.includes(item))throw Error('Unknown loadout');
  const key=skin+'-'+item;
  if(performances.has(key))return performances.get(key);
  const {actions,rows}=performanceFor(skin,item);
  const unique=new Map(),aliases=[],clips={};
  for(const [clip,{row,count}] of Object.entries(actions)){
    const distinct=clips[clip]=[];
    for(let i=0;i<count;i++){
      const state=rows[row+i];
      const code=JSON.stringify([state.gait,state.step,!!state.raised,state.event,state.stage]);
      if(!unique.has(code)){
        unique.set(code,{clip,tick:i+1,state,ordinal:distinct.length,uses:[]});
        distinct.push(unique.get(code));
      }
      const pose=aliases[row+i]=unique.get(code);
      pose.uses.push({clip,tick:i+1});
    }
  }
  const result={key,skin,item,actions,aliases,clips,total:unique.size*slots};
  performances.set(key,result);
  return result;
}

export function resolvePose(skin,item,clip,elevation,dir,tick){
  const p=performance(skin,item);
  const action=Object.hasOwn(p.actions,clip)&&p.actions[clip];
  if(!action||!elevations.includes(elevation)||!Number.isInteger(dir)||dir<0||dir>=directions(elevation)||
    !Number.isInteger(tick)||tick<1||tick>action.count)throw Error('Unknown D8 pose');
  const pose=p.aliases[action.row+tick-1];
  const length=p.clips[pose.clip].length;
  const index=dir*length+pose.ordinal;
  const id=[p.key,pose.clip,elevation,Math.floor(index/16)+1].join('-');
  return {skin,item,clip:pose.clip,tick:pose.tick,elevation,dir,id,index:index%16,state:pose.state,uses:pose.uses};
}
export function job(id){
  const [skin,item,clip,elevation,part,...extra]=id.split('-');
  const p=performance(skin,item),poses=p.clips[clip];
  const start=(Number(part)-1)*16;
  if(extra.length||!Object.hasOwn(p.clips,clip)||!elevations.includes(elevation)||!(/^[1-9][0-9]*$/).test(part)||
    start>=poses.length*directions(elevation))throw Error('Unknown D8 sheet');
  const cells=[];
  for(let i=start;i<Math.min(start+16,poses.length*directions(elevation));i++){
    const pose=poses[i%poses.length];
    cells.push(resolvePose(skin,item,clip,elevation,Math.floor(i/poses.length),pose.tick));
  }
  return {id,skin,item,clip,elevation,cells};
}
export function* jobs({skin,item,clip,elevation}={}){
  for(const s of skin?[skin]:skins)for(const v of item?[item]:variants){
    const p=performance(s,v);
    for(const [action,poses] of Object.entries(p.clips)){
      if(clip&&action!==clip)continue;
      for(const view of elevation?[elevation]:elevations){
        const total=poses.length*directions(view);
        for(let i=0;i<total;i+=16)
          yield {id:[p.key,action,view,i/16+1].join('-'),count:Math.min(total-i,16)};
      }
    }
  }
}

// The existing Cold Front files stay in place. Use the exact paintings for
// equivalent recovery poses as well. Neither guides nor drafts count as art.
function pilotPath(cell,detail){
  const {skin,item,clip,tick,elevation,dir}=cell;
  if(skin!=='cold_front'||clip!=='crouchWalk'||!['moretti_twin_40','kestrel_m4_suppressed'].includes(item))return null;
  const level=elevation==='level';
  const location=join(base,level?'d8':'elevations');
  const name=join(level?'':elevation,item,dir+'-'+tick+'.png');
  if(!existsSync(join(location,'detail',name))||!existsSync(join(location,'frames',name)))return null;
  return join(location,detail?'detail':'frames',name);
}
function locate(cell,detail){
  const file=pilotPath(cell,detail)??join(root,'approved',cell.id,detail?'detail':'frames',cell.index+'.png');
  return existsSync(file)?file:null;
}
export function paintingPath(skin,item,clip,elevation,dir,tick,detail=true){
  try{return locate(resolvePose(skin,item,clip,elevation,dir,tick),detail);}
  catch{return null;}
}
// Preserve D's native crouch calibration. Reverse only the extra fit needed
// for long barrels at steep angles, using the same projection pivot.
export function compensation(state,scale){
  const nominal=state.gait==='crouchWalk'?.958:1;
  if(!(scale>0&&scale<=nominal))throw Error('Invalid D8 projection scale');
  return nominal/scale;
}

export function catalog(){
  const records=new Map();
  for(const skin of skins)for(const item of variants){
    const {key,actions,total}=performance(skin,item);
    records.set(key,{skin,item,actions,total,painted:0,ready:[]});
  }
  let painted=0;
  function include(cell,zoom=1){
    if(!locate(cell,true)||!locate(cell,false))return;
    const row=records.get(cell.skin+'-'+cell.item);
    for(const use of cell.uses){
      const key=[use.clip,cell.elevation,cell.dir,use.tick].join('/');
      row.ready.push(key);
      if(zoom!==1)(row.zoom??={})[key]=zoom;
    }
    row.painted++;
    painted++;
  }
  for(const item of ['moretti_twin_40','kestrel_m4_suppressed']){
    for(const {id} of jobs({skin:'cold_front',item,clip:'crouchWalk'}))
      for(const cell of job(id).cells)if(pilotPath(cell,true))include(cell);
  }
  const approved=join(root,'approved');
  if(existsSync(approved))for(const entry of readdirSync(approved,{withFileTypes:true})){
    if(!entry.isDirectory()||entry.name.startsWith('.'))continue;
    const {cells}=job(entry.name);
    const metadata=JSON.parse(readFileSync(join(approved,entry.name,'manifest.json'),'utf8'));
    if(metadata.id!==entry.name||metadata.cells.length!==cells.length)throw Error('Stale D8 sheet '+entry.name);
    for(const [i,cell] of cells.entries()){
      const saved=metadata.cells[i];
      if(saved.tick!==cell.tick||saved.dir!==cell.dir||JSON.stringify(saved.state)!==JSON.stringify(cell.state))
        throw Error('Mismatched D8 pose '+entry.name);
      if(!pilotPath(cell,true))include(cell,compensation(saved.state,saved.scale));
    }
  }
  const items=Array.from(records.values());
  return {skins,variants,elevations,guns,items,total:items.reduce((sum,i)=>sum+i.total,0),painted};
}
