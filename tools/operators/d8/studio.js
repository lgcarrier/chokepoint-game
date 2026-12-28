const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const skinNames = {gi_7:'GI-7',sonder_9:'Sonder-9',c_squadron:'C-Squadron',navtac:'NAVTAC',
  jackal_crew:'Jackal Crew',red_cell:'Red Cell',free_rifles:'Free Rifles',cold_front:'Cold Front'};
const angles = ['Front','Front left','Left','Rear left','Rear','Rear right','Right','Front right'];
const pitches = {top:'+90°',above:'+45°',level:'0°',below:'−45°',bottom:'−90°'};
const categories = {Pistol:'Pistols',Shotgun:'Shotguns',SMG:'SMGs',Rifle:'Rifles',Sniper:'Sniper rifles','Machine gun':'Machine guns'};
const label = id => id.replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/^./,c=>c.toUpperCase());
const skinName = id => skinNames[id] || label(id);
const wrap = (v,max) => (v%max+max)%max;
const number = n => n.toLocaleString('en-US');
const pad = n => String(n).padStart(2,'0');
const choose = (options,value,fallback) => options.includes(value)?value:options.includes(fallback)?fallback:options[0];
const press = (el,on) => el.setAttribute('aria-pressed',String(on));
function node(tag,text){
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}

const state = {
  skin:query.get('skin'), item:query.get('item'), clip:query.get('clip'), elevation:query.get('elevation'),
  dir:/^[0-7]$/.test(query.get('dir'))?Number(query.get('dir')):1,
  tick:Number(query.get('tick'))||1
};
let catalog, record, action, ready, stride, stages, frames;
let playing=false, guide=false, crisp=false, loop=false, filter='all';
let lastTime=0, elapsed=0, toastTimer;
const stageIndex = () => Math.floor((state.tick-1)/stride);
const polar = () => ['top','bottom'].includes(state.elevation);
const artDirection = () => polar()?0:state.dir;
const tickKey = n => [state.clip,state.elevation,artDirection(),n].join('/');
const basePath = () => [state.skin,state.item].join('/');
function gear(item){
  if(item.startsWith('ballistic_shield')){
    const companion=item.slice('ballistic_shield_'.length)||'kron_p28';
    return {name:'Shield + '+gear(companion).name,group:'Shield pairs'};
  }
  const id=item.replace(/_suppressed$/,'');
  const gun=catalog.guns?.[id];
  return gun?{name:gun.name+(id===item?'':' · Suppressed'),group:categories[gun.category]||gun.category}:
    {name:id==='c4'?'C4':label(id),group:'Equipment'};
}
function message(text){
  const el=$('notice');
  (document.querySelector('dialog[open]')||document.body).append(el);
  el.textContent=text; el.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.hidden=true,2300);
}
async function copy(text,feedback){
  try{await navigator.clipboard.writeText(text);message(feedback)}
  catch{window.prompt('Copy this text',text)}
}
const url = (job=false) => location.origin+location.pathname+'?'+new URLSearchParams({...state,...(job?{job:1}:{})});
function syncLink(){
  const visible=url($('details').open)+($('gallery').open?'&gallery='+(recoveryOnly?'recovery':'1'):'');
  if(location.href!==visible)history.replaceState(null,'',visible);
}

