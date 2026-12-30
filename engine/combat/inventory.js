import { createSlotPicker, prefs } from './slots.js';
import { CP_WEAPON_DATA } from './arsenal.js';
import { isSniper, requiresAimedScope, suppressorDuration } from './firearms.js';
import { itemLabel } from '../audio/scene.js';

function modeButton(id) {
  if (suppressorDuration(id)) return 'Silencer';
  if (id === 'volk_9x19' || id === 'rafale_556') return 'Burst';
  if (requiresAimedScope(id)) return 'Zoom';
  return '';
}

function controlsHint(G, active, mode) {
  const eq=G.cpEquipment, touch=G.input?.touch;
  const primary=touch?'FIRE':'LMB', secondary=touch?'AIM':'RMB', reload=touch?'RLD':'R reload';
  const drop=(Object.values(prefs).includes('KeyG')?'Backspace':'G')+' drop';
  const controls=[];
  if(eq?.active==='combat_knife')controls.push(primary+' slash',secondary+' stab');
  else if(eq?.active==='ballistic_shield'){
    if(eq.ballisticShieldRaised)controls.push(secondary+' lower shield');
    else if(eq.ballisticShieldReloading)controls.push('Reloading');
    else {
      const knife=eq.ballisticShieldCompanion==='combat_knife';
      controls.push(primary+(knife?' slash':' fire'),secondary+' raise shield');
      if(!knife)controls.push(reload);
    }
  }else if(eq?.active==='c4'){
    if(G.matchRounds||eq.counts.c4)controls.push('Hold '+primary+' to plant');
    if(G.matchRounds&&!touch)controls.push(drop);
  }else if(eq?.active){
    controls.push('Hold '+primary+' or '+secondary,'Release to throw');
  }else if(active){
    if(isSniper(active))controls.push(touch?'Tap AIM to cycle scope':'RMB / T cycles scope');
    else controls.push(touch?'Tap AIM':G.input?.zAims?'RMB / Z aim':'RMB aim');
    if(mode)controls.push((touch?mode:'T '+mode.toLowerCase())+(requiresAimedScope(active)?' while aiming':''));
    controls.push(reload);
    if(!touch)controls.push(drop);
  }
  if(!touch)controls.push('1–5 / Wheel','Q last item','E use',G.matchRounds?'B buy':'B loadout');
  return controls.join(' · ');
}

/* Chokepoint inventory. Ownership/ammunition live here; the asset library owns
 * presentation. Firearm capacities come from the supplied Chokepoint data. */
