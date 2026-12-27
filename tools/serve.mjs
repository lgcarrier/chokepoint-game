import { createReadStream } from 'node:fs';
import { stat,realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const reference = process.argv.includes('--furnace-reference');
const startInspector = process.argv.includes('--inspector') && !reference;
const folder = reference ? '../.cache/furnace-reference/' : '../dist/';
const root = await realpath(fileURLToPath(new URL(folder,import.meta.url)));
// Development UI only. Everything it renders comes from the local game build.
const source = await realpath(fileURLToPath(new URL('../',import.meta.url)));
const inspector = /^\/(?:inspector\.html|engine\/sprites\/inspector-[a-z-]+\.(?:js|css))$/;
const types = {'.js':'text/javascript','.json':'application/json','.cpmap':'application/json','.css':'text/css','.html':'text/html',
  '.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const port = Number(process.env.PORT || (reference ? 9450 : 8768));
createServer(async (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (startInspector && path === '/') return res.writeHead(302,{Location:'/inspector.html'}).end();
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
