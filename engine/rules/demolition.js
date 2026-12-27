import { resolveRoundDamage } from '../simulation/round.js';

(function (root) {
  "use strict";
  const CZ = (root.CZ = root.CZ || {});
  CZ.modeFactories = CZ.modeFactories || {};
  CZ.modeFactories.defusal = function (m) {
    const s = m.state,
      c = m.config,
      map = m.map;
    const ts = m.alive("MRC");
    const defuseDistance = c.defuseDistance ?? .8;
    const o = (s.objective = {
      kind: "defusal",
      carrier: ts[Math.floor(m.random() * ts.length)]?.id,
      dropped: null,
      planted: false,
      position: null,
      placement: null,
      plantTarget: null,
      stance: null,
      site: null,
      resolution: null,
      kits: [],
      fuse: c.mp_c4timer,
      progress: 0,
      actor: null,
    });
    let defuseOrigin = null;
    const reset = () => {
      defuseOrigin = null;
      o.progress = 0;
      o.actor = null;
      o.action = null;
      o.required = null;
      o.plantTarget = null;
      o.stance = null;
    };
    const ground = (position) => m.hooks.bombPosition?.(position) || { ...position };
    const canReach = (p, position, range = c.interactionDistance) =>
      CZ.distance(p.position, position) <= range &&
      (m.hooks.lineOfSightToBomb?.(p, position) ?? m.inRange(p, position));
    const facingBomb = p => {
      const view = p.human && m.hooks.defuseView?.(p);
      if (!view) return true;
      const {eye, direction} = view;
      const dx = o.position.x - eye.x, dy = o.position.y + .12 - eye.y, dz = o.position.z - eye.z;
      return dx*direction.x + dy*direction.y + dz*direction.z >= .5*Math.hypot(dx,dy,dz);
    };
    const siteFor = (p) =>
      Object.entries(map.sites || {}).find(([, zone]) => CZ.contains(zone, p.position))?.[0];
    let dropper = null;
    const drop = (p, voluntary = false) => {
      if (o.carrier !== p.id) return false;
      o.carrier = null;
      o.dropped = ground(p.position);
      o.droppedAt = s.elapsed;
      dropper = voluntary ? p.id : null;
      reset();
      m.emit("bombDropped", { player: p.id, position: o.dropped });
      return true;
    };
    return {
      cancelInteraction(player) {
        if (o.actor === player.id) reset();
      },
      drop: (p) => m.hooks.canDropBomb?.(p) !== false && drop(p, true),
      onDeath(p) {
        drop(p);
        if (p.hasDefusalKit) o.kits.push(ground(p.position));
      },
      siteFor,
      canDefuse: (p) =>
        p?.alive && p.team === "OPS" && o.planted && !o.resolution &&
        (m.hooks.canUsePlantedBomb?.(p, o.placement ?? { position: o.position, surface: "floor" }, defuseDistance) ??
          canReach(p, o.position, defuseDistance)) && facingBomb(p),
      canRecover: (p) =>
        p?.alive && p.team === "MRC" && !!o.dropped && canReach(p, o.dropped, c.pickupDistance),
      armed: () => o.planted,
      update(dt, inputs, continuingActor) {
        for (const kit of o.kits.slice()) {
          const buyer = m.alive("OPS").find((p) =>
            !p.hasDefusalKit && canReach(p, kit, c.pickupDistance));
          if (!buyer) continue;
          o.kits.splice(o.kits.indexOf(kit), 1);
          buyer.hasDefusalKit = true;
          m.emit("defuseKitPickedUp", { player: buyer.id });
        }
        if (o.planted) {
          o.fuse -= dt;
          s.remaining = o.fuse;
          if (o.fuse <= 1e-9) {
            o.resolution = "exploded";
            reset();
            m.emit("bombExploded", { position: o.position, site: o.site });
            for (const p of s.players) {
              const d = CZ.distance(p.position, o.position);
              if (d < c.bombRadius)
                resolveRoundDamage(m, p, c.bombDamage * (1 - d / c.bombRadius), null, {
                  type: 'c4', hitgroup: 'generic',
                });
            }
            m.endRound("MRC", "bomb exploded", { objective: true });
            return;
          }
          const defusing = (p) => this.canDefuse(p) &&
            inputs[p.id]?.interact && !inputs[p.id]?.moving;
          const previous = m.getPlayer(o.actor);
          const displaced = defuseOrigin && previous &&
            CZ.distance(defuseOrigin, previous.position) > .001;
          const p = !displaced && defusing(previous) ? previous :
            m.alive("OPS").find(player => !(displaced && player === previous) && defusing(player));
          if (!p) {
            reset();
            return;
          }
          if (o.actor !== p.id) {
            reset();
            o.actor = p.id;
            o.action = "defuse";
            m.emit("defuseStarted", { player: p.id, position: o.position, site: o.site });
            if (m.hooks.stationaryDefuse) defuseOrigin = { ...p.position };
          }
          o.stance = inputs[p.id]?.stance ?? null;
          if (continuingActor === undefined || continuingActor === p.id) o.progress += dt;
          o.required = p.hasDefusalKit ? c.kitDefuseTime : c.defuseTime;
          if (o.progress + 1e-9 >= o.required) {
            o.resolution = "defused";
            p.points++;
            m.endRound("OPS", "bomb defused", { objective: true });
            m.emit("defused", { player: p.id, position: o.position, site: o.site });
            reset();
          }
        } else {
          if (o.dropped) {
            const original = m.getPlayer(dropper);
            if (!original?.alive || CZ.distance(original.position, o.dropped) > c.pickupDistance) dropper = null;
            const p = m.alive("MRC").find((p) => this.canRecover(p) &&
              (p.id !== dropper || inputs[p.id]?.recoverBomb));
            if (p) {
              o.carrier = p.id;
              o.dropped = null;
              dropper = null;
              m.emit("bombPickedUp", { player: p.id });
            }
          }
          const p = m.getPlayer(o.carrier),
            input = p && inputs[p.id],
            site = p && siteFor(p);
          if (!p?.alive || !site || !input?.interact || input.moving) {
            reset();
            return;
          }
          const starting = o.actor !== p.id;
          if (starting) {
            reset();
            const target = m.hooks.plantTarget?.(p, site, input);
            if (target === null) return;
            if (target) {
              o.plantTarget = Object.freeze({ ...target, position: Object.freeze({ ...target.position }) });
            }
            o.actor = p.id;
            o.action = "plant";
          }
          if (o.plantTarget && m.hooks.canMaintainPlant?.(p, site, o.plantTarget) === false) {
            reset();
            return;
          }
          if (starting)
            m.emit("plantStarted", { player: p.id, position: o.plantTarget?.position ?? ground(p.position), site });
          o.stance = input.stance ?? o.plantTarget?.stance ?? null;
          o.required = c.plantTime;
          if (continuingActor === undefined || continuingActor === p.id) o.progress += dt;
          if (o.progress + 1e-9 >= c.plantTime) {
            o.planted = true;
            o.carrier = null;
            o.placement = o.plantTarget && Object.freeze({ ...o.plantTarget, stance: o.stance });
            o.position = o.placement?.position ?? ground(p.position);
            o.site = site;
            o.fuse = c.mp_c4timer;
            s.phase = "planted";
            s.remaining = o.fuse;
            p.points++;
            reset();
            m.emit("planted", { player: p.id, position: o.position, site: o.site });
          }
        }
      },
      botTarget(p) {
        if (o.planted)
          return { position: o.position, interact: this.canDefuse(p) };
        if (p.team === "MRC") {
          if (o.dropped) return { position: o.dropped };
          return {
            position: CZ.groundCenter(Object.values(map.sites)[0]),
            interact: o.carrier === p.id,
          };
        }
        return { position: CZ.groundCenter(Object.values(map.sites)[0]) };
      },
      radar(viewer) {
        return {
          sites: map.sites,
          bomb:
            viewer.team === "MRC"
              ? o.dropped || o.position
              : o.planted
                ? o.position
                : null,
        };
      },
      snapshot: () => o,
    };
  };
})(globalThis);
