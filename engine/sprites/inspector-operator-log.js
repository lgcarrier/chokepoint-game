// Review the exact artwork that was on screen, even when two views share an atlas.
const originalKey = 'chokepoint.operator-inspector.v1';
export const tags = ['Missing weapon', 'Wrong item', 'Grip or fingers', 'Arm or wrist', 'Blur or low detail', 'Clipping or seam', 'Pose or direction', 'Other'];
export const cellId = ({operator, item, action, frame, direction, elevation='level'}) =>
  [operator,item,action,frame,direction].join('/')+(elevation==='level'?'':'/'+elevation);
export function selection(id) {
  const [operator,item,action,frame,direction,elevation='level'] = id.split('/');
  return {operator,item,action,frame:Number(frame),direction:Number(direction),elevation};
}
function clean(entry) {
  if (entry === 1) return 1;
  if (!entry || !Array.isArray(entry.tags) || !entry.tags.every(t=>tags.includes(t)) ||
      typeof entry.note !== 'string' || entry.note.length > 2000 || (!entry.note.trim() && !entry.tags.length)) {
    throw Error('Invalid review entry.');
  }
  return {tags:[...new Set(entry.tags)], note:entry.note.trim()};
}
export function openLog(validItem, warn, artRevision) {
  // Frame coordinates may be reused in a new bake. Keep the pre-upgrade
  // decisions intact and isolated, including any manually imported flags.
  const storageKey = artRevision ? originalKey+'.'+artRevision : originalKey;
  const reviews = new Map();
  const counts = new Map();
  let flags = 0;
  function set(id, entry) {
    const key = id.split('/').slice(0,2).join('/');
    const count = counts.get(key) || {seen:0, flagged:0};
    const old = reviews.get(id);
    const change = Number(!!entry && entry !== 1) - Number(!!old && old !== 1);
    flags += change;
    count.flagged += change;
    count.seen += Number(!!entry) - Number(!!old);
    counts.set(key,count);
    if (entry) reviews.set(id,entry);
    else reviews.delete(id);
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(reviews))); }
    catch { warn('Browser storage unavailable. Export your reviews before leaving.'); }
  }
  function validate(id,entry) {
    if (!/^[a-zA-Z0-9_]+\/[a-z0-9_]+\/[a-zA-Z0-9_]+\/[1-9]\d{0,2}\/[0-7](?:\/(top|bottom))?$/.test(id) ||
        !validItem(selection(id))) throw Error('This file contains an unavailable operator or item.');
    return [id,clean(entry)];
  }
  let hasOriginal = false,hasV1 = false;
  try {
    hasOriginal = !!artRevision && !!localStorage.getItem(originalKey);
    hasV1 = artRevision==='whole-v2' && !!localStorage.getItem(originalKey+'.whole-v1');
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const [id,entry] of Object.entries(stored)) set(...validate(id,entry));
  } catch { warn('Some saved entries could not be loaded.'); }
  return {
    hasOriginal,hasV1,
    get size() { return reviews.size; },
    get flagged() { return flags; },
    item(operator,item) { return counts.get(operator+'/'+item) || {seen:0, flagged:0}; },
    entries() { return [...reviews.entries()].reverse(); },
    get(cell) { return reviews.get(cellId(cell)); },
    change(cell, entry) { set(cellId(cell),entry); save(); },
    pass(cells) {
      for (const cell of cells) {
        const id = cellId(cell);
        if (!reviews.has(id)) set(id,1);
      }
      save();
    },
    serialize(link) {
      return JSON.stringify({format:storageKey, reviews:[...reviews].map(([id,value])=>{
        const cell = selection(id);
        return {...cell, status:value===1?'passed':'flagged', ...(value===1?{}:{...value,link:link(cell)})};
      })},null,2);
    },
    merge(data) {
      if (typeof data?.format==='string' && data.format.startsWith(originalKey) && data.format!==storageKey)
        throw Error('These reviews belong to another art revision.');
      if (data?.format !== storageKey || !Array.isArray(data.reviews)) throw Error('Choose an Operator Inspector review file.');
      const records = data.reviews.map(entry=>{
        if (!['passed','flagged'].includes(entry?.status)) throw Error('Invalid review status.');
        return validate(cellId(entry),entry.status==='passed'?1:entry);
      });
      let added=0;
      for (const [id,entry] of records) {
        // Never replace a local note or downgrade a flag with a pass.
        if (reviews.has(id) && (entry===1 || reviews.get(id)!==1)) continue;
        set(id,entry);
        added++;
      }
      save();
      return added;
    }
  };
}
