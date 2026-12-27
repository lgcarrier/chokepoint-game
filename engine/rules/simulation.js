import { combatInterval } from '../combat/timing.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';

// The armory can quote a local snapshot. Only the live match charges money.
export function roundItemPrice(c, p, id) {
  if (p && id === "vest_helmet") {
    if (p.armor >= c.armor && !p.helmet) return c.items.vest_helmet.price - c.items.ballistic_vest.price;
    if (p.helmet) return c.items.ballistic_vest.price;
  }
  return c.items[id].price;
}

export function atItemLimit(c, p, item) {
  return !!(
    (c.grenadeLimits[item] && p.grenades[item] >= c.grenadeLimits[item]) ||
    (item === "ballistic_vest" && p.armor >= c.armor) ||
    (item === "vest_helmet" && p.helmet && p.armor >= c.armor) ||
    (item === "defusal_kit" && p.hasDefusalKit) ||
    (item === "nvg" && p.nvg) ||
    p.inventory.includes(item)
  );
}

// Ammunition cost and pack size for each caliber.
const ammoPacks = {
  "9mm Parabellum":[30,20], ".40 S&W":[30,20], ".45 ACP":[12,25], ".357 Kron":[13,50], ".50 AE":[7,40],
  "5.7mm":[50,50], "12-gauge buckshot":[8,65], "5.56 NATO":[30,60],
  "5.56 NATO (box)":[30,60], "7.62 NATO":[30,80], ".338 Lapua Magnum":[10,125],
};

export function roundAmmoOffer(c, p, item, {fillReserve = false} = {}) {
  const primary = item === "primammo";
  if (!primary && item !== "secammo") return null;
  const weapon = p?.inventory.find(w => c.items[w]?.slot === (primary ? "primary" : "secondary") && CP_WEAPON_DATA.guns[w]);
  const profile = CP_WEAPON_DATA.guns[weapon];
  const pack = ammoPacks[profile?.ammoType];
  const reserve = p?.ammo[weapon]?.reserve ?? 0;
  const remaining = Math.max(0, (profile?.reserveMax ?? 0) - reserve);
  // Menu purchases buy as many whole-price packs as the player can afford.
  // Keep a one-pack quote when broke so the UI can report insufficient funds.
  const packs = !pack ? 0 : fillReserve
    ? Math.min(Math.ceil(remaining / pack[0]), Math.max(1, Math.floor(p.money / pack[1])))
    : 1;
  const label = primary ? "Primary ammo" : "Secondary ammo";
  return {id:item, slot:"ammo", label:label + (fillReserve ? " · Fill reserve" : primary ? " (,)" : " (.)"),
    weapon, ammoType:profile?.ammoType, price:packs * (pack?.[1] ?? 0), count:pack ? Math.min(packs * pack[0],remaining) : 0};
}

// Use the same prices, team restrictions and pack counts on the server,
// in the solo simulation and when rendering a received player snapshot.
export function roundBuyItems(config, player, options) {
  const offers = Object.entries(config.items)
    .filter(([,item]) => item.purchasable !== false && (item.team === 'both' || item.team === player?.team))
    .map(([id,item]) => ({id,...item,price:roundItemPrice(config,player,id)}));
  for (const id of ['primammo','secammo']) offers.push(roundAmmoOffer(config,player,id,options));
  return offers;
}

// Direct inventory changes bypass selectWeapon. A fresh draw starts at
// opening spread, even if another gun of the same model was fired earlier.
function equipFromInventory(m, p, preferred) {
  p.weapon = p.inventory.includes(preferred) ? preferred :
    p.inventory.find(w => w !== "combat_knife") || p.inventory[0] || null;
  if (p.accuracy) delete p.accuracy[p.weapon];
  m.resetBotScope(p);
}