function listItems(){
  const list=$('items'), mobile=$('item');
  list.replaceChildren(); mobile.replaceChildren();
  const term=$('search').value.toLowerCase().trim();
  const groups=new Map();
  const records=catalog.items.filter(r=>r.skin===state.skin);
  let visible=0;
  for(const row of records){
    const {name,group}=gear(row.item);
    if(!groups.has(group)){
      const section=node('section','');
      section.append(node('h3',group));
      const options=document.createElement('optgroup');
      options.label=group;
      groups.set(group,{section,options});
      list.append(section);
      mobile.append(options);
    }
    const {section,options}=groups.get(group);
    options.append(new Option(name,row.item));
    if(filter==='painted'&&!row.painted||filter==='pending'&&row.painted===row.total)continue;
    if(![name,group,row.item].join(' ').toLowerCase().includes(term))continue;
    visible++;
    const button=node('button',name);
    button.dataset.item=row.item;
    button.title=name+' · '+number(row.painted)+' of '+number(row.total)+' painted';
    if(row.painted)button.append(node('b',number(row.painted)));
    button.onclick=()=>selectItem(row.item);
    section.append(button);
  }
  for(const {section} of groups.values())if(section.childElementCount===1)section.remove();
  if(!visible)list.append(node('p','No matching loadouts.'));
  $('item-count').textContent=visible===records.length?visible:visible+' / '+records.length;
  const painted=records.reduce((sum,r)=>sum+r.painted,0), total=records.reduce((sum,r)=>sum+r.total,0);
  $('operator-name').textContent=skinName(state.skin);
  $('skin-coverage').textContent=number(painted)+' of '+number(total)+' painted';
  $('skin-progress').max=total;
  $('skin-progress').value=painted;
  highlight(!term);
}
function highlight(scroll=true){
  $('item').value=state.item;
  for(const button of $('items').querySelectorAll('button')){
    const active=button.dataset.item===state.item;
    button.setAttribute('aria-current',String(active));
    if(scroll&&active)button.scrollIntoView({block:'nearest'});
  }
}
function selectSkin(skin){
  state.skin=choose(catalog.skins,skin,'cold_front');
  $('skin').value=state.skin;
  listItems();
  selectItem(state.item);
}
function selectItem(item){
  const records=catalog.items.filter(r=>r.skin===state.skin);
  state.item=choose(records.map(r=>r.item),item,'moretti_twin_40');
  record=records.find(r=>r.item===state.item);
  ready=new Set(record.ready);
  if(filter==='painted'&&record.painted&&!ready.has(tickKey(state.tick)))jumpToPaint();
  highlight();
  $('proof').href='/proof.html?'+new URLSearchParams({skin:state.skin,item:state.item});
  $('name').textContent=gear(state.item).name;
  $('name').title=gear(state.item).name;
  $('item-coverage').textContent=number(record.painted)+' / '+number(record.total)+' paintings';
  $('clip').replaceChildren();
  const paintedClips=new Set(record.ready.map(key=>key.split('/')[0]));
  for(const clip of Object.keys(record.actions)){
    $('clip').add(new Option(label(clip)+(paintedClips.has(clip)?'  •':''),clip));
  }
  selectClip(state.clip);
}
function selectClip(clip){
  state.clip=choose(Object.keys(record.actions),clip,'crouchWalk');
  action=record.actions[state.clip];
  stride=action.strideCount||action.count;
  stages=action.count/stride;
  state.tick=Number.isInteger(state.tick)&&state.tick>=1&&state.tick<=action.count?state.tick:1;
  $('clip').value=state.clip;
  $('stage').replaceChildren(...Array.from({length:stages},(_,i)=>new Option((i+1)+' / '+stages,i)));
  $('stride').replaceChildren(...Array.from({length:stride},(_,i)=>new Option((i+1)+' / '+stride,i)));
  $('position').hidden=stages===1;
  $('timeline').replaceChildren();
  for(let i=0;i<stride;i++){
    const button=node('button','');
    button.innerHTML='<canvas aria-hidden="true"></canvas><span class="tag"><b></b><span></span></span>';
    button.onclick=()=>seek(stageIndex()*stride+i+1);
    $('timeline').append(button);
  }
  updateSpeed();
  setView(state.elevation,state.dir);
}
function setView(pitch,dir){
  state.elevation=choose(catalog.elevations,pitch,'level');
  state.dir=wrap(dir,8);
  $('dir').value=state.dir;
  for(const button of $('elevation').children)press(button,button.dataset.elevation===state.elevation);
  $('current').parentElement.classList.add('level');
  $('candidate').parentElement.classList.toggle('level',state.elevation==='level');
  prepare();
}
function prepare(){
  frames=Array.from({length:action.count},(_,i)=>{
    const n=i+1, key=tickKey(n), painted=ready.has(key);
    const source=painted&&!guide?'paint':'guide';
    return {
      painted,source,zoom:source==='paint'?(record.zoom?.[key]??1):null,
      left:'/current/'+basePath()+'/'+state.clip+'/level/'+state.dir+'/'+n+'.png',
      right:'/'+source+'/'+basePath()+'/'+key+'.png'
    };
  });
  const count=frames.filter(f=>f.painted).length;
  $('view-coverage').textContent=count+' / '+action.count+' painted in this view';
  $('jump-paint').hidden=!record.painted || count===action.count;
  lastTime=elapsed=0;
  queueView();
  refresh();
  syncLink();
}
function jumpToPaint(){
  const hit=record.ready.find(key=>key.startsWith(state.clip+'/'+state.elevation+'/'))||
    record.ready.find(key=>key.startsWith(state.clip+'/'))||record.ready[0];
  const [clip,pitch,dir,tick]=hit.split('/');
  state.clip=clip;state.elevation=pitch;
  if(!polar())state.dir=Number(dir);
  state.tick=Number(tick);
  guide=false;
}

