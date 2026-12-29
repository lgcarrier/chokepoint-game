import { CP_WEAPON_DATA } from './arsenal.js';
import { grenadeIds } from '../simulation/equipment.js';
import '../simulation/hit-volumes.js';

function cpPlayerStance(host, player, held, dt) {
  // On the ground the eyes start lowering before the hull changes. In the
  // air it finishes immediately, including a simultaneous jump and duck.
  const crouching = CZ.movement.crouchInput(player, held, dt);
  if (player.crouching === crouching) return 0;
  const rules = CZ.movement;
  const height = crouching ? rules.crouchHeight : rules.standHeight;
  const physics = host.physics, feet = player.pos, candidate = feet.clone();
  if (!player.onGround) {
    candidate.y += crouching ? rules.tuck : -rules.tuck;
    if (!crouching) {
      // At a sill, expand upward only as far as the current floor permits.
      const floor = physics.groundHeight(feet.x, feet.z, feet.y + .001);
      candidate.y = Math.max(candidate.y, floor);
    }
  }
  const clear = physics.canStand ? physics.canStand(candidate, height, .32) :
    !physics.boxes.some(box => !box.bulletOnly && candidate.y < box.max.y &&
      candidate.y + height > box.min.y && candidate.x + .32 > box.min.x &&
      candidate.x - .32 < box.max.x && candidate.z + .32 > box.min.z && candidate.z - .32 < box.max.z);
  if (!clear) return 0;
  const shift = candidate.y - feet.y;
  feet.y = candidate.y;
  player.crouching = crouching;
  return shift;
}

function cpPlayerSpeed(host, player) {
  const item = host.cpEquipment?.active;
  return CZ.movement.speed(item || host.weapon?.profile?.id, player.walking, player.ducking || player.crouching,
    !item && host.cpModes?.scoped, host.cpEquipment?.ballisticShieldRaised);
}


const CPWeaponRules = {
  damageAtDistance(profile,metres){
    const distance=Math.max(0,metres);
    if(distance>profile.maxDistance)return 0;
    if(profile.pellets>1)return profile.damage*Math.max(0,1-distance/profile.maxDistance);
    return profile.damage*Math.pow(profile.rangeModifier??1,distance/(500*.0254));
  },
  startReload(weapon,state,events){
    const profile=weapon.profile;
    if(state.reload||weapon.ammo>=weapon.magSize||weapon.reserve<=0)return false;
    const shells=profile.reloadShell>0,empty=weapon.ammo<=0;
    const duration=shells?profile.reloadStart+profile.reloadShell*Math.min(weapon.magSize-weapon.ammo,weapon.reserve):profile.reloadTime;
    if(!(duration>0))return false;
    state.reload={cp:true,weapon:profile.id,t:0,T:duration,empty,shells,next:shells?profile.reloadStart+profile.reloadShell:duration};
    state.autoReload=-1;
    events.emit('weapon:reload',{weapon:profile.id,phase:'start',empty,duration:shells?profile.reloadStart:duration,totalDuration:duration,shells});
    return true;
  },
  updateReload(weapon,state,events,dt,fire){
    const reload=state.reload;
    if(!reload?.cp)return;
    const stage=(phase,details)=>events.emit('weapon:reload',{weapon:reload.weapon,phase,empty:reload.empty,...details});
    const shellStart=()=>stage('shellStart',{duration:weapon.profile.reloadShell});
    const finish=interrupted=>{
      state.reload=null;state.reloadW=0;state.rackW=0;state.boltLocked=weapon.ammo<=0;
      stage('done',{interrupted});
    };
    // The current shell has not transferred yet when firing interrupts it.
    if(reload.shells&&fire&&weapon.ammo>0){finish(true);return;}
    const previous=reload.t;
    reload.t+=Math.max(0,dt);
    state.reloadW=Math.min(1,reload.t/.3)*Math.min(1,Math.max(0,(reload.T-reload.t)/.25));
    if(reload.shells){
      if(!reload.started&&reload.t+1e-9>=weapon.profile.reloadStart){reload.started=true;shellStart();}
      while(reload.t+1e-9>=reload.next&&weapon.ammo<weapon.magSize&&weapon.reserve>0){
        weapon.ammo++;weapon.reserve--;state.boltLocked=false;
        stage('shell',{duration:weapon.profile.reloadShell,ammo:weapon.ammo,reserve:weapon.reserve});
        reload.next+=weapon.profile.reloadShell;
        if(fire){finish(true);return;}
        if(weapon.ammo<weapon.magSize&&weapon.reserve>0)shellStart();
      }
      if(weapon.ammo>=weapon.magSize||weapon.reserve<=0)finish(false);
    }else{
      this.magazineStages(previous,reload.t,reload.T,stage);
      if(reload.t+1e-9>=reload.T){
        const rounds=Math.min(weapon.magSize-weapon.ammo,weapon.reserve);
        weapon.ammo+=rounds;weapon.reserve-=rounds;finish(false);
      }
    }
  },
  magazineStages(previous,elapsed,duration,emit){
    for(const [phase,fraction] of [['magout',.17],['magin',.62],['bolt',.86]]){
      const threshold=duration*fraction;
      if(previous<threshold && elapsed>=threshold)emit(phase);
    }
  },
  sampleSpread(pellets,spread,rng){
    // FireBullets3 uses triangular samples; buckshot rejects outside a disk.
    let x,y;
    do{x=rng()+rng()-1;y=rng()+rng()-1;}while(pellets>1&&x*x+y*y>1);
    return {x:x*spread,y:y*spread};
  },
  firePellets(weapon,origin,quaternion,Vector,rng,combat,outDirection,match,shooter=match?.human){
    const profile=weapon.cpEffectiveProfile||weapon.profile,pellets=profile?.pellets||1,range=profile?.maxDistance||300;
    const spread=profile?.shotgunSpread??weapon.spread;
    const shot = profile && combat.beginWeaponShot?.(profile);
    const impactGroup = pellets>1 ? shot || {} : undefined;
    const segments = match?.hostageGunfire ? [] : null;
    let result=null;
    for(let pellet=0;pellet<pellets;pellet++){
      let x,y;
      if(profile){
        ({x,y}=CPWeaponRules.sampleSpread(pellets,spread,rng));
      }else{
        const angle=rng()*Math.PI*2,radius=spread*Math.sqrt(rng());
        x=Math.cos(angle)*radius;y=Math.sin(angle)*radius;
      }
      const direction=new Vector(x,y,-1).normalize().applyQuaternion(quaternion);
      if(pellet===0)outDirection.copy(direction);
      const hit=combat.playerShot(origin,direction,{damage:profile?.damage??weapon.damage,range,profile,shot,impactGroup,segments,damageAtDistance:profile?distance=>CPWeaponRules.damageAtDistance(profile,distance):null});
      if(pellet===0)result=hit;
    }
    if (segments) match.hostageGunfire?.(shooter,segments);
    return result;
  },
};

