import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { installSoloAnalytics } from '../engine/analytics.js';

function fixture({practice=false,enabled=true,search='',setup,title=false}={}) {
  const reports = [], prepared = [], page = new EventTarget();
  let t = 0;
  Object.assign(page,{
    __CHOKEPOINT_MAP:{id:practice ? 'proving-grounds' : 'frontenac',mod:false,
      mode:practice ? 'practice' : 'defusal',variant:practice ? 'practice' : 'defusal'},
    CPSoloAnalytics:{enabled,prepare:()=>prepared.push(t),submit:r=>reports.push(r)},
    location:{search},navigator:{},document:{querySelector:()=>null},
    performance:{now:()=>t},localStorage:{getItem:()=>null}
  });
  const human = {id:'human',human:true,team:'OPS'};
  const state = {round:1,phase:'live',objective:{},players:[human,{team:'OPS'},{team:'MRC'}],
    weaponStats:{human:{}, teammate:{kz_47:{shots:100}}}};
  const rounds = {human,state,lineup:{takeover:'manual'},
    ai:{diagnostics:()=>({roundMetrics:{stalledSeconds:.355,routeFailures:2,stallSamples:[{x:345}]}})}};
  const game = {events:new EventEmitter(),game:{state:'title'},botPolicy:{mode:'scripted'},
    matchRounds:practice ? null : rounds,cpCombat:{practiceStats:{}},
    provingDrills:practice ? {} : null};
  setup?.(game,page);
  const hook = installSoloAnalytics(game,page);
  const transition = next => {
    const prev = game.game.state;
    game.game.state = next;
    game.events.emit('game:state',{state:next, prev});
  };
  const event = (type,fields) => game.events.emit('match:roundEvent',{type,...fields});
  const hide = () => page.dispatchEvent(new Event('pagehide'));
  const frame = time => { t=time; hook?.frame(t); };
  if (!title) transition('playing');
  return {game,rounds,state,page,reports,prepared,hook,frame,event,hide,transition};
}

test('only a ready, visible title counts, and preselecting Spectate is still in the menu', () => {
  const calls = [];
  const {rounds,frame,hook,hide,prepared,reports,page} = fixture({title:true,setup(g,p) {
    p.CPSoloAnalytics.pulse = (...args) => calls.push(args);
  }});
  frame(10000);
  page.document.hidden = true;
  hook.menuReady(); frame(15000);
  assert.deepEqual(calls,[]);
  page.document.hidden = false;
  frame(16000); hook.menuReady();
  rounds.human = null;
  rounds.spectatorOnly = true;
  frame(35999); frame(36000);
  page.document.hidden = true;
  frame(66000);
  hide(); hook.finish(); hide();
  assert.deepEqual(calls,[[true,'menu'],[true,'menu'],[false,'left']]);
  assert.deepEqual([prepared,reports],[[],[]]);
});

test('starting replaces a ready menu without an exit, and opting out stops menu signals', () => {
  for (const practice of [false,true]) {
    const calls = [];
    const {frame,hook,transition,page,hide} = fixture({practice,title:true,setup(g,p) {
      p.CPSoloAnalytics.pulse = (...args) => calls.push(args);
    }});
    hook.menuReady();
    page.CPSoloAnalytics.enabled = false;
    page.dispatchEvent(new Event('cp:analytics-consent'));
    frame(30000);
    assert.deepEqual(calls,[[true,'menu']]);
    page.CPSoloAnalytics.enabled = true;
    page.dispatchEvent(new Event('cp:analytics-consent'));
    frame(30001);
    hook.beforeDeploy(); transition('playing'); frame(30002);
    transition('paused'); hide();
    assert.deepEqual(calls,[[true,'menu'],[true,'menu'],[true],[false]]);
  }
});

test('active matches and practice send pulses, with immediate stops on pause and exit', () => {
  for (const practice of [true,false]) {
    const calls = [];
    const {frame,transition,hide,page} = fixture({practice,setup(game,page) {
      page.CPSoloAnalytics.visit = () => calls.push('visit');
      page.CPSoloAnalytics.pulse = active => calls.push(active);
    }});
    assert.deepEqual(calls,['visit']);
    frame(0); frame(19999); frame(20000);
    transition('paused'); frame(60000);
    assert.deepEqual(calls,['visit',true,true,false]);
    transition('playing');
    page.document.hidden = true;
    frame(60001);
    assert.equal(calls.length,4);
    page.document.hidden = false;
    frame(60002); hide(); hide(); frame(90000);
    assert.deepEqual(calls,['visit',true,true,false,true,false]);
  }
});

