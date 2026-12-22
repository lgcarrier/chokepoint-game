import { CP_WEAPON_DATA } from './arsenal.js';
import { itemLabel } from '../audio/scene.js';

/* Chokepoint inventory. Ownership/ammunition live here; the asset library owns
 * presentation. Firearm capacities come from the supplied Chokepoint data. */
function installCPInventory(G) {
  const lib=G.cp, weapon=G.weapon, T=G.THREE;
  if(!lib?.equipWeapon||lib.diagnostics.fallback)return;
  const groups=[
    ['1','Rifles',['kestrel_m4','kz_47','sentinel_556','rafale_556']],
    ['2','Sidearms',['rh_45_covert','volk_9x19','kron_p28']],
    ['3','Heavy pistols',['falcon_50','arden_57','moretti_twin_40']],
    ['4','SMGs',['rh_sub5','bauer_s9','m10_micro']],
    ['5','PDWs',['arden_r90','rh_u45']],
    ['6','Scoped rifles',['bauer_a77','kron_552']],
    ['7','Shotguns',['moretti_12g','moretti_auto12']],
    ['8','Bolt actions',['apex_338','bauer_recon']],
    ['9','Auto snipers',['rh_308_auto','kron_550_dmr']],
    ['0','Machine gun',['arden_saw249']],
  ].map(([key,label,weapons])=>({key,label,weapons:weapons.filter(id=>lib.firearms.includes(id))}));
  const all=groups.flatMap(g=>g.weapons), initial=lib.weapon.entry.name;
  const defaultAmmo=id=>{const p=CP_WEAPON_DATA.guns[id];return {ammo:p.magSize,reserve:p.reserveMax};}, owned=new Map(), drops=[];
  let active=initial,busy=false,suspended=false,epoch=0,serial=0,error=null,target=null,consumeInteract=false,disposed=false;
  let dropSwitch=null;
  let showSlotsUntil=0;
  const label=(id,field='display_name')=>itemLabel(id, field) || id?.toUpperCase() || 'Unarmed';
  const panel=document.createElement('section');panel.className='cp-inventory';panel.setAttribute('aria-label','Weapon inventory');
  const status=document.createElement('div');status.className='cp-inventory-status';status.setAttribute('aria-live','polite');
  const heldIcon=document.createElement('span'), heldText=document.createElement('span');
  status.append(heldIcon,heldText);
  const slots=document.createElement('div');slots.className='cp-inventory-slots';
  const hint=document.createElement('div');hint.className='cp-inventory-hint';hint.textContent='1–0 weapons · G drop · E pick up · RMB secondary · V knife · Q equipment · B loadout';
  const touchSilencer = document.createElement('button');
  touchSilencer.type = 'button';
  touchSilencer.className = 'cp-touch-silencer';
  touchSilencer.textContent = 'Silencer';
  touchSilencer.setAttribute('aria-label','Toggle Kestrel M4 silencer');
  touchSilencer.addEventListener('click', () => G.cpModes?.extra());
  panel.append(touchSilencer);
  const prompt=document.createElement('div');prompt.className='cp-pickup-prompt';prompt.hidden=true;
  const cells=groups.map(g=>{const cell=document.createElement('div');cell.className='cp-inventory-slot';const key=document.createElement('b'),name=document.createElement('span');key.textContent=g.key;name.textContent=g.label;cell.append(key,name);slots.append(cell);return cell;});
  const slotIcons=cells.map(cell=>{
    const art=document.createElement('span');
    art.className='cp-practice-slot';
    cell.append(art);
    return art;
  });
  panel.append(status,slots,hint);document.body.append(panel,prompt);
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
  function cancelAction(){const ammo=weapon.ammo,reserve=weapon.reserve;weapon.reset();weapon.ammo=ammo;weapon.reserve=reserve;}
  function paint(){
    panel.hidden=!playable();prompt.hidden=!playable()||busy||!target;
    slots.hidden=!!G.matchRounds && (performance.now() >= showSlotsUntil || G.matchRounds.modalOpen || G.matchRounds.radioMenuOpen);
    const sniper = ['apex_338','bauer_recon','rh_308_auto','kron_550_dmr'].includes(active);
    const rifleControls = !G.cpEquipment?.active && active
      ? sniper ? (G.input?.touch ? 'Tap AIM' : 'RMB / T')+' cycles scope · ' :
        (G.input?.touch ? 'Tap AIM · ' : G.matchRounds ? 'RMB aim · ' : 'RMB / Z aim · ')+
        (['kestrel_m4','rh_45_covert'].includes(active)?'T silencer · ':['rafale_556','volk_9x19'].includes(active)?'T burst · ':['bauer_a77','kron_552'].includes(active)?'T zoom while aiming · ':'')
      : '';
    const combatKnifeHint = !G.matchRounds || G.matchRounds.human?.inventory.includes('combat_knife') ? 'V '+itemLabel('combat_knife','short_name')+' · ' : '';
    const help=rifleControls+'1–0 weapons · R reload · G drop · E use · '+combatKnifeHint+'Q equipment · '+(G.matchRounds?'B buy':'B loadout');
    if(hint.textContent!==help)hint.textContent=help;
    const mode=G.cpModes?.state(),detail=mode?.transition?(mode.transition.enabled?' · Attaching silencer…':' · Removing silencer…'):mode?.burst?' · BURST':mode?.silenced?' · SUPPRESSED':mode?.scope?' · SCOPE '+mode.scope:'';
    touchSilencer.hidden = !['kestrel_m4','rh_45_covert'].includes(active) || !!G.cpEquipment?.active || !!G.matchRounds?.modalOpen;
    touchSilencer.setAttribute('aria-label','Toggle '+label(active)+' silencer');
    touchSilencer.disabled = !!mode?.transition || weapon.state === 'reloading';
    touchSilencer.setAttribute('aria-pressed',String(!!mode?.silenced));
    const count=active&&!G.matchRounds?' · '+owned.size+'/'+all.length:'';
    const text=busy?'Changing weapon…':G.cpEquipment?.active?label(G.cpEquipment.active,'short_name'):`${label(active,'short_name')}${detail}${count}`;
    if(heldText.textContent!==text)heldText.textContent=text;
    if(!G.matchRounds && window.CPCombatUI) CPCombatUI.putIcon(heldIcon,G.cpEquipment?.active||active,'stats',{suppressed:!!mode?.silenced});
    cells.forEach((cell,i)=>{
      const group=groups[i].weapons;
      const selected=group.includes(active);
      const carried=selected ? active : group.find(id=>owned.has(id));
      cell.classList.toggle('selected',selected);
      cell.classList.toggle('empty',!carried);
      if (!G.matchRounds && window.CPCombatUI) CPCombatUI.putIcon(slotIcons[i],carried,'stats',{suppressed:!!owned.get(carried)?.silenced});
    });
    if(!prompt.hidden)prompt.textContent='[E] Pick up '+label(target.weapon);
  }
  function applyAmmo(id){const item=owned.get(id),profile=CP_WEAPON_DATA.guns[id];if(profile){weapon.profile=profile;weapon.magSize=profile.magSize;weapon.reserveMax=profile.reserveMax;weapon.damage=profile.damage;weapon.rpm=60/profile.cycleTime;}weapon.ammo=item?.ammo||0;weapon.reserve=item?.reserve||0;
    if(['kestrel_m4','rh_45_covert'].includes(id))G.cpModes?.restoreSilencer(!!item?.silenced,id);
  }
  async function select(id){
    if(disposed||busy||G.cpEquipment?.busy||!owned.has(id))return false;
    if(active===id&&!suspended&&!G.cpEquipment?.active&&lib.weapon?.entry.name===id){paint();return true;}
    const ticket=epoch;remember();G.cpEquipment?.deactivate();cancelAction();busy=true;error=null;paint();
    try{
      const instance=await lib.equipWeapon(id);
      if(ticket!==epoch||disposed||!instance)return false;
      active=id;suspended=false;applyAmmo(id);return true;
    }catch(e){error=e.message;message('Weapon could not load. Try again.');return false;}
    finally{if(ticket===epoch){busy=false;paint();}}
  }
  function cycle(key){
    const group=groups.find(g=>g.key===key),available=group?.weapons.filter(id=>owned.has(id))||[];
    const index=available.indexOf(active), requested=available[(index+1)%available.length];
    G.gameplay?.command?.('switch',requested || key);
    if(!available.length){message('No carried weapon in this group');return;}
    showSlotsUntil=performance.now()+1500;
    return select(requested);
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
    const id=active,ticket=epoch;remember();cancelAction();busy=true;error=null;paint();let instance;
    try{
      instance=G.vintageAssets.createWorldProp(id, owned.get(id)?.silenced);
      await instance.ready;
      if(ticket!==epoch||!playable()||active!==id){instance.dispose();return false;}
      const root=new T.Group();root.name='Dropped '+label(id);root.add(instance.root);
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
    const ticket=epoch;remember();G.cpEquipment?.deactivate();cancelAction();busy=true;error=null;paint();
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
  function update(){target=nearest();paint();}
  async function reset(){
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
    if(roundReset)showSlotsUntil=0;
    if(roundReset){++epoch;busy=false;suspended=false;error=null;G.cpModes?.reset();}
    if(busy)return false;
    cancelAction();
    for(const id of owned.keys())if(!ids.includes(id))owned.delete(id);
    for(const id of ids)if(all.includes(id))owned.set(id,ammo[id]?{...ammo[id]}:defaultAmmo(id));
    active=null;
    if(!owned.has(selected)){lib.holsterWeapon();paint();return false;}
    return select(selected);
  }
  function keydown(event){
    if(!playable()||G.matchRounds?.modalOpen||G.cpEquipment?.menuOpen||event.ctrlKey||event.altKey||event.metaKey||event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    if(event.code==='KeyT'&&['kestrel_m4','rh_45_covert','volk_9x19','rafale_556','bauer_a77','kron_552','apex_338','bauer_recon','rh_308_auto','kron_550_dmr'].includes(active)&&!G.cpEquipment?.active){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat&&!busy)G.cpModes?.extra();return;}
    const number=/^(?:Digit|Numpad)(\d)$/.exec(event.code);
    if(number && G.matchRounds?.radioMenuOpen)return;
    if(number||event.code==='KeyG'){
      event.preventDefault();event.stopImmediatePropagation();if(event.repeat||busy)return;
      if(number)cycle(number[1]);else if(G.matchRounds){G.gameplay?.command?.('drop',G.cpEquipment.active||active);G.matchRounds.drop();}else drop();
    }else if(event.code==='KeyE'&&!G.cpEquipment?.blocksInteract&&(consumeInteract||nearest())){
      event.preventDefault();event.stopImmediatePropagation();consumeInteract=true;if(!event.repeat)pickup();
    }
  }
  function keyup(event){if(event.code==='KeyE')consumeInteract=false;}
  function blur(){consumeInteract=false;}
  window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);window.addEventListener('blur',blur);
  const offState=G.events.on('game:state',()=>{if(!playable())consumeInteract=false;paint();});
  const inventory=G.inventory={select,cycle,drop,pickup,reset,update,setRoundLoadout,
    get active(){return active;},
    suspend(){if(disposed||busy)return false;remember();cancelAction();suspended=true;G.cpModes?.cancel();return true;},
    ammoFor(id){remember();const item=owned.get(id);return item?{...item}:null;},
    setReserveFor(id,reserve){remember();const item=owned.get(id);if(!item)return;shareReserve(id,reserve);if(active&&!suspended)weapon.reserve=owned.get(active)?.reserve??0;},
    takeAmmoFor(id,count=1){remember();const item=owned.get(id);if(!item||!Number.isInteger(count)||count<1||item.ammo<count)return false;item.ammo-=count;if(active===id&&!suspended)applyAmmo(id);return true;},
    reloadAmmoFor(id){remember();const item=owned.get(id),profile=CP_WEAPON_DATA.guns[id];if(!item||!profile)return false;const count=Math.min(profile.magSize-item.ammo,item.reserve);if(count<=0)return false;item.ammo+=count;item.reserve-=count;if(G.matchRounds)shareReserve(id,item.reserve);if(active===id&&!suspended)applyAmmo(id);return true;},
    get canHandle(){return !disposed&&!!active&&!busy&&!suspended&&owned.has(active)&&(!G.cpEquipment||G.cpEquipment.canFirearms);},
    get canAim(){const rounds=G.matchRounds;return this.canHandle && G.player.alive && (!rounds || !rounds.modalOpen && (rounds.canFight || rounds.state.phase==='freeze'));},
    get canReload(){return this.canHandle&&(!G.matchRounds||G.matchRounds.canReload)&&(!G.cpModes||G.cpModes.canFire);},
    get canFire(){return this.canHandle&&(!G.matchRounds||G.matchRounds.canFight)&&(!G.cpModes||G.cpModes.canFire);},get blocksInteract(){return consumeInteract||!!G.cpEquipment?.blocksInteract;},
    state(){remember();return {active,busy,owned:[...owned.keys()],dropped:drops.map(d=>({id:d.id,weapon:d.weapon,ammo:d.ammo,reserve:d.reserve,position:d.position.toArray()})),groups,error};},
    dispose(){if(disposed)return;disposed=true;++epoch;G.cpEquipment?.dispose?.();G.cpModes?.dispose?.();G.cpCombat?.dispose?.();lib.holsterWeapon();for(const d of [...drops])removeDrop(d);window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);if(typeof offState==='function')offState();panel.remove();prompt.remove();},
  };
  const disposeLibrary=lib.dispose.bind(lib);lib.dispose=()=>{inventory.dispose();disposeLibrary();};
  for(const id of all)owned.set(id,defaultAmmo(id));paint();return inventory;
}

export { installCPInventory };
