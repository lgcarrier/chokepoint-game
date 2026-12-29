import { Vector3 } from '../../vendor/three/three.module.min.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { CPEquipmentRules, grenadeIds, startGrenadeRecovery } from './equipment.js';
import { createHumanMovement } from './human-movement.js';
import { createHumanCombat } from './human-combat.js';
import { validRadio } from './radio.js';
import { selectHostage } from './round.js';

const buttons = new Set(['fire','ads','secondary','reload','jump','walk','crouch','interact']);
const purchases = new Set(['primammo','secammo','autobuy','rebuy']);
const neutral = Object.freeze({forward:0,right:0,walk:false,crouch:false,jump:false});
const record = value => value !== null && typeof value === 'object' &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function humanSeats(ids, teamSize) {
  if (!Array.isArray(ids)) throw TypeError('Expected an array of human seat IDs');
  const seats = new Set();
  for (const id of ids) {
    if (typeof id !== 'string' || !/^(OPS|MRC)-[0-9]$/.test(id) || Number(id.slice(4)) >= teamSize || seats.has(id))
      throw RangeError('Unknown or duplicate human seat');
    seats.add(id);
  }
  return seats;
}

// Only input intent crosses this boundary. All collision, targets, inventory,
// time and objective progress belong to the match. Check the complete frame
// before advancing even the first actor or any pending grenade.
function validField(key, input, items) {
  const value = input[key];
  if (buttons.has(key)) return typeof value === 'boolean';
  switch (key) {
    case 'forward': case 'right': return Number.isFinite(value) && Math.abs(value)<=1;
    case 'yaw': return Number.isFinite(value) && Math.abs(value)<=Math.PI;
    case 'pitch': return Number.isFinite(value) && Math.abs(value)<=Math.PI/2;
    case 'weapon': return value==='combat_knife' || value==='c4' || grenadeIds.has(value) ||
      typeof value==='string' && Object.hasOwn(CP_WEAPON_DATA.guns,value);
    case 'radio': return validRadio(value);
    case 'grenade': return grenadeIds.has(value);
    case 'drop': return value==='weapon' || value==='bomb';
    case 'fillReserve': return typeof value==='boolean' && !input.refund &&
      (input.buy==='primammo' || input.buy==='secammo');
    case 'refund': case 'buy': return typeof value==='string' && (purchases.has(value) ||
      Object.hasOwn(items,value) && value!=='ballistic_shield');
    default: return false;
  }
}

export function humanAim(actor, out = new Vector3()) {
  const cos = Math.cos(actor.pitch);
  return out.set(Math.sin(actor.yaw)*cos,Math.sin(actor.pitch),Math.cos(actor.yaw)*cos);
}

