// node tools/operators/audit.mjs cold_front-kz_47 [other sheets...] | --all
// Scans the current staging directory one WebP at a time. Repeated runs reuse
// completed reports unless the sheet, manifest or audit changed. Use --force
// to rebuild them. All reported bounds are native pixels in the full cell.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../output/whole-operators/',import.meta.url));
const study = process.argv.includes('--tailored');
const stage = root+(study?'c/roster/':'stage/'), output = root+(study?'c/audit/':'audit/');
const threshold = Math.ceil(.46*255), minimum = 12;
const pgm = Buffer.allocUnsafe(4096*4096+128);
export const masks = new Uint16Array(65537*16);

// Once the base page has been checked, gather just the masks named by a
// compact supplemental page. Read every source before overwriting any ID.
export function gatherMasks(ids,available){
  const compact=new Uint16Array(ids.length*16);
  for(const [i,id] of ids.entries()){
    if(!Number.isInteger(id)||id<=0||id>available)throw Error('Invalid shared tile '+id);
    compact.set(masks.subarray(id*16,(id+1)*16),i*16);
  }
  masks.set(compact,16);
}

// Index the decoded alpha as sixteen 16-bit scanlines per tile. ID zero
// stays transparent. This also avoids allocating one RGBA buffer per pose.
export async function decode(path,first=0) {
  const child = spawn('dwebp',['-quiet',path,'-alpha','-o','-'],{stdio:['ignore','pipe','inherit']});
  const done = once(child,'close');
  let length = 0;
  for await (const chunk of child.stdout) {
    chunk.copy(pgm,length);
    length += chunk.length;
  }
  const [code] = await done;
  const header = /^P5\s+(\d+)\s+(\d+)\s+255\n/.exec(pgm.toString('latin1',0,64));
  if (code !== 0 || !header) throw Error('Cannot decode '+path);
  const width = +header[1], height = +header[2], start = header[0].length;
  if (width%16 || height%16 || width*height > 4096*4096 || start+width*height !== length)
    throw Error('Invalid tile sheet '+path);
  for (let y=0, offset=start; y<height; y++) {
    let index = 16*(first+1) + (y>>4)*width + (y&15);
    for (let x=0; x<width; x+=16, index+=16) {
      let bits = 0;
      for (let i=0;i<16;i++) bits |= (pgm[offset++] >= threshold) << i;
      masks[index] = bits;
    }
  }
  return width*height/256;
}

// Label horizontal spans, joining adjacent rows when they overlap or touch
// diagonally. The maximum possible run count is a checkerboard at 384x256.
const runs = 384*256/2;
const left = new Uint16Array(runs), right = new Uint16Array(runs), row = new Uint16Array(runs);
const parent = new Uint16Array(runs), area = new Uint32Array(runs);
function label(i) {
  while (parent[i] !== i) i = parent[i] = parent[parent[i]];
  return i;
}
export function components(codes,w,h,ox,oy,limit) {
  const cols = Math.ceil((ox+w)/16);
  if (codes.length !== 2*cols*Math.ceil((oy+h)/16)) throw Error('Tile count mismatch');
  let count = 0, previous = 0;
  for (let y=0;y<h;y++) {
    const start = count, v = y+oy, base = (v>>4)*cols*2;
    for (let x=-ox, k=base;x<w;x+=16,k+=2) {
      const tile = codes[k] | (codes[k+1]<<8);
      if (tile>limit) throw Error('Invalid tile '+tile);
      let bits = masks[tile*16+(v&15)];
      if (x<0) bits &= 65535 << -x;
      if (x+16>w) bits &= (1<<(w-x))-1;
      while (bits) {
        // Adding the first set bit carries through the entire run of ones.
        const first = bits & -bits, next = bits+first;
        const l = x+31-Math.clz32(first), r = x+31-Math.clz32(next & -next);
        if (count>start && right[count-1]===l) right[count-1] = r;
        else { left[count]=l; right[count]=r; row[count]=y; count++; }
        bits &= next;
      }
    }
    for (let i=start;i<count;i++) {
      while (previous<start && right[previous]<left[i]) previous++;
      parent[i]=i;
      area[i]=right[i]-left[i];
      for (let j=previous;j<start && left[j]<=right[i];j++) {
        const id = label(j);
        if (id!==i) { parent[id]=i; area[i]+=area[id]; }
      }
    }
    previous=start;
  }
  let largest = -1;
  const detached = [];
  for (let i=0;i<count;i++) if (parent[i]===i && area[i]>=minimum) {
    if (largest<0 || area[i]>area[largest]) {
      if (largest>=0) detached.push(largest);
      largest=i;
    } else detached.push(i);
  }
  return {body:largest<0 ? 0 : area[largest], parts:detached.map(id => {
    let l=w,t=h,r=0,b=0;
    for (let i=0;i<count;i++) if (label(i)===id) {
      l=Math.min(l,left[i]); r=Math.max(r,right[i]);
      t=Math.min(t,row[i]); b=Math.max(b,row[i]+1);
    }
    return [area[id],l,t,r-l,b-t];
  })};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
const stamp = path => statSync(path).mtimeMs;
const version = stamp(new URL(import.meta.url));
const args = process.argv.slice(2).filter(v=>v!=='--tailored'), force = args.includes('--force');
const names = args.includes('--all') ? readdirSync(stage).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)) :
  args.filter(s=>s!=='--force').map(s=>s.replace(/\.(json|webp)$/,''));
