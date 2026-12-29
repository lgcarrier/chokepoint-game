import { MATCH_ROUND_CONFIG } from '../rules/config.js';

const {items} = MATCH_ROUND_CONFIG;
const grenades = ['frag_grenade','stun_grenade','smoke_grenade'];
const storageKey = 'chokepoint.switching.v1';
const defaults = {fast:true, frag_grenade:'', stun_grenade:'', smoke_grenade:'', ping:'Mouse1'};
const keys = {
  KeyF:'F', KeyV:'V', KeyG:'G', KeyY:'Y', KeyJ:'J', KeyK:'K', KeyL:'L',
  BracketLeft:'[', BracketRight:']', Minus:'−', Equal:'=', Semicolon:';', Quote:"'", Backslash:'\\', Slash:'/',
};
const bindings = [...grenades,'ping'];
const t = (en,fr) => globalThis.CZMapLanguage?.language === 'fr' ? fr : en;
const el = (tag,cls,text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

export const prefs = {...defaults};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  prefs.fast = saved?.fast !== false;
  for (const id of bindings) {
    const key = saved?.[id];
    if (key === '' || Object.hasOwn(keys,key) && !Object.values(prefs).includes(key)) prefs[id] = key;
  }
} catch { /* Storage can be unavailable inside an embedded game. */ }

export function mountSwitchSettings(container) {
  const panel = el('fieldset','cp-switch-settings');
  panel.append(el('legend','',t('Weapon switching & radio','Changement d’arme et radio')));
  const label = el('label','cp-fast-switch',t('Fast weapon switch','Changement d’arme rapide'));
  const toggle = el('input','');
  toggle.type = 'checkbox';
  toggle.name = 'fastSwitch';
  label.append(toggle);
  const note = el('small','');
  panel.append(label,note);
  const controls = new Map();
  function refresh() {
    toggle.checked = prefs.fast;
    note.textContent = prefs.fast ? t('1–5 or wheel to equip immediately. Turn off for classic click confirmation.',
      '1 à 5 ou molette pour équiper immédiatement. Désactiver pour confirmer par clic en mode rétro.') :
      t('Classic mode · Left-click to confirm the highlighted item.','Mode rétro · Clic gauche pour confirmer la sélection.');
    for (const [id,control] of controls) control.value = prefs[id];
  }
  function save() {
    refresh();
    try { localStorage.setItem(storageKey, JSON.stringify(prefs)); } catch {}
  }
  toggle.onchange = () => { prefs.fast = toggle.checked; save(); };
  for (const id of bindings) {
    const row = el('label','',id === 'ping' ? t('Contextual ping','Signal contextuel') : CPCombatUI.itemName(id));
    const select = el('select','');
    select.name = id;
    select.add(new Option(t('Unbound','Aucune touche'),''));
    if (id === 'ping') select.add(new Option(t('Middle click','Clic du milieu'),'Mouse1'));
    for (const [key,name] of Object.entries(keys)) select.add(new Option(name,key));
    select.onchange = () => {
      if (select.value) for (const other of bindings) if (prefs[other] === select.value) prefs[other] = '';
      prefs[id] = select.value;
      save();
    };
    controls.set(id,select);
    row.append(select);
    panel.append(row);
  }
  panel.append(el('small','',t('Bindings replace shortcuts on the same key. Backspace also drops your weapon.',
    'Une touche réassignée remplace son ancien raccourci. Retour arrière permet aussi de lâcher l’arme.')));
  const reset = el('button','',t('Restore defaults','Rétablir par défaut'));
  reset.type = 'button';
  reset.onclick = () => { Object.assign(prefs,defaults); save(); };
  panel.append(reset);
  container.append(panel);
  refresh();
  return panel;
}

export function slotItems(player, hasBomb) {
  const carried = player?.inventory ?? [];
  return [
    carried.filter(id => items[id]?.slot === 'primary' || id === 'ballistic_shield'),
    carried.filter(id => items[id]?.slot === 'secondary'),
    carried.filter(id => id === 'combat_knife'),
    grenades.filter(id => player?.grenades?.[id] > 0),
    hasBomb ? ['c4'] : [],
  ];
}

