const $ = id => document.getElementById(id);
const pageSize = 25;
const format = n => n.toLocaleString('en-US');
const labels = {defect:'Defect', passed:'Passed', unreviewed:'Unreviewed'};

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

export function setupQueue(catalog, review, openAction, changed) {
  const names = new Map(catalog.operators.map(op => [op.id, op.name]));
  const rows = catalog.views.filter(view => !view.problem).flatMap(view => view.actions.map(action => {
    const operator = names.get(view.skin);
    const text = [operator, view.name, action.name, action.key].join(' ').toLowerCase();
    return {id:action.key, group:operator, item:view.name, name:action.name, text, value:action};
  }));
  const counts = new Map(catalog.actions.map(action => [action.key, action.count]));
  const ratios = new Set(Array.from(document.querySelectorAll('[data-ratio]'), b => b.dataset.ratio));
  return bindChecklist(rows, review, openAction, changed, {
    kind:'animation', ids:[...counts.keys()],
    title:review.revision ? 'Candidate checklist · '+review.revision.slice(0,8) : 'Production checklist',
    filename:review.revision ? 'chokepoint-candidate-'+review.revision+'.json' : 'chokepoint-animation-reviews.json',
    validate(text) {
      // Check catalog-specific playback coordinates before merging decisions.
      for (const entry of JSON.parse(text)?.entries ?? []) {
        if (entry.frame >= counts.get(entry.id) || (entry.ratio && !ratios.has(entry.ratio)))
          throw Error('Unknown frame or aspect ratio.');
      }
    }
  });
}

export function setupSoundQueue(takes, review, openTake, changed) {
  const rows = takes.map(take => ({
    id:take.id, group:take.category, item:take.itemName, name:take.name+' · Take '+take.number,
    text:take.text, value:take
  }));
  return bindChecklist(rows, review, openTake, changed, {
    kind:'sound', ids:takes.map(take => take.id),
    title:'Sound checklist', filename:'chokepoint-sound-reviews.json'
  });
}

export function setupRadioQueue(takes, review, openTake, changed, normalize) {
  const rows = takes.map(take => ({
    id:take.id, group:take.speaker+' · '+take.language, item:take.menu, name:take.caption,
    text:take.text, value:take
  }));
  return bindChecklist(rows, review, openTake, changed, {
    kind:'radio recording', ids:takes.map(take => take.id), normalize,
    title:'Radio checklist', filename:'chokepoint-radio-reviews.json'
  });
}

function bindChecklist(rows, review, open, changed, {kind, ids, title, filename, validate, normalize = s => s.toLowerCase()}) {
  const dialog = $('queue'), results = $('results'), search = $('search'), filter = $('filter');
  let page = 0;

  function button({id, group, item, name, value}) {
    const {status, frame = null, note, ratio} = review.get(id);
    const row = document.createElement('button');
    row.dataset.status = status;
    const detail = frame === null ? '' : ' · ' + String(frame + 1).padStart(2, '0');
    row.append(element('span', group), element('strong', item),
      element('span', name), element('small', labels[status] + detail));
    if (note) row.append(element('em', note));
    row.title = [group, item, name, ratio, note].filter(Boolean).join(' · ');
    row.onclick = () => { dialog.close(); open(value); };
    return row;
  }

  function render() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const matches = rows.filter(({text, id}) => {
      const {status, note} = review.get(id);
      if (filter.value && filter.value !== status) return false;
      return terms.every(word => text.includes(word) || normalize(note).includes(word));
    });
    const total = matches.length;
    page = Math.max(0, Math.min(page, Math.ceil(total / pageSize) - 1));
    const start = page * pageSize, end = Math.min(total, start + pageSize);
    results.replaceChildren(...matches.slice(start, end).map(button));
    if (!total) results.append(element('p', 'No '+kind+'s match this search and status.'));
    results.scrollTop = 0;
    $('page').textContent = total ? format(start+1) + '–' + format(end) + ' of ' + format(total) : '0 results';
    $('page-back').disabled = page === 0;
    $('page-next').disabled = end >= total;
  }

  function feedback(message = '') {
    const hint = review.persistent ? 'Saved in this browser. Import replaces matching reviews.' :
      'Some changes are in memory only. Export before closing.';
    $('storage').textContent = message ? message + ' ' + hint : hint;
  }
  function refresh() {
    const {completed, total, passed, defect, remaining} = review.totals(ids);
    $('progress').textContent = format(completed) + ' / ' + format(total);
    $('summary').textContent = format(passed) + ' passed · ' + format(defect) +
      (defect === 1 ? ' defect · ' : ' defects · ') + format(remaining) + ' unreviewed';
    if (dialog.open) render();
  }
  $('checklist').disabled = false;
  dialog.querySelector('h3').textContent = title;
  $('checklist').onclick = () => {
    feedback();
    render();
    dialog.showModal();
  };
  search.oninput = filter.onchange = () => { page = 0; render(); };
  $('page-back').onclick = () => { page--; render(); };
  $('page-next').onclick = () => { page++; render(); };

  $('storage').setAttribute('role','status');
  $('export').onclick = () => {
    const link = document.createElement('a');
    const text = kind === 'animation' ? review.exportJSON() : review.exportJSON(ids);
    link.href = URL.createObjectURL(new Blob([text], {type:'application/json'}));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    feedback('JSON download requested.');
  };
  const upload = $('upload');
  $('import').onclick = () => upload.click();
  upload.onchange = async () => {
    const file = upload.files[0];
    if (!file) return;
    upload.value = '';
    let count;
    try {
      const text = await file.text();
      validate?.(text);
      count = review.importJSON(text, ids);
    } catch (error) {
      feedback('Import failed. ' + (error instanceof SyntaxError || error instanceof TypeError ?
        'Choose a valid '+kind+' review file.' : error.message));
      return;
    }
    refresh();
    changed();
    feedback('Imported ' + format(count) + (count === 1 ? ' review.' : ' reviews.'));
  };
  refresh();
  return refresh;
}
