// One native match. Only the explicit side-by-side studies load both versions.
import {createVintageActors as matchActors} from './actors.js?whole';
import * as plus from './inspector-operator-plus-assets.js';
import {createTake} from './inspector-operator-take.js';
import {createOrbit,stridePair} from './inspector-operator-painted.js';
import {CP_WEAPON_DATA} from '../combat/arsenal.js';

const params=new URLSearchParams(location.search);
const t=(en,fr)=>window.CZMapLanguage?.language==='fr'?fr:en;
const motion=params.get('motion')==='1';
const split=motion||params.get('anatomy')==='1',boots=!split&&params.get('boots')==='1';
const versions=motion?['cppp','cpppp']:['cpp','cppp'];
const names={cpp:'C++',cppp:'C+++',cpppp:'C++++'};
const titles=split?{both:t('Compare','Comparer'),...Object.fromEntries(versions.map(v=>[v,names[v]]))}:
  boots?{plus:'C+',cpp:'C++'}:{c:'C',plus:'C+',cpp:'C++',d8:'D8'};
const reference=['moretti_twin_40','kestrel_m4_suppressed'];
const clips=JSON.parse(document.getElementById('operator-plus').textContent);
const sheets=version=>new Set(document.querySelector('meta[name="operator-'+version+'"]').content.split(' '));
const cSheets=sheets('c'),cppSheets=split?null:sheets('cpp');
const pairedSheets=split&&versions.map(sheets);
const outfits={cold_front:'Cold Front',gi_7:'GI-7'};
const present=(skin,item)=>pairedSheets.every(keys=>keys.has(skin+'-'+item));
const words=name=>name.replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,x=>x.toUpperCase());
function nameOf(item) {
  if(item.startsWith('ballistic_shield_'))return t('Shield','Bouclier')+' + '+nameOf(item.slice(17));
  if(item==='rh_45_covert_suppressed')return 'R&H .45 + S';
  return CP_WEAPON_DATA.guns[item]?.name||words(item);
}