test('Spectate keeps a match live through pauses and new rounds without collecting bot results', () => {
  const calls = [];
  const {game,page,frame,transition,event,hide,reports,prepared} = fixture({setup(g,p) {
    g.matchRounds.human = null;
    g.matchRounds.spectatorOnly = true;
    g.matchRounds.state.weaponStats = null;
    p.CPSoloAnalytics.visit = () => calls.push('visit');
    p.CPSoloAnalytics.pulse = active => calls.push(active);
  }});
  frame(0); frame(19999); frame(20000);
  event('death',{player:'bot'});
  game.events.emit('equipment:combat_knife',{hit:true});
  transition('paused'); frame(45000);
  transition('playing'); frame(45001);
  event('roundEnd',{winner:'MRC'}); frame(45002);
  assert.deepEqual(calls,['visit',true,true,false,true,false]);
  event('roundStart');
  page.document.hidden = true;
  frame(50000);
  page.document.hidden = false;
  frame(50001); hide(); hide(); frame(80000);
  assert.deepEqual(calls,['visit',true,true,false,true,false,true,false]);
  assert.deepEqual([reports,prepared],[[],[]]);
});

test('Play again picks up a changed role without another deployment', async () => {
  const calls = [];
  const {rounds,game,frame,event,reports,hide} = fixture({setup(g,p) {
    p.CPSoloAnalytics.pulse = active => calls.push(active);
  }});
  const player = rounds.human;
  frame(0); event('roundEnd',{winner:'OPS'}); await Promise.resolve();
  rounds.human = null;
  rounds.spectatorOnly = true;
  game.events.emit('match:reset');
  frame(3000); event('roundEnd',{winner:'MRC'}); await Promise.resolve();
  rounds.human = player;
  rounds.spectatorOnly = false;
  game.events.emit('match:reset');
  frame(6000); hide();
  assert.deepEqual(calls,[true,false,true,false,true,false]);
  assert.deepEqual(reports.map(r=>r.team),['OPS','OPS']);
});

test('only human counters cross a handoff, including a defuse emitted after the result', async () => {
  const {game,rounds,state,reports,prepared,frame,event,transition,hide} = fixture();
  frame(0); frame(50); frame(150); frame(2000);
  event('buy',{player:'human',item:'primammo'});
  event('buy',{player:'human',item:'defusal_kit'});
  event('buy',{player:'bot',item:'frag_grenade'});
  event('death',{player:'human'});
  event('death',{player:'bot'});
  rounds.human = {id:'teammate',human:true,team:'OPS'};
  game.events.emit('match:takeover');
  game.events.emit('equipment:throw',{type:'frag_grenade',ownerId:'teammate'});
  game.events.emit('equipment:throw',{type:'smoke_grenade',ownerId:'bot'});
  state.weaponStats.human = {kz_47:{shots:4,hits:1,kills:1,headshots:1,damage:99.8},
    'invalid-name':{shots:3}};
  transition('paused'); frame(8000); transition('playing');
  game.botPolicy.mode = 'ml';
  frame(8000); frame(9000);
  assert.equal(reports.length,0);
  event('roundEnd',{winner:'OPS'});
  event('defused',{player:'teammate',position:{x:1}});
  await Promise.resolve();
  hide();
  assert.deepEqual(prepared,[0,2000]);
  assert.deepEqual(reports,[{
    map:'frontenac',variant:'defusal',mode:'defusal',team:'OPS',ops:2,mrc:1,
    policy:'mixed',takeover:'manual',first:1,completed:1,won:1,seconds:3,deaths:1,takeovers:1,
    plants:0,defuses:1,rescues:0,vipEscapes:0,drills:0,stalledMs:355,routeFailures:2,fps:1,stalls:3,
    weapons:[
      {id:'kz_47',shots:4,hits:1,kills:1,headshots:1,damage:100,buys:0},
      {id:'frag_grenade',shots:1,hits:0,kills:0,headshots:0,damage:0,buys:0},
      {id:'defusal_kit',shots:0,hits:0,kills:0,headshots:0,damage:0,buys:1}
    ]
  }]);
});