// KickBack coefficients transcribed from the pinned supplied data.
const CP_KICK = {"m10_micro":{"standing":[0.775,0.425,0.2,0.03,3.0,2.75,9.0],"ducking":[0.75,0.4,0.175,0.03,2.75,2.5,10.0],"moving":[0.9,0.45,0.25,0.035,3.5,2.75,7.0],"air":[1.3,0.55,0.4,0.05,4.75,3.75,5.0]},"bauer_s9":{"standing":[0.725,0.375,0.15,0.025,2.75,2.25,9.0],"ducking":[0.7,0.35,0.125,0.025,2.5,2.0,10.0],"moving":[0.8,0.4,0.2,0.03,3.0,2.5,7.0],"air":[1.1,0.5,0.35,0.045,4.5,3.5,6.0]},"rh_sub5":{"standing":[0.25,0.175,0.125,0.02,2.25,1.25,10.0],"ducking":[0.225,0.15,0.1,0.015,2.0,1.0,10.0],"moving":[0.5,0.275,0.2,0.03,3.0,2.0,10.0],"air":[0.9,0.475,0.35,0.0425,5.0,3.0,6.0]},"rh_u45":{"standing":[0.275,0.2,0.15,0.0225,2.5,1.5,10.0],"ducking":[0.25,0.175,0.125,0.02,2.25,1.25,10.0],"moving":[0.55,0.3,0.225,0.03,3.5,2.5,10.0],"air":[0.125,0.65,0.55,0.0475,5.5,4.0,10.0]},"arden_r90":{"standing":[0.3,0.225,0.125,0.02,3.25,1.25,8.0],"ducking":[0.275,0.2,0.125,0.02,3.0,1.0,9.0],"moving":[0.45,0.3,0.2,0.0275,4.0,2.25,7.0],"air":[0.9,0.45,0.35,0.04,5.25,3.5,4.0]},"sentinel_556":{"standing":[0.65,0.35,0.25,0.015,3.5,2.25,7.0],"ducking":[0.6,0.3,0.2,0.0125,3.25,2.0,7.0],"moving":[1.0,0.45,0.28,0.045,3.75,3.0,7.0],"air":[1.2,0.5,0.23,0.15,5.5,3.5,6.0]},"rafale_556":{"standing":[0.625,0.375,0.25,0.0125,3.5,2.25,8.0],"ducking":[0.575,0.325,0.2,0.011,3.25,2.0,8.0],"moving":[1.0,0.45,0.275,0.05,4.0,2.5,7.0],"air":[1.25,0.45,0.22,0.18,5.5,4.0,5.0]},"kz_47":{"standing":[1.0,0.375,0.175,0.0375,5.75,1.75,8.0],"ducking":[0.9,0.35,0.15,0.025,5.5,1.5,9.0],"moving":[1.5,0.45,0.225,0.05,6.5,2.5,7.0],"air":[2.0,1.0,0.5,0.35,9.0,6.0,5.0]},"kestrel_m4":{"standing":[0.65,0.35,0.25,0.015,3.5,2.25,7.0],"ducking":[0.6,0.3,0.2,0.0125,3.25,2.0,7.0],"moving":[1.0,0.45,0.28,0.045,3.75,3.0,7.0],"air":[1.2,0.5,0.23,0.15,5.5,3.5,6.0]},"kron_552":{"standing":[0.625,0.375,0.25,0.0125,4.0,2.25,9.0],"ducking":[0.6,0.35,0.2,0.0125,3.7,2.0,10.0],"moving":[1.0,0.45,0.28,0.04,4.25,2.5,7.0],"air":[1.25,0.45,0.22,0.18,6.0,4.0,5.0]},"bauer_a77":{"standing":[0.625,0.375,0.25,0.0125,3.5,2.25,8.0],"ducking":[0.575,0.325,0.2,0.011,3.25,2.0,8.0],"moving":[1.0,0.45,0.275,0.05,4.0,2.5,7.0],"air":[1.25,0.45,0.22,0.18,5.5,4.0,5.0]},"arden_saw249":{"standing":[0.8,0.35,0.3,0.03,3.75,3.0,9.0],"ducking":[0.75,0.325,0.25,0.025,3.5,2.5,9.0],"moving":[1.1,0.5,0.3,0.06,4.0,3.0,8.0],"air":[1.8,0.65,0.45,0.125,5.0,3.5,8.0]}};
// [power, divisor, additive, maximum, deploy accuracy]. PrimaryAttack computes
// automatic spread before updating accuracy in Fire; that ordering matters.
const CP_AUTO_ACCURACY={m10_micro:[3,200,.6,1.65,.15],bauer_s9:[3,200,.55,1.4,.2],rh_sub5:[2,220.1,.45,.75,0],rh_u45:[2,210,.5,1,0],arden_r90:[2,175,.45,1,.2],sentinel_556:[3,200,.35,1.25,.2],rafale_556:[3,215,.3,1,.2],kz_47:[3,200,.35,1.25,.2],kestrel_m4:[3,220,.3,1,.2],kron_552:[3,220,.3,1,.2],bauer_a77:[3,215,.3,1,.2],arden_saw249:[3,175,.4,.9,.2]};
// [ground scale, air scale, minimum airborne multiplier]. The two R&H
// models keep their zero opening spread only while touching the ground.
const CP_SMG_SPREAD={
  m10_micro:[.03,.375,0], bauer_s9:[.03,.25,0],
  rh_sub5:[.04,.2,.2], rh_u45:[.04,.24,.2],
};
// [initial/max, min, time window, loss factor, stand, crouch, moving, airborne].
const CP_PISTOL_ACCURACY={volk_9x19:[.9,.6,.325,.275,.1,.075,.165,1],rh_45_covert:[.92,.6,.3,.275,.1,.08,.225,1.2],kron_p28:[.9,.6,.325,.3,.15,.075,.255,1.5],falcon_50:[.9,.55,.4,.35,.13,.115,.25,1.5],moretti_twin_40:[.88,.55,.325,.275,.1,.08,.175,1.3],arden_57:[.92,.725,.275,.25,.15,.075,.255,1.5]};
function automaticAccuracy([power,divisor,additive,maximum,initial],shots){
  return shots===0?initial:Math.min(maximum,Math.pow(shots,power)/divisor+additive);
}
Object.assign(CPWeaponRules,{
  createAccuracy({id}){
    const autoSniper=id==='rh_308_auto'||id==='kron_550_dmr';
    const accuracy=CP_AUTO_ACCURACY[id]?.[4]??CP_PISTOL_ACCURACY[id]?.[0]??(autoSniper ? .98 : 0);
    return {accuracy,shots:0,lastShot:null,direction:0,releaseAt:null,nextDecrease:0};
  },
  reloadedAccuracy(profile,previous){
    if (profile.id==='kron_550_dmr' && previous) return previous;
    return CPWeaponRules.createAccuracy(profile);
  },
  decayPunch(punch,dt){const length=Math.hypot(punch.x,punch.y),remaining=Math.max(0,length-(10+length*.5)*dt);if(!remaining){punch.x=punch.y=0;}else if(length){punch.x*=remaining/length;punch.y*=remaining/length;}},
  recoverAccuracy(state,profile,time,held){
    // Finish the released interval even if the next update is a trigger press.
    if(state.releaseAt===null){
      if(held)return;
      state.releaseAt=time;
      state.shots=Math.min(15,state.shots);
      state.nextDecrease=time+.4;
    }
    const pistol=CP_PISTOL_ACCURACY[profile.id];
    if(pistol){
      state.shots=0;
      // Always start from the last shot so preview and simulation ticks cannot
      // credit the same time twice.
      if(state.lastShot!==null){
        state.accuracyAfterShot??=state.accuracy;
        const gain=Math.max(0,time-state.lastShot-pistol[2])*pistol[3];
        state.accuracy=Math.min(pistol[0],state.accuracyAfterShot+gain);
      }
    }else if(state.shots>0&&time+1e-9>=state.nextDecrease){
      // Catch up every elapsed step without moving the schedule to this frame.
      const steps=Math.min(state.shots,1+Math.floor((time-state.nextDecrease+1e-9)/.0225));
      state.shots-=steps;
      state.nextDecrease+=steps*.0225;
      const automatic=CP_AUTO_ACCURACY[profile.id];
      if(automatic)state.accuracy=automaticAccuracy(automatic,state.shots);
    }
    if(held)state.releaseAt=null;
  },
  prepareAccuracy(profile,player,state,time,mode={}){
    if(state.releaseAt!==null)CPWeaponRules.recoverAccuracy(state,profile,time,true);
    const id=profile.id,air=player.onGround===false,speed=(player.speed??Math.hypot(player.vel?.x||0,player.vel?.z||0))/.0254,crouch=!!player.crouching;
    let accuracy=state.accuracy,spread=0;const pistol=CP_PISTOL_ACCURACY[id],automatic=CP_AUTO_ACCURACY[id];
    if(pistol){
      let factors=pistol.slice(4);
      if(id==='volk_9x19'&&mode.burst)factors=[.3,.095,.185,1.2];
      if(id==='rh_45_covert'&&mode.silenced)factors=[.15,.125,.25,1.3];
      spread=factors[air?3:speed>0?2:crouch?1:0]*(1-accuracy);
      // Rapid taps still penalize the following shot. Recovery was applied
      // before this shot only if the trigger had actually been released.
      if(state.lastShot!==null){
        const loss=Math.max(0,pistol[2]-(time-state.lastShot))*pistol[3];
        state.accuracy=Math.max(pistol[1],accuracy-loss);
      }
      state.accuracyAfterShot=state.accuracy;
    }else if(automatic){
      const smg=CP_SMG_SPREAD[id];
      if(smg){
        const [groundScale,airScale,airMinimum]=smg;
        spread=air?airScale*Math.max(accuracy,airMinimum):groundScale*accuracy;
      }else if(id==='arden_r90')spread=(air?.3:speed>170?.115:.045)*accuracy;
      else{
        const config={sentinel_556:[.04,.3,.07,.0375],rafale_556:[.03,.3,.07,.02],kz_47:[.04,.4,.07,.0275],kestrel_m4:[.035,.4,.07,mode.silenced?.025:.02],kron_552:[.035,.45,.075,.02],bauer_a77:[.035,.4,.07,.02],arden_saw249:[.045,.5,.095,.03]}[id];
        spread=air?config[0]+config[1]*accuracy:speed>140?config[0]+config[2]*accuracy:config[3]*accuracy;
        if(id==='rafale_556'&&!mode.burst)spread+=.01;
      }
      state.accuracy=automaticAccuracy(automatic,state.shots+1);
    }else if(id==='apex_338')spread=(air?.85:speed>140?.25:speed>10?.1:crouch?0:.001)+(mode.scope?0:.08);
    else if(id==='bauer_recon')spread=(air?.2:speed>170?.075:crouch?0:.007)+(mode.scope?0:.025);
    else if(id==='rh_308_auto'||id==='kron_550_dmr'){
      const elapsed=state.lastShot===null?null:time-state.lastShot;
      accuracy=elapsed===null?.98:Math.min(.98,id==='rh_308_auto'?.55+.3*elapsed:.65+.35*elapsed);
      state.accuracy=accuracy;
      if(id==='rh_308_auto')spread=(air?.45:speed>0?.15:crouch?.035:.055)*(1-accuracy);
      else spread=air?.45*(1-accuracy):speed>0?.15:(crouch?.04:.05)*(1-accuracy);
      // Recovery narrows the shot group, never the penalty for firing from the hip.
      if(!mode.scope)spread+=.025;
    }else spread=profile.shotgunSpread||0;
    state.shots++;state.lastShot=time;state.releaseAt=null;return spread;
  },
  recoil(profile,player,state,punch,rng){
    const id=profile.id,table=CP_KICK[id];
    if(table){
      const moving=(player.speed||0)>0,air=player.onGround===false;
      const airFirst=['m10_micro','bauer_s9','rh_sub5','rh_u45','arden_r90','arden_saw249'].includes(id);
      const stance=airFirst?(air?'air':moving?'moving':player.crouching?'ducking':'standing'):(moving?'moving':air?'air':player.crouching?'ducking':'standing');
      const [up,side,upMod,sideMod,upMax,sideMax,change]=table[stance],n=state.shots;
      punch.x=Math.max(-upMax,punch.x-up-(n===1?0:n*upMod));
      punch.y=Math.max(-sideMax,Math.min(sideMax,punch.y+(state.direction?1:-1)*(side+(n===1?0:n*sideMod))));
      if(Math.floor(rng()*(change+1))===0)state.direction=1-state.direction;
    }else if(id==='moretti_12g'||id==='moretti_auto12'){
      const range=id==='moretti_12g'?(player.onGround===false?[8,11]:[4,6]):(player.onGround===false?[7,10]:[3,5]);
      punch.x-=range[0]+Math.floor(rng()*(range[1]-range[0]+1));
    }else if(id==='rh_308_auto'||id==='kron_550_dmr'){
      punch.x-=.75+rng()*(id==='rh_308_auto'?1:.5)+punch.x*.25;punch.y+=rng()*1.5-.75;
    }else punch.x-=2;
  },
});