// Receipts stay on the host. Roll back only the purchased slot, never a
// whole player snapshot (which could undo a hit, a pickup or unrelated buys).
function installRefunds(m, rememberBuy) {
  const {config:c, state:s} = m;
  const books = new Map();
  const ammoKey = slot => slot === "primary" ? "primammo" : "secammo";
  const shots = (p,item) => s.weaponStats[m.hooks.statsOwner?.(p,{}) ?? p.id]?.[item]?.shots ?? 0;
  const key = item => {
    const slot = c.items[item]?.slot;
    return slot === "primary" || slot === "secondary" || slot === "armor" ? slot : item;
  };
  function book(p) {
    if (!books.has(p)) books.set(p,new Map());
    return books.get(p);
  }
  function record(p,item,price) {
    if (!p.human) return;
    const entries = book(p), slot = key(item);
    const previous = entries.get(slot);
    const sale = {item, price, slot};
    if (slot === "armor") {
      Object.assign(sale,{armor:p.armor, helmet:p.helmet, previous:p.armor === c.armor ? previous : null});
    } else if (slot === "primary" || slot === "secondary") {
      const ammo = ammoKey(slot);
      Object.assign(sale,{held:p.weapon, shots:shots(p,item), previous, priorAmmo:entries.get(ammo)});
      entries.delete(ammo);
    } else if (c.grenadeLimits[item]) {
      sale.carried = Math.min(p.grenades[item],previous?.carried ?? Infinity);
    }
    entries.set(slot,sale);
    return sale;
  }
  function recordAmmo(p,{id:item,weapon,price,count,ammoType},reserve) {
    if (!p.human) return;
    // Pistols and primaries can draw from the same reserve. A purchase after
    // spending those rounds must not make the old receipts redeemable again.
    const entries = book(p);
    let balance = entries.get(ammoType);
    if (!balance || balance.reserve > reserve) {
      balance = {};
      entries.set(ammoType,balance);
    }
    balance.reserve = reserve + count;
    const prior = entries.get(item);
    entries.set(item,{item,slot:item,weapon,price,count,ammoType,balance,
      previous:prior?.balance === balance ? prior : null});
  }
  function eligible(p,entries,sale) {
    const {item,slot,weapon} = sale;
    if (weapon) return entries.get(sale.ammoType) === sale.balance &&
      p.ammo[weapon]?.reserve >= sale.balance.reserve && p.reload?.weapon !== weapon;
    if (slot === "armor") return p.armor === c.armor && (item !== "vest_helmet" || p.helmet);
    if (item === "defusal_kit") return p.hasDefusalKit;
    if (item === "nvg") return p.nvg;
    if (c.grenadeLimits[item]) return p.grenades[item] > sale.carried;
    return p.inventory.includes(item) && shots(p,item) === sale.shots &&
      (!CP_WEAPON_DATA.guns[item] || p.ammo[item]?.ammo === CP_WEAPON_DATA.guns[item].magSize);
  }
  function quote(id,item) {
    const p = m.getPlayer(id), entries = books.get(p), sale = entries?.get(key(item));
    if (!sale || !item || sale.item !== item || !p.human || p.primedGrenade || !m.canBuy(id) ||
        !eligible(p,entries,sale)) return;
    let price = sale.price;
    const {slot} = sale;
    const packs = [];
    if (sale.weapon) packs.push(sale);
    if (slot === "primary" || slot === "secondary") {
      for (let pack = entries.get(ammoKey(slot)); pack && eligible(p,entries,pack); pack = pack.previous) {
        packs.push(pack);
        price += pack.price;
      }
    }
    // Combat rewards may have filled the wallet since purchase. Quote the
    // actual credit and never take back an item for nothing.
    price = Math.min(price,c.mp_maxmoney - p.money);
    if (price > 0) return {p,entries,sale,packs,price};
  }
  m.refundPrice = (id,item) => quote(id,item)?.price ?? 0;
  m.refundable = id => {
    const entries = books.get(m.getPlayer(id));
    return entries ? [...entries.values()].filter(r => r.item && quote(id,r.item)).map(r => r.item) : [];
  };
  m.refund = (id,item) => {
    const offer = quote(id,item);
    if (!offer) return false;
    const {p,entries,sale,packs,price} = offer;
    const {slot,drop} = sale;
    let previous = sale.previous;
    for (const pack of packs) {
      pack.balance.reserve -= pack.count;
      m.syncReserve(p,pack.weapon,p.ammo[pack.weapon].reserve - pack.count);
    }
    if (slot === "primary" || slot === "secondary") {
      // The old weapon was dropped on purchase. Reclaim that exact instance
      // only if it is still on the ground. Never clone it out of a teammate's hands.
      m.syncReserve(p,item,m.reserveFor(p,item));
      delete p.ammo[item];
      p.inventory.splice(p.inventory.indexOf(item),1);
      if (p.reload?.weapon === item) p.reload = null;
      entries.delete(ammoKey(slot));
      const index = s.drops.indexOf(drop);
      if (index >= 0) {
        s.drops.splice(index,1);
        p.inventory.splice(sale.index,0,drop.item);
        if (drop.ammo) p.ammo[drop.item] = {...drop.ammo, reserve:m.reserveFor(p,drop.item,true)};
        if (sale.priorAmmo) entries.set(ammoKey(slot),sale.priorAmmo);
      } else previous = null;
      if (p.weapon === item) equipFromInventory(m, p, sale.held);
    } else if (slot === "armor") {
      p.armor = sale.armor;
      p.helmet = sale.helmet;
    } else if (item === "nvg") p.nvg = false;
    else if (item === "defusal_kit") p.hasDefusalKit = false;
    else if (c.grenadeLimits[item]) {
      p.grenades[item]--;
      if (p.grenades[item] > sale.carried) previous = sale;
    }
    if (previous) entries.set(slot,previous);
    else entries.delete(slot);
    m.award(id,price);
    rememberBuy(p);
    m.emit("refund",{player:id,item,price,balance:p.money});
    return true;
  };
  return {record,recordAmmo,reset:() => books.clear(),onDeath:p => books.delete(p),
    reserve(p,type,count) {
      const entries = books.get(p);
      if (entries?.get(type)?.reserve > count) entries.delete(type);
    },
    drop(p,item) {
      const slot = key(item);
      books.get(p)?.delete(slot);
      books.get(p)?.delete(ammoKey(slot));
    }};
}

