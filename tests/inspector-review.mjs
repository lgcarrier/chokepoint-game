import assert from 'node:assert/strict';
import test from 'node:test';
import { createInspectorReview } from '../engine/sprites/inspector-review.js';

const pistol = 'c_squadron/rh_45_covert/attach';
const rifle = 'c_squadron/kestrel_m4/attach';
const other = 'cold_front/rh_45_covert/attach';
const defect = {status:'defect', frame:1, ratio:'16:9', note:'Left sleeve ends inside the screen.'};

test('candidate decisions and backups stay with their own bake', () => {
  const storage = memoryStorage();
  const production = createInspectorReview(storage);
  const first = createInspectorReview(storage,'batch1');
  production.set(pistol,defect);
  first.set(pistol,{status:'passed'});
  const next = createInspectorReview(storage,'batch2');
  assert.equal(createInspectorReview(storage,'batch1').get(pistol).status,'passed');
  assert.deepEqual(createInspectorReview(storage).get(pistol),defect);
  assert.equal(next.get(pistol).status,'unreviewed');
  assert.throws(() => next.importJSON(first.exportJSON()), /another build/);
  assert.throws(() => production.importJSON(first.exportJSON()), /another build/);
  assert.throws(() => first.importJSON(production.exportJSON()), /another build/);
  assert.equal(createInspectorReview(null,'batch1').importJSON(first.exportJSON()),1);
});

function memoryStorage() {
  const items = new Map();
  return {
    get length() { return items.size; },
    key:i => Array.from(items.keys())[i],
    getItem:key => items.get(key) ?? null,
    setItem:(key,value) => items.set(key,value),
    removeItem:key => items.delete(key),
  };
}

test('review records survive reload by operator, variant and clip, with scoped totals', () => {
  const storage = memoryStorage();
  storage.setItem('chokepoint.operators.v1', 'unrelated');
  const a = createInspectorReview(storage), b = createInspectorReview(storage);
  assert.deepEqual(a.get(pistol), {status:'unreviewed', frame:null, ratio:'', note:''});
  a.set(pistol, defect);
  b.set(rifle, {status:'passed'});
  a.set(pistol, {frame:0});
  a.set(other, {note:'Compare the cuff'});
  const review = createInspectorReview(storage);
  assert.equal(review.persistent, true);
  assert.deepEqual(review.get(pistol), {...defect, frame:0});
  assert.deepEqual(review.totals([pistol,other,pistol,rifle]),
    {total:3, completed:2, remaining:1, passed:1, defect:1});
  assert.deepEqual(review.totals([pistol,other]),
    {total:2, completed:1, remaining:1, passed:0, defect:1});
  review.reset(pistol);
  assert.equal(createInspectorReview(storage).get(pistol).status, 'unreviewed');
  assert.equal(storage.getItem('chokepoint.operators.v1'), 'unrelated');
  assert.equal(storage.length, 3);
});

test('missing, unreadable or full storage leaves the in-memory checklist usable and exportable', () => {
  for (const storage of [null, {get length() { throw Error('blocked'); }},
    {...memoryStorage(), setItem() { throw Error('full'); }}]) {
    const review = createInspectorReview(storage);
    review.set(pistol, defect);
    assert.equal(review.persistent, false);
    assert.deepEqual(review.get(pistol), defect);
    const restored = createInspectorReview(memoryStorage());
    restored.set(rifle, {status:'passed'});
    assert.equal(restored.importJSON(review.exportJSON(), [pistol,rifle]), 1);
    assert.deepEqual(restored.get(pistol), defect);
    assert.equal(restored.totals([pistol,rifle]).completed, 2);
  }
});

test('corrupt browser data is isolated and invalid imports never silently replace review decisions', () => {
  const storage = memoryStorage();
  const original = createInspectorReview(storage);
  original.set(pistol, defect);
  original.set(rifle, {status:'passed'});
  storage.setItem(storage.key(1), 'broken');
  const review = createInspectorReview(storage);
  assert.deepEqual(review.get(pistol), defect);
  assert.equal(review.get(rifle).status, 'unreviewed');
  const clean = review.exportJSON();
  const file = JSON.parse(clean);
  assert.throws(() => review.importJSON('{}'));
  assert.throws(() => review.importJSON(clean, [other]));
  for (const invalid of [{frame:-1}, {frame:1.2}, {id:pistol}, {note:[]}, {status:'ok'}, {ratio:55}]) {
    file.entries = [{id:pistol,...defect,frame:7}, {id:rifle,...defect,...invalid}];
    assert.throws(() => review.importJSON(JSON.stringify(file)));
    assert.equal(review.exportJSON(), clean);
  }
});
