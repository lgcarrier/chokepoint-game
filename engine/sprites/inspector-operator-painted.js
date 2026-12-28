// Local D study only. Keep the real match and surrounding cast fixed while
// replacing just the selected Cold Front quad with a synchronized comparison.
import {createVintageActors as createMatch} from './actors.js?whole';
import {createTake} from './inspector-operator-take.js';

const params=new URLSearchParams(location.search);
const first=['a','b','d4'].includes(params.get('baseline')) ? params.get('baseline') : 'c';
const compareStride=first==='d4';
const items=['moretti_twin_40','kestrel_m4_suppressed'];
const detail=params.get('detail')==='1';
const sheets=new Set(document.querySelector('meta[name="operator-c"]').content.split(' '));
const pole=view=>view==='top'||view==='bottom';
const pivot=.63;

function grid(width,height) {
  return {columns:8,cellWidth:width,cellHeight:height,worldWidth:3.375,worldHeight:2.25,footY:.92,wholeBody:true,
    actions:{crouchWalk:{row:0,count:8,fps:10}}};
}

// Use the same foot pivot, pixel scale, depth, filtering and lighting as
// regular whole-body actors. Each complete painting spans two gait ticks.
async function paintings(item) {
  const density=detail?2:1;
  const width=384*density,height=256*density,columns=8;
  const root=(detail?'/__painted2x/':'/__painted/')+item+'/';
  // Keep the physical sheet within 4096 px on each axis. Its logical
  // frame grid stays eight directions across at either density.
  const across=columns/density;
  const image=document.createElement('canvas');
  image.width=width*across;
  image.height=height*4*density;
  const ctx=image.getContext('2d');
  const vintageCells=[];
  await Promise.all(Array.from({length:32},async(_,i)=>{
    const dir=i%columns, key=Math.floor(i/columns);
    const png=new Image();
    png.src=root+dir+'-'+(key*2+1)+'.png';
    await png.decode();
    if(png.naturalWidth!==width || png.naturalHeight!==height)throw Error('Invalid painted frame '+png.src);
    const x=i%across*width,y=Math.floor(i/across)*height;
    ctx.drawImage(png,x,y);
    const cell=[[x,y,width,height],0,0,width,height];
    const index=key*2*columns+dir;
    vintageCells[index]=vintageCells[index+columns]=cell;
  }));
  return {image,vintageCells,texture:{userData:{sourceURL:root}},frames:grid(width,height)};
}

// D4 and D8 share their odd-numbered paintings. Decode each PNG once and
// keep a single packed image. Only the frame indices change during a swap.
export async function stridePair(item,elevation,death=false) {
  const count=death?4:8;
  const density=detail?'2x':'';
  const root=death?'/__d8/'+(detail?'detail':'frames')+'/cold_front/unarmed/death/level/':(elevation==='level'?'/__stride'+density:'/__elevation'+density+'/'+elevation)+'/'+item+'/';
  // The two pole paintings have their own handedness. Each only needs
  // one cell per tick, with continuous azimuth applied by the preview.
  const columns=pole(elevation)?1:8;
  const width=detail?768:384,height=detail?512:256;
  const staging=document.createElement('canvas');
  staging.width=width;staging.height=height;
  const ctx=staging.getContext('2d',{willReadFrequently:true});
  const rows=Array.from({length:count},()=>[]);
  async function load(index) {
    const direction=index%columns,frame=Math.floor(index/columns);
    const url=root+direction+(death?'/':'-')+(frame+1)+'.png';
    const png=new Image();
    png.src=url;
    await png.decode();
    if(png.naturalWidth!==width || png.naturalHeight!==height)throw Error('Invalid painted frame '+url);
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(png,0,0);
    // Trim transparent margins while retaining the original cell coordinates
    // and pivot. Even at 2× the atlas and the uploaded crop stay small.
    const rgba=ctx.getImageData(0,0,width,height).data;
    let left=width,top=height,right=0,bottom=0;
    for(let y=0,k=3;y<height;y++)for(let x=0;x<width;x++,k+=4)if(rgba[k]){
      left=Math.min(left,x);right=Math.max(right,x+1);
      top=Math.min(top,y);bottom=Math.max(bottom,y+1);
    }
    if(!right)throw Error('Blank painting '+url);
    // Preserve the browser's premultiplied edge colors during the copy.
    const pixels=document.createElement('canvas');
    pixels.width=right-left;pixels.height=bottom-top;
    pixels.getContext('2d').drawImage(png,-left,-top);
    rows[frame][direction]={left,top,right,bottom,pixels};
  }
  // Limit concurrent 2× decodes. Each load uses the staging canvas only
  // during its synchronous crop step.
  await Promise.all(Array.from({length:4},async(_,lane)=>{
    for(let i=lane;i<count*columns;i+=4)await load(i);
  }));
  const image=document.createElement('canvas');
  const rowHeights=rows.map(row=>Math.max(...row.map(c=>c.pixels.height)));
  const w=Math.max(...rows.map(row=>row.reduce((n,c)=>n+c.pixels.width,0)));
  const h=rowHeights.reduce((n,y)=>n+y,0);
  if(w>4096||h>4096)throw Error('Painted stride exceeds the local atlas limit');
  image.width=w;image.height=h;
  const target=image.getContext('2d');
  const cells=[];
  let y=0;
  for(const [frame,row] of rows.entries()){
    let x=0;
    for(const {left,top,right,bottom,pixels} of row) {
      target.drawImage(pixels,x,y);
      cells.push([[x,y,pixels.width,pixels.height],left,top,right,bottom]);
      x+=pixels.width;
    }
    y+=rowHeights[frame];
  }
  const shared={image,texture:{userData:{sourceURL:root}},frames:{...grid(width,height),columns},elevation};
  if(death)shared.frames.actions={death:{row:0,count:4,fps:7.5}};
  const held=cells.map((cell,i)=>Math.floor(i/columns)%2 ? cells[i-columns] : cell);
  return [{...shared,vintageCells:held},{...shared,vintageCells:cells}];
}

