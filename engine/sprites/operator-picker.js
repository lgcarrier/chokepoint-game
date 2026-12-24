// The briefing, pause menu and private room each need their own radio group.
let nextGroup = 0;

// Share the layout with tools/operator-lineup.mjs. VIPs have a single pose
// each, so additional VIPs only need another row once four slots are filled.
export function operatorLineup(roster) {
  const columns = 4, rows = [], cards = {};
  for (const [team, ids, rifle] of [
    ['OPS', roster.OPS, 'kestrel_m4'], ['MRC', roster.MRC, 'kz_47'], ['vip', roster.special, null]
  ]) {
    cards[team] = [];
    for (let i = 0; i < ids.length; i += columns) {
      const group = ids.slice(i, i + columns);
      const idle = rows.length;
      rows.push([group, rifle ? 'unarmed' : null]);
      if (rifle) rows.push([group, rifle]);
      for (const [column, id] of group.entries()) {
        cards[team].push({id, column, idle, selected:rows.length - 1});
      }
    }
  }
  return {columns, rows, cards};
}

export function createOperatorPicker(roster, choose, events) {
  const {columns, rows, cards} = operatorLineup(roster);
  const element = document.createElement('div');
  element.className = 'operator-picker';
  element.setAttribute('role', 'radiogroup');
  element.style.setProperty('--sheet-size', columns * 100 + '% ' + rows.length * 100 + '%');
  const name = 'operator-' + ++nextGroup;
  const inputs = [];

  function show(team, selected, locked = false) {
    element.hidden = !team;
    if (!team) return;
    const label = globalThis.CZMapLanguage?.language === 'fr' ? 'Opérateur' : 'Operator';
    element.setAttribute('aria-label', label + ' · ' + (team === 'vip' ? 'VIP' : CPIdentity.name(team)));
    if (element.dataset.side !== team) {
      element.dataset.side = team;
      inputs.length = 0;
      element.replaceChildren();
      for (const {id, column, idle, selected} of cards[team]) {
        const card = document.createElement('label');
        card.style.setProperty('--column', 100 * column / (columns - 1) + '%');
        card.style.setProperty('--idle', 100 * idle / (rows.length - 1) + '%');
        card.style.setProperty('--selected', 100 * selected / (rows.length - 1) + '%');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = id;
        input.autocomplete = 'off';
        card.addEventListener('pointerenter', event => {
          if (!input.disabled && event.pointerType !== 'touch') events.emit('ui:hover', {});
        });
        // Listen to the radio alone. A label click also activates its input.
        input.addEventListener('click', () => events.emit('ui:click', {}));
        const figure = document.createElement('span');
        figure.className = 'operator-figure';
        const caption = document.createElement('b');
        caption.textContent = CPIdentity.unit(id);
        figure.append(caption);
        card.append(input, figure);
        element.append(card);
        inputs.push(input);
      }
    }
    for (const input of inputs) {
      input.checked = input.value === selected;
      input.disabled = locked;
    }
  }

  element.addEventListener('change', event => choose(event.target.value));
  // Enter normally deploys from the title. Keep it local to the focused card.
  element.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.stopPropagation();
      event.target.click();
    }
  });
  return { element, show };
}