CPWeaponRules.previewSpread=(profile,player,state,time,mode)=>CPWeaponRules.prepareAccuracy(profile,player,{...state},time,mode);


const CPCombatRules={
  hitgroupScale(group){return group==='head'?4:group==='stomach'?1.25:group==='leftleg'||group==='rightleg'||group==='legs'?.75:1;},
  applyArmor(damage,armor,ratio,hitgroup='chest',helmet=false){
    const value=Math.max(0,damage),available=Math.max(0,armor||0),protectedPart=!['leftleg','rightleg','legs'].includes(hitgroup)&&(hitgroup!=='head'||helmet);
    if(!available||!protectedPart)return {healthDamage:value,armorLeft:available,armorDamage:0};
    const health=value*Math.max(0,Math.min(1,ratio)),cost=(value-health)*.5;
    if(cost>available)return {healthDamage:Math.max(0,value-available*2),armorLeft:0,armorDamage:available};
    return {healthDamage:health,armorLeft:available-cost,armorDamage:cost};
  },
  material(surface){return ({metal:[.15,.2],concrete:[.25,.5],grate:[.5,.4],vent:[.5,.45],tile:[.65,.3],computer:[.4,.45],wood:[1,.6]})[surface]||[1,.5];},
};
function typedArmor(damage,armor,ratio,hitgroup,helmet,type){
  // Blasts always reach the vest. The last armor point still prevents two HP.
  const blast=type==='frag_grenade'||type==='explosion'||type==='c4';
  return CPCombatRules.applyArmor(damage,armor,ratio,blast?'generic':hitgroup,helmet);
}

