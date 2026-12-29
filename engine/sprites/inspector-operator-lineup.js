import {loadOperator} from './inspector-operator-render.js';
import {bindHitboxes, overlayHitboxes} from './inspector-operator-hitboxes.js';
const $=id=>document.getElementById(id);

// Keep only the chosen level clip in the lineup. Retaining eight complete
// loadouts, including movement supplements, can otherwise exceed 700 MiB.
function snapshot(model,action) {
  const {actions,fallback}=model;
  const target=document.createElement('canvas');
  const ctx=target.getContext('2d',{willReadFrequently:true});
  const frames=Array.from({length:actions[action].count},(_,frame)=>
    Array.from({length:8},(_,direction)=>{
      const {x,y,width,height,layer}=model.render(action,frame,direction,{target});
      return {x,y,width,height,layer,pixels:ctx.getImageData(x,y,width,height)};
    }));
  const {width,height}=target;
  model.close();
  return {actions,fallback,render(_,frame,direction,{target:canvas}){
    const image=frames[frame][direction];
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const context=canvas.getContext('2d');
    context.clearRect(0,0,width,height);
    context.putImageData(image.pixels,image.x,image.y);
    return image;
  }};
}

// One clock drives all eight operators. Unavailable frames stay visibly empty
// instead of changing the phase or showing a fallback from another clip.
export function createLineup({roster, log, characterName, directions, choose, syncLink}) {
  const dialog=$('lineup'), grid=$('comparison'), toggle=$('line-toggle');
  const owned=new Set();
  let token=0,timer,redraw;
  const showHitboxes=bindHitboxes($('line-hitboxes'),$('line-hit-legend'),()=>redraw?.());
  function pause() {
    clearInterval(timer);
    timer=null;
    toggle.setAttribute('aria-label','Play lineup');
    toggle.querySelector('use').setAttribute('href','#play');
  }
  function close() {
    token++;
    pause();
    for (const model of owned) model.close();
    owned.clear();
    redraw=null;
    grid.replaceChildren();
    dialog.onkeydown=toggle.onclick=$('line-direction').onchange=$('line-prev').onclick=$('line-next').onclick=null;
    syncLink();
  }
  dialog.addEventListener('close',close);
  document.addEventListener('visibilitychange',()=>{
    if (dialog.open && document.hidden && timer) toggle.click();
  });
  return async function show(original,active,title,gameScale,crisp,autoplay=false) {
    const id=++token;
    toggle.disabled=true;
    const actors=[...roster.OPS,...roster.MRC];
    const cell={...original}, action=active.actions[cell.action];
    showHitboxes(!$('hitboxes').hidden,!$('hit-legend').hidden);
    const options=action.directions || directions.map((_,i)=>i);
    $('line-direction').replaceChildren(...options.map(i=>new Option(directions[i]+' · '+i*45+'°',i)));
    $('line-direction').value=cell.direction;
    $('line-prev').disabled=$('line-next').disabled=action.count<=1;
    $('compare-name').textContent=title;
    grid.dataset.bg=$('stage').dataset.bg;
    grid.classList.toggle('crisp',crisp);
    grid.replaceChildren();
    grid.setAttribute('aria-busy','true');
    const entries=actors.map(operator=>{
      const button=document.createElement('button');
      button.setAttribute('aria-current',String(operator===cell.operator));
      const name=document.createElement('div'), status=document.createElement('i'), text=document.createElement('p');
      name.className='caption'; name.textContent=characterName(operator);
      text.textContent='Loading…';
      button.append(name,status,text);
      button.disabled=true;
      button.onclick=()=>{
        pause();
        dialog.close();
        choose({...cell,operator});
      };
      grid.append(button);
      return {operator,button,name,text,status};
    });
    let side=active.poleSize(cell.action);
    function render(entry) {
      const {model,operator,button,name,text,status}=entry;
      if (!model) return;
      const pose=model.actions[cell.action];
      const review=log.get({...cell,operator});
      status.className='dot'+(review===1?' pass':review?' flag':'');
      button.disabled=!pose || pose.count<cell.frame || !!(pose.directions && !pose.directions.includes(cell.direction));
      text.hidden=!button.disabled;
      if (button.disabled) {
        entry.canvas?.remove();
        text.textContent='No matching frame';
        return;
      }
      entry.canvas??=document.createElement('canvas');
      const target=entry.canvas;
      const result=model.render(cell.action,cell.frame-1,cell.direction,{gameScale,side,target});
      if (!$('line-hit-legend').hidden && !model.fallback) overlayHitboxes(target,cell);
      if (!target.isConnected) button.append(target);
      name.textContent=characterName(operator)+(model.fallback?' · Prop':'');
      button.title=result.layer+' · '+result.width+' × '+result.height+' px';
    }
    function link() {
      const url=new URL(location.href);
      url.searchParams.set('lineup','1');
      url.searchParams.set('direction',cell.direction);
      url.searchParams.set('frame',cell.frame);
      if (timer) url.searchParams.set('play','1');
      else url.searchParams.delete('play');
      history.replaceState(null,'',url);
    }
    function update() {
      $('line-frame').textContent=cell.frame+' / '+action.count;
      entries.forEach(render);
    }
    function advance(step) {
      cell.frame=(cell.frame-1+step+action.count)%action.count+1;
      update();
    }
    function step(by) {
      autoplay=false;
      pause();
      advance(by);
      link();
    }
    toggle.onclick=()=>{
      if (timer) pause();
      else {
        timer=setInterval(()=>advance(1),1000/(action.fps*Number($('speed').value)));
        toggle.setAttribute('aria-label','Pause lineup');
        toggle.querySelector('use').setAttribute('href','#pause');
      }
      link();
    };
    $('line-prev').onclick=()=>step(-1);
    $('line-next').onclick=()=>step(1);
    $('line-direction').onchange=e=>{cell.direction=Number(e.target.value);update();link();};
    dialog.onkeydown=e=>{
      if (e.ctrlKey||e.altKey||e.metaKey||e.target.closest('select')) return;
      const command={' ':toggle,ArrowLeft:$('line-prev'),ArrowRight:$('line-next')}[e.key];
      if (!command) return;
      e.preventDefault();
      if (!e.repeat || e.key!==' ') command.click();
    };
    redraw=update;
    dialog.showModal();
    update();
    link();
    const current=entries.find(entry=>entry.operator===cell.operator);
    current.model=active;
    render(current);
    const pending=entries.filter(entry=>entry!==current);
    async function load() {
      while(id===token && pending.length) {
        const entry=pending.shift();
        try {
          const model=await loadOperator(entry.operator,cell.item,cell.elevation);
          if (id!==token) return model.close();
          await model.prepare(cell.action);
          if (id!==token) return model.close();
          const size=model.poleSize(cell.action);
          if (roster.artRevision==='whole-v2' && cell.elevation==='level' && model.actions[cell.action]) {
            entry.model=snapshot(model,cell.action);
          } else {
            owned.add(model);
            entry.model=model;
          }
          if (size>side) {side=size;entries.forEach(render);}
          else render(entry);
        } catch(error) {entry.text.hidden=false;entry.text.textContent=error.message;}
      }
    }
    await Promise.all([load(),load()]);
    if (id===token) {
      grid.setAttribute('aria-busy','false');
      toggle.disabled=action.count<=1;
      if (autoplay&&!document.hidden) toggle.click();
    }
  };
}
