// Browser reference for the offline Frimas simulation. Serve a built game first.
// node tools/frimas-reference.cjs --out output/playwright/frimas/reference
// Optional CHOKEPOINT_URL, --seeds 1,18, --ml-seeds 18, --compare <reference-dir>.
// Use --visual and/or --timing separately from the seed sweep for 1080p QA.
// --match plays to matchEnd for seed 18. Select --ml-seeds 18 to test V3-B.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {parseArgs} = require('node:util');

// Serialize the same projection in Node and in Chromium. The simulation rotates
// its event buffer at 256 entries. Consume new events on every tick by identity.
function createTrace() {
  const events = [], snapshots = [], rounds = [], equipment = [];
  let last, end;
  const fixed = value => {
    if (!Number.isFinite(value)) throw Error('Non-finite gameplay value');
    return Math.round(value * 1000) / 1000 || 0;
  };
  const xyz = point => point ? [fixed(point.x),fixed(point.y),fixed(point.z)] : null;
  function record(tick,state) {
    const journal = state.events;
    if (journal.at(-1)!==last) {
      const first = last ? journal.lastIndexOf(last)+1 : 0;
      if (last && !first) throw Error('Event trace overflow');
      for (let i=first; i<journal.length; i++) {
        const {time,position,direction,impactGroup,...event} = journal[i];
        if (position) event.position = xyz(position);
        if (direction) event.direction = xyz(direction);
        if (event.distance!=null) event.distance = fixed(event.distance);
        if (event.amount!=null) event.amount = fixed(event.amount);
        events.push({tick,...event});
      }
      last = journal.at(-1);
    }
    const {winner,reason,score,phase,players,objective:o} = state;
    if (tick%60===0 || phase!==snapshots.at(-1)?.phase) {
      snapshots.push({tick,phase,remaining:fixed(state.remaining),carrier:o.carrier,site:o.site,
        bomb:xyz(o.position || o.dropped),actor:o.actor??null,progress:fixed(o.progress),
        players:players.map(p=>({id:p.id,position:xyz(p.position),hp:fixed(p.health),
          armor:fixed(p.armor),money:p.money,weapon:p.weapon,ammo:p.ammo[p.weapon]?.ammo??0,
          kit:!!p.hasDefusalKit,crouching:!!p.crouching}))});
    }
    if (phase==='roundEnd' && rounds.at(-1)?.round!==state.round) {
      rounds.push({round:state.round,tick,winner,reason,score:{...score}});
    }
    if (phase==='matchEnd') end={ticks:tick,score:{...score}};
  }
  return {
    record,
    equipment,
    onEquipment(tick, name, e) {
      equipment.push({tick,name,id:e.id??null,type:e.type??null,ownerId:e.ownerId??null,
        surface:e.surface??null,position:xyz(e.position),velocity:xyz(e.velocity)});
    },
    result() {
      if (rounds.length!==1) throw Error('Expected one completed round');
      const {tick:ticks,winner,reason,score}=rounds[0];
      return {ticks,winner,reason,score,snapshots,events};
    },
    matchResult() {
      if (!end) throw Error('Match did not finish');
      return {...end,rounds,snapshots,events};
    },
  };
}
module.exports = {createTrace};

async function load(browser,base,seed,policy,mode='trace') {
  const viewport = mode==='trace' ? {width:960,height:540} : {width:1920,height:1080};
  const page = await browser.newPage({viewport,deviceScaleFactor:1,locale:'en-CA'});
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if (m.type()==='error') errors.push(m.text());});
  page.on('response',r=>{if (r.status()>=400) errors.push(r.status()+' '+r.url());});
  const url = new URL('chokepoint.html',base);
  url.search = new URLSearchParams({map:'frontenac',variant:'defusal',seed,dbg:1,
    spectator:1,manual:1,cam:'fpv',q:mode==='trace'?'low':'high',dynres:0,rules:'chokepoint',
    bots:'tactical',policy,layer:'coastal-wind',hour:12});
  try {
    if (mode==='trace') await page.addInitScript({content:'window.createFrimasTrace = '+createTrace.toString()});
    if (mode==='visual') {
      // Match the seed and frame interval for particles and weather as well as gameplay.
      await page.addInitScript(()=>{
        let seed=99;
        Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      });
      url.searchParams.set('dt',String(1/60));
    }
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || window.__spectator?.state().active && window.__G.matchQA.manual);
    const initial = await page.evaluate(async()=>{
      if (window.__fatal) throw Error(window.__fatal);
      const view = window.__spectator;
      view.draw();
      await view.ready();
      const s = view.state(), g = window.__G;
      return {tick:s.tick,phase:s.phase,count:s.roster.length,mode:s.gameMode,seed:s.seed,
        build:window.CPGameplayBuild,policy:g.botPolicy.mode,model:g.botPolicy.diagnostics().model??null};
    });
    assert.equal(initial.mode,'defusal');
    assert.equal(initial.tick,0);
    assert.equal(initial.seed,seed);
    assert.equal(initial.count,10);
    assert.equal(initial.phase,'freeze');
    assert.equal(initial.policy,policy);
    return {page,errors,initial,url};
  } catch (err) {
    await page.context().close();
    throw err;
  }
}

