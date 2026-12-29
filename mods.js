import {isHarbor,isOriginalBlackSquall,validateHarbor} from './maps/community/v2/harbor-format.js';
import {isDistrict,districtLimit,validateDistrict,districtBlocks} from './maps/community/v2/district.js';
import { landscapeLimit, isLandscape, validateLandscape, buffers } from './maps/community/v2/landscape.js';
import { presentationEntry } from './maps/community/v2/presentation.js';
import { validateV2, previewPlan } from './maps/community/v2/format.js';

// Portable map packages. The launcher and the game share this reader. Packages
// contain only declarative data, with no scripts, filenames or network URLs.
(function (root) {
  'use strict';

  const format = 'cpmap/1';
  const maxBytes = 512*1024;
  const fileLimit = Math.max(maxBytes,landscapeLimit,districtLimit);
  const legacyBytes = 64*1024;
  const materials = Object.freeze(['stone', 'terracotta', 'zinc', 'wood', 'steel']);
  const teams = ['OPS', 'MRC'];
  const validId = id => typeof id === 'string' && /^mod-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 48;
  const number = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  const array = (v, n, max = n) => Array.isArray(v) && number(v.length, n, max);
  const center = ([a,b,c,d]) => [(a+c)/2,(b+d)/2];
  const overlap = (a,b) => a[0]<b[2] && b[0]<a[2] && a[1]<b[3] && b[1]<a[3];
  const contains = ([a,b,c,d], [x,z], margin = 0) =>
    x >= a + margin && z >= b + margin && x <= c - margin && z <= d - margin;

  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  function fields(value, keys, location) {
    check(value && Object.getPrototypeOf(value) === Object.prototype &&
      Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k)),
      location + ' requires exactly these fields: ' + keys.join(', '));
  }
  function title(value, length, field) {
    check(typeof value === 'string' && value.trim() === value && value.length <= length &&
      /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,!?()'’&+–—_-]*$/u.test(value), 'Invalid ' + field);
  }

  // Conservative horizontal preflight. A four-neighbour walk over half-metre
  // cells enlarged by capsule clearance rules out sealed starts and objectives.
  // The game still uses its own 3D physics and routing for the actual match.
  function connected(data, targets) {
    const [w,d] = data.size;
    const columns = 2*w+1;
    const cells = new Uint8Array(columns*(2*d+1));
    const id = ([x,z]) => Math.round(x*2+w) + columns*Math.round(z*2+d);
    for (let r=0; r<=d*2; ++r) {
      for (let c=0; c<columns; ++c) {
        const p = [(c-w)/2,(r-d)/2];
        if (!c || !r || c===2*w || r===2*d || data.blocks.some(b => contains(b.area,p,-.65))) {
          cells[c+r*columns] = 1;
        }
      }
    }
    const queue = [id(targets[0])];
    const offsets = [-1,1,-columns,columns];
    cells[queue[0]] = 2;
    for (let i=0; i<queue.length; ++i) {
      for (const delta of offsets) {
        const n = queue[i]+delta;
        if (!cells[n]) {
          cells[n] = 2;
          queue.push(n);
        }
      }
    }
    for (const target of targets) {
      check(cells[id(target)] === 2, 'Disconnected position at ' + target.join(', '));
    }
  }

  function validate(data) {
    check(data?.format===format || data?.format==='cpmap/2', 'Unsupported map format');
    check(validId(data.id), 'Map id must start with mod- and use lowercase slug notation');
    check(typeof data.version === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(data.version), 'Invalid version');
    fields(data.names, ['en','fr'], 'Names');
    title(data.names.en,48,'English title');
    title(data.names.fr,48,'French title');
    title(data.author,60,'author');
    if (typeof data.description === 'string') title(data.description,180,'description');
    else {
      fields(data.description,['en','fr'],'Descriptions');
      title(data.description.en,180,'English description');
      title(data.description.fr,180,'French description');
    }
    if (isHarbor(data)) return validateHarbor(data);
    if (isDistrict(data)) return validateDistrict(data);
    if (isLandscape(data)) return validateLandscape(data);
    if (data.format==='cpmap/2') return validateV2(data);
    fields(data, ['format','id','version','author','names','description','size','blocks','spawns','buyZones','variants'], 'Map');
    check(array(data.size,2) && data.size.every(n => Number.isInteger(n) && number(n,20,80)), 'Invalid map size');
    const [w,d] = data.size;
    const bounds = [-w/2,-d/2,w/2,d/2];
    const rectangle = (a, min, margin, label) => {
      check(array(a,4) && a.every(Number.isFinite) && a[2]-a[0]>=min && a[3]-a[1]>=min &&
        contains(bounds,a,margin) && contains(bounds,a.slice(2),margin), 'Invalid ' + label);
    };
    check(array(data.blocks,0,192), 'Block count out of range');
    let footprint = 0, perimeter = 0;
    for (const block of data.blocks) {
      fields(block,['area','height','material'],'Block');
      rectangle(block.area,.25,0,'block coordinates');
      check(number(block.height,.5,12) && materials.includes(block.material),'Invalid block height or material');
      const [x,z,X,Z] = block.area;
      footprint += (X-x)*(Z-z);
      perimeter += 2*(X-x+Z-z);
    }
    check(footprint <= w*d*.7, 'Excessive block coverage');
    check(perimeter <= 3200, 'Excessive wall length');

    const targets = [];
    const actors = [];
    function point(p, label, actor=false) {
      check(array(p,2) && p.every(Number.isFinite) && contains(bounds,p,1) &&
        data.blocks.every(b => !contains(b.area,p,-1)), 'Invalid or obstructed ' + label);
      if (actor) {
        check(actors.every(a => Math.hypot(a[0]-p[0],a[1]-p[1])>=1), 'Overlapping starts');
        actors.push(p);
      }
      targets.push(p);
    }
    fields(data.spawns,teams,'Spawns');
    fields(data.buyZones,teams,'Buy zones');
    for (const team of teams) {
      const zone = data.buyZones[team];
      rectangle(zone,2,.25,'buy zone');
      check(array(data.spawns[team],5), 'Each team needs five starts');
      for (const p of data.spawns[team]) {
        point(p,'spawn',true);
        check(contains(zone,p,.25), 'Spawn outside its buy zone');
      }
    }
    check(!overlap(data.buyZones.OPS,data.buyZones.MRC), 'Overlapping buy zones');
    check(array(data.variants,1,2), 'Invalid number of variants');
    const seen = new Set();
    for (const v of data.variants) {
      check(v && !seen.has(v.id), 'Missing or repeated variant');
      seen.add(v.id);
      if (v.id === 'defusal') {
        fields(v,['id','sites'],'Defusal');
        fields(v.sites,['A','B'],'Sites');
        for (const site of Object.values(v.sites)) {
          rectangle(site,3,.25,'plant zone');
          point(center(site),'plant zone centre');
          check(teams.every(t=>!overlap(site,data.buyZones[t])), 'Plant zone overlaps buy zone');
        }
        check(!overlap(v.sites.A,v.sites.B), 'Overlapping plant zones');
      } else if (v.id === 'hostage') {
        fields(v,['id','hostages','rescue'],'Rescue');
        rectangle(v.rescue,3,.25,'rescue zone');
        point(center(v.rescue),'rescue zone centre');
        check(array(v.hostages,4,6), 'Rescue requires four to six hostages');
        for (const p of v.hostages) {
          point(p,'hostage',true);
          check(!contains(v.rescue,p), 'Hostage already in rescue zone');
        }
      } else throw new Error('Unsupported variant');
    }
    connected(data,targets);
    return data;
  }

  function parse(text) {
    check(typeof text === 'string' && text.length<=fileLimit,'Map exceeds file limit');
    const bytes = new TextEncoder().encode(text).length;
    check(bytes<=fileLimit,'Map exceeds file limit');
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error('Expected a UTF-8 JSON map'); }
    if (isHarbor(data)) check(bytes<=32*1024*1024,'Harbor exceeds 32 MiB');
    else if (isLandscape(data)) check(bytes<=landscapeLimit,'Landscape exceeds 48 MiB');
    else if (!isDistrict(data)) check(bytes<=maxBytes,'Map exceeds 512 KiB');
    if (data?.format===format) check(bytes<=legacyBytes,'V1 map exceeds 64 KiB');
    return validate(data);
  }

  // Generic previews are drawn exclusively
  // from checked dimensions and the game's own palette.
  function image(map) {
    if (map.format==='cpmap/2') map=previewPlan(map);
    const [w,d] = map.size;
    const rect = ([x,z,X,Z], color) => '<rect x="'+x+'" y="'+z+'" width="'+(X-x)+'" height="'+(Z-z)+'" fill="'+color+'"/>';
    const plan = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -45 160 90">',
      rect([-80,-45,80,45],'#11262c'), rect([-w/2,-d/2,w/2,d/2],'#304549'),
      rect(map.buyZones.OPS,'#3f8f9b'), rect(map.buyZones.MRC,'#bc7446'),
      ...map.variants.flatMap(v => v.sites ? Object.values(v.sites).map(s=>rect(s,'#f6be60')) : [rect(v.rescue,'#73b58c')]),
      ...map.blocks.map(b=>rect(b.area,'#d9d5c0')),
      '</svg>'
    ];
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(plan.join(''));
  }

  // Only a byte-identical copy of a shipped package can reuse its official
  // cover and loading sequence. Standalone artwork stays with its package.
  function applyPresentation(map,catalog) {
    if (map?.format!=='cpmap/2') return;
    const original=catalog.find(m=>m.package===map.format && m.hash===map.hash &&
      'mod-'+m.id===map.id && m.version===map.version);
    if (!original) return;
    map.image=original.image;
    map.vintageImage=original.vintageImage;
    for (const v of map.variants) v.presentation=original.id;
  }

  function entry(data,hash,enabled) {
    const {id,version,author,names,description} = data;
    const art=isLandscape(data)||isDistrict(data)||isHarbor(data) ? presentationEntry(data.presentation) : null;
    const arid=isDistrict(data)&&data.climate==='sandstone'&&data.variants[0].id==='defusal';
    if(arid)art.loading.arid=true;
    // This edition's thumbnail has the old freight logos baked into it.
    // Its own loading painting is unmarked and already the right aspect ratio.
    const preview = isOriginalBlackSquall(data) ? art.loading.poster : art?.image ?? image(data);
    const variants = data.variants.map(({id:mission,group=mission,names,objective}) => ({
      id:mission, group, ...(names?{names}:{}), ...(objective?{objective}:{}),
      ...(group==='solo'?{}:{defaultBots:'tactical'}), ...(art ? {loading:art.loading} : {}),
      label:group==='solo'?'Solo':group==='defusal' ? 'Defusal' : 'Hostage Rescue',
      url:'chokepoint.html?map='+id+'&variant='+mission
    }));
    return {id,version,author,names,description,hash,enabled,mod:true,format:data.format,variants,
      ...(arid?{sandstorm:true,timeOfDay:true}:{}),
      image:preview,vintageImage:preview};
  }

  async function digest(text) {
    check(root.crypto?.subtle, 'Map imports require HTTPS or localhost');
    const bytes = await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes), n=>n.toString(16).padStart(2,'0')).join('');
  }

  async function readFile(file) {
    check(file && /\.cpmap$/i.test(file.name) && number(file.size,1,fileLimit) && typeof file.arrayBuffer==='function', 'Choose a .cpmap file up to 48 MiB for landscapes or 96 MiB for districts');
    const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    const data = parse(text);
    if (isLandscape(data)) await buffers(data);
    if (isDistrict(data)) await districtBlocks(data);
    return {data,record:{id:data.id,text,enabled:true,hash:await digest(text)}};
  }

  function open() {
    return new Promise((resolve,reject) => {
      const req = root.indexedDB.open('chokepoint.maps',1);
      req.onupgradeneeded = () => req.result.createObjectStore('packages',{keyPath:'id'});
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  }
  async function transact(mode, run) {
    const db = await open();
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction('packages',mode);
        let result;
        tx.oncomplete = () => resolve(result?.result);
        tx.onabort = () => reject(tx.error || new Error('Map not installed'));
        result = run(tx.objectStore('packages'));
      });
    } finally { db.close(); }
  }

  // Also check stored input on launch. A corrupt record cannot inject markup
  // or block other packages. Replays identify the exact imported text.
  async function decode(record) {
    const data = parse(record.text);
    check(data.id === record.id && typeof record.enabled === 'boolean' &&
      await digest(record.text) === record.hash, 'Stored map is damaged');
    return data;
  }
  async function installed(id) {
    if (!validId(id)) return null;
    const record = await transact('readonly', store=>store.get(id));
    if (!record?.enabled) return null;
    return {record,data:await decode(record)};
  }
  async function list() {
    // Read one full package at a time. A library of detailed maps can
    // otherwise materialize hundreds of MiB of compressed data in one go.
    const ids = await transact('readonly', store=>store.getAllKeys());
    const maps = [];
    for (const id of ids) {
      const record = await transact('readonly', store=>store.get(id));
      if (!record) continue;
      try { maps.push(entry(await decode(record),record.hash,record.enabled)); }
      catch { /* Skip damaged local entries without hiding the other maps. */ }
    }
    return maps;
  }
  async function get(id) {
    const saved = await installed(id);
    return saved ? entry(saved.data,saved.record.hash,true) : null;
  }
  async function load(id,expectedHash) {
    const saved = await installed(id);
    check(saved,'Map unavailable or disabled');
    check(!expectedHash || saved.record.hash===expectedHash,'Map content has changed');
    return saved.data;
  }
  async function preview(file) {
    const {data,record} = await readFile(file);
    return entry(data,record.hash,true);
  }
  async function install(file,expectedHash) {
    const {data,record} = await readFile(file);
    check(!expectedHash || record.hash===expectedHash,'File changed during import');
    const metadata = entry(data,record.hash,true);
    await transact('readwrite',store=>store.put(record));
    return metadata;
  }
  async function setEnabled(id,enabled) {
    check(validId(id) && typeof enabled==='boolean','Invalid map state');
    const record = await transact('readwrite',store=>{
      const req = store.get(id);
      req.onsuccess = () => {
        if (!req.result) return store.transaction.abort();
        req.result.enabled = enabled;
        store.put(req.result);
      };
      return req;
    });
    return entry(await decode(record),record.hash,enabled);
  }
  async function remove(id) {
    check(validId(id),'Invalid map id');
    await transact('readwrite',store=>store.delete(id));
  }

  root.ChokepointMods = Object.freeze({
    format,maxBytes:fileLimit,materials,parse,validate,digest,applyPresentation,preview,install,list,get,load,setEnabled,remove
  });
})(globalThis);