function bulletExit(physics,hit,dir,budget){
  if(!(budget>0))return null;
  const epsilon=.001;
  if(hit.box){
    const b=hit.box;let leave=Infinity;
    for(const axis of ['x','y','z'])if(Math.abs(dir[axis])>1e-9){const t=((dir[axis]>0?b.max[axis]:b.min[axis])-hit.point[axis])/dir[axis];if(t>=0)leave=Math.min(leave,t);}
    return leave<=budget&&leave>epsilon?{point:hit.point.clone().addScaledVector(dir,leave+epsilon),thickness:leave}:null;
  }
  // A trace from just inside must find an oppositely facing exit, rather
  // than blindly teleporting penetrationPower units through arbitrary solids.
  const inside=hit.point.clone().addScaledVector(dir,epsilon),exit=physics.raycast(inside,dir,budget,true);
  if(!exit||!exit.tri||exit.normal.dot(dir)<=.001||exit.surface!==hit.surface)return null;
  return {point:exit.point.clone().addScaledVector(dir,epsilon),thickness:exit.dist+epsilon};
}

// One player pellet, including any verified exits through thin cover. The
// host owns actor lookup, damage and effects. Smoke limits sight, not flight.
export function tracePlayerPellet(physics, origin, dir, profile, options, {
  raycastActors, actorHit, worldHit, diagnostics,
}) {
  let start=origin.clone(), remaining=options.range??profile.maxDistance, total=0;
  let multiplier=1, power=profile.penetrationPower||0, last=null;
  const iterations=profile.penetrationCount||1;
  const trace=diagnostics ? [] : null;
  for (let pass=0;pass<iterations && remaining>0;pass++) {
    const wall=physics.raycast(start,dir,remaining);
    const enemy=raycastActors(start,dir,wall?wall.dist:remaining,origin);
    const segment=enemy?enemy.dist:wall?wall.dist:remaining;
    total+=segment;
    if (enemy) {
      const base=(options.damageAtDistance?options.damageAtDistance(total):CPWeaponRules.damageAtDistance(profile,total))*multiplier;
      last=actorHit(enemy,base,total,pass>0);
      options.segments?.push({from:start,to:last?.shield?.point ?? enemy.point ?? start.clone().addScaledVector(dir,segment)});
      break;
    }
    // Record open air only. A verified exit starts a separate segment,
    // while a stopped bullet cannot frighten someone beyond the wall.
    options.segments?.push({from:start,to:wall?.point ?? start.clone().addScaledVector(dir,segment)});
    if (!wall) break;
    last={point:wall.point,normal:wall.normal,dist:total,surface:wall.surface,enemy:null,dir,from:'player',impactGroup:options.impactGroup};
    worldHit(last);
    const [powerScale,damageScale]=CPCombatRules.material(wall.surface);
    power=Math.floor(power*powerScale);
    if (pass+1>=iterations || total>(profile.penetrationDistance||0)) {
      if (diagnostics) diagnostics.blocked++;
      break;
    }
    const exit=bulletExit(physics,wall,dir,power*.0254);
    trace?.push({surface:wall.surface,distance:total,powerUnits:power,thickness:exit?.thickness??null,penetrated:!!exit});
    if (!exit) {
      if (diagnostics) diagnostics.blocked++;
      break;
    }
    if (diagnostics) diagnostics.penetrations++;
    total+=exit.thickness;
    remaining=Math.max(0,(remaining-segment)*.5-exit.thickness);
    multiplier*=damageScale;
    start=exit.point;
  }
  if (diagnostics) diagnostics.lastShot={trace,distance:total,hitEnemy:!!last?.enemy};
  return last;
}

