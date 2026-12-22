// CHOKEPOINT_URL serves the official V2 pilot. Set CHOKEPOINT_REFERENCE to
// compare with a frozen original, CHOKEPOINT_INSTALL to exercise an installed
// .cpmap instead of the official map, CHOKEPOINT_REPORT to retain full traces.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createHash } = require('node:crypto');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { join } = require('node:path');

const reference = process.env.CHOKEPOINT_REFERENCE;
const candidate = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';
const output = process.env.CHOKEPOINT_REPORT;
const install = process.env.CHOKEPOINT_INSTALL;
const official = '/maps/official/furnace/';
const matches = [
  {seed:3,site:'A',winner:'MRC',reason:'elimination'},
  {seed:18,site:'B',winner:'OPS',reason:'bomb defused'},
];

// Sample the full tactical team match first. No scripted decisions, position
// overrides or navigation probes are allowed to affect the round under test.
async function liveMatch() {
  const { __G: game, __spectator: observer } = window;
  const state = game.matchRounds.state;
  observer.manual(true);
  observer.draw();
  await observer.ready();
  const trajectory = [];
  const events = [];
  const phases = new Set();
  const pos = point => [point.x,point.y,point.z];
  const starts = state.players.map(p=>pos(p.position));
  const moved = new Set();
  let winner,reason;
  game.events.on('match:roundEvent', event => {
    const {type,player,attacker,target,weapon,item,site,amount,time} = event;
    events.push([type,player,attacker,target,weapon,item,site,amount,time]);
  });
  if (state.round !== 1 || state.elapsed !== 0) throw Error('Match clock was not paused at deployment');
  for (let i=0; state.round===1 && i<230*4; i++) {
    observer.step(15);
    phases.add(state.phase);
    const o = state.objective;
    const roster = state.players.map((p,index) => {
      if (state.phase==='live' && Math.hypot(p.position.x-starts[index][0],p.position.z-starts[index][2])>1) moved.add(p.id);
      return [p.id,p.team,...pos(p.position),p.health,p.alive,p.weapon,p.money,p.kills,p.crouching];
    });
    trajectory.push([state.round,state.phase,o.site,o.carrier,o.resolution,roster]);
    if (state.winner) ({winner,reason}=state);
    if (!(i%40)) {
      observer.draw();
      await new Promise(resolve => setTimeout(resolve,0));
    }
  }
  observer.draw();
  return {starts,players:state.players.length,moved:moved.size,phases:[...phases],
    winner,reason,round:state.round,score:state.score,events,trajectory};
}

