// Rebuild from the playable map, with independent checkpoints and routes
// inferred from the supplied cutaway and JSON. No graph or nav query.
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {abyssLayout} from '../maps/official/abyss/layout.js';

const map=abyssLayout();
const floor=[
  ...map.slabs.map(({id,min:[x,,z],max:[X,y,Z]})=>({id,x,z,X,Z,ya:y,yb:y})),
  ...map.ramps
];
const lower=new Set(['pumps','staff','pipe','hatch']);
const color={north:'#e1c193',west:'#77edb3',mid:'#68e7ff',east:'#f2a174',pump:'#d1a5ff'};
const N=[45.31,6.43],W=[40.5,17.7],K=[57.5,17.9],H1=[18,22],H2=[82,22],S=[49,88];
const M=[49,33],P=[58.7,53.7],F=[17,64],E=[81.8,55.8];
// Name, lane, points, probe axis/plane/centre/foot height, label, draft clear width.
const plan=[
 ['Catwalk – Lab walkway','north',[N,[41.2,6],[41.2,10.6],W],[2,9,40.5,3],[35.5,9],3.6],
 ['Lab walkway – Lab','north',[W,[30,17.7],[27.4,20.2],[20.6,20.2],H1],[0,32,17.7,2.5],[34.5,22.5],3.4],
 ['Catwalk – Shark Tunnel','north',[N,[49.8,6],[49.8,33],M],[2,22,49.8,3],[45.8,22],3.6],
 ['Catwalk – Reef service','north',[N,[56.9,6],[56.9,10.6],K],[2,9,57.5,3],[62.5,9],3.8],
 ['Reef service – Restaurant','north',[K,[61.9,17.9],[61.9,24.8],[66.1,24.8],[66.1,17.9],[73,17.9],[78.1,20.7],H2],[0,68,17.9,2],[72.8,20.2],3.8],
 ['Tunnel – Lab walkway','mid',[M,[41,33],[41,21],W],[2,29,40.5,.5],[35.3,29],3.4],
 ['Tunnel – Reef service','mid',[M,[57.5,33],K],[2,29,57.5,.5],[62.7,29],3.4],
 ['Atrium – Rainforest','west',[S,[46.2,83],[17,83],F],[0,30,82.8,0],[28.2,77.3],4.4],
 ['Rainforest – Lab','west',[F,[17,60],[14,58.7],[14,44],[17.9,41.4],[17.9,31],[21.5,29.2],[21.5,25],H1],[2,36,17.9,2.5],[23.9,37.4],3.8],
 ['Atrium – Shark Tunnel','mid',[S,M],[2,80,49,0],[43.3,78.1],4],
 ['Atrium – Pump Trench','pump',[S,[58.7,85.1],P],[2,80,58.7,0],[62.4,76.9],3.4],
 ['Pump Trench – Tunnel','pump',[P,[55.6,50.7],[55.6,34.5],[49,34.5],M],[2,36,55.6,.5],[60.2,38.5],3.2],
 ['Pump Trench – Pipes','pump',[P,[75,53.7],[76.5,55.8],E],[0,72,53.7,-1.5],[68,57],3.4],
 ['Atrium – Pipes','east',[S,[55.2,83],[80.4,83],[80.4,58.8],E],[0,66,82.9,0],[69.2,78.2],3.8],
 ['Pipes – Restaurant','east',[E,[81.8,30.5],[85.1,28.2],[85.1,24.5],H2],[2,36,81.8,2],[87.3,38],3.6],
];
const near=(a,b)=>Math.abs(a-b)<1e-5;
const pathId=i=>String(i+1).padStart(2,'0');
const inside=(x,z,f)=>x>=f.x-.001&&x<=f.X+.001&&z>=f.z-.001&&z<=f.Z+.001;
const height=(f,x,z)=>f.ya+(f.yb-f.ya)*(f.across?(x-f.x)/(f.X-f.x):(z-f.z)/(f.Z-f.z));
// A threshold is open only where two floor edges meet at the same height
// and no solid cuts through the aperture. Survey at one metre above grade.
function threshold([axis,at,c,y]){
  const along=2-axis;
  const cut=side=>floor.find(f=>{
    const p=axis===0?[at,c]:[c,at];
    return near(f[axis===0?(side?'X':'x'):(side?'Z':'z')],at)&&inside(...p,f)&&near(height(f,...p),y);
  });
  const a=cut(true),b=cut(false);
  assert(a&&b,'Expected a matched floor pair at '+[axis,at,c,y]);
  let lo=axis===0?Math.max(a.z,b.z):Math.max(a.x,b.x);
  let hi=axis===0?Math.min(a.Z,b.Z):Math.min(a.X,b.X);
  for(const {min,max,id} of map.boxes){
    if(min[axis]>at+.001||max[axis]<at-.001||min[1]>=y+1||max[1]<=y+1)continue;
    if(max[along]<c)lo=Math.max(lo,max[along]);
    else if(min[along]>c)hi=Math.min(hi,min[along]);
    else throw Error('Blocked by '+id);
  }
  const p=t=>axis===0?[at,t]:[t,at];
  return {a:p(lo),b:p(hi),center:p((lo+hi)/2),width:+(hi-lo).toFixed(2)};
}
const links=plan.map(([name,key,points,probe,label,draft],i)=>{
  const gate=threshold(probe),id=pathId(i);
  let crossed=false,last;
  for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],[X,Z]=points[j],n=Math.ceil(Math.hypot(X-x,Z-z)*20);
    for(let k=0;k<=n;k++){
      const u=x+(X-x)*k/n,v=z+(Z-z)*k/n;
      const match=floor.find(f=>inside(u,v,f)&&(last===undefined||Math.abs(height(f,u,v)-last)<.1));
      assert(match,'No support at '+[u,v]+' for '+name);
      last=height(match,u,v);
      const [a,b]=gate.center;
      if(Math.hypot(u-a,v-b)<.66)crossed=true;
      const hit=map.boxes.find(({min,max})=>min[1]<last+.5&&max[1]>last+.5&&
        min[0]<u&&max[0]>u&&min[2]<v&&max[2]>v);
      assert(!hit,name+' intersects '+hit?.id+' at '+[u,v]);
    }
  }
  assert(crossed,'Wrong passage for '+name);
  console.log(id,name,gate.width+' m',gate.width===draft?'':'(draft '+draft+')');
  return {id,name,key,points,label,draft,...gate};
});
assert.deepEqual(map.hostages.map(([x,,z])=>[x,z]),[H1,H2]);
const hash=createHash('sha256').update(JSON.stringify({slabs:map.slabs,ramps:map.ramps,boxes:map.boxes,
  spawns:map.spawns,hostages:map.hostages,rescue:map.rescueZones})).digest('hex').slice(0,12);
