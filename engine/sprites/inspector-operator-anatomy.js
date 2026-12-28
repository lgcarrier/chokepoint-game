// Local paired trial. Both versions use the game tile decoder and one clock.
// No trial selections are written to the installed artwork's review log.
import * as THREE from '../../vendor/three/three.module.min.js';

const control=name=>document.getElementById('anatomy-'+name);
const skins=['cold_front','gi_7'];
const initialFrame=(frame,count)=>Math.min(count,Math.max(1,frame));
const movingReaction=/^(walk|run|crouchWalk|jump|crouchJump)(Hit|Reload)$/;
const studies={
  anatomy:{title:'Anatomy & posture',sheets:['cpp','cppp'],labels:['C++','C+++']},
  motion:{title:'Animation',sheets:['cppp','cpppp'],labels:['C+++','C++++']}
};

export function createAnatomy({characterName,choices,directions,itemName,actionName,syncLink}){
  const dialog=document.getElementById('anatomy');
  const skin=control('operator'),gear=control('item'),action=control('action');
  const angle=control('direction'),view=control('elevation'),stage=control('stage');
  const toggle=control('toggle'),zoom=control('zoom'),speed=control('speed'),crisp=control('crisp');
  const game=control('game'),scrub=control('scrub'),status=control('status');
  const transport=[toggle,control('next'),control('prev'),scrub];
  const switches=control('studies').querySelectorAll('[data-study]');
  const panes=[control('cpp'),control('cppp')];
  let mode,available,versions,pair,clip,fit,index=0,request=0,timer,drag,x=0,y=0;
  angle.replaceChildren(...directions.map((name,i)=>new Option(name+' · '+45*i+'°',i)));

  function link(){
    if(!dialog.open || !pair)return;
    const frame=index+1,operator=skin.value,item=gear.value,direction=angle.value,elevation=view.value;
    game.href='http://127.0.0.1:8774/?'+new URLSearchParams({[mode]:1,operator,item,dir:direction,elevation,clip:action.value,frame});
    if(timer)return;
    const query=new URLSearchParams({[mode]:1,operator,item,action:action.value,frame,direction,elevation});
    if(stage.classList.contains('crisp'))query.set('crisp','1');
    if(location.search!=='?'+query)history.replaceState(null,'','?'+query);
  }
  function layout(){
    if(!dialog.open || !fit)return;
    const {width,height}=stage.firstElementChild.getBoundingClientRect();
    const scale=Number(zoom.value)||Math.min((width-16)/fit.width,(height-48)/fit.height);
    const clamp=(v,b)=>Math.max(-b,Math.min(v,b));
    x=clamp(x,fit.width*scale/2);y=clamp(y,fit.height*scale/2);
    stage.style.setProperty('--sprite-width',Math.round(fit.side*scale)+'px');
    stage.style.setProperty('--pan-x',Math.round(x+fit.offset*scale)+'px');
    stage.style.setProperty('--pan-y',Math.round(y+14-fit.center*scale)+'px');
    stage.style.setProperty('--ground',Math.round(y+14+(fit.foot-fit.center)*scale)+'px');
  }
  function center(){x=y=0;layout()}

  // Use one bounding box for the whole action across BOTH rigs. Never scale
  // to an individual frame or recentre one character relative to the other.
  function framePair(){
    const pole=view.value!=='level',dir=Number(angle.value);
    const delta=dir*Math.PI/4;
    const rot=pole?(view.value==='top'?delta-Math.PI:-delta):0;
    const cos=Math.cos(rot),sin=Math.sin(rot);
    const {cellWidth,cellHeight,footY}=pair[0].atlas.frames;
    const side=pole?Math.ceil(Math.hypot(cellWidth,cellHeight))*2:cellWidth*2;
    const height=pole?side:cellHeight*2;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const actor of pair){
      const {atlas,assets,canvas}=actor;
      canvas.width=side;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.translate(side/2,height/2);
      ctx.rotate(rot);
      ctx.translate(-cellWidth,-cellHeight);
      actor.cells=Array.from({length:clip.count},(_,i)=>{
        const cell=assets.actorCell(atlas,clip.row+i,pole?0:dir);
        for(const u of [2*cell[1]-cellWidth,2*cell[3]-cellWidth]){
          for(const v of [2*cell[2]-cellHeight,2*cell[4]-cellHeight]){
            const px=u*cos-v*sin,py=height/2+u*sin+v*cos;
            left=Math.min(left,px);right=Math.max(right,px);
            top=Math.min(top,py);bottom=Math.max(bottom,py);
          }
        }
        return cell;
      });
    }
    fit={side,width:right-left+14,height:bottom-top+14,offset:-(left+right)/2,
      center:(top+bottom)/2,foot:cellHeight*2*footY};
    stage.classList.toggle('pole',pole);
    center();
  }
  function show(i){
    if(!pair)return;
    index=(i+clip.count)%clip.count;
    for(const {atlas,surface,canvas,cells} of pair){
      const [rect,left,top,,,layers]=cells[index];
      surface.draw(atlas,rect,layers);
      const ctx=canvas.getContext('2d');
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.restore();
      ctx.drawImage(surface.canvas,0,0,rect[2],rect[3],2*left,2*top,rect[2],rect[3]);
    }
    scrub.value=index+1;
    control('frame').value=(index+1)+' / '+clip.count;
    link();
  }
  function pause(){
    clearInterval(timer);timer=null;
    toggle.setAttribute('aria-label','Play');
    toggle.querySelector('use').setAttribute('href','#play');
    link();
  }
  function play(){
    if(!pair||clip.count===1)return;
    if(timer)return pause();
    timer=setInterval(()=>show(index+1),1000/(clip.fps*Number(speed.value)));
    toggle.setAttribute('aria-label','Pause');
    toggle.querySelector('use').setAttribute('href','#pause');
  }
  function loading(){
    pause();
    pair=fit=null;
    dialog.setAttribute('aria-busy','true');
    status.hidden=false;
    status.textContent='Loading comparison…';
    game.removeAttribute('href');
    control('frame').value='';
    for(const button of transport)button.disabled=true;
    action.disabled=true;
    return ++request;
  }
  function fail(id,error){
    if(id!==request)return;
    pair=fit=null;
    status.hidden=false;
    status.textContent='Comparison unavailable. '+error.message;
    dialog.setAttribute('aria-busy','false');
  }
  async function load(name=action.value,frame=index+1,resume=!!timer){
    const id=loading(),item=gear.value,level=view.value==='level';
    const key=skin.value+'-'+item+(level?'':'.'+view.value);
    try{
      const actors=await Promise.all(versions.map(async version=>({
        ...version,atlas:await version.assets.loadHeldActor(THREE,key)
      })));
      if(id!==request)return;
      const actions=actors[0].atlas.frames.actions;
      const names=Object.keys(actions).filter(key=>actors[1].atlas.frames.actions[key]);
      if(!names.includes(name)){name='idle';frame=1}
      const a=actions[name],b=actors[1].atlas.frames.actions[name];
      if(!a||!b||a.row!==b.row||a.count!==b.count||a.fps!==b.fps)throw Error('Mismatched clips.');
      if(level&&movingReaction.test(name)){
        await Promise.all(actors.map(actor=>actor.motion(actor.atlas)));
        if(id!==request)return;
      }
      action.replaceChildren(...names.map(key=>new Option(actionName(key),key)));
      action.value=name;
      clip=a;pair=actors;
      framePair();
      scrub.max=clip.count;
      show(initialFrame(frame,clip.count)-1);
      for(const button of transport)button.disabled=clip.count===1;
      action.disabled=false;
      status.hidden=true;
      dialog.setAttribute('aria-busy','false');
      if(resume)play();
    }catch(error){fail(id,error)}
  }
  function items(id){
    const ids=choices(skin.value).filter(item=>available.has(skin.value+'-'+item));
    gear.replaceChildren(...ids.map(item=>new Option(itemName(item),item)));
    if(ids.includes(id))gear.value=id;
    else if(ids.includes('unarmed'))gear.value='unarmed';
  }
  function pixels(on){
    stage.classList.toggle('crisp',on);
    crisp.setAttribute('aria-pressed',String(on));
    link();
  }
  skin.onchange=()=>{items(gear.value);load()};
  gear.onchange=view.onchange=()=>load();
  action.onchange=()=>load(action.value,1);
  angle.onchange=()=>{if(pair){framePair();show(index)}};
  control('prev').onclick=()=>{pause();show(index-1)};
  control('next').onclick=()=>{pause();show(index+1)};
  toggle.onclick=play;
  scrub.oninput=()=>{pause();show(Number(scrub.value)-1)};
  speed.onchange=()=>{if(timer){pause();play()}};
  crisp.onclick=()=>pixels(!stage.classList.contains('crisp'));
  zoom.onchange=center;
  control('copy').onclick=async()=>{
    pause();
    if(!pair)return;
    try{
      await navigator.clipboard.writeText(location.href);
      const glyph=control('copy').querySelector('use');
      glyph.setAttribute('href','#tick');
      setTimeout(()=>glyph.setAttribute('href','#link'),1400);
    }catch{prompt('Copy comparison link',location.href)}
  };
  stage.onpointerdown=e=>{
    stage.setPointerCapture(e.pointerId);
    drag={x:e.clientX-x,y:e.clientY-y};
  };
  stage.onpointermove=e=>{if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;layout()}};
  stage.onlostpointercapture=()=>drag=null;
  stage.ondblclick=center;
  new ResizeObserver(layout).observe(stage);
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input'))return;
    if(/^[1-8]$/.test(e.key)){angle.value=Number(e.key)-1;angle.onchange();return}
    const keys={' ':toggle,ArrowLeft:control('prev'),ArrowRight:control('next'),p:crisp};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    if(!e.repeat||e.key.startsWith('Arrow'))keys[e.key].click();
  };
  dialog.onclose=()=>{
    ++request;pause();pair=fit=null;
    syncLink();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  async function open(state,sharp,elevation,study='anatomy',autoplay=false){
    dialog.dataset.bg=document.getElementById('stage').dataset.bg;
    if(!dialog.open)dialog.showModal();
    const id=loading();
    mode=study;
    const {title,sheets,labels}=studies[mode];
    control('title').textContent=title;
    for(const button of switches)button.setAttribute('aria-pressed',String(button.dataset.study===mode));
    panes.forEach((canvas,i)=>{
      canvas.dataset.version=sheets[i];
      const description=i?title:'Reference';
      canvas.setAttribute('aria-label',labels[i]+' '+description+' sprite');
      const caption=canvas.nextElementSibling;
      caption.firstChild.textContent=labels[i]+' ';
      caption.querySelector('span').textContent=description;
    });
    skin.disabled=gear.disabled=view.disabled=true;
    try{
      const response=await fetch('/__'+mode+'/available.json',{cache:'no-store'});
      if(!response.ok)throw Error('Start npm run compare:operators:plus on port 8774.');
      const keys=new Set(await response.json());
      if(id!==request)return;
      const ready=skins.filter(s=>choices(s).some(item=>keys.has(s+'-'+item)));
      if(!ready.length)throw Error('Bake matching '+labels.join(' and ')+' sheets and reload.');
      const modules=await Promise.all(sheets.map(sheet=>import('./inspector-operator-plus-assets.js?'+sheet)));
      if(id!==request)return;
      versions=modules.map(({VintageAssets:assets,motion},i)=>({assets,motion,
        canvas:panes[i],surface:assets.createActorSurface(THREE)}));
      available=keys;
      skin.replaceChildren(...ready.map(s=>new Option(characterName(s),s)));
      if(ready.includes(state.operator))skin.value=state.operator;
      items(state.item);
      angle.value=state.direction;
      view.value=['top','bottom'].includes(elevation)?elevation:'level';
      skin.disabled=gear.disabled=view.disabled=false;
      pixels(sharp);
      await load(state.action,state.frame,autoplay);
    }catch(error){fail(id,error)}
  }
  for(const button of switches)button.onclick=()=>{
    if(mode===button.dataset.study&&pair)return;
    const state={operator:skin.value,item:gear.value,action:action.value||'walk',frame:index+1,direction:angle.value||0};
    open(state,stage.classList.contains('crisp'),view.value,button.dataset.study,!!timer);
  };
  return open;
}
