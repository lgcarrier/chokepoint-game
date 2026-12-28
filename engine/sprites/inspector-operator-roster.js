// Mounted by the development server only for an explicit roster comparison.
// The match owns animation, inventory, hit volumes and the first-person view.
import {createVintageActors as nativeActors} from './actors.js?whole';
import {VintageAssets as native} from './atlas.js';
import {CP_WEAPON_DATA} from '../combat/arsenal.js';
import {anchor,band,loadout,paintingCache,paintingKey,paintingURL,pole} from './inspector-operator-paintings.js';

const params=new URLSearchParams(location.search);
const detail=params.get('detail')!=='0';
const t=(en,fr)=>window.CZMapLanguage?.language==='fr'?fr:en;

async function roster(){
  const response=await fetch('/__d8/catalog.json',{cache:'no-store'});
  if(!response.ok)throw Error('D8 catalog unavailable');
  const {items}=await response.json();
  return new Map(items.map(item=>[item.skin+'-'+item.item,{...item,ready:new Set(item.ready)}]));
}

async function decode(T,url) {
  const image=new Image();
  image.src=url;
  await image.decode();
  if(image.naturalWidth!==(detail?768:384)||image.naturalHeight!==(detail?512:256))throw Error('Invalid D8 frame');
  const texture=new T.Texture(image);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=false;
  texture.userData.sourceURL=url;
  texture.needsUpdate=true;
  return texture;
}

// A link from the inspector can pin any one authored pose to its actual
// operator. The underlying match keeps its real equipment and frozen tick.
async function studyFor(G,items){
  if(!params.has('skin') || params.get('spectator')!=='1')return null;
  const skin=params.get('skin'),item=params.get('item')||'unarmed',clip=params.get('clip')||'idle';
  const key=skin+'-'+item,record=items.get(key);
  if(!record || !Object.hasOwn(record.actions,clip))return null;
  const {count,fps}=record.actions[clip];
  const atlas=await native.loadHeldActor(G.THREE,key);
  if(atlas.frames.actions[clip]?.count!==count)return null;
  const tick=Number(params.get('tick'));
  const mode=params.get('elevation')||'level';
  const forced=['level','above','below','top','bottom'].includes(mode)?mode:null;
  const dir=/^[0-7]$/.test(params.get('dir'))?Number(params.get('dir')):forced==='top'?4:0;
  const initial=(dir-4)*Math.PI/4;
  const centre=new G.THREE.Vector3(),ray=new G.THREE.Vector3();
  let start,held=Number.isInteger(tick)&&tick>0&&tick<=count?tick:null;
  let current=held??1,previous='level';
  return {skin,item,clip,count,atlas,
    get paused(){return held!=null},
    step(){held=current%count+1},
    toggle(){
      if(held==null)held=current;
      else {start=performance.now()-(held-1)*1000/fps;held=null;}
    },
    begin(view,actor){
      this.actor=actor;
      view.follow(actor.id);
      view.setPose({orbitYaw:initial,distance:3.9,orbitPitch:.11,fov:50});
      start=performance.now();
    },
    sample(){
      const pos=this.actor.position,eye=G.camera.position;
      current=held??1+Math.floor((performance.now()-start)*fps)%count;
      const pivot=anchor(clip,current);
      const pitch=Math.atan2(eye.y-pos.y-pivot,Math.hypot(eye.x-pos.x,eye.z-pos.z));
      const elevation=previous=forced??band(pitch,previous);
      const {orbitYaw,distance}=window.__spectator.state().pose;
      const delta=Math.PI+orbitYaw;
      const direction=(Math.round(delta*4/Math.PI)%8+8)%8;
      const bearing=delta+this.actor.yaw+(G.actorYawOffset||0);
      // Stage forced undersides above the pavement, like the Cold Front
      // pilot. These are render coordinates only, never an actor teleport.
      const sign=elevation==='top'||elevation==='above'?1:-1;
      const tilt=!forced?pitch:elevation==='level'?0:sign*(pole(elevation)?Math.PI/2-.0001:Math.PI/4);
      const lift=Math.max(0,.31-pivot-distance*Math.sin(tilt));
      centre.set(pos.x,pos.y+pivot+lift,pos.z);
      ray.set(Math.sin(bearing)*Math.cos(tilt),Math.sin(tilt),Math.cos(bearing)*Math.cos(tilt));
      const hit=G.physics.raycast(centre,ray,distance);
      const safe=hit?Math.max(.1,hit.dist-.1):distance;
      eye.copy(centre).addScaledVector(ray,safe);
      const fov=Math.max(Math.tan(25*Math.PI/180),.45/G.camera.aspect);
      G.camera.fov=Math.min(125,Math.atan(fov*distance/safe)*360/Math.PI);
      G.camera.updateProjectionMatrix();
      G.camera.lookAt(centre);
      G.camera.updateMatrixWorld(true);
      return {skin,item,clip,tick:current,pivot,elevation,direction,delta,bearing,tilt,lift};
    }
  };
}