// SVG coordinates are ten units per in-game metre. The inset uses the same
// coordinates and a smaller viewBox so a level can be isolated unambiguously.
const x10=n=>+(n*10).toFixed(2);
const pt=a=>a.map(x10).join(',');
const rect=(x,z,w,d,style)=>`<rect x="${x10(x)}" y="${x10(z)}" width="${x10(w)}" height="${x10(d)}" ${style}/>`;
const line=(points,style)=>`<polyline fill="none" points="${points.map(pt).join(' ')}" ${style}/>`;
const dot=(x,z,r,style)=>`<circle cx="${x10(x)}" cy="${x10(z)}" r="${r}" ${style}/>`;
const label=(x,z,s,size=20,ink='#ecf5fa',weight=700,anchor='middle')=>
  `<text class="halo" x="${x10(x)}" y="${x10(z)}" fill="${ink}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`;
const fills={garden:'#285c4c',tube:'#115168',service:'#493e39',plant:'#354753'};
const fillsById={laboratory:'#364d60',restaurant:'#504745',tickets:'#334c60',treetop:'#285c4c',boardwalk:'#285c4c',
  falls:'#285c4c',bridge:'#285c4c',shark:'#115168',gallery:'#285167',foyer:'#285167',filtration:'#4e4141',
  valves:'#4a3f3c',boilers:'#4a3f3c'};
