import {loadOperator} from './inspector-operator-render.js';
const $=id=>document.getElementById(id);

// A lineup is a snapshot. Unavailable frames stay visibly empty instead of
// changing the phase or showing an unrelated fallback from another clip.
export function createLineup({roster, log, characterName, directions, choose, syncLink}) {
  const dialog=$('lineup'), grid=$('comparison');
  let token=0;
  function close() {
    token++;
    grid.replaceChildren();
    $('line-direction').onchange=$('line-prev').onclick=$('line-next').onclick=null;
    syncLink();
  }
  dialog.addEventListener('close',close);
  return async function show(original,active,title,gameScale,crisp) {
    const id=++token;
    const actors=[...roster.OPS,...roster.MRC];
    const cell={...original}, action=active.actions[cell.action];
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
        dialog.close();
        choose({...cell,operator});
      };
      grid.append(button);
      return {operator,button,name,text,status};
    });
    function render(entry) {
      const {model,operator,button,name,text,status}=entry;
      if (!model) return;
      const pose=model.actions[cell.action];
      const review=log.get({...cell,operator});
      status.className='dot'+(review===1?' pass':review?' flag':'');
      button.querySelector('canvas')?.remove();
      button.disabled=!pose || pose.count<cell.frame || !!(pose.directions && !pose.directions.includes(cell.direction));
      text.hidden=!button.disabled;
      if (button.disabled) { text.textContent='No matching frame';return; }
      const result=model.render(cell.action,cell.frame-1,cell.direction,{gameScale});
      button.append(result.canvas);
      name.textContent=characterName(operator)+(model.fallback?' · Prop':'');
      button.title=result.layer+' · '+result.width+' × '+result.height+' px';
    }
    function update() {
      $('line-frame').textContent=cell.frame+' / '+action.count;
      const url=new URL(location.href);
      url.searchParams.set('lineup','1');
      url.searchParams.set('direction',cell.direction);
      url.searchParams.set('frame',cell.frame);
      history.replaceState(null,'',url);
      entries.forEach(render);
    }
    $('line-prev').onclick=()=>{cell.frame=cell.frame>1?cell.frame-1:action.count;update();};
    $('line-next').onclick=()=>{cell.frame=cell.frame%action.count+1;update();};
    $('line-direction').onchange=e=>{cell.direction=Number(e.target.value);update();};
    dialog.showModal();
    update();
    await Promise.all(entries.map(async entry=>{
      try {
        const model=entry.operator===cell.operator?active:await loadOperator(entry.operator,cell.item);
        if(id!==token)return;
        entry.model=model;
        render(entry);
      } catch(error) {entry.text.hidden=false;entry.text.textContent=error.message;}
    }));
    if (id===token) grid.setAttribute('aria-busy','false');
  };
}