// Both clients provide the current authoritative loadout. The highlight may
// lead it by one sprite load or network round-trip, but can't grant an item.
export function createSlotPicker({root,loadout,active,equip,hasBomb}) {
  const panel = el('div','cp-slot-picker');
  panel.hidden = true;
  root.append(panel);
  let current, previous, pending, target, requestedAt, timer;
  const buckets = () => slotItems(loadout(),hasBomb());
  function sync() {
    const held = active();
    if (!held) return;
    if (held !== current) {
      if (current) previous = current;
      current = held;
    }
    if (target && (held === target || performance.now() - requestedAt > 900)) target = null;
  }
  function hide() {
    clearTimeout(timer);
    pending = target = null;
    panel.hidden = true;
  }
  function reset() {
    hide();
    previous = current = null;
  }
  function show(groups,index,id) {
    const names = [t('Primary','Principale'),t('Pistol','Pistolet'),t('Knife','Couteau'),
      t('Grenades','Grenades'),t('Objective','Objectif')];
    const player = loadout();
    // Kits activate as part of defusing. Show the tool and its action in
    // the objective cell without forcing an extra draw on the wheel.
    const kit = !groups[4].length && player?.hasDefusalKit;
    const strip = el('div','cp-slot-strip');
    groups.forEach((group,i) => {
      const cell = el('div','cp-slot-cell');
      const selected = i === 4 && kit ? 'defusal_kit' :
        group.includes(id) ? id : group.includes(current) ? current : group[0];
      cell.classList.toggle('highlight',index === i);
      cell.classList.toggle('empty',!selected);
      const key = el('b','',String(i+1));
      const art = el('span','cp-slot-art');
      // A range can carry the entire arsenal. Show its selected gun only.
      for (const item of i === 3 ? group : selected ? [selected] : []) {
        // Drawing the pre-tinted sheet avoids compiling a chain of GPU
        // filters when a player first opens the quick switch strip.
        const icon = CPCombatUI.icon(item,'stats',{variant:'mono',suppressed:!!player?.ammo?.[item]?.silenced});
        if (!icon) continue;
        if (i === 3 && item !== selected) icon.classList.add('stowed');
        art.append(icon);
      }
      const count = player?.grenades?.[selected] ?? 0;
      const caption = selected ? CPCombatUI.itemName(selected,true) + (count > 1 ? ' ×'+count : '') : names[i];
      cell.append(key,art,el('span','cp-slot-name',caption));
      strip.append(cell);
    });
    panel.replaceChildren(strip);
    if (pending) panel.append(el('span','cp-slot-confirm',t('Left-click to equip','Clic gauche pour équiper')));
    else if (index === 4 && kit) panel.append(el('span','cp-slot-confirm',
      t('Hold E at the bomb to defuse with the kit','Maintenir E près de la bombe pour utiliser la trousse')));
    panel.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide,pending ? 3000 : 1450);
  }
  function choose(groups,index,id,instant = false) {
    pending = null;
    if (id && !instant && !prefs.fast) pending = id;
    else if (id && id !== (target || current)) {
      target = id;
      requestedAt = performance.now();
      equip(id);
    }
    show(groups,index,id);
  }
  function key(event) {
    const digit = /^(?:Digit|Numpad)([1-5])$/.exec(event.code);
    const direct = grenades.find(id => prefs[id] && prefs[id] === event.code);
    if (!digit && !direct && event.code !== 'KeyQ') return false;
    if (event.repeat) return true;
    sync();
    const groups = buckets();
    const from = pending || target || current;
    if (direct) choose(groups,3,groups[3].includes(direct) ? direct : null,true);
    else if (digit) {
      const index = Number(digit[1])-1, group = groups[index];
      choose(groups,index,group.length ? group[(group.indexOf(from)+1) % group.length] : null);
    } else {
      const last = target ? current : previous;
      const id = groups.flat().find(item => item === last) ?? groups.flat().find(item => item !== current);
      if (id) choose(groups,groups.findIndex(group => group.includes(id)),id,true);
      else hide();
    }
    return true;
  }
  function wheel(event) {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return false;
    sync();
    const groups = buckets(), all = groups.flat();
    if (!all.length) return false;
    const start = all.indexOf(pending || target || current);
    const id = all[(start+Math.sign(event.deltaY)+all.length) % all.length];
    choose(groups,groups.findIndex(group => group.includes(id)),id);
    return true;
  }
  function confirm() {
    if (!pending) return false;
    const groups = buckets();
    const index = groups.findIndex(group => group.includes(pending));
    if (index < 0) hide();
    else choose(groups,index,pending,true);
    return true;
  }
  return {key,wheel,confirm,sync,hide,reset,dispose() { hide(); panel.remove(); }};
}

export function createTeamEconomy(container) {
  const panel = el('aside','cp-team-economy');
  container.append(panel);
  let last;
  return (me,players,nameOf) => {
    const team = players.filter(p => p.team === me.team && p.id !== me.id).map(p => ({
      name:nameOf(p), alive:p.alive, money:p.economy?.money ?? p.money,
      primary:p.economy?.primary ?? p.inventory?.find(id => items[id]?.slot === 'primary' || id === 'ballistic_shield'),
    }));
    const key = JSON.stringify(team);
    if (key === last) return;
    last = key;
    panel.replaceChildren(el('strong','',t('Team economy','Économie de l’équipe')));
    if (!team.length) panel.append(el('small','',t('No teammates','Aucun coéquipier')));
    for (const {name,alive,money,primary} of team) {
      const row = el('div','cp-team-row');
      const gun = el('span','cp-team-primary',!alive ? t('Eliminated','Éliminé') :
        primary ? CPCombatUI.itemName(primary,true) : t('No primary','Sans arme principale'));
      const icon = alive && primary && CPCombatUI.icon(primary,'stats');
      if (icon) gun.prepend(icon);
      row.append(el('span','cp-team-name',name),el('b','',Number.isFinite(money) ? '$'+Math.floor(money) : '—'),gun);
      panel.append(row);
    }
  };
}
