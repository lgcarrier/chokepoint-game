import '../identity.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { isSniper, scopeLevels, stepAim } from '../combat/firearms.js';
import { CPEquipmentRules } from '../simulation/equipment.js';

const {guns, items} = CP_WEAPON_DATA;
const passiveItems = {
  ballistic_vest:{}, vest_helmet:{}, defusal_kit:{variant:'defuse'}, nvg:{overlay:'cp-nvg-screen'}
};
// These props share a sheet with the hands but don't play on the player's HUD.
const worldOnly = new Set(['projectile','dropped','plantedOff','plantedOn','bomb_idle','bomb_defused']);
const labels = {
  attach:'Attach suppressor', detach:'Detach suppressor', pullpin:'Pull pin',
  ballistic_shield_up:'Raise shield', ballistic_shield_down:'Lower shield',
  after_throw:'After throw', reloadInsert:'Reload shell'
};

function actionName(id) {
  if (labels[id]) return labels[id];
  const words = id.replace(/^nokit_/, 'without kit · ').replace(/^kit_/, 'with kit · ')
    .replace(/^halfFire/, 'fireMidRaise').replace(/^almostFire/, 'fireNearAim')
    .replaceAll('_',' ').replace(/(?<=[a-z0-9])(?=[A-Z0-9])/g, ' ').toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}

function operatorViews(assets, {id:skin, team}) {
  const views = [];
  function add(id, name, category, companion, suppressed = false, alternate = false) {
    const key = assets.viewKey(skin, alternate ? 'defuse_training' : id, team, companion, suppressed);
    if (!key && id !== 'c4') throw Error('Missing first-person view for ' + skin + '/' + id);
    const variant = companion ? id + '_' + companion + (suppressed ? '_suppressed' : '') :
      alternate ? 'defuse_training' : id;
    views.push({skin, team, id, variant, name, category, key, companion, suppressed});
  }
  for (const {id, name, category} of Object.values(guns)) add(id, name, category);
  for (const id of assets.equipment) {
    if (Object.hasOwn(passiveItems, id)) continue;
    if (id !== 'ballistic_shield') {
      add(id, items[id].display_name, 'Equipment');
      continue;
    }
    // Ask the game which companions have artwork rather than copying the
    // list of compatible pistols or inferring it from weapon categories.
    for (const companion of Object.keys(items)) {
      const base = assets.ballisticShieldView(skin, companion);
      if (!base) continue;
      const name = 'Shield + ' + items[companion].display_name;
      add(id, name, 'Shield', companion);
      if (assets.ballisticShieldView(skin, companion, true) !== base)
        add(id, name + ' (suppressed)', 'Shield', companion, true);
    }
  }
  add('c4', team === 'MRC' ? 'C4' : 'C4 (practice)', 'Objective');
  const defuse = assets.viewKey(skin, 'defuse', team);
  if (defuse) {
    add('defuse', team === 'OPS' ? 'Defuse C4' : 'Defuse C4 (practice)', 'Objective');
    // Preserve the original eight sheets alongside the active defuse-c4 views.
    const alternate = assets.viewKey(skin, 'defuse_training', team);
    if (alternate && alternate !== defuse)
      add('defuse', 'Defuse C4 (alternate)', 'Objective', undefined, false, true);
  }
  return views;
}

// Preserve variable cel durations. Older sheets omit clocks for some poses.
// Match gear.js for an untimed idle (3 fps), a suppressed shot using its hip
// fire clock, an input-driven raise, and the practice charge's plant timer.
function timing(sheet, id) {
  const authored = sheet.frameDurationsMs?.[id];
  if (authored) return authored;
  const count = sheet.clips[id].length;
  let total;
  if (id === 'plant') total = CPEquipmentRules.plantSeconds * 1000;
  else if (id.startsWith('raise')) {
    const progressPerMillisecond = stepAim(0, true, .001);
    total = 1 / progressPerMillisecond;
  }
  else if (id.startsWith('aimFire')) total = sheet.frameDurationsMs.fireSuppressed.reduce((a,b) => a+b, 0);
  else if (id.startsWith('idle') || id.startsWith('aim')) total = count * 1000 / 3;
  else throw Error('Missing animation timing for ' + sheet.image + '/' + id);
  return Array(count).fill(total/count);
}

