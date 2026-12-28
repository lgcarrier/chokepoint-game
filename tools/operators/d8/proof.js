const $=id=>document.getElementById(id);
const operator=$('operator'),equipment=$('equipment'),filter=$('filter');
const query=new URLSearchParams(location.search);
const names={gi_7:'GI-7',sonder_9:'Sonder-9',c_squadron:'C-Squadron',navtac:'NAVTAC',
  jackal_crew:'Jackal Crew',red_cell:'Red Cell',free_rifles:'Free Rifles',cold_front:'Cold Front'};
const title=s=>s.replaceAll('_',' ').replace(/[A-Z]/g,c=>' '+c.toLowerCase()).replace(/^./,c=>c.toUpperCase());
let catalog,version=0;
function label(item){
  if(item.startsWith('ballistic_shield'))return 'Shield + '+label(item.slice('ballistic_shield_'.length)||'kron_p28');
  if(item.endsWith('_suppressed'))return label(item.replace(/_suppressed$/,''))+' · Suppressed';
  return catalog.guns[item]?.name||(item==='c4'?'C4':title(item));
}
function add(parent,tag,name,text){
  const child=document.createElement(tag);
  child.className=name;
  if(text)child.textContent=text;
  parent.append(child);
  return child;
}
function applyFilter(){
  const term=filter.value.trim().toLowerCase();
  for(const row of $('clips').children)row.hidden=!row.dataset.name.includes(term);
}
async function draw(){
  const run=++version;
  const skin=operator.value,item=equipment.value;
  const row=catalog.items.find(r=>r.skin===skin&&r.item===item);
  const selections=new URLSearchParams({skin,item});
  history.replaceState(null,'','?'+selections);
  $('back').href='/?'+selections;
  $('clips').replaceChildren();
  $('summary').textContent='Loading '+names[skin]+'…';
  const atlas=new Image();
  atlas.src='/proof/'+skin+'/'+item+'.webp';
  try{await atlas.decode();}catch{
    if(version===run)$('summary').textContent='Motion sheet unavailable. Run npm run operators:d8:proof to build it.';
    return;
  }
  if(run!==version)return;
  const entries=Object.entries(row.actions);
  const total=entries.reduce((sum,[,action])=>sum+action.count,0);
  $('summary').textContent=names[skin]+'  /  '+label(item)+'  ·  '+entries.length+' clips, '+total+' frames';
  const ready=new Set(row.ready);
  for(const [clip,{row:start,count,fps,strideCount}] of entries){
    const article=add($('clips'),'article','');
    const meta=add(article,'div','meta');
    article.dataset.name=(clip+' '+title(clip)).toLowerCase();
    add(meta,'h3','',title(clip));
    const steps=strideCount||count;
    add(meta,'small','',(strideCount?count/steps+' × '+steps:count+' frames')+' · '+Number(fps.toFixed(1))+' fps');
    const sequence=add(article,'div','sequence');
    let strip;
    for(let i=0;i<count;i++){
      if(i%steps===0)strip=add(sequence,'div','strip');
      const cell=add(strip,'a','');
      const tick=i+1;
      cell.href='/?'+new URLSearchParams({skin,item,clip,tick,dir:1,elevation:'level'});
      cell.title=title(clip)+' · '+tick+' of '+count;
      cell.setAttribute('aria-label',cell.title);
      if(ready.has(clip+'/level/1/'+tick))cell.dataset.paint='';
      const canvas=add(cell,'canvas','');
      canvas.width=192;canvas.height=128;
      const index=start+i;
      canvas.getContext('2d').drawImage(atlas,index%16*192,Math.floor(index/16)*128,192,128,0,0,192,128);
      add(cell,'span','tick',String(tick).padStart(2,'0'));
    }
  }
  applyFilter();
}
try{
  catalog=await (await fetch('/catalog.json')).json();
  for(const [el,choices,key,format] of [[operator,catalog.skins,'skin',s=>names[s]],[equipment,catalog.variants,'item',label]]){
    for(const choice of choices)el.add(new Option(format(choice),choice));
    if(choices.includes(query.get(key)))el.value=query.get(key);
    el.onchange=draw;
  }
  filter.oninput=applyFilter;
  await draw();
}catch(error){$('summary').textContent='Unable to load the pose catalog.';console.error(error)}
