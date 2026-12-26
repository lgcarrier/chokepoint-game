import { ROUND_RADIO } from './radio.js';
import { prefs } from './combat/slots.js';

const t = (en,fr) => globalThis.CZMapLanguage?.language === 'fr' ? fr : en;
const menuKeys = ['KeyZ','KeyX','KeyC'];
const make = (tag, cls, text) => {
  const element = document.createElement(tag);
  if (cls) element.className = cls;
  if (text) element.textContent = text;
  if (tag === 'button') element.type = 'button';
  return element;
};

export function createRadioMenu({canUse, send, icon}) {
  const element = make('section','cp-radio-menu');
  const heading = make('strong','radio-heading');
  const title = document.createTextNode('');
  if (icon) heading.append(icon);
  heading.append(title);
  const tabs = make('nav','radio-groups');
  const commands = make('section','radio-commands');
  const cancel = make('button','radio-close');
  cancel.onclick = close;
  element.append(heading,tabs,commands,cancel);
  let group;
  function close() {
    element.hidden = true;
    group = -1;
  }
  close();
  function choose(id) {
    if (canUse()) send(id);
    close();
  }
  function show(index) {
    if (!canUse()) return;
    group = index;
    title.data = t('Team radio','Radio d’équipe');
    element.setAttribute('aria-label',title.data);
    tabs.replaceChildren();
    [t('Team','Équipe'),t('Group','Groupe'),t('Reports','Rapports')].forEach((name,i) => {
      const tab = make('button');
      tab.append(make('kbd','',menuKeys[i].slice(-1)), ' ' + name);
      tab.setAttribute('aria-pressed', String(i === index));
      tab.onclick = () => show(i);
      tabs.append(tab);
    });
    commands.replaceChildren();
    ROUND_RADIO.menus[index].forEach((id,slot) => {
      const row = make('button','radio-command');
      row.dataset.command = id;
      const line = ROUND_RADIO.lines[id];
      row.append(make('kbd','',String(slot + 1)), t(line.menu,line.fr.menu));
      row.onclick = () => choose(id);
      commands.append(row);
    });
    cancel.replaceChildren(make('kbd','',t('0 / Esc','0 / Échap')), ' ' + t('Close','Fermer'));
    element.hidden = false;
  }
  function keydown({code,repeat}) {
    if (!canUse()) return false;
    const index = menuKeys.indexOf(code);
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
    if (prefs.ping && code === prefs.ping) {
      if (!repeat) choose('ping');
    } else if (index >= 0) {
      if (!repeat) show(index);
    } else if (group >= 0 && (digit || code === 'Escape')) {
      const id = digit && ROUND_RADIO.menus[group][Number(digit[1]) - 1];
      if (!repeat && id) choose(id);
      else if (code === 'Escape' || digit?.[1] === '0') close();
    } else return false;
    return true;
  }
  function mousedown(event) {
    if (prefs.ping !== 'Mouse' + event.button || !canUse() || event.target?.closest?.('input,button,select,a')) return false;
    choose('ping');
    return true;
  }
  return {element,show,close,keydown,mousedown,get open() {return group >= 0;}};
}

// Tab keeps pointer lock while playing, so the same toggle works by key.
export function createRadioMute(radio) {
  const button = make('button','cp-radio-mute');
  function paint() {
    button.setAttribute('aria-pressed',String(radio.muted));
    button.replaceChildren(make('kbd','','R'), radio.muted
      ? t(' Team radio muted · Unmute',' Radio d’équipe coupée · Réactiver')
      : t(' Mute team radio',' Couper la radio d’équipe'));
  }
  button.onclick = () => { radio.toggleMute(); paint(); };
  window.addEventListener('maplanguagechange',paint);
  paint();
  return button;
}

export function radioCaptionText({sender,team,zone,text}, name) {
  return [sender ? name(sender) : team + ' Radio',zone,text].filter(Boolean).join(' · ');
}

// The network adapter renders through the neutral spectator and has its own
// HUD. Use the same voice queue, language, controls and mute as a solo round.
export function createNetworkRadio({playing,board,send,state,me,active,nickname,seatLabel}) {
  const canUse = () => active() && board.hidden && ['freeze','live','planted'].includes(state()?.phase);
  const menu = createRadioMenu({canUse,send});
  const caption = make('p','cp-radio-caption');
  caption.setAttribute('role','status');
  caption.hidden = true;
  playing.querySelector('.match-navigation').append(menu.element);
  playing.querySelector('.match-player-info').prepend(caption);
  let mute, receiver, until = 0;
  function reset() {
    menu.close();
    caption.hidden = true;
    const game = window.__G;
    if (receiver || !game?.matchRounds?.radio) return;
    receiver = game.matchRounds.radio;
    mute = createRadioMute(receiver);
    game.events.on('radio:clear',() => { caption.hidden = true; });
    game.events.on('radio:message',call => {
      caption.textContent = radioCaptionText(call,p => p.id === me()?.id ? t('You','Vous') :
        (p.networkHuman && nickname(p.id)) || seatLabel(p));
      caption.hidden = false;
      until = state().elapsed + Math.max(2,call.text.length * .08);
    });
  }
  function update() {
    if (!receiver) reset();
    if (receiver) receiver.networkTeam = me()?.team ?? null;
    if (!canUse()) menu.close();
    if (state().elapsed >= until) caption.hidden = true;
  }
  function keydown(event) {
    if (mute && !board.hidden && me() && event.code === 'KeyR') {
      if (!event.repeat) mute.click();
      return true;
    }
    if (event.metaKey || event.altKey || event.ctrlKey) return false;
    if (!menu.keydown(event)) return false;
    window.__G?.audio?.resume?.();
    return true;
  }
  return {keydown, mousedown:menu.mousedown, close:menu.close, reset, update,
    get open() { return menu.open; },
    scoreboard() { if (mute && me()) board.append(mute); }};
}