function installCPInventory(G) {
  const lib=G.cp, weapon=G.weapon, T=G.THREE;
  if(!lib?.equipWeapon||lib.diagnostics.fallback)return;
  const all=lib.firearms, initial=lib.weapon.entry.name;
  const defaultAmmo=id=>{const p=CP_WEAPON_DATA.guns[id];return {ammo:p.magSize,reserve:p.reserveMax};}, owned=new Map(), drops=[];
  let active=initial,busy=false,suspended=false,epoch=0,serial=0,error=null,target=null,consumeInteract=false,disposed=false;
  let dropSwitch=null;
  let queuedItem=null;
  const label=(id,field='display_name')=>itemLabel(id, field) || id?.toUpperCase() || 'Unarmed';
  const panel=document.createElement('section');panel.className='cp-inventory';panel.setAttribute('aria-label','Weapon inventory');
  const status=document.createElement('div');status.className='cp-inventory-status';status.setAttribute('aria-live','polite');
  const heldIcon=document.createElement('span'), heldText=document.createElement('span');
  status.append(heldIcon,heldText);
  const hint=document.createElement('div');hint.className='cp-inventory-hint';
  const touchMode = document.createElement('button');
  touchMode.type = 'button';
  touchMode.className = 'cp-touch-silencer';
  touchMode.addEventListener('click', () => G.cpModes?.extra());
  panel.append(touchMode);
  const prompt=document.createElement('div');prompt.className='cp-pickup-prompt';prompt.hidden=true;
  panel.append(status,hint);document.body.append(panel,prompt);
  const picker=createSlotPicker({
    root:document.body,
    loadout:()=>G.matchRounds?.human ?? {
      inventory:[...owned.keys(),'combat_knife','ballistic_shield'],grenades:G.cpEquipment?.counts,
      hasDefusalKit:G.player?.hasDefusalKit,
    },
    hasBomb:()=>G.matchRounds ? G.matchRounds.canEquip('c4') : !!G.cpEquipment?.counts.c4,
    active:()=>busy || G.cpEquipment?.busy ? null : G.cpEquipment?.active || active,
    equip(id) {
      queuedItem=id;
      equipQueued();
    },
  });
  function canSwitch(fromLoadout=false){
    return playable() && !G.gameplay?.playback && !G.matchRounds?.modalOpen &&
      !G.matchRounds?.radioMenuOpen && (fromLoadout || !G.cpEquipment?.menuOpen) && !G.spectator?.active;
  }
  function equipQueued(){
    if(!queuedItem || busy || G.cpEquipment?.busy)return;
    const id=queuedItem;
    queuedItem=null;
    G.gameplay?.command?.('switch',id);
    if(owned.has(id))void select(id);
    else void G.cpEquipment?.select(id);
  }
  function hidePicker(){queuedItem=null;picker.hide();}
  function playable(){return !disposed&&G.game?.state==='playing'&&G.player?.alive;}
  function message(text){G.hud?.message?.(text,2.5);}
  const looseReserve = new Map();
  function shareReserve(id,count) {
    const caliber=CP_WEAPON_DATA.guns[id]?.ammoType;
    looseReserve.set(caliber,count);
    for(const [other,item] of owned) if(CP_WEAPON_DATA.guns[other]?.ammoType===caliber) item.reserve=count;
  }
  function remember(){
    if(busy||suspended||G.cpEquipment?.active||!active||!owned.has(active))return;
    const item=owned.get(active);
    Object.assign(item,{ammo:weapon.ammo,reserve:weapon.reserve});
    shareReserve(active,weapon.reserve);
    if(['kestrel_m4','rh_45_covert'].includes(active)){
      if(G.cpModes?.silenced)item.silenced=true;
      else delete item.silenced;
    }
  }
  function paint(){
    panel.hidden=!playable();prompt.hidden=!playable()||busy||!target;
    if(!canSwitch())hidePicker();
    else picker.sync();
    const eq=G.cpEquipment, action=modeButton(active);
    const help=controlsHint(G,active,action);
    hint.hidden=busy||!!eq?.busy||!!eq?.menuOpen;
    if(hint.textContent!==help)hint.textContent=help;
    const mode=G.cpModes?.state(),detail=mode?.transition?(mode.transition.enabled?' · Attaching silencer…':' · Removing silencer…'):mode?.burst?' · BURST':mode?.silenced?' · SUPPRESSED':mode?.scope?' · SCOPE '+mode.scope:'';
    touchMode.hidden=!action||hint.hidden||suspended||!!eq?.active||!canSwitch();
    if(!touchMode.hidden){
      if(touchMode.textContent!==action)touchMode.textContent=action;
      touchMode.setAttribute('aria-label','Toggle '+label(active)+' '+action.toLowerCase());
      touchMode.disabled=!!mode?.transition||weapon.state==='reloading'||!!G.cpModes?.pendingBurst||
        requiresAimedScope(active)&&(!G.input?.ads||!(weapon.ads>=.95));
      touchMode.setAttribute('aria-pressed',String(!!(mode?.silenced||mode?.burst||mode?.scope)));
    }
    const count=active&&!G.matchRounds?' · '+owned.size+'/'+all.length:'';
    const text=busy?'Changing weapon…':G.cpEquipment?.active?label(G.cpEquipment.active,'short_name'):`${label(active,'short_name')}${detail}${count}`;
    if(heldText.textContent!==text)heldText.textContent=text;
    if(!G.matchRounds && window.CPCombatUI) CPCombatUI.putIcon(heldIcon,eq?.active||active,'stats',{suppressed:!eq?.active&&!!mode?.silenced});
    if(!prompt.hidden)prompt.textContent='[E] Pick up '+label(target.weapon);
  }
  function applyAmmo(id){const item=owned.get(id),profile=CP_WEAPON_DATA.guns[id];if(profile){weapon.profile=profile;weapon.magSize=profile.magSize;weapon.reserveMax=profile.reserveMax;weapon.damage=profile.damage;weapon.rpm=60/profile.cycleTime;}weapon.ammo=item?.ammo||0;weapon.reserve=item?.reserve||0;
    if(['kestrel_m4','rh_45_covert'].includes(id))G.cpModes?.restoreSilencer(!!item?.silenced,id);
  }
  async function select(id){
    if(disposed||busy||G.cpEquipment?.busy||!owned.has(id))return false;
    if(active===id&&!suspended&&!G.cpEquipment?.active&&lib.weapon?.entry.name===id){paint();return true;}
    const ticket=epoch;remember();G.cpEquipment?.deactivate();weapon.cancelAction();busy=true;error=null;paint();
    try{
      const instance=await lib.equipWeapon(id);
      if(ticket!==epoch||disposed||!instance)return false;
      active=id;suspended=false;applyAmmo(id);return true;
    }catch(e){error=e.message;message('Weapon could not load. Try again.');return false;}
    finally{if(ticket===epoch){busy=false;paint();}}
  }
  function safeDropPosition(){
    const pos=G.player.pos, eye=G.player.eye, direction=new T.Vector3();G.camera.getWorldDirection(direction);direction.y=0;
    if(direction.lengthSq()<.01)direction.set(0,0,-1);direction.normalize();
    const start=new T.Vector3(pos.x,pos.y+.6,pos.z),hit=G.physics.raycast(start,direction,1.35);
    const distance=hit?Math.max(0,hit.dist-.65):1.15;
    for(const advance of [distance,0]){
      const at=start.clone().addScaledVector(direction,advance),floor=G.physics.groundHeight(at.x,at.z,pos.y+.3);
      if(!Number.isFinite(floor)||floor<pos.y-1||floor>pos.y+.3)continue;
      at.y=floor+.025;
      if(!G.physics.lineOfSight(eye,at.clone().add(new T.Vector3(0,.12,0))))continue;
      const supported=[[.5,0],[-.5,0],[0,.3],[0,-.3]].every(([x,z])=>Math.abs(G.physics.groundHeight(at.x+x,at.z+z,floor+.2)-floor)<.18);
      if(supported)return at;
    }
    return null;
  }
  function removeDrop(item){const i=drops.indexOf(item);if(i>=0)drops.splice(i,1);item.root.removeFromParent();item.instance.dispose();item.marker.geometry.dispose();item.marker.material.dispose();}
  async function drop(){
    if(!playable()||busy||suspended||G.cpEquipment?.active||!active)return false;
    const position=safeDropPosition();if(!position){message('Move to clear, level ground to drop');return false;}
    const id=active,ticket=epoch;remember();weapon.cancelAction();busy=true;error=null;paint();let instance;
    try{
      const ammo=owned.get(id);
      const placed=G.vintageAssets.groundWeapons?.create({item:id,position,ammo});
      instance=placed ?? G.vintageAssets.createWorldProp(id, ammo?.silenced);
      await instance.ready;
      if(ticket!==epoch||!playable()||active!==id){instance.dispose();return false;}
      const root=new T.Group();root.name='Dropped '+label(id);root.add(instance.root);
      // Practice keeps its reach marker at the logical pickup. The placed
      // mesh already has a world-space pose, so parent it relative to that.
      if(placed)instance.root.position.sub(position);
      const marker=new T.Mesh(new T.RingGeometry(.32,.35,32),new T.MeshBasicMaterial({color:0xe6bd76,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));
      marker.rotation.x=-Math.PI/2;marker.position.y=-.01;root.add(marker);root.position.copy(position);G.scene.add(root);
      const item={id:++serial,weapon:id,...owned.get(id),reserve:0,position:position.clone(),root,instance,marker};drops.push(item);owned.delete(id);
      active=null;lib.holsterWeapon();weapon.ammo=0;weapon.reserve=0;busy=false;
      G.events.emit('inventory:drop',{weapon:id,position:item.position});
      message('Dropped '+label(id));
      const next=all.find(name=>owned.has(name));
      if(next){dropSwitch={pickup:null};await select(next);}
      return true;
    }catch(e){instance?.dispose();error=e.message;message('Could not drop weapon. Try again.');return false;}
    finally{
      if(ticket===epoch){
        busy=false;update();
        const requested=dropSwitch?.pickup;
        dropSwitch=null;
        if(requested && target===requested)void pickup();
      }
    }
  }
  function nearest(){
    if(!playable())return null;
    let best=null,distance=2.4;
    for(const item of drops){const d=G.player.pos.distanceTo(item.position);if(d>=distance||Math.abs(G.player.pos.y-item.position.y)>1.1)continue;
      if(!G.physics.lineOfSight(G.player.eye,item.position.clone().add(new T.Vector3(0,.12,0))))continue;
      best=item;distance=d;
    }return best;
  }
  async function pickup(){
    if(!playable()||G.cpEquipment?.blocksInteract)return false;
    const item=nearest();if(!item)return false;
    if(dropSwitch){dropSwitch.pickup=item;return true;}
    if(busy||G.cpEquipment?.busy)return false;
    const ticket=epoch;remember();G.cpEquipment?.deactivate();weapon.cancelAction();busy=true;error=null;paint();
    try{
      const instance=await lib.equipWeapon(item.weapon);
      if(ticket!==epoch||disposed||!instance)return false;
      // Recheck reach and state after loading, so moving away or dying cannot
      // pull equipment through a wall. Restore the preceding carried kit.
      if(!playable()||nearest()!==item){if(active){await lib.equipWeapon(active);if(ticket===epoch){suspended=false;applyAmmo(active);};}else lib.holsterWeapon();return false;}
      owned.set(item.weapon,{ammo:item.ammo,reserve:Math.min(CP_WEAPON_DATA.guns[item.weapon].reserveMax,(looseReserve.get(CP_WEAPON_DATA.guns[item.weapon].ammoType)??0)+item.reserve),...(item.silenced?{silenced:true}:{})});active=item.weapon;suspended=false;applyAmmo(active);removeDrop(item);G.events.emit('inventory:pickup',{weapon:item.weapon,position:item.position});message('Picked up '+label(active));return true;
    }catch(e){error=e.message;message('Could not pick up weapon. Try again.');return false;}
    finally{if(ticket===epoch){busy=false;update();}}
  }
  function update(){target=nearest();paint();equipQueued();}
  async function reset(){
    weapon.reset();
    queuedItem=null;picker.reset();
    const ticket=++epoch;busy=false;suspended=false;error=null;consumeInteract=false;target=null;dropSwitch=null;
    for(const item of [...drops])removeDrop(item);
    looseReserve.clear();owned.clear();for(const id of all)owned.set(id,defaultAmmo(id));
    active=initial;applyAmmo(active);
    lib.holsterWeapon();busy=true;
    try{await lib.equipWeapon(initial);}
    catch(e){if(ticket===epoch){error=e.message;active=null;lib.holsterWeapon();}}
    finally{if(ticket===epoch){busy=false;applyAmmo(active);paint();}}
    paint();
  }
  async function setRoundLoadout(ids, selected, ammo, roundReset=false){
    if(roundReset){queuedItem=null;picker.reset();++epoch;busy=false;suspended=false;error=null;G.cpModes?.reset();}
    if(busy)return false;
    if(roundReset)weapon.reset();
    else weapon.cancelAction();
    for(const id of owned.keys())if(!ids.includes(id))owned.delete(id);
    for(const id of ids)if(all.includes(id))owned.set(id,ammo[id]?{...ammo[id]}:defaultAmmo(id));
    active=null;
    if(!owned.has(selected)){lib.holsterWeapon();paint();return false;}
    return select(selected);
  }
  function keydown(event){
    if(!playable()||G.matchRounds?.modalOpen||event.altKey||event.metaKey||event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    if(G.matchRounds && prefs.ping===event.code)return;
    // Keep shortcuts in the practice panel on the usual picker path, including
    // previous-item history and classic left-click confirmation.
    const fromLoadout=!!G.cpEquipment?.menuOpen;
    if(fromLoadout&&(event.ctrlKey||event.repeat))return;
    if(canSwitch(fromLoadout) && picker.key(event)){
      if(fromLoadout)G.cpEquipment.closeMenu();
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    if(fromLoadout||event.ctrlKey)return;
    if(event.code==='KeyT'&&(modeButton(active)||isSniper(active))&&!G.cpEquipment?.active){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat&&!busy)G.cpModes?.extra();return;}
    if(event.code==='KeyG'||event.code==='Backspace'){
      event.preventDefault();event.stopImmediatePropagation();if(event.repeat||busy)return;
      hidePicker();
      if(G.matchRounds){G.gameplay?.command?.('drop',G.cpEquipment.active||active);G.matchRounds.drop();}else drop();
    }else if(event.code==='KeyE'&&!G.cpEquipment?.blocksInteract&&(consumeInteract||nearest())){
      event.preventDefault();event.stopImmediatePropagation();consumeInteract=true;if(!event.repeat)pickup();
    }
  }
  function keyup(event){if(event.code==='KeyE')consumeInteract=false;}
  function blur(){consumeInteract=false;hidePicker();}
  function wheel(event){
    if(canSwitch() && picker.wheel(event)){event.preventDefault();event.stopImmediatePropagation();}
  }
  function confirm(event){
    if(event.button===0 && event.target===G.renderer.domElement && canSwitch() && picker.confirm()){
      event.preventDefault();event.stopImmediatePropagation();
    }
  }
  window.addEventListener('wheel',wheel,{capture:true,passive:false});
  window.addEventListener('mousedown',confirm,true);
  window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);window.addEventListener('blur',blur);
  const offState=G.events.on('game:state',()=>{if(!playable())consumeInteract=false;paint();});
  const inventory=G.inventory={select,hidePicker,drop,pickup,reset,update,setRoundLoadout,
    get active(){return active;},
    suspend(){if(disposed||busy)return false;remember();weapon.cancelAction();suspended=true;G.cpModes?.cancel();return true;},
    ammoFor(id){remember();const item=owned.get(id);return item?{...item}:null;},
    setReserveFor(id,reserve){remember();const item=owned.get(id);if(!item)return;shareReserve(id,reserve);if(active&&!suspended)weapon.reserve=owned.get(active)?.reserve??0;},
    takeAmmoFor(id,count=1){remember();const item=owned.get(id);if(!item||!Number.isInteger(count)||count<1||item.ammo<count)return false;item.ammo-=count;if(active===id&&!suspended)applyAmmo(id);return true;},
    reloadAmmoFor(id){remember();const item=owned.get(id),profile=CP_WEAPON_DATA.guns[id];if(!item||!profile)return false;const count=Math.min(profile.magSize-item.ammo,item.reserve);if(count<=0)return false;item.ammo+=count;item.reserve-=count;if(G.matchRounds)shareReserve(id,item.reserve);if(active===id&&!suspended)applyAmmo(id);return true;},
    get canHandle(){return !disposed&&!!active&&!busy&&!suspended&&owned.has(active)&&(!G.cpEquipment||G.cpEquipment.canFirearms);},
    get canAim(){
      if(!this.canHandle || !G.player.alive)return false;
      const rounds=G.matchRounds;
      if(!rounds)return !(G.cpEquipment?.practiceDefuseElapsed>0);
      return !rounds.modalOpen && (rounds.canFight || rounds.state.phase==='freeze');
    },
    get canReload(){return this.canHandle&&(!G.matchRounds||G.matchRounds.canReload)&&(!G.cpModes||G.cpModes.canFire);},
    get canFire(){return this.canHandle&&(!G.matchRounds||G.matchRounds.canFight)&&(!G.cpModes||G.cpModes.canFire);},get blocksInteract(){return consumeInteract||!!G.cpEquipment?.blocksInteract;},
    state(){remember();return {active,busy,owned:[...owned.keys()],dropped:drops.map(d=>({id:d.id,weapon:d.weapon,ammo:d.ammo,reserve:d.reserve,position:d.position.toArray()})),error};},
    dispose(){if(disposed)return;disposed=true;++epoch;picker.dispose();window.removeEventListener('wheel',wheel,true);window.removeEventListener('mousedown',confirm,true);G.cpEquipment?.dispose?.();G.cpModes?.dispose?.();G.cpCombat?.dispose?.();lib.holsterWeapon();for(const d of [...drops])removeDrop(d);window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);if(typeof offState==='function')offState();panel.remove();prompt.remove();},
  };
  const disposeLibrary=lib.dispose.bind(lib);lib.dispose=()=>{inventory.dispose();disposeLibrary();};
  for(const id of all)owned.set(id,defaultAmmo(id));paint();return inventory;
}

export { installCPInventory };
