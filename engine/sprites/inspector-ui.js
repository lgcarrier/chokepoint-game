import { VintageAssets, createVintageAssets } from './atlas.js';
import { createInspectorCatalog, createCandidateCatalog, matchingAction } from './inspector-catalog.js';
import { loadOutfit } from './inspector-stage.js';
import { createTimeline } from './inspector-timeline.js';
import { createInspectorReview } from './inspector-review.js';
import { setupQueue } from './inspector-queue.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const ratios = [...document.querySelectorAll('[data-ratio]')];
const colors = [...document.querySelectorAll('[data-color]')];
const modes = [...document.querySelectorAll('[data-mode]')];
const productionReview = createInspectorReview();
const timeline = createTimeline(saveLink);
let production, candidate, catalog, view, action, sources, review, refreshQueue, ratio, background;
let mode = 'production';
let revision = 0, messageTimer;

function notify(message) {
  clearTimeout(messageTimer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  messageTimer = setTimeout(() => $('notice').hidden = true, 3800);
}

function saveLink(frame = timeline.frame) {
  if (!action || frame < 0) return;
  const params = new URLSearchParams({operator:view.skin, item:view.variant, action:action.id,
    frame:frame+1, ratio, bg:background.slice(1)});
  if (mode !== 'production') params.set('mode',mode);
  if (!$('lines').hidden) params.set('guides',1);
  if (!document.querySelector('#screen .cp-nvg-screen').hidden) params.set('nvg',1);
  if (location.search !== '?'+params) history.replaceState(null,'','?'+params);
}

// Freeze the already rendered surfaces, with their own color, guides and
// aspect ratio. Comparisons don't retain a second decoded weapon atlas.
function togglePin() {
  if (mode === 'comparison') return;
  timeline.pause();
  const pin = $('pinned'), screen = $('screen');
  const active = pin.hidden;
  pin.replaceChildren();
  if (active) {
    pin.style.setProperty('--aspect',screen.style.getPropertyValue('--aspect'));
    pin.style.setProperty('--bg',background);
    pin.dataset.caption = screen.dataset.caption;
    for (const layer of screen.children) {
      const snapshot = layer.cloneNode();
      snapshot.removeAttribute('id');
      if (layer instanceof HTMLCanvasElement && !layer.hidden)
        snapshot.getContext('2d').drawImage(layer,0,0);
      pin.append(snapshot);
    }
  }
  pin.hidden = !active;
  $('stage').classList.toggle('comparing',active);
  $('pin').ariaPressed = String(active);
  $('pin').ariaLabel = active ? 'Unpin frame' : 'Pin frame';
  $('pin').title = active ? 'Unpin frame (B)' : 'Pin frame for comparison (B)';
}

function setColor(color) {
  background = color;
  $('workspace').style.setProperty('--bg',color);
  $('color').value = color;
  for (const button of colors) button.ariaPressed = String(button.dataset.color === color);
  $('color').parentElement.classList.toggle('selected', !colors.some(b => b.dataset.color === color));
}

function setRatio(value) {
  ratio = ratios.some(b => b.dataset.ratio === value) ? value : '16:9';
  for (const b of ratios) b.ariaPressed = String(b.dataset.ratio === ratio);
}

function groups(select, entries) {
  const sections = new Map();
  for (const [group, id, name] of entries) {
    if (!sections.has(group)) {
      const section = document.createElement('optgroup');
      section.label = group;
      sections.set(group, section);
    }
    sections.get(group).append(new Option(name,id));
  }
  select.replaceChildren(...sections.values());
}

function showReview() {
  refreshQueue();
  for (const [index,b] of [...$('actions').children].entries()) {
    const clip = view.actions[index];
    const {status} = review.get(clip.key);
    b.dataset.status = status;
    b.setAttribute('aria-current',String(clip === action));
    b.title = clip.name+' · '+status+' · '+(clip.duration/1000).toFixed(2)+' s';
  }
  const {status,note,frame} = review.get(action.key);
  const label = {defect:'Defect', passed:'Passed', unreviewed:'Unreviewed'}[status];
  $('review-status').dataset.status = status;
  $('review-status').textContent = label + (frame !== null ? ' · Frame '+(frame+1) : '') + (note ? ' · '+note : '');
  $('review-status').title = note || 'Edit review and notes';
  $('flag').ariaPressed = String(status === 'defect');
  $('pass').ariaPressed = String(status === 'passed');
}

function setReview(value) {
  timeline.pause();
  if (!value) review.reset(action.key);
  else review.set(action.key, value);
  showReview();
  if (!review.persistent) notify('Review kept in memory. Export your checklist before closing.');
}

function editReview(flag) {
  timeline.pause();
  const record = review.get(action.key);
  $('review-label').textContent = [CPIdentity.unit(view.skin),view.name,action.name,'Frame '+(timeline.frame+1),ratio].join(' · ');
  $('status').value = flag ? 'defect' : record.status;
  $('note').value = record.note;
  $('review').showModal();
  $('note').focus();
}

function bindReviews() {
  refreshQueue = setupQueue(catalog,review,openAction,showReview);
  $('pass').onclick = () => setReview({status:'passed',frame:null,ratio:''});
  $('flag').onclick = () => editReview(true);
  $('review-status').onclick = () => editReview(false);
  $('reset').onclick = () => { setReview(null); $('review').close(); };
  $('review-form').onsubmit = event => {
    event.preventDefault();
    setReview({status:$('status').value, note:$('note').value.trim(), frame:timeline.frame, ratio});
    $('review').close();
  };
  $('advance').onclick = () => {
    const all = catalog.actions;
    const start = all.indexOf(action);
    for (let i=1;i<all.length;i++) {
      const next = all[(start+i)%all.length];
      if (review.get(next.key).status === 'unreviewed') return openAction(next);
    }
    notify('No other unreviewed animations.');
  };
}

function renderChoices(nextView) {
  $('operator').value = nextView.skin;
  $('portrait').style.backgroundPositionX = -40*catalog.operators.findIndex(o => o.id === nextView.skin)+'px';
  const views = catalog.views.filter(v => v.skin === nextView.skin);
  groups($('item'), [
    ...views.map(v => [v.category,v.variant,v.name+(v.problem ? ' · Unavailable' : '')]),
    ...catalog.passive.map(p => ['Worn equipment',p.id,p.name])
  ]);
  $('item').value = nextView.variant;
  $('item').title = nextView.name;
  $('action-count').textContent = nextView.actions.length;
  $('action').replaceChildren(...nextView.actions.map(a => new Option(a.name,a.id)));
  $('actions').replaceChildren(...nextView.actions.map(clip => {
    const b = document.createElement('button');
    const count = document.createElement('span');
    count.textContent = clip.count;
    b.append(clip.name,count);
    b.onclick = () => openAction(clip);
    return b;
  }));
}

function busy(loading, message) {
  $('workspace').setAttribute('aria-busy',String(loading));
  $('loading').hidden = !loading;
  $('loading').textContent = message || '';
  $('timeline').inert = document.querySelector('footer').inert = loading;
  if (loading) {
    delete $('weapon').dataset.frame;
    delete $('candidate-weapon').dataset.frame;
  }
}

function describeBuild(detail = '') {
  const info = $('build-info');
  info.hidden = mode === 'production';
  if (info.hidden) return;
  const n = catalog.views.filter(v => !v.problem).length;
  info.textContent = 'Candidate '+candidate.revision.slice(0,8)+' · '+n+' views'+(detail ? ' · '+detail : '');
  info.title = 'Latest bake from chokepoint-game-art. Review decisions apply to this candidate.';
}

async function loadSources(target, clip) {
  if (mode === 'production')
    return [{name:'Production', action:clip, outfit:await loadOutfit(target)}];
  if (target.problem) throw Error(target.problem+' Choose an available item or reload after baking.');
  const original = mode === 'comparison' ? matchingAction(target,clip) : null;
  const [art, game] = await Promise.all([
    loadOutfit(target,candidate.assets),
    original && loadOutfit(target.source)
  ]);
  const result = [{name:'Candidate', action:clip, outfit:art}];
  if (original) result.unshift({name:'Production', action:original, view:target.source, outfit:game});
  return result;
}

async function openAction(next, start, aspect) {
  const ticket = ++revision;
  timeline.stop();
  const target = catalog.views.find(v => v.skin === next.skin && v.variant === next.variant);
  if (view !== target) {
    renderChoices(target);
  }
  sources = null;
  view = target;
  action = next;
  const item = view.id === 'defuse' ? 'defusal_kit' : view.id;
  const suppressed = action.id.endsWith('Suppressed') || action.id === 'attach' || action.id === 'detach';
  CPCombatUI.putIcon($('prop'),item,'buy',{suppressed});
  document.querySelector('a[href^="sound-inspector.html"]').href = 'sound-inspector.html?item='+encodeURIComponent(item);
  const held = item === 'ballistic_shield' ? view.variant :
    suppressed && (item === 'rh_45_covert' || item === 'kestrel_m4') ? item+'_suppressed' : item;
  const selection = new URLSearchParams({operator:view.skin, item:view.skin === 'vip' ? 'base' : held});
  document.querySelector('a[href^="operator-inspector.html"]').href = 'operator-inspector.html?'+selection;
  const record = review.get(action.key);
  setRatio(aspect || record.ratio || ratio);
  const requested = start ?? record.frame ?? 0;
  // Keep even a failed selection addressable. Switching source or retrying
  // should use this clip rather than the last one that successfully loaded.
  saveLink(requested);
  $('action').value = action.id;
  showReview();
  const list = $('actions'), button = list.querySelector('[aria-current=true]');
  if (button) {
    const top = button.getBoundingClientRect().top-list.getBoundingClientRect().top;
    if (top < 0 || top+button.clientHeight > list.clientHeight)
      list.scrollTop += top - (list.clientHeight-button.clientHeight)/2;
  }
  busy(true,'Loading '+view.name+'…');
  describeBuild();
  try {
    const loaded = await loadSources(target,next);
    if (ticket !== revision) return;
    if (loaded[0].action.frameMap)
      describeBuild((target.id === 'defuse' ? 'Defuse' : 'Practice C4')+' matched by elapsed time.');
    else if (loaded.length === 2 && loaded[0].action.durations.some((ms,i) => ms !== next.durations[i]))
      describeBuild('Timing differs. Using candidate timing.');
    sources = loaded;
    timeline.load(sources,view,requested,ratio);
    busy(false);
  } catch (error) {
    if (ticket !== revision) return;
    sources = null;
    const hint = mode === 'production' ? ' Select the animation to retry.' :
      target.problem || mode === 'comparison' ? '' : ' Check the bake and reload the candidate.';
    busy(true,'Could not display '+target.name+'. '+error.message+hint);
  }
}

function changeView(skin, variant) {
  const views = catalog.views.filter(v => v.skin === skin);
  const target = views.find(v => v.variant === variant) || views.find(v => v.id === view?.id) || views[0];
  const next = target.actions.find(a => a.id === action.id) || target.actions[0];
  // Comparing uniforms should keep the same frame and viewport.
  if (skin !== view.skin && next.variant === view.variant && next.id === action.id)
    return openAction(next,Math.max(0,timeline.frame),ratio);
  if (variant !== target.variant) notify('This operator has no matching view. Showing '+target.name+'.');
  return openAction(next);
}

function selectItem() {
  const id = $('item').value;
  const worn = catalog.passive.find(p => p.id === id);
  if (!worn) return changeView(view.skin,id);
  $('item').value = view.variant;
  if (worn.variant) {
    const kit = catalog.views.find(v => v.skin === view.skin && v.variant === worn.variant);
    if (kit) return openAction(kit.actions.find(a => a.id === 'kit_full') || kit.actions[0]);
    return notify('This build has no defusing artwork for this operator.');
  }
  if (worn.overlay) {
    $('nvg').click();
    return;
  }
  notify(worn.name+' is worn passively. It has no first-person animation.');
}

function bindings() {
  for (const b of modes) b.onclick = () => switchMode(b.dataset.mode);
  $('reload-candidate').onclick = () => switchMode(mode,true);
  $('checklist').addEventListener('click', timeline.pause);
  $('operator').onchange = () => changeView($('operator').value,view.variant);
  $('item').onchange = selectItem;
  $('action').onchange = () => openAction(view.actions[$('action').selectedIndex]);
  for (const b of ratios) b.onclick = () => {
    setRatio(b.dataset.ratio);
    if (sources) timeline.load(sources,view,timeline.frame,ratio);
  };
  for (const b of colors) {
    b.style.background = b.dataset.color;
    b.title = b.ariaLabel;
    b.onclick = () => { setColor(b.dataset.color); saveLink(); };
  }
  $('color').oninput = () => setColor($('color').value);
  $('color').onchange = () => saveLink();
  $('guides').addEventListener('click', () => saveLink());
  $('nvg').onclick = () => {
    const layer = document.querySelector('#screen .cp-nvg-screen');
    layer.hidden = !layer.hidden;
    document.querySelector('#candidate-screen .cp-nvg-screen').hidden = layer.hidden;
    $('nvg').ariaPressed = String(!layer.hidden);
    saveLink();
  };
  $('focus').onclick = () => $('focus').ariaPressed = String(document.body.classList.toggle('focus'));
  $('pin').onclick = togglePin;
  $('share').onclick = async () => {
    timeline.pause();
    saveLink();
    try { await navigator.clipboard.writeText(location.href); notify('Frame link copied.'); }
    catch { window.prompt('Copy frame link',location.href); }
  };
  $('help').onclick = () => { timeline.pause(); $('shortcuts').showModal(); };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey ||
        e.target.matches('input,textarea,select')) return;
    const key = e.key.toLowerCase();
    if (!sources && key !== 'escape' && key !== 'f') return;
    const shortcut = {' ':'play', arrowleft:'prev', arrowright:'next', l:'loop', g:'guides',
      n:'advance', d:'flag', p:'pass', b:'pin', f:'focus', '?':'help'}[key];
    if (shortcut) { e.preventDefault(); $(shortcut).click(); }
    else if (key === 'arrowup' || key === 'arrowdown') {
      e.preventDefault();
      const next = view.actions[view.actions.indexOf(action)+(key === 'arrowup' ? -1 : 1)];
      if (next) openAction(next);
    } else if (key === 'escape' && document.body.classList.contains('focus')) $('focus').click();
  });
}

