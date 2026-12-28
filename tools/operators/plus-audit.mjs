// node tools/operators/plus-audit.mjs [--cpp|--cppp|--cpppp] [--skin=gi_7] [item ...]
// Check the complete prefetch and fallback paths against the decoded pages.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pilotArgs} from './plus-bake.mjs';
import {variants} from './bake.mjs';
import {performanceFor} from './clips.mjs';
import {components,decode,gatherMasks} from './audit.mjs';

const {skin,variant,root,items}=pilotArgs();
const dir=root+'roster/';
const jobs=items.length?items:variants;
const report={skin,variant,items:jobs.length,cells:0,patches:0,maxTiles:0,pages:[],findings:[]};

// C+++ existed for two pilots only. Also check every production sheet
// against the physical ground plane, independent of any local pilot files.
const reference=variant==='cpppp'?'cppp':variant==='cppp'?'cpp':variant==='cpp'&&skin==='cold_front'?'plus':null;
function checkGround(name,i,frame,rows,anchor){
  const {gait,step}=rows[Math.floor(i/8)];
  if(!gait)return; // The painted fall has its own floor registration.
  assert(anchor[0]>=frame[1]&&anchor[0]<=frame[3]&&anchor[1]>=frame[2]&&anchor[1]<=frame[4],
    name+' satchel outside the sprite at '+i);
  const y=frame[4],error=name+' lower edge '+y+' at '+i;
  if(gait==='jump'||gait==='crouchJump'){
    if(step===3)assert.equal(y,118,error);
    else if(step===1)assert(y>=106&&y<=114,error);
    else assert(y>=114&&y<=118,error);
  }else if(gait==='run'&&step%4===3)assert(y>=116&&y<=118,error);
  else assert(y>=117&&y<=(gait==='crouch'?120:119.5),error);
}
function checkRegistration(name,kind,data,rows){
  const path=root+'../'+reference+'/roster/'+name+'.json';
  if(variant==='cpppp'&&!existsSync(path))return;
  const baseline=JSON.parse(readFileSync(path));
  // C++ only affects the boots. In C+++ and C++++ the head (and thus the
  // carry anchor) follows the chest. C++++ also changes the airborne tuck
  // and the projected bottom edge as a boot rolls over its heel or toe.
  function checkFloor(i,frame,refFrame){
    const {gait,step}=rows[Math.floor(i/8)];
    if(variant==='cpppp'){
      // On the fourth and eighth run keys both boots are off the ground.
      // Their bottom edge may lift relative to C+++ just as on a jump.
      if(((gait==='jump'||gait==='crouchJump')&&step<3)||(gait==='run'&&step%4===3)){
        assert(frame[4]<=refFrame[4],name+' flight below the baseline at '+i);
        return;
      }
      if(['walk','crouchWalk','run'].includes(gait)){
        assert(Math.abs(frame[4]-refFrame[4])<=1.5,name+' stride lower edge at '+i);
        return;
      }
    }
    assert.equal(frame[4],refFrame[4],name+' bottom edge at '+i);
  }
  if(kind==='motion'){
    assert.equal(data.cells.length,baseline.cells.length);
    for(const [j,[i,frame,,anchor]] of data.cells.entries()){
      const [refIndex,refFrame,,refAnchor]=baseline.cells[j];
      assert.equal(i,refIndex);
      if(variant==='cpp')assert.deepEqual(anchor,refAnchor);
      checkFloor(i,frame,refFrame);
    }
  }else{
    assert.deepEqual(data.grid,baseline.grid);
    if(variant==='cpp')assert.deepEqual(data.satchelAnchors,baseline.satchelAnchors);
    if(kind==='level')for(const [i,frame] of data.frames.entries())
      checkFloor(i,frame,baseline.frames[i]);
  }
}

