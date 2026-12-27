// This adapter lives on the development server. The art checkout is never a static root.
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';

const prefix = '/__candidate/assets/vintage/';
const overlays = new Set(['c4-overlay.json','c4-overlay-glyphs.png','c4-overlay-led.png',
  'apex_338-scope.png','rifle-scope.png']);
const types = {'.json':'application/json','.png':'image/png','.webp':'image/webp'};
// A legacy C4 bake only refreshes the four MRC views. A previous
// nine-operator bake may have left these five pairs on disk.
const practiceC4 = ['gi_7','sonder_9','c_squadron','navtac','vip'];
const c4Files = new Set(practiceC4.flatMap(id =>
  ['json','webp'].map(ext => 'equipment/'+id+'/c4.'+ext)));
// The original defuse-c4 bake only writes the four OPS pairs.
const defusePractice = ['jackal_crew','red_cell','free_rifles','cold_front','vip'];
const defuseFiles = new Set(defusePractice.flatMap(id =>
  ['json','webp'].map(ext => 'equipment/'+id+'/defuse-c4.'+ext)));

// Enumerate exact first-person paths from the GAME. Neither a private directory
// listing nor a string in a candidate manifest can add downloadable files.
async function productionPaths(game) {
  const root = join(game,'assets/vintage');
  const uniforms = new Set(await readdir(join(root,'uniforms')));
  const files = new Map();
  for (const entry of await readdir(root,{recursive:true,withFileTypes:true})) {
    if (!entry.isFile()) continue;
    const folder = relative(root,entry.parentPath).split(sep).join('/');
    const name = entry.name, path = folder+'/'+name;
    if ((folder === 'ui' && overlays.has(name)) || (folder === 'uniforms' && name.endsWith('.png')))
      files.set(path,null);
    else if (folder === 'practice' && ['c4.json','c4.png','c4-arms.png'].includes(name))
      files.set(path,'practice');
    else if (folder === 'weapons' && name.endsWith('.webp') ||
        (/^(pistols|smg-shotguns|equipment)\/[\w-]+$/.test(folder) || uniforms.has(folder+'.png')) &&
        /\.(webp|json)$/.test(name))
      files.set(path,basename(name,extname(name)));
  }
  return files;
}

async function checked(path) {
  if (await realpath(path) !== path) throw Error('Unexpected symbolic link');
  return path;
}

async function latest(bake, recipes) {
  const file = await checked(join(bake,'report.json'));
  await checked(join(bake,'assets/vintage'));
  const {mtimeNs} = await stat(file,{bigint:true});
  const bytes = await readFile(file,{flag:constants.O_RDONLY | constants.O_NOFOLLOW});
  const report = JSON.parse(bytes);
  if (report.mode !== 'bake' || !report.items) throw Error('No bake report');
  const revision = createHash('sha256').update(String(mtimeNs)).update(bytes).digest('hex').slice(0,20);
  const items = [], failed = [];
  // Partial bakes keep earlier outputs on disk. Only this report proves which
  // jobs succeeded. Deliberate differences from the release are normal.
  for (const name of recipes) {
    if (!name || !Object.hasOwn(report.items,name)) continue;
    const differences = report.items[name]?.differences;
    if (Array.isArray(differences) && differences.every(d => typeof d === 'string' && d.startsWith('changed ')))
      items.push(name);
    else failed.push(name);
  }
  const build = {available:items.length>0,items:items.sort(),failed:failed.sort(),revision};
  if (items.includes('c4') && report.items.c4.files === 19)
    build.c4Operators = practiceC4;
  if (items.includes('defuse-c4') && report.items['defuse-c4'].files === 19)
    build.defuseOperators = defusePractice;
  return build;
}

function localRequest({headers,socket}) {
  const {host,origin} = headers;
  const site = headers['sec-fetch-site'];
  return (host === '127.0.0.1:'+socket.localPort || host === 'localhost:'+socket.localPort) &&
    (!origin || origin === 'http://'+host) && (!site || site === 'same-origin' || site === 'none');
}

export function createCandidatePreview(game, artRoot) {
  const root = resolve(artRoot);
  let inventory;
  return async function preview(req,res,path,query) {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Content-Type-Options','nosniff');
    if (!localRequest(req)) return res.writeHead(403).end();
    const status = path === '/__candidate/status.json';
    if (!status && !path.startsWith(prefix)) return res.writeHead(404).end();
    let bake, build;
    try {
      inventory ??= await productionPaths(game);
      bake = join(await realpath(dirname(root)),basename(root),'build/bake');
      build = await latest(bake,new Set(inventory.values()));
    } catch {
      build = {available:false,items:[],failed:[],revision:''};
    }
    if (status) {
      res.writeHead(200,{'Content-Type':'application/json'});
      return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(build));
    }
    const key = path.slice(prefix.length);
    const recipe = inventory?.get(key);
    if (c4Files.has(key) && !build.c4Operators) return res.writeHead(404).end();
    if (defuseFiles.has(key) && !build.defuseOperators) return res.writeHead(404).end();
    if (!build.available || (recipe !== null && !build.items.includes(recipe))) return res.writeHead(404).end();
    if (query.has('v') && query.get('v') !== build.revision) return res.writeHead(409).end();
    const file = await checked(join(bake,'assets/vintage',key));
    const info = await stat(file);
    if (!info.isFile()) return res.writeHead(404).end();
    const body = req.method === 'HEAD' ? undefined :
      await readFile(file,{flag:constants.O_RDONLY | constants.O_NOFOLLOW});
    res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':body?.length ?? info.size});
    res.end(body);
  };
}