export function createHumanControllers({match, seats, physics, bots, equipment, hearing, onGrenade, onRadio}) {
  const {state, config} = match;
  let tickSeconds = 0;
  const movement = createHumanMovement({physics,match,onSound:hearing.emit});
  const {eyeHeight} = movement;
  const combat = createHumanCombat({match,physics,bots,equipment,eyeHeight,onImpact:hearing.impact});
  function eye(actor) {
    const {x,y,z} = actor.position;
    return new Vector3(x,y+eyeHeight(actor),z);
  }

  function hostageTarget(actor) {
    if (actor?.human && state.objective.kind === 'hostage')
      return selectHostage(match,actor,eye(actor),humanAim(actor));
  }

  function validate(commands) {
    if (commands === undefined) return;
    if (!record(commands)) throw TypeError('Expected commands keyed by seat ID');
    for (const [id,input] of Object.entries(commands)) {
      if (!seats.has(id)) throw RangeError('Command for an unassigned seat');
      if (!record(input)) throw TypeError('Expected a human input object');
      for (const key of Object.keys(input)) {
        if (!validField(key,input,config.items)) throw TypeError('Invalid human input field '+key);
      }
    }
  }

  // Utility is a held item, never an extra firearm in inventory. Remember
  // the weapon to draw on throwing, planting, dropping or refunding it.
  const holstered = new WeakMap();
  function stow(actor) {
    if (!actor.alive || !(grenadeIds.has(actor.weapon) || actor.weapon === 'c4')) return;
    const last = holstered.get(actor);
    match.selectWeapon(actor.id,actor.inventory.includes(last) ? last :
      actor.inventory.find(id => id !== 'combat_knife') ?? 'combat_knife');
    holstered.delete(actor);
    combat.reset(actor);
  }
  function drawUtility(actor,item) {
    if (actor.weapon === item || !(item === 'c4' ? state.objective.carrier === actor.id :
        grenadeIds.has(item) && actor.grenades[item] > 0)) return;
    if (actor.inventory.includes(actor.weapon)) holstered.set(actor,actor.weapon);
    actor.weapon = item;
    actor.reload = null;
    combat.reset(actor);
    if (state.phase !== 'freeze') actor.drawUntil = Math.max(actor.drawUntil || 0,state.elapsed + CZ.botDrawSeconds);
  }

  function cancelActions(actor) {
    stow(actor);
    combat.reset(actor);
    actor.primedGrenade = null;
  }

  function reset() {
    for (const p of state.players) {
      if (!p.human) continue;
      movement.reset(p);
      cancelActions(p);
      p.yaw = Math.atan2(Math.sin(p.position.yaw+Math.PI),Math.cos(p.position.yaw+Math.PI));
      p.pitch = 0;
    }
  }

  // The host calls this between ticks. A replacement inherits the actual
  // player, including death, damage, equipment and any reload in progress.
  function setController(id, kind) {
    const actor = match.getPlayer(id);
    if (!actor || !['human','bot'].includes(kind)) throw RangeError('Invalid seat or controller');
    if (state.phase==='matchEnd') throw Error('Match ended');
    const human = kind==='human';
    if (actor.human===human) return false;
    const yaw = actor.yaw ?? 0, pitch = actor.pitch ?? 0;
    match.mode.cancelInteraction?.(actor);
    for (const h of state.objective.hostages || []) {
      if (h.actor === id && h.progress > 0) {
        h.actor = null;
        h.progress = 0;
      }
    }
    cancelActions(actor);
    // Humans act before the match clock advances and bots act just after.
    // Translate an active deadline so a handoff cannot add or skip a tick.
    const recovery = actor.grenadeRecoveryUntil;
    if (recovery > 0 && recovery > state.elapsed - tickSeconds) {
      actor.grenadeRecoveryUntil = recovery + (human ? -tickSeconds : tickSeconds);
      if (actor.drawUntil === recovery) actor.drawUntil = actor.grenadeRecoveryUntil;
    }
    actor.botTriggerHeld = false;
    actor.human = human;
    if (human) {
      seats.add(id);
      movement.adopt(actor,bots.nav.velocity(actor));
      bots.nav.handoff(actor);
    } else {
      seats.delete(id);
      bots.nav.handoff(actor,actor.vel);
      delete actor.vel;
      if (state.phase==='live' || state.phase==='planted') actor.botTakeoverRound = state.round;
    }
    bots.ai.refreshRoster();
    actor.yaw = yaw;
    actor.pitch = pitch;
    if (!human) bots.ai.syncView(actor,yaw,pitch);
    return true;
  }

  function buy(actor, {buy:item, refund, fillReserve}) {
    const previous = actor.weapon;
    if (refund) {
      if (!match.refund(actor.id,refund)) return;
      if (actor.weapon === refund && grenadeIds.has(refund) && !actor.grenades[refund]) stow(actor);
    } else if (item==='autobuy' || item==='rebuy') match.quickBuy(actor.id,item);
    else match.buy(actor.id,item,{fillReserve});
    if (actor.weapon !== previous) {
      actor.reload = null;
      actor.drawUntil = state.elapsed + CZ.botDrawSeconds;
      actor.scoped = false;
      actor.scopeLevel = 0;
      combat.reset(actor);
    }
  }

  function grenade(actor, input, dt) {
    const primed = actor.primedGrenade;
    if (primed) {
      primed.remaining = Math.max(0,primed.remaining-dt);
      if (!primed.remaining && input.grenade!==primed.type) {
        actor.primedGrenade = null;
        if (equipment.release(actor,primed.type,eye(actor))) {
          if (actor.weapon === primed.type && !actor.grenades[primed.type]) stow(actor);
          startGrenadeRecovery(actor, state.elapsed);
          onGrenade(actor);
        }
      }
      return true;
    }
    if (!input.grenade || !actor.grenades[input.grenade] || actor.reload ||
        actor.drawUntil>state.elapsed || actor.cooldown>0) return false;
    actor.primedGrenade = {type:input.grenade, remaining:CPEquipmentRules.pullPinSeconds};
    equipment.pin(actor,input.grenade,eye(actor));
    return true;
  }

  function activeActions(actor, input, moving, dt) {
    const id = actor.id, o = state.objective;
    const blocked = () => combat.update(actor,{interact:true},dt);
    if (actor.grenadeRecoveryUntil > state.elapsed || grenade(actor,input,dt)) {
      blocked();
      return;
    }
    if (input.drop) {
      if (input.drop==='bomb') {
        if (actor.onGround) match.mode.drop?.(actor);
      } else if (match.drop(id,{weaponOnly:true})) {
        actor.drawUntil = state.elapsed+CZ.botDrawSeconds;
        actor.scoped = false;
        actor.scopeLevel = 0;
      }
      blocked();
      return;
    }
    const use = input.interact && !actor.reload && !(actor.drawUntil>state.elapsed);
    const hostage = use && hostageTarget(actor);
    if (hostage) {
      blocked();
      return {interact:true, moving, hostageId:hostage.id};
    }
    if (use && o.kind==='defusal' && (o.carrier===id && match.mode.siteFor(actor) || match.mode.canDefuse(actor))) {
      blocked();
      return {interact:true, moving, stance:actor.crouching?'kneeling':'standing'};
    }
    if (use && o.kind==='defusal' && match.mode.canRecover(actor)) {
      blocked();
      return {recoverBomb:true};
    }
    if (state.drops.length && (use && match.pickup(id) || match.touchPickup(actor))) {
      actor.drawUntil = state.elapsed+CZ.botDrawSeconds;
      actor.scoped = false;
      actor.scopeLevel = 0;
      blocked();
      return;
    }
    combat.update(actor,input,dt);
  }

  function update(commands, dt) {
    tickSeconds = dt;
    const inputs = {};
    if (!seats.size) return inputs;
    const active = state.phase==='live' || state.phase==='planted';
    const moved = new Map();
    // Move both humans before tracing either weapon, in roster order
    // independent of the order in which the host supplied their commands.
    for (const actor of state.players) {
      if (!actor.human || !actor.alive) continue;
      const input = commands?.[actor.id] ?? neutral;
      if (state.phase==='roundEnd') {
        actor.primedGrenade = null;
        if (input.reload) match.reload(actor.id);
        continue;
      }
      actor.yaw = input.yaw ?? actor.yaw;
      actor.pitch = input.pitch ?? actor.pitch;
      if (input.radio) onRadio(actor,input.radio);
      if ((input.buy || input.refund) && !actor.primedGrenade) buy(actor,input);
      if (input.weapon && !actor.primedGrenade) drawUtility(actor,input.weapon);
      if (!active) {
        if (input.weapon) match.selectWeapon(actor.id,input.weapon);
        continue;
      }
      moved.set(actor,movement.move(actor,{...neutral,...input},dt));
    }
    for (const [actor,moving] of moved) {
      if (!actor.alive) continue;
      const action = activeActions(actor,commands?.[actor.id] ?? neutral,moving,dt);
      if (action) inputs[actor.id] = action;
    }
    return inputs;
  }

  return {reset,cancelActions,stow,validate,update,setController,eyeHeight,eye,hostageTarget,movementState:movement.capture};
}
