// Dev server only. Keep both the archived art and the comparison controls
// out of the release. The same game modules drive a single match.
import {readFile, readdir} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {join,relative} from 'node:path';

// The standalone inspector needs the same complete atlas pairs as the game
// comparison, without the original art archive or any gameplay routes.
export function createOperatorSheets(source,operators=new Set(),plus=false) {
  // Match complete C pairs on page load. Never use a C tile map with a B
  // bitmap, and never substitute candidate art for a hostage, VIP or NPC.
  const study = 'output/whole-operators/c/roster/';
  const pilot = 'output/whole-operators/plus/roster/';
  const boots = 'output/whole-operators/cpp/roster/';
  const anatomy = 'output/whole-operators/cppp/roster/';
  const motion = 'output/whole-operators/cpppp/roster/';
  const ready = new Set();
  const baked = new Set();
  const cuffed = new Set();
  const reshaped = new Set();
  const animated = new Set();
  const pilotSheets={plus:[pilot,baked],cpp:[boots,cuffed],cppp:[anatomy,reshaped],cpppp:[motion,animated]};
  const pairSkin=skin=>skin==='cold_front'||skin==='gi_7';
  function refreshStudy(folder=study,available=ready) {
    available.clear();
    const pair=folder===boots||folder===anatomy||folder===motion;
    let files;
    try { files = new Set(readdirSync(join(source,folder))); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    for (const file of files) {
      const key = /^([a-z0-9_]+)-[a-z0-9_]+\.json$/.exec(file);
      if (!key) continue;
      if (pair ? !pairSkin(key[1]) : plus ? key[1]!=='cold_front' : !operators.has(key[1])) continue;
      const name = file.slice(0,-5);
      if(pair && !['motion','top','bottom'].every(page=>
        files.has(name+'.'+page+'.json') && files.has(name+'.'+page+'.webp')))continue;
      if (files.has(name+'.webp')) available.add(name);
    }
  }
  function refreshPairs(moving=false){
    refreshStudy(boots,cuffed);
    refreshStudy(anatomy,reshaped);
    if(moving)refreshStudy(motion,animated);
    const other=moving?animated:cuffed;
    return new Set([...reshaped].filter(name=>other.has(name)));
  }
  function page(req,res,path){
    if(path==='/__anatomy/available.json'||path==='/__motion/available.json'){
      const pairs=refreshPairs(path==='/__motion/available.json');
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:JSON.stringify([...pairs]));
      return true;
    }
    return false;
  }
  function asset(path){
    if(/^\/__(?:plus|cp{2,4})\/roster\.json$/.test(path))return 'assets/vintage/roster.json';
    const match=/^\/__(plus|cp{2,4})\/(roster|locomotion(?:\/upper)?)\/([\w-]+)(\.(?:motion|top|bottom))?\.(json|webp|png)$/.exec(path);
    if(!match)return null;
    const [,version,dir,name,page='',ext]=match;
    const [folder,available]=pilotSheets[version];
    const key=pairSkin(name)?name+'-unarmed':name;
    if(dir==='roster' && available.has(key) && ext!=='png')
      return folder+key+page+'.'+ext;
    return page?null:'assets/vintage/'+dir+'/'+name+'.'+ext;
  }
  return {page,asset,study,pilot,ready,baked,cuffed,reshaped,animated,pairSkin,refreshStudy,refreshPairs};
}

