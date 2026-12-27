import assert from 'node:assert/strict';
import test from 'node:test';
import { createInspectorReview, createRadioReview, createSoundReview } from '../engine/sprites/inspector-review.js';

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

test('sound decisions survive reload per take, independently of animation reviews', () => {
  const storage = memoryStorage();
  const animations = createInspectorReview(storage);
  const sounds = createSoundReview(storage);
  const first = 'kestrel_m4/shot/1', second = 'kestrel_m4/shot/2';
  const issue = {status:'defect', note:'Click in the tail'};
  animations.set(first, defect);
  sounds.set(first, issue);
  sounds.set(second, {status:'passed'});
  sounds.set('retired', {note:'Old take'});
  const restored = createSoundReview(storage);
  assert.deepEqual(restored.get(first), issue);
  assert.deepEqual(createInspectorReview(storage).get(first), defect);
  assert.deepEqual(restored.totals([first,second]),
    {total:2, completed:2, remaining:0, passed:1, defect:1});
  const backup = restored.exportJSON([first,second].values());
  assert.deepEqual(JSON.parse(backup), {format:'chokepoint.sound-review', version:1,
    entries:[{id:first,...issue}, {id:second,status:'passed',note:''}]});
  assert.equal(JSON.parse(restored.exportJSON()).entries.length, 3);
  assert.throws(() => animations.importJSON(backup), /Invalid animation review file/);
  assert.throws(() => sounds.importJSON(animations.exportJSON()), /Invalid sound review file/);
  restored.reset(first);
  assert.deepEqual(createSoundReview(storage).get(first), {status:'unreviewed', note:''});
  assert.equal(restored.importJSON(backup, [first,second]), 2);
  assert.deepEqual(createSoundReview(storage).get(first), issue);
});

test('radio reviews keep each voice separate and reject other inspectors’ backups', () => {
  const storage = memoryStorage();
  const ops = 'radio/coverme/fr-CA/OPS', mrc = 'radio/coverme/fr-CA/MRC';
  const issue = {status:'defect', note:'Début coupé'};
  const radio = createRadioReview(storage);
  radio.set(ops, issue);
  radio.set(mrc, {status:'passed'});
  radio.set('retired', {note:'Previous voice'});
  const backup = radio.exportJSON([ops,mrc]);
  assert.deepEqual(JSON.parse(backup), {format:'chokepoint.radio-review', version:1,
    entries:[{id:ops,...issue}, {id:mrc,status:'passed',note:''}]});
  for (const create of [createInspectorReview, createSoundReview]) {
    const other = create(storage);
    assert.equal(other.get(ops).status, 'unreviewed');
    other.set(ops, {status:'passed'});
    assert.throws(() => other.importJSON(backup));
    assert.throws(() => radio.importJSON(other.exportJSON()), /Invalid radio review file/);
  }
  const restored = createRadioReview(storage);
  assert.deepEqual(restored.get(ops), issue);
  assert.deepEqual(restored.totals([ops,mrc]), {total:2, completed:2, remaining:0, passed:1, defect:1});
  restored.reset(ops);
  assert.deepEqual(createRadioReview(storage).get(ops), {status:'unreviewed', note:''});
  assert.equal(restored.importJSON(backup, [ops,mrc]), 2);
  assert.deepEqual(createRadioReview(storage).get(ops), issue);
});

for (const [kind, create] of [['sound',createSoundReview], ['radio',createRadioReview]])
test(kind+' imports validate the entire batch before merging matching decisions', () => {
  const review = create(null);
  review.set('a', {status:'passed'});
  const before = review.exportJSON();
  const entry = {id:'a', status:'defect', note:'Too quiet'};
  for (const invalid of [{id:'a'}, {id:'unknown'}, {id:''}, {id:null}, {status:'pass'}, {note:0}]) {
    const entries = [entry, {...entry, id:'b', ...invalid}];
    const backup = JSON.stringify({...JSON.parse(before), entries});
    assert.throws(() => review.importJSON(backup, ['a','b']));
    assert.equal(review.exportJSON(), before);
  }
  assert.equal(review.persistent, false);
  assert.throws(() => review.set('', {status:'passed'}), {message:'Invalid '+kind+' review entry'});
});
