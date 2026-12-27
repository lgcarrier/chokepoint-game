import { MATCH_ROUND_CONFIG } from './rules/config.js';
import { worlds } from '../maps/official/worlds.js';

const items = new Set([...Object.keys(MATCH_ROUND_CONFIG.items),'combat_knife','ballistic_shield','c4']);
const blocked = ['localMatch','private','playback','spectator','dbg','debug','manual','inspect','bench',
  'show','cam','lab','dt','renderProfile','autostart','shot','test','qa'];
const count = value => Number.isFinite(value) ? Math.max(0,Math.round(value)) : 0;

// Match totals belong to the human controller, including any teammate taken
// over. Never use the new actor's lifetime stats (which include the bot's aim).
function weaponChanges(records, before, actions) {
  const weapons = [];
  for (const id of items) {
    const row = records[id], prev = before[id], extra = actions[id];
    if (!row && !extra) continue;
    const delta = key => count((row?.[key] || 0) - (prev?.[key] || 0));
    const shots = delta('shots') + (extra?.shots || 0);
    const hits = delta('hits') + (extra?.hits || 0);
    const kills = delta('kills'), headshots = delta('headshots'), damage = delta('damage');
    const buys = extra?.buys || 0;
    if (shots || hits || kills || damage || buys) weapons.push({id,shots,hits,kills,headshots,damage,buys});
  }
  return weapons;
}

