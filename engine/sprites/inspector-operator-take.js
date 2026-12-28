// A local spectator can audition a clip on one operator. Render the candidate
// on a spare quad while both match actor systems keep their own clocks, gear,
// health, selected rows, satchels and animation events.
import { VintageAssets as whole } from './atlas.js';
import { VintageAssets as original } from './inspector-operator-original.js';
import { VintageAssets as tailored } from './inspector-operator-tailored.js';
import { createComparison } from './inspector-operator-pair.js';

export function createTake(G,bar,first,active,t,freeze,ready,study) {
  const T=G.THREE;
  const select=document.createElement('select');
  select.setAttribute('aria-label',t('Preview movement','Aperçu du mouvement'));
  select.dataset.ab='pose';
  select.add(new Option(t('Match pose','En partie'),''));
  select.add(new Option(t('Crouch walk','Marche accroupie'),'crouchWalk'));
  select.add(new Option(t('Walk','Marche'),'walk'));
  select.add(new Option(t('Run','Course'),'run'));
  select.add(new Option(t('Fall','Chute'),'death'));
  if(!study)bar.append(select);
  const gear=document.createElement('select');
  gear.dataset.ab='gear';
  gear.setAttribute('aria-label',t('Preview equipment','Aperçu de l’équipement'));
  if(!study)gear.add(new Option(t('Match gear','En partie'),''));
  const labels={
    volk_9x19:'Volk 9x19',rh_45_covert:'R&H .45 Covert',moretti_twin_40:'Moretti Twin .40',
    kz_47:'KZ-47',kestrel_m4:'Kestrel M4',
    kestrel_m4_suppressed:'Kestrel M4 '+t('silenced','silencieux'),
    combat_knife:t('Knife','Couteau'),frag_grenade:t('Frag grenade','Grenade à fragmentation'),
    c4:'C4',defusal_kit:t('Defusal kit','Trousse de désamorçage'),unarmed:t('Unarmed','Sans arme'),
    ...study?.labels
  };
  for(const [key,name] of Object.entries(labels)){
    if(study ? study.items.includes(key) : [...ready].some(sheet=>sheet.endsWith('-'+key)))
      gear.add(new Option(name,key));
  }
  if(study)gear.value=study.item;
  gear.hidden=true;
  gear.onchange=()=>gear.blur();
  bar.append(gear);
  const old=first==='a'?original:first==='c'?tailored:whole;
  const surface=(study?.assets??whole).createActorSurface(T);
  const material=new T.MeshBasicMaterial({map:surface.texture,alphaTest:.46,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material);
  mesh.name='Operator clip preview';
  mesh.userData.flashbangActor=true;
  mesh.visible=false;
  G.scene.add(mesh);
  const comparison=study?.compare?createComparison(G,mesh,study):null;
  let initialFrame=study?.initialFrame;
  let displayed;
  let start, still, cached, painted, previous, matchFov, aspect, rate=1;
  function reset(value='') {
    const view=window.__spectator;
    if(value && matchFov==null){
      matchFov=view.state().pose.fov;
      aspect=null;
    }else if(!value && matchFov!=null){
      view.setPose({fov:matchFov});
      matchFov=null;
    }
    select.value=value;
    gear.hidden=!value || value==='death';
    if(!value)gear.value='';
    start=performance.now();
    still=null;
    if(value&&!G.matchQA.manual)freeze?.();
  }
  select.onchange=()=>{select.blur();reset(select.value)};
  // On target changes the old orbit can start inside a shop wall or
  // behind a teammate. Prefer the nearest clear angle, then leave the
  // spectator free to drag and zoom, including for extreme close-ups.
  function frameTarget(view) {
    if (!select.value || !G.spectator.active || G.spectator.mode!=='third') return;
    const actor=G.spectator.target;
    if (!actor?.alive || actor.isVip) return;
    const width=G.camera.aspect*(study?.mode==='both'?.5:1);
    if(aspect!==width){
      aspect=width;
      const fov=2*Math.atan(.39/aspect)*180/Math.PI;
      view.setPose({fov:Math.max(44,Math.min(100,fov))});
    }
    if(previous===actor || study?.fixedOrbit)return;
    const {pose,roster}=view.state(),pos=actor.position;
    let best=pose.orbitYaw,score=-Infinity;
    for(const step of [0,1,-1,2,-2,3,-3,4]){
      const orbitYaw=pose.orbitYaw+step*Math.PI/4;
      view.setPose({orbitYaw});
      const camera=G.camera.position;
      const dx=camera.x-pos.x,dz=camera.z-pos.z,range=Math.hypot(dx,dz);
      const blocked=roster.some(other=>{
        if(other.id===actor.id || !other.alive)return false;
        const x=other.position.x-pos.x,z=other.position.z-pos.z;
        const dot=x*dx+z*dz;
        return dot>0 && dot<range*range && Math.abs(x*dz-z*dx)<.88*range;
      });
      if(!blocked && range>=Math.min(3.2,pose.distance*.95))return;
      const quality=range-(blocked?1.6:0);
      if(quality>score){best=orbitYaw;score=quality;}
    }
    view.setPose({orbitYaw:best});
  }
  function step() {
    if(!select.value)return false;
    const count=study?.pilot?mesh.userData.count:select.value==='death'?4:8;
    const stride=study?.stride??1;
    const current=still??mesh.userData.frame??-1;
    still=(Math.floor(current/stride)+1)*stride%count;
    return true;
  }
  function toggleLoop() {
    if(still==null)still=mesh.userData.frame??0;
    else {
      start=performance.now()-still*1000/(rate*cached.pair[0].frames.actions[select.value].fps);
      still=null;
    }
  }
  function setRate(value) {
    const now=performance.now();
    start=now-(now-start)*rate/value;
    rate=value;
  }
  function draw() {
    mesh.visible=false;
    if(comparison)comparison.right.visible=false;
    const actor=G.spectator.target;
    let clip=select.value;
    if(!clip || !G.matchQA.manual || !G.spectator.active || G.spectator.mode!=='third' ||
      !actor?.alive || actor.isVip)return;
    const {group,useCandidate}=active();
    const pose=group.diagnostics.poses[actor.id];
    if(!pose?.visible)return;
    const source=group.root.children.find(node=>node.userData.actorId===actor.id);
    if(!source?.visible)return;
    let skin=study?.skin??pose.skin;
    const key=clip==='death'?skin:gear.value?skin+'-'+gear.value:pose.atlas;
    const angle=study?.elevation?.(actor)??'level';
    if(previous!==actor){previous=actor;start=performance.now();still=null;}
    const variant=study?.variant?.(clip);
    if(cached?.key!==key || cached.angle!==angle || cached.variant!==variant){
      // While a new elevation loads, retain the previous painting and
      // continue its clock. A paused in-between stays on the same tick.
      const previousPair=cached?.key===key?cached.pair:null;
      const data=cached={key,angle,pair:previousPair,loading:true,variant};
      // Load both before starting playback. A switch should always show
      // the corresponding pose, including when the first frame is frozen.
      const pending=study ? study.loadPair(old,key,gear.value,angle,clip) :
        Promise.all([old.loadHeldActor(T,key),tailored.loadHeldActor(T,key)]);
      pending.then(pair=>{
        data.pair=pair;
        data.loading=false;
        if(cached===data && !previousPair)start=performance.now();
      }).catch(e=>{
        console.error(e);
        if(cached===data)study ? study.onError(e) : reset();
      });
    }
    // Keep both old drawings together while a new outfit, weapon or action
    // is decoding. Otherwise a single native actor flashes between pairs.
    const hold=comparison&&cached.loading&&displayed;
    if(hold){skin=hold.skin;clip=hold.clip}
    const pair=hold?hold.pair:cached.pair;
    const atlas=pair?.[Number(useCandidate)];
    const grid=atlas?.frames,action=grid?.actions[clip];
    if(!action)return;
    if(initialFrame!=null){
      still=Math.max(0,Math.min(action.count-1,initialFrame-1));
      initialFrame=null;
    }
    const death=clip==='death',elapsed=(performance.now()-start)*rate/1000;
    // Hold the landing for inspection. Synchronize the two falls even
    // though the native clips run at slightly different frame rates.
    const frame=hold?.frame??still??(death?Math.min(3,Math.floor(elapsed%2.8*7.5)):
      Math.floor(elapsed*action.fps)%action.count);
    const direction=pose.direction,column=grid.columns===1?0:direction;
    if(painted?.atlas!==atlas || painted.clip!==clip || painted.frame!==frame || painted.column!==column){
      whole.applyActorFrame(mesh,atlas,action.row+frame,column,surface);
      painted={atlas,clip,frame,column};
    }
    const height=grid.worldHeight*(clip==='crouchWalk'&&!grid.wholeBody?grid.crouchHeight/1.4:1);
    const pos=actor.position,light=pose.illumination;
    material.color.setRGB(light,light,light*(light<1?1.035:1));
    mesh.scale.set(grid.worldWidth,height,1);
    // The regular orbit aims at eye level. Frame the full body during
    // playback, with room for the boots and the end of a fall. The next
    // spectator update restores the match camera before actors are drawn.
    const elevation=atlas.elevation??'level',elevated=elevation!=='level';
    const lift=study?.stage?.(pos,elevation)??0;
    const focus=(elevated ? study.pivot : death ? .68 : clip==='crouchWalk' || (study?.pilot&&clip.startsWith('crouch')) ? .60 : .88)+lift;
    G.camera.lookAt(pos.x,pos.y+focus,pos.z);
    G.camera.updateMatrixWorld(true);
    mesh.position.set(pos.x,pos.y+(elevated?focus:(grid.footY-.5)*height+lift),pos.z);
    if(elevated){
      // The painting already contains the foreshortening. Face the camera
      // directly and rotate the two pole paintings about their torso pivot.
      mesh.quaternion.copy(G.camera.quaternion);
      const delta=source.rotation.y-actor.yaw-(G.actorYawOffset||0);
      if(elevation==='top')mesh.rotateZ(Math.PI-delta);
      if(elevation==='bottom')mesh.rotateZ(delta);
    }else mesh.rotation.copy(source.rotation);
    Object.assign(mesh.userData,{frame,clip,direction,elevation,lift});
    if(study?.pilot)Object.assign(mesh.userData,{loading:cached.loading,art:atlas.art,item:atlas.item,skin,
      count:action.count,atlasBytes:study.atlasBytes(atlas)});
    // actors.update() restores the native mesh on every presentation.
    source.visible=false;
    mesh.visible=true;
    if(comparison){
      comparison.draw(pair[1],column);
      if(!hold)displayed={pair,skin,clip,frame};
    }
  }
  return {draw,step,reset,frameTarget,toggleLoop,setRate,select,gear,
    get count(){return mesh.userData.count},
    get frame(){return mesh.userData.frame},
    get paused(){return still!=null},
    get comparing(){return mesh.visible&&comparison?.right.visible},
    get showing(){return !!(mesh.visible||comparison?.right.visible)&&!cached?.loading},
    get override(){return select.value==='death'?'unarmed':gear.value},
    dispose(){
      comparison?.dispose();
      select.remove();gear.remove();mesh.removeFromParent();
      surface.texture.dispose();mesh.geometry.dispose();material.dispose();
    }
  };
}
