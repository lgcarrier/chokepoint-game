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

export const shieldPrefix = 'ballistic_shield_';
export function poleRotation(elevation, direction) {
  const delta=direction*Math.PI/4;
  return elevation==='top' ? delta-Math.PI : -delta;
}
export function hasItemSheet(roster, skin, item) {
  if (item.startsWith(shieldPrefix)) return !!roster.shieldCompanions?.[skin]?.includes(item.slice(shieldPrefix.length));
  return item === 'base' || !!roster.heldItems[skin]?.includes(item);
}

export async function loadOperator(skin, item = 'base', elevation = 'level') {
  const roster = await VintageAssets.getRoster();
  const actors = [...roster.OPS, ...roster.MRC, ...roster.special, ...roster.hostages, ...Object.keys(roster.vintageNPCs)];
  if (!actors.includes(skin)) throw Error('Unknown character ' + skin);
  const held = roster.heldItems[skin];
  const fallback = !hasItemSheet(roster, skin, item);
  const gun = item.replace(/_suppressed$/, '');
  if (fallback && (!held?.includes('unarmed') || !Object.hasOwn(CP_WEAPON_DATA.guns, gun))) {
    throw Error('No operator sheet for ' + skin + ' / ' + item);
  }
  const pole=elevation!=='level';
  if (pole && (!held || fallback || !['top','bottom'].includes(elevation))) throw Error('Unavailable elevation');
  // Base poses alias Unarmed. Only the held sheet owns the two pole files.
  const base = item==='base' ? (pole ? skin+'-unarmed' : skin) : skin+'-'+(fallback?'unarmed':item);
  const key = pole ? base+'.'+elevation : base;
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
  let extra;
  function close() {
    // Each inspector model owns a private cache. Closing it cannot affect
    // another operator, the comparison dialog, or a live game.
    atlas.image.close?.();
    extra?.close?.();
    surface.texture.dispose();
    atlas.texture.dispose();
  }
  const needsMotion = name => grid.supplement && actions[name]?.strideCount && /(Hit|Reload)$/.test(name);
  // Give a reviewer the requested moving action from the first displayed
  // frame, even when a live match would still show its temporary fallback.
  async function prepare(action) {
    if (needsMotion(action)) await assets.motion(atlas);
  }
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

  // Fit the full turn about the world pivot, including long barrels. Hold
  // that scale throughout the animation and across every lineup member.
  const sizes=new Map();
  function poleSize(action) {
    if (!pole || !actions[action]) return 0;
    if (!sizes.has(action)) {
      const {row,count}=actions[action];
      const radius=atlas.vintageCells.slice(row,row+count).reduce((r,[,l,t,right,bottom])=>{
        const x=Math.max(grid.cellWidth-2*l,2*right-grid.cellWidth);
        const y=Math.max(grid.cellHeight-2*t,2*bottom-grid.cellHeight);
        return Math.max(r,Math.hypot(x,y));
      },0);
      sizes.set(action,2*(Math.ceil(radius)+10));
    }
    return sizes.get(action);
  }

  function render(action, frame, direction, {gameScale = false, target, side=poleSize(action)} = {}) {
    const clip = actions[action];
    if (!clip || !Number.isInteger(frame) || frame < 0 || frame >= clip.count ||
        !Number.isInteger(direction) || direction < 0 || direction >= (pole?8:grid.directions) ||
        (clip.directions && !clip.directions.includes(direction))) {
      throw RangeError('Unavailable frame for ' + key + ' / ' + action);
    }
    const rear = action === 'rearPistol';
    const row = clip.row + (rear ? 0 : frame);
    const column = pole ? 0 : rear ? frame : direction;
    const [rect, x, y, , , layers] = assets.actorCell(atlas, row, column);
    const [, , width, height] = rect;
    surface.draw(atlas, rect, layers);
    // Batch checks reuse one surface across the whole roster. The interactive
    // views keep independent canvases for zooming and PNG export.
    const canvas = target || document.createElement('canvas');
    // A long fallback prop can protrude past the neutral body's cell.
    const pad = prop?.width > .33 ? 16 : 0;
    const w = side || grid.cellWidth*2 + 2*pad, h = side || grid.cellHeight*2;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const footY = canvas.height * grid.footY;
    const walkingLow = action === 'crouchWalk' || action === 'raisedCrouchWalk';
    const drawnHeight = walkingLow ? 1.40 :
      item === 'defusal_kit' && action === 'objectiveRaisedKneeling' ? 1.64 : 0;
    const scale = gameScale && !grid.wholeBody && drawnHeight ? grid.crouchHeight / drawnHeight : 1;
    const ctx = canvas.getContext('2d');
    if (target) {
      ctx.resetTransform();
      ctx.clearRect(0,0,w,h);
    }
    ctx.imageSmoothingEnabled = !layers?.tiles;
    if (pole) {
      ctx.translate(w/2,h/2);
      ctx.rotate(poleRotation(elevation,direction));
      ctx.translate(-grid.cellWidth,-grid.cellHeight);
      ctx.scale(2,2);
    } else ctx.setTransform(2, 0, 0, 2 * scale, pad, footY * (1 - scale));
    let contacts = clip.contacts?.[frame]?.[direction] || [];
    if (prop && !contacts.length) {
      const pose = walkingLow || action === 'crouch' ? 'crouch' :
        ['walk','run','sheetWalk'].includes(action) ? 'walk' : 'idle';
      contacts = [handPositions[pose][direction]];
    }
    if (prop && direction === 4) drawPickup(ctx, prop, grid, contacts[0], direction);
    ctx.drawImage(surface.canvas, 0, 0, width, height, x, y, width / 2, height / 2);
    if (prop && direction !== 4) drawPickup(ctx, prop, grid, contacts[0], direction);
    const sources = layers?.foot ? [spritePath(atlas.gait.upperURL), spritePath(atlas.gait.legURL)] : [source];
    if (layers?.extra) {
      extra=layers.extra.image;
      sources.push(spritePath(layers.extra.src));
    }
    if (prop) sources.push(prop.source);
    const layer = layers?.foot ? 'Upper body + legs' : 'Full body';
    return {
      canvas, width, height, x:pad + 2*x, y:2*y, footY, scale,
      contacts:contacts.map(([u, v]) => [pad + 2*u, footY + (2*v - footY) * scale]),
      source:sources[0], sources, row, column, layer:prop ? layer + ' + pickup' : layer
    };
  }
  return {actions, key, source, fallback, prepare, poleSize, render, close, wholeBody:!!grid.wholeBody};
}