function viewActions(view, sheet) {
  const {skin, variant} = view;
  const actions = [];
  function add(id, name, clip, durations, extra) {
    if (!durations.length || !durations.every(ms => Number.isFinite(ms) && ms > 0))
      throw Error('Invalid animation timing for ' + sheet.image + '/' + id);
    actions.push({skin, variant, id, name, clip, key:skin+'/'+variant+'/'+id, count:durations.length,
      durations, duration:durations.reduce((a,b) => a+b, 0), scopeLevel:0, scopeKind:null, ...extra});
  }
  for (const [id, frames] of Object.entries(sheet.clips)) {
    if (worldOnly.has(id)) continue;
    const durations = timing(sheet, id);
    if (durations.length !== frames.length) throw Error('Wrong frame count for ' + sheet.image + '/' + id);
    add(id, actionName(id), id, durations);
  }
  // A rifle scope is layered over the aimed pose. Sniper scopes replace
  // the weapon completely, so a single still represents each zoom level.
  const sniper = isSniper(view.id);
  for (const [index, fov] of (scopeLevels[view.id] || []).entries()) {
    const scopeLevel = index+1;
    add('scope'+scopeLevel, 'Scope '+scopeLevel+' · '+fov+'°', sniper ? 'idle' : 'aim',
      sniper ? [1000] : timing(sheet,'aim'), {scopeLevel, scopeKind:sniper ? 'sniper' : 'rifle', fov});
  }
  return actions;
}

// Read only metadata, with bounded concurrency. The renderer decodes the
// selected view on demand and shares these requests via the game's cache.
async function readViews(views, assets, onProgress, candidate = false) {
  let next = 0, done = 0;
  async function worker() {
    while (next < views.length) {
      const view = views[next++];
      try {
        const sheet = await assets.viewMetadata(view.key || 'practice/c4');
        const actions = viewActions(view, sheet);
        if (!actions.length) throw Error('No first-person animations.');
        view.actions = actions;
      } catch (error) {
        if (!candidate) throw error;
        // One bad export should not block the rest of a batch.
        view.problem = error.message;
      }
      onProgress?.(++done, views.length);
    }
  }
  await Promise.all(Array.from({length:8}, worker));
}

export async function createInspectorCatalog(assets, {onProgress} = {}) {
  const roster = await assets.getRoster();
  const operators = ['OPS','MRC','vip'].flatMap(team =>
    (team === 'vip' ? roster.special : roster[team]).map(id => ({id, name:CPIdentity.unit(id), team})));
  const views = operators.flatMap(operator => operatorViews(assets, operator));
  await readViews(views, assets, onProgress);
  const passive = Object.entries(passiveItems).map(([id, details]) => ({id, name:items[id].display_name, ...details}));
  return {operators, views, actions:views.flatMap(view => view.actions), passive};
}

// A bake report lists recipes, not the in-game item IDs. For example, the
// alternate 'defuse_training' view comes from the 'defuse' recipe.
export async function createCandidateCatalog(production, assets, report, onProgress) {
  // In the original release MRC used the alternate drawing as its main view.
  // When comparing that release, list each of those sheets only once.
  const legacyDefuse = report.items.includes('defuse-c4') && !report.defuseOperators;
  const legacyMRC = legacyDefuse && report.items.includes('defuse');
  const views = production.views.filter(v =>
    !(legacyMRC && v.team === 'MRC' && v.variant === 'defuse_training')).map(source => {
    // The original bake uses a single cloth-tinted sheet for OPS and VIP.
    // Keep each pane's artwork and timing independent when comparing it.
    let key = source.key;
    if (source.id === 'c4' && source.team !== 'MRC' && !report.failed.includes('c4')) {
      key = report.c4Operators?.includes(source.skin) ? 'equipment/'+source.skin+'/c4' : null;
    }
    if (legacyDefuse && source.variant === 'defuse' && source.team !== 'OPS') {
      if (source.team === 'MRC' && legacyMRC) key = 'equipment/'+source.skin+'/defuse';
      else return {...source, source, problem:'This bake has no defuse view for this operator.'};
    }
    const item = key?.split('/').at(-1) || 'practice';
    const problem = report.failed.includes(item) ? 'Bake failed for '+item+'.' :
      !report.items.includes(item) ? 'The latest bake does not include '+item+'.' : '';
    return {...source, key, source, problem};
  });
  await readViews(views.filter(v => !v.problem), assets, onProgress, true);
  const actions = views.filter(v => !v.problem).flatMap(v => v.actions);
  return {...production, views, actions};
}

export function matchingAction(view, action) {
  const original = view.source.actions.find(a => a.id === action.id);
  if (!original) throw Error('Production has no matching animation. Use Candidate to view this clip.');
  const practice = view.id === 'c4' && !!view.key !== !!view.source.key && original.count !== action.count;
  const defuse = view.variant === 'defuse' && (original.count !== action.count ||
    original.durations.some((ms,i) => ms !== action.durations[i]));
  if (practice || defuse) {
    // Sample the same instant across the original and painted objective clips.
    let elapsed = 0;
    const frameMap = action.durations.map(ms => {
      const time = (elapsed + ms/2) / action.duration * original.duration;
      elapsed += ms;
      let end = 0;
      return original.durations.findIndex(duration => (end += duration) > time);
    });
    return {...original, frameMap};
  }
  if (original.count !== action.count)
    throw Error('Frame counts differ ('+original.count+' production, '+action.count+' candidate). Review each source separately.');
  return original;
}