if (!names.length) throw Error('Specify operator-item sheet names or --all');
mkdirSync(output,{recursive:true});
let skipped=0, cells=0, flagged=0;
for (const name of names) {
  if (!/^[a-z0-9_]+-[a-z0-9_]+$/.test(name)) throw Error('Invalid sheet: '+name);
  const json = stage+name+'.json', webp = stage+name+'.webp', file = output+name+'.json';
  const source = () => [version,stamp(json),stamp(webp)].join('/');
  const revision = source();
  let report;
  if (!force) {
    try { report = JSON.parse(readFileSync(file,'utf8')); }
    catch (error) { if (error.code!=='ENOENT' && !(error instanceof SyntaxError)) throw error; }
  }
  if (report?.revision===revision) skipped++;
  else {
    const {grid,tiles,frames,image} = JSON.parse(readFileSync(json,'utf8'));
    if (image!==name+'.webp' || frames.length!==grid.rows*grid.columns || frames.length!==tiles.length)
      throw Error('Invalid manifest '+name);
    const limit = await decode(webp);
    const clips = Object.entries(grid.actions), cache = new Map(), findings = [];
    let worst = 0;
    for (let i=0;i<frames.length;i++) {
      const [[,,w,h],l,t,r,b,[ox,oy]] = frames[i];
      if (w>384 || h>256 || w!==(r-l)*2 || h!==(b-t)*2 || ox<0 || oy<0 || ox>=16 || oy>=16)
        throw Error('Invalid crop '+name+' cell '+i);
      const id = [w,h,ox,oy,tiles[i]].join('/');
      if (!cache.has(id)) cache.set(id,components(Buffer.from(tiles[i],'base64'),w,h,ox,oy,limit));
      const {body,parts} = cache.get(id);
      const margin = 2*Math.min(l,t,grid.cellWidth-r,grid.cellHeight-b);
      if (body && !parts.length && margin>1) continue;
      const row = Math.floor(i/grid.columns);
      const [action,clip] = clips.find(([,c])=>row>=c.row && row<c.row+c.count);
      const detached = parts.map(([area,x,y,w,h]) => {
        worst = Math.max(worst,area);
        return {area,x:x+2*l,y:y+2*t,w,h};
      });
      findings.push({cell:i,action,frame:row-clip.row,direction:i%grid.columns,body,margin,detached});
    }
    if (source()!==revision) throw Error('Changed during audit: '+name);
    report = {name,revision,threshold,minimum,cells:frames.length,unique:cache.size,worst,findings};
    writeFileSync(file,JSON.stringify(report)+'\n');
    console.log(name,report.cells+' cells,',findings.length+' flagged, largest detached area',worst);
  }
  cells+=report.cells;
  flagged+=report.findings.length;
}
console.log({sheets:names.length,skipped,cells,flagged});
}
