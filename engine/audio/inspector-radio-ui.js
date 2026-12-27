import { createRadioLoader } from './inspector-radio-player.js';
export { radioCatalog, normalizeSearch } from './inspector-radio-catalog.js';

const $ = id => document.getElementById(id);
export let mode = 'source';

export function setup(ctx, onMode) {
  document.body.classList.add('radio');
  document.title = 'Radio Inspector · Chokepoint';
  document.querySelector('h1').textContent = 'Radio Inspector';
  const link = $('audio-link');
  link.href = 'sound-inspector.html';
  link.title = link.ariaLabel = 'Sound inspector';
  link.querySelector('use').setAttribute('href','#wave');
  link.querySelector('span').textContent = 'Sounds';
  document.querySelector('aside').ariaLabel = 'Radio library';
  $('query').placeholder = 'Search messages';
  $('query').title = 'Search messages, captions, shortcuts or notes';
  $('search').placeholder = 'Search messages, voices or notes';
  $('language').hidden = $('team').hidden = false;
  $('item').ariaLabel = 'Radio message';
  $('library').ariaLabel = 'Radio messages';
  $('player').ariaLabel = 'Radio review';
  $('effects').ariaLabel = 'Recordings by language and team';
  $('share').title = $('share').ariaLabel = 'Copy radio link';
  $('review').querySelector('h3').textContent = 'Review recording';
  document.querySelector('.batch-bar h2').textContent = 'Recordings';
  $('scope').replaceChildren(new Option('This message','item'),new Option('This voice','voice'),
    new Option('All results','all'));
  $('scope').value = 'item';
  $('art').hidden = true;
  $('breadcrumb').after($('take'));
  $('group-shortcut').textContent = 'Previous / next message';
  $('shortcuts').querySelector('p').textContent = 'Choose a recording to play it. Switch between the original and in-game radio to compare the same line. This voice plays the selected team and language across matching messages.';
  $('monitor').hidden = false;
  const buttons = $('monitor').querySelectorAll('button');
  function setMode(next) {
    mode = next;
    for (const button of buttons) button.ariaPressed = String(button.dataset.mode === mode);
  }
  setMode(new URLSearchParams(location.search).get('mode') === 'radio' ? 'radio' : 'source');
  for (const button of buttons) button.onclick = () => {
    if (mode === button.dataset.mode) return;
    setMode(button.dataset.mode);
    onMode();
  };
  const load = createRadioLoader(ctx);
  return take => load(take,mode);
}

export function messageIcon(take) {
  const slot = document.createElement('kbd');
  if (take.shortcut) slot.textContent = take.shortcut;
  else slot.innerHTML = '<svg aria-hidden="true"><use href="#radio"/></svg>';
  return slot;
}

export function describe(take) {
  return [take.menu,take.speaker,take.name,take.caption].join(' · ');
}

export function recordings(list,takes,choose) {
  for (const take of takes) {
    const button = document.createElement('button');
    button.className = 'recording';
    button.dataset.id = take.id;
    button.dataset.team = take.speaker;
    button.onclick = () => choose(take);
    button.innerHTML = '<svg aria-hidden="true"><use href="#start"/></svg><strong></strong><span></span><q></q><small></small>';
    button.querySelector('strong').textContent = take.speaker;
    const name = button.querySelector('span'), caption = button.querySelector('q');
    name.lang = caption.lang = take.language;
    name.textContent = take.name;
    caption.textContent = take.caption;
    list.append(button);
  }
}

export function preview(take) {
  $('breadcrumb').textContent = [take.shortcut,take.category,take.menu].filter(Boolean).join('  /  ');
  $('effect').lang = take.language;
  $('effect').textContent = take.caption;
  $('take').textContent = take.speaker+' · '+take.name;
  $('source').textContent = take.file;
  $('source').title = take.id;
  $('scope').title = 'This voice matches '+take.speaker+' · '+take.name+' in the filtered results.';
}
