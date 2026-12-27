// One key per operator/variant/clip. Editing a note needn't rewrite the whole
// checklist or overwrite a different clip being reviewed in another tab.
const format = 'chokepoint.first-person-review';
const empty = Object.freeze({status:'unreviewed', note:'', frame:null, ratio:''});

function browserStorage() {
  try { return globalThis.localStorage; }
  catch { return null; }
}

function record(id, value) {
  const {status, note, frame, ratio = ''} = value ?? {};
  if (typeof id !== 'string' || !id || !['unreviewed','passed','defect'].includes(status) ||
      typeof note !== 'string' || typeof ratio !== 'string' ||
      (frame !== null && (!Number.isSafeInteger(frame) || frame < 0)))
    throw Error('Invalid animation review entry');
  return Object.freeze({status, note, frame, ratio});
}

export function createInspectorReview(storage = browserStorage(), revision = '') {
  // Keep existing production checklists and backups intact. A new bake
  // starts a fresh review shared only by Candidate and Comparison.
  const prefix = revision ? 'chokepoint.candidate.v1/'+revision+'/' : 'chokepoint.inspector.v1/';
  const entries = new Map(), unsaved = new Set();
  try {
    for (let i = 0; i < storage?.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const id = key.slice(prefix.length);
      const raw = storage.getItem(key);
      try { entries.set(id, record(id, JSON.parse(raw))); }
      catch { /* A damaged record should not hide the rest of the checklist. */ }
    }
  } catch { storage = null; }

  const get = id => entries.get(id) || empty;
  function save(id, value) {
    const clear = value.status === 'unreviewed' && !value.note && value.frame === null && !value.ratio;
    if (clear) entries.delete(id);
    else entries.set(id, value);
    if (storage) {
      try {
        if (clear) storage.removeItem(prefix + id);
        else storage.setItem(prefix + id, JSON.stringify(value));
        unsaved.delete(id);
      } catch { unsaved.add(id); }
    }
    return value;
  }
  function set(id, patch) {
    return save(id, record(id, {...get(id), ...patch}));
  }
  function totals(ids) {
    // Count only current catalog keys (or the chosen filter), never stale entries.
    const keys = new Set(ids);
    let passed = 0, defect = 0;
    for (const id of keys) {
      const {status} = get(id);
      if (status === 'passed') passed++;
      if (status === 'defect') defect++;
    }
    const completed = passed + defect;
    return {total:keys.size, completed, remaining:keys.size-completed, passed, defect};
  }
  function exportJSON() {
    return JSON.stringify({format, version:1, revision:revision || undefined,
      entries:Array.from(entries, ([id,value]) => ({id,...value}))}, null, 2);
  }
  function importJSON(text, ids) {
    const file = JSON.parse(text);
    if (file?.format !== format || file.version !== 1 || !Array.isArray(file.entries))
      throw Error('Invalid animation review file');
    if ((file.revision ?? '') !== revision) throw Error('This checklist belongs to another build.');
    const allowed = ids && new Set(ids);
    const incoming = new Map();
    for (const item of file.entries) {
      const id = item?.id;
      if (incoming.has(id) || (allowed && !allowed.has(id)))
        throw Error('Duplicate or unknown animation review entry');
      incoming.set(id, record(id, item));
    }
    // Validate the entire file before replacing any local decisions.
    for (const [id, value] of incoming) save(id, value);
    return incoming.size;
  }
  return {
    get, set, reset:id => set(id, empty), totals, exportJSON, importJSON, revision,
    get persistent() { return !!storage && !unsaved.size; },
  };
}
