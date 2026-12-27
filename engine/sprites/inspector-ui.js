import { VintageAssets } from './atlas.js';
import { createInspectorCatalog } from './inspector-catalog.js';
import { loadOutfit } from './inspector-stage.js';
import { createTimeline } from './inspector-timeline.js';
import { createInspectorReview } from './inspector-review.js';
import { setupQueue } from './inspector-queue.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const ratios = [...document.querySelectorAll('[data-ratio]')];
const colors = [...document.querySelectorAll('[data-color]')];
const review = createInspectorReview();
const timeline = createTimeline(saveLink);
let catalog, view, action, outfit, refreshQueue, ratio, background;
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
  if (!$('lines').hidden) params.set('guides',1);
  if (!document.querySelector('#screen .cp-nvg-screen').hidden) params.set('nvg',1);
  if (location.search !== '?'+params) history.replaceState(null,'','?'+params);
}

// Freeze the already rendered surfaces, with their own color, guides and
// aspect ratio. Comparisons don't retain a second decoded weapon atlas.
function togglePin() {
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
  $('checklist').addEventListener('click', timeline.pause);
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
    ...views.map(v => [v.category,v.variant,v.name]),
    ...catalog.passive.map(p => ['Worn equipment',p.id,p.name])
  ]);
  $('item').value = nextView.variant;
  $('item').title = nextView.name;
  $('prop').src = VintageAssets.iconURL(nextView.id === 'defuse' ? 'defusal_kit' : nextView.id);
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
  if (loading) delete $('weapon').dataset.frame;
}

async function openAction(next, start, aspect) {
  const ticket = ++revision;
  timeline.stop();
  const target = catalog.views.find(v => v.skin === next.skin && v.variant === next.variant);
  if (view !== target) {
    renderChoices(target);
    outfit = null;
  }
  view = target;
  action = next;
  const record = review.get(action.key);
  setRatio(aspect || record.ratio || ratio);
  $('action').value = action.id;
  showReview();
  const list = $('actions'), button = list.querySelector('[aria-current=true]');
  if (button) {
    const top = button.getBoundingClientRect().top-list.getBoundingClientRect().top;
    if (top < 0 || top+button.clientHeight > list.clientHeight)
      list.scrollTop += top - (list.clientHeight-button.clientHeight)/2;
  }
  busy(true,'Loading '+view.name+'…');
  try {
    const loaded = outfit || await loadOutfit(view);
    if (ticket !== revision) return;
    outfit = loaded;
    timeline.load(outfit,view,action,start ?? record.frame ?? 0,ratio);
    busy(false);
  } catch (error) {
    if (ticket !== revision) return;
    outfit = null;
    busy(true,'Could not display '+target.name+'. '+error.message+' Select the animation to retry.');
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
    if (kit) return openAction(kit.actions.find(a => a.id === 'kit_full'));
    return notify('The VIP has no defusing artwork.');
  }
  if (worn.overlay) {
    $('nvg').click();
    return;
  }
  notify(worn.name+' is worn passively. It has no first-person animation.');
}

function bindings() {
  $('operator').onchange = () => changeView($('operator').value,view.variant);
  $('item').onchange = selectItem;
  $('action').onchange = () => openAction(view.actions[$('action').selectedIndex]);
  for (const b of ratios) b.onclick = () => {
    setRatio(b.dataset.ratio);
    if (outfit) timeline.load(outfit,view,action,timeline.frame,ratio);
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
        e.target.matches('input,textarea,select') || !outfit) return;
    const key = e.key.toLowerCase();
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

async function init() {
  busy(true,'Reading animation catalog…');
  bindings();
  setColor(/^[a-f0-9]{6}$/i.test(query.get('bg') || '') ? '#'+query.get('bg').toLowerCase() : colors[0].dataset.color);
  if (query.get('guides') === '1') $('guides').click();
  if (query.get('nvg') === '1') $('nvg').click();
  catalog = await createInspectorCatalog(VintageAssets,{onProgress(done,total) {
    $('loading').textContent = 'Reading views · '+done+' / '+total;
  }});
  const {operators,views} = catalog;
  groups($('operator'),operators.map(o => [CPIdentity.name(o.team),o.id,o.name]));
  $('operator').disabled = $('item').disabled = false;
  bindReviews();
  const op = operators.find(o => o.id === query.get('operator')) || operators.find(o => o.id === 'c_squadron') || operators[0];
  const choices = views.filter(v => v.skin === op.id);
  const item = choices.find(v => v.variant === (query.get('item') || 'rh_45_covert')) || choices[0];
  const initial = !query.has('action') && item.id === 'rh_45_covert';
  const clip = item.actions.find(a => a.id === (initial ? 'attach' : query.get('action'))) || item.actions[0];
  const frame = Math.trunc(Number(query.get('frame')));
  await openAction(clip,frame > 0 ? frame-1 : initial ? 1 : undefined,query.get('ratio'));
}

init().catch(error => busy(true,'Inspector unavailable. '+error.message+' Refresh to retry.'));
