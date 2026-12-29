// Rebuild with "node tools/hostage-frames.mjs" after changing a rescue
// sheet. libwebp's dwebp is only needed here, never by the game or server.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const base = new URL('../assets/vintage/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name+'.json',base)));
const roster = read('roster');
const skins = [...roster.hostages, ...Object.keys(roster.vintageNPCs).filter(id => id !== 'mr_whiskers')];
const output = new URL('../engine/simulation/hostage-frames.js',import.meta.url);
const contours = [], index = new Map(), frames = {}, clips = {};

// Reproduce applyActorFrame's tight UVs (first/last texel centres), foot
// pivot, linear sampling and MeshBasicMaterial alpha test in centimetres.
function sheet(skin) {
  const {image,grid:g,frames} = read('roster/'+skin);
  const pam = execFileSync('dwebp',[fileURLToPath(new URL('roster/'+image,base)),'-quiet','-pam','-o','-'],
    {maxBuffer:32*1024*1024});
  const header = pam.subarray(0,pam.indexOf('ENDHDR')).toString('ascii');
  assert.match(header,/DEPTH 4/);
  const stride = 4 * Number(header.match(/WIDTH (\d+)/)[1]);
  const pixels = pam.subarray(header.length+7);
  const sx = 100*g.worldWidth/g.cellWidth, sy = 100*g.worldHeight/g.cellHeight;
  assert.equal(g.directions,8);
  return {actions:g.actions, sample(row,view) {
    const [[u,v,w,h],a,b,r,bot] = frames[row*g.columns+view];
    const left = (a-g.cellWidth/2)*sx, right = (r-g.cellWidth/2)*sx;
    const top = (g.footY*g.cellHeight-b)*sy, bottom = (g.footY*g.cellHeight-bot)*sy;
    const fx = (w-1)/(right-left), fy = (h-1)/(top-bottom);
    function visible(x,y) {
      if (x<left || x>=right || y>top || y<=bottom) return false;
      const tx=(x-left)*fx, ty=(top-y)*fy;
      const i=Math.floor(tx), j=Math.floor(ty), dx=tx-i, dy=ty-j;
      const p=(v+j)*stride+4*(u+i)+3;
      const upper=pixels[p]*(1-dx)+pixels[p+4]*dx;
      const lower=pixels[p+stride]*(1-dx)+pixels[p+stride+4]*dx;
      return upper*(1-dy)+lower*dy >= .46*255;
    }
    const rows = [];
    for (let y=0; y<top; y++) {
      const edges = [];
      for (let x=Math.floor(left); x<=Math.ceil(right); x++) {
        if (visible(x+.5,y+.5) !== (edges.length%2===1)) edges.push(x);
      }
      assert.equal(edges.length%2,0);
      rows.push(edges);
    }
    while (rows.length && !rows.at(-1).length) rows.pop();
    assert(rows.length>100 && rows.length<=220);
    return rows;
  }};
}

// The courier's rigid delivery box projects well past their back. Keep
// the swinging hand below it and the leading shoulder in the side views.
function excludePack(rows, mode, frame, view) {
  if (view!==2 && view!==6) return;
  for (let i=0;i<rows.length;i++) {
    const down=rows.length-i;
    let back;
    if (mode==='follow') {
      if (down<23 || down>66) continue;
      back=.53*(down-23);
    } else if (mode==='cower') {
      if (down<20 || down>67) continue;
      back=5+.23*(down-20);
    } else if (mode==='walk') {
      if (down<29 || down>72) continue;
      back=5+.16*(down-29);
    } else if (mode==='hit' && frame===0) {
      if (down<31 || down>76) continue;
      back=21-.45*(down-31);
    } else {
      if (down<29 || down>77) continue;
      back=0;
    }
    const edges=rows[i], clipped=[];
    for (let j=0;j<edges.length;j+=2) {
      const left=view===6 ? Math.max(edges[j],-Math.round(back)) : edges[j];
      const right=view===2 ? Math.min(edges[j+1],Math.round(back)) : edges[j+1];
      if (left<right) clipped.push(left,right);
    }
    rows[i]=clipped;
  }
}