export function createOrbit(G,t,compareStride=true) {
  const elevation=document.createElement('select');
  const angles={
    auto:'Auto',level:t('Level','À niveau'),above:t('Above','Plongée')+' +45°',top:t('Top','Dessus')+' +90°',
    below:t('Below','Contre-plongée')+' −45°',bottom:t('Bottom','Dessous')+' −90°'
  };
  const direction=compareStride && /^[0-7]$/.test(params.get('dir'))?Number(params.get('dir')):null;
  const centre=new G.THREE.Vector3(),ray=new G.THREE.Vector3();
  let automatic='level',pitch=0;
  function chooseElevation(actor) {
    if(elevation.value!=='auto')return elevation.value;
    // The spectator orbits a standing player's eyes. Measure from the
    // crouched torso instead, including the actual collision-limited radius.
    const pos=actor.position,eye=G.camera.position;
    const dx=eye.x-pos.x,dz=eye.z-pos.z,rise=eye.y-pos.y-pivot;
    const radius=Math.hypot(dx,dz);
    pitch=Math.atan2(rise,radius);
    const angle=pitch*180/Math.PI;
    const magnitude=Math.abs(angle);
    if(magnitude<(automatic==='level'?35:30))automatic='level';
    else if(magnitude>=(pole(automatic)?62:69))automatic=angle<0?'bottom':'top';
    else automatic=angle<0?'below':'above';
    return automatic;
  }
  // Pavement blocks a normal orbit below a crouched player. Translate the
  // preview and render camera together so the skyline follows the requested
  // angle. The match actor and the spectator's saved pose never move.
  function stage(pos,angle) {
    const auto=elevation.value==='auto';
    const low=angle==='below'||angle==='bottom';
    if(auto ? pitch>=0 : angle==='level')return 0;
    const eye=G.camera.position;
    const dx=eye.x-pos.x,dz=eye.z-pos.z;
    const radius=Math.hypot(dx,dz);
    if(radius<1e-6)return 0;
    // Leave a tiny horizontal component so lookAt preserves the azimuth
    // at the two poles, including while the spectator drags past north.
    const tilt=auto ? pitch :
      (low?-1:1)*(pole(angle)?Math.PI/2-.0001:Math.PI/4);
    const fit=window.__spectator.state().pose.distance;
    // Start backing away as soon as the street constrains the orbit,
    // before the level drawing gives way to the first underside view.
    const focus=angle==='level'?.60:pivot;
    const lift=Math.max(0,.31-focus-fit*Math.sin(tilt));
    centre.set(pos.x,pos.y+focus+lift,pos.z);
    const k=Math.cos(tilt)/radius;
    ray.set(dx*k,Math.sin(tilt),dz*k);
    const hit=G.physics.raycast(centre,ray,fit);
    const safe=hit?Math.max(.1,hit.dist-.1):fit;
    eye.copy(centre).addScaledVector(ray,safe);
    if(safe<fit){
      const fov=G.camera.fov*Math.PI/360;
      G.camera.fov=Math.min(125,Math.atan(Math.tan(fov)*fit/safe)*360/Math.PI);
      G.camera.updateProjectionMatrix();
    }
    return lift;
  }
  function setCamera(view,initial=false) {
    const mode=elevation.value;
    automatic='level';
    // The negative angles are painting overrides. Stay above the ground
    // and keep the real map visible behind the study.
    // The elevated presets sit ~3.9 m from the pivot to keep the Kestrel
    // suppressor clear of the controls, even when pointed straight up.
    const pose=mode==='top'?{distance:3.9,orbitPitch:1.43,orbitYaw:0}:
      mode==='bottom'?{distance:3.9,orbitPitch:-1.45,orbitYaw:Math.PI}:
      mode==='above'?{distance:3.9,orbitPitch:.55,orbitYaw:2.36}:
      mode==='below'?{distance:3.9,orbitPitch:-1.2,orbitYaw:2.36}:
      {distance:3.35,orbitYaw:-2.4,orbitPitch:.21};
    if(initial && direction!=null)pose.orbitYaw=(direction-4)*Math.PI/4;
    view.setPose(pose);
  }
  return {elevation,angles,direction,chooseElevation,stage,setCamera,automaticView:()=>automatic};
}