function installCPCombat(G){
  if(!G.combat||!G.cp?.equipWeapon||!G.weapon?.profile||G.cp.diagnostics.fallback||G.cp.diagnostics.disabled)return;
  const combat=G.combat,originalMethods={playerShot:combat.playerShot,enemyShot:combat.enemyShot,reset:combat.reset},originalPlayerShot=combat.playerShot.bind(combat),originalEnemyShot=combat.enemyShot.bind(combat);
  let disposed=false;
  const diagnostics={shots:0,penetrations:0,blocked:0,lastShot:null};
  const plating=new WeakMap();
  let practiceStats = {};
  combat.beginWeaponShot = profile => {
    if (!globalThis.CZ?.beginWeaponShot) return null;
    const rounds = G.matchRounds;
    if (rounds && (!rounds.canFight || !rounds.human)) return null;
    const records = rounds ? (rounds.state.weaponStats[rounds.statsOwner ?? rounds.human.id] ||= {}) : practiceStats;
    return CZ.beginWeaponShot(records, profile, profile.scope ?? G.cpModes?.scoped, profile.silenced,
      G.cpEquipment?.playerBlinded || (rounds && rounds.human.blindedUntil > rounds.state.elapsed));
  };
  // The native player:hit event fires synchronously from player.damage.
  // Preserve the gear at contact even when the same hit exhausts its armor.
  let currentHit=null;
  function applyPlayerHit(player,result,fromPos,hitgroup,helmet){
    const previous=currentHit;
    currentHit={hitgroup,helmet,armorDamage:result.armorDamage};
    try{player.damage(result.healthDamage,fromPos);}
    finally{currentHit=previous;}
  }
  function damagePlayer(damage,fromPos,{armorRatio=.5,hitgroup='generic',type='bullet',ownerId,blind,humanThrow}={}){
    if(G.matchRounds)return G.matchRounds.damageHuman(damage,fromPos,{armorRatio,hitgroup,type,ownerId,blind,humanThrow});
    const player=G.player;if(!player?.alive)return false;
    const helmet=!!player.helmet;
    const result=typedArmor(damage,player.armor||0,armorRatio,hitgroup,helmet,type);
    if(!player.invulnerable){player.armor=result.armorLeft;if(!player.armor)player.helmet=false;}
    applyPlayerHit(player,result,fromPos,hitgroup,helmet);return result;
  }
  function damageEnemy(enemy,damage,point,dir,hitgroup='chest',options={}){
    const {armorRatio=.5,type='bullet',weapon,ownerId}=typeof options==='number'?{armorRatio:options}:options;
    if(enemy.roundActor)return G.matchRounds.damageActor(enemy.roundActor,damage,{...options,armorRatio,hitgroup,type,weapon,ownerId});
    if(!plating.has(enemy))plating.set(enemy,{armor:100,helmet:true});
    const gear=plating.get(enemy),group=hitgroup==='weak'?'head':hitgroup==='body'?'chest':hitgroup;
    const result=typedArmor(damage*CPCombatRules.hitgroupScale(group),gear.armor,armorRatio,group,gear.helmet,type);
    gear.armor=result.armorLeft;enemy.cpArmor=gear.armor;enemy.cpHelmet=gear.helmet&&gear.armor>0;
    const before = enemy.hp ?? enemy.health;
    const killed = enemy.damage(result.healthDamage,point,dir,group==='head'?'weak':'body') === true;
    if (!G.matchRounds && Number.isFinite(before) && type !== 'c4')
      globalThis.CZ?.recordWeaponDamage?.(practiceStats, weapon || type, Math.min(before,result.healthDamage),
        killed, group === 'head' && type === 'bullet', options.shot);
    return killed;
  }
  const exitFor=(hit,dir,budget)=>bulletExit(G.physics,hit,dir,budget);
  combat.playerShot=function(origin,dir,options={}){
    const profile=options.profile||G.weapon?.profile;
    if(!profile)return originalPlayerShot(origin,dir,options);
    diagnostics.shots++;combat.stats.shots++;
    return tracePlayerPellet(G.physics,origin,dir,profile,options,{
      diagnostics,
      raycastActors:(start,dir,limit,eye)=>G.enemies.raycast(start,dir,limit,eye),
      worldHit:hit=>G.events.emit('impact',hit),
      actorHit(enemy,base,total,wallbang){
        combat.stats.hits++;
        const killed=damageEnemy(enemy.enemy,base,enemy.point,dir,enemy.hitgroup||(enemy.part==='weak'?'head':'chest'),{armorRatio:profile.armorRatio,weapon:profile.id,shot:options.shot,wallbang});
        const last={point:enemy.point,normal:enemy.normal||dir.clone().negate(),dist:total,surface:'enemy',enemy:enemy.enemy,part:enemy.part,dir,from:'player',killed,impactGroup:options.impactGroup};
        // Practice plates score as actors but sound and spark like their material.
        const material=enemy.enemy.practiceSurface;
        G.events.emit('impact',material?{...last,enemy:null,surface:material,practicePlate:material==='metal'}:last);
        if(!G.matchRounds?.isFriendly(enemy.enemy.roundActor||{}))G.events.emit('player:hitEnemy',{enemy:enemy.enemy,part:enemy.part,killed,weak:enemy.part==='weak'});
        return last;
      },
    });
  };
  function practiceContact(player,start,dir,limit,eye){
    const body={position:player.pos,alive:true,crouching:player.crouching,yaw:(player.yaw??0)+Math.PI,isVip:player.isVip};
    const hit=CZ.firstBodyOnRay(start,dir,limit,[body],null,false,null,eye);
    return hit && {distance:hit.dist,group:hit.part==='leg'?'legs':hit.part};
  }
  combat.enemyShot=function(origin,dir,options={}){
    const profile=CP_WEAPON_DATA.guns.kz_47,player=G.player;
    if(!player?.alive)return originalEnemyShot(origin,dir,options);
    let start=origin.clone(),remaining=options.range??200,total=0,multiplier=1,power=profile.penetrationPower;
    for(let pass=0;pass<profile.penetrationCount&&remaining>0;pass++){
      const wall=G.physics.raycast(start,dir,remaining);
      const hit=practiceContact(player,start,dir,wall?wall.dist:remaining,origin);
      if(hit){
        const {distance,group}=hit,point=start.clone().addScaledVector(dir,distance);
        const ballistic_shield=G.cpEquipment?.blocksShot?.(origin,dir,point);
        if(ballistic_shield){G.events.emit('impact',{...ballistic_shield,enemy:null,dir,from:'enemy'});return false;}
        const damage=CPWeaponRules.damageAtDistance({...profile,damage:options.damage??profile.damage},total+distance)*multiplier*CPCombatRules.hitgroupScale(group);
        const helmet=!!player.helmet;
        const result=CPCombatRules.applyArmor(damage,player.armor||0,profile.armorRatio,group,helmet);
        if(!player.invulnerable){player.armor=result.armorLeft;if(!player.armor)player.helmet=false;}
        applyPlayerHit(player,result,origin,group,helmet);return true;
      }
      if(!wall)return false;
      total+=wall.dist;G.events.emit('impact',{...wall,enemy:null,dir,from:'enemy'});
      const [powerScale,damageScale]=CPCombatRules.material(wall.surface);power=Math.floor(power*powerScale);
      if(pass+1>=profile.penetrationCount||total>profile.penetrationDistance)return false;
      const exit=exitFor(wall,dir,power*.0254);if(!exit)return false;
      total+=exit.thickness;remaining=Math.max(0,(remaining-wall.dist)*.5-exit.thickness);multiplier*=damageScale;start=exit.point;
    }
    return false;
  };
  const api=G.cpCombat={...CPCombatRules,damageEnemy,damagePlayer,typedArmor,exitFor,diagnostics,get practiceStats(){return practiceStats;},get currentHit(){return currentHit;},reset(){practiceStats={};for(const enemy of G.enemies.list||[])plating.delete(enemy);},update(){},dispose(){if(disposed)return;disposed=true;delete combat.beginWeaponShot;Object.assign(combat,originalMethods);if(G.cpCombat===api)delete G.cpCombat;}};
  const resetCombat=combat.reset.bind(combat);combat.reset=()=>{resetCombat();api.reset();};return api;
}


export const scopeLevels={apex_338:[40,10],bauer_recon:[40,15],rh_308_auto:[40,15],kron_550_dmr:[40,15],bauer_a77:[55],kron_552:[55]};

// Sight motion uses a linear clock so releasing the button partway through
// a raise retraces the same arc. Only the presentation weight is eased.
export const stepAim=(linear,held,dt)=>Math.min(1,Math.max(0,linear+(held ? dt : -dt)/.18));
export const aimWeight=x=>x*x*x*(x*(6*x-15)+10);
export const requiresAimedScope=id=>id==='bauer_a77'||id==='kron_552';
export const isSniper=id=>!!scopeLevels[id] && !requiresAimedScope(id);
export const suppressorDuration=id=>id==='rh_45_covert' ? 3 : id==='kestrel_m4' ? 2 : 0;
export const aimFov=52, aimSensitivity=.6;

// Scope data uses the horizontal angle of a 4:3 view. Preserve its vertical
// framing on wide screens and compare image size against the user's FOV.
const halfTangent=degrees=>Math.tan(degrees*Math.PI/360);
export function scopeFov(id,level) {
  const angle=scopeLevels[id]?.[level-1];
  return angle ? 360/Math.PI*Math.atan(.75*halfTangent(angle)) : null;
}
export const scopeZoomLabel=(base,fov)=>(halfTangent(base)/halfTangent(fov)).toFixed(2)+'×';