function livePose(G,actor,pose,source,previous){
  const item=loadout(pose);
  if(!item)return null;
  const {skin,clip,direction}=pose,tick=pose.frame+1,pivot=anchor(clip,tick);
  const eye=G.camera.position,pos=actor.position;
  const tilt=Math.atan2(eye.y-pos.y-pivot,Math.hypot(eye.x-pos.x,eye.z-pos.z));
  const bearing=source.rotation.y,delta=bearing-actor.yaw-(G.actorYawOffset||0);
  return {skin,item,clip,tick,pivot,elevation:band(tilt,previous),direction,delta,bearing,tilt,lift:0};
}

export async function createVintageActors(G,options){
  const group=await nativeActors(G,options);
  if(options.localOnly)return group;
  const T=G.THREE;
  let items,study,warning='';
  try{
    items=await roster();
    study=await studyFor(G,items);
    if(!study&&params.has('skin')&&params.get('spectator')==='1')warning=t('Unknown pose','Pose inconnue');
  }catch{
    items??=new Map();
    warning=t('D8 unavailable','D8 indisponible');
  }
  const cache=paintingCache(url=>decode(T,url));
  const layer=new T.Group();
  layer.name='D8 roster';
  layer.userData.flashbangActor=true;
  G.scene.add(layer);
  const geometry=new T.PlaneGeometry(1,1);
  const records=new Map();
  let match=options.match,candidate=params.get('art')!=='native';
  function bind(){
    for(const child of layer.children)child.material.dispose();
    layer.clear();records.clear();
    for(const [i,source] of group.root.children.entries()){
      const id=source.userData.actorId;
      // The native actor group adds each ground shadow just before its body.
      if(id!=null)records.set(id,{source,shadow:group.root.children[i-1]});
    }
  }
  bind();
  const surface=study&&native.createActorSurface(T);
  const fallback=study&&new T.PlaneGeometry(1,1);
  const diagnostics=group.diagnostics.roster={};
  function draw(){
    let painted=0,total=0;
    const focus=study?.actor && G.matchQA.manual && G.spectator.mode==='third' && G.spectator.target===study.actor;
    diagnostics.focus=null;
    for(const rec of records.values()){
      rec.source.material.visible=true;
      if(rec.mesh){rec.mesh.visible=false;rec.mesh.material.map=null;}
    }
    if(!window.__ready || G.game.state!=='playing')return;
    for(const actor of match.state.players){
      const rec=records.get(actor.id),pose=group.diagnostics.poses[actor.id];
      if(!rec?.source.visible || !pose?.visible || actor.isVip || pose.hostage)continue;
      if(focus && actor!==study.actor){
        // An exact inspector link must remain readable even if a teammate
        // is between this operator and the requested camera direction.
        rec.source.visible=false;
        if(rec.shadow?.rotation.x===-Math.PI/2)rec.shadow.visible=false;
        continue;
      }
      const {source}=rec;
      const cell=focus?study.sample():livePose(G,actor,pose,source,rec.elevation);
      total++;
      if(!cell)continue;
      const {skin,item,clip,elevation,direction,tick,pivot,bearing,delta,tilt,lift}=cell;
      rec.elevation=elevation;
      const record=items.get(skin+'-'+item);
      const url=paintingURL(record,clip,elevation,direction,tick,detail);
      const texture=candidate&&cache.get(url);
      if(texture)painted++;
      const state=texture?'D8':!candidate?'native':!url||cache.failed(url)?'missing':'loading';
      if(actor===G.spectator.target)diagnostics.focus={skin,item,clip,elevation,direction,tick,state};
      if(!texture&&!focus)continue;
      if(!rec.mesh){
        rec.mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({alphaTest:.46,toneMapped:false}));
        rec.mesh.name='D8 operator · '+actor.id;
        rec.mesh.userData.actorId=actor.id;
        layer.add(rec.mesh);
      }
      const mesh=rec.mesh;
      // An inspector link names a specific view, even when an awning
      // intersects its line of sight. Normal matches always use map depth.
      mesh.material.depthTest=mesh.material.depthWrite=!focus;
      mesh.renderOrder=focus?1000:0;
      if(texture){
        mesh.geometry=geometry;
        mesh.material.map=texture;
      }else{
        // Recover the exact native item, row and direction from its own
        // sheet, even when the match character is holding something else.
        const row=study.atlas.frames.actions[clip].row+tick-1;
        mesh.geometry=fallback;
        if(rec.row!==row || rec.direction!==direction){
          native.applyActorFrame(mesh,study.atlas,row,direction,surface);
          rec.row=row;rec.direction=direction;
        }
        mesh.material.map=surface.texture;
      }
      const colors=source.geometry.attributes.color;
      mesh.material.color.setRGB(colors.getX(0),colors.getY(0),colors.getZ(0));
      const pos=actor.position,elevated=texture&&elevation!=='level';
      // Wide rifles may have been reduced to fit the source cell. Restore
      // them about the same anchor used during registration, also at poles.
      const zoom=texture ? record.zoom?.[paintingKey(clip,elevation,direction,tick)]||1 : 1;
      const height=2.25*zoom;
      mesh.position.set(pos.x,pos.y+lift+(elevated?pivot:(.92-.5)*height),pos.z);
      mesh.scale.set(3.375*zoom,height,1);
      mesh.rotation.set(elevated||focus?-tilt:0,bearing,0,'YXZ');
      if(elevated&&pole(elevation))mesh.rotateZ(elevation==='top'?Math.PI-delta:delta);
      Object.assign(mesh.userData,{skin,item,clip,elevation,direction,tick,state,zoom,lift});
      // The native actor restores visibility on each update. In a live
      // match leave its attached carrier satchel visible as usual.
      if(focus)source.visible=false;
      else source.material.visible=false;
      mesh.visible=true;
    }
    Object.assign(diagnostics,{candidate,total,painted});
    cache.flush();
  }
  const controls=panel(G,diagnostics,study,warning,enabled=>{candidate=enabled},candidate);
  return {...group,
    update(dt,next=match,hidden){
      match=next;
      group.update(dt,next,hidden);
      draw();
    },
    reset(next=match){
      match=next;
      group.reset(next);
      bind();
    },
    dispose(){
      controls.dispose();cache.dispose();layer.removeFromParent();
      for(const child of layer.children)child.material.dispose();
      geometry.dispose();fallback?.dispose();surface?.texture.dispose();
      group.dispose();
    }
  };
}