async function play(browser,base,seed,policy,fullMatch) {
  const {page,initial,errors} = await load(browser,base,seed,policy);
  try {
    const data = await page.evaluate(async fullMatch=>{
      const view = window.__spectator, g = window.__G, match = g.matchRounds;
      const trace = window.createFrimasTrace();
      // Grenade motion uses the equipment event bus, outside the match journal.
      const {equipment}=trace;
      let tick=0;
      if (fullMatch) {
        for (const name of ['pin','throw','bounce','detonate','smokeEnd']) {
          g.events.on('equipment:'+name, e=>trace.onEquipment(tick,name,e));
        }
      }
      trace.record(0,match.state);
      const start = performance.now();
      const maxRounds=fullMatch?30:1;
      const roundCosts=[];
      for (tick=1; tick<=60*180*maxRounds; tick++) {
        view.step(1);
        trace.record(tick,match.state);
        if (match.state.phase==='roundEnd' && roundCosts.length<match.state.round) {
          roundCosts.push(match.diagnostics().cpu);
          if (!fullMatch) break;
        }
        if (match.state.phase==='matchEnd') break;
        if (fullMatch && tick%600===0) await new Promise(resolve=>setTimeout(resolve,0));
      }
      const elapsedMs = performance.now()-start;
      const {botMode} = match.diagnostics();
      const cpu = {cognitionMs:0,movementMs:0,combatMs:0};
      for (const cost of roundCosts) for (const key of Object.keys(cpu)) cpu[key]+=cost[key];
      return {trace:fullMatch ? trace.matchResult() : trace.result(),...(fullMatch?{equipment}:{}),
        elapsedMs,cpu,botMode,policyStats:g.botPolicy.diagnostics(),
        errors:window.__errors,loop:g.matchQA.errors};
    },fullMatch);
    assert.deepEqual([...errors,...data.errors],[]);
    assert.ok(!Object.values(data.loop).some(Boolean));
    assert.equal(data.botMode,'tactical');
    assert.equal(data.policyStats.mode,policy);
    if (policy==='ml') assert.ok(data.policyStats.applied>0 && data.policyStats.peakBatch===10);
    if (fullMatch) {
      const {score,rounds}=data.trace;
      assert.equal(score.OPS+score.MRC,rounds.length);
      assert.ok(Math.max(score.OPS,score.MRC)===16 || rounds.length===30);
      assert.equal(data.trace.events.filter(e=>e.type==='sideswap').length,1);
    } else {
      assert.ok(['OPS','MRC'].includes(data.trace.winner));
      assert.equal(data.trace.score[data.trace.winner],1);
    }
    return {...initial,browser:browser.version(),...data};
  } finally { await page.context().close(); }
}

