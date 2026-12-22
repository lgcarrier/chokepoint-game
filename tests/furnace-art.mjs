// Exercise the same declarative decorative geometry as the game without a GPU.
// Pixel comparisons of the complete scene run separately in the browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {art} from '../tools/furnace-art.mjs';
import {validateArt, backdrop, paintEquipment, paintSigns} from '../maps/community/v2/art.js';

const sample = () => JSON.parse(JSON.stringify(art));

test('cpmap/2 rejects invalid decorations before creating any graphics resources', () => {
  const a = sample();
  assert.equal(validateArt(a), a);
  const mutations = {
    'unexpected keys': a => { a.script = 'invalid'; },
    'unexpected panel keys': a => { a.equipment.panels[0].shader = 'external'; },
    'unknown atlas tile': a => { a.equipment.panels[0].finish = 'toString'; },
    'invalid stencil': a => { a.equipment.labels.gauge = '<script>'; },
    'too many characters': a => { a.equipment.labels.vent[0] = 'x'.repeat(37); },
    'too many panels': a => { a.equipment.panels = Array(129).fill(a.equipment.panels[0]); },
    'excessive total fittings': a => { a.equipment.panels = Array(103).fill(a.equipment.panels[0]); },
    'bad centers': a => { a.equipment.panels[0].center[1] = NaN; },
    'non-boolean top': a => { a.equipment.panels[0].top = 1; },
    'invalid bar color': a => { a.equipment.panels[0].bars[0][4] = 0x1000000; },
    'duplicate sign': a => { a.signs.designs[1].letter = 'A'; },
    'unknown sign': a => { a.signs.mounts[0][0] = 'X'; },
    'unexpected sign key': a => { a.signs.designs[0].url = 'image'; },
    'invalid sign material': a => { a.signs.designs[1].accent = 'red'; },
    'invalid mount': a => { a.signs.mounts[0].push(0); },
    'negative dimension': a => { a.signs.size[1] = -1; },
    'unexpected shape': a => { a.skyline.custom = []; },
    'invalid name': a => { a.skyline.name = '../invalid'; },
    'total instance limit': a => { a.skyline.box = Array(1024).fill(a.skyline.box[0]); },
    'unbounded transform': a => { a.skyline.cone[0][1] = Infinity; },
    'zero scale': a => { a.skyline.cylinder[1][3] = 0; },
    'invalid angle': a => { a.skyline.box[1][8] = '0'; }
  };
  for (const [name,change] of Object.entries(mutations)) {
    const value = sample();
    change(value);
    assert.throws(() => validateArt(value), /Invalid cpmap\/2 art/, name);
  }
});

test('cpmap/2 decorative batches survive serialization and support altered placement', () => {
  const a = validateArt(sample());
  const g = {THREE:T,scene:new T.Scene()};
  const skyline = backdrop(g,a,'custom',false);
  assert.equal(skyline.root.name,'custom-mill-skyline');
  assert.deepEqual(skyline.root.children.map(child=>child.count),[310,57,2]);
  assert.ok(skyline.root.children.every(child => child.isInstancedMesh && !child.castShadow));
  assert.equal(backdrop(g,a,'custom',true).root.children.length,0);
  a.skyline.box[0][0] = 11;
  a.skyline.cylinder = [];
  const edited = backdrop(g,validateArt(a),'other',false).root;
  assert.deepEqual(edited.children.map(child=>child.count),[310,2]);
  const transform = new T.Matrix4();
  edited.children[0].getMatrixAt(0,transform);
  assert.equal(transform.elements[12],11);
  const plain = validateArt({equipment:null,signs:null,skyline:null});
  assert.equal(paintEquipment(T,g.scene,plain,'other'),null);
  assert.equal(paintSigns(T,g.scene,plain,'other'),undefined);
  assert.equal(backdrop(g,plain,'other',false).root.children.length,0);
});

test('cpmap/2 machine relief, labels and signs are drawn from the package', t => {
  const a = sample();
  a.signs.header = 'LINE 2';
  a.equipment.labels.gauge = 'PRESS 08';
  validateArt(a);
  const text = [];
  const context = {
    beginPath(){}, arc(){}, fill(){}, clip(){}, fillRect(){}, strokeRect(){},
    fillText(label) { text.push(label); },
    moveTo(){}, lineTo(){}, stroke(){}, save(){}, restore(){}, translate(){},
    createLinearGradient() { return {addColorStop(){}}; }
  };
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = {createElement(type) {
    assert.equal(type,'canvas');
    return {getContext:() => context};
  }};
  const root = new T.Group();
  assert.deepEqual(paintEquipment(T,root,a,'custom'),{panels:10,fittings:36,meshes:2});
  paintSigns(T,root,a,'custom');
  const [panels,fittings,...signs] = root.children;
  assert.equal(panels.geometry.index.count,60);
  assert.equal(panels.material.map.image.width,1024);
  assert.equal(panels.geometry.getAttribute('uv').count,40);
  assert.equal(fittings.count,36);
  assert.equal(signs.length,6);
  assert.equal(new Set(signs.map(s=>s.material)).size,2);
  assert.ok(text.includes('PRESS 08'));
  assert.equal(text.filter(s=>s==='LINE 2').length,2);
  assert.deepEqual(signs.map(s=>[s.name,...s.position.toArray(),s.rotation.y]),
    a.signs.mounts.map(([letter,...pose])=>['custom-site-'+letter,...pose]));
});
