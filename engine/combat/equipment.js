import { FlashbangExposure } from './flashbang.js';
import { itemLabel } from '../audio/scene.js';
import { CP_WEAPON_DATA } from './arsenal.js';
import { CPWeaponRules } from './firearms.js';

const CPEquipmentRules={
  fuse:1.5,heDamage:100,heRadius:350*.0254,flashRadius:FlashbangExposure.radius,
  smokeDuration:21,smokeRadius:3,plantSeconds:3,bombSeconds:45,defuseKitSeconds:5,defuseSeconds:10,
  bombDamage:500,bombRadius:1750*.0254,slashRange:48*.0254,stabRange:32*.0254,
  ballisticShieldCompanion(held,owned){
    const pistols=['kron_p28','rh_45_covert','volk_9x19','falcon_50','arden_57'];
    if(held==='combat_knife' || (pistols.includes(held) && owned.includes(held)))return held;
    return pistols.find(id=>owned.includes(id)) || 'combat_knife';
  },
  throwPitch(pitchDegrees){return -10+pitchDegrees*(pitchDegrees<0?80/90:100/90);},
  throwSpeed(pitchDegrees){return Math.min(750,Math.max(0,(90-pitchDegrees)*6))*.0254;},
  blastVisible(type,lineOfSight){return type==='c4'||lineOfSight;},
  blast(damage,radius,distance){return damage*Math.max(0,1-Math.max(0,distance)/radius);},
  flash(distance,facing){return FlashbangExposure.curve(distance, typeof facing==='boolean' ? (facing ? 1 : -1) : facing);},
};
function installCPEquipment(G){
  if(!G.cp?.equipEquipment||!G.inventory||G.cp.diagnostics?.fallback||G.cp.diagnostics?.disabled)return;
  const T=G.THREE,lib=G.cp,R=CPEquipmentRules,projectiles=[],clouds=[];
  const practiceSite=G.level?.practiceSite;
  const definitions=[['combat_knife','combat_knife','Slash / stab'],['frag_grenade','frag_grenade','1 carried · 1.5 s fuse'],['stun_grenade','stun_grenade','2 carried · 1.5 s fuse'],['smoke_grenade','Smoke grenade','1 carried · sight-blocking cloud'],['c4','Practice C4','Hold fire to plant in the training pit'],['ballistic_shield','ballistic_shield','Right click raises / lowers'],['ballistic_vest','ballistic_vest','100 armor'],['vest_helmet','Vest + helmet','100 armor · helmet'],['defusal_kit','Defuse kit','5 s defuse · E near practice C4'],['nvg','Night vision','Toggle · also N']].map(([id, label, hint]) => [id, itemLabel(id) || label, hint]);
  const cycle=['combat_knife','frag_grenade','stun_grenade','smoke_grenade','c4','ballistic_shield'];
  const world=new T.Group();world.name='CP equipment projectiles and practice zone';G.scene.add(world);
  const exposureRules = window.FlashbangExposure;
  const flash = exposureRules.envelope();
  const flashWorld = window.createFlashbangWorld(G);
  let active=null,busy=false,menuOpen=false,menuIndex=0,epoch=0,disposed=false,counts={},cooldown=0,lastSlash=-99,elapsed=0,prevFire=false,prevAds=false,heldE=false,plantT=0,bomb=null,nvg=false,ballisticShieldRaised=false,error=null;
  let zone=null,zoneRing=null,nvgLight=null,serial=0,ballisticShieldReloadT=0,ballisticShieldPoseT=0,ballisticShieldAccuracy=null,retire=null,redraw=null,primed=null,roundPlanting=false;
  const isGrenade=id=>id==='frag_grenade'||id==='stun_grenade'||id==='smoke_grenade';
  const PULLPIN_DURATION=.98,THROW_DURATION=.77,DRAW_DURATION=.75;
  let ballisticShieldCompanion='kron_p28';
  function ballisticShieldProfile(){
    const base=CP_WEAPON_DATA.guns[ballisticShieldCompanion];
    return ballisticShieldCompanion==='rh_45_covert' ? G.cpModes?.effectiveProfile?.(base) ?? base : base;
  }
  const ballisticShieldAmmo=()=>ballisticShieldCompanion==='combat_knife'?null:G.inventory.ammoFor?.(ballisticShieldCompanion);
  nvgLight=new T.HemisphereLight(0xa5ff7a,0x031a0d,0);nvgLight.name='Night vision gameplay illumination';G.scene.add(nvgLight);
  flashWorld.prewarm();
  const root=document.createElement('section');root.className='cp-equipment-ui';root.setAttribute('aria-label','Equipment loadout');
  const hud=document.createElement('div');hud.className='cp-equipment-status';
  const opener=document.createElement('button');opener.className='cp-equipment-open';opener.textContent='B · Equipment';opener.type='button';
  const panel=document.createElement('div');panel.className='cp-equipment-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Equipment loadout');
  const heading=document.createElement('h2');heading.textContent='Equipment loadout';
  const intro=document.createElement('p');intro.textContent='Free practice loadout · V knife · Q cycles utilities · N night vision';
  const grid=document.createElement('div');grid.className='cp-equipment-grid';
  const buttons=definitions.map(([id,name,detail],i)=>{const b=document.createElement('button');b.type='button';b.dataset.equipment=id;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=name;small.textContent=detail;b.append(strong,small);b.addEventListener('mousedown',e=>e.stopPropagation());b.addEventListener('click',()=>{menuIndex=i;menuOpen=false;select(id);paint();});grid.append(b);return b;});
  if (window.CPCombatUI) for (const button of buttons) {
    const image = CPCombatUI.icon(button.dataset.equipment, 'buy');
    if (image) button.prepend(image);
  } else if (G.vintageAssets) for (const button of buttons) {
    const image = document.createElement('img');
    image.alt = ''; image.loading = 'lazy'; image.src = G.vintageAssets.iconURL(button.dataset.equipment);
    button.prepend(image);
  }
  const guide=document.createElement('p');guide.className='cp-equipment-guide';guide.textContent='↑ ↓ choose · Enter equip · B close · 1–0 return to firearms';
  panel.append(heading,intro,grid,guide);root.append(hud,opener,panel);document.body.append(root);
  const flashScreen=document.createElement('div');flashScreen.className='cp-flash-screen';flashScreen.setAttribute('aria-hidden','true');
  const nvgScreen=document.createElement('div');nvgScreen.className='cp-nvg-screen';nvgScreen.setAttribute('aria-hidden','true');
  const practicePrompt=document.createElement('div');practicePrompt.className='cp-practice-prompt';practicePrompt.hidden=true;const smokeScreen=document.createElement('div');smokeScreen.className='cp-smoke-screen';smokeScreen.setAttribute('aria-hidden','true');smokeScreen.hidden=true;document.body.append(flashScreen,nvgScreen,smokeScreen,practicePrompt);
  function playing(){return !disposed&&G.game?.state==='playing'&&G.player?.alive;}
  function nativeBomb(){return G.matchRounds?.mode==='defusal';}
  function message(text){G.hud?.message?.(text,3);}
  function event(name,payload={}){G.events.emit('equipment:'+name,payload);}
  function disposeMesh(group){group.removeFromParent();const geometries=new Set(),materials=new Set();group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);if(n.material)for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
  function removeProjectile(p){const i=projectiles.indexOf(p);if(i>=0)projectiles.splice(i,1);p.root.removeFromParent();p.instance.dispose();}
  function animate(names,options={}){const instance=lib?.weapon;if(!instance)return;for(const name of names){const actual=instance.entry.clipAliases?.[name]||name;if(instance.entry.clips.some(c=>c.name===actual)){event('animation',{id:active,clip:name,once:true,...options});return;}}}
  function paint(){
    document.body.dataset.cpEquipment=active||'';
    const holdingBallisticShield=active==='ballistic_shield',profile=holdingBallisticShield?ballisticShieldProfile():null;
    if(holdingBallisticShield){
      const ammo=ballisticShieldAmmo();
      if(ammo){G.weapon.ammo=ammo.ammo;G.weapon.reserve=ammo.reserve;G.weapon.magSize=profile.magSize;G.weapon.reserveMax=profile.reserveMax;}
    }
    document.body.classList.toggle('cp-ballistic_shield-combat_knife',holdingBallisticShield&&ballisticShieldCompanion==='combat_knife');
    const visible=G.game?.state==='playing'&&!disposed;root.hidden=!visible;panel.hidden=!menuOpen;opener.hidden=!!G.matchRounds;
    const roundC4=active==='c4'&&nativeBomb(),armor=Math.round(G.player?.armor||0),name=roundC4?'C4':itemLabel(active,'short_name')||definitions.find(d=>d[0]===active)?.[1]||'Firearm';
    const ballisticShieldLabel=holdingBallisticShield?' + '+(itemLabel(profile?.id || 'combat_knife','short_name'))+(profile?.silenced?' (suppressed)':''):'';
    hud.textContent=(busy?'Equipping…':name+ballisticShieldLabel)+(!roundC4&&active&&counts[active]!==undefined?' · '+counts[active]:'')+'  |  Armor '+armor+(G.player?.helmet?' + helmet':'')+(nativeBomb()&&G.player?.hasDefusalKit?'  |  '+itemLabel('defusal_kit','short_name'):'')+(nvg?'  |  '+itemLabel('nvg','short_name')+' ON':'')+(holdingBallisticShield?'  |  '+(ballisticShieldRaised?'RAISED':'lowered'):'');
    buttons.forEach((b,i)=>{b.classList.toggle('chosen',i===menuIndex);b.setAttribute('aria-pressed',String(definitions[i][0]===active));});
    const opacity=flashOpacity();
    nvgScreen.hidden=!nvg||!visible;flashScreen.hidden=!visible||opacity<=0;flashScreen.style.opacity=String(opacity);
    let smokeAlpha=0;for(const cloud of clouds){const radius=cloud.radius*Math.min(1,cloud.age/1.2),distance=G.player.eye.distanceTo(cloud.position);if(radius>0&&distance<radius)smokeAlpha=Math.max(smokeAlpha,.78*Math.pow(1-distance/radius,.55)*Math.min(1,cloud.remaining/3));}smokeScreen.hidden=!visible||smokeAlpha<=0;smokeScreen.style.opacity=String(smokeAlpha);
    let text='';if(visible&&bomb&&nearBomb())text='PRACTICE C4 · '+Math.ceil(bomb.remaining)+' s · Hold E to defuse '+Math.round(bomb.defuse/(G.player.hasDefusalKit?R.defuseKitSeconds:R.defuseSeconds)*100)+'%';
    else if(visible&&active==='c4'&&!G.matchRounds)text=inPracticeZone()?'PRACTICE ONLY · Hold fire to plant '+Math.round(plantT/R.plantSeconds*100)+'%':'PRACTICE · Plant on the marked pit floor';
    practicePrompt.hidden=!text;practicePrompt.textContent=text;
  }
  function flashOpacity(){return G.player.alive && (!G.matchRounds || G.matchRounds.human?.alive) ? flash.opacity(elapsed) : 0;}
  function personallyImpaired(){return flashOpacity() > exposureRules.impairmentThreshold;}
  function flashState(){
    const active = flash.dominant(elapsed) || {hold:0,fade:0,alpha:0};
    return {...active,total:active.fade,opacity:flashOpacity()};
  }
  function inPracticeZone(){
    return !!zone && G.player.pos.distanceTo(zone)<(practiceSite?.radius ?? 3) &&
      (!practiceSite || Math.abs(G.player.pos.y-zone.y)<.25);
  }
  function initZone(){
    if(zone||!G.level)return;
    if(practiceSite){zone=practiceSite.pos.clone();return;}
    const relay=G.level.solo && G.level.objectives?.[0];
    if(!relay?.pos)return;
    zone=relay.pos.clone();
    zone.y=G.physics.groundHeight(zone.x,zone.z,zone.y+.3)+.035;
    zoneRing=new T.Mesh(new T.RingGeometry(2.8,2.85,64),new T.MeshBasicMaterial({
      color:0xf3b35d,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false
    }));
    zoneRing.name='Practice area at the first relay';
    zoneRing.rotation.x=-Math.PI/2;
    zoneRing.position.copy(zone);
    world.add(zoneRing);
  }
  async function select(id){
    if(disposed||busy||!definitions.some(d=>d[0]===id)||G.matchRounds&&!G.matchRounds.canEquip(id))return false;
    menuOpen=false;error=null;
    if(id==='nvg'){toggleNVG();paint();return true;}
    if(id==='ballistic_vest'||id==='vest_helmet'){if(!counts[id]){message('This armor grant has already been used this run');return false;}counts[id]--;G.player.armor=100;if(id==='vest_helmet')G.player.helmet=true;message(itemLabel(id)+' equipped');event('armor',{armor:100,helmet:G.player.helmet});paint();return true;}
    if(id==='defusal_kit'){G.player.hasDefusalKit=!G.player.hasDefusalKit;message(itemLabel(id)+(G.player.hasDefusalKit?' equipped':' removed · defuse takes 10 s'));paint();return true;}
    if(counts[id]===0&&!(id==='c4'&&nativeBomb())&&!(id==='ballistic_shield'&&G.matchRounds?.canEquip(id))){message('No '+definitions.find(d=>d[0]===id)[1]+' remaining this run');paint();return false;}
    if(G.inventory?.suspend?.()===false)return false;
    const ticket=epoch;busy=true;paint();
    const previousCompanion=ballisticShieldCompanion;
    if(id==='ballistic_shield'){
      const held=active==='ballistic_shield'?ballisticShieldCompanion:active||G.inventory.state().active;
      ballisticShieldCompanion=R.ballisticShieldCompanion(held,G.inventory.state().owned);
    }
    let equipped=false;
    try{
      const instance=await lib.equipEquipment(id);
      if(ticket!==epoch||disposed||!instance)return false;
      active=id;retire=null;redraw=null;primed=null;ballisticShieldRaised=false;ballisticShieldReloadT=0;ballisticShieldPoseT=0;
      ballisticShieldAccuracy=id==='ballistic_shield'&&ballisticShieldProfile()?CPWeaponRules.createAccuracy(ballisticShieldProfile()):null;
      cooldown=.15;prevFire=!!G.input.fire;prevAds=!!G.input.ads;plantT=0;roundPlanting=false;
      equipped=true;event('select',{id});return true;
    }catch(e){error=e.message;message('Equipment could not load');return false;}
    finally{
      if(ticket===epoch){
        if(!equipped&&id==='ballistic_shield')ballisticShieldCompanion=previousCompanion;
        busy=false;paint();
      }
    }
  }
  function deactivate(){if(busy)return false;active=null;retire=null;redraw=null;primed=null;ballisticShieldRaised=false;ballisticShieldReloadT=0;ballisticShieldPoseT=0;ballisticShieldAccuracy=null;plantT=0;roundPlanting=false;menuOpen=false;prevFire=!!G.input.fire;prevAds=!!G.input.ads;paint();return true;}
  function setRoundBombPose(seconds){
    if(!nativeBomb()||active!=='c4'||retire)return;
    const planting=seconds>0;
    if(planting===roundPlanting)return;
    roundPlanting=planting;
    if(planting)animate(['pressbutton','arm'],{duration:seconds});
    else animate(['idle'],{once:false});
  }
  function returnToCarried(){
    const carried=G.inventory.state().active;
    if(carried)void G.inventory.select(carried);
    else if(G.matchRounds?.canEquip('combat_knife'))void select('combat_knife');
    else if(!G.matchRounds)void select('combat_knife');
    else {deactivate();lib.holsterWeapon();}
  }
  function releaseRoundBomb(planted=false){
    if(!nativeBomb()||active!=='c4')return;
    roundPlanting=false;
    if(planted){animate(['drop','idle']);retire={id:'c4',t:.4,round:true};}
    else{lib.holsterWeapon();returnToCarried();}
  }
  function toggleNVG(){nvg=!nvg;G.gameplay?.command?.('nvg',nvg?'on':'off');nvgLight.intensity=nvg?1.5:0;event('nvg',{enabled:nvg});}
  function melee(stab){
    if(cooldown>0||busy||!playing()||G.matchRounds&&!G.matchRounds.canFight)return false;
    const origin=G.player.eye.clone(),direction=new T.Vector3();G.camera.getWorldDirection(direction);const range=stab?R.stabRange:R.slashRange;
    const wall=G.physics.raycast(origin,direction,range),hit=G.enemies.raycast(origin,direction,wall?Math.min(range,wall.dist):range);
    let damage=stab?65:elapsed-lastSlash>.8?20:15,backstab=false;
    if(hit){if(stab){const enemyForward=hit.enemy.forward?.clone?.()||new T.Vector3(Math.sin(hit.enemy.yaw||0),0,Math.cos(hit.enemy.yaw||0));const attack=direction.clone().setY(0).normalize();backstab=enemyForward.setY(0).normalize().dot(attack)>.8;if(backstab)damage*=3;}
      if(G.cpCombat?.damageEnemy)G.cpCombat.damageEnemy(hit.enemy,damage,hit.point,direction,hit.part==='weak'?'head':hit.part==='body'?'chest':hit.part||'chest',{armorRatio:.85,type:'combat_knife',backstab,blind:personallyImpaired()});else hit.enemy.damage(damage,hit.point,direction,'body');
      G.events.emit('impact',{point:hit.point,normal:hit.normal||direction.clone().negate(),surface:'enemy',enemy:hit.enemy,part:hit.part,from:'player',dir:direction,melee:true});
    }else if(wall)G.fx?.sparks?.(wall.point,wall.normal,4);
    cooldown=stab?(hit?1.1:1):(hit?.4:.35);
    const slash=elapsed-lastSlash>.8?'slash1':'slash2';
    if(!stab)lastSlash=elapsed;
    const hasPaintedSlashes=lib.weapon?.entry.clips.some(clip=>clip.name==='slash2_hit');
    const paintedClip=stab?'stab':slash;
    if(hasPaintedSlashes)animate([paintedClip+(hit?'_hit':''),paintedClip],{duration:cooldown});
    else animate(stab?['stab','stab_miss','stab_hit']:['slash1','midslash1','slash2','midslash2',hit?'hit':'slash']);
    event('combat_knife',{stab,hit:!!hit,wall:!hit&&!!wall,backstab,damage:hit?damage:0,range});return !!hit;
  }
  function attachWorldItem(root, id) {
    const prop = G.vintageAssets.createWorldProp(id);
    root.add(prop.root);
    prop.ready.catch(e => { if (!disposed) error = e.message; });
    return prop;
  }
  function grenadeLaunch(origin, direction, inheritedVelocity) {
    direction = direction.clone().normalize();
    const pitch = R.throwPitch(-Math.asin(Math.max(-1, Math.min(1, direction.y))) * 180 / Math.PI);
    const angle = pitch * Math.PI / 180;
    direction.y = 0;
    if (direction.lengthSq() < 1e-8) direction.set(0, 0, -1);
    direction.normalize().multiplyScalar(Math.cos(angle));
    direction.y = -Math.sin(angle);
    const velocity = direction.clone().multiplyScalar(R.throwSpeed(pitch));
    if (inheritedVelocity) velocity.add(inheritedVelocity);
    const obstacle = G.physics.raycast(origin, direction, 16 * .0254 + .045);
    const position = origin.clone().addScaledVector(direction, obstacle ? Math.max(0, obstacle.dist - .08) : 16 * .0254);
    return {position,velocity,bounces:0};
  }
  // Reuse the actual throw and collision integrator for the sandbox guide.
  // No scene objects, audio events or changes to the player's equipment.
  function previewTrajectory(points) {
    if(!practiceSite || !isGrenade(active) || !counts[active] || busy || menuOpen)return 0;
    const projectile=grenadeLaunch(G.player.eye,G.camera.getWorldDirection(new T.Vector3()),G.player.vel);
    const count=Math.min(points.length/3-1,Math.ceil(R.fuse*60));
    for(let i=0;i<=count;i++){
      if(i)moveProjectile(projectile,R.fuse/count);
      projectile.position.toArray(points,3*i);
    }
    return count+1;
  }
  function spawnGrenade(id, origin, direction, inheritedVelocity, ownerId) {
    const {position,velocity}=grenadeLaunch(origin,direction,inheritedVelocity);
    const root = new T.Group();
    root.name = 'Thrown ' + id;
    const instance = attachWorldItem(root, id);
    root.position.copy(position);
    world.add(root);
    const rounds = G.matchRounds;
    const owner = rounds?.state?.players.find(player => player.id === ownerId);
    const blind = (owner?.blindedUntil > rounds?.state?.elapsed) || ((!owner || owner.human) && personallyImpaired());
    const p = {id: ++serial, type: id, ownerId, blind, root, instance, position: root.position, velocity, remaining: R.fuse, bounces: 0};
    projectiles.push(p);
    event('throw', {id:p.id, type:id, ownerId, position:p.position.clone(), velocity:velocity.clone()});
    return p;
  }
  function throwRoundGrenade(id, owner, target) {
    const item = ['frag_grenade','stun_grenade','smoke_grenade'].includes(id) && id;
    if (!item || !owner?.alive || !(owner.grenades?.[item] > 0) || disposed ||
        G.game.state !== 'playing' || !['live','planted'].includes(G.matchRounds?.state.phase)) return false;
    const origin = new T.Vector3(owner.position.x, owner.position.y + 1.35, owner.position.z);
    const direction = target.clone().sub(origin);
    if (direction.lengthSq() < .01) return false;
    owner.grenades[item]--;
    event('pin',{type:id,ownerId:owner.id,position:origin.clone()});
    spawnGrenade(id, origin, direction, null, owner.id);
    return true;
  }
  function primeGrenade(id) {
    if (cooldown > 0 || primed || !counts[id] || !playing() || G.matchRounds && !G.matchRounds.canFight) return false;
    const ownerId = G.matchRounds?.human?.id;
    primed = {id, t: 0, duration: PULLPIN_DURATION, phase: 'pullpin'};
    redraw = null;
    animate(['pullpin'], {duration: PULLPIN_DURATION});
    event('pin', {type: id, ownerId, position: G.player.eye.clone()});
    paint();
    return true;
  }
  function releaseGrenade() {
    if (!primed || !playing()) { primed = null; return false; }
    const id = primed.id;
    primed = null;
    if (!counts[id] || G.matchRounds && !G.matchRounds.canFight) return false;
    cooldown = THROW_DURATION;
    const ownerId = G.matchRounds?.human?.id;
    const direction = new T.Vector3();
    G.camera.getWorldDirection(direction);
    if(!G.provingDrills?.infiniteUtility)counts[id]--;
    G.matchRounds?.consumeEquipment(id);
    if (counts[id] === 0) retire = {id, t: THROW_DURATION};
    else redraw = {id, t: THROW_DURATION};
    animate(['throw'], {duration: THROW_DURATION});
    spawnGrenade(id, G.player.eye, direction, G.player.vel, ownerId);
    paint();
    return true;
  }
  function throwGrenade(id) {
    if (cooldown > 0 || !counts[id] || !playing() || G.matchRounds && !G.matchRounds.canFight) return false;
    primed = null; redraw = null;
    cooldown = THROW_DURATION;
    const ownerId = G.matchRounds?.human?.id;
    const direction = new T.Vector3();
    G.camera.getWorldDirection(direction);
    event('pin',{type:id,ownerId,position:G.player.eye.clone()});
    if(!G.provingDrills?.infiniteUtility)counts[id]--;
    G.matchRounds?.consumeEquipment(id);
    if (counts[id] === 0) retire = {id, t: THROW_DURATION};
    else redraw = {id, t: THROW_DURATION};
    animate(['throw'],{duration: THROW_DURATION});
    spawnGrenade(id, G.player.eye, direction, G.player.vel, ownerId);
    paint();
    return true;
  }
  function blast(position,damage,radius,type,ownerId,blind=false){
    for(const enemy of G.enemies.list||[]){if(!enemy.alive)continue;const point=enemy.pos.clone().add(new T.Vector3(0,.8,0)),distance=point.distanceTo(position);if(distance>=radius||!R.blastVisible(type,type==='c4'||G.physics.lineOfSight(position,point)))continue;const amount=R.blast(damage,radius,distance),direction=point.clone().sub(position).normalize();
      if(G.cpCombat?.damageEnemy)G.cpCombat.damageEnemy(enemy,amount,point,direction,'generic',{armorRatio:.5,type,ownerId,blind});else enemy.damage(amount,point,direction,'body');
    }
    const point=G.player.eye.clone(),distance=point.distanceTo(position);if(distance<radius&&R.blastVisible(type,type==='c4'||G.physics.lineOfSight(position,point)))(G.cpCombat?.damagePlayer?G.cpCombat.damagePlayer(R.blast(damage,radius,distance),position,{armorRatio:.5,hitgroup:'generic',type,ownerId,blind}):G.player.damage(R.blast(damage,radius,distance),position));
    G.fx?.explosion?.(position,type==='c4'?4:1.2,true);
    event('detonate',{type,ownerId,position:position.clone(),damage,radius});
  }
  function stun_grenade(position,ownerId){
    const rounds = G.matchRounds;
    const clear = (from, to) => G.physics.lineOfSight(from, to);
    const casters = [];
    const forward = new T.Vector3();
    let exposure = null, dominant = false;
    if (G.player.alive && (!rounds || rounds.human?.alive)) {
      casters.push({position:G.player.pos, yaw:G.player.yaw + Math.PI, crouching:G.player.crouching});
      exposure = exposureRules.sample(position, G.player.eye, G.camera.getWorldDirection(forward), clear);
      dominant = flash.add(exposure, elapsed);
      const duration = exposureRules.impairedDuration(exposure);
      if (rounds && duration > 0) rounds.human.blindedUntil = Math.max(rounds.human.blindedUntil || 0, rounds.state.elapsed + duration);
    }
    for (const enemy of G.enemies.list || []) {
      if (!enemy.alive || !enemy.pos) continue;
      const actor = enemy.roundActor;
      if (actor) casters.push(actor);
      // Round operators look along +Z. 
      const yaw = (enemy.yaw || 0) + (enemy.gy || 0);
      const pitch = actor ? 0 : -(enemy.gp || 0);
      forward.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
      const aim = actor && rounds?.ai?.control(actor)?.aimDirection;
      if (aim) forward.copy(aim).normalize();
      const eye = enemy.flashEye || enemy.sensor || enemy.headPos || enemy.pos.clone().add(new T.Vector3(0,1,0));
      const duration = exposureRules.impairedDuration(exposureRules.sample(position, eye, forward, clear));
      if (duration > 0) {
        enemy.cpBlindRemaining = Math.max(enemy.cpBlindRemaining || 0, duration);
        if (actor && rounds) actor.blindedUntil = Math.max(actor.blindedUntil || 0, rounds.state.elapsed + duration);
      }
    }
    flashWorld.burst(position, casters, elapsed);
    event('detonate',{type:'stun_grenade',ownerId,position:position.clone(),radius:R.flashRadius,exposure,dominant});
  }
  function removeCloud(cloud){
    clouds.splice(clouds.indexOf(cloud),1);
    event('smokeEnd',{id:cloud.canister.id});
    removeProjectile(cloud.canister);
  }
  function startSmoke(p){
    projectiles.splice(projectiles.indexOf(p),1);
    const position=p.position.clone();
    position.y+=.85;
    clouds.push({canister:p,position,remaining:R.smokeDuration,age:0,radius:R.smokeRadius,nextPuff:0});
    event('detonate',{id:p.id,type:p.type,ownerId:p.ownerId,position:p.position.clone(),duration:R.smokeDuration,radius:R.smokeRadius,adapter:true});
  }
  function updateSmoke(cloud,dt){
    cloud.remaining-=dt;
    cloud.age+=dt;
    if(cloud.remaining<=0){removeCloud(cloud);return;}
    if(cloud.age<cloud.nextPuff||cloud.remaining<2.5)return;
    cloud.nextPuff=cloud.age+.12;
    const angle=cloud.age*7.3;
    const vent=cloud.canister.position.clone();
    vent.y+=.09;
    const velocity=new T.Vector3(Math.cos(angle),.35,Math.sin(angle));
    G.fx.smoke(vent,{size:.48,life:.85,count:3,alpha:.84,rise:.5,vel:velocity,color:0xbabbb6});
    velocity.multiplyScalar(2);
    G.fx.smoke(vent,{size:1.9,life:2.4,count:2,alpha:.47,rise:.42,vel:velocity,color:0xbabbb6});
  }
  function detonate(p){
    if(p.type==='smoke_grenade'){
      const floor=G.physics.groundHeight(p.position.x,p.position.z,p.position.y+.1);
      if(p.position.y<=floor+.12&&p.velocity.lengthSq()<1)startSmoke(p);
      return;
    }
    const position=p.position.clone();
    removeProjectile(p);
    if(p.type==='frag_grenade')blast(position,R.heDamage,R.heRadius,p.type,p.ownerId,p.blind);
    else stun_grenade(position,p.ownerId);
  }
  function moveProjectile(p,dt){
    const n=Math.max(1,Math.ceil(dt/.02)),step=dt/n;
    for(let i=0;i<n;i++){p.velocity.y-=10.16*step;const delta=p.velocity.clone().multiplyScalar(step),length=delta.length();if(length<1e-8)continue;const direction=delta.multiplyScalar(1/length),hit=G.physics.raycast(p.position,direction,length+.045);
      if(hit){p.position.copy(hit.point).addScaledVector(hit.normal,.05);const dot=p.velocity.dot(hit.normal);if(dot<0)p.velocity.addScaledVector(hit.normal,-1.45*dot);if(hit.normal.y>.65){p.velocity.x*=.76;p.velocity.z*=.76;if(Math.abs(p.velocity.y)<.35)p.velocity.y=0;}p.bounces++;if(p.root&&p.bounces<15&&dot<-.55)event('bounce',{id:p.id,type:p.type,ownerId:p.ownerId,surface:hit.surface,position:p.position.clone()});}
      else p.position.addScaledVector(direction,length);
      const floor=G.physics.groundHeight(p.position.x,p.position.z,p.position.y+.1);if(Number.isFinite(floor)&&p.position.y<floor+.045){p.position.y=floor+.045;if(p.velocity.y<0){if(p.root&&!hit&&p.bounces<14&&p.velocity.y<-.55)event('bounce',{id:p.id,type:p.type,ownerId:p.ownerId,surface:G.audio?.surfaceAt?.(p.position)||G.ground?.surfaceAt?.(p.position.x,p.position.z),position:p.position.clone()});p.velocity.y*=-.45;p.velocity.x*=.76;p.velocity.z*=.76;p.bounces++;}}
    }
    if(p.root){p.root.rotation.x+=dt*5;p.root.rotation.z+=dt*3;}
  }
  function nearBomb(){return bomb&&G.player.pos.distanceTo(bomb.position)<2.4&&G.physics.lineOfSight(G.player.eye,bomb.position.clone().add(new T.Vector3(0,.15,0)));}
  function plant() {
    if (bomb || !counts.c4 || busy || !playing()) return;
    const position = G.player.pos.clone();
    position.y = G.physics.groundHeight(position.x,position.z,position.y+.2)+.035;
    const root = new T.Group();
    root.name = 'PRACTICE C4';
    root.position.copy(position);
    world.add(root);
    bomb = {root, instance:attachWorldItem(root,'c4'), position:root.position, remaining:R.bombSeconds, defuse:0, beep:0};
    counts.c4 = 0;
    retire = {id:'c4', t:.65};
    plantT = 0;
    animate(['drop','idle']);
    message('PRACTICE C4 armed · 45 seconds · Hold E nearby to defuse');
    event('plant',{position:position.clone(),practice:true,seconds:R.bombSeconds});
    paint();
  }
  function removeBomb(reason){if(!bomb)return;const current=bomb;bomb=null;current.root.removeFromParent();current.instance.dispose();if(practiceSite)counts.c4=1;event(reason,{position:current.position.clone(),practice:true});}
  function ballisticShieldFire(){
    if(ballisticShieldRaised||ballisticShieldPoseT>0||ballisticShieldReloadT>0||cooldown>0)return false;
    if(ballisticShieldCompanion==='combat_knife')return melee(false);
    const profile=ballisticShieldProfile();
    if(!G.inventory.takeAmmoFor?.(ballisticShieldCompanion,1)){message(profile.name+' empty or not carried · R reloads');event('dry',{weapon:ballisticShieldCompanion});cooldown=.25;return false;}
    const origin=G.player.eye.clone(),direction=new T.Vector3(),rng=G.cpModes.random;
    const spread=CPWeaponRules.prepareAccuracy(profile,G.player,ballisticShieldAccuracy,elapsed,{silenced:!!profile.silenced});
    const hit=CPWeaponRules.firePellets({profile,spread,damage:profile.damage},origin,G.camera.quaternion,T.Vector3,rng,G.combat,direction);
    const muzzle=G.weapon.visualMuzzleWorld?.(new T.Vector3())||origin.clone().addScaledVector(direction,.5),end=hit?.point||origin.clone().addScaledVector(direction,profile.maxDistance);
    if(G.vintageAssets)G.vintageAssets.queueTracer(muzzle,end,ballisticShieldCompanion);
    else if(G.weapon.queueVisualTracer)G.weapon.queueVisualTracer(end);
    else G.fx?.tracer?.(muzzle,end,{includeStart:true,trail:false});
    if(!profile.silenced)G.render?.lightPool?.flash?.(muzzle,0xffb457,25,5,.04);
    const punch=G.cpModes?.utilityFired?.(profile,ballisticShieldAccuracy);
    animate(['shoot','shoot1']);cooldown=profile.cycleTime;
    event('ballisticShieldFire',{origin,weapon:ballisticShieldCompanion,silenced:!!profile.silenced,damage:profile.damage,rangeModifier:profile.rangeModifier,ammo:ballisticShieldAmmo(),spread,punch,accuracy:{...ballisticShieldAccuracy}});return true;
  }

  let ballisticShieldReloadEmpty=false;
  function ballisticShieldReload(){
    if(active!=='ballistic_shield'||ballisticShieldRaised||ballisticShieldPoseT>0||ballisticShieldReloadT>0)return false;
    const ammo=ballisticShieldAmmo(),profile=ballisticShieldProfile();
    if(!ammo||ammo.ammo>=profile.magSize||ammo.reserve<=0)return false;
    ballisticShieldReloadEmpty=ammo.ammo<=0;
    ballisticShieldReloadT=profile.reloadTime;
    animate(['reload'],{duration:ballisticShieldReloadT});return true;
  }
  function primary(){if(!playing()||menuOpen||busy)return false;if(active==='combat_knife')return melee(false);if(['frag_grenade','stun_grenade','smoke_grenade'].includes(active))return throwGrenade(active);if(active==='ballistic_shield')return ballisticShieldFire();if(active==='c4'&&!G.matchRounds){message('Hold fire for 3 seconds in the marked PRACTICE zone');return true;}return false;}
  function secondary(){if(!playing()||menuOpen||busy)return false;if(active==='combat_knife')return melee(true);if(active==='ballistic_shield'){if(ballisticShieldReloadT>0||ballisticShieldPoseT>0)return false;ballisticShieldRaised=!ballisticShieldRaised;ballisticShieldPoseT=1/3;animate(ballisticShieldRaised?['ballistic_shield_up']:['ballistic_shield_down']);event('ballisticShieldToggle',{raised:ballisticShieldRaised});return true;}if(['frag_grenade','stun_grenade','smoke_grenade'].includes(active))return throwGrenade(active);return false;}
  function blocksShot(origin,dir,point){
    if(active!=='ballistic_shield'||!ballisticShieldRaised||!G.player.alive)return false;
    const normal=new T.Vector3();G.camera.getWorldDirection(normal);normal.y=0;if(normal.lengthSq()<.01)return false;normal.normalize();
    const centre=G.player.pos.clone().add(new T.Vector3(0,1.05,0)).addScaledVector(normal,.45),denominator=dir.dot(normal);
    if(denominator>=-.05||origin.clone().sub(centre).dot(normal)<=0)return false;
    const distance=centre.clone().sub(origin).dot(normal)/denominator;if(distance<0||point&&distance>origin.distanceTo(point)+.05)return false;
    const hit=origin.clone().addScaledVector(dir,distance),offset=hit.clone().sub(centre),right=new T.Vector3(normal.z,0,-normal.x);
    if(Math.abs(offset.dot(right))>.46||Math.abs(offset.y)>.65)return false;return {point:hit,normal,dist:distance,surface:'ballistic_shield',enemy:null};
  }
  function occludes(from,to){const segment=to.clone().sub(from),lengthSq=segment.lengthSq();if(lengthSq<1e-6)return false;for(const c of clouds){const radius=c.radius*Math.min(1,c.age/1.2),t=Math.max(0,Math.min(1,c.position.clone().sub(from).dot(segment)/lengthSq));if(from.clone().addScaledVector(segment,t).distanceTo(c.position)<radius*.92)return true;}return false;}
  function enemyBlinded(enemy){return (enemy?.cpBlindRemaining||enemy?.enemy?.cpBlindRemaining||enemy?.owner?.cpBlindRemaining||0)>0;}
  function update(dt){
    if(disposed)return;if(!G.matchRounds)initZone();if(!playing()&&!(G.matchRounds&&G.game?.state==='playing')){paint();return;}dt=Math.max(0,Math.min(dt,.1));elapsed+=dt;cooldown=Math.max(0,cooldown-dt);
    const fire=!!G.input.fire,ads=!!G.input.ads,firePressed=!!G.input.pressed?.('fire'),adsPressed=!!G.input.pressed?.('ads');
    if(!menuOpen&&!busy&&active&&(!G.matchRounds||G.matchRounds.canFight)){if(active==='c4'){if(!G.matchRounds&&fire&&counts.c4&&!bomb&&G.player.onGround!==false&&inPracticeZone()){if(plantT===0){animate(['arm'],{duration:R.plantSeconds});event('plantStart',{practice:true,position:G.player.pos.clone()});}plantT+=dt;if(plantT>=R.plantSeconds)plant();}else plantT=0;}
      else if(active==='combat_knife'){if(ads||adsPressed)secondary();else if(fire||firePressed)primary();}
      else if(isGrenade(active)){
        if(primed&&primed.id===active){
          primed.t+=dt;
          const held=fire||ads;
          if(primed.phase==='pullpin'&&primed.t>=primed.duration){
            if(held){primed.phase='hold';animate(['hold'],{once:false});paint();}
            else releaseGrenade();
          }else if(primed.phase==='hold'&&!held){
            releaseGrenade();
          }
        }else if(!primed&&(firePressed||fire&&!prevFire||adsPressed||ads&&!prevAds)){
          primeGrenade(active);
        }
      }
      else{if(firePressed||fire&&!prevFire)primary();if(adsPressed||ads&&!prevAds)secondary();}}
    else if(primed){primed=null;animate(['idle'],{once:false});}
    else if(active==='ballistic_shield'&&ballisticShieldRaised&&G.matchRounds?.state.phase==='roundEnd'&&G.matchRounds.canReload&&(adsPressed||ads&&!prevAds))secondary();
    prevFire=fire;prevAds=ads;
    if(retire){retire.t-=dt;if(retire.t<=0&&(retire.round||!fire&&!ads)&&!busy){const id=retire.id;retire=null;if(active===id&&playing())returnToCarried();}}
    if(redraw){redraw.t-=dt;if(redraw.t<=0){const id=redraw.id;redraw=null;if(active===id&&counts[id]>0&&playing())animate(['draw'],{duration:DRAW_DURATION});}}
    if(active==='ballistic_shield'){
      if(ballisticShieldAccuracy)CPWeaponRules.recoverAccuracy(ballisticShieldAccuracy,ballisticShieldProfile(),elapsed,fire);
      const rounds=G.matchRounds;
      if(playing()&&!menuOpen&&!busy&&(!rounds||rounds.canReload||rounds.state.phase==='freeze')&&G.input.pressed?.('reload'))ballisticShieldReload();
      if(ballisticShieldReloadT>0){
        const previous=ballisticShieldReloadT, duration=ballisticShieldProfile().reloadTime;
        ballisticShieldReloadT=Math.max(0,ballisticShieldReloadT-dt);
        CPWeaponRules.magazineStages(duration-previous,duration-ballisticShieldReloadT,duration,phase=>event('ballisticShieldReload',{phase,weapon:ballisticShieldCompanion,empty:ballisticShieldReloadEmpty}));
        if(ballisticShieldReloadT===0){G.inventory.reloadAmmoFor?.(ballisticShieldCompanion);ballisticShieldAccuracy=CPWeaponRules.createAccuracy(ballisticShieldProfile());animate(['idle'],{once:false});}
      }
      if(ballisticShieldPoseT>0){ballisticShieldPoseT=Math.max(0,ballisticShieldPoseT-dt);if(ballisticShieldPoseT===0)animate(ballisticShieldRaised?['ballistic_shield_idle']:['idle'],{once:false});}
    }
    for(const enemy of G.enemies.list||[])if(enemy.cpBlindRemaining>0)enemy.cpBlindRemaining=Math.max(0,enemy.cpBlindRemaining-dt);
    for(const p of [...projectiles]){moveProjectile(p,dt);p.remaining-=dt;if(p.remaining<=0)detonate(p);}
    for(const c of [...clouds])updateSmoke(c,dt);
    flashWorld.update(elapsed);
    if(bomb){bomb.remaining-=dt;bomb.beep-=dt;if(bomb.beep<=1e-8){const interval=Math.max(.15,bomb.remaining/R.bombSeconds);
      bomb.beep+=interval;if(bomb.beep<=1e-8)bomb.beep=interval;event('beep',{practice:true,position:bomb.position.clone()});}
      if((heldE||ads&&active==='c4')&&nearBomb()&&G.player.onGround!==false){if(bomb.defuse===0)event('defuseStart',{practice:true,position:bomb.position.clone()});bomb.defuse+=dt;const seconds=G.player.hasDefusalKit?R.defuseKitSeconds:R.defuseSeconds;if(bomb.defuse>=seconds){removeBomb('defused');message(practiceSite?'PRACTICE C4 defused':'PRACTICE C4 defused · Chokepoint mission unchanged');}}
      else bomb.defuse=0;
      if(bomb&&bomb.remaining<=0){const position=bomb.position.clone();removeBomb('bombExploded');blast(position,R.bombDamage,R.bombRadius,'c4');message('PRACTICE C4 detonated');}
    }paint();
  }
  function reset(){ballisticShieldCompanion='kron_p28';++epoch;busy=false;active=null;menuOpen=false;error=null;counts={frag_grenade:1,stun_grenade:2,smoke_grenade:1,c4:1,ballistic_vest:1,vest_helmet:1};cooldown=0;elapsed=0;lastSlash=-99;prevFire=false;prevAds=false;heldE=false;plantT=0;roundPlanting=false;ballisticShieldRaised=false;ballisticShieldReloadT=0;ballisticShieldPoseT=0;ballisticShieldAccuracy=null;retire=null;redraw=null;primed=null;nvg=false;if(nvgLight)nvgLight.intensity=0;flash.reset();flashWorld.reset();
    for(const p of [...projectiles])removeProjectile(p);for(const c of [...clouds])removeCloud(c);removeBomb('reset');for(const enemy of G.enemies?.list||[]){enemy.cpBlindRemaining=0;if(enemy.roundActor)enemy.roundActor.blindedUntil=0;}
    if(G.matchRounds){counts={frag_grenade:0,stun_grenade:0,smoke_grenade:0,c4:0,ballistic_shield:0};}
    else if(G.player){G.player.armor=100;G.player.helmet=true;G.player.hasDefusalKit=true;}paint();
  }
  function keydown(e){if(!playing()||G.matchRounds?.modalOpen||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    if(e.code==='KeyV'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!busy){G.gameplay?.command?.('switch','combat_knife');select('combat_knife');}return;}
    if(e.code==='KeyB'&&!G.matchRounds){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){menuOpen=!menuOpen;paint();}return;}
    if(menuOpen){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','NumpadEnter'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(e.code==='Enter'||e.code==='NumpadEnter'){menuOpen=false;select(definitions[menuIndex][0]);}else menuIndex=(menuIndex+(e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1)+definitions.length)%definitions.length;paint();}return;}
    if(e.code==='KeyQ'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!busy){
      let index=cycle.indexOf(active);
      if(index<0&&nativeBomb())index=cycle.indexOf('combat_knife');
      for(let offset=1;offset<=cycle.length;offset++){
        const id=cycle[(index+offset)%cycle.length];
        if(G.matchRounds?G.matchRounds.canEquip(id):counts[id]!==0){G.gameplay?.command?.('switch',id);select(id);break;}
      }
    }return;}
    if(e.code==='KeyN'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&(!G.matchRounds||G.matchRounds.canEquip('nvg')))toggleNVG();paint();return;}
    if(e.code==='KeyE'&&nearBomb()){e.preventDefault();e.stopImmediatePropagation();heldE=true;}
  }
  function keyup(e){if(e.code==='KeyE')heldE=false;}
  function blur(){heldE=false;plantT=0;prevFire=false;prevAds=false;if(primed){primed=null;animate(['idle'],{once:false});}}
  opener.addEventListener('mousedown',e=>e.stopPropagation());opener.addEventListener('click',()=>{menuOpen=!menuOpen;paint();});
  window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);window.addEventListener('blur',blur);
  const offState=G.events.on('game:state',()=>{if(!playing()){heldE=false;menuOpen=false;plantT=0;primed=null;redraw=null;}paint();});
  const api=G.cpEquipment={get active(){return active;},get busy(){return busy;},get menuOpen(){return menuOpen;},get canFirearms(){return !disposed&&!active&&!busy&&!menuOpen;},get blocksInteract(){return heldE||!!bomb&&!!nearBomb();},select,deactivate,primary,secondary,update,reset,blocksShot,occludes,enemyBlinded,isEnemyBlinded:enemyBlinded,setRoundBombPose,releaseRoundBomb,
    throwRoundGrenade,flashWorld,previewTrajectory,
    get grenadeHolding(){return primed?.phase==='hold';},
    get grenadePrimed(){return !!primed;},
    get playerBlinded(){return personallyImpaired();},
    get practiceFuse(){return bomb?.remaining ?? 0;},
    get practiceDefuseElapsed(){return bomb?.defuse ?? 0;},
    get ballisticShieldCompanion(){return ballisticShieldCompanion;},
    get ballisticShieldSuppressed(){return ballisticShieldCompanion==='rh_45_covert'&&!!ballisticShieldProfile().silenced;},
    get ballisticShieldRaised(){return ballisticShieldRaised;},
    get nightVisionOn(){return nvg;},
    setRoundCounts(grenades){counts.frag_grenade=grenades.frag_grenade;counts.stun_grenade=grenades.stun_grenade;counts.smoke_grenade=grenades.smoke_grenade;paint();},
    state(){return {active,busy:busy,menuOpen,counts:{...counts},armor:G.player?.armor||0,helmet:!!G.player?.helmet,defusal_kit:!!G.player?.hasDefusalKit,nvg,ballisticShieldRaised,ballisticShieldReloadT,ballisticShieldPoseT,ballisticShieldAccuracy:ballisticShieldAccuracy?{...ballisticShieldAccuracy}:null,ballisticShieldCompanion,ballisticShieldAmmo:ballisticShieldAmmo()||null,plantProgress:plantT/R.plantSeconds,practiceZone:zone?.toArray()||null,bomb:bomb?{remaining:bomb.remaining,defuse:bomb.defuse,position:bomb.position.toArray(),practice:true}:null,projectiles:projectiles.map(p=>({id:p.id,type:p.type,position:p.position.toArray(),velocity:p.velocity.toArray(),remaining:p.remaining,bounces:p.bounces})),clouds:clouds.map(c=>({position:c.position.toArray(),remaining:c.remaining,radius:c.radius,age:c.age})),flash:flashState(),error};},
    dispose(){if(disposed)return;reset();disposed=true;++epoch;window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);offState?.();if(zoneRing)disposeMesh(zoneRing);flashWorld.dispose();world.removeFromParent();if(nvgLight)nvgLight.removeFromParent();delete document.body.dataset.cpEquipment;root.remove();flashScreen.remove();nvgScreen.remove();smokeScreen.remove();practicePrompt.remove();},
  };
  reset();return api;
}
if(typeof window!=='undefined')window.CPEquipmentRules=CPEquipmentRules;

export { CPEquipmentRules, installCPEquipment };
