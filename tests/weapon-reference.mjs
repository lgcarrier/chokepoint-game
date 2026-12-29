import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ammoLabel, CP_WEAPON_DATA} from '../engine/combat/arsenal.js';

test('The English weapon appendix and CSV match the current combat rules', () => {
  const tool = fileURLToPath(new URL('../tools/weapon-reference.mjs', import.meta.url));
  execFileSync(process.execPath, [tool, '--check']);
});

test('Public ammunition labels preserve distinct reserve pools in both languages', () => {
  const pools = new Set(Object.values(CP_WEAPON_DATA.guns).map(gun => gun.ammoType));
  const french = (en, fr) => fr;
  for (const translate of [undefined, french]) {
    const labels = [...pools].map(pool => ammoLabel(pool, translate));
    assert.equal(new Set(labels).size, pools.size);
    assert.doesNotMatch(labels.join(' '), /S&W|Lapua|Parabellum|ACP|NATO/i);
  }
  for (const [id, expected] of Object.entries({
    moretti_twin_40:'.40', apex_338:'.338 Magnum', volk_9x19:'9×19 mm', rh_45_covert:'.45',
    kestrel_m4:'5.56×45 mm', kz_47:'7.62×51 mm', arden_saw249:'5.56×45 mm (box)',
  })) assert.equal(ammoLabel(CP_WEAPON_DATA.guns[id].ammoType), expected);
  assert.equal(ammoLabel(CP_WEAPON_DATA.guns.arden_saw249.ammoType, french), '5.56×45 mm (boîte)');
  for (const file of ['player-manual.md','weapon-reference.md','weapon-reference.csv']) {
    const text = readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /S&W|Lapua|Parabellum|\bACP\b|\bNATO\b/i);
  }
});
