import { createReadStream } from 'node:fs';
import { stat,realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCandidatePreview } from './inspector-candidates.mjs';

const startInspector = process.argv.includes('--radio-inspector') ? '/radio-inspector.html' :
  process.argv.includes('--sound-inspector') ? '/sound-inspector.html' :
  process.argv.includes('--operator-inspector') ? '/operator-inspector.html' :
  process.argv.includes('--inspector') && '/inspector.html';
const root = await realpath(fileURLToPath(new URL('../dist/',import.meta.url)));
// Development UI only. No private files go through the static build.
const source = await realpath(fileURLToPath(new URL('../',import.meta.url)));
const candidate = createCandidatePreview(root,
  process.env.CHOKEPOINT_ART_ROOT || resolve(source,'../chokepoint-game-art'));
const inspector = /^\/(?:(?:(?:sound|operator)-)?inspector\.html|engine\/(?:sprites|audio)\/inspector-[a-z-]+\.(?:js|css))$/;
const operatorPilot = /^\/operator-pilot\/(?:original\/)?(?:moretti_twin_40|kestrel_m4_suppressed)\/[012]-[1357]\.png$/;
const types = {'.js':'text/javascript','.json':'application/json','.cpmap':'application/json','.css':'text/css','.html':'text/html',
  '.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const plus = process.argv.includes('--operator-plus');
const painted = plus || process.argv.includes('--operator-d');
const tailored = painted || process.argv.includes('--operator-c');
const comparison = (tailored || process.argv.includes('--operator-ab')) &&
  await (await import('./operators/compare.mjs')).createOperatorComparison(source,root,tailored,painted,plus);
// The operator inspector also opens from the normal local launcher. Its
// reference pairs stay under output/ and never enter a production build.
const sheets = !comparison &&
  (await import('./operators/compare.mjs')).createOperatorSheets(source);
const port = Number(process.env.PORT || (plus ? 8774 : painted ? 8772 : tailored ? 8770 : comparison ? 8769 : 8768));
createServer(async (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    const url = new URL(req.url,'http://localhost');
    // The two listening tools share a page, transport and review dialogs.
    const path = url.pathname === '/radio-inspector.html' ?
      '/sound-inspector.html' : decodeURIComponent(url.pathname);
    if (comparison && comparison.page(req,res,path,url.searchParams)) return;
    if (sheets && sheets.page(req,res,path)) return;
    if (path.startsWith('/__candidate/')) {
      if (!candidate) return res.writeHead(404).end();
      return await candidate(req,res,path,url.searchParams);
    }
    if (startInspector && path === '/') return res.writeHead(302,{Location:startInspector}).end();
    const archivePath = comparison ? comparison.asset(path) :
      sheets && /^\/__cp{2,4}\//.test(path) && sheets.asset(path);
    const local = archivePath || inspector.test(path) || operatorPilot.test(path);
    const base = local ? source : root;
    const target = resolve(base, archivePath || '.'+(path==='/'?'/index.html':path));
    const file = await realpath(target);
    if (!file.startsWith(base+sep) || (local && target !== file)) return res.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) throw Error('not a file');
    // Only the isolated benchmark profile opts into a warm HTTP cache.
    const trial = plus && /(?:^|;\s*)cpTrial=1(?:;|$)/.test(req.headers.cookie || '');
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream',
      'Content-Length':info.size,'Cache-Control':trial?'private, max-age=300':'no-cache',
      ...(plus?{'Vary':'Cookie'}:{}),'X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD') return res.end();
    const stream = createReadStream(file);
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Chokepoint http://127.0.0.1:'+port+'/'));