// Only the current loadout and camera can request new bitmaps. Discard
// superseded requests and keep nearby views within a decoded memory budget.
const cache=new Map(), requests=new Map();
const bounds=new WeakMap();
let queue=[], wanted=new Set(), bytes=0, repaint=0;
function free(path){
  const bitmap=cache.get(path);
  if(bitmap){
    bytes-=bitmap.width*bitmap.height*4;
    bitmap.close();
  }
  cache.delete(path);
}
function trim(){
  for(const path of cache.keys()){
    if(bytes<=68*1024*1024&&cache.size<=140)break;
    if(!wanted.has(path))free(path);
  }
}
function queueView(){
  const order=Array.from({length:action.count},(_,i)=>wrap(state.tick-1+i,action.count));
  wanted=new Set(order.flatMap(i=>[frames[i].left,frames[i].right]));
  for(const [path,controller] of requests)if(!wanted.has(path))controller.abort();
  queue=[];
  for(const path of wanted){
    if(cache.has(path)){
      const image=cache.get(path);
      cache.delete(path); cache.set(path,image);
    }else if(!requests.has(path)||requests.get(path).signal.aborted)queue.push(path);
  }
  trim();
  pump();
}
function pump(){
  while(requests.size<3&&queue.length){
    const path=queue.shift();
    if(requests.has(path)) {queue.push(path);return}
    const controller=new AbortController();
    requests.set(path,controller);
    load(path,controller.signal);
  }
}
async function load(path,signal){
  try{
    const response=await fetch(path,{signal,cache:'no-store'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const bitmap=await createImageBitmap(await response.blob());
    if(signal.aborted||!wanted.has(path)){bitmap.close();return}
    const zoom=Number(response.headers.get('X-D8-Zoom'))||1;
    bounds.set(bitmap,{...measure(bitmap),zoom});
    cache.set(path,bitmap);
    bytes+=bitmap.width*bitmap.height*4;
    trim();
  }catch(error){
    if(!signal.aborted){cache.set(path,null);console.warn('Unavailable frame',path,error)}
  }finally{
    requests.delete(path);
    pump();
    if(wanted.has(path)&&!repaint)repaint=requestAnimationFrame(()=>{repaint=0;refresh()});
  }
}

// Fit a single window around the pair of clips. The native anchors stay
// fixed across the stride, including long weapons and prone silhouettes.
const sample=document.createElement('canvas');
sample.width=384;sample.height=256;
const probe=sample.getContext('2d',{willReadFrequently:true});
function measure(bitmap){
  probe.clearRect(0,0,384,256);
  probe.drawImage(bitmap,0,0,384,256);
  const pixels=probe.getImageData(0,0,384,256).data;
  let xMax=0,top=256,bottom=0,radius2=0;
  for(let y=0,i=3;y<256;y++)for(let x=0;x<384;x++,i+=4){
    if(pixels[i]<16)continue;
    xMax=Math.max(xMax,Math.abs(x-192));
    top=Math.min(top,y);
    bottom=Math.max(bottom,y);
    radius2=Math.max(radius2,(x-192)**2+(y-128)**2);
  }
  return {width:2*xMax+15,level:Math.max((236-top)/.88,(bottom-236)/.12)+12,
    tilted:2*Math.max(128-top,bottom-128)+14,pole:2*Math.sqrt(radius2)+14};
}
let windowWidth,windowHeight;
function fitPair(){
  windowWidth=246;
  windowHeight=190;
  for(const {left,right,zoom} of frames){
    for(const path of [left,right]){
      const box=bounds.get(cache.get(path));
      if(!box)continue;
      const level=path===left||state.elevation==='level';
      const pole=!level&&polar();
      const factor=path===right?(zoom??box.zoom):1;
      windowWidth=Math.max(windowWidth,factor*(pole?box.pole:box.width));
      windowHeight=Math.max(windowHeight,factor*(level?box.level:pole?box.pole:box.tilted));
    }
  }
}
function paint(canvas,path,level,zoom=1){
  const image=cache.get(path), hero=canvas.id!=='';
  const {width,height}=canvas.getBoundingClientRect(), ratio=Math.min(devicePixelRatio,2);
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  if(!w||!h)return;
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,w,h);
  if(hero){
    canvas.nextElementSibling.textContent=image?'':image===null?'Unavailable · Reload to retry':'Loading…';
    canvas.dataset.src=image?path:'';
  }
  if(!image)return;
  // B and D8 share the same 3.375 × 2.25 world-space cell. The tilted
  // views pivot about the cell center. Neither pole reverses the art.
  const turns=level?0:state.elevation==='top'?state.dir-4:state.elevation==='bottom'?-state.dir:0;
  const scale=(zoom??bounds.get(image).zoom)*Math.min(w/windowWidth,h/windowHeight);
  ctx.save();
  ctx.translate(w/2,h*(level?.88:.5));
  ctx.rotate(turns*Math.PI/4);
  ctx.imageSmoothingEnabled=!crisp;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,-192*scale,(level?-236:-128)*scale,384*scale,256*scale);
  ctx.restore();
}
function refresh(){
  if(!frames)return;
  fitPair();
  const start=stageIndex()*stride;
  [...$('timeline').children].forEach((button,i)=>{
    const n=start+i+1, frame=frames[n-1];
    const source=frame.source==='paint'?'Paint':'Guide';
    button.dataset.painted=String(frame.painted);
    button.lastElementChild.firstElementChild.textContent=pad(n);
    button.lastElementChild.lastElementChild.textContent=cache.get(frame.right)===null?'Error':source;
    button.title='Tick '+n+' · '+(frame.painted?'D8 painted':'D8 pending');
    button.setAttribute('aria-label',button.title);
    paint(button.firstElementChild,frame.right,state.elevation==='level',frame.zoom);
  });
  drawTick();
}
function drawTick(){
  const frame=frames[state.tick-1];
  paint($('current'),frame.left,true);
  paint($('candidate'),frame.right,state.elevation==='level',frame.zoom);
  const paintVisible=frame.source==='paint';
  $('source').textContent=paintVisible?'D8 repaint':'3D guide';
  $('source').dataset.painted=String(paintVisible);
  $('status').textContent=paintVisible?label(state.elevation):frame.painted?'D8 available':'D8 pending';
  $('candidate').setAttribute('aria-label',$('source').textContent+' · '+label(state.elevation));
  $('guide').disabled=!frame.painted&&!guide;
  $('guide').textContent=guide?'Auto':'Guide';
  press($('guide'),guide);
  $('tick').textContent='Tick '+state.tick+' / '+action.count;
  $('stage').value=stageIndex();
  $('stride').value=(state.tick-1)%stride;
  [...$('timeline').children].forEach((button,i)=>press(button,i===(state.tick-1)%stride));
  $('game').href='http://127.0.0.1:8772/?'+new URLSearchParams({roster:1,...state});
  $('game').querySelector('span').textContent=frame.painted?'Compare in game':'Open in game';
  $('game').title=frame.painted?'Compare the installed sprite with its D8 painting':'The match shows the current sprite until the D8 painting is ready.';
}
function updateSpeed(){
  $('fps').textContent=Number((action.fps*Number($('speed').value)).toFixed(2))+' fps';
}
function play(value){
  playing=value;
  $('play').querySelector('use').setAttribute('href',playing?'#pause-icon':'#play-icon');
  $('play').querySelector('span').textContent=playing?'Pause':'Play';
  lastTime=elapsed=0;
  if(!playing)syncLink();
}
function seek(n){
  state.tick=wrap(n-1,action.count)+1;
  play(false);
  queueView();refresh();
}
function next(delta){
  if(stages>1&&loop)return stageIndex()*stride+wrap(state.tick-1+delta,stride)+1;
  return wrap(state.tick-1+delta,action.count)+1;
}
function animate(time){
  if(playing&&frames){
    const frame=frames[state.tick-1];
    if(lastTime&&cache.has(frame.left)&&cache.has(frame.right))elapsed+=time-lastTime;
    const period=1000/(action.fps*Number($('speed').value));
    if(elapsed>=period){
      const n=next(1);
      if(cache.has(frames[n-1].left)&&cache.has(frames[n-1].right)){
        elapsed%=period;
        const previous=stageIndex();
        state.tick=n;
        if(stageIndex()===previous)drawTick();else refresh();
      }
    }
  }
  lastTime=time;
  requestAnimationFrame(animate);
}

