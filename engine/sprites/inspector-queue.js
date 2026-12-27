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
  const dialog = $('queue'), results = $('results'), search = $('search'), filter = $('filter');
  const names = new Map(catalog.operators.map(op => [op.id, op.name]));
  const rows = catalog.views.filter(view => !view.problem).flatMap(view => view.actions.map(action => {
    const operator = names.get(view.skin);
    const text = [operator, view.name, action.name, action.key].join(' ').toLowerCase();
    return {operator, view, action, text};
  }));
  const counts = new Map(catalog.actions.map(action => [action.key, action.count]));
  const ratios = new Set(Array.from(document.querySelectorAll('[data-ratio]'), b => b.dataset.ratio));
  let page = 0;

  function button({operator, view, action}) {
    const {status, frame, note, ratio} = review.get(action.key);
    const row = document.createElement('button');
    row.dataset.status = status;
    const detail = frame === null ? '' : ' · ' + String(frame + 1).padStart(2, '0');
    row.append(element('span', operator), element('strong', view.name),
      element('span', action.name), element('small', labels[status] + detail));
    if (note) row.append(element('em', note));
    row.title = [operator, view.name, action.name, ratio, note].filter(Boolean).join(' · ');
    row.onclick = () => { dialog.close(); openAction(action); };
    return row;
  }

  function render() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = rows.filter(({text, action}) => {
      const {status, note} = review.get(action.key);
      if (filter.value && filter.value !== status) return false;
      return terms.every(word => text.includes(word) || note.toLowerCase().includes(word));
    });
    const total = matches.length;
    page = Math.max(0, Math.min(page, Math.ceil(total / pageSize) - 1));
    const start = page * pageSize, end = Math.min(total, start + pageSize);
    results.replaceChildren(...matches.slice(start, end).map(button));
    if (!total) results.append(element('p', 'No animations match this search and status.'));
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
    const {completed, total, passed, defect, remaining} = review.totals(counts.keys());
    $('progress').textContent = format(completed) + ' / ' + format(total);
    $('summary').textContent = format(passed) + ' passed · ' + format(defect) +
      (defect === 1 ? ' defect · ' : ' defects · ') + format(remaining) + ' unreviewed';
    if (dialog.open) render();
  }
  $('checklist').disabled = false;
  dialog.querySelector('h3').textContent = review.revision ? 'Candidate checklist · '+review.revision.slice(0,8) : 'Production checklist';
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
    link.href = URL.createObjectURL(new Blob([review.exportJSON()], {type:'application/json'}));
    link.download = review.revision ? 'chokepoint-candidate-'+review.revision+'.json' : 'chokepoint-animation-reviews.json';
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
      // The model validates the file format. Check catalog-specific playback
      // coordinates here before merging any decisions into the current review.
      for (const entry of JSON.parse(text)?.entries ?? []) {
        if (entry.frame >= counts.get(entry.id) || (entry.ratio && !ratios.has(entry.ratio)))
          throw Error('Unknown frame or aspect ratio.');
      }
      count = review.importJSON(text, counts.keys());
    } catch (error) {
      feedback('Import failed. ' + (error instanceof SyntaxError || error instanceof TypeError ?
        'Choose a valid animation review file.' : error.message));
      return;
    }
    refresh();
    changed();
    feedback('Imported ' + format(count) + (count === 1 ? ' review.' : ' reviews.'));
  };
  refresh();
  return refresh;
}