export async function createOperatorComparison(source, root, tailored = false, painted = false, plus = false) {
  const archive = 'output/whole-operators/original/';
  const folder = join(source,archive);
  // A fresh D8 workspace may not have any of the earlier private artwork.
  // Only the legacy comparison requires the archived original roster.
  let roster,saved,archiveIssue;
  try {
    roster=JSON.parse(await readFile(join(folder,'roster.json'),'utf8'));
    saved=new Set(await readdir(join(folder,'roster')));
  }catch(error){
    if(!painted || error.code!=='ENOENT')throw error;
    archiveIssue='Missing original operator archive';
  }
  if (/^whole-v/.test(roster?.artRevision)) throw Error('Expected the original operator roster');
  const operators = new Set(saved?[...roster.OPS,...roster.MRC]:[]);
  for (const skin of operators) {
    if (!saved.has(skin+'.json')) archiveIssue??='Missing original operator '+skin;
    for (const item of roster.heldItems[skin]) {
      const key = skin+'-'+item;
      if (!saved.has(key+'.json') || !saved.has(key+'.webp'))
        archiveIssue??='Missing original loadout '+key;
    }
  }
  if(archiveIssue && !painted)throw Error(archiveIssue);
  const sheets=createOperatorSheets(source,operators,plus);
  const {study,pilot,ready,baked,cuffed,reshaped,animated,pairSkin,refreshStudy,refreshPairs}=sheets;
  // Only the two requested actor modules are loaded. First-person weapons,
  // effects, level and simulation always use the regular build.
  const map = {
    imports:{'./engine/sprites/actors.js':painted ? './engine/sprites/inspector-operator-painted.js' : './engine/sprites/inspector-operator-ab.js'},
    scopes:{'./engine/sprites/actors.js?original':{
      './engine/sprites/atlas.js':'./engine/sprites/inspector-operator-original.js'
    }}
  };
  if (tailored) map.scopes['./engine/sprites/actors.js?tailored'] = {
    './engine/sprites/atlas.js':'./engine/sprites/inspector-operator-tailored.js'
  };
  const html = (await readFile(join(root,'chokepoint.html'),'utf8')).replace('<head>',
    '<head>\n  <script type="importmap">'+JSON.stringify(map)+'</script>\n'+
    '  <link rel="stylesheet" href="engine/sprites/inspector-operator-ab.css">');
  const liveHTML=html.replace('inspector-operator-painted.js','inspector-operator-roster.js');
  function pilotPage(req,res,path,params) {
    if(sheets.page(req,res,path))return true;
    if (['/','/match','/play'].includes(path)) {
      const query=new URLSearchParams({map:'frontenac',variant:'defusal',ops:5,mrc:5,seed:18,
        look:'drag',q:'high',dynres:0,dbg:1,...(path==='/play'?{team:'OPS'}:{spectator:1,cam:'third'}),
        ...(path==='/'?{manual:1}:{}),
        pilot:path==='/'?'study':'live'});
      for(const key of ['lang','noaudio','art','boots','item','clip','dir','elevation','trial','q','detail','anatomy','motion','operator','frame'])
        if(params.has(key))query.set(key,params.get(key));
      const moving=query.get('motion')==='1'||query.get('art')==='cpppp';
      if(moving||query.get('anatomy')==='1'||query.get('art')==='cppp'){
        query.set(moving?'motion':'anatomy','1');
        if(moving)query.delete('anatomy');
        if(!pairSkin(query.get('operator')))query.set('operator','cold_front');
        if(query.get('art')!==(moving?'cppp':'cpp'))query.set('art',moving?'cpppp':'cppp');
        if(path==='/'&&!query.has('dir'))query.set('dir','0');
        if(path==='/'&&moving&&!query.has('clip'))query.set('clip','walk');
      }else if(query.get('boots')==='1'&&!query.has('art'))query.set('art','cpp');
      res.writeHead(302,{Location:'/chokepoint.html?'+query}).end();
      return true;
    }
    if(path!=='/chokepoint.html' || params.get('dbg')!=='1' || params.has('localMatch') || params.has('playback'))return false;
    const live=params.get('pilot')==='live';
    if(!live && (params.get('manual')!=='1'||params.get('spectator')!=='1'))return false;
    refreshStudy();
    refreshStudy(pilot,baked);
    const moving=params.get('motion')==='1';
    const pairs=refreshPairs(moving);
    const art=params.get('art');
    const actors='./engine/sprites/actors.js';
    const src='./engine/sprites/inspector-operator-';
    const target=src+(live?'plus-live':'plus')+'.js';
    // runtime.js warms the roster in parallel with map construction. Bind
    // it to the same asset cache as the live actors to avoid a second roster.
    const scope={'./engine/sprites/atlas.js':src+(art==='c'?'tailored':'plus-assets')+'.js'};
    const scopes=live&&art!=='d8'?{[actors+'?pilot']:scope,'./engine/runtime.js':scope}:{};
    const imports={imports:{[actors]:target},scopes};
    const paired=moving||params.get('anatomy')==='1';
    const clips=Object.fromEntries(library.variants.filter(item=>
      paired ? pairs.has('cold_front-'+item)||pairs.has('gi_7-'+item) : baked.has('cold_front-'+item)).map(item=>
      [item,Object.keys(library.performance('cold_front',item).actions)]));
    const page=html.replace(JSON.stringify(map),JSON.stringify(imports)).replace('<head>',
      '<head><meta name="operator-c" content="'+[...ready].join(' ')+'">'+
      '<meta name="operator-cpp" content="'+[...cuffed].join(' ')+'">'+
      '<meta name="operator-cppp" content="'+[...reshaped].join(' ')+'">'+
      '<meta name="operator-cpppp" content="'+(moving?[...animated].join(' '):'')+'">'+
      '<script type="application/json" id="operator-plus">'+JSON.stringify(clips)+'</script>');
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Set-Cookie':'cpTrial='+(params.get('trial')==='1'?'1':'0')+'; SameSite=Strict; Path=/; Max-Age=300'});
    res.end(req.method==='HEAD'?undefined:page);
    return true;
  }
  const library=painted && await import('./d8/catalog.mjs');
  // Keep a snapshot for each page load. A missing pose is an ordinary
  // fallback, so the renderer need never probe candidate files by URL.
  let entries,manifest;
  function loadCatalog(){
    if(!entries){
      const data=library.catalog();
      if(plus)data.items=data.items.filter(item=>item.skin==='cold_front');
      manifest=JSON.stringify(data);
      entries=new Map(data.items.map(({skin,item,ready})=>[skin+'/'+item,new Set(ready)]));
    }
  }
  function page(req,res,path,params) {
    if(painted && path==='/__d8/catalog.json'){
      loadCatalog();
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:manifest);
      return true;
    }
    if(plus)return pilotPage(req,res,path,params);
    const live=painted && params.get('roster')==='1';
    if(archiveIssue && !live && (path==='/' || path==='/play' ||
      (path==='/chokepoint.html' && params.get('dbg')==='1' && params.get('manual')==='1' &&
       params.get('spectator')==='1' && !params.has('localMatch') && !params.has('playback')))){
      res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:archiveIssue+'. The legacy comparison needs '+archive+
        '. Open /?roster=1 or /play?roster=1 to preview D8 with the current game art.');
      return true;
    }
    // The default D comparison remains a frozen Cold Front study. Only
    // an explicit roster comparison can use the playable match.
    if (painted && !live && path==='/play') {
      res.writeHead(302,{Location:'/'}).end();
      return true;
    }
    if (path === '/' || path === '/play') {
      const query = new URLSearchParams({map:'frontenac',variant:'defusal',ops:5,mrc:5,seed:18,
        look:'drag',q:'high',dynres:0,dbg:1, ...(path === '/play' ? {team:'OPS'} :
          {spectator:1,cam:'third',manual:1})});
      const keys=live?['roster','map','variant','seed','team','lang','noaudio','art','look','detail','elevation','dir','skin','item','clip','tick']:
        painted ? ['lang','noaudio','art','item','baseline','detail','elevation','dir'] : ['map','variant','seed','team','lang','noaudio','art','look'];
      for (const key of keys)
        if (params.has(key)) query.set(key,params.get(key));
      if (tailored && params.get('baseline') === 'a') query.set('baseline','a');
      if (painted && !live) query.set('pose','crouchWalk');
      else if (tailored && path==='/' && params.has('pose')) query.set('pose',params.get('pose'));
      res.writeHead(302,{Location:'/chokepoint.html?'+query}).end();
      return true;
    }
    if (path !== '/chokepoint.html' || params.get('dbg') !== '1' ||
        params.has('localMatch') || params.has('playback')) return false;
    if (painted && !live && (params.get('manual')!=='1' || params.get('spectator')!=='1')) return false;
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    if(live){
      entries=manifest=null;
      res.end(req.method==='HEAD'?undefined:liveHTML);
      return true;
    }
    if (tailored) refreshStudy();
    const page = tailored ? html.replace('<head>',
      '<head><meta name="operator-c" content="'+[...ready].join(' ')+'">') : html;
    res.end(req.method === 'HEAD' ? undefined : page);
    return true;
  }
  function asset(path) {
    if (painted) {
      const pose=/^\/__d8\/(detail|frames)\/([a-z0-9_]+)\/([a-z0-9_]+)\/([a-zA-Z0-9]+)\/(level|above|below|top|bottom)\/([0-7])\/([1-9]\d*)\.png$/.exec(path);
      if(pose){
        const [,size,skin,item,clip,view,dir,tick]=pose;
        loadCatalog();
        if(!entries.get(skin+'/'+item)?.has([clip,view,dir,tick].join('/')))return null;
        const file=library.paintingPath(skin,item,clip,view,+dir,+tick,size==='detail');
        if(!file)return null;
        const name=relative(source,file);
        return name.startsWith('..')?null:name;
      }
      if (path === '/studio.html') return 'output/whole-operators/d/index.html';
      if (path === '/stride.html') return 'output/whole-operators/d8/index.html';
      const elevation = /^\/__elevation(2x)?\/(above|below|top|bottom)\/((?:moretti_twin_40|kestrel_m4_suppressed)\/([0-7])-[1-8]\.png)$/.exec(path);
      if (elevation && (['above','below'].includes(elevation[2]) || elevation[4]==='0'))
        return 'output/whole-operators/elevations/'+(elevation[1]?'detail/':'frames/')+elevation[2]+'/'+elevation[3];
      const stride = /^\/__stride(2x)?\/((?:moretti_twin_40|kestrel_m4_suppressed)\/[0-7]-[1-8]\.png)$/.exec(path);
      if (stride) return 'output/whole-operators/d8/'+(stride[1]?'detail/':'frames/')+stride[2];
      const sprite = /^\/__painted(2x)?\/((?:moretti_twin_40|kestrel_m4_suppressed)\/[0-7]-[1357]\.png)$/.exec(path);
      if (sprite) return 'output/whole-operators/d/'+(sprite[1]?'detail/':'frames/')+sprite[2];
    }
    if(plus && /^\/__(?:plus|cp{2,4})\//.test(path)){
      return sheets.asset(path);
    }
    if (archiveIssue && !plus) return null;
    if (tailored && path.startsWith('/__tailored/')) {
      if (path === '/__tailored/roster.json') return 'assets/vintage/roster.json';
      const match = /^\/__tailored\/(roster|locomotion(?:\/upper)?)\/([\w-]+)\.(json|webp|png)$/.exec(path);
      if (!match) return null;
      const [,dir,name,ext] = match;
      const key = operators.has(name) || (plus && name==='cold_front') ? name+'-unarmed' : name;
      if (dir === 'roster' && ext !== 'png' && ready.has(key)) return study+key+'.'+ext;
      return 'assets/vintage/'+dir+'/'+name+'.'+ext;
    }
    if (plus) return null;
    if (path === '/__original/roster.json') return archive+'roster.json';
    const match = /^\/__original\/((?:roster|locomotion(?:\/upper)?)\/([\w-]+\.(?:json|webp|png)))$/.exec(path);
    if (!match) return null;
    // The old base bitmaps, upper/leg layers, VIP and NPCs are unchanged.
    return (match[1].startsWith('roster/') && saved.has(match[2]) ? archive : 'assets/vintage/')+match[1];
  }
  return {page,asset};
}