// The open optics start in ADS. Preserve apparent motion at screen center
// as the field narrows. Snipers keep their stepped look speeds.
export function sightLookScale(id,level,fallback) {
  const angle=scopeLevels[id]?.[level-1];
  if (!angle) return fallback;
  return requiresAimedScope(id) ? aimSensitivity*.75*halfTangent(angle)/halfTangent(aimFov) : angle/90*1.2;
}
export const showHipCrosshair=(ads=0,scope=0)=>!scope && ads<=.65;
// These drawings have no central front post. The green dot gives way to
// the optical reticle when the A-77 or 552 zooms.
export const showAimDot=(id,ads,scope)=>!scope && !showHipCrosshair(ads) &&
  (requiresAimedScope(id) || id==='moretti_twin_40' || id==='bauer_s9');
export const lowAmmoLimit=magSize=>Math.max(1,Math.floor(magSize*.2));

// The item in hand decides the shape. A zero-spread gun still has four bars.
export function reticleType(item, companion) {
  if (item === 'ballistic_shield') item = companion;
  if (item === 'combat_knife') return 'dot';
  if (grenadeIds.has(item)) return 'grenade';
  if (item === 'c4' || item === 'defuse') return 'none';
  return 'dynamic';
}

// Use a copy of the current shot history. Inspecting a sight must never
// advance the actor's accuracy clock or reveal it in a public snapshot.
export function actorCrosshairSpread(actor,time) {
  const id=actor.weapon, profile=CP_WEAPON_DATA.guns[id];
  if (!profile) return null;
  const ammo=actor.ammo?.[id];
  return CPWeaponRules.previewSpread(profile,actor,
    actor.accuracy?.[id] ?? CPWeaponRules.createAccuracy(profile),time,
    {scope:actor.scoped,silenced:ammo?.silenced,burst:actor.human!==false && ammo?.burst});
}

export function crosshairGap(spread,fov,height,sprinting=false) {
  if (!Number.isFinite(spread)) return 8; // Fallback when a gun preview is unavailable.
  // Pellets travel along (x, y, -1), so spread is already a tangent.
  const pixels=spread*height/(2*halfTangent(fov));
  return Math.round(Math.max(4,Math.min(70,pixels+4+(sprinting ? 10 : 0)))*2)/2;
}

export function weaponModeProfile(base, r, following=false) {
  const changes={};
  if(r.silenced){if(base.id==='rh_45_covert')changes.damage=30;else if(base.id==='kestrel_m4'){changes.damage=33;changes.rangeModifier=.95;}}
  if(r.burst&&(base.id==='volk_9x19'||base.id==='rafale_556')){changes.cycleTime=base.id==='volk_9x19'?.5:.55;changes.trigger='auto';if(base.id==='rafale_556')changes.damage=34;}
  if(r.scope&&(base.id==='bauer_a77'||base.id==='kron_552'))changes.cycleTime=.135;
  if(following){if(base.id==='volk_9x19'){changes.damage=25;changes.rangeModifier=.9;}else if(base.id==='rafale_556'){changes.damage=30;changes.rangeModifier=.96;}}
  return Object.freeze({...base,...changes,silenced:r.silenced,burst:r.burst,scope:r.scope});
}