/* Original offline round simulation. No renderer or source-derived art. */
(function (root) {
  "use strict";
  const CZ = (root.CZ = root.CZ || {});
  // simulation distances in this project are metres (one unit is 0.0254 m).
  CZ.movement = {
    standingEye: 1.68,
    crouchedEye: .762,
    standHeight: 72 * .0254,
    crouchHeight: 36 * .0254,
    tuck: 18 * .0254,
    gravity: 800 * .0254,
    jumpHeight: 45 * .0254,
    groundAcceleration: 34,
    airAcceleration: 9,
    crouchInput(actor, held, dt) {
      actor.ducking = held;
      actor.duckTime = held ? Math.min(.4, (actor.duckTime || 0) + dt) : 0;
      return held && (actor.crouching || !actor.onGround || actor.duckTime >= .4);
    },
    approach(velocity, x, z, delta) {
      const dx = x - velocity.x, dz = z - velocity.z;
      const length = Math.hypot(dx, dz);
      const fraction = length > delta ? delta / length : 1;
      velocity.x += dx * fraction;
      velocity.z += dz * fraction;
    },
    get jumpImpulse() { return Math.sqrt(2 * this.gravity * this.jumpHeight); },
    speed(weapon, walking, crouching, scoped, ballisticShieldRaised) {
      const profile = typeof CP_WEAPON_DATA === 'undefined' ? null : CP_WEAPON_DATA.guns[weapon];
      let run = (scoped && profile?.moveSpeedZoomed) || profile?.moveSpeed || 250 * .0254;
      if (weapon === 'combat_knife') run = 6.86;
      if (weapon === 'ballistic_shield' && ballisticShieldRaised) run = 180 * .0254;
      return run * (walking ? .52 : 1) * (crouching ? .333 : 1);
    },
  };
  CZ.modeFactories = CZ.modeFactories || {};
  CZ.distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  CZ.center = (v) => ({
    x: (v.min.x + v.max.x) / 2,
    y: (v.min.y + v.max.y) / 2,
    z: (v.min.z + v.max.z) / 2,
  });
  // Spawn buy spheres keep their bounding box for the radar and bots.
  // Recover the radius with a small tolerance for coordinate subtraction.
  CZ.contains = (v, p) => v?.spawnCenter
    ? CZ.distance(v.spawnCenter, p) <= (v.max.x - v.min.x) / 2 + 1e-12
    : !!v && ["x", "y", "z"].every((k) => p[k] >= v.min[k] && p[k] <= v.max[k]) &&
    (!v.cells || v.cells.some(cell => cell.every(([x,y,z,d]) => x*p.x + y*p.y + z*p.z <= d + .01)));
  CZ.groundCenter = (v) => ({ ...CZ.center(v), y: v.min.y });
  CZ.matchSeed = function (requested) {
    const seed = Number(requested);
    if (Number.isSafeInteger(seed) && seed > 0) return seed;
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  };
  CZ.parseFlags = function (search) {
    const q = new URLSearchParams(search),
      r = {
        mode: q.get("mode") || null,
        layer: q.get("layer") || "clear",
        debug: q.get("dbg") === "1",
      };
    if (q.has("mp_roundtime")) {
      const n = Number(q.get("mp_roundtime"));
      if (Number.isFinite(n) && n > 0) r.mp_roundtime = Math.min(60, n);
    }
    return r;
  };
  // Fixed slots in the classic text menu. Filter unavailable items after numbering.
  CZ.buyMenu = function (team, category, offers) {
    const ct = team === "OPS";
    const categories = ["Pistols","Shotguns","SMGs","Rifles","Machine guns","primammo","secammo","Equipment"];
    const slots = [
      ["volk_9x19","rh_45_covert","kron_p28","falcon_50",ct ? "arden_57" : "moretti_twin_40"],
      ["moretti_12g","moretti_auto12"],
      [ct ? "bauer_s9" : "m10_micro","rh_sub5","rh_u45","arden_r90"],
      ct ? ["rafale_556","bauer_recon","kestrel_m4","bauer_a77","kron_550_dmr","apex_338"] : ["sentinel_556","kz_47","bauer_recon","kron_552","apex_338","rh_308_auto"],
      ["arden_saw249"], [], [],
      ["ballistic_vest","vest_helmet","stun_grenade","frag_grenade","smoke_grenade","nvg","defusal_kit","ballistic_shield","flare"],
    ];
    return (category ? slots[category - 1] : categories).map((id, i) => {
      const key = i + 1;
      if (!category && key !== 6 && key !== 7) return {key, category:key, label:id};
      const offer = offers.find(item => item.id === id);
      return offer && {...offer, key};
    }).filter(Boolean);
  };
  // Count only intervals when the match is playing in a visible tab.
  CZ.createActiveClock = function (now = () => performance.now()) {
    let since = null, pending = 0;
    return {
      setRunning(running) {
        if (running && since === null) since = now();
        if (!running && since !== null) {
          pending += now() - since;
          since = null;
        }
      },
      take() {
        const stamp = now();
        const seconds = (pending + (since === null ? 0 : stamp - since)) / 1000;
        pending = 0;
        if (since !== null) since = stamp;
        return Math.max(0, seconds);
      },
    };
  };
  // Every pellet from one discharged round shares a short-lived shot object.
  CZ.weaponTotals = (records, weapon) => records[weapon] ||= {shots:0, hits:0, kills:0, headshots:0, damage:0};
  CZ.beginWeaponShot = (records, profile, scoped, silenced, blind) => {
    CZ.weaponTotals(records, profile.id).shots++;
    return {weapon:profile.id, hit:false, noscope:profile.category === 'Sniper' && !scoped,
      silenced:!!silenced, blind:!!blind};
  };
  CZ.recordWeaponDamage = (records, weapon, amount, killed, headshot, shot) => {
    if (!(amount > 0) || !weapon) return;
    const row = CZ.weaponTotals(records, weapon);
    row.damage += amount;
    if (shot?.weapon === weapon && !shot.hit) { shot.hit = true; row.hits++; }
    if (killed) { row.kills++; if (headshot) row.headshots++; }
  };
  CZ.createMatch = function (opts) {
    const c = JSON.parse(JSON.stringify(opts.config));
    for (const key of [
      "mp_freezetime",
      "mp_buytime",
      "mp_roundtime",
      "mp_c4timer",
      "mp_startmoney",
      "bot_quota",
      "teamSize",
    ])
      if (!Number.isFinite(c[key]) || c[key] < 0)
        throw Error("Invalid config " + key);
    c.teamSize = Math.max(1, Math.floor(c.teamSize));
    c.bot_quota = Math.max(1, Math.floor(c.bot_quota));
    const map = opts.map,
      hooks = opts.hooks || {},
      env = opts.environment;
    let seed = opts.seed || 1,
      loss = { OPS: 0, MRC: 0 };
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const s = {
      phase: "freeze",
      round: 0,
      elapsed: 0,
      roundElapsed: 0,
      remaining: 0,
      players: [],
      score: { OPS: 0, MRC: 0 },
      winner: null,
      reason: null,
      objective: {},
      events: [],
      drops: [],
      weaponStats: {},
    };
    const m = {
      matchId: root.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
      config: c,
      map,
      hooks,
      environment: env,
      state: s,
      initialSeed: seed,
      random: rand,
      mode: null,
    };
    const spawnGear = new Map();
    m.emit = (type, data = {}) => {
      const e = { type, time: s.elapsed, ...data };
      s.events.push(e);
      if (s.events.length > 256) s.events.shift();
      hooks.onEvent?.(e);
      return e;
    };
    m.getPlayer = (id) => s.players.find((p) => p.id === id);
    m.getCombatant = (id) => m.getPlayer(id) || m.mode?.combatant?.(id);
    m.resetBotScope = (p) => {
      if (p.human || c.botMode !== "tactical") return;
      p.scoped = false;
      p.resumeScope = false;
      p.scopeReadyAt = 0;
    };
    m.alive = (team) => s.players.filter((p) => p.alive && p.team === team);
    m.award = (id, n) => {
      const p = m.getPlayer(id);
      if (p) p.money = Math.max(0, Math.min(c.mp_maxmoney, p.money + n));
    };
    m.awardTeam = (team, n) =>
      s.players.filter((p) => p.team === team).forEach((p) => m.award(p.id, n));
    const lossReward = streak => Math.min(c.lossCap, c.lossStart + (streak - 1) * c.lossStep);
    m.minimumRoundIncome = team => Math.min(c.roundWin, c.objectiveWin, lossReward(loss[team] + 1));
    m.inRange = (p, pos) =>
      CZ.distance(p.position, pos) <= c.interactionDistance &&
      (!hooks.lineOfSight || hooks.lineOfSight(p.position, pos));
    m.speed = (p) => {
      let speed = CZ.movement.speed(p.primedGrenade?.type ?? p.weapon, p.walking, p.ducking || p.crouching, p.scoped, p.ballisticShieldRaised);
      speed *= m.mode?.speedMultiplier?.(p) ?? 1;
      speed *= env?.speedMultiplier?.(p.position) ?? 1;
      return speed;
    };
    m.move = (p, target, dt, speed) => {
      if (env?.isWalkable && !env.isWalkable(target)) return p.position;
      const d = CZ.distance(p.position, target),
        k = Math.min(1, (speed * dt) / (d || 1));
      p.position = hooks.movePlayer?.(p, target, dt, speed) || {
        x: p.position.x + (target.x - p.position.x) * k,
        y: p.position.y + (target.y - p.position.y) * k,
        z: p.position.z + (target.z - p.position.z) * k,
      };
      return p.position;
    };
    const defaultLoadout = (p) => {
      p.weapon = p.team === "OPS" ? "rh_45_covert" : "volk_9x19";
      p.inventory = ["combat_knife", p.weapon];
      p.ammo = {};
      p.looseReserve = {};
      const pistol = CZ.weaponProfile?.(p.weapon);
      if (pistol) p.ammo[p.weapon] = {ammo:pistol.magSize, reserve:2 * pistol.magSize};
      p.armor = 0;
      p.helmet = false;
      p.hasDefusalKit = false;
      p.nvg = false;
      p.flashlight = false;
      p.grenades = { frag_grenade: 0, stun_grenade: 0, smoke_grenade: 0, flare: 0 };
    };
    m.canBuy = (id) => {
      const p = m.getPlayer(id);
      return (
        !!p?.alive &&
        ["freeze", "live"].includes(s.phase) &&
        s.roundElapsed <= c.mp_buytime * 60 &&
        (map.buyZones?.[p.team] || []).some((v) => CZ.contains(v, p.position))
      );
    };
    const caliber = item => CZ.weaponProfile?.(item)?.ammoType;
    function carriedReserve(p,item, acquiring = false) {
      const type = caliber(item);
      const other = p.inventory.find(w => w !== item && caliber(w) === type && p.ammo[w]);
      return (acquiring ? undefined : p.ammo[item]?.reserve) ?? p.ammo[other]?.reserve ?? p.looseReserve?.[type] ?? 0;
    }
    m.reserveFor = carriedReserve;
    m.syncReserve = (p,item,count) => {
      const type = caliber(item);
      if (!type) return;
      refunds.reserve(p,type,count);
      (p.looseReserve ??= {})[type] = count;
      for (const w of p.inventory) if (caliber(w) === type && p.ammo[w]) p.ammo[w].reserve = count;
    };
    m.ammoOffer = (id, item, options) => roundAmmoOffer(c,m.getPlayer(id),item,options);
    function replenishBot(bot, item, savings = 0, purchase = () => m.buy(bot.id,item)) {
      const offer = m.ammoOffer(bot.id,item);
      if (!offer.count) return;
      const gun = CZ.weaponProfile(offer.weapon);
      const target = Math.min(gun.reserveMax, gun.magSize * (item === "primammo" ? 2 : 1));
      while ((bot.ammo[offer.weapon]?.reserve ?? 0) < target && bot.money - offer.price >= savings) {
        if (!purchase()) break;
      }
    }
    m.replenishBot = replenishBot;
    const currentBuy = new Map(), previousBuy = new Map();
    const refunds = installRefunds(m,rememberBuy);
    function rememberBuy(p) {
      if (!p.human) return;
      const weapons = p.inventory.filter(id => ["primary","secondary"].includes(c.items[id]?.slot));
      const ammo = ["primammo","secammo"].map(id => {
        const {weapon} = m.ammoOffer(p.id,id);
        return {id, weapon, reserve:p.ammo[weapon]?.reserve || 0};
      });
      currentBuy.set(p.id, {weapons, ammo, grenades:{...p.grenades},
        armor:p.helmet ? "vest_helmet" : p.armor ? "ballistic_vest" : null, kit:p.hasDefusalKit, nvg:p.nvg});
    }
    m.quickBuy = (id, command) => {
      if (!m.canBuy(id)) return false;
      const p = m.getPlayer(id);
      let bought = false;
      const buy = (item, options) => {
        const ok = m.buy(id,item,options);
        if (ok) bought = true;
        return ok;
      };
      if (command === "autobuy") {
        if (!p.inventory.some(w => c.items[w]?.slot === "primary")) {
          const ct = p.team === "OPS";
          for (const gun of [ct ? "kestrel_m4" : "kz_47", ct ? "rafale_556" : "sentinel_556", "rh_sub5", ct ? "bauer_s9" : "m10_micro"]) {
            if (buy(gun)) break;
          }
        }
        buy("primammo",{fillReserve:true});
        if (!buy("vest_helmet")) buy("ballistic_vest");
        buy("secammo",{fillReserve:true});
        buy("defusal_kit");
      } else if (command === "rebuy") {
        const saved = previousBuy.get(id) || currentBuy.get(id);
        if (!saved) return false;
        for (const item of saved.weapons) buy(item);
        for (const {id:item,weapon,reserve} of saved.ammo) {
          if (weapon && p.inventory.includes(weapon)) {
            while (p.ammo[weapon].reserve < reserve && buy(item)) { /* one pack */ }
          }
        }
        if (saved.armor) buy(saved.armor);
        for (const [item, count] of Object.entries(saved.grenades)) {
          while (p.grenades[item] < count && buy(item)) { /* one grenade */ }
        }
        if (saved.kit) buy("defusal_kit");
        if (saved.nvg) buy("nvg");
      }
      return bought;
    };
    m.buyItems = (id, options) => roundBuyItems(c,m.getPlayer(id),options);
    m.buy = (id, item, options) => {
      const p = m.getPlayer(id),
        i = c.items[item];
      const price = p && i ? roundItemPrice(c,p,item) : 0;
      const offer = m.ammoOffer(id,item,options);
      if (offer) {
        if (!m.canBuy(id) || !offer.count || p.money < offer.price) return false;
        const supply = p.ammo[offer.weapon] ??= {ammo:CZ.weaponProfile(offer.weapon).magSize, reserve:0};
        refunds.recordAmmo(p,offer,supply.reserve);
        m.syncReserve(p,offer.weapon,supply.reserve + offer.count);
        m.award(id,-offer.price);
        rememberBuy(p);
        m.emit("buy",{player:id,item,price:offer.price,balance:p.money});
        return true;
      }
      if (
        !i || i.purchasable === false ||
        !m.canBuy(id) ||
        (i.team !== "both" && i.team !== p.team) ||
        p.money < price ||
        (["primary", "secondary"].includes(i.slot) &&
          m.mode?.canEquip?.(p, item) === false)
      )
        return false;
      if (atItemLimit(c,p,item) || (item === "ballistic_shield" && p.inventory.includes("moretti_twin_40")))
        return false;
      const sale = refunds.record(p,item,price);
      m.award(id, -price);
      if (i.slot === "armor") {
        p.armor = c.armor;
        if (item === "vest_helmet") p.helmet = true;
      } else if (item === "defusal_kit") p.hasDefusalKit = true;
      else if (item === "nvg") p.nvg = true;
      else if (c.grenadeLimits[item]) p.grenades[item]++;
      else {
        const old = p.inventory.find((w) => c.items[w]?.slot === i.slot);
        if (old) {
          const index = p.inventory.indexOf(old);
          const drop = dropWeapon(p, old);
          if (sale) Object.assign(sale,{drop,index});
          else refunds.drop(p,old);
          p.inventory.splice(index, 1);
        }
        p.inventory.push(item);
        equipFromInventory(m, p, item);
        const gun = CZ.weaponProfile?.(item);
        if (gun) p.ammo[item] = {ammo:gun.magSize, reserve:carriedReserve(p,item,true)};
        else delete p.ammo[item];
      }
      rememberBuy(p);
      const gear = spawnGear.get(p);
      if (gear && (!gear.item || i.slot === "armor")) gear.item = item;
      m.emit("buy", { player: id, item, price, balance:p.money, atSpawn:!!gear });
      return true;
    };
    function dropWeapon(p, item, onDeath = false) {
      // Move the magazine with its weapon, including an explicitly empty one.
      const gun = CZ.weaponProfile?.(item);
      const reserve = carriedReserve(p,item);
      const ammo = gun ? {...p.ammo[item], ammo:p.ammo[item]?.ammo ?? gun.magSize, reserve:onDeath ? reserve : 0} : p.ammo[item];
      m.syncReserve(p,item,onDeath ? 0 : reserve);
      const drop = { item, position: { ...p.position }, ammo, owner:onDeath ? null : p.id };
      delete p.ammo[item];
      s.drops.push(drop);
      m.emit("weaponDropped", { player: p.id, item, position: drop.position });
      return drop;
    }
    m.drop = (id, { weaponOnly = false } = {}) => {
      const p = m.getPlayer(id);
      if (!p?.alive) return false;
      if (!weaponOnly && m.mode?.drop?.(p)) return true;
      if (!p.weapon || p.weapon === "combat_knife" || !p.inventory.includes(p.weapon)) return false;
      const item = p.weapon;
      refunds.drop(p,item);
      dropWeapon(p, item);
      p.inventory = p.inventory.filter((w) => w !== item);
      equipFromInventory(m, p);
      p.reload = null;
      m.emit("drop", { player: id, item });
      return true;
    };
    m.freeSlot = (p,item) => !p.inventory.some(w => c.items[w]?.slot === c.items[item]?.slot);
    m.touchPickup = p => {
      if (!p.alive) return false;
      for (const d of s.drops) {
        const distance = CZ.distance(d.position,p.position);
        if (d.owner === p.id) {
          if (distance > .65) d.owner = null;
          continue;
        }
        if (distance <= .65 && m.freeSlot(p,d.item) && m.pickup(p.id,d)) return true;
      }
      return false;
    };
    m.pickup = (id, selectedDrop, intentionalBotExchange = false) => {
      const p = m.getPlayer(id);
      if (!p?.alive) return false;
      const reachable = v => CZ.distance(v.position, p.position) <= c.pickupDistance &&
        (!hooks.lineOfSight || hooks.lineOfSight(p.position, v.position, p));
      const d = selectedDrop === undefined ? s.drops.find(d => reachable(d) && m.freeSlot(p,d.item)) : selectedDrop;
      const index = s.drops.indexOf(d);
      if (index < 0 || (selectedDrop !== undefined && !reachable(d)) ||
          m.mode?.canEquip?.(p, d.item) === false) return false;
      const slot = c.items[d.item]?.slot;
      if (selectedDrop && slot !== "primary" && slot !== "secondary") return false;
      if (!p.human && selectedDrop && (intentionalBotExchange || m.botEconomy) && !m.botRecovery?.wantsDrop(p, d)) return false;
      const old = p.inventory.find((w) => c.items[w]?.slot === slot);
      if (!p.human && hooks.canRecoverWeapon?.(p,d) === false) return false;
      if (old) {
        if (!intentionalBotExchange || p.human) return false;
        refunds.drop(p,old);
        dropWeapon(p, old);
        p.inventory = p.inventory.filter((w) => w !== old);
      }
      p.inventory.push(d.item);
      equipFromInventory(m, p, d.item);
      p.reload = null;
      const gun = CZ.weaponProfile?.(d.item);
      if (gun) {
        const carried = carriedReserve(p,d.item,true);
        refunds.reserve(p,gun.ammoType,carried);
        const reserve = Math.min(gun.reserveMax,carried + (d.ammo?.reserve ?? 0));
        p.ammo[d.item] = {...d.ammo, ammo:d.ammo?.ammo ?? gun.magSize, reserve};
        m.syncReserve(p,d.item,reserve);
      } else if (d.ammo) p.ammo[d.item] = d.ammo;
      else delete p.ammo[d.item];
      s.drops.splice(index, 1);
      if (!p.human && m.botEconomy) m.botEconomy.notePickup(p, d.item);
      const rounds = p.ammo[d.item] ?? CZ.weaponProfile?.(d.item);
      m.emit("weaponPickedUp", {player:id, item:d.item, replaced:old ?? null,
        ammo:rounds ? {ammo:rounds.ammo ?? rounds.magSize, reserve:rounds.reserve ?? 0} : null});
      return true;
    };
    m.damage = (id, amount, attackerId, options = {}) => {
      const p = m.getPlayer(id),
        a = m.getPlayer(attackerId);
      if (!p) return m.mode?.damage?.(id, amount, attackerId, options) ?? false;
      if (
        !p?.alive ||
        !["live", "planted"].includes(s.phase) ||
        !Number.isFinite(amount) ||
        amount <= 0
      )
        return false;
      if (
        a &&
        a !== p &&
        a.team === p.team &&
        !c.mp_friendlyfire &&
        !options.c4Bomb
      )
        return false;
      let n = amount;
      const armorBefore = p.armor, helmetBefore = p.helmet;
      if (options.armorResolved) {
        p.armor = options.armorLeft;
      } else {
        if (options.headshot) n *= 4;
        if (!options.fall && p.armor > 0 && (!options.headshot || p.helmet)) {
          const absorb = Math.min(p.armor, n * 0.5);
          p.armor -= absorb;
          n -= absorb;
        }
      }
      if (p.armor <= 0) p.helmet = false;
      const source = options.c4Bomb ? "c4" : options.weapon;
      const firearm = typeof source === "string" && CZ.weaponProfile?.(source)?.id === source;
      const weapon = firearm || ["combat_knife", "frag_grenade", "c4"].includes(source) ? source : null;
      const shot = options.shot;
      if (a && a.team !== p.team && weapon && weapon !== "c4") {
        CZ.recordWeaponDamage(s.weaponStats[hooks.statsOwner?.(a, options) ?? a.id] ||= {}, weapon, Math.min(p.health, n), n >= p.health,
          firearm && options.headshot, shot);
      }
      p.health -= n;
      m.emit("damage", {
        player: id,
        ...(shot && CZ.weaponProfile?.(weapon)?.pellets > 1 ? {impactGroup:shot} : {}),
        amount: n,
        position: { ...p.position },
        attacker: attackerId,
        cause: options.cause ?? (options.fall ? "fall" : options.c4Bomb ? "c4" : options.weapon ? "weapon" : "world"),
        hitgroup: options.hitgroup ?? (options.headshot ? "head" : "generic"),
        armorHit: p.armor < armorBefore,
        helmetHit: !!helmetBefore && p.armor < armorBefore && (options.hitgroup === "head" || !!options.headshot),
      });
      p.lastDamageAt = s.elapsed;
      p.damageSequence = (p.damageSequence || 0) + 1;
      if (p.health <= 0) {
        p.health = 0;
        p.alive = false;
        refunds.onDeath(p);
        p.reload = null;
        p.action = null;
        p.deaths++;
        m.mode?.onDeath?.(p, a);
        // Pack a shared caliber once, with the primary gun when both slots use it.
        const guns = p.inventory.filter(w => w !== "combat_knife");
        guns.sort((a,b) => Number(c.items[b]?.slot === "primary") - Number(c.items[a]?.slot === "primary"));
        for (const item of guns) dropWeapon(p, item, true);
        p.looseReserve = {};
        p.inventory = [];
        p.weapon = null;
        m.resetBotScope(p);
        p.armor = 0;
        p.helmet = false;
        p.hasDefusalKit = false;
        p.nvg = false;
        if (a && a !== p) {
          if (a.team === p.team) m.award(a.id, -c.teamKillPenalty);
          else {
            a.kills++;
            m.award(a.id, c.killReward);
          }
        }
        const explosion = options.explosion || weapon === "frag_grenade" || weapon === "c4";
        let cause = options.cause ?? "world";
        if (options.fall) cause = "fall";
        else if (explosion) cause = "explosion";
        else if (weapon) cause = "weapon";
        m.emit("death", {
          player: id,
          attacker: weapon === "c4" ? null : a?.id ?? null,
          weapon,
          cause,
          headshot: cause === "weapon" && firearm && !!options.headshot,
          wallbang: !!(firearm && options.wallbang),
          noscope: !!(firearm && shot?.noscope),
          silenced: !!(firearm && shot?.silenced),
          blind: !!(weapon && weapon !== 'c4' && (shot?.blind || options.blind)),
          backstab: weapon === 'combat_knife' && !!options.backstab,
        });
      }
      return true;
    };
    m.endRound = (team, reason, options = {}) => {
      if (!["live", "planted"].includes(s.phase)) return false;
      s.phase = "roundEnd";
      s.winner = team;
      s.reason = reason;
      s.score[team]++;
      s.endRemaining = c.roundEndTime;
      const loser = team === "OPS" ? "MRC" : "OPS";
      loss[team] = 0;
      loss[loser]++;
      m.awardTeam(team, options.objective ? c.objectiveWin : c.roundWin);
      m.awardTeam(
        loser,
        lossReward(loss[loser]),
      );
      if (team === "OPS" && s.objective.planted)
        m.awardTeam("MRC", c.plantLossBonus);
      m.emit("roundEnd", { winner: team, reason });
      for (const p of s.players) {
        p.botMoving = false;
        p.botTriggerHeld = false;
        if (!p.human && p.alive && p.ammo[p.weapon]) m.reload?.(p.id);
      }
      return true;
    };
    const humanTeam = opts.playerTeam === "MRC" ? "MRC" : "OPS";
    function addPlayer(team, human) {
      const index = s.players.filter((p) => p.team === team).length;
      // Local play retains its special player ID. A hosted roster keeps
      // stable seat IDs across ownership changes and the halftime swap.
      const id = human ? "human" : team + "-" + index;
      const p = {
        id,
        team,
        human: human || !!opts.humanSeats?.has(id),
        alive: true,
        position: { x: 0, y: 0, z: 0 },
        health: c.health,
        money: c.mp_startmoney,
        kills: 0,
        deaths: 0,
        points: 0,
        lastDamageAt: -Infinity,
      };
      defaultLoadout(p);
      s.players.push(p);
    }
    const observing = opts.playerTeam === "spectator";
    if (!observing) addPlayer(humanTeam, true);
    // Sizes count operators, including the local player. Keep the original
    // bot quota for callers that don't specify an opening roster.
    const sizes = opts.teamSizes;
    if (sizes !== undefined && (!sizes || typeof sizes !== 'object' ||
        Object.keys(sizes).length !== 2 || !['OPS','MRC'].every(team =>
          Object.hasOwn(sizes,team) && Number.isInteger(sizes[team]) &&
          sizes[team] >= 1 && sizes[team] <= c.teamSize))) throw RangeError('Invalid team sizes');
    const botSlots = sizes ? sizes.OPS + sizes.MRC - s.players.length : observing ? 2 * c.teamSize : c.bot_quota;
    for (let i = 0; i < botSlots; i++) {
      const counts = {OPS: s.players.filter((p) => p.team === "OPS").length,
        MRC: s.players.filter((p) => p.team === "MRC").length};
      const available = ["OPS", "MRC"].filter((team) => counts[team] < (sizes ? sizes[team] : c.teamSize));
      if (!available.length) break;
      available.sort((a, b) => counts[a] - counts[b]);
      addPlayer(available[0], false);
    }
    // Preserve deterministic CT-then-T actor ordering for mode interaction selection.
    s.players.sort((a, b) => (a.team === "OPS" ? 0 : 1) - (b.team === "OPS" ? 0 : 1));
    m.startRound = () => {
      if (s.round) hooks.beforeRound?.(m);
      env?.reset?.();
      for (const [id, plan] of currentBuy) previousBuy.set(id, plan);
      currentBuy.clear();
      refunds.reset();
      s.round++;
      if (c.mp_halftime && s.round === c.mp_halftime + 1) {
        previousBuy.clear();
        for (const p of s.players) {
          p.team = p.team === "OPS" ? "MRC" : "OPS";
          p.money = c.mp_startmoney;
          defaultLoadout(p);
        }
        const score = s.score.OPS;
        s.score.OPS = s.score.MRC;
        s.score.MRC = score;
        loss = { OPS: 0, MRC: 0 };
        m.emit("sideswap");
      }
      s.phase = "freeze";
      s.roundElapsed = 0;
      s.remaining = c.mp_roundtime * 60;
      s.freezeRemaining = c.mp_freezetime;
      s.winner = null;
      s.reason = null;
      s.drops = [];
      m.mode = null;
      // The host resets its listener and voices after spawning. Present each
      // remote player's equipment on the match clock once play has started.
      spawnGear.clear();
      const bots = s.players.filter(p => !p.human);
      bots.forEach((p, index) => spawnGear.set(p, {
        at: Math.min(c.mp_freezetime, 1.8) * (index + 1) / (bots.length + 1),
        item: null,
      }));
      for (const p of s.players) {
        if (!p.alive) defaultLoadout(p);
        p.reload = null;
        p.alive = true;
        p.health = c.health;
        p.lastDamageAt = -Infinity;
        p.drawUntil = 0;
        m.resetBotScope(p);
        p.cooldown = 0;
        p.primedGrenade = null;
        p.grenadeRecoveryUntil = 0;
        p.blindedUntil = p.visionBlockedUntil = 0;
        p.botTriggerHeld = false;
        delete p.lastSlash;
        p.speed = 0;
        p.punch = null;
        p.accuracy = null;
        p.action = null;
        const sp = map.spawns[p.team];
        p.position = {
          ...sp[
            s.players.filter((q) => q.team === p.team).indexOf(p) % sp.length
          ],
        };
        if (!p.human && c.botBuy && !m.botEconomy) {
          m.buy(p.id, p.team === "OPS" ? "kestrel_m4" : "kz_47");
          replenishBot(p, "primammo");
          replenishBot(p, "secammo");
          m.buy(p.id, "ballistic_vest");
          if (p.team === "OPS") m.buy(p.id, "defusal_kit");
          if ((env?.lightLevel?.(p.position) ?? 1) < c.botMinLight)
            m.buy(p.id, "nvg");
        }
      }
      const factory = CZ.modeFactories[opts.mode || "defusal"];
      if (!factory) throw Error("Unknown mode " + opts.mode);
      m.mode = factory(m, opts.playerRole);
      if (c.botBuy && m.botEconomy) m.botEconomy.buyRound();
      m.emit("roundStart", {
        round: s.round,
        layer: env?.announce?.() || "Clear",
      });
    };
    function advance(dt, inputs, seconds, continuingActor, combatSeconds = dt) {
      s.elapsed += seconds;
      env?.update?.(dt, {
        players: s.players,
        elapsed: s.elapsed,
        onEvent: (e) => m.emit("environment", { event: e }),
      });
      if (s.phase === "matchEnd") return;
      if (s.phase === "roundEnd") {
        s.endRemaining -= seconds;
        if (s.endRemaining <= 0) {
          if (
            (c.mp_maxrounds && s.round >= c.mp_maxrounds) ||
            (c.mp_winlimit &&
              Math.max(s.score.OPS, s.score.MRC) >= c.mp_winlimit) ||
            (c.mp_timelimit && s.elapsed >= c.mp_timelimit * 60)
          ) {
            s.phase = "matchEnd";
            m.emit("matchEnd");
          } else m.startRound();
        }
        return;
      }
      s.roundElapsed += seconds;
      if (s.phase === "freeze") {
        for (const [p, gear] of spawnGear) {
          if (s.roundElapsed < gear.at) continue;
          spawnGear.delete(p);
          if (p.alive) m.emit("spawnGear", { player: p.id, item: gear.item });
        }
        s.freezeRemaining -= seconds;
        if (s.freezeRemaining <= 0) {
          s.phase = "live";
          m.emit("live");
        }
        return;
      }
      dt = Math.min(dt, Math.max(0, s.remaining));
      seconds = Math.min(seconds, Math.max(0, s.remaining));
      s.remaining -= seconds;
      const all = { ...inputs };
      // Production maps may supply a bounded perception/decision pass. Other
      // modes retain the foundation controller below.
      hooks.beforeBots?.(dt);
      for (const p of s.players) {
        if (!p.alive) continue;
        const cooldown = (p.cooldown || 0) - combatSeconds;
        p.cooldown = cooldown > 1e-9 ? cooldown : 0;
        if (env?.isLethal?.(p.position)) {
          m.damage(p.id, c.health + c.armor, null, { cause: "world" });
          continue;
        }
        if (p.human) continue;
        const control = hooks.botControl?.(p, dt, combatSeconds);
        if (c.botMode === "tactical" && control) m.updateBotReadiness?.(p, control);
        m.updateBotAccuracy?.(p,combatSeconds,!!control?.fire);
        p.walking = !!control?.walking;
        const defaultTarget = control ? null : m.mode.botTarget?.(p);
        const target = control ? control.target : hooks.botTarget?.(p, defaultTarget) ?? defaultTarget;
        if (Number.isFinite(control?.yaw)) p.yaw = control.yaw;
        if (Number.isFinite(control?.pitch)) p.pitch = control.pitch;
        const before = { ...p.position };
        if (target?.position) {
          // Plant presentation may bring the operator closer to the fixed C4,
          // beyond the navigation goal's stopping radius. Keep navigation from
          // pulling that operator back and restarting the keypad every frame.
          // Releasing interaction still lets a new command move/cancel normally.
          const planting = target.interact && s.objective?.action === "plant" &&
            s.objective.actor === p.id;
          if (
            !planting && CZ.distance(before, target.position) >
            (target.interact
              ? c.interactionDistance * 0.6
              : c.plantMoveTolerance)
          )
            m.move(p, target.position, dt, m.speed(p));
          else hooks.settlePlayer?.(p, dt);
        } else hooks.settlePlayer?.(p, dt);
        // The capsule may be braking, obstructed, airborne or moving sideways.
        // Sample what it actually travelled, including a settle step.
        p.speed = dt > 0 ? Math.hypot(p.position.x-before.x,p.position.z-before.z)/dt : 0;
        // Vertical displacement still interrupts objective interactions.
        const moving = Math.hypot(p.speed, dt>0 ? (p.position.y-before.y)/dt : 0) > .12;
        p.botMoving = moving;
        const pickup = control?.pickupDrop || target?.drop;
        const pickedUp = (m.botRecovery && pickup && m.pickup(p.id,pickup,true)) || (moving && m.touchPickup(p));
        all[p.id] = { interact: !!target?.interact, hostageId: target?.hostageId, moving, ...inputs[p.id] };
        if (control) {
          if (pickedUp) { p.botTriggerHeld = false; continue; }
          // Carry only the fraction of this tick past an automatic shot's
          // deadline. A release, a missed firing opportunity or a switch
          // must never bank time for the next trigger press.
          const carry = p.botTriggerHeld && cooldown < 0 && cooldown > -combatSeconds ? -cooldown : 0;
          p.botTriggerHeld = !!control.fire;
          if (control.switchTo) m.selectWeapon(p.id, control.switchTo);
          else if (control.reload) m.reload(p.id);
          const enemy = m.getCombatant(control.enemyId);
          if (control.fire && enemy?.alive && enemy.team !== p.team && p.cooldown <= 0 &&
              (!hooks.canTarget || hooks.canTarget(p, enemy)) &&
              (hooks.botFire || !hooks.lineOfSight || hooks.lineOfSight(p.position, enemy.position, p, enemy))) {
            if (hooks.botFire) hooks.botFire(p, enemy, control, carry);
            else m.fire(p.id, enemy.id, { bot: true });
          } else if (control.fire && !control.enemyId && control.coverPoint && c.botMode === "tactical" &&
              p.cooldown <= 0 && !p.reload && (!hooks.canTarget || hooks.canTarget(p))) {
            hooks.botFire?.(p, null, control, carry);
          }
          continue;
        }
        const enemy = m
          .alive(p.team === "OPS" ? "MRC" : "OPS")
          .find(
            (e) =>
            (!hooks.canTarget || hooks.canTarget(p, e)) &&
              CZ.distance(e.position, p.position) <
                Math.min(
                  c.botAttackRange,
                  env?.visibilityMeters?.(p.position) ?? Infinity,
                  !p.nvg &&
                    !e.flashlight &&
                    !(e.muzzleUntil > s.elapsed) &&
                    (env?.lightLevel?.(e.position) ?? 1) < c.botMinLight
                    ? c.botDarkRange
                    : Infinity,
                ) &&
              (!hooks.lineOfSight || hooks.lineOfSight(p.position, e.position)),
          );
        const ready = hooks.botReady?.(p, enemy) ?? true;
        if (enemy && ready && p.cooldown <= 0) m.fire(p.id, enemy.id, { bot: true });
      }
      m.mode.update(opts.mode === "defusal" ? seconds : dt, all, continuingActor);
      if (!["live", "planted"].includes(s.phase)) return;
      if (s.remaining <= 0) {
        if (m.mode.onTimeout) m.mode.onTimeout();
        else m.endRound(opts.mode === "hostage" ? "MRC" : "OPS", "timeout");
      } else if (m.mode.checkElimination) m.mode.checkElimination();
      else if (!m.alive("OPS").length) m.endRound("MRC", "elimination");
      else if (!m.alive("MRC").length && !m.mode.armed?.())
        m.endRound("OPS", "elimination");
    }
    // Simulation callers supply the interval their inputs cover. Browser hosts
    // additionally supply active wall time and sample new interactions at frame end.
    m.tick = (dt, inputs = {}, activeSeconds, frameActor = s.objective?.actor ?? null) => {
      dt = Math.max(0, Math.min(dt, 1));
      if (activeSeconds === undefined) return advance(dt, inputs, dt);
      if (!(activeSeconds > 0) || !Number.isFinite(activeSeconds)) return;
      let remaining = activeSeconds;
      while (remaining > 0 && s.phase !== "matchEnd") {
        const phase = s.phase;
        let deadline = phase === "freeze" ? s.freezeRemaining :
          phase === "roundEnd" ? s.endRemaining : s.remaining;
        const objective = s.objective;
        if (frameActor && objective?.actor === frameActor && objective.required > objective.progress)
          deadline = Math.min(deadline, objective.required - objective.progress);
        const seconds = Math.min(remaining, Math.max(0, deadline));
        advance(dt * (seconds / activeSeconds), inputs, seconds, frameActor, combatInterval(activeSeconds) * (seconds / activeSeconds));
        remaining -= seconds;
        if (seconds === 0 && phase === s.phase) break;
      }
    };
    m.fallDamage = (id, distance) =>
      m.damage(
        id,
        Math.max(0, distance - c.fallSafeDistance) * c.fallDamagePerMeter,
        null,
        { fall: true },
      );
    m.snapshot = () => JSON.parse(JSON.stringify(s));
    m.chatAudience = (id) => {
      const p = m.getPlayer(id);
      return s.players
        .filter((q) => (p.alive ? q.alive : !q.alive))
        .map((q) => q.id);
    };
    m.botRecovery = CZ.createBotEconomy?.(m, opts.seed || 1);
    if (c.botMode === "tactical") m.botEconomy = m.botRecovery;
    m.startRound();
    return m;
  };
})(globalThis);

// The archived controller stores the feet. simulation changes hull about its centre in air.
