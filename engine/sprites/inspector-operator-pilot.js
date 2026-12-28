const $=id=>document.getElementById(id);
const items=['moretti_twin_40','kestrel_m4_suppressed'];
// The archived comparison sampled every other key of the original 10 fps gait.
const frames=[1,3,5,7], fps=5;
const operator='cold_front', action='crouchWalk';
const cellWidth=item=>item==='kestrel_m4_suppressed'?320:288;

async function snapshot(folder,item,direction,frame) {
  const image=new Image();
  image.src='/operator-pilot/'+folder+item+'/'+direction+'-'+frame+'.png';
  await image.decode();
  if (image.width!==cellWidth(item) || image.height!==256) throw Error('Unexpected canvas size for frame '+frame);
  return image;
}

// Fit the whole sequence together. Keep every pixel in the source canvases,
// but ignore shared transparent margins when sizing the stage and filmstrip.
function framing(pairs) {
  const mask=document.createElement('canvas');
  mask.width=pairs[0].original.width;
  mask.height=pairs[0].original.height;
  const ctx=mask.getContext('2d');
  for (const {original,pilot} of pairs) {
    ctx.drawImage(original,0,0);
    ctx.drawImage(pilot,0,0);
  }
  const {width,height}=mask;
  const rgba=ctx.getImageData(0,0,width,height).data;
  let left=width, right=0;
  for (let i=3;i<rgba.length;i+=4) if (rgba[i]) {
    const x=(i>>2)%width;
    left=Math.min(left,x);
    right=Math.max(right,x+1);
  }
  return {left:left-12,span:right-left+24,offset:(width-left-right)/2};
}