function planView(basement){
  const walls=basement?'#b296c9':'#95aebc';
  const side=basement?'underground':'upper';
  const bodies=floor.filter(f=>lower.has(f.id)===basement);
  const result=[];
  // Subtract the shared part of adjoining floor edges before drawing the
  // outline, then put back actual walls. This keeps landings visually open.
  for(const f of bodies)for(const [edge,opposite,lo,hi] of [
    ['x','X','z','Z'],['X','x','z','Z'],['z','Z','x','X'],['Z','z','x','X']
  ]){
    let pieces=[[f[lo],f[hi]]];
    for(const b of bodies){
      if(!near(b[opposite],f[edge]))continue;
      pieces=pieces.flatMap(([a,c])=>[[a,Math.min(c,b[lo])],[Math.max(a,b[hi]),c]]).filter(([a,c])=>a<c);
    }
    const at=u=>lo==='x'?[u,f[edge]]:[f[edge],u];
    for(const [a,c] of pieces)result.push(line([at(a),at(c)],`stroke="${walls}" stroke-width="3.1"`));
  }
  for(const f of bodies){
    const paint=basement?'#443659':fillsById[f.id]||fills[f.kind]||(f.id.startsWith('service')?'#4a3f3c':'#354753');
    result.push(rect(f.x,f.z,f.X-f.x,f.Z-f.z,`fill="${paint}" stroke="${paint}" stroke-width=".7"`));
    if(f.count){
      for(let j=1;j<f.count;j++){
        const u=f.x+(f.X-f.x)*j/f.count,v=f.z+(f.Z-f.z)*j/f.count;
        result.push(line(f.across?[[u,f.z],[u,f.Z]]:[[f.x,v],[f.X,v]],'stroke="#c8d9de" stroke-width="1.4" opacity=".47"'));
      }
    }
  }
  if(!basement){
    for(const {id,min:[x,,z],max:[X,,Z]} of map.walls){
      if([...lower].some(k=>id.startsWith(k+'-'))||id.startsWith('forest-'))continue;
      result.push(rect(x,z,X-x,Z-z,'fill="#a1b8c1"'));
    }
    for(const [x,,z,X,,Z] of [...map.rails,...map.guards])result.push(line([[x,z],[X,Z]],
      'stroke="#add5ca" stroke-width="1.8" stroke-dasharray="6 2"'));
  }
  for(const {id,x,y,z,w,d} of map.props){
    if((y< -2)!==basement)continue;
    result.push(`<g><title>${id}</title>`+rect(x-w/2,z-d/2,w,d,'fill="#14222d" stroke="#849aa4" stroke-width=".85" rx="1.8"')+'</g>');
  }
  return '<g id="'+side+'">'+result.join('')+'</g>';
}
function path(link,inset=false){
  const {id,key,points}=link;
  const shade=color[key];
  const stroke=key==='pump'?'stroke-dasharray="9 7"':'';
  return `<g class="route" data-id="${id}">
    ${line(points,'stroke="#0a1825" stroke-width="8" opacity=".83"')}
    ${line(points,`stroke="${shade}" stroke-width="${inset?5.7:4.5}" ${stroke}`)}</g>`;
}
function badge(link,inset=false){
  const {a,b,center,id,key,label,name,width}=link;
  const pos=inset?({'11':[65,79],'12':[49,36],'13':[72,48]})[id]:label;
  const ink=color[key],mid=center.map((n,i)=>n+(pos[i]-n)*.36);
  const d=a[1]===b[1]?[0,.54]:[.54,0];
  const ticks=[a,b].map(p=>line([p.map((n,i)=>n-d[i]),p.map((n,i)=>n+d[i])],'stroke="#fff" stroke-width="2.4"')).join('');
  return `<g data-id="${id}" class="mark"><title>${id} · ${name} · ${width} m</title>
    ${line([pos,mid],'stroke="#cedde3" stroke-width="1.4"')}
    ${line([a,b],'stroke="#12232c" stroke-width="6"')}
    ${line([a,b],'stroke="white" stroke-width="2.5"')}${ticks}
    ${dot(...pos,inset?19:15.4,`fill="${ink}" stroke="#081823" stroke-width="3"`)}
    <text x="${x10(pos[0])}" y="${x10(pos[1])+.46}" font-size="${inset?20:16.5}" font-weight="800" fill="#091925" text-anchor="middle">${id}</text></g>`;
}
function choke(x,z,width=4){
  const d=width*5;
  return `<g transform="translate(${pt([x,z])})" fill="#ff8378" stroke="#481f24" stroke-width="1.5">
    <path d="M${-d-3},-10 l14,10 -14,10Z M${d+3},-10 l-14,10 14,10Z"/></g>`;
}
function habitat(){
  const back=[rect(29,36,38,26,'fill="url(#pool)"'),rect(4,36,26,50,'fill="#0c2a29"')];
  for(const [x,z] of [[8,41],[9,51],[7,60],[10.5,65.2],[9,73],[12.7,78.5],[7.6,82],[25.5,70],[23,65],[26.5,54],[25.5,45],[26,39]]){
    for(let i=0;i<10;i++)back.push(`<path transform="translate(${pt([x,z])}) rotate(${i*36+x*3})" d="M0 0 Q-10 -20 0 -${22+(i*13)%19} Q8 -20 0 0" fill="#235342" opacity=".7"/>`);
  }
  for(const [x,z] of [[25,51],[9,72],[8,45]])for(let j=0;j<3;j++)back.push(
    `<ellipse cx="${x10(x)}" cy="${x10(z)}" rx="${8+j*7}" ry="${5+j*5}" fill="none" stroke="#388688" stroke-width="1.6"/>`);
  for(const [x,z,s] of [[37,41,.97],[60,49,-.85],[33,57,.57]])back.push(
    `<path transform="translate(${pt([x,z])}) rotate(-17) scale(${s})" fill="#215060" d="M-41 -12L-23 -4Q-13 -7 0 -7L-8 -21Q2 -19 12 -7Q35 -5 40 0Q31 6 12 7Q1 20 -8 21L0 7Q-15 7 -23 4L-41 12L-35 0Z"/>`);
  return back.join('');
}
const annotations=[
  [46,1.8,'North Filtration Catwalk',22],[65.5,1.95,'MERCS   +3 m',15,'#ffb7a6'],
  [18.4,7.6,'Marine Research Lab',21],[18.4,10.55,'H1   /   +2.5 m',16,'#ffdb83'],
  [81.7,5.1,'Panoramic Restaurant',21],[81.7,8.1,'H2   /   +2 m',16,'#ffdb83'],
  [32.3,12.75,'Lab walkway',17,color.north],[65.5,11.1,'Reef service',17,color.north],
  [32.55,45.8,'Rainforest Exhibit',21,color.west],[32.55,48.6,'WEST   /   0 to +2.5 m',15,'#bbe0d3'],
  [37.1,54,'Shark Tunnel',21,color.mid],[37.1,56.8,'MID   /   +0.5 m',15,'#b9dbe9'],
  [67.4,63.4,'Pump Trench',20,color.pump],[67.4,66.2,'BELOW   /   −2.8 m',15,'#cfbfdc'],
  [69.5,42.55,'Pipe Maintenance',20,color.east],[69.5,45.15,'EAST   /   −1.5 m',15,'#e9c9b6'],
  [35.45,69.8,'Tunnel foyer',16,'#b8cfd9'],[84.6,89.8,'Boiler room',16,'#b8cfd9'],
  [36.1,91.3,'Ticket',19],[36.1,93.6,'Atrium',19],[60.6,88.9,'Extraction',17,'#a3f1cf'],
  [49,98,'SPEC-OPS   /   0 m',16,'#94d3ff'],
];
function actors(){
  const {min,max}=map.rescueZones[0];
  const marks=[rect(min.x,min.z,max.x-min.x,max.z-min.z,'fill="url(#rescue)" stroke="#9defc5" stroke-width="2.4" stroke-dasharray="7 3"')];
  marks.push(line([[56,88.9],[57,88.9]],'stroke="#a3f1cf" stroke-width="1.5"'));
  for(const [i,[x,,z]] of map.hostages.entries())marks.push(
    `<g transform="translate(${pt([x,z])})"><path d="M0 -21L21 0 0 21 -21 0Z" fill="#ffda76" stroke="#101a25" stroke-width="3"/>
    <text text-anchor="middle" font-size="15" font-weight="900" fill="#201b11">H${i+1}</text></g>`);
  for(const [team,list] of Object.entries(map.spawns))for(const [x,,z] of list)marks.push(
    dot(x,z,5.4,`fill="${team==='MRC'?'#ff9d84':'#7ecdff'}" stroke="#0d1723" stroke-width="1.9"`));
  return marks.join('');
}
const defs=`<defs>
  <pattern id="minor" patternUnits="userSpaceOnUse" width="50" height="50"><path d="M50 0H0V50" fill="none" stroke="#436679" stroke-width=".72" opacity=".32"/></pattern>
  <pattern id="major" patternUnits="userSpaceOnUse" width="100" height="100"><rect width="100" height="100" fill="url(#minor)"/><path d="M100 0H0V100" fill="none" stroke="#456578" stroke-width=".8" opacity=".66"/></pattern>
  <pattern id="rescue" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V11" stroke="#87eab9" stroke-width="4" opacity=".44"/></pattern>
  <linearGradient id="pool"><stop stop-color="#0a2633"/><stop offset=".5" stop-color="#134759"/><stop offset="1" stop-color="#0a2633"/></linearGradient>
</defs>`;
const main=`<svg class="chart" viewBox="-10 -10 1020 1020" role="img" aria-labelledby="mainTitle mainDesc">
  <title id="mainTitle">Abyss overhead plan</title>
  <desc id="mainDesc">North is up. Mercs spawn on the northern catwalk between the laboratory and restaurant. Spec-Ops start at the southern ticket atrium and extract hostages there. Follow the green route west, cyan through the tank or orange east. The dashed purple route passes under the tank.</desc>
  ${defs}
  <rect x="-10" y="-10" width="1020" height="1020" fill="url(#major)"/>
  ${habitat()}${planView(false)}
  ${links.map(l=>path(l)).join('')}
  ${actors()}
  ${choke(17,69)}${choke(49,49,6)}${choke(55.6,43.5,3.2)}${choke(81.8,41,3.6)}
  ${annotations.map(l=>label(...l)).join('')}
  ${links.map(l=>badge(l)).join('')}
  <path d="M957 97L969 53L981 97L969 89Z" fill="#90c6d5"/>${label(96.9,3.3,'N',16)}
  <path d="M47 937H197" stroke="#edf5fa" stroke-width="6"/><path d="M97 937H147" stroke="#508da0" stroke-width="6"/>
  ${label(4.7,95.8,'0',15)}${label(9.7,95.8,'5',15)}${label(14.7,95.8,'10',15)}${label(19.7,95.8,'15 m',15)}
</svg>`;
const under=links.filter(l=>l.key==='pump');
const inset=`<svg class="inset" viewBox="227 313 725 526" role="img" aria-labelledby="lowerTitle lowerDesc">
  <title id="lowerTitle">Lower Mid, separate view</title>
  <desc id="lowerDesc">Three accesses serve the pump trench. Staff stairs connect south into the atrium, the hatch rises into the tunnel gallery, and a lateral corridor joins maintenance on the east side.</desc>
  <defs><clipPath id="basin"><rect x="458" y="360" width="148" height="440"/><rect x="600" y="518" width="120" height="38"/></clipPath></defs>
  <rect x="227" y="313" width="725" height="526" fill="url(#major)"/>
  ${planView(true)}
  <rect x="460" y="460" width="60" height="160" stroke="#91eaff" stroke-width="2.6" stroke-dasharray="8 6" fill="#68e7ff" fill-opacity=".15"/>
  <g clip-path="url(#basin)">${under.map(l=>path(l,true)).join('')}</g>
  ${choke(55.6,43.5,3.2)}
  ${under.map(l=>badge(l,true)).join('')}
  ${line([[40,54],[48,54]],'stroke="#95e9ff" stroke-width="1.8"')}
  ${label(33.5,50.7,'Tunnel',25,color.mid)}${label(33.5,54,'above',25,color.mid)}
  ${label(34.4,65.1,'Pump',26)}${label(34.4,68.6,'Trench',26)}
  ${label(34.4,72.5,'−2.8 m',22,color.pump)}
  ${line([[40.5,67],[46,67]],'stroke="#dec8fa" stroke-width="1.8"')}
  ${label(69.7,36.2,'Gallery',25)}${label(69.7,40.1,'+0.5 m',22,color.pump)}
  ${line([[57.9,38.3],[62.4,38.3]],'stroke="#dec8fa" stroke-width="1.8"')}
  ${label(83.5,52,'Pipes',25)}${label(83.5,55.8,'−1.5 m',22,color.pump)}
  ${label(77.7,79,'Atrium',25)}${label(77.7,82.4,'0 m',22,color.pump)}
  ${label(75.7,66.8,'Staff stairs',23,'#ead5ff')}
  ${line([[60.8,73.7],[67.1,67.1]],'stroke="#dec8fa" stroke-width="1.8"')}
</svg>`;
const row=l=>`<button class="row" type="button" data-id="${l.id}" aria-pressed="false" style="--key:${color[l.key]}">
  <b>${l.id}</b><span>${l.name}</span><strong class="${l.width!==l.draft?'change':''}">${l.width.toFixed(1)}</strong><em>${l.draft.toFixed(1)}</em></button>`;
