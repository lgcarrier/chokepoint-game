// Private offline comparison. Read Git objects (never the working tree), and
// parse, never execute, the reference and targets. Outputs contain no source.
// npm install --prefix .cache/saltline-js/parser --ignore-scripts --no-audit --no-fund --no-package-lock --no-save acorn@8.16.0
// node tools/saltline-js-inventory.mjs --ref pre-saltline-rewrite-v1 --out output/inventory-js
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import assert from 'node:assert/strict';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const {values} = parseArgs({options:{
  ref:{type:'string',default:'pre-saltline-rewrite-v1'}, original:{type:'string',default:join(root,'../saltline-remix/original.html')},
  out:{type:'string',default:join(root,'output/inventory-js')},
  parser:{type:'string',default:join(root,'.cache/saltline-js/parser/node_modules/acorn')},
  test:{type:'boolean'}
}});
const acorn = createRequire(import.meta.url)(resolve(values.parser));
assert.equal(acorn.version,'8.16.0','Use the documented Acorn version');
const digest = input => createHash('sha256').update(input).digest('hex');
const thresholds = {bodyNodes:30, renamedNodes:50, consecutiveTokens:64};
const {bodyNodes, renamedNodes, consecutiveTokens:width} = thresholds;
const point = p => [p.line,p.column+1];
const range = node => [...point(node.loc.start),...point(node.loc.end)];
const span = (a,b) => [...point(a.loc.start),...point(b.loc.end)];
const mapPush = (m,k,v) => m.has(k) ? m.get(k).push(v) : m.set(k,[v]);
const functions = new Set(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression']);

// Function body equality ignores comments, formatting and literal spelling.
// For candidates only, give identifiers stable ordinals within each body.
// Preserve static property names and literal values. Binding scope is not
// resolved, so even a large shape match requires human verification.
function fingerprint(body,rename=false) {
  let nodes=0;
  const names=new Map();
  const data=JSON.stringify(body,function(k,v) {
    if (k==='start' || k==='end' || k==='loc' || (k==='raw' && this.type==='Literal')) return;
    if (v?.type) nodes++;
    if (rename && v?.type==='Identifier' && !((k==='property'||k==='key') && !this.computed)) {
      if (!names.has(v.name)) names.set(v.name,names.size);
      return {type:'Ordinal',id:names.get(v.name)};
    }
    return typeof v==='bigint' ? v.toString() : v;
  });
  return {nodes,key:digest(data)};
}

function collect(nodes) {
  const bodies=[];
  function visit(v,parent) {
    if (!v || typeof v!=='object') return;
    if (Array.isArray(v)) return v.forEach(item=>visit(item,parent));
    if (!v.type) return;
    if (functions.has(v.type)) {
      const {nodes,key}=fingerprint(v.body);
      const renamed=nodes>=renamedNodes ? fingerprint(v.body,true).key : null;
      const name=(v.id || parent?.id || parent?.key)?.name || null;
      bodies.push({name,nodes,key,renamed,range:range(v),
        declaration:v.type==='FunctionDeclaration' && parent===undefined});
    }
    for (const item of Object.values(v)) visit(item,v);
  }
  nodes.forEach(n=>visit(n));
  return bodies;
}

// Fingerprint rolling token windows for candidate lookup, then verify each
// exact token sequence before extending it. Retain identifier spellings.
// Skip optional semicolons, comments and whitespace, normalize quoted text.
// A single embedded shader counts as one token, not a whole block of JS.
const ids=new Map();
function lex(tokens) {
  return tokens.filter(t=>![';','eof'].includes(t.type.label)).map(t=>{
    const key=JSON.stringify([t.type.label,t.value],(_,v)=>typeof v==='bigint'?String(v):v);
    if (!ids.has(key)) ids.set(key,ids.size+1);
    return {id:ids.get(key),loc:t.loc};
  });
}
function windows(tokens,emit) {
  const base=65599;
  let factor=1,key=0;
  for (let i=0;i<width;i++) factor=Math.imul(factor,base);
  for (let i=0;i<tokens.length;i++) {
    key=(Math.imul(key,base)+tokens[i].id)|0;
    if (i>=width) key=(key-Math.imul(tokens[i-width].id,factor))|0;
    if (i>=width-1) emit(key,i-width+1);
  }
}
function buildIndex(nodes,tokens) {
  const bodies=collect(nodes),exact=new Map(),renamed=new Map(),grams=new Map();
  for (const b of bodies) {
    mapPush(exact,b.key,b);
    if (b.renamed) mapPush(renamed,b.renamed,b);
  }
  const stream=lex(tokens);
  windows(stream,(k,i)=>mapPush(grams,k,i));
  return {bodies,exact,renamed,stream,grams};
}
function compare(ref,nodes,tokens) {
  const bodies=collect(nodes), hits=[], runs=[];
  let outerEnd=[0,0];
  for (const b of bodies) {
    const exact=ref.exact.get(b.key);
    const origins=exact || ref.renamed.get(b.renamed);
    if (!origins) continue;
    const kind=exact ? (b.nodes>=bodyNodes?'exact':'short') : 'renamed';
    // Preorder traversal encounters a function before any nested callbacks.
    // Give a second, non-overlapping count for estimating replacement scope.
    const [line,column]=b.range;
    const outermost=kind!=='short' && (line>outerEnd[0] || (line===outerEnd[0] && column>=outerEnd[1]));
    if (outermost) outerEnd=b.range.slice(2);
    hits.push({kind,name:b.name,range:b.range,outermost,nodes:b.nodes,signature:exact?b.key:b.renamed,
      topLevel:b.declaration && origins.some(o=>o.declaration),
      original:origins.map(o=>({name:o.name,range:o.range}))});
  }
  const t=lex(tokens), s=ref.stream;
  windows(t,(k,i)=>{
    for (const j of ref.grams.get(k)||[]) {
      if (i && j && t[i-1].id===s[j-1].id) continue;
      let n=0;
      while (i+n<t.length && j+n<s.length && t[i+n].id===s[j+n].id) n++;
      if (n>=width) runs.push({tokens:n,range:span(t[i],t[i+n-1]),original:span(s[j],s[j+n-1])});
    }
  });
  return {functions:bodies.length,hits,runs};
}
function parse(source,type='module') {
  const tokens=[];
  const ast=acorn.parse(source,{ecmaVersion:'latest',locations:true,sourceType:type,onToken:tokens,
    allowHashBang:true,allowReturnOutsideFunction:type==='script'});
  return {nodes:ast.body,tokens};
}
function* scripts(source) {
  for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/\bsrc\s*=/i.test(match[1]) || !match[2].trim()) continue;
    const start=match.index+match[0].indexOf('>')+1;
    const prefix=source.slice(0,start).replace(/[^\r\n]/g,' ');
    yield parse(prefix+match[2],/\btype\s*=\s*["']?module/i.test(match[1])?'module':'script');
  }
}
function reference() {
  const raw=readFileSync(values.original);
  const sha256=digest(raw);
  assert.equal(sha256,'f7081ef7b2fde5880e3c58184c720b2aa3b9115efe58ff71b48f6820d4f16f90',
    'Unexpected reference. Recheck the bundled Three.js boundary before comparing a different version.');
  const [bundle,...others]=scripts(raw.toString());
  assert.equal(others.length,0);
  const entries=bundle.nodes[0].expression.callee.body.body;
  // Pinned HTML contains an IIFE. The first 332 statements include the
  // bundler helpers and Three.js ending with the renderer class.
  const start=entries[332];
  assert.equal(start.start,733226);
  assert.equal(start.declarations[0].id.name,'oi');
  const index=buildIndex(entries.slice(332),bundle.tokens.filter(t=>t.start>=start.start && t.end<=entries.at(-1).end));
  return {index,metadata:{sha256,gameStarts:point(start.loc.start),functions:index.bodies.length}};
}
function git(cwd,args,input) {
  return execFileSync('git',args,{cwd,input,maxBuffer:128*1024*1024});
}
function snapshot(cwd,ref) {
  const commit=git(cwd,['rev-parse','--verify','--end-of-options',ref+'^{commit}']).toString().trim();
  const entries=git(cwd,['ls-tree','-rz',commit]).toString().split('\0').filter(Boolean).map(row=>{
    const [header,path]=row.split('\t');
    return {path,oid:header.split(' ')[2]};
  }).filter(({path})=>/\.(?:[cm]?js|[cm]?ts|html)$/i.test(path));
  const data=git(cwd,['cat-file','--batch'],entries.map(e=>e.oid+'\n').join(''));
  let offset=0;
  for (const entry of entries) {
    const end=data.indexOf(10,offset);
    const [oid,type,size]=data.toString('ascii',offset,end).split(' ');
    assert.equal(oid,entry.oid);
    assert.equal(type,'blob');
    entry.source=data.toString('utf8',end+1,end+1+Number(size));
    offset=end+2+Number(size);
  }
  return {commit,entries};
}
function analyze(index,repository,entry) {
  const {path,oid,source}=entry;
  const meta={repository,path,oid};
  if (path.startsWith('vendor/three/')) return {...meta,excluded:'Third-party Three.js'};
  const html=path.endsWith('.html');
  const js=/\.[cm]?ts$/.test(path) ? stripTypeScriptTypes(source,{mode:'strip'}) : source;
  const inputs=html ? [...scripts(source)] : [parse(js,path.endsWith('.cjs')?'script':'module')];
  const result={...meta,units:inputs.length,functions:0,hits:[],runs:[]};
  for (const {nodes,tokens} of inputs) {
    const match=compare(index,nodes,tokens);
    result.functions+=match.functions;
    result.hits.push(...match.hits);
    result.runs.push(...match.runs);
  }
  return result;
}
// Keep the review queue usable without needing to share the original program.
function regionTable(files) {
  const rows = [['repository','path','function','kind','start_line','start_column','end_line','end_column',
    'syntax_nodes','reference_ranges']];
  for (const {repository,path,hits} of files) {
    for (const hit of hits ?? []) {
      if (!hit.outermost) continue;
      const origins=hit.original.map(({range:[a,b,c,d]})=>a+':'+b+'-'+c+':'+d);
      rows.push([repository,path,hit.name,hit.kind,...hit.range,hit.nodes,origins.join(' | ')]);
    }
  }
  const field = value => {
    const s=String(value ?? '');
    return /[",\r\n]/.test(s) ? '"'+s.replaceAll('"','""')+'"' : s;
  };
  return rows.map(row=>row.map(field).join(',')).join('\n')+'\n';
}
function run() {
  const {index,metadata}=reference();
  const commits={},files=[];
  for (const repository of ['chokepoint-game','chokepoint-game-server','chokepoint-game-ml']) {
    const cwd=repository==='chokepoint-game'?root:resolve(root,'..',repository);
    const {commit,entries}=snapshot(cwd,values.ref);
    commits[repository]=commit;
    for (const entry of entries) {
      try { files.push(analyze(index,repository,entry)); }
      catch (cause) { throw Error('Failed to analyze '+repository+'/'+entry.path,{cause}); }
    }
  }
  const counts=(hits,runs)=>({
    exact:hits.filter(h=>h.kind==='exact').length,
    renamed:hits.filter(h=>h.kind==='renamed').length,
    short:hits.filter(h=>h.kind==='short').length,
    outermost:hits.filter(h=>h.outermost).length,
    identicalTopLevelDeclarations:hits.filter(h=>h.kind!=='renamed' && h.topLevel).length,
    runs:runs.length,maxRun:Math.max(0,...runs.map(r=>r.tokens)),
  });
  const rows=files.map(({hits,runs,...meta})=>hits?{...meta,...counts(hits,runs)}:meta);
  const totals=Object.keys(commits).map(repository=>{
    const subset=rows.filter(r=>r.repository===repository);
    return {repository,paths:subset.length,excluded:subset.filter(r=>r.excluded).length,
      ...Object.fromEntries(['units','functions','exact','renamed','short','outermost','identicalTopLevelDeclarations','runs']
        .map(k=>[k,subset.reduce((a,b)=>a+(b[k]||0),0)])),
      candidates:subset.filter(r=>r.exact || r.renamed || r.runs).length};
  });
  const info={schema:1,reference:metadata,commits,acorn:acorn.version,thresholds,
    ranges:'1-based [line, column, endLine, endColumn], end exclusive, UTF-16',
    notes:'Body hits include nested functions. Token runs overlap hits. Short matches alone are excluded from candidate totals.',totals};
  mkdirSync(values.out,{recursive:true});
  writeFileSync(join(values.out,'summary.json'),JSON.stringify({...info,files:rows},null,2)+'\n');
  writeFileSync(join(values.out,'details.json'),JSON.stringify({...info,files})+'\n');
  writeFileSync(join(values.out,'functions.csv'),regionTable(files));
  console.log(JSON.stringify(totals,null,2));
  for (const r of rows.filter(r=>r.exact || r.renamed || r.runs))
    console.log(r.path,'exact',r.exact,'renamed',r.renamed,'short',r.short,'top',r.identicalTopLevelDeclarations,'runs',r.runs,r.maxRun);
}
function test() {
  const steps=Array.from({length:16},(_,i)=>'x += Math.max(x, '+i+');').join('\n');
  const source='function move(x) {\n'+steps+'\n}\nconst idle = () => 1;';
  const [{nodes,tokens}]=scripts('<html>\n<script>\n'+source+'\n</script>');
  const index=buildIndex(nodes,tokens);
  function check(text) {
    const target=parse(text);
    return compare(index,target.nodes,target.tokens);
  }
  const equal=check('// comment\n'+source.replaceAll(';',''));
  assert.deepEqual(equal.hits.map(h=>h.kind),['exact','short']);
  assert.equal(equal.hits[0].original[0].range[0],3);
  assert.equal(equal.hits[0].range[0],2);
  assert.equal(equal.runs.length,1);
  assert.equal(check(source.replaceAll('x ', 'y ').replaceAll('(x','(y')).hits[0].kind,'renamed');
  const changed=check(source.replace('max','min'));
  assert.deepEqual(changed.hits.map(h=>h.kind),['short']);
  assert.equal(changed.runs.length,1);
  assert.equal(check('const f=(a)=>a+7;').hits.length,0);
  const nested=parse('function outer() {'+source+'}');
  const nestedIndex=buildIndex(nested.nodes,nested.tokens);
  const nestedHits=compare(nestedIndex,nested.nodes,nested.tokens).hits;
  assert.deepEqual(nestedHits.map(h=>h.outermost),[true,false,false]);
  const table=regionTable([{repository:'game',path:'a,b.js',hits:nestedHits}]).trim().split('\n');
  assert.equal(table.length,2);
  assert.ok(table[1].startsWith('game,"a,b.js",'));
  console.log('JavaScript inventory fixtures passed');
}
if (values.test) test(); else run();