async function capture(browser,base,args) {
  const {page,errors,initial,url} = await load(browser,base,1,'scripted','visual');
  try {
    // Fixed ticks from the current seed-1 combat reference. No teleports or forced outcomes.
    const samples = [[180,'OPS-0','spawn'],[600,'MRC-2','approach'],[840,'OPS-1','boardwalk'],
      [1137,'MRC-1','shot'],[1840,'MRC-1','ballroom'],[2100,'MRC-1','plant']];
    const frames = [];
    for (const [tick,id,name] of samples) {
      const {png,...frame} = await page.evaluate(async ({tick,id})=>{
        const v=window.__spectator,g=window.__G;
        v.setHUD(false);
        v.step(tick-v.state().tick);
        if (!v.follow(id)) throw Error('Actor unavailable at '+tick);
        v.draw();
        await v.ready();
        for (let i=0;i<4;i++) v.draw();
        const world=g.renderer.domElement, arms=document.querySelector('canvas.spectator-weapon');
        const canvas=document.createElement('canvas');
        canvas.width=world.width;
        canvas.height=world.height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(world,0,0);
        const pixels=context=>context.getImageData(0,0,world.width,world.height).data;
        const backdrop=pixels(ctx);
        ctx.drawImage(arms,0,0);
        const overlay=pixels(arms.getContext('2d'));
        const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
          .map(n=>n.toString(16).padStart(2,'0')).join('');
        let ink=0;
        for(let i=3;i<overlay.length;i+=4) if(overlay[i]>128) ink++;
        const s=v.state();
        return {tick:s.tick,actor:s.target,pose:s.pose,weapon:arms.dataset.weapon,frame:arms.dataset.frame,
          quality:g.quality.name,size:[world.width,world.height],ink,hidden:arms.hidden,
          world:await hash(backdrop),arms:await hash(overlay),png:canvas.toDataURL('image/png').split(',')[1],
          errors:[...window.__errors,...Object.keys(g.matchQA.errors)]};
      },{tick,id});
      assert.equal(frame.tick,tick);
      assert.equal(frame.actor,id);
      assert.deepEqual(frame.size,[1920,1080]);
      assert.ok(frame.ink>5000 && !frame.hidden);
      assert.deepEqual(frame.errors,[]);
      if (name==='shot') assert.match(frame.frame,/^fire\//);
      if (name==='plant') assert.match(frame.frame,/^plant\//);
      await fs.writeFile(path.join(args.out,name+'.png'),Buffer.from(png,'base64'));
      frames.push({name,...frame});
    }
    assert.deepEqual(errors,[]);
    const result={...initial,params:url.search,browser:browser.version(),frames};
    await fs.writeFile(path.join(args.out,'visual.json'),JSON.stringify(result,null,2)+'\n');
    if (args.compare) {
      const reference=JSON.parse(await fs.readFile(path.join(args.compare,'visual.json'),'utf8'));
      assert.deepEqual(frames,reference.frames);
    }
    console.log(frames.length,'Frimas views',args.compare?'matched':'captured');
  } finally { await page.context().close(); }
}

async function measure(browser,base,args) {
  const {page,errors,initial,url} = await load(browser,base,1,'scripted','timing');
  try {
    const result=await page.evaluate(async()=>{
      const g=window.__G,v=window.__spectator;
      const gl=g.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
      const quality=()=>[g.quality.name,gl.drawingBufferWidth,gl.drawingBufferHeight];
      const samples=[],settings=new Set();
      v.follow('OPS-1');
      v.manual(false);
      const warmupMs=5000,durationMs=30000;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const start=await frame();
      let previous=start,last=window.__frames;
      while (previous-start<warmupMs+durationMs) {
        const now=await frame();
        if (document.hidden || gl.isContextLost() || !v.state().active) throw Error('Interrupted timing run');
        if (now-start>warmupMs+durationMs+1000) throw Error('No frames during timing run');
        if (last===window.__frames) continue;
        last=window.__frames;
        settings.add(JSON.stringify(quality()));
        if (previous-start>=warmupMs) samples.push(now-previous);
        previous=now;
      }
      v.manual(true);
      const totalMs=samples.reduce((a,b)=>a+b,0);
      samples.sort((a,b)=>a-b);
      const p=q=>samples[Math.ceil(q*samples.length)-1];
      return {warmupMs,durationMs,totalMs,frames:samples.length,fps:1000*samples.length/totalMs,
        p50Ms:p(.50),p95Ms:p(.95),p99Ms:p(.99),settings:[...settings].map(x=>JSON.parse(x)),
        renderer:gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
        errors:[...window.__errors,...Object.keys(g.matchQA.errors)]};
    });
    assert.deepEqual([...errors,...result.errors],[]);
    assert.deepEqual(result.settings,[['high',1920,1080]]);
    assert.ok(result.frames>1);
    await fs.writeFile(path.join(args.out,'timing.json'),JSON.stringify(
      {...initial,params:url.search,browser:browser.version(),...result},null,2)+'\n');
    console.log(result);
  } finally { await page.context().close(); }
}

async function main() {
  const {values:args} = parseArgs({options:{
    out:{type:'string',default:'output/playwright/frimas/candidate'},
    compare:{type:'string'},seeds:{type:'string'},'ml-seeds':{type:'string'},
    visual:{type:'boolean'},timing:{type:'boolean'},match:{type:'boolean'},
  }});
  const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
  function seeds(value) {
    if (value==='') return [];
    const list = value.split(',').map(Number);
    assert.ok(list.every(x=>Number.isInteger(x)&&x>0&&x<=0xffffffff),'Expected positive 32-bit seeds');
    return list;
  }
  const sweep = !args.visual && !args.timing && args.seeds===undefined && args['ml-seeds']===undefined;
  const runs = {scripted:sweep ? (args.match?[18]:Array.from({length:30},(_,i)=>i+1)) : seeds(args.seeds??''),
    ml:seeds(sweep&&!args.match?'18,1,2':args['ml-seeds']??'')};
  if (args.compare) assert.notEqual(path.resolve(args.compare),path.resolve(args.out));
  await fs.mkdir(args.out,{recursive:true});
  const browser = await require('playwright').chromium.launch(process.env.CHROME_EXECUTABLE
    ? {executablePath:process.env.CHROME_EXECUTABLE} : {channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    if (args.visual) await capture(browser,base,args);
    if (args.timing) await measure(browser,base,args);
    for (const [policy,list] of Object.entries(runs)) {
      for (const seed of list) {
        const result = await play(browser,base,seed,policy,!!args.match);
        const file = (args.match?'match-':'')+policy+'-'+seed+'.json';
        await fs.writeFile(path.join(args.out,file),JSON.stringify(result)+'\n');
        const {ticks,score,events} = result.trace;
        console.log({policy,seed,ticks,score,events:events.length,ms:Math.round(result.elapsedMs)});
        if (args.compare) {
          const reference = JSON.parse(await fs.readFile(path.join(args.compare,file),'utf8'));
          assert.equal(result.model,reference.model);
          assert.deepEqual(result.trace,reference.trace,'Gameplay changed: '+file);
          if (args.match) assert.deepEqual(result.equipment,reference.equipment,'Grenades changed: '+file);
        }
      }
    }
  } finally { await browser.close(); }
}
if (require.main===module) main().catch(err=>{console.error(err);process.exitCode=1;});