// A local, read-only comparison. Keep the inspector selection and review log
// independent so a keyframe can never overwrite a review of a game sprite.
export function createPilot({directions,itemName,icon,paint,syncLink}) {
  const dialog=$('pilot'), stage=$('pilot-stage'), status=$('pilot-status');
  const weapon=$('pilot-item'), angle=$('pilot-direction'), toggle=$('pilot-toggle');
  const zoom=$('pilot-zoom'), crisp=$('pilot-crisp'), speed=$('pilot-speed');
  let pairs=[], index=0, request=0, timer, panX=0, panY=0, drag, fit;
  weapon.replaceChildren(...items.map(id=>new Option(itemName(id),id)));
  angle.replaceChildren(...directions.slice(0,3).map((name,i)=>new Option(name+' · '+i*45+'°',i)));

  const keys=frames.map((frame,i)=>{
    const button=document.createElement('button'), thumb=document.createElement('canvas');
    button.dataset.frame=frame;
    button.setAttribute('aria-label','Key '+(i+1)+' · Frame '+frame);
    thumb.height=182;
    const label=document.createElement('span');
    label.textContent='Frame '+frame;
    button.append(thumb,label);
    button.onclick=()=>{pause();show(i);};
    $('pilot-phases').append(button);
    return button;
  });
  function link() {
    if (!dialog.open || timer) return;
    const url=new URL(location.pathname,location.origin);
    url.search=new URLSearchParams({operator,item:weapon.value,action,frame:frames[index],direction:angle.value,pilot:1});
    if (stage.classList.contains('crisp')) url.searchParams.set('crisp','1');
    if (location.href!==url.href) history.replaceState(null,'',url);
  }
  function show(i) {
    if (!pairs.length) return;
    index=(i+frames.length)%frames.length;
    const {original,pilot}=pairs[index];
    paint($('pilot-original'),original);
    paint($('pilot-new'),pilot);
    keys.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===index)));
    $('pilot-key').textContent='Key '+(index+1)+' / '+frames.length;
    link();
  }
  function pause() {
    if (!timer) return;
    clearInterval(timer);
    timer=null;
    toggle.querySelector('use').setAttribute('href','#play');
    toggle.setAttribute('aria-label','Play');
    link();
  }
  function play() {
    if (!pairs.length) return;
    if (timer) return pause();
    timer=setInterval(()=>show(index+1),1000/(fps*Number(speed.value)));
    toggle.querySelector('use').setAttribute('href','#pause');
    toggle.setAttribute('aria-label','Pause');
  }
  function layout() {
    if (!dialog.open || !pairs.length) return;
    const pane=stage.firstElementChild, w=pane.clientWidth, h=pane.clientHeight;
    // Centre the crouched body, with identical foot origins and magnification.
    const width=cellWidth(weapon.value);
    const scale=Number(zoom.value)||Math.min(w/fit.span,Math.max(1,h-52)/182);
    const limit=(v,n)=>Math.min(n,Math.max(-n,v));
    panX=limit(panX,fit.span*scale/2);
    panY=limit(panY,91*scale);
    stage.style.setProperty('--sprite-width',Math.round(width*scale)+'px');
    stage.style.setProperty('--pan-x',Math.round(panX+fit.offset*scale)+'px');
    stage.style.setProperty('--pan-y',Math.round(panY+12-160*scale)+'px');
    stage.style.setProperty('--ground',Math.round(panY+12+(236-160)*scale)+'px');
  }
  function center() {panX=panY=0;layout();}
  async function load() {
    pause();
    const id=++request, item=weapon.value, direction=Number(angle.value);
    $('pilot-plus').href='http://127.0.0.1:8774/?'+new URLSearchParams({item,dir:direction});
    const reference=$('pilot-reference');
    const gun=item.replace(/_suppressed$/,'');
    reference.firstElementChild.replaceChildren(icon(item));
    reference.href='inspector.html?'+new URLSearchParams({operator,item:gun,
      action:gun===item?'idle':'idleSuppressed',frame:1});
    reference.setAttribute('aria-label',itemName(item)+' first-person reference (new tab)');
    pairs=[];
    dialog.setAttribute('aria-busy','true');
    status.hidden=false;
    status.textContent='Loading comparison…';
    $('pilot-key').textContent='';
    for (const button of [...keys,toggle,$('pilot-prev'),$('pilot-next')]) button.disabled=true;
    link();
    try {
      const images=await Promise.all(frames.map(async frame=>{
        const [original,pilot]=await Promise.all([
          snapshot('original/',item,direction,frame), snapshot('',item,direction,frame)
        ]);
        return {original,pilot};
      }));
      if (request!==id) return;
      pairs=images;
      fit=framing(pairs);
      pairs.forEach(({original,pilot},i)=>{
        const thumb=keys[i].querySelector('canvas');
        thumb.width=fit.span*2;
        const ctx=thumb.getContext('2d');
        ctx.drawImage(original,-fit.left,-74);
        ctx.drawImage(pilot,fit.span-fit.left,-74);
      });
      show(index);
      center();
      status.hidden=true;
      for (const button of [...keys,toggle,$('pilot-prev'),$('pilot-next')]) button.disabled=false;
    } catch (error) {
      if (request!==id) return;
      status.textContent='Could not load the comparison. '+error.message;
    } finally {
      if (request===id) dialog.setAttribute('aria-busy','false');
    }
  }
  function setCrisp(on) {
    crisp.setAttribute('aria-pressed',String(on));
    stage.classList.toggle('crisp',on);
    link();
  }
  weapon.onchange=angle.onchange=load;
  zoom.onchange=center;
  speed.onchange=()=>{if(timer){pause();play();}};
  $('pilot-prev').onclick=()=>{pause();show(index-1);};
  $('pilot-next').onclick=()=>{pause();show(index+1);};
  toggle.onclick=play;
  crisp.onclick=()=>setCrisp(!stage.classList.contains('crisp'));
  $('pilot-copy').onclick=async()=>{
    pause();
    try {
      await navigator.clipboard.writeText(location.href);
      const icon=$('pilot-copy').querySelector('use');
      icon.setAttribute('href','#tick');
      setTimeout(()=>icon.setAttribute('href','#link'),1600);
    } catch {prompt('Copy comparison link',location.href);}
  };
  stage.onpointerdown=e=>{
    stage.setPointerCapture(e.pointerId);
    drag={x:e.clientX-panX,y:e.clientY-panY};
  };
  stage.onlostpointercapture=()=>drag=null;
  stage.onpointermove=e=>{
    if (drag) {panX=e.clientX-drag.x;panY=e.clientY-drag.y;layout();}
  };
  stage.ondblclick=center;
  new ResizeObserver(layout).observe(stage);
  dialog.onkeydown=e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('select')) return;
    const key=e.key.toLowerCase();
    if (/^[1-3]$/.test(key)) {angle.value=Number(key)-1;load();return;}
    const commands={' ':toggle,arrowleft:$('pilot-prev'),arrowright:$('pilot-next'),p:crisp};
    if (!Object.hasOwn(commands,key)) return;
    e.preventDefault();
    if (!e.repeat || key.startsWith('arrow')) commands[key].click();
  };
  dialog.onclose=()=>{
    ++request;
    pause();
    pairs=[];
    syncLink();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  return (state,pixels)=>{
    weapon.value=items.includes(state.item)?state.item:items[0];
    angle.value=state.direction<3?state.direction:0;
    index=state.action===action?Math.max(0,frames.indexOf(state.frame)):0;
    dialog.dataset.bg=$('stage').dataset.bg;
    setCrisp(pixels);
    dialog.showModal();
    center();
    load();
  };
}
