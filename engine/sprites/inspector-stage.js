import * as THREE from '../../vendor/three/three.module.min.js';
import { VintageAssets } from './atlas.js';
import { createGearRenderer, configureScope } from './gear-renderer.js';
import { createArmPainter, readOperatorCloth } from './operator.js';
import { isSniper } from '../combat/firearms.js';
import { CPEquipmentRules } from '../simulation/equipment.js';

// Reuse the practice painter without mounting the game menus or saving a
// different player uniform. Baked views already have the right arm artwork.
const painters = new WeakMap();
export async function loadOutfit(view, assets = VintageAssets) {
  const {skin, id, key} = view;
  const [atlas, scopeImage] = await Promise.all([
    key ? assets.loadView(THREE, id, key) : assets.loadItem(THREE, id),
    assets !== VintageAssets && isSniper(id) ? assets.scopeImage(id) : null
  ]);
  const operator = {skin};
  if (!key) {
    // The same operator can be wearing different cloth in each build.
    if (!painters.has(assets)) painters.set(assets,new Map());
    const painter = painters.get(assets);
    if (!painter.has(skin)) {
      const cloth = readOperatorCloth(skin, await assets.operatorImage(skin));
      const arms = createArmPainter();
      painter.set(skin, (...args) => arms.paintArms(...args, cloth));
    }
    operator.paintArms = painter.get(skin);
  }
  return {atlas, operator, scopeImage};
}

// Sample the named clip directly, including variants that are difficult to
// trigger with live controls. A given cel always has the same framing when
// revisited. Partial ADS shots correspond to the phases in gear.js.
function aimAt(clip, index, count, sniper) {
  if (/^aim/.test(clip)) return 1;
  if (/^halfFire/.test(clip)) return sniper ? .5 : 1/3;
  if (/^almostFire/.test(clip)) return sniper ? 1 : 2/3;
  const position = index / Math.max(1, count-1);
  if (clip === 'lower') return 1-position;
  if (/^raise(?!d)/.test(clip)) return position;
  return 0;
}

export function createStage(canvas, scope) {
  const diagnostics = {hudRect:{}, spriteBounds:[], vintage:{canvas:[]}};
  let current, paint;
  return function draw(outfit, view, action, index, width, height) {
    const {atlas, operator} = outfit, {clip, scopeLevel, scopeKind} = action;
    if (current !== operator) {
      current = operator;
      paint = createGearRenderer(canvas, operator, diagnostics);
      if (outfit.scopeImage) scope.style.setProperty('--scope-art','url("'+outfit.scopeImage.src+'")');
      else scope.style.removeProperty('--scope-art');
    }
    const sniper = isSniper(view.id);
    const aimWeight = aimAt(clip,index,action.count,sniper);
    const zoom = sniper && (clip === 'raise' || clip === 'lower') ? Math.min(1,Math.max(0,(aimWeight-.7)/.3)) : 0;
    scope.hidden = !scopeLevel && !zoom;
    scope.dataset.kind = scopeKind || 'sniper';
    scope.dataset.level = String(scopeLevel || 1);
    scope.style.opacity = zoom ? String(zoom) : '';
    configureScope(scope, view.id, !!view.key);
    canvas.style.opacity = scopeKind === 'sniper' ? '0' : zoom ? String(1-zoom) : '';
    let objectiveText = '', objectiveLight = null;
    if (atlas.objectiveOverlay) {
      const elapsed = action.durations.slice(0,index).reduce((sum,t) => sum+t,0);
      if (view.id === 'defuse') {
        const done = clip.endsWith('_done');
        objectiveText = VintageAssets.formatC4Timer(CPEquipmentRules.bombSeconds - elapsed/1000);
        objectiveLight = done ? 'green_100' : 'red_100';
      } else if (clip === 'plant') {
        const progress = (elapsed + action.durations[index]/2) / action.duration;
        const digits = atlas.codeEntry.findLast(([at]) => progress >= at);
        objectiveText = digits?.[1] || '';
        if (digits === atlas.codeEntry.at(-1)) objectiveLight = 'red_100';
      }
    }
    diagnostics.objectiveOverlay = null;
    paint({width, height, atlas, selected:view.id, key:view.key, clip, index, aimWeight,
      showingDefuse:view.id === 'defuse', objectiveText, objectiveLight, companion:view.companion,
      silenced:view.suppressed || clip.endsWith('Suppressed') || clip === 'detach'});
    canvas.dataset.frame = scopeLevel ? view.id + '/scope/' + scopeLevel : diagnostics.frame;
    return diagnostics;
  };
}