test('second round snapshots only new totals and actual switched sides, exit is idempotent', async () => {
  const {game,state,reports,frame,event,hide} = fixture();
  const row = state.weaponStats.human.rh_45_covert = {shots:5,hits:2,damage:40};
  frame(2000); event('roundEnd',{winner:'MRC'});
  await Promise.resolve();
  state.round++;
  for (const player of state.players) player.team = player.team==='OPS' ? 'MRC' : 'OPS';
  event('roundStart');
  row.shots++;
  event('planted',{player:'human'});
  game.events.emit('equipment:combat_knife',{hit:true});
  frame(3605000); hide(); hide();
  assert.equal(reports.length,2);
  const r = reports[1];
  assert.deepEqual([r.first,r.completed,r.team,r.ops,r.mrc,r.plants,r.seconds],[0,0,'MRC',1,2,1,3600]);
  assert.deepEqual(r.weapons,[
    {id:'rh_45_covert',shots:1,hits:0,kills:0,headshots:0,damage:0,buys:0},
    {id:'combat_knife',shots:1,hits:1,kills:0,headshots:0,damage:0,buys:0}
  ]);
});

test('practice uses the deployed session, excludes pauses and resets without double reporting', () => {
  const {game,frame,transition,reports,hook,hide} = fixture({practice:true});
  game.cpCombat.practiceStats.kestrel_m4 = {shots:2};
  game.events.emit('practice:drillComplete');
  game.events.emit('practice:drillComplete');
  game.events.emit('equipment:plant');
  game.events.emit('equipment:defused');
  frame(2000); transition('paused'); frame(60000);
  assert.equal(reports.length,0);
  hook.beforeDeploy();
  game.cpCombat.practiceStats = {};
  transition('playing'); frame(61000); transition('dead'); hide();
  assert.equal(reports.length,2);
  const [a,b] = reports;
  assert.deepEqual([a.seconds,a.policy,a.team,a.completed,a.won,a.drills,a.plants,a.defuses],
    [2,'none','practice',1,0,3,1,1]);
  assert.equal(a.weapons[0].shots,2);
  assert.deepEqual([b.seconds,b.deaths,b.first,b.weapons],[1,1,1,[]]);
  assert.equal(b.completed,0);
  assert.equal(b.drills,0);
});

test('consent revoked during a round discards it even if re-enabled or pending delivery', async () => {
  for (const enabled of [true,false]) {
    const {frame,page,reports,event,hide} = fixture({enabled});
    frame(2000); event('roundEnd',{winner:'OPS'});
    page.CPSoloAnalytics.enabled = false;
    page.dispatchEvent(new Event('cp:analytics-consent'));
    page.CPSoloAnalytics.enabled = true;
    page.dispatchEvent(new Event('cp:analytics-consent'));
    await Promise.resolve(); hide();
    assert.deepEqual(reports,[]);
  }
});

test('automation, private clients, replay, training, community and observer sessions never warm or submit', () => {
  const excluded = [
    ...['private','localMatch','dbg','manual','playback','spectator','bench','test'].map(k=>({search:'?'+k+'=1'})),
    ...[
      (g,p)=>p.navigator.webdriver=true,
      (g,p)=>p.document.querySelector=()=>({}),
      (g,p)=>p.__CHOKEPOINT_MAP.mod=true,
      (g,p)=>p.localStorage.getItem=()=>'1',
      g=>g.gameplay={playback:true},
      g=>g.gameplay={recording:true},
      g=>g.matchRounds.human=null
    ].map(setup=>({setup})), {enabled:false}
  ];
  for (const options of excluded) {
    const {prepared,reports,frame,hide} = fixture(options);
    frame(4000); hide();
    assert.deepEqual([prepared,reports],[[],[]]);
  }
});

