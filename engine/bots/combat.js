import { CPWeaponRules, tracePlayerPellet } from '../combat/firearms.js';
import { knifeRange } from '../combat/knife.js';
import { chestAimHeight as aimHeight } from '../simulation/hit-volumes.js';

function createMatchBotCombat(G,{getMatch,raycastActors,eyeHeight}) {
  const V=G.THREE.Vector3;
  let counters;
  function reset(){counters={shots:0,pellets:0,hits:0,misses:0,blockedFriendly:0,blockedWorld:0,blockedBallisticShield:0,headshots:0};}
  reset();
  const vec=p=>new V(p.x,p.y,p.z);
  function normalized(p){
    const length=p&&Math.hypot(p.x,p.y,p.z);
    return Number.isFinite(length)&&length>1e-8?{x:p.x/length,y:p.y/length,z:p.z/length}:null;
  }
  function directionWithSpread(base,x,y){
    // Orthonormal right/up basis, including nearly vertical aim.
    const h=Math.hypot(base.x,base.z);
    const right=h>1e-6?{x:-base.z/h,y:0,z:base.x/h}:{x:1,y:0,z:0};
    const up={x:right.y*base.z-right.z*base.y,y:right.z*base.x-right.x*base.z,z:right.x*base.y-right.y*base.x};
    return normalized({x:base.x+x*right.x+y*up.x,y:base.y+x*right.y+y*up.y,z:base.z+x*right.z+y*up.z});
  }
  function trace(bot,direction,range){
    const origin=new V(bot.position.x,bot.position.y+eyeHeight(bot),bot.position.z),dir=vec(direction);
    const wall=G.physics.raycast(origin,dir,range),limit=wall?Math.min(range,wall.dist):range;
    const hit=raycastActors(origin,dir,limit,bot.id);
    if(!hit?.actor || hit.dist>limit)return {kind:wall?'world':'miss',dist:limit,wall};
    return bodyContact(bot,origin,dir,hit);
  }
  function bodyContact(bot,origin,dir,hit){
    const target=hit.actor;
    const ballistic_shield=target.human && G.cpEquipment?.blocksShot?.(origin,dir,hit.point);
    if(ballistic_shield) return {kind:'ballistic_shield',shield:ballistic_shield,dist:Number.isFinite(ballistic_shield.dist)?ballistic_shield.dist:hit.dist};
    if(target.team===bot.team || !target.team) return {kind:'friendly',dist:hit.dist};
    return {kind:'hit',target,hit,dist:hit.dist};
  }
  // Probes and knife swings stop at cover. Only a fired round can verify
  // an exit and continue, using the same travel and damage as a human shot.
  function pellet(bot,direction,profile,impactGroup,segments){
    const origin=vec(bot.position),dir=vec(direction);
    origin.y+=eyeHeight(bot);
    const result=tracePlayerPellet(G.physics,origin,dir,profile,{impactGroup,segments},{
      raycastActors:(from,ray,limit,eye)=>raycastActors(from,ray,limit,bot.id,eye),
      worldHit:hit=>G.events?.emit?.('impact',{...hit,from:'enemy',source:bot}),
      actorHit(hit,damage,dist,wallbang){
        const contact=bodyContact(bot,origin,dir,hit);
        // Shield intersections are already measured from the firing eye.
        if (contact.shield) return contact;
        return {...contact,dist,damage,wallbang};
      },
    });
    if(!result)return {kind:'miss',dist:profile.maxDistance};
    return result.kind ? result : {kind:'world',dist:result.dist};
  }
  function canFire(bot,enemy,aimPoint,secondaryKnife=false){
    if(!bot?.position||!enemy?.position)return false;
    const point=aimPoint ?? {x:enemy.position.x,y:enemy.position.y+aimHeight(enemy),z:enemy.position.z};
    const offset={x:point.x-bot.position.x,y:point.y-bot.position.y-eyeHeight(bot),z:point.z-bot.position.z};
    const aim=normalized(offset);
    if(!aim)return false;
    const range=bot.weapon==='combat_knife'?knifeRange(secondaryKnife):Math.hypot(offset.x,offset.y,offset.z)+.5;
    const result=trace(bot,aim,range);
    return result.kind==='hit'&&result.target.id===enemy.id;
  }
  function inspectRay(bot,direction) {
    const dir=normalized(direction);
    if (!dir || !bot?.position) return null;
    const origin={...bot.position,y:bot.position.y+eyeHeight(bot)};
    const hit=trace(bot,dir,120);
    return {origin,kind:hit.kind,distance:hit.dist,
      end:{x:origin.x+dir.x*hit.dist,y:origin.y+dir.y*hit.dist,z:origin.z+dir.z*hit.dist}};
  }
  function canFireAt(bot, point, direction, profile) {
    if (!bot?.position || !point || !['Rifle','SMG','Machine gun'].includes(profile?.category)) return false;
    const origin = new V(bot.position.x, bot.position.y + eyeHeight(bot), bot.position.z);
    const offset = {x:point.x-origin.x, y:point.y-origin.y, z:point.z-origin.z};
    const intended = normalized(offset), actual = normalized(direction);
    const distance = Math.hypot(offset.x, offset.y, offset.z);
    if (!actual || !intended || distance > profile.maxDistance ||
        G.cpEquipment?.occludes?.(origin, vec(point)) || G.level?.obscuresSight?.(origin, point)) return false;
    const clear = ray => {
      const hit = trace(bot, ray, profile.maxDistance);
      return hit.kind === 'miss' || hit.kind === 'hit' || hit.kind === 'world' && hit.dist >= distance - .12;
    };
    return clear(intended) && clear(actual);
  }
  function aimWithRecoil(input,punch){
    if (!input) return null;
    const radians=Math.PI/180, yaw=Math.atan2(input.x,input.z)+(punch?.y||0)*radians;
    const pitch=Math.atan2(input.y,Math.hypot(input.x,input.z))-(punch?.x||0)*radians;
    return {x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)};
  }
  function resolveShot(bot,options={}){
    const base=options.profile?aimWithRecoil(normalized(options.direction),bot?.punch):normalized(options.direction),hits=[];
    if(!base||!bot?.position)return {hits,direction:base};
    const profile=options.profile||{},pellets=Math.max(1,Math.min(32,Math.floor(options.pellets||profile.pellets||1)));
    const match=getMatch(),random=match.random;
    const spread=Math.max(0,Number(profile.shotgunSpread??options.spread)||0),range=options.profile?(profile.maxDistance||300):knifeRange(options.secondaryKnife);
    const impactGroup=pellets>1?{}:undefined;
    const segments=options.profile && match.hostageGunfire ? [] : null;
    counters.shots++;let first=null,firstDistance=range,contact='miss';
    for(let i=0;i<pellets;i++){
      const offset=options.profile ? CPWeaponRules.sampleSpread(pellets,spread,random) : {x:0,y:0};
      const dir=directionWithSpread(base,offset.x,offset.y);if(!first)first=dir;
      const result=options.profile ? pellet(bot,dir,profile,impactGroup,segments) : trace(bot,dir,range);
      if(i===0){firstDistance=result.dist;contact=result.kind;}
      counters.pellets++;
      // Only resolveShot represents a discharge. Aim and visibility probes also call trace.
      const contactHit=result.shield;
      if (options.profile && contactHit?.point) {
        G.events?.emit?.('impact',{...contactHit,dir:vec(dir),from:'enemy',source:bot,enemy:null,impactGroup});
      }
      if(result.kind==='hit'){
        const {hit,target}=result,part=hit.part||'chest',hitgroup=part==='leg'?'legs':part;
        hits.push({targetId:target.id,distance:result.dist,hitgroup,headshot:hitgroup==='head',
          ...(options.profile && {damage:result.damage,wallbang:result.wallbang})});
        counters.hits++;if(hitgroup==='head')counters.headshots++;
      }else{
        counters.misses++;
        if(result.kind==='friendly')counters.blockedFriendly++;
        if(result.kind==='world')counters.blockedWorld++;
        if(result.kind==='ballistic_shield')counters.blockedBallisticShield++;
      }
    }
    if (segments) match.hostageGunfire(bot,segments);
    return {hits,direction:first||base,distance:firstDistance,contact};
  }
  return {resolveShot,canFire,canFireAt,inspectRay,aimHeight,aimWithRecoil,diagnostics:()=>({...counters}),reset};
}

// A single satchel follows the objective owner through weapon and team changes.

export { createMatchBotCombat };