export async function createVintageActors(G,options) {
  const group=await matchActors(G,options);
  if(options.localOnly)return group;
  const bar=document.createElement('div');
  bar.id='operator-ab';
  bar.className='observing painted stride plus'+(boots?' boots':motion?' motion':split?' anatomy':'');
  bar.hidden=true;
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',split?t('Operator comparison','Comparaison des opérateurs'):
    t('Cold Front comparison','Comparaison Cold Front'));
  document.body.append(bar);
  const items=Object.keys(clips).filter(item=>!boots||cppSheets.has('cold_front-'+item));
  if(!items.length){
    bar.textContent=split?t('No complete comparison pairs','Aucune paire de comparaison complète')+' · '+versions.map(v=>names[v]).join(' / '):
      boots?t('No C++ boot comparisons available','Aucune comparaison de bottes C++ disponible'):
      t('Bake Cold Front first','Préparer Cold Front')+' · npm run operators:plus';
    bar.hidden=false;
    return {...group,dispose(){bar.remove();group.dispose()}};
  }
  let art=split?'both':Object.hasOwn(titles,params.get('art'))?params.get('art'):boots?'cpp':'plus';
  let paired=boots||art==='cpp';
  const pilots={plus};
  // The request always comes from the fixed list of versions above. Each
  // import owns its own decoded tile IDs and deferred page cache.
  async function pilotFor(version){
    return pilots[version]??=await import('./inspector-operator-plus-assets.js?'+version);
  }
  const operator=document.createElement('select');
  if(split){
    operator.dataset.ab='operator';
    operator.setAttribute('aria-label',t('Operator','Opérateur'));
    for(const [id,name] of Object.entries(outfits))
      if(items.some(item=>present(id,item)))operator.add(new Option(name,id));
    if([...operator.options].some(o=>o.value===params.get('operator')))operator.value=params.get('operator');
  }
  const available=key=>items.includes(key)&&(!split||present(operator.value,key));
  const item=[params.get('item'),split?'unarmed':reference[0],...items].find(available);
  const requested=params.get('clip');
  const initial=clips[item].includes(requested)||(requested==='death'&&available('unarmed'))?
    requested:motion||boots?'walk':split?'idle':'crouchWalk';
  function button(id,label,click){
    const el=document.createElement('button');
    el.dataset.ab=id;el.textContent=label;
    el.onclick=()=>{el.blur();click()};
    bar.append(el);
    return el;
  }
  const descriptions={
    c:t('Tailored','Ajusté'),plus:t('Original boots','Bottes originales'),
    cpp:t('Trouser cuffs over boots','Pantalon par-dessus les bottes'),
    cppp:t('Revised shoulders and posture','Épaules et posture révisées'),
    cpppp:t('Revised movement','Mouvements révisés'),
    both:t('Compare side by side','Comparer côte à côte'),
    d8:t('Painted reference','Référence peinte')
  };
  const tabs=Object.entries(titles).map(([id,label])=>{
    const tab=button(id,label,()=>choose(id));
    tab.title=descriptions[id];
    return tab;
  });
  if(split)bar.append(operator);
  const {elevation,angles,stage,direction,setCamera}=createOrbit(G,t);
  for(const key of boots||split?['level','top','bottom']:['level','top','bottom','above','below'])
    elevation.add(new Option(angles[key],key));
  if([...elevation.options].some(o=>o.value===params.get('elevation')))elevation.value=params.get('elevation');
  elevation.dataset.ab='elevation';
  elevation.setAttribute('aria-label',t('Viewing elevation','Angle de vue'));
  const status=document.createElement('small'),tick=document.createElement('output');
  tick.dataset.ab='frame';
  const loading=t('Loading…','Chargement…');
  const cache=new Map();
  const labels=Object.fromEntries(items.filter(id=>!['moretti_twin_40','kestrel_m4_suppressed',
    'volk_9x19','kestrel_m4','rh_45_covert','combat_knife','frag_grenade','c4','defusal_kit','unarmed']
    .includes(id)).map(id=>[id,nameOf(id)]));
  const study={
    pilot:true,assets:plus.VintageAssets,items,item,labels,pivot:.63,stage,
    compare:split,get skin(){return split?operator.value:undefined},get mode(){return art},
    initialFrame:split&&/^[1-9]\d*$/.test(params.get('frame'))?Number(params.get('frame')):null,
    atlasBytes:atlas=>(pilots[atlas.art]??plus).atlasBytes(atlas),
    get fixedOrbit(){return direction!=null||elevation.value!=='level'},
    elevation:()=>elevation.value,variant:clip=>split?clip:art+'/'+clip,
    async loadPair(tailored,key,gear,view,clip){
      const version=art,held=clip==='death'?'unarmed':gear;
      status.textContent=loading;
      const deferred=/^(walk|run|crouchWalk|jump|crouchJump)(Hit|Reload)$/.test(clip);
      const suffix=view==='level'?'':'.'+view;
      if(split){
        const skin=operator.value;
        const pair=await Promise.all(versions.map(async art=>{
          const pilot=await pilotFor(art);
          const atlas=await pilot.VintageAssets.loadHeldActor(G.THREE,skin+'-'+held+suffix);
          if(deferred)await pilot.motion(atlas);
          if(!atlas.frames.actions[clip])throw Error('Missing '+skin+' clip '+clip);
          return Object.assign(atlas,{art,item:held,elevation:view});
        }));
        const [a,b]=pair.map(atlas=>atlas.frames.actions[clip]);
        if(a.count!==b.count||a.fps!==b.fps)throw Error('Mismatched '+clip+' timing');
        return pair;
      }
      let atlas;
      if(version==='d8'){
        const id=held+'/'+view;
        let pending=cache.get(id);
        if(!pending)pending=stridePair(held,view,clip==='death').then(pair=>pair[1]);
        cache.delete(id);
        cache.set(id,pending);
        if(cache.size>2)cache.delete(cache.keys().next().value);
        try{atlas=await pending}
        catch(error){cache.delete(id);throw error}
      }else{
        const pilot=version==='cpp'?await pilotFor(version):plus;
        const assets=version==='c'?tailored:pilot.VintageAssets;
        atlas=await assets.loadHeldActor(G.THREE,'cold_front-'+held+suffix);
        if(version!=='c'&&deferred)await pilot.motion(atlas);
      }
      if(!atlas.frames.actions[clip])throw Error('Missing '+version+' clip '+clip);
      Object.assign(atlas,{art:version,item:held,elevation:view});
      return [atlas];
    },
    onError(){status.textContent=t('Missing artwork · Change loadout or version','Images absentes · Changer d’équipement ou de version')}
  };
  const take=createTake(G,bar,'c',()=>({group,useCandidate:false}),t,null,cSheets,study);
  const {select,gear}=take;
  bar.append(select,elevation);
  const clock=button('clock',t('Ⅱ  Pause','Ⅱ  Pause'),()=>take.toggleLoop());
  const step=button('step','+ 1',()=>take.step());
  step.title=t('Next pose','Image suivante');
  const half=button('half','½×',()=>{
    const slow=half.getAttribute('aria-pressed')!=='true';
    half.setAttribute('aria-pressed',String(slow));take.setRate(slow?.5:1);
  });
  half.setAttribute('aria-pressed','false');
  bar.append(tick,status);
  const labelsBar=document.createElement('div');
  if(split){
    labelsBar.id='operator-pair';
    labelsBar.hidden=true;
    for(const value of versions){
      const label=document.createElement('b');
      label.textContent=titles[value];labelsBar.append(label);
    }
    document.body.append(labelsBar);
  }
  function gearOptions(){
    for(const o of gear.options)o.hidden=o.disabled=!available(o.value);
    if(!available(gear.value))gear.value=items.find(available);
  }
  function choices(value){
    select.replaceChildren();
    const fall=available('unarmed')?['death']:[];
    for(const clip of new Set([...clips[gear.value],...fall])){
      const label=clip==='death'?t('Fall','Chute'):words(clip);
      select.add(new Option(label,clip));
    }
    select.value=clips[gear.value].includes(value)||fall.includes(value)?value:'crouchWalk';
    if(!select.value)select.value='idle';
  }
  function choose(value){
    if(split){
      art=value;
      for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.ab===art));
      return;
    }
    const clip=select.value,death=clip==='death';
    const d8Loop=!boots&&reference.includes(gear.value)&&clip==='crouchWalk';
    const oblique=elevation.value==='above'||elevation.value==='below';
    if(oblique&&!d8Loop){elevation.value='level';if(cold)setCamera(window.__spectator)}
    for(const option of elevation.options)if(['above','below'].includes(option.value))option.disabled=!d8Loop;
    const level=elevation.value==='level',key='cold_front-'+(death?'unarmed':gear.value);
    const horizontalOrPole=!['above','below'].includes(elevation.value);
    const allowed={
      c:level&&cSheets.has(key),plus:horizontalOrPole,
      cpp:horizontalOrPole&&cppSheets.has(key),d8:d8Loop||(death&&level)
    };
    art=allowed[value]?value:allowed.plus?'plus':'d8';
    if(art==='cpp')paired=true;
    if(art==='c'||art==='d8'||!allowed.cpp)paired=false;
    for(const tab of tabs){
      const id=tab.dataset.ab;
      tab.disabled=!allowed[id];
      tab.setAttribute('aria-pressed',String(id===art));
    }
  }
  let cold,animation;
  if(split)gearOptions();
  choices(initial);
  choose(art);
  select.onchange=()=>{select.blur();choose(art);take.reset(select.value)};
  gear.onchange=()=>{
    gear.blur();
    const old=select.value;
    choices(old);
    if(old!==select.value)take.reset(select.value);
    choose(art);
  };
  operator.onchange=()=>{operator.blur();gearOptions();gear.onchange()};
  elevation.onchange=()=>{elevation.blur();choose(art);setCamera(window.__spectator)};
  function shortcut(event){
    if(bar.hidden || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('select,input'))return;
    if(!['F7','F8','Backquote'].includes(event.code))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(event.repeat||!take.showing)return;
    if(event.code==='F8')take.toggleLoop();
    else if(split)choose(art===versions[0]?versions[1]:versions[0]);
    else{
      // Keep the historical C+ → D8 → C shortcut. Selecting C++ pairs it
      // directly with C+ until another reference is selected.
      const enabled=tabs.filter(tab=>!tab.disabled&&(paired?['plus','cpp'].includes(tab.dataset.ab):tab.dataset.ab!=='cpp'));
      const index=enabled.findIndex(tab=>tab.dataset.ab===art);
      choose(enabled[(index+1)%enabled.length].dataset.ab);
    }
  }
  window.addEventListener('keydown',shortcut,true);
  function render(){
    animation=requestAnimationFrame(render);
    const view=window.__spectator;
    bar.hidden=!(window.__ready && G.game.state==='playing' && G.spectator.neutral);
    if(split)labelsBar.hidden=bar.hidden||art!=='both'||!take.comparing;
    if(bar.hidden)return;
    G.matchQA.manual=true;
    if(!cold){
      view.step(370);
      cold=G.matchRounds.state.players.find(p=>p.alive&&p.skin==='cold_front');
      if(!cold)throw Error('Missing Cold Front in Frimas');
      view.follow(cold.id);view.setPose({fov:53});setCamera(view,true);
      view.setHUD(false);take.reset(select.value);
    }
    if(G.spectator.mode!=='third')view.setMode('third');
    if(G.spectator.target!==cold)view.follow(cold.id);
    take.frameTarget(view);
    view.draw();
    const label=take.paused?t('▶  Play','▶  Lecture'):'Ⅱ  Pause';
    if(clock.textContent!==label)clock.textContent=label;
    for(const control of [clock,step,half])control.disabled=!take.showing;
    // The selected comparison tab already identifies the visible version.
    // Keep space for the full frame counter on small screens.
    const frame=take.showing?(split?'':titles[art]+' · ')+(take.frame+1)+'/'+take.count:'…';
    if(tick.textContent!==frame)tick.textContent=frame;
    if(take.showing){
      const guide=split?t('F7 switch  ·  F8 pause  ·  Drag to orbit  ·  Scroll to zoom',
        'F7 alterner  ·  F8 pause  ·  Glisser pour tourner  ·  Molette pour zoomer'):
      paired?'Cold Front  ·  '+t('F7 C+ / C++  ·  F8 pause  ·  Drag to orbit  ·  Scroll to zoom',
        'F7 C+ / C++  ·  F8 pause  ·  Glisser pour tourner  ·  Molette pour zoomer'):
        'Cold Front  ·  '+t('F7 switch  ·  F8 pause  ·  Drag to orbit  ·  Scroll to zoom',
        'F7 alterner  ·  F8 pause  ·  Glisser pour tourner  ·  Molette pour zoomer');
      if(status.textContent!==guide)status.textContent=guide;
    }
  }
  animation=requestAnimationFrame(render);
  return {...group,
    update(...args){group.update(...args);take.draw()},
    dispose(){
      cancelAnimationFrame(animation);window.removeEventListener('keydown',shortcut,true);
      take.dispose();bar.remove();labelsBar.remove();group.dispose();
    }
  };
}