async function page(name,kind,rows,offset=0){
  const json=dir+name+'.json',webp=dir+name+'.webp';
  const data=JSON.parse(readFileSync(json));
  assert.equal(data.image,name+'.webp');
  if(reference)checkRegistration(name,kind,data,rows);
  if(kind==='motion'){
    if(data.shared!==undefined){
      assert(variant==='cpppp'&&Array.isArray(data.shared)&&data.shared.length<=offset);
      assert.equal(new Set(data.shared).size,data.shared.length,'Duplicate shared tiles');
      gatherMasks(data.shared,offset);
      offset=data.shared.length;
    }
    assert.equal(data.baseCount,offset);
  }
  const count=await decode(webp,offset);
  const sha256=createHash('sha256').update(readFileSync(json)).update(readFileSync(webp)).digest('hex');
  report.pages.push({name,kind,bytes:statSync(json).size+statSync(webp).size,pixels:count*1024,sha256});
  return {data,limit:count+offset};
}
function check(name,index,frame,tile,anchor,limit){
  assert.equal(typeof tile,'string');
  const [[,,w,h],x,y,r,b,[ox,oy]]=frame;
  assert(w>0&&w<=384&&h>0&&h<=256&&w===2*(r-x)&&h===2*(b-y));
  assert(ox>=0&&oy>=0&&ox<16&&oy<16&&anchor.length===2&&anchor.every(Number.isFinite));
  const codes=Buffer.from(tile,'base64');
  const {body,parts}=components(codes,w,h,ox,oy,limit);
  assert(body>0,'Empty '+name+' '+index);
  if(parts.length)report.findings.push({name,index,parts});
  let high=0;
  for(let j=0;j<codes.length;j+=2)high=Math.max(high,codes.readUInt16LE(j));
  return high;
}

for(const item of jobs){
  const name=skin+'-'+item;
  const {rows,actions}=performanceFor(skin,item);
  if(actions.death)actions.death.fps=7.5;
  for(const kind of ['level','top','bottom']){
    const level=kind==='level',key=level?name:name+'.'+kind;
    const {data,limit}=await page(key,kind,rows);
    const {grid,frames,tiles,satchelAnchors}=data;
    assert.deepEqual(grid.actions,actions);
    assert.equal(grid.columns,level?8:1);
    assert.equal(grid.rows,rows.length);
    for(const ar of [frames,tiles,satchelAnchors])assert.equal(ar.length,grid.columns*grid.rows);
    let high=0;
    for(const [i,tile] of tiles.entries()){
      if(level&&variant==='cpppp')checkGround(key,Number.isInteger(tile)?tile:i,frames[i],rows,satchelAnchors[i]);
      if(Number.isInteger(tile)){
        assert(tile>=0&&tile<i&&typeof tiles[tile]==='string');
        assert.deepEqual(frames[i],frames[tile]);
        assert.deepEqual(satchelAnchors[i],satchelAnchors[tile]);
      }else high=Math.max(high,check(key,i,frames[i],tile,satchelAnchors[i],limit));
    }
    report.cells+=tiles.length;
    if(!level)continue;
    assert.deepEqual(grid.poles,['top','bottom']);
    assert.equal(grid.supplement,name+'.motion.json');
    report.maxTiles=Math.max(report.maxTiles,high);
    const extra=await page(name+'.motion','motion',rows,high);
    high=0;
    const expected=new Set();
    for(const [row,state] of rows.entries()){
      if(!['hit','reload'].includes(state.event)||['idle','crouch'].includes(state.gait))continue;
      const clip=state.gait.startsWith('crouch')?(state.event==='hit'?'crouchHit':'crouchReload'):state.event;
      for(let dir=0;dir<8;dir++){
        const i=row*8+dir;
        assert.equal(tiles[i],(actions[clip].row+state.stage)*8+dir,'Wrong cold-cache fallback '+key+' '+i);
        expected.add(i);
      }
    }
    for(const [i,frame,codes,anchor] of extra.data.cells){
      assert(expected.delete(i),'Duplicate or wrong row in '+key+' '+i);
      if(variant==='cpppp')checkGround(key+'.motion',i,frame,rows,anchor);
      high=Math.max(high,check(name+'.motion',i,frame,codes,anchor,extra.limit));
      report.patches++;
    }
    assert.equal(expected.size,0);
    report.maxTiles=Math.max(report.maxTiles,high);
  }
}
const {pages,findings,...summary}=report;
const suffix=(skin==='cold_front'?'':'-'+skin)+(items.length?'-subset':'');
writeFileSync(root+'audit'+suffix+'.json',JSON.stringify(report,null,2)+'\n');
console.log({...summary,pages:pages.length,findings:findings.length});
if(findings.length)process.exitCode=1;
