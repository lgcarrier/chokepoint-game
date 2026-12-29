import { combatInterval } from '../combat/timing.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { CPWeaponRules, weaponModeProfile } from '../combat/firearms.js';
import { knifeArmorRatio, knifeHitgroup, knifeRange, knifeSwing } from '../combat/knife.js';
import { resolveRoundDamage } from '../simulation/round.js';
import { classicHostages, hostageFrames, hostageThemes } from '../simulation/hostage-frames.js';
import { createHostageFear } from './hostage-fear.js';
import { createHostageMotion, createHostageRecovery } from '../bots/rescue.js';

// Match-local buying and weapon selection for the tactical game controller.
(function (CZ) {
  "use strict";
  const specialties = ["Rifle", "Rifle", "SMG", "Shotgun", "Sniper", "Sniper", "Machine gun"];
  const baseScores = { Pistol: 24, SMG: 51, Shotgun: 50, Rifle: 68, Sniper: 60, "Machine gun": 56 };
  const observedRounds = 6;

  // An independent hash keeps personal tastes stable without consuming match or combat RNG.
  function draw(seed, key, suffix = []) {
    // Preserve seeded loadouts across changes to the human-readable actor ID.
    const slotBytes = key.startsWith('OPS-') ? [99, 116] : key.startsWith('MRC-') ? [116] : [];
    let value = (2166136261 ^ seed) >>> 0;
    for (const byte of slotBytes) value = Math.imul(value ^ byte, 16777619);
    for (let i = slotBytes.length ? 3 : 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619);
    for (const byte of suffix) value = Math.imul(value ^ byte, 16777619);
    value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
    return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
  }

  CZ.createBotEconomy = function (match, seed) {
    const { state, config } = match;
    const profiles = new Map(), ratings = new Map(), observations = new Map(), latest = new Map();
    const purchases = {}, recoveries = {};
    const equipped = new Map();
    let purchasedRound = 0;
    const items = config.items;
    const firearm = id => CZ.weaponProfile?.(id);
    function preference(bot) {
      if (!profiles.has(bot.id)) {
        const sample = key => draw(seed, bot.id + "/" + key);
        profiles.set(bot.id, {
          family: specialties[Math.floor(sample("family") * specialties.length)],
          boldness: sample("boldness"), patience: sample("patience"),
          saving: sample("saving"), armorFirst: sample("armor") < .7,
          utility: sample("utility") < .5 ? "smoke_grenade" : "stun_grenade",
        });
      }
      return profiles.get(bot.id);
    }
    function observeAlly(bot, ally) {
      const category = firearm(ally?.weapon)?.category;
      if (!bot?.alive || !ally?.alive || bot.id === ally.id || bot.team !== ally.team || !category) return null;
      if (!observations.has(bot.id)) observations.set(bot.id, new Map());
      const allies = observations.get(bot.id);
      if (!allies.has(ally.id)) allies.set(ally.id, {latest:null, byRound:new Map()});
      const history = allies.get(ally.id);
      if (!history.byRound.has(state.round)) {
        for (const round of history.byRound.keys()) {
          if (state.round - round >= observedRounds) history.byRound.delete(round);
        }
        history.byRound.set(state.round,new Set());
      }
      history.byRound.get(state.round).add(category);
      const clue = { id: ally.id, weapon: ally.weapon, category, round: state.round, at: state.elapsed };
      history.latest = clue;
      return { ...clue };
    }
    function observedAllies(bot) {
      return [...(observations.get(bot.id)?.values() || [])]
        .map(history => history.latest)
        .filter(clue => state.round - clue.round <= 1)
        .map(clue => ({ ...clue }));
    }
    function alliedHabits(bot) {
      const habits = [];
      for (const [id,history] of observations.get(bot.id) || []) {
        const categoryRounds = {};
        let roundsSeen = 0;
        for (const [round,categories] of history.byRound) {
          if (state.round - round >= observedRounds) continue;
          roundsSeen++;
          for (const family of categories) categoryRounds[family] = (categoryRounds[family] || 0) + 1;
        }
        if (roundsSeen) habits.push({id,roundsSeen,categoryRounds});
      }
      return habits;
    }
    function score(bot, id, distance) {
      const profile = firearm(id);
      if (!profile) return -Infinity;
      const family = profile.category;
      if (!ratings.has(bot.id)) ratings.set(bot.id, new Map());
      const personal = ratings.get(bot.id);
      if (!personal.has(id)) {
        const affinity = preference(bot).family === family ? 23 : 0;
        const favorite = affinity && id === "apex_338" ? 9 : 0;
        personal.set(id, baseScores[family] + affinity + favorite +
          Math.min(16, (items[id]?.price || 0) / 280) + draw(seed, bot.id + "/taste/", match.map?.affinitySeeds?.[id] ?? Array.from(profile.id, letter => letter.charCodeAt(0))) * 7);
      }
      let value = personal.get(id);
      if (Number.isFinite(distance)) {
        if (distance < 10 && family === "Sniper") value -= 99 * Math.min(1, (10-distance) / 5);
        if (distance < 8 && family === "Shotgun") value += 18;
        if (distance > 15 && family === "Shotgun") value -= 36;
        if (distance > 19 && family === "Sniper") value += 18;
      }
      return value;
    }
    function ammoFor(id, stored) {
      return stored || { ammo: firearm(id)?.magSize || 0, reserve: 0 };
    }
    function carriedScore(bot, id, distance) {
      const ammo = ammoFor(id, bot.ammo[id]);
      if (ammo.ammo + ammo.reserve <= 0) return -Infinity;
      return score(bot, id, distance) - (ammo.ammo === 0 && Number.isFinite(distance) ? 90 : 0);
    }
    function chooseWeapon(bot, distance) {
      let best = bot.inventory.includes("combat_knife") ? "combat_knife" : null, bestScore = -Infinity;
      for (const id of bot.inventory) {
        if (!firearm(id) || match.mode?.canEquip?.(bot, id) === false) continue;
        const rating = carriedScore(bot, id, distance) + (bot.weapon === id ? 3 : 0);
        if (rating > bestScore) { bestScore = rating; best = id; }
      }
      return best;
    }
    function recoveryScore(bot,id,drop) {
      const gun = firearm(id);
      if (!gun) return -Infinity;
      const supply = ammoFor(id,drop ? drop.ammo : bot.ammo[id]);
      const reserve = drop ? Math.min(gun.reserveMax,match.reserveFor(bot,id) + supply.reserve) : supply.reserve;
      if (supply.ammo + reserve <= 0) return -Infinity;
      // Compare loaded firepower and up to one spare magazine. Beyond that,
      // extra rounds are insurance rather than a reason to prefer a weaker gun.
      const hit = gun.damage * gun.pellets * (.5 + .5 * gun.armorRatio);
      const loaded = supply.ammo / gun.magSize;
      const spare = Math.min(1,reserve / gun.magSize);
      return score(bot,id) + Math.min(50,hit * .85) + loaded * 28 + spare * 4;
    }
    function wantsDrop(bot, drop) {
      const id = drop?.item;
      if (!items[id] || !firearm(id) || match.mode?.canEquip?.(bot, id) === false) return false;
      const candidate = recoveryScore(bot,id,drop);
      if (!Number.isFinite(candidate)) return false;
      const old = bot.inventory.find(other => items[other]?.slot === items[id].slot);
      if (!old) return true;
      return candidate > recoveryScore(bot,old) + 8;
    }
    function findRecovery(bot, { visible, pathLength, maxDistance = 8 } = {}) {
      if (!bot.alive || typeof visible !== "function" || typeof pathLength !== "function") return null;
      const nearby = state.drops.map(drop => ({ drop, distance: CZ.distance(bot.position, drop.position) }))
        .filter(option => option.distance <= maxDistance)
        .sort((a, b) => a.distance - b.distance);
      let best = null, bestScore = -Infinity, paths = 0;
      for (const { drop } of nearby.slice(0, 8)) {
        if (!visible(bot.position, drop.position) || !wantsDrop(bot, drop)) continue;
        const length = pathLength(bot.position, drop.position);
        paths++;
        if (Number.isFinite(length) && length >= 0 && length <= maxDistance * 1.5) {
          const rating = recoveryScore(bot,drop.item,drop) - length * 2;
          if (rating > bestScore) { best = drop; bestScore = rating; }
        }
        if (paths >= 2) break;
      }
      return best;
    }
    function spend(bot, id, receipt) {
      if (!match.buy(bot.id, id)) return false;
      receipt.push(id);
      purchases[id] = (purchases[id] || 0) + 1;
      return true;
    }
    function assignment(bot) {
      const objective = state.objective;
      const role = objective.carrier === bot.id ? "carrier" : objective.kind === "defusal" ?
        (bot.team === "OPS" ? "defense" : "support") : "support";
      const goals = Object.values(match.map.siteGoals || {});
      if (!goals.length) {
        for (const box of Object.values(match.map.sites || {})) goals.push(CZ.groundCenter(box));
      }
      if (!goals.length && match.map.rescueGoal) goals.push(match.map.rescueGoal);
      // This is a public map distance, independent of hidden enemy locations.
      const approach = goals.length ? Math.min(...goals.map(p => CZ.distance(bot.position,p))) : 0;
      return { role, approach };
    }
    function buyFor(bot, lastRound) {
      const taste = preference(bot);
      const receipt = [], startingMoney = bot.money;
      const offers = match.buyItems(bot.id);
      const firearms = offers.filter(item => firearm(item.id));
      const {role,approach} = assignment(bot);
      const defaultSpeed = CZ.movement.speed("combat_knife");
      let sniperHabit = 0;
      for (const ally of alliedHabits(bot)) {
        const rounds = ally.categoryRounds.Sniper || 0;
        sniperHabit = Math.max(sniperHabit, Math.min(1, rounds / 3) * rounds / ally.roundsSeen);
      }
      const rank = item => {
        const speed = CZ.movement.speed(item.id);
        const travelPenalty = approach * (1/speed - 1/defaultSpeed) * (role === "carrier" ? 4 : 1);
        return score(bot, item.id) - travelPenalty - (firearm(item.id).category === "Sniper" ? 5 * sniperHabit : 0);
      };
      const primaries = firearms.filter(item => item.slot === "primary" && match.mode?.canEquip?.(bot, item.id) !== false)
        .sort((a,b) => rank(b) - rank(a) || a.id.localeCompare(b.id));
      const wanted = primaries[0];
      const old = bot.inventory.find(id => items[id]?.slot === "primary");
      const affordable = primaries.find(item => item.price <= bot.money && !bot.inventory.includes(item.id));
      const needsUpgrade = wanted && (!old || wanted.id !== old && rank(wanted) > carriedScore(bot, old) + 10);
      const nextIncome = lastRound ? 0 : match.minimumRoundIncome(bot.team);
      const savingFor = !lastRound && needsUpgrade && wanted.price > bot.money &&
        taste.saving >= .38 && bot.money > config.mp_startmoney;
      const reserve = savingFor ? Math.max(0, wanted.price - nextIncome) : 0;
      const saving = savingFor && (!affordable || bot.money - affordable.price < reserve);
      const buy = id => {
        const offer = offers.find(item => item.id === id);
        return offer && bot.money - offer.price >= reserve && spend(bot, id, receipt);
      };
      if (affordable && !saving && (!old || rank(affordable) > carriedScore(bot, old) + 10)) {
        buy(affordable.id);
      }
      const refill = item => match.replenishBot(bot,item,reserve,() => spend(bot,item,receipt));
      refill("primammo");
      const buyArmor = () => {
        const worn = bot.armor < config.armor * .6;
        if (!bot.helmet && (worn || lastRound) && buy("vest_helmet")) return;
        if (worn) buy("ballistic_vest");
      };
      if (!saving) {
        if (taste.armorFirst) buyArmor();
        if (bot.team === "OPS" && !bot.hasDefusalKit) buy("defusal_kit");
        if (!taste.armorFirst) buyArmor();
        buy(taste.utility);
        if (lastRound) {
          buy("frag_grenade");
          buy(taste.utility === "smoke_grenade" ? "stun_grenade" : "smoke_grenade");
          const sidearm = firearms.filter(item => item.slot === "secondary" && item.price <= bot.money)
            .sort((a,b) => rank(b) - rank(a))[0];
          const owned = bot.inventory.find(id => items[id]?.slot === "secondary");
          if (sidearm && rank(sidearm) > carriedScore(bot, owned)) buy(sidearm.id);
        }
        if ((match.environment?.lightLevel?.(bot.position) ?? 1) < config.botMinLight && !bot.nvg) buy("nvg");
      }
      refill("secammo");
      bot.weapon = chooseWeapon(bot);
      const complete = wanted && bot.inventory.includes(wanted.id) && bot.armor >= config.armor * .6 &&
        (!items.defusal_kit || bot.team !== "OPS" || bot.hasDefusalKit) &&
        (!items[taste.utility] || bot.grenades[taste.utility] > 0);
      const decision = receipt.length ? (complete ? "full" : "partial") : saving ? "save" : "keep";
      latest.set(bot.id, { round: state.round, opening: startingMoney, closing: bot.money,
        bought: receipt, decision, saving: !!saving, wanted: wanted?.id || null, lastRound: !!lastRound,
        role, nearestGoalMeters: approach, minimumNextIncome: nextIncome, observedSniperHabit: sniperHabit });
    }
    function buyRound() {
      if (purchasedRound === state.round) return;
      purchasedRound = state.round;
      const lastRound = state.round === config.mp_halftime || state.round === config.mp_maxrounds ||
        config.mp_winlimit > 0 && Math.max(state.score.OPS, state.score.MRC) >= config.mp_winlimit - 1;
      for (const bot of state.players) {
        if (!bot.human && bot.alive && match.canBuy(bot.id)) buyFor(bot, lastRound);
      }
    }
    function notePickup(bot, id) {
      recoveries[id] = (recoveries[id] || 0) + 1;
      equipped.set(bot.id, id);
    }
    function diagnostics() {
      return { purchases: { ...purchases }, recoveries: { ...recoveries },
        bots: state.players.filter(p => !p.human).map(bot => ({
          id: bot.id, preference: { ...preference(bot) }, lastBuy: latest.get(bot.id) || null,
          lastPickup: equipped.get(bot.id) || null, observations: observedAllies(bot), habits: alliedHabits(bot),
        })) };
    }
    return { preference, chooseWeapon, observeAlly, observedAllies, alliedHabits, findRecovery, wantsDrop, notePickup, buyRound, diagnostics };
  };
})(globalThis.CZ = globalThis.CZ || {});

