// Opt-in browser sweep against a served build: node tests/inspector-all.cjs
// Draw every frame, reading pixels only until the first visible cel of each
// action. The normal inspector UI and the sweep share a single asset cache.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/';

async function sweep() {
  const {VintageAssets} = await import('/engine/sprites/atlas.js');
  const {createInspectorCatalog} = await import('/engine/sprites/inspector-catalog.js');
  const {createStage, loadOutfit} = await import('/engine/sprites/inspector-stage.js');
  const {operators, views, actions} = await createInspectorCatalog(VintageAssets);
  const width = 384, height = 216;
  const canvas = document.createElement('canvas'), scope = document.createElement('div');
  scope.className = 'cp-scope';
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const draw = createStage(canvas, scope);

  function hasInk() {
    const pixels = ctx.getImageData(0, 0, width, height).data;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 32) return true;
    return false;
  }

  const blankViews = [], blankActions = [], seen = new Set();
  let frames = 0, current;
  try {
    for (const [number, view] of views.entries()) {
      current = view.skin+'/'+view.variant;
      const outfit = await loadOutfit(view);
      let painted = false;
      for (const action of view.actions) {
        let visible = false;
        for (let i = 0; i < action.count; i++) {
          current = action.key+' frame '+(i+1);
          draw(outfit, view, action, i, width, height);
          const expected = view.id+'/'+(action.scopeLevel ? 'scope/'+action.scopeLevel : action.clip+'/'+i);
          if (canvas.dataset.frame !== expected) throw Error('Unexpected frame '+canvas.dataset.frame);
          if (canvas.width !== width || canvas.height !== height) throw Error('Unexpected canvas size');
          if (action.scopeLevel && (scope.hidden || scope.style.opacity === '0')) throw Error('Scope hidden');
          // Full-screen sniper zoom replaces the sprite with a CSS overlay.
          if (!visible) visible = action.scopeKind === 'sniper' || hasInk();
          frames++;
        }
        if (!visible) blankActions.push(action.key);
        else if (action.scopeKind !== 'sniper') painted = true;
        seen.add(action.key);
      }
      if (!painted) blankViews.push(view.skin+'/'+view.variant);
      if ((number+1)%50 === 0 || number+1 === views.length)
        console.log('Sweep '+(number+1)+'/'+views.length+' views · '+seen.size+' actions · '+frames+' frames');
    }
  } catch (error) {
    throw Error(current+' — '+error.message);
  }
  return {operators:operators.length, views:views.length, actions:seen.size, frames, blankViews, blankActions,
    expectedActions:actions.length, expectedFrames:actions.reduce((sum,a) => sum+a.count,0)};
}

(async () => {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.text().startsWith('Sweep ')) console.log(message.text());
    });
    await page.goto(new URL('inspector.html', base).href, {waitUntil:'domcontentloaded'});
    await page.waitForSelector('#weapon[data-frame]', {state:'attached', timeout:90000});
    const result = await page.evaluate(sweep);
    console.log('Completely transparent actions (after_throw is intentional)', result.blankActions);
    assert.deepEqual(errors, []);
    assert.deepEqual(result.blankViews, []);
    assert.deepEqual(result.blankActions.filter(key => !key.endsWith('/after_throw')), []);
    assert.ok(result.operators && result.views && result.actions && result.frames);
    assert.equal(result.actions, result.expectedActions);
    assert.equal(result.frames, result.expectedFrames);
    console.log('Rendered', result.operators, 'operators,', result.views, 'views,', result.actions, 'actions,', result.frames, 'frames');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