function panel(G,stats,study,warning,choose,enabled){
  const bar=document.createElement('div');
  bar.id='operator-ab';
  bar.className='painted';
  bar.hidden=true;
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',t('Compare D8 operators','Comparer les opérateurs D8'));
  document.body.append(bar);
  const button=(id,text,run)=>{
    const el=document.createElement('button');
    el.dataset.ab=id;
    el.textContent=text;
    el.onclick=()=>{el.blur();run()};
    bar.append(el);
    return el;
  };
  const original=button('native',t('Native','Actuel'),()=>swap(false));
  const painted=button('d8','D8',()=>swap(true));
  function swap(value){
    choose(enabled=value);
    original.setAttribute('aria-pressed',String(!value));
    painted.setAttribute('aria-pressed',String(value));
  }
  swap(enabled);
  const focused=()=>!!study?.actor;
  function toggle(){
    if(focused())study.toggle();
    else G.matchQA.manual=!G.matchQA.manual;
  }
  const clock=button('clock','',toggle);
  button('step','+ 1',()=>{
    if(focused())study.step();
    else {G.matchQA.manual=true;G.matchQA.step();}
  });
  const target=button('target','',()=>{
    if(focused())study.actor=null;
    else G.spectator.next();
  });
  const output=document.createElement('output');
  output.dataset.ab='frame';
  output.setAttribute('aria-live','off');
  const status=document.createElement('small');
  const hint=document.createElement('span');
  hint.textContent=t('F7  Swap  ·  F8  Pause / play','F7  Alterner  ·  F8  Pause / lecture');
  bar.append(output,hint,status);
  function shortcut(event){
    if(bar.hidden || event.metaKey || event.ctrlKey || event.altKey ||
      event.target.closest?.('input,select,textarea,[contenteditable=true]') ||
      !['F7','F8','Backquote'].includes(event.code))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(event.repeat)return;
    if(event.code==='F8')toggle();else swap(!enabled);
  }
  window.addEventListener('keydown',shortcut,true);
  let animation,initialized=false;
  function label(el,text){if(el.textContent!==text)el.textContent=text}
  function render(){
    animation=requestAnimationFrame(render);
    const playing=window.__ready && G.game.state==='playing';
    bar.hidden=!playing;
    if(!playing){
      if(initialized){
        if(study)study.actor=null;
        if(G.matchQA.manual)G.matchQA.manual=false;
      }
      return;
    }
    const view=window.__spectator;
    if(!initialized){
      initialized=true;
      if(G.spectator.neutral && G.matchQA.manual){
        view.step(370);
        view.setHUD(false);
        const actor=G.matchRounds.state.players.find(p=>p.alive && p.skin===(study?.skin||'cold_front'));
        if(study&&actor)study.begin(view,actor);
        else{
          if(study)warning=t('Operator not in match','Opérateur absent');
          if(actor)view.follow(actor.id);
          view.setPose({distance:3.9,orbitYaw:2.6,orbitPitch:.13,fov:53});
        }
      }
    }
    if(focused()&&(G.spectator.target!==study.actor || G.spectator.mode!=='third'))study.actor=null;
    if(G.matchQA.manual)view.draw();
    bar.classList.toggle('observing',G.spectator.active);
    const selected=stats.focus;
    const paused=focused()?study.paused:G.matchQA.manual;
    label(clock,paused?t('▶  Play','▶  Lecture'):t('Ⅱ  Pause','Ⅱ  Pause'));
    label(target,focused()?t('Match','Partie'):t('Next  →','Suivant  →'));
    label(painted,'D8'+(!focused()?'  '+stats.painted+'/'+stats.total:''));
    const fallback=enabled && selected && selected.state!=='D8';
    label(output,focused() && selected ? (fallback?t('Native','Actuel')+' ':'')+selected.tick+'/'+study.count:'');
    output.hidden=!focused();
    const note=selected?.state==='loading'?t('Loading · native','Chargement · actuel'):
      selected?.state==='missing'?t('Missing · native','Absent · actuel'):selected?.state==='D8'?'D8':t('Native','Actuel');
    const message=selected?[note,pretty(selected.skin),pretty(selected.item),pretty(selected.clip)+' '+selected.tick,
      pretty(selected.elevation)+' '+selected.direction].join('  ·  '):
      t('D8 shows painted operators / visible operators','D8 indique les opérateurs repeints / visibles');
    label(status,warning||message);
    painted.title=warning||message;
  }
  animation=requestAnimationFrame(render);
  return {dispose(){
    cancelAnimationFrame(animation);
    window.removeEventListener('keydown',shortcut,true);
    bar.remove();
  }};
}

const names={navtac:'NAVTAC',sonder_9:'Sonder-9',gi_7:'GI-7',c_squadron:'C-Squadron'};
function pretty(key){
  if(names[key])return names[key];
  if(key.startsWith('ballistic_shield_'))return t('Shield','Bouclier')+' + '+pretty(key.slice('ballistic_shield_'.length));
  if(key.endsWith('_suppressed'))return pretty(key.slice(0,-'_suppressed'.length))+t(' silenced',' silencieux');
  if(CP_WEAPON_DATA.guns[key])return CP_WEAPON_DATA.guns[key].name;
  return key.replaceAll('_',' ').replace(/[A-Z]/g,c=>' '+c).replace(/^\w| \w/g,s=>s.toUpperCase());
}