export async function createVintageActors(G,options) {
  const group=await createMatch(G,options);
  if(options.localOnly)return group;
  const t=(en,fr)=>window.CZMapLanguage?.language==='fr'?fr:en;
  const bar=document.createElement('div');
  bar.id='operator-ab';
  bar.className='observing painted';
  bar.hidden=true;
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',t('Cold Front crouch walk','Marche accroupie de Cold Front'));
  document.body.append(bar);
  function button(name,text,click) {
    const el=document.createElement('button');
    el.dataset.ab=name;
    el.textContent=text;
    el.onclick=()=>{el.blur();click();};
    bar.append(el);
    return el;
  }
  const labels={a:'A  Original',b:'B  '+t('Whole body','Corps entier'),c:'C  '+t('Tailored','Ajusté'),d4:'D4'};
  let useCandidate=params.get('art')!==first;
  const base=button(first,labels[first],()=>swap(false));
  const candidate=compareStride ? button('d8','D8',()=>swap(true)) :
    button('d','D  '+t('Repaint','Repeint')+(detail?' 2×':''),()=>swap(true));
  function swap(value){
    useCandidate=value;
    base.setAttribute('aria-pressed',String(!value));
    candidate.setAttribute('aria-pressed',String(value));
  }
  swap(useCandidate);
  const status=document.createElement('small');
  const pending=t('Loading Cold Front…','Chargement de Cold Front…');
  status.textContent=pending;
  const cache=new Map();
  const {elevation,angles,direction,chooseElevation,stage,setCamera,automaticView}=createOrbit(G,t,compareStride);
  const study={
    items,item:items.includes(params.get('item'))?params.get('item'):items[0],stride:compareStride?1:2,
    elevation:compareStride?chooseElevation:null,stage:compareStride?stage:null,pivot,
    get fixedOrbit(){return compareStride && (direction!=null || !['level','auto'].includes(elevation.value))},
    get underside(){return elevation.value==='below'||elevation.value==='bottom'},
    async loadPair(old,key,item,angle){
      status.textContent=pending;
      if(key!=='cold_front-'+item || !items.includes(item))throw Error('Unknown painting '+key);
      if(first==='c' && !sheets.has(key))throw Error('Missing C sheet '+key);
      const id=item+'/'+angle;
      // Keep the most recently used bands handy for pitch changes without
      // retaining both full 2× weapon sets for the lifetime of the match.
      const pair=cache.get(id) || (compareStride?stridePair(item,angle):paintings(item))
        .catch(e=>{if(cache.get(id)===pair)cache.delete(id);throw e});
      cache.delete(id);
      cache.set(id,pair);
      if(cache.size>4)cache.delete(cache.keys().next().value);
      if(compareStride)return pair;
      return Promise.all([old.loadHeldActor(G.THREE,key),pair]);
    },
    onError(){
      status.textContent=compareStride?t('Missing frames · Try another angle or weapon','Images manquantes · Changer l’angle ou l’arme'):
        t('Missing frames · Choose another weapon','Images manquantes · Choisir une autre arme');
    }
  };
  const take=createTake(G,bar,first,()=>({group,useCandidate}),t,null,sheets,study);
  const clock=button('clock','',()=>take.toggleLoop());
  const step=button('step','+ 1',()=>take.step());
  step.title=t('Next painted key','Image peinte suivante');
  const controls=[base,candidate,clock,step];
  const tick=document.createElement('output');
  if(compareStride){
    bar.classList.add('stride');
    elevation.dataset.ab='elevation';
    elevation.setAttribute('aria-label',t('Viewing elevation','Angle de vue'));
    for(const [value,label] of Object.entries(angles))elevation.add(new Option(label,value));
    const mode=params.get('elevation');
    elevation.value=Object.hasOwn(angles,mode)?mode:detail?'auto':'level';
    elevation.onchange=()=>{
      elevation.blur();
      if(elevation.value!=='auto')setCamera(window.__spectator);
    };
    bar.insertBefore(elevation,clock);
    base.title=t('Four paintings, each held for two frames','Quatre dessins, chacun tenu deux images');
    candidate.title=t('Eight paintings per stride','Huit dessins par foulée');
    const half=button('half','½×',()=>{
      const slow=half.getAttribute('aria-pressed')!=='true';
      half.setAttribute('aria-pressed',String(slow));
      take.setRate(slow?.5:1);
    });
    half.setAttribute('aria-pressed','false');
    half.title=t('Half speed','Demi-vitesse');
    controls.push(half);
    tick.dataset.ab='frame';
    tick.setAttribute('aria-live','off');
    bar.append(tick);
  }
  const hint=document.createElement('span');
  hint.textContent=t('F7  Swap   ·   F8  Pause / play','F7  Alterner   ·   F8  Pause / lecture');
  bar.append(hint,status);
  const instructions=t('Cold Front  ·  Crouch walk  ·  Drag to orbit  ·  Scroll to zoom',
    'Cold Front  ·  Marche accroupie  ·  Glisser pour tourner  ·  Molette pour zoomer')+
    (compareStride&&detail?'  ·  2×':'');
  function shortcut(event) {
    if(bar.hidden || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('select,input'))return;
    if(!['F7','F8','Backquote'].includes(event.code))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!event.repeat && take.showing){
      if(event.code==='F8')take.toggleLoop();
      else swap(!useCandidate);
    }
  }
  window.addEventListener('keydown',shortcut,true);
  let animation,cold;
  function render(){
    animation=requestAnimationFrame(render);
    const view=window.__spectator;
    const playing=window.__ready && G.game.state==='playing' && G.spectator.neutral;
    bar.hidden=!playing;
    if(!playing){
      if(cold && G.matchQA.manual)G.matchQA.manual=false;
      return;
    }
    if(!G.matchQA.manual)G.matchQA.manual=true;
    if(!cold){
      view.step(370);
      cold=G.matchRounds.state.players.find(p=>p.alive && p.skin==='cold_front');
      if(!cold)throw Error('Cold Front is missing from the preview match');
      view.follow(cold.id);
      view.setPose({fov:53});
      setCamera(view,true);
      view.setHUD(false);
      take.reset('crouchWalk');
    }
    if(G.spectator.mode!=='third')view.setMode('third');
    if(G.spectator.target!==cold)view.follow(cold.id);
    take.frameTarget(view);
    view.draw();
    const playingLabel=take.paused?t('▶  Play','▶  Lecture'):'Ⅱ  Pause';
    if(clock.textContent!==playingLabel)clock.textContent=playingLabel;
    const guide=elevation.value==='auto'?angles[automaticView()]+'  ·  '+instructions:
      study.underside?t('Preview above ground','Aperçu au-dessus du sol')+'  ·  '+instructions:instructions;
    if(take.showing && status.textContent!==guide)status.textContent=guide;
    if(compareStride) {
      const frame=take.showing ? (useCandidate?'D8':'D4')+' · '+(take.frame+1)+'/8' : '…';
      if(tick.textContent!==frame)tick.textContent=frame;
    }
    if(base.disabled===take.showing)for(const control of controls)control.disabled=!take.showing;
  }
  animation=requestAnimationFrame(render);
  return {...group,
    update(...args){group.update(...args);take.draw();},
    dispose(){
      cancelAnimationFrame(animation);
      window.removeEventListener('keydown',shortcut,true);
      take.dispose();bar.remove();group.dispose();
    }
  };
}