function installCPFireModes(G){
  const weapon=G.weapon;if(!weapon?.profile)return;
  const records=new Map(),profiles=new WeakMap(),punch={x:0,y:0};let time=0,current=null,accuracy=null,transition=null,queue=[],following=false,burstSpread=0,secondaryAt=0,wasSecondary=false,disposed=false,resume=null,scopeViewActive=false,normalViewFov=null;
  const sourceFov=(id,level)=>scopeLevels[id]?.[level-1]||null;
  const supported=id=>id==='volk_9x19'||id==='rafale_556'||id==='rh_45_covert'||id==='kestrel_m4'||!!scopeLevels[id];
  const aimingThroughScope=()=>!!G.input?.ads&&(weapon.ads||0)>=.95&&weapon.state!=='reloading';
  // Weapon spread and camera recoil share an isolated stream. Cosmetic shell
  // ejection, muzzle flashes and atlas loading cannot advance a shot's RNG.
  const rng=G.weaponRandom ?? G.rng?.fork?.() ?? Math.random;
  function record(id=weapon.profile?.id){if(!id)return {burst:false,silenced:false,scope:0};if(!records.has(id))records.set(id,{burst:false,silenced:false,scope:0});return records.get(id);}
  function scopeEvent(manual=false){const r=record(),fov=scopeFov(weapon.profile.id,r.scope);G.events.emit('weapon:scope',{level:r.scope,fov,sourceFov:sourceFov(weapon.profile.id,r.scope),kind:['bauer_a77','kron_552'].includes(weapon.profile.id)?'rifle':'sniper',manual});
    // A bolt shot fires after player-camera update: change projection with the
    // mask in that same frame, instead of showing the gun at sniper magnification.
    if(normalViewFov!==null&&G.camera){G.camera.fov=fov??normalViewFov;G.camera.updateProjectionMatrix();}
  }
  function cancel(){
    queue=[];transition=null;resume=null;following=false;delete weapon.cpEffectiveProfile;
    if(current&&records.has(current)){records.get(current).scope=0;G.events.emit('weapon:scope',{level:0,fov:null});}
    secondaryAt=time;wasSecondary=!!G.input?.ads;
  }
  function sync(){const id=weapon.profile?.id;if(id!==current){cancel();current=id;accuracy=id?CPWeaponRules.createAccuracy(weapon.profile):null;if(id)G.events.emit("weapon:mode",{phase:"done",mode:"equipped",enabled:record(id).silenced,silenced:record(id).silenced,duration:0});}}
  function effectiveProfile(base=weapon.profile){
    const r=record(base.id),key=[r.burst,r.silenced,r.scope,following].join("|");let cache=profiles.get(base);if(!cache){cache=new Map();profiles.set(base,cache);}if(cache.has(key))return cache.get(key);
    const result=weaponModeProfile(base,r,following);
    cache.set(key,result);return result;
  }
  function changeMode(){
    sync();
    const prepareAtSpawn = G.matchRounds?.state?.phase === 'freeze' &&
      !G.matchRounds.modalOpen && G.inventory?.canHandle;
    if(disposed||!current||!supported(current)||transition||time+1e-9<secondaryAt||weapon.state==='reloading'||queue.length||G.cpEquipment?.active||!G.player?.alive||G.game?.state!=='playing'||G.inventory&&!G.inventory.canFire&&!prepareAtSpawn)return false;
    if(scopeLevels[current] && G.inventory?.canAim===false)return false;
    // The open rifle scopes remain visible: zoom only while the player is
    // actually looking through one. Rejected hip presses consume no cooldown.
    if(requiresAimedScope(current)&&!aimingThroughScope())return false;
    const r=record();secondaryAt=time+.3;
    if(current==='volk_9x19'||current==='rafale_556'){
      r.burst=!r.burst;G.events.emit('weapon:mode',{phase:'done',mode:'burst',enabled:r.burst,duration:0});
    }else if(current==='rh_45_covert'||current==='kestrel_m4'){
      const duration=suppressorDuration(current),enabled=!r.silenced;
      transition={until:time+duration,duration,enabled,id:current};
      G.events.emit('weapon:mode',{phase:'start',mode:'silencer',enabled,duration,clip:enabled?'add_silencer':'detach_silencer'});
    }else{r.scope=((resume??r.scope)+1)%(scopeLevels[current].length+1);resume=null;scopeEvent(true);}
    return true;
  }
  function secondary(){return isSniper(weapon.profile?.id) && changeMode();}
  function extra(){G.gameplay?.command?.('mode',weapon.profile?.id);return changeMode();}
  function update(dt, substep=0){
    if(disposed)return;time+=Math.max(0,dt);sync();
    if(!G.player?.alive||G.game?.state==='title'){cancel();punch.x=punch.y=0;return;}
    CPWeaponRules.decayPunch(punch,dt);
    if(G.cpEquipment?.active){queue=[];transition=null;resume=null;wasSecondary=!!G.input?.ads;return;}
    if(!weapon.profile)return;
    // The shop, equipment panel and objective actions hide the sight. Leave
    // magnification with it, including any delayed bolt return.
    if((record().scope||resume) && (G.inventory?.canAim===false ||
        (requiresAimedScope(current)&&!aimingThroughScope()))){
      record().scope=0;resume=null;scopeEvent();
    }
    if(accuracy)CPWeaponRules.recoverAccuracy(accuracy,weapon.profile,time,!!G.input?.fire||queue.length>0);
    if(transition&&time+1e-9>=transition.until){const completed=transition;transition=null;record(completed.id).silenced=completed.enabled;G.events.emit('weapon:mode',{phase:'done',mode:'silencer',enabled:completed.enabled,duration:0});}
    // Held fire carries the fractional tick between shots. Restore the sight
    // on the same deadline as the next shot, before computing its spread.
    if(resume&&weapon.cycleReady(current)){record().scope=resume;resume=null;scopeEvent();}
    const pressed=!!G.input?.ads,edge=substep===0&&!!G.input?.pressed?.('ads');if((pressed&&!wasSecondary||edge)&&!G.cpEquipment?.active)secondary();wasSecondary=pressed;
    weapon.cpEffectiveProfile=effectiveProfile();
    if(accuracy)weapon.spread=CPWeaponRules.previewSpread?.(weapon.profile,G.player,accuracy,time,record())??weapon.spread;
  }
  function prepareShot(){
    sync();const base=weapon.profile,r=record();weapon.cpEffectiveProfile=effectiveProfile(base);
    if(following)weapon.spread=current==='volk_9x19'?.05:burstSpread;
    else{weapon.spread=CPWeaponRules.prepareAccuracy(base,G.player,accuracy,time,r);burstSpread=weapon.spread;}
  }
  function fired(){
    if(!weapon.profile)return;
    const before={...punch},r=record();
    if(!following)CPWeaponRules.recoil(weapon.profile,G.player,accuracy,punch,rng);
    // A shot immediately changes both visible sight and the next bullet ray.
    if(G.camera){G.camera.rotation.x-=(punch.x-before.x)*Math.PI/180;G.camera.rotation.y+=(punch.y-before.y)*Math.PI/180;G.camera.updateMatrixWorld(true);}
    if(!following&&r.burst&&(current==='volk_9x19'||current==='rafale_556'))queue=current==='volk_9x19'?[time+.1,time+.2]:[time+.05,time+.15];
    if(!following&&r.scope&&(current==='apex_338'||current==='bauer_recon')){
      resume=r.scope;r.scope=0;scopeEvent();
      weapon.spread=CPWeaponRules.previewSpread(weapon.profile,G.player,accuracy,time,r);
    }
  }
  function flushBurst(){
    if(disposed||!queue.length)return;
    if(!G.player?.alive||weapon.state==='reloading'||G.cpEquipment?.active||G.inventory&&!G.inventory.canFire){queue=[];return;}
    while(queue.length&&time+1e-9>=queue[0]){
      queue.shift();if(weapon.ammo<=0){queue=[];break;}
      following=true;try{weapon.cpFireRound?.();}finally{following=false;weapon.cpEffectiveProfile=effectiveProfile();}
    }
  }
  function camera(){
    if(disposed||!G.player?.alive||(!weapon.profile&&!G.cpEquipment?.active))return;
    if(G.cpEquipment?.active&&G.cpEquipment.active!=='ballistic_shield')return;
    G.camera.rotation.x-=punch.x*Math.PI/180;G.camera.rotation.y+=punch.y*Math.PI/180;
    if(G.cpEquipment?.active==='ballistic_shield'){G.camera.updateMatrixWorld(true);return;}
    const r=record(),fov=scopeFov(weapon.profile.id,r.scope);
    if(fov&&G.camera.fov!==fov){G.camera.fov=fov;G.camera.updateProjectionMatrix();}
    G.camera.updateMatrixWorld(true);
  }
  const modes=G.cpModes={random:rng,secondary,extra,update,effectiveProfile,prepareShot,fired,flushBurst,camera,cancel,
    get time(){return time;},
    get silenced(){return !!records.get(weapon.profile?.id)?.silenced;},
    get burst(){return !!records.get(weapon.profile?.id)?.burst;},
    get silencerProgress(){return transition ? Math.max(0, Math.min(1,1-(transition.until-time)/transition.duration)) : null;},
    restoreSilencer(enabled,id='kestrel_m4'){record(id).silenced=enabled;},
    restoreReplay(self){
      if(!G.gameplay?.playback||!weapon.profile)return;
      sync();
      punch.x=self.recoil[0];punch.y=self.recoil[1];
      const r=record();
      r.burst=self.burst;r.silenced=self.silenced;
      r.scope=sourceFov(current,self.scope)?self.scope:0;
      if(r.scope)scopeEvent();
    },
    lookScale(fallback){return G.cpEquipment?.active ? fallback : sightLookScale(weapon.profile?.id,record().scope,fallback);},
    viewFov(fallback){normalViewFov=fallback;const fov=scopeFov(weapon.profile?.id,record().scope);if(fov&&!G.cpEquipment?.active){scopeViewActive=true;return fov;}if(scopeViewActive){scopeViewActive=false;return fallback;}return null;},
    utilityFired(profile,state){const before={...punch};CPWeaponRules.recoil(profile,G.player,state,punch,rng);if(G.camera){G.camera.rotation.x-=(punch.x-before.x)*Math.PI/180;G.camera.rotation.y+=(punch.y-before.y)*Math.PI/180;G.camera.updateMatrixWorld(true);}return {...punch};},
    reloading(){queue=[];resume=null;record().scope=0;scopeEvent();accuracy=CPWeaponRules.reloadedAccuracy(weapon.profile,accuracy);},
    get canFire(){return !transition;},get hasSecondary(){return !G.cpEquipment?.active&&isSniper(weapon.profile?.id);},get pendingBurst(){return queue.length>0;},
    get scoped(){return !!record().scope;},
    movementSpeed(speed){const p=weapon.profile,r=p&&record(p.id);return r?.scope&&p.moveSpeedZoomed?Math.min(speed,p.moveSpeedZoomed):speed;},
    resetAction(){cancel();accuracy=weapon.profile?CPWeaponRules.createAccuracy(weapon.profile):null;punch.x=punch.y=0;},
    reset(){modes.resetAction();records.clear();if(weapon.profile)G.events.emit('weapon:mode',{phase:'done',mode:'equipped',enabled:false,silenced:false,duration:0});},
    state(id=weapon.profile?.id){const r=id?record(id):{};return {weapon:id,...r,punch:{...punch},accuracy:accuracy?{...accuracy}:null,transition:transition?{...transition}:null,queued:queue.slice(),sourceFov:sourceFov(id,r.scope),fov:scopeFov(id,r.scope)};},
    dispose(){disposed=true;cancel();offDead?.();},
  };
  const offDead=G.events.on('player:dead',()=>modes.reset());sync();return modes;
}

