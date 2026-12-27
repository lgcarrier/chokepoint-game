import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { radioCatalog, normalizeSearch } from '../engine/audio/inspector-radio-catalog.js';
import { ROUND_RADIO } from '../engine/radio.js';

const takes = radioCatalog();
const byId = new Map(takes.map(t => [t.id,t]));
const messages = takes.filter(t => t.number === 1);

test('Every shipped radio WAV appears once with a stable message, language and speaker key', () => {
  const files = readdirSync(new URL('../assets/radio/',import.meta.url),{recursive:true})
    .filter(file => file.endsWith('.wav')).map(file => file.replaceAll('\\','/'));
  assert.equal(takes.length,132);
  assert.equal(byId.size,takes.length);
  assert.deepEqual(takes.map(t => t.file).sort(),files.sort());
  assert.deepEqual(new Set(messages.map(t => t.item)),new Set(Object.keys(ROUND_RADIO.lines)));
  for (const [i,take] of takes.entries()) {
    const {id,item,language,speaker,number,count} = take;
    assert.equal(id,['radio',item,language,speaker].join('/'));
    assert.equal(item,messages[Math.floor(i/4)].item,id);
    assert.equal(number,i%4+1,id);
    assert.equal(count,4,id);
    assert.equal(language,number <= 2 ? 'en' : 'fr-CA',id);
    assert.equal(speaker,number%2 ? 'OPS' : 'MRC',id);
    assert.equal(take.cue,language,id);
    assert.equal(take.name,language === 'en' ? 'English' : 'Français (Québec)',id);
  }
});

test('Menu order and shortcuts match the game and include alternate and automatic messages', () => {
  const manual = messages.filter(t => t.shortcut);
  assert.deepEqual(manual.map(t => t.item),ROUND_RADIO.menus.flat());
  ROUND_RADIO.menus.forEach((menu,i) => menu.forEach((item,slot) => {
    const take = byId.get('radio/'+item+'/en/OPS');
    assert.equal(take.shortcut,'ZXC'[i]+(slot+1));
    assert.equal(take.category,['Team','Group','Reports'][i]);
    assert.equal(take.itemName,ROUND_RADIO.lines[item].menu);
  }));
  assert.equal(messages[messages.findIndex(t => t.item === 'roger')+1].item,'affirmative');
  for (const take of messages.filter(t => !t.shortcut)) {
    assert.equal(take.shortcut,'');
    assert.ok(take.category && take.itemName && take.itemName !== take.item,take.id);
  }
});

test('Each take uses its own audio file and localized caption, including shared victory captions', () => {
  for (const {id,item,itemName,speaker,language,file,caption,menu,shortcut,text} of takes) {
    const line = ROUND_RADIO.lines[item];
    const localized = language === 'fr-CA' ? line.fr : line;
    assert.equal(file,localized[speaker],id);
    assert.equal(caption,typeof localized.text === 'string' ? localized.text : localized.text[speaker],id);
    assert.ok(caption && menu,id);
    if (localized.menu) assert.equal(menu,localized.menu,id);
    for (const value of [id,itemName,byId.get('radio/'+item+'/fr-CA/OPS').menu,caption,shortcut,file])
      assert.ok(text.includes(normalizeSearch(value)),id+' missing '+value);
  }
});

test('Radio search accepts unaccented French and straight or curly apostrophes', () => {
  assert.equal(normalizeSearch('  J’AI ÉCOUTÉ ÇA  '),"j'ai ecoute ca");
  assert.ok(byId.get('radio/coverme/en/MRC').text.includes('protegez mes arrieres'));
  const french = byId.get('radio/reportingin/fr-CA/OPS').text;
  assert.ok(french.includes("ici l'unite"));
  assert.ok(french.includes('c6'));
  assert.ok(french.includes('fr-ca/ops/reportingin.wav'));
});