(function (root) {
  "use strict";
  const CZ = (root.CZ = root.CZ || {});
  CZ.botDrawSeconds = .32;
  // Shared numerical firearm data/rules are evaluated by the page before this module.
  CZ.weaponProfile = (id) =>
    typeof CP_WEAPON_DATA !== "undefined" ? CP_WEAPON_DATA.guns[id] : null;
  CZ.installWeapons = function (m) {
    const s = m.state,
      c = m.config;
    const ammo = (p) => {
      const profile = CZ.weaponProfile(p.weapon);
      if (!profile) return null;
      return (
        p.ammo[p.weapon] ||
        (p.ammo[p.weapon] = {
          ammo: profile.magSize,
          reserve: 0,
        })
      );
    };
    m.selectWeapon = (id, weapon) => {
      const p = m.getPlayer(id);
      if (
        !p?.alive ||
        !p.inventory.includes(weapon) ||
        m.mode?.canEquip?.(p, weapon) === false
      )
        return false;
      if (p.weapon !== weapon) {
        if (!p.human && ["live","planted"].includes(s.phase)) p.drawUntil = s.elapsed + CZ.botDrawSeconds;
        if (p.accuracy) delete p.accuracy[weapon];
        m.resetBotScope(p);
      }
      p.weapon = weapon;
      p.reload = null;
      return true;
    };
    m.reload = (id) => {
      const p = m.getPlayer(id),
        profile = p && CZ.weaponProfile(p.weapon),
        a = p && ammo(p);
      if (
        !p?.alive ||
        s.phase === "matchEnd" ||
        !profile ||
        p.reload ||
        p.primedGrenade || p.grenadeRecoveryUntil > s.elapsed ||
        a.ammo >= profile.magSize ||
        a.reserve <= 0
      )
        return false;
      m.resetBotScope(p);
      p.reload = {
        remaining:
          profile.reloadTime ||
          profile.reloadStart +
            profile.reloadShell * Math.min(profile.magSize - a.ammo, a.reserve),
        weapon: p.weapon,
        empty: a.ammo <= 0,
      };
      p.reload.duration = p.reload.remaining;
      if (p.accuracy && typeof CPWeaponRules !== "undefined")
        p.accuracy[p.weapon]=CPWeaponRules.reloadedAccuracy(profile,p.accuracy[p.weapon]);
      p.reload.nextShell = profile.reloadShell ? profile.reloadStart + profile.reloadShell : null;
      m.emit("reload", { player: id, weapon:p.weapon, phase:"start", empty:p.reload.empty, duration: p.reload.remaining });
      return true;
    };
    // The tactical controller can request an interruption, never a shell transfer.
    // The reload clock below has already committed the shells available this tick.
    m.updateBotReadiness = (p, control) => {
      if (control.interruptReload && p.reload?.nextShell != null &&
          p.reload.weapon === p.weapon && p.ammo[p.weapon]?.ammo > 0) p.reload = null;
      if (!control.scoped || p.reload || control.switchTo || control.reload ||
          p.drawUntil > s.elapsed || CZ.weaponProfile(p.weapon)?.category !== "Sniper") {
        if (p.scoped || p.resumeScope) m.resetBotScope(p);
        return;
      }
      if (p.scoped || (p.resumeScope && p.cooldown > 0)) return;
      p.scoped = true;
      p.scopeReadyAt = s.elapsed + (p.resumeScope ? 0 : .2);
      p.resumeScope = false;
    };
    function fireKnife(p, targetId, options) {
      const weapon = 'combat_knife', stab = options.secondaryKnife === true;
      const resolved = options.bot && m.hooks.resolveBotShot?.(p, {
        profile:null, spread:0, pellets:1, targetId, direction:options.direction, secondaryKnife:stab,
      });
      const direction = resolved?.direction ?? options.direction ??
        {x:Math.sin(p.yaw || 0), y:0, z:Math.cos(p.yaw || 0)};
      const hit = (resolved?.hits ?? options.hits ?? [{targetId, headshot:options.headshot}])[0];
      const actor = hit && m.getCombatant(hit.targetId);
      // An actual ray measures the first body surface. The rules-only
      // controller has no body volumes and falls back to actor positions.
      const range = knifeRange(stab);
      const distance = actor && (Number.isFinite(hit.distance) ? hit.distance : CZ.distance(p.position,actor.position));
      const target = actor?.alive && distance <= range && (resolved || hooksLOS(m, p, actor)) ? actor : null;
      const swing = knifeSwing(stab, s.elapsed, p.lastSlash, direction, target);
      if (!stab) p.lastSlash = s.elapsed;
      p.cooldown = swing.cooldown;
      m.emit('shot', {player:p.id, weapon, target:target?.id ?? null, secondaryKnife:stab,
        direction:{...direction}, distance:target ? distance : resolved?.distance ?? range,
        contact:target ? 'hit' : resolved?.contact ?? 'miss'});
      if (target) {
        const info = {weapon, hitgroup:knifeHitgroup(hit.headshot ? 'head' : hit.hitgroup),
          backstab:swing.backstab, blind:p.blindedUntil > s.elapsed};
        if (options.bot && m.hooks.weaponDamage) m.hooks.weaponDamage(target,swing.damage,p,info);
        else resolveRoundDamage(m,target,swing.damage,p.id,{...info,type:weapon,armorRatio:knifeArmorRatio});
      }
      return true;
    }
    m.fire = (id, targetId, options = {}) => {
      const p = m.getPlayer(id);
      if (
        !p?.alive ||
        !p.weapon ||
        !["live", "planted"].includes(s.phase) ||
        p.cooldown > 1e-9 || (p.drawUntil ?? 0) > s.elapsed ||
        p.reload ||
        p.primedGrenade || p.grenadeRecoveryUntil > s.elapsed ||
        (options.bot && (p.visionBlockedUntil > s.elapsed ||
          (c.botMode === "tactical" && p.scoped && p.scopeReadyAt > s.elapsed)))
      )
        return false;
      const weapon = p.weapon;
      if (weapon === 'combat_knife') return fireKnife(p, targetId, options);
      const base = CZ.weaponProfile(weapon);
      if (!base) return false;
      const a = ammo(p);
      if (a.ammo <= 0) {
        m.reload(id);
        return false;
      }
      a.ammo--;
      // A suppressor travels with the gun. Bots use standard fire even if
      // a previous owner selected burst, preserving that choice for pickup.
      const mode = {scope:p.scoped, silenced:!!a.silenced, burst:false};
      const profile = mode.silenced || mode.scope ? weaponModeProfile(base,mode) : base;
      const blind = p.blindedUntil > s.elapsed;
      const shot = profile && CZ.beginWeaponShot(s.weaponStats[id] ||= {}, profile, p.scoped, a?.silenced, blind);
      const carry = options.bot && profile.trigger === 'auto' ? options.carry || 0 : 0;
      p.cooldown = profile.cycleTime - Math.min(profile.cycleTime, carry);
      p.muzzleUntil = s.elapsed + c.muzzleRevealTime;
      let spread = 0, accuracy;
      if (options.bot && profile && typeof CPWeaponRules !== "undefined") {
        p.accuracy = p.accuracy || {};
        accuracy =
          p.accuracy[p.weapon] ||
          (p.accuracy[p.weapon] = CPWeaponRules.createAccuracy(profile));
        spread = CPWeaponRules.prepareAccuracy(
          profile,
          p,
          accuracy,
          s.elapsed,
          mode,
        );
      }
      // Explicit hits are one ray per pellet, including misses. Never multiply one hit by pellet count.
      const pellets = profile?.pellets || 1;
      const resolved = options.bot && m.hooks.resolveBotShot
        ? m.hooks.resolveBotShot(p, { profile, spread, pellets, targetId, direction: options.direction }) : null;
      if (accuracy) {
        p.punch ||= { x:0, y:0 };
        CPWeaponRules.recoil(profile, p, accuracy, p.punch, m.random);
      }
      // Bolt actions leave zoom until their normal cycle ends, just like first person.
      if (options.bot && c.botMode === "tactical" && p.scoped &&
          (weapon === "apex_338" || weapon === "bauer_recon")) {
        p.scoped = false;
        p.resumeScope = true;
      }
      const traced = Array.isArray(resolved?.hits);
      const suppliedHits = traced ? resolved.hits : options.hits;
      const explicit = Array.isArray(suppliedHits);
      const direction = resolved?.direction ?? options.direction;
      m.emit("shot", { player: id, weapon, target: targetId, silenced: !!a?.silenced,
        ...(Number.isFinite(resolved?.distance) ? { distance: resolved.distance } : {}),
        ...(direction ? { direction: { ...direction } } : {}) });
      const hits = explicit
        ? suppliedHits.slice(0, pellets)
        : Array.from({ length: options.bot ? pellets : 1 }, () => ({
            targetId,
            headshot: options.headshot,
          }));
      for (const hit of hits) {
        const t = m.getCombatant(hit.targetId);
        if (!t?.alive) continue;
        // Traced pellets include travel to the body surface and material
        // losses. Input hits and the rules-only controller supply no damage.
        let n = traced ? hit.damage : undefined;
        if (!Number.isFinite(n)) {
          const distance = CZ.distance(p.position,t.position);
          if (!traced && !hooksLOS(m,p,t)) continue;
          if (options.bot && !traced && m.random() > c.bot_difficulty / (1 + spread * distance)) continue;
          const range = Number.isFinite(hit.distance) ? (traced ? hit.distance : Math.max(distance,hit.distance)) : distance;
          n = CPWeaponRules.damageAtDistance(profile,range);
        }
        if (options.bot && m.hooks.weaponDamage) {
          m.hooks.weaponDamage(t, n, p, { weapon, profile, shot, blind, wallbang:!!(traced && hit.wallbang), headshot: !!hit.headshot, hitgroup: hit.hitgroup });
        } else {
          resolveRoundDamage(m, t, n, id, {
            type: 'bullet', weapon, shot, blind, wallbang: !!(traced && hit.wallbang),
            armorRatio: profile.armorRatio, hitgroup: hit.hitgroup || (hit.headshot ? 'head' : 'chest'),
          });
        }
      }
      return true;
    };
    m.updateBotAccuracy = (p,dt,held) => {
      if (typeof CPWeaponRules === "undefined") return;
      if (p.punch) CPWeaponRules.decayPunch(p.punch,dt);
      const profile=CZ.weaponProfile(p.weapon), state=p.accuracy?.[p.weapon];
      if (profile && state) CPWeaponRules.recoverAccuracy(state,profile,s.elapsed,held);
    };
    const tick = m.tick;
    m.tick = (dt, inputs, activeSeconds, ...rest) => {
      if (activeSeconds !== undefined && (!Number.isFinite(activeSeconds) || activeSeconds <= 0)) return;
      const seconds = activeSeconds === undefined ? dt : combatInterval(activeSeconds);
      for (const p of s.players) {
        if (p.reload && p.alive && ["live", "planted", "roundEnd"].includes(s.phase)) {
          const reload = p.reload, profile = CZ.weaponProfile(reload.weapon);
          const previous = reload.duration - reload.remaining;
          const remaining = s.phase === "roundEnd" ? s.endRemaining : Infinity;
          reload.remaining -= Math.max(0, Math.min(seconds, 1, remaining));
          const elapsed = reload.duration - reload.remaining;
          if (profile && reload.duration > 0) {
            const stage = phase => m.emit("reloadStage", {
              player:p.id, weapon:reload.weapon, empty:reload.empty, phase, cue:"reload_"+phase,
            });
            if (reload.nextShell != null) {
              while (reload.nextShell <= Math.min(elapsed, reload.duration) + 1e-7) {
                const magazine = p.ammo[reload.weapon];
                if (!magazine || magazine.ammo >= profile.magSize || magazine.reserve <= 0) break;
                magazine.ammo++;
                m.syncReserve(p,reload.weapon,magazine.reserve - 1);
                stage("shell");
                reload.nextShell += profile.reloadShell;
              }
            } else if (typeof CPWeaponRules !== "undefined") {
              CPWeaponRules.magazineStages(previous,elapsed,reload.duration,stage);
            }
          }
          if (p.reload.remaining <= 1e-9) {
            const a = p.ammo[p.reload.weapon],
              profile = CZ.weaponProfile(p.reload.weapon);
            if (a && profile && reload.nextShell == null) {
              const n = Math.min(profile.magSize - a.ammo, a.reserve);
              a.ammo += n;
              m.syncReserve(p,p.reload.weapon,a.reserve - n);
            }
            p.reload = null;
          }
        }
      }
      return tick(dt, inputs, activeSeconds, ...rest);
    };
    return m;
  };
  function hooksLOS(m, p, t) {
    return !m.hooks.lineOfSight || m.hooks.lineOfSight(p.position, t.position);
  }
  const create = CZ.createMatch;
  CZ.createMatch = (opts) => CZ.installWeapons(create(opts));
})(globalThis);

