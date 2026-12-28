import * as THREE from '../../vendor/three/three.module.min.js';
import { createVintageAssets, VintageAssets } from './atlas.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';

// Match the pickup fallback in actors.js (fitHeldProp) and gear.js (setFrame).
// Most item sheets include the weapon and need no additional drawing.
const handPositions = {
  idle: [[46,73],[73,75],[60,75],[48,74],[43,75],[82,74],[71,75],[51,74]],
  walk: [[46,67],[65,69],[49,69],[46,68],[44,70],[81,68],[79,69],[60,69]],
  crouch: [[51,87],[54,88],[48,88],[46,91],[43,92],[79,90],[79,88],[72,88]]
};

async function pickup(item, gun) {
  const source = 'assets/vintage/props/' + item.replace(/_suppressed$/, '-suppressed') + '.webp';
  const image = new Image();
  image.src = source;
  await image.decode();
  const width = CP_WEAPON_DATA.guns[gun].category === 'Pistol' ? .33 : .88;
  const grip = gun === 'rh_45_covert' ? (item === gun ? .20 : .12) : gun === 'moretti_12g' ? .30 : .42;
  return { image, source, width, height: width * image.height / image.width, grip };
}

function drawPickup(ctx, prop, grid, [x, y], direction) {
  const side = Math.abs(Math.sin(direction * Math.PI / 4));
  const w = (.32 + .68 * side) * prop.width * grid.cellWidth / grid.worldWidth;
  const h = prop.height * grid.cellHeight / grid.worldHeight;
  ctx.save();
  ctx.translate(x, y);
  if (direction < 5) ctx.scale(-1, 1);
  ctx.drawImage(prop.image, -w * prop.grip, -h * .69, w, h);
  ctx.restore();
}

function spritePath(url) {
  return new URL(url).pathname.replace(/^.*\/assets\/vintage\//, 'assets/vintage/');
}

export async function loadOperator(skin, item = 'base') {
  const roster = await VintageAssets.getRoster();
  const actors = [...roster.OPS, ...roster.MRC, ...roster.special, ...roster.hostages, ...Object.keys(roster.vintageNPCs)];
  if (!actors.includes(skin)) throw Error('Unknown character ' + skin);
  const held = roster.heldItems[skin];
  const fallback = item !== 'base' && !held?.includes(item);
  const gun = item.replace(/_suppressed$/, '');
  if (fallback && (!held?.includes('unarmed') || !Object.hasOwn(CP_WEAPON_DATA.guns, gun))) {
    throw Error('No operator sheet for ' + skin + ' / ' + item);
  }
  const key = item === 'base' ? skin : skin + '-' + (fallback ? 'unarmed' : item);
  // Scope the game loader's decoded-image caches to this selection. A full
  // roster includes hundreds of large sheets, far too many to keep resident.
  const assets = createVintageAssets('assets/vintage/');
  const [atlas, sheet, prop] = await Promise.all([
    assets.loadHeldActor(THREE, key),
    assets.viewMetadata('roster/' + key),
    fallback ? pickup(item, gun) : null
  ]);
  const source = 'assets/vintage/roster/' + sheet.image;
  const grid = atlas.frames;
  const surface = assets.createActorSurface(THREE);
  const actions = {...grid.actions};
  if (prop) {
    // Missing firearm paintings use the neutral hands and the shelf pose
    // for both fire and reload. The objective animations belong to Unarmed.
    for (const name of Object.keys(actions)) if (name.startsWith('objective')) delete actions[name];
    actions.fire = actions.reload = grid.actions.objectiveShelfStanding || grid.actions.idle;
  }
  if (grid.rearPistolRow != null) {
    // The two frames are stored horizontally, with six empty cells after them.
    actions.rearPistol = {row:grid.rearPistolRow, count:2, fps:grid.actions.fire.fps, directions:[4]};
  }
  for (const name of ['walk', 'raisedWalk']) {
    const original = sheet.grid.actions[name];
    if (original && original.row !== actions[name]?.row)
      actions[name === 'walk' ? 'sheetWalk' : 'sheetRaisedWalk'] = original;
  }

  function render(action, frame, direction, {gameScale = false} = {}) {
    const clip = actions[action];
    if (!clip || !Number.isInteger(frame) || frame < 0 || frame >= clip.count ||
        !Number.isInteger(direction) || direction < 0 || direction >= grid.directions ||
        (clip.directions && !clip.directions.includes(direction))) {
      throw RangeError('Unavailable frame for ' + key + ' / ' + action);
    }
    const rear = action === 'rearPistol';
    const row = clip.row + (rear ? 0 : frame);
    const column = rear ? frame : direction;
    const [rect, x, y, , , layers] = assets.actorCell(atlas, row, column);
    const [, , width, height] = rect;
    surface.draw(atlas, rect, layers);
    const canvas = document.createElement('canvas');
    // A long fallback prop can protrude past the neutral body's cell.
    const pad = prop?.width > .33 ? 16 : 0;
    canvas.width = grid.cellWidth * 2 + 2 * pad;
    canvas.height = grid.cellHeight * 2;
    const footY = canvas.height * grid.footY;
    const walkingLow = action === 'crouchWalk' || action === 'raisedCrouchWalk';
    const drawnHeight = walkingLow ? 1.40 :
      item === 'defusal_kit' && action === 'objectiveRaisedKneeling' ? 1.64 : 0;
    const scale = gameScale && drawnHeight ? grid.crouchHeight / drawnHeight : 1;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2 * scale, pad, footY * (1 - scale));
    let contacts = clip.contacts?.[frame]?.[direction] || [];
    if (prop && !contacts.length) {
      const pose = walkingLow || action === 'crouch' ? 'crouch' :
        ['walk','run','sheetWalk'].includes(action) ? 'walk' : 'idle';
      contacts = [handPositions[pose][direction]];
    }
    if (prop && direction === 4) drawPickup(ctx, prop, grid, contacts[0], direction);
    ctx.drawImage(surface.canvas, 0, 0, width, height, x, y, width / 2, height / 2);
    if (prop && direction !== 4) drawPickup(ctx, prop, grid, contacts[0], direction);
    const sources = layers ? [spritePath(atlas.gait.upperURL), spritePath(atlas.gait.legURL)] : [source];
    if (prop) sources.push(prop.source);
    const layer = layers ? 'Upper body + legs' : 'Full body';
    return {
      canvas, width, height, x:pad + 2*x, y:2*y, footY, scale,
      contacts:contacts.map(([u, v]) => [pad + 2*u, footY + (2*v - footY) * scale]),
      source:sources[0], sources, row, column, layer:prop ? layer + ' + pickup' : layer
    };
  }
  return {actions, key, source, fallback, render};
}