// Measure the main connected run near eye level. A separate raised hand
// or sleeve must not move the head or receive its damage multiplier.
function centre(edges) {
  let width=0, x=0;
  for (let i=0;i<edges.length;i+=2) {
    if (edges[i+1]-edges[i]>width) {
      width=edges[i+1]-edges[i];
      x=Math.round((edges[i]+edges[i+1])/2);
    }
  }
  return x;
}

// Crown to neckline, including distinctive headwear. Keep a full-sized
// head when a follower bends both knees. Scale the rest from the neck.
const neckDepth = {chef:48, magician:40, foil_hat:42, disco_dave:38, carnavalier:37,
  bubba:36, sea_captain:35, silver_fox:33, nonna_rosa:29};
function encode(skin,mode,rows) {
  // Nonna's foreshortened follow pose has a larger face than her idle.
  const depth=skin==='nonna_rosa' && mode==='follow' ? 35 : neckDepth[skin] ?? 31;
  const neck=rows.length-depth;
  const headX=centre(rows[neck+14]), waistX=centre(rows[Math.round(neck*.64)]);
  const bytes=[neck,headX+128,waistX+128];
  for (let y=0;y<rows.length;) {
    const edges=rows[y];
    // Each strip stores its repeat count and number of disjoint spans
    // in one byte, followed by their signed left and right edges.
    let count=1;
    while (count<16 && rows[y+count]?.length===edges.length &&
           edges.every((x,i)=>x===rows[y+count][i])) count++;
    assert(edges.length<32 && edges.every(x=>Math.abs(x)<=80));
    bytes.push((count-1)*16+edges.length/2,...edges.map(x=>x+128));
    y+=count;
  }
  return Buffer.from(bytes).toString('base64');
}

function contour(skin,mode,frame,view,rows) {
  if (skin==='courier') excludePack(rows,mode,frame,view);
  const code=encode(skin,mode,rows);
  if (!index.has(code)) {
    const id=contours.length;
    contours.push(code);
    index.set(code,id);
    // Only fold an opposite view when all of its edges really match.
    const opposite=encode(skin,mode,rows.map(edges=>edges.reverse().map(x=>-x)));
    if (opposite!==code) index.set(opposite,~id);
  }
  return index.get(code);
}

// The middle fall drawing is a complete, grounded kneel on all rescue
// sheets. Hold just that image for a living civilian, never play the fall.
const kneels = new Map();
for (const skin of skins) {
  const atlas=sheet(skin), animations=frames[skin]={};
  const {death}=atlas.actions;
  assert.equal(death.count,3);
  atlas.actions.cower={row:death.row+1,count:1,fps:death.fps};
  for (const mode of ['idle','follow','walk','hit','cower']) {
    const clip=atlas.actions[mode];
    clips[mode] ??= clip;
    assert.deepEqual(clip,clips[mode],skin+' '+mode);
    const views=Array.from({length:clip.count},(_,f)=>
      Array.from({length:8},(_,view)=>atlas.sample(clip.row+f,view)));
    if (mode==='cower') kneels.set(skin,views[0]);
    else animations[mode]=views.map((row,f)=>row.map((rows,view)=>contour(skin,mode,f,view,rows)));
  }
}
// Append the kneels last to preserve the existing contour IDs.
for (const [skin,views] of kneels) {
  frames[skin].cower=[views.map((rows,view)=>contour(skin,'cower',0,view,rows))];
}
const source='// Generated by tools/hostage-frames.mjs. Eight views per live atlas row.\n'+
  'export const hostageClips = '+JSON.stringify(clips)+';\n'+
  'export const classicHostages = '+JSON.stringify(roster.hostages)+';\n'+
  'export const hostageThemes = '+JSON.stringify(roster.vintageHostageThemes)+';\n'+
  'export const hostageFrames = {\n'+Object.entries(frames).map(([key,ids])=>
    '  '+JSON.stringify(key)+': '+JSON.stringify(ids)+',\n').join('')+'};\n'+
  'export const contours = [\n'+contours.map(code=>'  "'+code+'",\n').join('')+'];\n';
if (process.argv.includes('--check')) {
  assert(readFileSync(output,'utf8')===source,'Regenerate hostage frames');
} else writeFileSync(output,source);
const views=Object.values(clips).reduce((n,clip)=>n+clip.count*8,0);
console.log(skins.length,'hostages,',skins.length*views,'views,',contours.length,'unique contours,',source.length,'bytes');