async function readCandidate(ticket, force) {
  const response = await fetch('/__candidate/status.json',{cache:'no-store'});
  if (!response.ok) throw Error('Restart the game’s local development server.');
  const status = await response.json();
  if (!status.available) throw Error('Run a successful bake in chokepoint-game-art, then reload the candidate.');
  if (!force && candidate?.revision === status.revision) return candidate;
  const assets = createVintageAssets(new URL('/__candidate/assets/vintage/',location.href),status.revision);
  const library = await createCandidateCatalog(production,assets,status,(done,total) => {
    if (ticket === revision) $('loading').textContent = 'Reading candidate views · '+done+' / '+total;
  });
  if (!library.actions.length) throw Error('No compatible views found. Check the bake and reload the candidate.');
  const records = candidate?.revision === status.revision ? candidate.review :
    createInspectorReview(undefined,status.revision);
  return {revision:status.revision, assets, catalog:library, review:records};
}

// Preserve the chosen pose when switching source or retrying a missing bake.
// A pending read may be superseded by a new mode, reload, or selection.
async function switchMode(next, force = false) {
  const ticket = ++revision;
  timeline.stop();
  if (!$('pinned').hidden) togglePin();
  const requested = new URLSearchParams(location.search);
  mode = next;
  if (mode === 'production') requested.delete('mode');
  else requested.set('mode',mode);
  history.replaceState(null,'','?'+requested);
  sources = null;
  const compare = mode === 'comparison';
  $('stage').classList.toggle('comparing',compare);
  $('stage').classList.toggle('live',compare);
  $('candidate-screen').hidden = !compare;
  $('pin').disabled = compare;
  $('pin').title = compare ? 'Pin a frame in a single view' : 'Pin frame for comparison (B)';
  for (const button of modes) button.ariaPressed = String(button.dataset.mode === mode);
  $('reload-candidate').hidden = mode === 'production';
  $('build-info').hidden = true;
  $('checklist').disabled = true;
  document.querySelector('aside').inert = true;
  busy(true,'Reading '+mode+'…');
  if (mode === 'production') {
    catalog = production;
    review = productionReview;
  } else {
    try {
      const result = await readCandidate(ticket,force);
      if (ticket !== revision) return;
      candidate = result;
      catalog = candidate.catalog;
      review = candidate.review;
    } catch (error) {
      if (ticket === revision) busy(true,'Candidate unavailable. '+error.message);
      return;
    }
  }
  document.querySelector('aside').inert = false;
  bindReviews();
  const {operators,views} = catalog;
  const op = operators.find(o => o.id === requested.get('operator')) || operators.find(o => o.id === 'c_squadron') || operators[0];
  const choices = views.filter(v => v.skin === op.id);
  const variant = requested.get('item') || 'rh_45_covert';
  const preferred = choices.find(v => v.variant === variant) ||
    (variant === 'defuse_training' && choices.find(v => v.variant === 'defuse'));
  const item = !requested.has('item') && preferred?.problem ?
    views.find(v => v.skin === op.id && !v.problem) || views.find(v => !v.problem) : preferred || choices[0];
  const initial = !requested.has('action') && item.id === 'rh_45_covert';
  const clip = item.actions.find(a => a.id === (initial ? 'attach' : requested.get('action')));
  const frame = Math.trunc(Number(requested.get('frame')));
  if (!clip && requested.has('action')) notify('This build lacks the requested clip. Showing '+item.actions[0].name+'.');
  await openAction(clip || item.actions[0],frame > 0 && clip ? frame-1 : initial ? 1 : undefined,requested.get('ratio'));
}

async function init() {
  busy(true,'Reading animation catalog…');
  bindings();
  setColor(/^[a-f0-9]{6}$/i.test(query.get('bg') || '') ? '#'+query.get('bg').toLowerCase() : colors[0].dataset.color);
  if (query.get('guides') === '1') $('guides').click();
  if (query.get('nvg') === '1') $('nvg').click();
  production = await createInspectorCatalog(VintageAssets,{onProgress(done,total) {
    $('loading').textContent = 'Reading views · '+done+' / '+total;
  }});
  groups($('operator'),production.operators.map(o => [CPIdentity.name(o.team),o.id,o.name]));
  $('operator').disabled = $('item').disabled = $('modes').inert = false;
  await switchMode(modes.find(b => b.dataset.mode === query.get('mode'))?.dataset.mode || 'production');
}

init().catch(error => busy(true,'Inspector unavailable. '+error.message+' Refresh to retry.'));
