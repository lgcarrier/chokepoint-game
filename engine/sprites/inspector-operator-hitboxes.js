import { operatorRow } from '../simulation/operator-frames.js';
import { operatorPart, operatorShape } from '../simulation/operator-shapes.js';
import { poleRotation } from './inspector-operator-render.js';

const palette = {
  head: ['Head',255,94,91],
  chest: ['Chest & arms',43,216,246],
  stomach: ['Stomach',255,195,55],
  leg: ['Legs',185,143,255]
};

export function bindHitboxes(button, legend, redraw) {
  for (const [label,r,g,b] of Object.values(palette)) {
    const chip = document.createElement('span');
    chip.textContent = label;
    chip.style.setProperty('--chip', 'rgb('+[r,g,b]+')');
    legend.append(chip);
  }
  const note = document.createElement('small');
  note.textContent = 'Overlay follows the displayed frame. Combat uses base frames for moving reloads and hit reactions, and tilts level art past 69°.';
  legend.append(note);
  function set(available, on) {
    button.hidden = !available;
    button.setAttribute('aria-pressed', String(on));
    legend.hidden = !available || !on;
  }
  button.onclick = () => {
    set(true, legend.hidden);
    redraw();
  };
  return set;
}

const rowOf = ({item,action,frame}) => operatorRow(item==='base'?'unarmed':item,action,frame-1);
export const hasHitboxes = state => !!operatorShape(rowOf(state),0);

// Bound the cache independently of the number of operators and clips.
// All skins share a fitted body. One mask also covers every turn of a pole.
const masks = new Map();
function mask(row,view) {
  const key = row*10+view;
  if (masks.has(key)) return masks.get(key);
  const shape = operatorShape(row,view);
  if (!shape) return;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(canvas.width,canvas.height);
  const {data,width} = image;
  const left = Math.max(0,Math.floor(shape.left)), right = Math.min(width,Math.ceil(shape.right));
  const top = Math.max(0,Math.floor(shape.top)), bottom = Math.min(canvas.height,Math.ceil(shape.bottom));
  for (let y=top;y<bottom;y++) for (let x=left;x<right;x++) {
    const color = palette[operatorPart(row,view,x+.5,y+.5)];
    if (!color) continue;
    const i = (y*width+x)*4;
    data[i] = color[1];
    data[i+1] = color[2];
    data[i+2] = color[3];
    data[i+3] = 117;
  }
  // Outline each hit group without obscuring clothing detail in its interior.
  const stride = width*4;
  for (let y=top;y<bottom;y++) for (let x=left;x<right;x++) {
    const i = (y*width+x)*4+1, g = data[i];
    if (g && (g!==data[i-4] || g!==data[i+4] || g!==data[i-stride] || g!==data[i+stride]))
      data[i+2] = 248;
  }
  ctx.putImageData(image,0,0);
  if (masks.size>=24) masks.delete(masks.keys().next().value);
  masks.set(key,canvas);
  return canvas;
}

// Composite on the display canvas only. Review proofs and PNG downloads
// always use the original render, with the full motion page if requested.
export function overlayHitboxes(canvas,state,direction=state.direction) {
  const {elevation} = state;
  const view = elevation==='top'?8:elevation==='bottom'?9:direction;
  const image = mask(rowOf(state),view);
  if (!image) return;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.resetTransform();
  ctx.imageSmoothingEnabled = false;
  if (view>=8) {
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.rotate(poleRotation(elevation,direction));
    ctx.translate(-image.width/2,-image.height/2);
  }
  ctx.drawImage(image,0,0);
  ctx.restore();
}