// CHOKEPOINT_URL=http://127.0.0.1:8768/ node --test tests/analytics-capture.mjs
// The served client uses a simulated origin, consent and transport on
// loopback only. Neither the browser nor the fixture contacts the Site.
if (process.env.CHOKEPOINT_URL) test('local Chromium captures the real takeover, win and practice exit once', async () => {
  const base = new URL(process.env.CHOKEPOINT_URL);
  assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    for (const practice of [false,true]) {
      const page = await browser.newPage({viewport:{width:960,height:540}});
      const errors = [];
      page.setDefaultTimeout(90000);
      await page.addInitScript(()=>Object.defineProperty(Element.prototype,'requestPointerLock',{value:undefined}));
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{ if (r.url().includes('/api/analytics')) errors.push('Unexpected network report'); });
      await page.route(new URL('analytics.js',base).href,async route=>{
        const source = await (await route.fetch()).text();
        await route.fulfill({contentType:'application/javascript',body:`
          window.reports = [];
          window.prepares = 0;
          (function(location,navigator,fetch) {
            ${source}
          })(new URL(location.pathname+location.search,'https://chokepoint.aidaredevils.chatgpt.site'),
          {webdriver:false}, async (url,options) => {
            if (url.endsWith('/session')) {
              window.prepares++;
              return {ok:true,json:async()=>({token:'local_test'})};
            }
            window.reports.push(JSON.parse(options.body).report);
            return {status:204};
          });`});
      });
      const query = practice ? 'map=proving-grounds&variant=practice' :
        'map=frontenac&variant=defusal&team=OPS&ops=2&mrc=1&takeover=manual&policy=scripted';
      await page.goto(new URL('chokepoint.html?'+query,base).href,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__ready || window.__fatal);
      assert.equal(await page.evaluate(()=>window.__fatal),null);
      await page.evaluate(async () => {
        const {installSoloAnalytics} = await import('./engine/analytics.js');
        const g = window.__G;
        const {CPSoloAnalytics} = window;
        if (g.soloAnalytics) throw Error('Unexpected production collector');
        if (!CPSoloAnalytics.enabled) throw Error('Default sharing unavailable');
        g.soloAnalytics = installSoloAnalytics(g,{
          location,document,localStorage,performance,navigator:{webdriver:false},
          addEventListener:window.addEventListener.bind(window),__CHOKEPOINT_MAP:window.__CHOKEPOINT_MAP,
          CPSoloAnalytics:{
            get enabled(){ return CPSoloAnalytics.enabled; },
            prepare:CPSoloAnalytics.prepare,
            submit(r){ if (!CPSoloAnalytics.submit(r)) window.rejected = r; }
          }
        });
      });
      await page.click('[data-s="title"] [data-act="deploy"]');
      await page.waitForFunction(()=>window.__G.game.state==='playing' && !window.__G.inventory.state().busy);
      assert.equal(await page.evaluate(()=>window.prepares),1);
      if (practice) {
        assert.ok(await page.evaluate(()=>window.__G.cpEquipment.select('combat_knife')));
        const equipped = await page.evaluate(()=>window.__G.game.run.time);
        await page.waitForFunction(t=>window.__G.game.run.time > t+1.5,equipped,{timeout:15000});
        await page.evaluate(()=>{
          const g = window.__G;
          g.cpEquipment.primary();
          for (let run=0; run<2; run++) {
            for (const point of [[45,0,60],[42,0,60],[10,3.6,43],[29,3.6,66]]) {
              g.player.pos.set(...point);
              g.provingDrills.update(1/60);
            }
            g.player.pos.set(115,0,50);
            for (const pad of [...g.level.layout.smokePads,g.level.layout.smokePads[0]]) {
              g.events.emit('equipment:detonate',{type:'smoke_grenade',position:g.player.pos.clone().set(...pad.position)});
            }
            window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyU'}));
          }
          g.game.pause();
        });
      } else {
        assert.equal(await page.evaluate(()=>window.__G.matchRounds.buy('defusal_kit')),true);
        await page.waitForFunction(()=>window.__G.matchRounds.state.phase==='live',null,{timeout:18000});
        await page.evaluate(()=>{
          const r = window.__G.matchRounds;
          const ally = r.state.players.find(p=>!p.human && p.team==='OPS');
          const enemy = r.state.players.find(p=>p.team==='MRC');
          if (!r.damageEnvironment('human',1000) || !r.takeOver(ally.id) ||
              !r.damageEnvironment(enemy.id,1000)) throw Error('Failed to create takeover scenario');
        });
        await page.waitForFunction(()=>window.__G.matchRounds.state.phase==='roundEnd',null,{timeout:5000});
      }
      const reports = await page.evaluate(()=>{
        window.dispatchEvent(new Event('pagehide'));
        window.dispatchEvent(new Event('pagehide'));
        return window.reports;
      });
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>window.prepares),1);
      assert.equal(reports.length,1,JSON.stringify(await page.evaluate(()=>({
        rejected:window.rejected,enabled:window.CPSoloAnalytics.enabled,items:!!window.CPItemAtlas
      }))));
      const [r] = reports;
      assert.ok(r.fps > 0 && r.seconds > 0);
      if (practice) {
        assert.equal(r.team,'practice');
        assert.deepEqual([r.drills,r.completed],[4,1]);
        assert.ok(r.weapons.some(w=>w.id==='combat_knife' && w.shots===1));
      } else {
        assert.deepEqual([r.deaths,r.takeovers,r.won,r.completed,r.ops,r.mrc],[1,1,1,1,2,1]);
        assert.ok(r.weapons.some(w=>w.id==='defusal_kit' && w.buys===1));
      }
      await page.close();
    }
  } finally { await browser.close(); }
});