const key=[
 ['Passage','<path d="M6 4V20 M30 4V20 M6 12H30" stroke="white" stroke-width="2.5"/>'],
 ['Choke','<path d="M3 2L15 12L3 22 M33 2L21 12L33 22" fill="#ff8378"/>'],
 ['Ramp or stairs','<path d="M4 1V23 M11 1V23 M18 1V23 M25 1V23 M32 1V23" stroke="#c5d9e3" stroke-width="2"/>'],
 ['Cover','<rect x="3" y="4" width="30" height="16" fill="#14222d" stroke="#849aa4" stroke-width="2"/>'],
 ['Hostage','<path d="M18 0L30 12L18 24L6 12Z" fill="#ffda76"/>'],
 ['Mercs spawn','<circle cx="12" cy="8" r="5" fill="#ff9d84"/><circle cx="24" cy="16" r="5" fill="#ff9d84"/>'],
 ['Spec-Ops spawn','<circle cx="12" cy="8" r="5" fill="#7ecdff"/><circle cx="24" cy="16" r="5" fill="#7ecdff"/>'],
 ['Extraction','<rect x="2" y="2" width="32" height="20" fill="url(#rescue)" stroke="#9defc5" stroke-dasharray="5 2"/>']
].map(([name,symbol])=>`<span><svg viewBox="0 0 36 24" aria-hidden="true">${symbol}</svg>${name}</span>`).join('');
const matches=links.filter(l=>near(l.width,l.draft)).length;
const widthNote=matches===links.length
  ? `All ${matches} openings match the draft widths.`
  : `${matches} of ${links.length} openings match the draft widths. Differences appear in gold.`;
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Abyss · Hostage rescue survey</title>
<style>
:root{color-scheme:dark;--ink:#eef6fa;--muted:#a7bcc9;--line:#294250;--aqua:#6ce5ec}
*{box-sizing:border-box} body{margin:0 auto;background:#081620;color:var(--ink);font:15px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;max-width:1496px;padding:20px 2.6vw 26px}
header,footer,.rowHead,.legend span,.title,.summary,.section{display:flex;align-items:center}
header,footer,.summary,.section{justify-content:space-between;gap:18px}
header{margin-bottom:18px;flex-wrap:wrap}.title{gap:20px}h1{font-size:clamp(36px,3.4vw,54px);line-height:1;letter-spacing:-.045em;margin:0;font-weight:760}
h2{margin:0;font-size:20px;letter-spacing:-.015em}
p{margin:0;color:var(--muted)}.title p{font-size:14px}.over,small,.rowHead,.summary{font-size:12px;letter-spacing:.09em;font-weight:700;text-transform:uppercase;color:var(--aqua)}
.summary{color:#aac4d3;gap:24px}.summary strong{color:var(--ink);font-size:20px;font-weight:600;letter-spacing:0}
main{display:grid;grid-template-columns:minmax(0,2.05fr) minmax(368px,1fr);gap:24px;align-items:start}
.chart,.inset{display:block;width:100%;background:#0b1e2a;border:1px solid var(--line)}
.inset{margin:8px 0 17px;background:#101f2c}
svg text{font-family:Arial,sans-serif;dominant-baseline:central}svg polyline{stroke-linejoin:round;stroke-linecap:round}
.halo{paint-order:stroke;stroke:#0a1b26;stroke-width:5;stroke-linejoin:round}
.mark{cursor:pointer;pointer-events:bounding-box}.mark:hover circle,.mark.active circle{stroke:white;stroke-width:3.5}
body.focused .route:not(.active){opacity:.15}body.focused .mark:not(.active){opacity:.4}
.route.active polyline:last-child{stroke-width:7}
.legend{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:15px;padding:0 5px;color:#c7dbe4;font-size:14px}.legend span{gap:9px}.legend svg{width:31px;height:21px}
aside{min-width:0}aside p{font-size:14px}.section small{color:#d1a5ff}
button{color:inherit;font:inherit;background:none;border:none;cursor:pointer}
.row,.rowHead{display:grid;grid-template-columns:32px auto 47px 48px;align-items:center;gap:5px;text-align:left;font-variant-numeric:tabular-nums}
.row{width:100%;border-top:1px solid #243b48;padding:4px 6px;font-size:clamp(14px,1.05vw,16px)}
.rowHead{color:var(--muted);letter-spacing:.04em;font-size:11px;padding:10px 6px 6px}
.row:hover,.row[aria-pressed=true]{background:#193548}.row:focus-visible,button:focus-visible{outline:2px solid #98ecff}
.row b{color:var(--key);font-size:14px}.row strong,.row em,.rowHead span:nth-last-child(-n+2){text-align:right}
.row em{font-style:normal;color:var(--muted)}.change{color:#ffd27b}.note{margin-top:9px;border-left:2px solid #e9bd76;padding-left:10px}
#reset{font-size:13px;font-weight:600;color:var(--aqua);padding:3px 8px;border:1px solid var(--line);border-radius:5px}
footer{margin-top:20px;border-top:1px solid var(--line);padding-top:14px;font-size:13px;color:var(--muted)}footer code{white-space:nowrap}
@media(max-width:980px){main{grid-template-columns:1fr}aside{display:grid;grid-template-columns:minmax(200px,1fr) minmax(357px,1fr);gap:18px}header{gap:12px}.legend{font-size:13px}}
@media(max-width:700px){aside{display:block}.legend{grid-template-columns:repeat(2,1fr)}footer{display:block}.title{gap:14px}header h2{font-size:17px}.title p{font-size:12px}.summary{font-size:10px;gap:12px}.summary strong{font-size:15px}.row,.rowHead{grid-template-columns:25px auto 35px 36px;font-size:13px}.rowHead{font-size:10px}.section{gap:6px}}
@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact;padding:0;width:1400px}main{grid-template-columns:2fr 1fr}aside{display:block}.legend{grid-template-columns:repeat(4,1fr)}#reset{display:none}.route,.mark{opacity:1!important}@page{size:390mm 350mm;margin:6mm}}
</style></head><body>
<header><div class="title"><h1>Abyss</h1><div><h2>Hostage rescue</h2><p>Overhead survey of the playable aquarium</p></div></div>
<div class="summary"><span><strong>10</strong> zones</span><span><strong>15</strong> passages</span><span><strong>4</strong> chokes</span></div></header>
<main><section aria-label="Main floor plan">${main}<div class="legend">${key}</div></section>
<aside><section><div class="section"><h2>Lower Mid</h2><small>Below the tunnel</small></div>${inset}</section>
<section><div class="section"><h2>Passage widths</h2><button id="reset">Show all</button></div>
<p>Select a row or numbered marker to trace a route.</p>
<div class="rowHead"><span>No.</span><span>Connection</span><span>Built</span><span>Draft</span></div>
${links.map(row).join('')}
<p class="note">${widthNote} White crossbars mark where each clear width was measured in metres.</p></section></aside></main>
<footer><p>Routes inferred from the supplied cutaway and written brief. The plan uses in-game floor dimensions. Elevations refer to the atrium floor. The dashed purple route runs below the public walkway.</p><code>Layout · ${hash}</code></footer>
<script>
let active='';
function show(id){
  active=id;document.body.classList.toggle('focused',!!id);
  for(const item of document.querySelectorAll('[data-id]')){
    item.classList.toggle('active',item.dataset.id===id);
    if(item.matches('button'))item.setAttribute('aria-pressed',String(item.dataset.id===id));
  }
}
for(const item of document.querySelectorAll('.row,.mark'))item.addEventListener('click',()=>show(active===item.dataset.id?'':item.dataset.id));
document.getElementById('reset').addEventListener('click',()=>show(''));
document.addEventListener('keydown',event=>{if(event.key==='Escape')show('')});
</script></body></html>`;
await writeFile(new URL('../docs/abyss-survey.html',import.meta.url),html);
console.log('Layout',hash);
