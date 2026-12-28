// Loopback authoring server. Strict read-only routes, no game modifications.
import {createServer} from 'node:http';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import bundle from '../../../node_modules/playwright-core/lib/utilsBundle.js';
import {skins,variants,catalog,paintingPath,resolvePose,root,compensation} from './catalog.mjs';
import {guide} from './guide.mjs';
import {reference} from './sheet.mjs';
const {PNG}=bundle;

const frames=new Map();
let lastAtlas;
// Pull the installed B bitmap from the actual packed atlas. A regeneration
// of the rig would hide packing errors and give a misleading comparison.
export function current(skin,item,clip,dir,tick){
  const name=skin+'-'+item;
  if(!skins.includes(skin)||!variants.includes(item))throw Error('Unknown operator');
  if(lastAtlas?.name!==name){
    const path=new URL('../../../assets/vintage/roster/'+name,import.meta.url);
    const info=JSON.parse(readFileSync(fileURLToPath(path)+'.json'));
    const pixels=execFileSync('dwebp',[fileURLToPath(path)+'.webp','-quiet','-pam','-o','-'],{maxBuffer:96*1024*1024});
    const start=pixels.indexOf('ENDHDR\n')+7;
    const width=Number(pixels.subarray(0,start).toString().match(/WIDTH (\d+)/)[1]);
    lastAtlas={name,info,width,data:pixels.subarray(start)};
  }
  const {info,width,data}=lastAtlas;
  const index=(info.grid.actions[clip].row+tick-1)*8+dir;
  const [[,,w,h],l,t,,,[dx,dy]]=info.frames[index];
  const pixels=new PNG({width:384,height:256});
  const codes=Buffer.from(info.tiles[index],'base64'),stride=Math.ceil((dx+w)/16);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((y+dy)>>4)*stride+((x+dx)>>4),tile=codes.readUInt16LE(i*2)-1;
    if(tile<0)continue;
    const tx=tile*16%width+((x+dx)&15),ty=Math.floor(tile*16/width)*16+((y+dy)&15);
    const target=((y+2*t)*384+x+2*l)*4;
    pixels.data.writeUInt32LE(data.readUInt32LE((ty*width+tx)*4),target);
  }
  return pixels;
}
const resources={'/':'text/html','/index.html':'text/html','/studio.js':'text/javascript','/studio.css':'text/css',
  '/proof.html':'text/html','/proof.js':'text/javascript'};
export function studio(){
  return createServer((req,res)=>{
    function send(data,type='image/png',code=200){
      res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:data);
    }
    const json=value=>send(JSON.stringify(value),'application/json');
    const missing=()=>send('Unavailable','text/plain',404);
    if(!['GET','HEAD'].includes(req.method))return send('Read only','text/plain',405);
    try{
      const path=req.url.split('?')[0];
      if(Object.hasOwn(resources,path))return send(readFileSync(new URL(path==='/'?'index.html':path.slice(1),import.meta.url)),resources[path]+'; charset=utf-8');
      if(path==='/catalog.json')return json({...catalog(),originals:skins.filter(s=>existsSync(reference(s,'original')))});
      const proof=/^\/proof\/(\w+)\/(\w+)\.webp$/.exec(path);
      if(proof&&skins.includes(proof[1])&&variants.includes(proof[2]))
        return send(readFileSync(join(root,'proof',proof[1]+'-'+proof[2]+'.webp')),'image/webp');
      const refs=/^\/ref\/(\w+)\/(\w+)\.png$/.exec(path);
      if(refs&&skins.includes(refs[1])&&(variants.includes(refs[2])||['costume','original'].includes(refs[2])))
        return send(readFileSync(reference(refs[1],refs[2])));
      const match=/^\/(guide|current|paint|job)\/(\w+)\/(\w+)\/(\w+)\/(\w+)\/([0-7])\/([1-9]\d?)\.(json|png)$/.exec(path);
      if(!match)return missing();
      const [,kind,skin,item,clip,view,d,t,ext]=match;
      if((kind==='job')!==(ext==='json')||kind==='current'&&view!=='level')return missing();
      const args=[skin,item,clip,view,Number(d),Number(t)];
      let pose;
      try{pose=resolvePose(...args);}catch{return missing();}
      if(kind==='job')return json({id:pose.id,ready:!!paintingPath(...args),command:'node tools/operators/d8/produce.mjs prepare '+pose.id});
      if(kind==='paint'){
        const file=paintingPath(...args);
        return file?send(readFileSync(file)):missing();
      }
      if(!frames.has(path)){
        const image=kind==='guide'?guide(pose):current(skin,item,clip,Number(d),Number(t));
        const zoom=kind==='guide'?compensation(pose.state,image.scale):1;
        frames.set(path,{bytes:PNG.sync.write(image,{deflateLevel:2}),zoom});
        if(frames.size>256)frames.delete(frames.keys().next().value);
      }
      const {bytes,zoom}=frames.get(path);
      if(zoom!==1)res.setHeader('X-D8-Zoom',String(zoom));
      send(bytes);
    }catch(error){
      if(error.code==='ENOENT')return missing();
      console.error(req.url,error);
      send('Could not load the requested frame','text/plain',500);
    }
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||8773);
  studio().listen(port,'127.0.0.1',()=>console.log('D8 Operator Studio http://127.0.0.1:'+port+'/'));
}