/* Original mono kestrel_m4 and rh_45_covert transients, shared by the tactical mixer and the
 * standalone weapon workshop. Each host owns its context and output routing. */
const CPProceduralWeaponAudio={
  specification(id,silenced){
    if(!['kestrel_m4','rh_45_covert'].includes(id))return null;
    return id==='kestrel_m4'?(silenced?{duration:.21,gain:.25,cutoff:1900,body:165,tail:.075}:{duration:.34,gain:.72,cutoff:9500,body:110,tail:.24}):(silenced?{duration:.17,gain:.18,cutoff:1300,body:190,tail:.055}:{duration:.27,gain:.58,cutoff:7500,body:130,tail:.17});
  },
  synthesize(id,silenced,variant=0,sampleRate=44100){
    const spec=this.specification(id,silenced);if(!spec)return null;
    const samples=new Float32Array(Math.ceil(spec.duration*sampleRate));
    let seed=((id==='kestrel_m4'?19441:73117)+variant*977+(silenced?319:0))>>>0,filtered=0;
    const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296*2-1;};
    const coefficient=1-Math.exp(-2*Math.PI*spec.cutoff/sampleRate),pitch=1+(variant-1)*.018;
    for(let i=0;i<samples.length;i++){
      const t=i/sampleRate,noise=random();filtered+=coefficient*(noise-filtered);
      const onset=1-Math.exp(-t/(silenced?.0008:.00018));
      const transient=filtered*(.95*Math.exp(-t/(silenced?.017:.010))+spec.tail*Math.exp(-t/.075));
      const body=Math.sin(2*Math.PI*pitch*(spec.body*t+5.2*(1-Math.exp(-t/.027))))*.38*Math.exp(-t/(silenced?.030:.043));
      const mechanismTime=t-.027;
      const mechanism=mechanismTime>0?Math.sin(2*Math.PI*1450*mechanismTime)*.025*Math.exp(-mechanismTime/.011):0;
      const end=Math.min(1,(spec.duration-t)/.012);
      samples[i]=Math.tanh((transient+body)*1.5)*spec.gain*onset*end+mechanism*end;
    }
    return {samples,sampleRate,...spec,weaponId:id,silenced:!!silenced,variant};
  }
};
function installCPWeaponAudio(G){
  if(G.cpAudio)return G.cpAudio;
  let contexts=new WeakMap(),serial=0,disposed=false;
  const voices=new Set();
  const tacticalBuffers=new WeakSet(),tacticalVoices=new Set();
  const diagnostics={proceduralOnly:true,shots:0,suppressedShots:0,generatedBuffers:0,activeVoices:0,lastShot:null,errors:[],disposed:false};
  const api={diagnostics,
    // The tactical mixer owns the node. Share its committed take and release
    // notification with the existing weapon workshop diagnostics.
    trackGameplayShot(event,context,buffer,variant){
      if(disposed||!CPProceduralWeaponAudio.specification(event.weapon,!!event.silenced))return;
      if(!tacticalBuffers.has(buffer)){tacticalBuffers.add(buffer);diagnostics.generatedBuffers++;}
      const entry={};tacticalVoices.add(entry);
      diagnostics.shots++;if(event.silenced)diagnostics.suppressedShots++;
      diagnostics.activeVoices=voices.size+tacticalVoices.size;
      diagnostics.lastShot={weaponId:event.weapon,silenced:!!event.silenced,damage:event.damage,rangeModifier:event.rangeModifier,
        variant,contextTime:context.currentTime,duration:buffer.duration};
      return ()=>{tacticalVoices.delete(entry);diagnostics.activeVoices=voices.size+tacticalVoices.size;};
    },
    playShot(event,{context,output}={}){
      const id=event?.weaponId;
      if(!CPProceduralWeaponAudio.specification(id,!!event?.silenced))return false;
      // Returning true owns this shot, preventing the legacy rifle layer from
      // being played as well. A suspended/muted engine remains silent.
      if(disposed||!context||!output||context.state!=='running')return true;
      try{
        let cache=contexts.get(context);if(!cache)contexts.set(context,cache=new Map());
        const variant=serial++%3,key=id+'|'+!!event.silenced+'|'+variant;
        let buffer=cache.get(key);
        if(!buffer){const generated=CPProceduralWeaponAudio.synthesize(id,!!event.silenced,variant,context.sampleRate);buffer=context.createBuffer(1,generated.samples.length,context.sampleRate);buffer.getChannelData(0).set(generated.samples);cache.set(key,buffer);diagnostics.generatedBuffers++;}
        // Bound burst voices without allocating another AudioContext or bus.
        if(voices.size>=16){const oldest=voices.values().next().value;try{oldest.stop();}catch{}oldest.disconnect();voices.delete(oldest);}
        const source=context.createBufferSource();source.buffer=buffer;source.connect(output);voices.add(source);
        source.onended=()=>{source.disconnect();voices.delete(source);diagnostics.activeVoices=voices.size+tacticalVoices.size;};
        source.start();diagnostics.shots++;if(event.silenced)diagnostics.suppressedShots++;diagnostics.activeVoices=voices.size+tacticalVoices.size;
        diagnostics.lastShot={weaponId:id,silenced:!!event.silenced,damage:event.damage,rangeModifier:event.rangeModifier,variant,contextTime:context.currentTime,duration:buffer.duration};
      }catch(error){if(diagnostics.errors.length<8)diagnostics.errors.push(String(error?.message||error));}
      return true;
    },
    dispose(){if(disposed)return;disposed=true;for(const source of voices){try{source.stop();}catch{}source.disconnect();source.onended=null;}voices.clear();tacticalVoices.clear();contexts=new WeakMap();diagnostics.activeVoices=0;diagnostics.disposed=true;if(G.cpAudio===api)delete G.cpAudio;}
  };
  G.cpAudio=api;return api;
}

export { typedArmor, CPCombatRules, CPProceduralWeaponAudio, CPWeaponRules, cpPlayerSpeed, cpPlayerStance, installCPCombat, installCPFireModes, installCPWeaponAudio };