async function mechanics() {
  const {__G: g, CZ} = window;
  const {Vector3: Vec} = g.THREE;
  const p = g.physics;
  const {createMatchRoundNav} = await import('./engine/bots/navigation.js');
  const check = (ok,label) => { if (!ok) throw Error(label); };
  const pos = a => [a.x,a.y,a.z];
  const near = (a,b) => Math.abs(a-b)<1e-5;
  // Observe the exact factory input supplied by this build's scene adapter
  // during a regular reset. Never import the old map into the new build.
  let hosted;
  const create = CZ.createMatch;
  try {
    CZ.createMatch = opts => (hosted = create(opts));
    g.matchRounds.reset();
  } finally { CZ.createMatch = create; }
  const {map,config,hooks} = hosted;
  const {spawns,buyZones,sites,siteGoals,sitePositions,crates} = map;
  const grid = p.nav._grid();
  const nav = createMatchRoundNav(g,map);
  const boxes = p.boxes.map(b=>[...pos(b.min),...pos(b.max),b.surface,b.noNav,b.bulletOnly,b.playerOnly]);
  check(p.boxes.filter(b=>!b.bulletOnly).length===74 && crates.length===7,'Unexpected solid or crate count');
  check(p.boxes.some(b=>b.bulletOnly && b.tag==='radio-booth-radio'),'Missing radio hitbox');
  const audio=g.audio.diagnostics().diegetic;
  check(audio.sources.join(',')==='booth-radio,cooling-vat','Lost map emitters');
  const audioFloors=[[0,0,0],[11,.17,4],[-11,-.17,-4],[11.5,0,3],[0,.18,4]].map(
    ([x,y,z])=>g.audio.audioMaterialAt({x,y,z}));
  check(audioFloors.slice(0,3).every(x=>x==='grate'),'Grating footsteps changed');
  const stats = p.matchDebug.stats();
  const navigation = [grid.minX,grid.minZ,grid.cell,grid.nodeCount,stats.navLayers,stats.triangles];
  check(grid.minX===-30 && grid.minZ===-28 && grid.cell===.75 && grid.layered &&
    grid.nodeCount===6093 && stats.navLayers===626,'Navigation grid changed');
  const surfaces = [[0,0,.04,'grate'],[20,-10,.03,'concrete'],[-20,-11,.03,'concrete'],
    [22,-10,1.85,'metal'],[13.4,-1,1.6,'grate'],[-26.2,-14,2,'grate']].map(([x,z,y,material])=>{
    const hit=p.raycast(new Vec(x,y+.35,z),new Vec(0,-1,0),1);
    check(hit && near(hit.point.y,y) && hit.surface===material,'Unexpected support at '+[x,y,z]);
    return [x,z,hit.point.y,hit.surface];
  });
  // Ground and grating share x/z on both decks. Sample footsteps using
  // actual player height, including the low passage underneath.
  const feet = g.player.pos, saved = feet.clone(), footsteps = [];
  try {
    for (const [x,z,y,material] of [[13.4,-2,1.6,'grate'],[13.4,-2,0,'concrete'],
      [-26.6,-14,2,'grate'],[-26.6,-14,0,'concrete']]) {
      feet.set(x,y,z);
      const heard=g.level.groundSurfaceAt(x,z);
      check(heard===material,'Wrong footstep at '+pos(feet));
      footsteps.push([x,y,z,heard]);
    }
  } finally { feet.copy(saved); }
  // Check the entry openings and the thin metal cover at B at eye level.
  for (const x of [-20,21]) check(!p.raycast(new Vec(x,1.6,4),new Vec(0,0,-1),3),'Blocked entry '+x);
  const panel=p.raycast(new Vec(-17,1.6,4),new Vec(0,0,-1),3);
  check(panel?.surface==='metal' && near(panel.point.z,2.7),'Missing metal entry panel at B');
  for (const [x,y,z] of [[13.4,.03,-2],[-26.6,0,-14]]) {
    const point=new Vec(x,y,z);
    check(!p.canStand(point,1.8) && p.canStand(point,1.15),'Crouching clearance at '+[x,y,z]);
  }
  check(!p.nav.isWalkable(-26.6,-14,0),'Standing route under the B deck');
  check(p.canStand(new Vec(13.4,1,2.5)),'A stair opening is blocked');
  // Walk directly along z with gravity. A detour could hide blocked stairs.
  function cross(x,z0,y0,z1,y1,top) {
    const at=new Vec(x,y0,z0),velocity=new Vec();
    let peak=y0,ticks=0;
    const trace=[];
    while (Math.abs(at.z-z1)>.07 && ticks<1500) {
      velocity.z = 3*Math.sign(z1-at.z);
      velocity.y -= 21/120;
      p.moveCapsule(at,velocity,1/120,.32,1.8);
      peak=Math.max(peak,at.y);
      ticks++;
      if (ticks%8===0) trace.push(pos(at));
    }
    check(ticks<1500 && near(peak,top) && Math.abs(at.y-y1)<.06,'Blocked stair at '+pos(at));
    return {ticks,peak,end:pos(at),trace};
  }
  const flights=[cross(13.4,6,0,-8,0,1.6),cross(13.4,-8,0,6,0,1.6),
    cross(-26.7,-4.7,0,-14.2,2,2),cross(-26.7,-14.2,2,-4.7,0,2)];
  const posts = [...sitePositions.A,...sitePositions.B];
  check(posts.length===5 && posts.some(pt=>near(pt.y,2)),'Missing elevated guard post');
  const paths=[];
  const staging=['A','B'].map(site=>map.staging(siteGoals[site]));
  check(staging.every(posts=>posts.length>=3),'Not enough escort positions');
  for (const team of ['OPS','MRC']) {
    check(spawns[team].length===5,'Wrong team size');
    const other = team==='OPS'?'MRC':'OPS';
    for (const start of spawns[team]) {
      check(buyZones[team].some(zone=>CZ.contains(zone,start)) &&
        !buyZones[other].some(zone=>CZ.contains(zone,start)),'Invalid spawn buy zone');
      for (const target of posts) {
        const path=nav.findPath(start,target);
        check(path?.length && CZ.distance(path.at(-1),target)<1,'Unreachable post '+pos(target));
        paths.push(path.map(pos));
      }
    }
  }
  function walk(actor,target,limit=.22) {
    let steps=0;
    while (CZ.distance(actor.position,target)>limit && steps<2700) {
      actor.position=nav.movePlayer(actor,target,1/60,3.8);
      steps++;
    }
    check(steps<2700 && Math.abs(actor.position.y-target.y)<.1,
      'Actor '+actor.id+' stopped at '+pos(actor.position)+' en route to '+pos(target));
    return {steps,end:pos(actor.position)};
  }
  const walks=[];
  for (const team of ['OPS','MRC']) {
    for (const goal of [...Object.values(siteGoals),{x:13.4,y:1.6,z:-1},{x:-26.2,y:2,z:-14}]) {
      nav.reset();
      walks.push(walk({id:team,team,position:{...spawns[team][0]}},goal,.55));
    }
  }
  // Separate deterministic drills use the loaded mission's actual floor,
  // reach and placement hooks. Park uninvolved bots to cover every outcome.
  function play(site,defusing) {
    nav.reset();
    const {plantTarget,canMaintainPlant,canUsePlantedBomb,stationaryDefuse} = hooks;
    const round = CZ.createMatch({playerTeam:'spectator',mode:'defusal',seed:713,
      map,config:{...config,botBuy:false},
      hooks:{plantTarget,canMaintainPlant,canUsePlantedBomb,stationaryDefuse,botControl:()=>({})}});
    const state=round.state, bomb=state.objective;
    const carrier=round.getPlayer(bomb.carrier), defender=round.alive('OPS')[0];
    check(state.players.every(actor=>round.canBuy(actor.id)),'Buy disabled at spawn');
    check(!round.buy(carrier.id,'defusal_kit'),'Attacker bought defusal kit');
    const kit = site==='A';
    if (kit) check(round.buy(defender.id,'defusal_kit') && defender.hasDefusalKit &&
      !round.buy(defender.id,'defusal_kit'),'Kit purchase failed or repeated');
    for(let i=0;i<80 && state.phase==='freeze';i++) round.tick(.1);
    check(state.phase==='live','Round never left freeze');
    const attack=walk(carrier,siteGoals[site]);
    check(!round.canBuy(carrier.id) && round.mode.siteFor(carrier)===site,'Invalid site');
    function interact(actor,done) {
      let count=0;
      while (!done() && count<240) {
        round.tick(.05,{[actor.id]:{interact:true}});
        count++;
      }
      return count;
    }
    const plant=interact(carrier,()=>bomb.planted);
    check(plant===60 && bomb.site===site && bomb.placement?.surface==='floor' &&
      CZ.contains(sites[site],bomb.position),'Plant failed at '+site);
    let defense,action;
    if (defusing) {
      defense=walk(defender,bomb.position);
      check(round.mode.canDefuse(defender),'Defender cannot reach device');
      action=interact(defender,()=>bomb.resolution);
      check(action===(kit?100:200),'Defuse timing at '+site);
    } else {
      for (action=0; action<800 && !bomb.resolution; action++) round.tick(.05);
      check(action===700,'Fuse timing at '+site);
    }
    const winner=defusing?'OPS':'MRC';
    check(bomb.resolution===(defusing?'defused':'exploded') && state.winner===winner &&
      state.score[winner]===1,'Wrong outcome at '+site);
    return {site,kit,balance:defender.money,attack,defense,plant,action,
      position:pos(bomb.position),winner,resolution:bomb.resolution};
  }
  const drills=['A','B'].flatMap(site=>[play(site,true),play(site,false)]);
  return {boxes,navigation,surfaces,footsteps,audioFloors,sources:audio.sources,flights,spawns,buyZones,sites,siteGoals,sitePositions,
    staging,crates,paths,walks,drills};
}