async function data(path){
  const response=await fetch(path,{cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.json();
}
let jobRequest=0;
async function openJob(){
  play(false);
  const serial=++jobRequest;
  $('details').showModal();
  syncLink();
  $('job-context').textContent=[skinName(state.skin),gear(state.item).name,label(state.clip),label(state.elevation),angles[state.dir],'Tick '+state.tick].join(' · ');
  $('job-status').textContent='Loading job…';
  $('job-data').hidden=true;
  try{
    const job=await data('/job/'+basePath()+'/'+tickKey(state.tick)+'.json');
    if(serial!==jobRequest)return;
    $('job-status').textContent=job.ready?'D8 painting available':'D8 painting pending';
    $('job-id').textContent=job.id;
    $('command').value=job.command;
    $('job-data').hidden=false;
  }catch{
    if(serial===jobRequest)$('job-status').textContent='Could not load this job. Close and try again.';
  }
}
function showRef(costume,original=false){
  press($('gear-ref'),!costume);
  press($('costume-ref'),costume&&!original);
  press($('original-ref'),original);
  const image=$('sheet-image');
  image.hidden=true;
  image.alt=costume?skinName(state.skin)+' costume reference':gear(state.item).name+' buy menu and first person references';
  $('ref-status').textContent='Loading reference…';
  image.onload=()=>{image.hidden=false;$('ref-status').textContent=''};
  image.onerror=()=>{$('ref-status').textContent='No reference sheet available.'};
  image.src='/ref/'+state.skin+'/'+(original?'original':costume?'costume':state.item)+'.png';
}

// The catalog expands a ready pose to every clip that uses it. Hit and
// firearm recoveries reuse the corresponding movement's first stage.
function paintedClips(){
  const entries=[];
  for(const row of catalog.items){
    if(!row.ready.length)continue;
    const groups=new Map(), available=new Set(row.ready);
    for(const key of available){
      const [clip,pitch,dir,tick]=key.split('/');
      const action=row.actions[clip];
      const gait=clip.replace(/(hit|fire|fireLeft)$/i,'')||'idle';
      const steps=action.strideCount||1;
      const shared=gait!==clip&&action.count===2*steps&&Number(tick)>steps&&
        available.has([gait,pitch,dir,Number(tick)-steps].join('/'));
      if(!groups.has(clip))groups.set(clip,{row,clip,views:new Map(),poses:0,reused:true});
      const group=groups.get(clip);
      if(!shared)group.reused=false;
      const view=pitch+'/'+dir;
      if(!group.views.has(view))group.views.set(view,{pitch,dir:Number(dir),ticks:[],original:[]});
      const camera=group.views.get(view);
      camera.ticks.push(Number(tick));
      if(!shared)camera.original.push(Number(tick));
      group.poses++;
    }
    for(const group of groups.values()){
      // Prefer a complete painted view and a clear three-quarter angle.
      const rank=v=>catalog.elevations.indexOf(v.pitch)*8+[1,2,0,3,7,6,5,4].indexOf(v.dir);
      const sorted=[...group.views.values()].sort((a,b)=>
        b.original.length-a.original.length||b.ticks.length-a.ticks.length||rank(a)-rank(b));
      const camera=sorted[0];
      const tick=Math.min(...(camera.original.length?camera.original:camera.ticks));
      entries.push({...group,camera,tick});
    }
  }
  return entries;
}
let galleryEntries=[],recoveryOnly=false;
function playClip({row,clip,camera,tick}){
  $('gallery').close();
  $('search').value='';
  filter='all';
  for(const b of document.querySelectorAll('.filters button'))press(b,b.id==='all');
  guide=false;
  const dir=camera.pitch==='top'?4:camera.dir;
  Object.assign(state,{item:row.item,clip,elevation:camera.pitch,dir,tick});
  selectSkin(row.skin);
  // Stay on the painted stage of a partly painted multi-stage action.
  loop=stages>1&&camera.ticks.length<action.count;
  press($('loop'),loop);
  play(true);
}
function showGallery(reused){
  recoveryOnly=reused;
  press($('originals'),!reused);press($('reused'),reused);
  $('recovery-info').hidden=!reused;
  const grid=$('gallery-grid');
  const term=$('gallery-search').value.toLowerCase().trim();
  const frag=document.createDocumentFragment();
  for(const entry of galleryEntries){
    if(entry.reused!==reused)continue;
    const {row,clip,camera,tick,poses,views}=entry;
    const skin=skinName(row.skin), weapon=gear(row.item).name, motion=label(clip);
    if(![skin,row.skin,weapon,row.item,motion,clip].join(' ').toLowerCase().includes(term))continue;
    const button=node('button','');
    Object.assign(button.dataset,{skin:row.skin,item:row.item,clip});
    const image=new Image();
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    const keys=[...(camera.original.length?camera.original:camera.ticks)].sort((a,b)=>a-b);
    const preview=clip==='death'?keys.at(-1):/jump/i.test(clip)?keys[Math.floor(keys.length/2)]:tick;
    image.src='/paint/'+[row.skin,row.item,clip,camera.pitch,camera.dir,preview].join('/')+'.png';
    const still=node('span','');
    still.className='still';
    still.append(image);
    const title=node('strong',skin);
    const heights=new Set([...views.values()].map(view=>view.pitch));
    const pitch=heights.size===1?label(camera.pitch):heights.size+' heights';
    const stats=pitch+' · '+views.size+(views.size===1?' view':' views')+' · '+poses+(poses===1?' pose':' poses');
    button.title=[skin,weapon,motion,stats].join(' · ');
    button.append(still,title,node('span',weapon),node('b',motion),node('small',stats));
    button.onclick=()=>playClip(entry);
    frag.append(button);
  }
  if(!frag.childElementCount)frag.append(node('p','No matching clips.'));
  grid.replaceChildren(frag);
  grid.scrollTop=0;
  syncLink();
}
function openGallery(reused=false){
  play(false);
  galleryEntries=paintedClips();
  const shared=galleryEntries.filter(e=>e.reused).length;
  const skins=new Set(galleryEntries.map(e=>e.row.skin)).size;
  $('gallery-total').textContent=number(catalog.painted)+' unique paintings · '+skins+(skins===1?' operator':' operators');
  $('originals').textContent='Painted · '+(galleryEntries.length-shared);
  $('reused').textContent='Recovery only · '+shared;
  $('gallery-search').value='';
  $('gallery').showModal();
  showGallery(reused);
}
async function reload(){
  const initial=!catalog;
  $('refresh').disabled=true;
  try{
    const next=await data('/catalog.json');
    if(!next.items?.length)throw Error('Empty catalog');
    catalog=next;
    $('error').hidden=true;
    $('coverage').textContent=number(catalog.painted)+' / '+number(catalog.total)+' unique paintings';
    $('skins').textContent=catalog.skins.length;
    $('skin').replaceChildren(...catalog.skins.map(id=>new Option(skinName(id),id)));
    $('elevation').replaceChildren();
    for(const pitch of Object.keys(pitches)){
      if(!catalog.elevations.includes(pitch))continue;
      const button=node('button',label(pitch));
      button.append(node('span',pitches[pitch]));
      button.dataset.elevation=pitch;
      button.title=label(pitch)+' '+pitches[pitch];
      button.onclick=()=>setView(pitch,state.dir);
      $('elevation').append(button);
    }
    for(const controller of requests.values())controller.abort();
    for(const path of cache.keys())free(path);
    selectSkin(state.skin);
    document.querySelector('main').inert=false;
    $('painted-clips').disabled=false;
    if(initial&&query.get('job')==='1')openJob();
    else if(initial&&query.has('gallery'))openGallery(query.get('gallery')==='recovery');
    else if(initial&&!query.has('tick')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true);
    else if(!initial)message('Catalog refreshed');
  }catch(error){
    $('error').textContent='Unable to load the D8 catalog. Check the local server, then reload.';
    $('error').hidden=false;
    console.error(error);
  }finally{$('refresh').disabled=false}
}
angles.forEach((name,i)=>$('dir').add(new Option(name+' · '+i*45+'°',i)));
$('refresh').onclick=reload;
$('painted-clips').onclick=()=>openGallery();
$('originals').onclick=()=>showGallery(false);
$('reused').onclick=()=>showGallery(true);
$('gallery-search').oninput=()=>showGallery(recoveryOnly);
$('gallery-search').onkeydown=e=>{
  if(e.key==='Enter')$('gallery-grid').querySelector('button')?.click();
};
$('gallery').onclose=syncLink;
$('skin').onchange=()=>selectSkin($('skin').value);
$('item').onchange=()=>selectItem($('item').value);
$('search').oninput=listItems;
for(const id of ['all','painted','pending'])$(id).onclick=()=>{
  filter=id;
  for(const button of document.querySelectorAll('.filters button'))press(button,button.id===id);
  listItems();
};
$('clip').onchange=()=>{
  state.tick=1;
  selectClip($('clip').value);
};
$('ccw').onclick=()=>setView(state.elevation,state.dir-1);
$('cw').onclick=()=>setView(state.elevation,state.dir+1);
$('dir').onchange=()=>setView(state.elevation,Number($('dir').value));
$('matte').onclick=()=>{
  const panel=$('workspace');
  panel.dataset.bg=panel.dataset.bg==='light'?'dark':panel.dataset.bg==='dark'?'slate':'light';
};
$('guide').onclick=()=>{guide=!guide;prepare()};
$('jump-paint').onclick=()=>{jumpToPaint();selectClip(state.clip);play(false)};
$('crisp').onclick=()=>{crisp=!crisp;press($('crisp'),crisp);refresh()};
$('loop').onclick=()=>{loop=!loop;press($('loop'),loop)};
$('stage').onchange=()=>seek(Number($('stage').value)*stride+(state.tick-1)%stride+1);
$('stride').onchange=()=>seek(stageIndex()*stride+Number($('stride').value)+1);
$('before').onclick=()=>seek(next(-1));
$('after').onclick=()=>seek(next(1));
$('play').onclick=()=>play(!playing);
$('speed').onchange=updateSpeed;
$('ref').onclick=()=>{
  play(false);
  $('gear-ref').hidden=state.item==='unarmed';
  $('original-ref').hidden=!catalog.originals?.includes(state.skin);
  $('ref-title').textContent=skinName(state.skin)+' · '+gear(state.item).name;
  $('reference').showModal();
  showRef(state.item==='unarmed');
};
$('gear-ref').onclick=()=>showRef(false);
$('costume-ref').onclick=()=>showRef(true);
$('original-ref').onclick=()=>showRef(true,true);
$('copy').onclick=()=>{play(false);copy(url(),'Frame link copied')};
$('keys-button').onclick=()=>$('help').showModal();
$('job').onclick=openJob;
$('details').onclose=syncLink;
$('copy-command').onclick=()=>copy($('command').value,'Command copied');
$('copy-job').onclick=()=>copy(url(true),'Job link copied');
document.querySelectorAll('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close());
for(const target of document.querySelectorAll('.view')){
  let x,dir;
  target.onpointerdown=e=>{
    if(e.button!==0)return;
    target.setPointerCapture(e.pointerId);
    x=e.clientX; dir=state.dir;
  };
  target.onpointermove=e=>{
    if(!target.hasPointerCapture(e.pointerId))return;
    const angle=wrap(dir+Math.round((x-e.clientX)/58),8);
    if(angle!==state.dir)setView(state.elevation,angle);
  };
}
function cycle(options,current,delta,fn){
  if(!options.length)return;
  const index=options.indexOf(current);
  fn(options[index===-1?0:wrap(index+delta,options.length)]);
}
function cycleItem(delta){
  const ids=[...$('items').querySelectorAll('button')].map(el=>el.dataset.item);
  cycle(ids,state.item,delta,selectItem);
}
function cycleClip(delta){
  state.tick=1;
  cycle(Object.keys(record.actions),state.clip,delta,selectClip);
}
addEventListener('keydown',e=>{
  if(!catalog||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  if(e.target===$('search')){
    if(e.key==='Escape')$('search').blur();
    if(e.key==='Enter'){$('items').querySelector('button')?.click();$('search').blur()}
    return;
  }
  if(e.target.tagName==='SELECT'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;
  const commands={
    ' ':()=>play(!playing), ArrowLeft:()=>$('before').click(), ArrowRight:()=>$('after').click(),
    ArrowUp:()=>$('ccw').click(), ArrowDown:()=>$('cw').click(),
    '[':()=>cycleItem(-1),']':()=>cycleItem(1),',':()=>cycleClip(-1),'.':()=>cycleClip(1),
    g:()=>$('guide').click(),j:openJob,p:()=>openGallery(),'?':()=>$('keys-button').click(),
    '/':()=>{if($('search').offsetWidth)$('search').focus();else $('item').focus()}
  };
  if(/^[1-8]$/.test(e.key)&&Number(e.key)<=stride){e.preventDefault();seek(stageIndex()*stride+Number(e.key))}
  else if(Object.hasOwn(commands,e.key)){
    e.preventDefault();
    if(!e.repeat||['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))commands[e.key]();
  }
});
new ResizeObserver(refresh).observe($('comparison'));
document.addEventListener('visibilitychange',()=>lastTime=0);
requestAnimationFrame(animate);
reload();