(function (root) {
  "use strict";
  const CZ = (root.CZ = root.CZ || {});
  CZ.modeFactories = CZ.modeFactories || {};
  // Draw from a separate shuffled pool so the presentation never advances match.random.
  // Replay by round number: title previews, spectating and repeated resets must agree.
  function hostageSkins(pool, mapId, seed, round, count, cast, guest) {
    if (!count) return [];
    if (count>pool.length) throw new RangeError('Not enough distinct hostage sprites');
    const theme = new Set(cast?.theme ?? hostageThemes[mapId]);
    for (const code of cast?.salt ?? Array.from(mapId,c=>c.charCodeAt(0))) seed = Math.imul(seed ^ code, 16777619);
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const pick = list => list[Math.floor(random() * list.length)];
    let bag = [], selected = [];
    for (let n = 1; n <= round; ++n) {
      const previous = selected;
      const slots = Math.min(count, bag.length || pool.length);
      // A guest skips the next round and never consumes a regular's turn.
      selected = guest && !previous.includes(guest.skin) && random() < guest.chance ? [guest.skin] : [];
      while (selected.length < count) {
        if (!bag.length) bag = pool.slice();
        // The pool can refill partway through a round. Exclude the current
        // lineup and, whenever possible, the previous round's cast as well.
        const available = bag.filter(skin => !selected.includes(skin));
        const fresh = available.filter(skin => !previous.includes(skin));
        const choices = fresh.length ? fresh : available;
        const preferred = selected.length ? [] : choices.filter(skin => theme.has(skin));
        const skin = pick(preferred.length ? preferred : choices);
        bag.splice(bag.indexOf(skin), 1);
        selected.push(skin);
      }
      // Vary the themed guest's position without crossing a refill boundary.
      const slot = selected.indexOf(pick(selected.slice(0, slots)));
      [selected[0], selected[slot]] = [selected[slot], selected[0]];
    }
    return selected;
  }

  CZ.modeFactories.hostage = function (m) {
    const s = m.state,
      c = m.config;
    // The host must know which silhouette to use before any renderer exists.
    // Local maps also exclude the named NPCs already placed in the scenery.
    const {mapId=m.map.id || "range", placed=[], cast=m.map.hostageCast} = m.hooks?.hostageRoster ?? {};
    const available = Object.keys(hostageFrames).filter(id => classicHostages.includes(id) || !placed.includes(id));
    const guest = available.includes(cast?.guest?.skin) ? cast.guest : null;
    const pool = available.filter(id => id !== guest?.skin && (!cast?.pool || cast.pool.includes(id)));
    m.hostagePool = pool;
    // A network room can vary its cast without changing the gameplay seed.
    const castSeed = m.hooks?.hostageRoster?.castSeed ?? m.initialSeed;
    m.hostageSkins = (round, seed = castSeed) => hostageSkins(pool, mapId, seed, round, m.map.hostages?.length || 0, cast, guest);
    const skins = m.hostageSkins(s.round);
    const o = (s.objective = {
      kind: "hostage",
      hostages: (m.map.hostages || []).map((p, i) => ({
        id: "hostage-" + i,
        skin: skins[i],
        position: { ...p },
        yaw: p.yaw ?? 0,
        cower: 0,
        health: c.hostageHealth,
        leader: null,
        rescued: false,
        progress: 0,
        used: false,
      })),
    });
    const motion = createHostageMotion(m,o.hostages);
    const fear = createHostageFear(m,o.hostages,motion);
    const recover = createHostageRecovery(m);
    m.hostageGunfire = fear.gunfire;
    m.damageHostage = (id, amount, attacker, origin) => {
      const h = o.hostages.find((h) => h.id === id);
      if (
        !h ||
        h.rescued ||
        h.health <= 0 ||
        !["live", "planted"].includes(s.phase)
      )
        return false;
      const damage = Math.min(h.health, Math.max(0, amount));
      h.health -= damage;
      if (damage > 0 && h.health > 0) fear.hit(h,attacker,origin);
      if (damage > 0) m.emit("hostageDamage", { id, amount: damage, attacker });
      m.award(attacker, -damage * c.hostageDamagePenalty);
      if (h.health <= 0) {
        h.leader = null;
        fear.reset(h);
        m.award(attacker, -c.hostageKillPenalty);
        m.emit("hostageKilled", { id });
      }
      return true;
    };
    function recruit(h,p) {
      const reassure = h.fear === 'panic';
      fear.reset(h,reassure ? 2 : 0);
      h.leader = p.id;
      if (!h.used) {
        m.award(p.id, c.hostageUseReward + c.hostageLeadReward);
        h.used = true;
      }
      m.emit("hostageFollow", { id: h.id, player: p.id });
    }
    function extract(h,leader) {
      if (!(m.map.rescueZones || []).some(v => CZ.contains(v,h.position))) return false;
      fear.reset(h);
      h.rescued = true;
      leader.points++;
      m.award(leader.id, c.hostageRescueReward);
      m.emit("hostageRescued", { id: h.id, player: leader.id });
      return true;
    }
    return {
      update(dt, inputs) {
        for (const h of o.hostages) {
          if (h.rescued || h.health <= 0) continue;
          const leader = m.getPlayer(h.leader);
          if (!leader?.alive) h.leader = null;
          // Crossing the threshold always wins over a new cover order.
          if (h.leader && extract(h,leader)) continue;
          fear.update(h,h.leader && leader,dt);
          if (!h.leader) {
            const p = m.alive("OPS").find(p => inputs[p.id]?.interact &&
              (!inputs[p.id].hostageId || inputs[p.id].hostageId === h.id) &&
              m.inRange(p, h.position));
            if (!h.fear) motion.wait(h,dt,p);
            else if (h.fear === 'flinch') fear.flinch(h);
            if (!p || h.actor !== p.id) h.progress = 0;
            h.actor = p?.id ?? null;
            if (!p || (h.progress += dt) < c.hostageUseTime-1e-8) continue;
            if (h.fear === 'panic') {
              for (const other of o.hostages) {
                if (other !== h && other.fear === 'panic' && other.fearLeader === h.fearLeader &&
                    other.health > 0 && !other.rescued && m.inRange(p,other.position)) recruit(other,p);
              }
            }
            recruit(h,p);
            extract(h,p);
          } else {
            if (h.fear !== 'cover') motion.follow(h,leader,dt);
            if (h.fear === 'flinch') fear.flinch(h);
            extract(h,leader);
          }
        }
        if (o.hostages.length && o.hostages.every((h) => h.rescued))
          m.endRound("OPS", "hostages rescued", { objective: true });
      },
      onDeath(p) {
        for (const h of o.hostages) if (h.leader === p.id) {
          h.leader = null;
          fear.reset(h);
        }
      },
      botTarget(p) {
        if (p.team === "OPS") {
          const panic = recover(p,s.players);
          if (panic) return panic;
          if (o.hostages.some((h) => h.leader === p.id && !h.rescued))
            return { position: CZ.groundCenter(m.map.rescueZones[0]) };
          const h = o.hostages.find(
            (h) => !h.rescued && h.health > 0 && !h.leader && h.fear !== "panic",
          );
          if (h) return { position: h.position, interact: true };
        }
        const h = o.hostages.find((h) => !h.rescued && h.health > 0);
        return h ? { position: h.position } : null;
      },
      radar: () => ({ hostages: o.hostages, rescueZones: m.map.rescueZones }),
      snapshot: () => o,
    };
  };
})(globalThis);