async function inspect(browser,root,label,{seed,site,winner,reason}) {
  const url=new URL('chokepoint.html',root);
  const migrated=label==='candidate';
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'en-CA'});
  page.setDefaultTimeout(120000);
  const errors=new Set(), files=new Set();
  let loaded;
  page.on('pageerror',e=>errors.add(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error') errors.add(m.text());});
  page.on('response',r=>{
    if (r.status()>=400) errors.add(r.status()+' '+r.url());
    const path=new URL(r.url()).pathname;
    if (path.includes(official)) files.add(path);
    if (path.endsWith(official+'furnace.cpmap')) loaded=r;
  });
  try {
    let map='furnace';
    if (migrated && install) {
      const text=await readFile(install,'utf8');
      assert.equal(JSON.parse(text).format,'cpmap/2');
      await page.goto(root);
      map=await page.evaluate(async text=>{
        const entry=await window.ChokepointMods.install(new File([text],'furnace.cpmap'));
        return entry.id;
      },text);
      assert.equal(map,'mod-furnace');
    }
    url.search = new URLSearchParams({map,variant:'defusal',seed,dbg:1,spectator:1,manual:1,
      cam:'fpv',q:'low',rules:'chokepoint',bots:'tactical'});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__fatal || window.__spectator?.state().active);
    assert.equal(await page.evaluate(()=>window.__fatal),null);
    assert.equal(await page.evaluate(()=>window.__CHOKEPOINT_MAP.id),map);
    const live=await page.evaluate(liveMatch);
    assert.equal(live.players,10);
    assert.equal(live.moved,10);
    assert.equal(live.round,2);
    assert.equal(live.score[live.winner],1);
    assert.ok(live.phases.includes('live') && live.phases.includes('roundEnd'));
    const counts={};
    for (const [type] of live.events) counts[type]=(counts[type]||0)+1;
    for (const action of ['live','shot','damage','death','planted','roundEnd','roundStart']) {
      assert.ok(counts[action],'No '+action+' during the seeded tactical match');
    }
    assert.equal(live.events.find(e=>e[0]==='planted')[6],site);
    if (winner==='OPS') assert.equal(counts.defused,1);
    assert.equal(live.winner,winner);
    assert.equal(live.reason,reason);
    const checks=await page.evaluate(mechanics);
    const diagnostics=await page.evaluate(()=>({errors:window.__errors,loop:window.__G.matchQA.errors}));
    assert.deepEqual([...errors],[]);
    assert.deepEqual(diagnostics.errors,[]);
    assert.ok(!Object.values(diagnostics.loop).some(Boolean));
    if (migrated) {
      assert.ok(![...files].some(f=>/\.m?js$/.test(f)),'Furnace script loaded during V2 run');
      if (install) assert.ok(!loaded,'Installed package fetched the official map');
      else {
        assert.ok(loaded,'Official V2 package was not fetched');
        assert.equal((await loaded.json()).format,'cpmap/2');
      }
    } else assert.ok([...files].some(f=>f.endsWith('/furnace-level.js')),'Reference must serve original JS');
    const report = {live,...checks};
    if (output) {
      await mkdir(output,{recursive:true});
      await writeFile(join(output,'furnace-'+label+'-'+site+'.json'),JSON.stringify(report,null,2)+'\n');
    }
    const digest = createHash('sha256').update(JSON.stringify(report)).digest('hex');
    console.log(label,JSON.stringify({seed,site,winner,reason,frames:live.trajectory.length*15,
      shots:counts.shot,deaths:counts.death,boxes:checks.boxes.length,grid:checks.navigation,paths:checks.paths.length,walks:checks.walks.length,
      stairs:checks.flights.map(x=>x.peak),drills:checks.drills.map(d=>d.site+' '+d.resolution),
      map,packages:[...files].filter(f=>f.endsWith('.cpmap')),digest}));
    return report;
  } finally {
    await page.context().close();
  }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    for (const match of matches) {
      const original=reference && await inspect(browser,reference,'reference',match);
      const pilot=await inspect(browser,candidate,'candidate',match);
      if (original) {
        for (const [key,expected] of Object.entries(original)) {
          assert.deepEqual(pilot[key],expected,'Seed '+match.seed+' mismatch in '+key);
        }
      }
    }
    if (reference) console.log('Furnace matches the reference across all gameplay probes.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
