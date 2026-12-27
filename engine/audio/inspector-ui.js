import { createSoundReview } from '../sprites/inspector-review.js';
import { setupSoundQueue } from '../sprites/inspector-queue.js';
import { soundCatalog } from './inspector-catalog.js';
import { createPlayer } from './inspector-player.js';

const $ = id => document.getElementById(id);
const review = createSoundReview();
const statuses = {unreviewed:'Unreviewed', passed:'Passed', defect:'Defect'};
let catalog, player, refresh, matches, items, current, batch, delay, noticeTimer;
const takesFor = () => items.get(current.item);
const effectTakes = () => takesFor().filter(t => t.cue === current.cue);
const scopes = {effect:effectTakes, item:takesFor, all:() => matches};

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => $('notice').hidden = true,3500);
}

function element(tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function renderLibrary() {
  const library = $('library'), select = $('item');
  const scroll = library.scrollTop;
  library.replaceChildren();
  select.replaceChildren();
  let category;
  for (const [id,takes] of items) {
    const first = takes[0];
    if (category !== first.category) {
      category = first.category;
      library.append(element('h2',category));
    }
    const row = element('button','');
    row.dataset.item = id;
    const image = CPCombatUI.icon(first.icon,'buy');
    if (image) row.append(image);
    else row.innerHTML = '<svg aria-hidden="true"><use href="#wave"/></svg>';
    const {total,completed,defect} = review.totals(takes.map(t => t.id));
    row.title = first.itemName+' · '+completed+' of '+total+' reviewed · '+defect+' defects';
    row.dataset.status = defect ? 'defect' : completed === total ? 'passed' : 'unreviewed';
    row.append(element('strong',first.itemName),element('span',completed+' / '+total));
    row.onclick = () => choose(first);
    library.append(row);
    select.add(new Option(first.itemName+' ('+completed+'/'+total+')',id));
  }
  library.scrollTop = scroll;
}

function renderEffects() {
  const list = $('effects');
  list.replaceChildren();
  list.scrollTop = 0;
  for (const takes of Map.groupBy(takesFor(),t => t.cue).values()) {
    const row = element('div','');
    row.className = 'effect';
    const name = element('strong',takes[0].name);
    row.append(name);
    for (const take of takes) {
      const b = element('button','');
      b.dataset.id = take.id;
      b.onclick = () => choose(take,true);
      b.append(element('span',''),element('b','Take '),document.createTextNode(take.number));
      row.append(b);
    }
    list.append(row);
  }
}

// Shared sounds can have more specific artwork than their library group.
// Keep the take ID and the link to the hand animation independent of the icon.
const cueArt = {hit_armor:'ballistic_vest',buy_ammo:'primammo',shield_block:'ballistic_shield',c4_planted:'c4'};
function showSelection() {
  const {item,itemName,category,icon,name,number,count,event,file,rate,mix} = current;
  $('player').dataset.id = current.id;
  $('breadcrumb').textContent = category+'  /  '+itemName;
  $('effect').textContent = name;
  $('take').textContent = 'Take '+number+' / '+count;
  $('source').textContent = event ? 'Synthesized · '+event.type+(event.surface ? ' · '+event.surface : '') :
    (mix ? 'Mixed · ' : '')+file+' · '+rate/1000+' kHz';
  $('source').title = current.id;
  const art = cueArt[current.cue] || icon || event?.weapon;
  const suppressed = !!event?.silenced || ['suppressed','silencer_on','silencer_off'].includes(current.cue);
  CPCombatUI.putIcon($('art'),art,'buy',{suppressed});
  $('art').hidden = !$('art').firstElementChild;
  const variant = {defusal_kit:'defuse',ballistic_shield:'ballistic_shield_rh_45_covert'}[icon] || icon;
  const target = icon === 'nvg' ? '?nvg=1' : icon && item !== 'armor' ? '?item='+variant : '';
  document.querySelector('.inspector-link').href = 'inspector.html'+target;
  $('item').value = item;
  for (const b of $('library').querySelectorAll('button')) {
    b.setAttribute('aria-current',String(b.dataset.item === item));
    if (b.dataset.item === item) b.scrollIntoView({block:'nearest'});
  }
  const takes = takesFor();
  $('count').textContent = takes.length+(takes.length === 1 ? ' take' : ' takes');
  for (const [i,b] of $('effects').querySelectorAll('button').entries()) {
    const t = takes[i], {status,note} = review.get(t.id);
    b.dataset.status = status;
    b.setAttribute('aria-current',String(t === current));
    b.ariaLabel = t.name+', take '+t.number+', '+statuses[status];
    b.title = b.ariaLabel+(note ? ' · '+note : '');
    if (t === current) b.parentElement.scrollIntoView({block:'nearest'});
  }
  for (const o of $('scope').options) {
    const label = {effect:'This effect',item:'This item',all:'All results'}[o.value];
    o.textContent = label+' ('+scopes[o.value]().length+')';
  }
  const {status,note} = review.get(current.id);
  $('review-status').dataset.status = status;
  $('review-status').textContent = statuses[status]+(note ? ' · '+note : '');
  $('review-status').title = note || 'Edit review and notes';
  $('flag').ariaPressed = String(status === 'defect');
  $('pass').ariaPressed = String(status === 'passed');
  $('advance').disabled = !matches.some(t => t !== current && review.get(t.id).status === 'unreviewed');
  history.replaceState(null,'','?take='+current.id);
}

// A decision may remove the active take from the filtered list.
// Continue from its place instead of jumping to row 1.
function filterLibrary(preferred = current, play = false) {
  stop();
  const previous = current && takesFor();
  const terms = $('query').value.toLowerCase().trim().split(/\s+/);
  const category = $('category').value, state = $('state').value;
  matches = catalog.filter(t => {
    if (category && category !== t.category) return false;
    const {status,note} = review.get(t.id);
    if (state && status !== state) return false;
    return terms.every(term => t.text.includes(term) || note.toLowerCase().includes(term));
  });
  items = Map.groupBy(matches,t => t.item);
  renderLibrary();
  $('player').hidden = !matches.length;
  $('empty').hidden = !!matches.length;
  $('item').disabled = !matches.length;
  if (!matches.length) {
    $('empty').querySelector('p').textContent = 'No sounds match these filters.';
    $('empty').querySelector('button').hidden = false;
    current = null;
    return;
  }
  const next = matches.includes(preferred) ? preferred :
    matches.find(t => catalog.indexOf(t) > catalog.indexOf(preferred)) || matches[0];
  const changed = current !== next;
  current = next;
  if (previous?.length !== takesFor().length || previous.some((t,i) => t !== takesFor()[i]))
    renderEffects();
  showSelection();
  if (changed || play) player.select(next,play);
}

function clearFilters(take) {
  $('query').value = $('category').value = $('state').value = '';
  filterLibrary(take);
}

function choose(take, play = false, inBatch = false) {
  if (!inBatch) stopBatch();
  const changed = take.item !== current.item;
  current = take;
  if (changed) renderEffects();
  showSelection();
  player.select(take,play);
}

function stopBatch() {
  clearTimeout(delay);
  batch = null;
  $('scope').disabled = false;
  $('batch').ariaPressed = 'false';
  $('batch').querySelector('span').textContent = 'Play batch';
  $('batch').querySelector('use').setAttribute('href','#series');
}

function stop() {
  stopBatch();
  player.pause();
}

function playBatchTake() {
  const take = batch.takes[batch.index++];
  $('batch').querySelector('span').textContent = 'Stop '+batch.index+' / '+batch.takes.length;
  choose(take,true,true);
}

function toggleBatch() {
  if (batch) return stop();
  $('loop').ariaPressed = 'false';
  batch = {takes:scopes[$('scope').value](),index:0};
  $('scope').disabled = true;
  $('batch').ariaPressed = 'true';
  $('batch').querySelector('use').setAttribute('href','#stop');
  playBatchTake();
}

function ended() {
  if (!batch) return;
  if (batch.index < batch.takes.length) delay = setTimeout(playBatchTake,450);
  else {
    stopBatch();
    notify('Batch finished.');
  }
}

function move(delta, effect = false) {
  let i = matches.indexOf(current);
  const sameEffect = t => t.item === current.item && t.cue === current.cue;
  for (let n=0; n<matches.length; n++) {
    i = (i+delta+matches.length)%matches.length;
    if (!effect || !sameEffect(matches[i])) break;
  }
  const next = matches[i];
  choose(effect ? matches.find(t => t.item === next.item && t.cue === next.cue) : next,true);
}

function nextUnreviewed() {
  const i = matches.indexOf(current);
  return [...matches.slice(i+1),...matches.slice(0,i)].find(t => review.get(t.id).status === 'unreviewed');
}

function editReview(flag) {
  stop();
  const record = review.get(current.id);
  $('review-label').textContent = current.itemName+' · '+current.name+' · Take '+current.number;
  $('status').value = flag ? 'defect' : record.status;
  $('status').querySelector('[value=passed]').disabled = $('pass').disabled && record.status !== 'passed';
  $('note').value = record.note;
  $('review').showModal();
  $('note').focus();
}

function decide(patch, advance = false) {
  if (patch) review.set(current.id,patch);
  else review.reset(current.id);
  refresh();
  const next = advance && nextUnreviewed();
  filterLibrary(next || current,!!next);
  if (!review.persistent) notify('Review kept in memory. Export your checklist before closing.');
  else if (advance && !next) notify('No more unreviewed takes in this selection.');
}

function bindings() {
  $('query').oninput = $('state').onchange = $('category').onchange = () => filterLibrary();
  $('item').onchange = () => choose(items.get($('item').value)[0]);
  $('empty').querySelector('button').onclick = () => clearFilters(catalog[0]);
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('batch').onclick = toggleBatch;
  $('pass').onclick = e => decide({status:'passed'},e.shiftKey);
  $('flag').onclick = () => editReview(true);
  $('review-status').onclick = () => editReview(false);
  $('reset').onclick = () => { $('review').close(); decide(null); };
  $('review-form').onsubmit = e => {
    e.preventDefault();
    $('review').close();
    decide({status:$('status').value,note:$('note').value.trim()});
  };
  $('advance').onclick = () => {
    const next = nextUnreviewed();
    if (next) choose(next,true);
    else notify('No other unreviewed takes in this selection.');
  };
  $('share').onclick = async () => {
    stop();
    try { await navigator.clipboard.writeText(location.href); notify('Sound link copied.'); }
    catch { window.prompt('Copy sound link',location.href); }
  };
  $('checklist').addEventListener('click',stop,true);
  $('help').onclick = () => { stop(); $('shortcuts').showModal(); };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  document.addEventListener('visibilitychange',() => { if (document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
  document.addEventListener('keydown',e => {
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      stop();
      e.target.blur();
      return;
    }
    if (e.target.matches('input[type=search],textarea,select')) {
      if (key === 'enter') e.target.blur();
      return;
    }
    if (e.target.matches('input[type=range]') && key.startsWith('arrow')) return;
    if (key === '/') { e.preventDefault(); return $('query').focus(); }
    if (key === '?') return $('help').click();
    if (!current) return;
    const id = {' ':'play', arrowleft:'prev', arrowright:'next', l:'loop', b:'batch', n:'advance',
      d:'flag', p:'pass'}[key];
    if (id) {
      e.preventDefault();
      if (e.repeat && !key.startsWith('arrow')) return;
      if (key === 'p' && e.shiftKey && !$('pass').disabled) decide({status:'passed'},true);
      else $(id).click();
    } else if (key === 'arrowup' || key === 'arrowdown') {
      e.preventDefault();
      move(key === 'arrowup' ? -1 : 1,true);
    }
  });
}

async function init() {
  catalog = await soundCatalog();
  player = createPlayer({ended,interrupt:stopBatch,failed:message => {
    stopBatch();
    if (message) notify(message);
  }});
  for (const category of new Set(catalog.map(t => t.category)))
    $('category').add(new Option(category,category));
  refresh = setupSoundQueue(catalog,review,t => clearFilters(t),() => filterLibrary());
  bindings();
  const query = new URLSearchParams(location.search);
  const id = query.get('take');
  const take = catalog.find(t => id ? t.id === id : t.item === query.get('item'));
  filterLibrary(take);
  if (id && !take) notify('Unknown take. Showing the first sound.');
}

init().catch(error => {
  $('player').hidden = true;
  $('empty').hidden = false;
  $('empty').querySelector('p').textContent = 'Inspector unavailable. '+error.message+' Refresh to retry.';
});
