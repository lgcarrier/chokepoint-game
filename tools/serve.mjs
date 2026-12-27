import { createReadStream } from 'node:fs';
import { stat,realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCandidatePreview } from './inspector-candidates.mjs';

const reference = process.argv.includes('--furnace-reference');
const startInspector = !reference && (process.argv.includes('--radio-inspector') ? '/radio-inspector.html' :
  process.argv.includes('--sound-inspector') ? '/sound-inspector.html' :
  process.argv.includes('--inspector') && '/inspector.html');
const folder = reference ? '../.cache/furnace-reference/' : '../dist/';
const root = await realpath(fileURLToPath(new URL(folder,import.meta.url)));
// Development UI only. No private files go through the static build.
const source = await realpath(fileURLToPath(new URL('../',import.meta.url)));
const candidate = !reference && createCandidatePreview(root,
  process.env.CHOKEPOINT_ART_ROOT || resolve(source,'../chokepoint-game-art'));
const inspector = /^\/(?:(?:sound-)?inspector\.html|engine\/(?:sprites|audio)\/inspector-[a-z-]+\.(?:js|css))$/;
const types = {'.js':'text/javascript','.json':'application/json','.cpmap':'application/json','.css':'text/css','.html':'text/html',
  '.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const port = Number(process.env.PORT || (reference ? 9450 : 8768));
createServer(async (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    const url = new URL(req.url,'http://localhost');
    // The two listening tools share a page, transport and review dialogs.
    const path = !reference && url.pathname === '/radio-inspector.html' ?
      '/sound-inspector.html' : decodeURIComponent(url.pathname);
    if (path.startsWith('/__candidate/')) {
      if (!candidate) return res.writeHead(404).end();
      return await candidate(req,res,path,url.searchParams);
    }
    if (startInspector && path === '/') return res.writeHead(302,{Location:startInspector}).end();
    const local = !reference && inspector.test(path);
    const base = local ? source : root;
    const target = resolve(base, '.'+(path==='/'?'/index.html':path));
    const file = await realpath(target);
    if (!file.startsWith(base+sep) || (local && target !== file)) return res.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) throw Error('not a file');
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream',
      'Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD') return res.end();
    const stream = createReadStream(file);
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Chokepoint http://127.0.0.1:'+port+'/'));