// The official registry resolves map and variant before runtime starts. The
// optional client owns consent, transport and storage. No session identifier,
// trace, actor, input, location or diagnostic object crosses this boundary.
export function installSoloAnalytics(game, page = window) {
  const map = page.__CHOKEPOINT_MAP, rounds = game.matchRounds;
  const practice = map?.mode === 'practice' && !!game.provingDrills;
  const query = new URLSearchParams(page.location.search);
  if (!page.CPSoloAnalytics || page.CPSoloAnalytics.available === false ||
      map?.mod !== false || !Object.hasOwn(worlds,map.id) ||
      page.navigator.webdriver || game.gameplay || game.matchQA || (!rounds && !practice) ||
      blocked.some(k => query.has(k)) || page.location.hash === '#bench' ||
      page.document.querySelector('meta[name="chokepoint-private"]')) return;
  try {
    if (page.localStorage.getItem('chokepoint.record.bots.v1') === '1') return;
  } catch { return; }

  const records = () => practice ? game.cpCombat.practiceStats : rounds.state.weaponStats.human || {};
  const enabled = () => page.CPSoloAnalytics?.enabled && (practice || rounds.human?.human || rounds.spectatorOnly) &&
    !game.gameplay && !game.botPolicy?.recording;
  const now = () => page.performance.now();
  let presence, active, deploying = false, inMenu = false, nextMenuPulse = 0;
  if (enabled()) page.CPSoloAnalytics.visit?.();

  // Loading and choosing a side are separate from entering a match. The
  // bridge signals readiness only once the title's Deploy control is usable.
  function menuReady() {
    if (game.game.state !== 'title' || deploying || inMenu) return;
    inMenu = true;
    frame(now());
  }

  function start() {
    inMenu = false;
    if (!enabled() || game.game.state !== 'playing') return;
    const state = rounds?.state;
    if (!practice && !['freeze','live','planted'].includes(state.phase)) return;
    // A spectator shares live presence but never creates a gameplay report.
    presence = {since:now(), nextPulse:0};
    if (rounds?.spectatorOnly) { active = null; return; }
    const before = {};
    for (const [id,row] of Object.entries(records())) if (items.has(id)) before[id] = {...row};
    const teamSize = team => state.players.filter(p => p.team === team).length;
    active = {
      before, actions:{}, duration:0, lastFrame:null, frames:0, frameMs:0, policy:null,
      report:{
        map:map.id, variant:map.scrimmage ? 'scrimmage' : map.variant, mode:map.mode,
        team:practice ? 'practice' : rounds.human.team,
        ops:practice ? 0 : teamSize('OPS'), mrc:practice ? 0 : teamSize('MRC'),
        takeover:rounds?.lineup.takeover || 'off', first:Number(practice || state.round === 1),
        completed:0, won:0, deaths:0, takeovers:0, plants:0, defuses:0, rescues:0, vipEscapes:0,
        drills:0, stalledMs:0, routeFailures:0, stalls:0
      }
    };
  }

  function pause() {
    if (!presence || presence.since === null) return;
    if (presence.nextPulse) page.CPSoloAnalytics.pulse?.(false);
    presence.nextPulse = 0;
    if (active) {
      active.duration += now() - presence.since;
      active.lastFrame = null;
    }
    presence.since = null;
  }

  function finish() {
    if (inMenu && nextMenuPulse) page.CPSoloAnalytics.pulse?.(false,'left');
    inMenu = false;
    pause();
    presence = null;
    if (!active) return;
    const session = active;
    active = null;
    try {
      if (!enabled()) return;
      const r = session.report;
      if (practice) {
        r.completed = Number(r.drills > 0);
      } else {
        const m = rounds.ai.diagnostics().roundMetrics;
        r.stalledMs = count(m.stalledSeconds * 1000);
        r.routeFailures = count(m.routeFailures);
      }
      if (!r.completed && session.duration < 1000) return;
      r.seconds = Math.max(1,Math.min(3600,count(session.duration/1000)));
      r.fps = session.frameMs ? count(1000 * session.frames/session.frameMs) : 0;
      r.policy = practice ? 'none' : session.policy || (game.botPolicy?.mode === 'ml' ? 'ml' : 'scripted');
      r.weapons = weaponChanges(records(),session.before,session.actions);
      page.CPSoloAnalytics.submit(r);
    } catch { /* Reporting must never interrupt a reset, exit or round transition. */ }
  }

  // Use the existing rendered-frame timestamp. No extra RAF or performance
  // meter. Gaps during pause, hidden tabs and inter-round breaks are excluded.
  function frame(stamp) {
    if (inMenu) {
      if (stamp >= nextMenuPulse && !page.document.hidden && enabled()) {
        nextMenuPulse = stamp + 20000;
        page.CPSoloAnalytics.pulse?.(true,'menu');
      }
      return;
    }
    if (!presence || presence.since === null) return;
    if (active) {
      if (active.lastFrame !== null && stamp > active.lastFrame) {
        const gap = stamp - active.lastFrame;
        active.frameMs += gap;
        active.frames++;
        if (gap >= 100) active.report.stalls++;
      }
      active.lastFrame = stamp;
    }
    if (!practice && rounds.state.phase !== 'freeze') {
      const mode = game.botPolicy.mode;
      if (mode !== 'ml' && mode !== 'scripted') { pause(); presence = active = null; return; }
      if (active) active.policy = active.policy && active.policy !== mode ? 'mixed' : mode;
    }
    if (stamp >= presence.nextPulse && !page.document.hidden) {
      presence.nextPulse = stamp + 20000;
      page.CPSoloAnalytics.pulse?.(true);
    }
  }

  const action = id => active.actions[id] ||= {shots:0,hits:0,buys:0};
  game.events.on('equipment:throw', ({type,ownerId}) => {
    if (active && (practice || ownerId === rounds.human?.id) && items.has(type)) action(type).shots++;
  });
  game.events.on('equipment:combat_knife', ({hit}) => {
    if (!active) return;
    const knife = action('combat_knife');
    knife.shots++;
    if (hit) knife.hits++;
  });
  if (practice) {
    game.events.on('practice:drillComplete', () => { if (active) active.report.drills++; });
    game.events.on('equipment:plant', () => { if (active) active.report.plants++; });
    game.events.on('equipment:defused', () => {
      if (active) { active.report.defuses++; active.report.drills++; }
    });
  } else {
    game.events.on('match:reset', start);
    game.events.on('match:takeover', () => { if (active) active.report.takeovers++; });
    game.events.on('match:roundEvent', event => {
      if (event.type === 'roundStart') { start(); return; }
      if (event.type === 'roundEnd' && !active) { finish(); return; }
      if (!active) return;
      const r = active.report, human = rounds.human;
      if (event.type === 'roundEnd') {
        r.completed = 1;
        r.won = Number(event.winner === r.team);
        const vip = rounds.state.objective?.vip;
        if (vip?.rescued && (vip === human || vip.leader === human.id)) r.vipEscapes++;
        pause();
        // Defusal emits the human's 'defused' just AFTER 'roundEnd'.
        queueMicrotask(() => { if (active?.report === r) finish(); });
      } else if (event.player === human.id) {
        if (event.type === 'buy' && items.has(event.item)) action(event.item).buys++;
        if (event.type === 'death') r.deaths++;
        if (event.type === 'planted') r.plants++;
        if (event.type === 'defused') r.defuses++;
        if (event.type === 'hostageRescued') r.rescues++;
      }
    });
  }
  game.events.on('game:state', ({state,prev}) => {
    const deployment = state === 'playing' && (deploying || prev !== 'paused');
    deploying = false;
    if (state === 'playing') {
      if (deployment) start();
      else if (presence) presence.since = now();
    } else if (state === 'paused') pause();
    else {
      if (active && practice && state === 'dead') active.report.deaths++;
      finish();
    }
    if (active && (state === 'paused' || deployment) && enabled())
      page.CPSoloAnalytics.prepare?.();
  });
  page.addEventListener('cp:analytics-consent', () => {
    presence = active = null;
    nextMenuPulse = 0;
  });
  page.addEventListener('pagehide',finish,{capture:true});
  return {frame,finish,menuReady,beforeDeploy(){
    // Replace menu presence on the same page token without sending a leave.
    inMenu = false;
    finish();
    deploying = true;
  }};
}
