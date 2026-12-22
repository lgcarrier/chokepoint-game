
// The objective tracks one body, either the local player or a civilian companion.
CZ.modeFactories.vip = function createVipMode(match, playerRole) {
  const {state, config, map} = match;
  const squad = match.alive('OPS');
  const human = match.getPlayer('human');
  const humanVip = playerRole === 'vip' && human?.team === 'OPS';
  if (human?.isVip && !humanVip) {
    delete human.isVip;
    delete human.skin;
    delete human.rescued;
  }
  const vip = humanVip ? Object.assign(human, {
    isVip:true, skin:'vip', position:{...map.vipSpawn}, rescued:false,
  }) : {
    id:'vip', isVip:true, skin:'vip', team:'OPS', position:{...map.vipSpawn},
    health:config.health, armor:0, alive:true, rescued:false, walking:false,
    leader:(squad.find(player => player.human) || squad[0])?.id,
  };
  const objective = state.objective = {kind:'vip', vip, hostages:humanVip ? [] : [vip], exit:null, exits:Object.keys(map.exits)};
  const exits=Object.entries(map.exits);
  function assignEscort() {
    const remaining = match.alive('OPS');
    remaining.sort((a,b) => CZ.distance(a.position,vip.position)-CZ.distance(b.position,vip.position));
    vip.leader = remaining[0]?.id;
  }
  function damage(id, amount, attackerId) {
    if (id !== vip.id || !vip.alive || vip.rescued || state.phase !== 'live' || !Number.isFinite(amount) || amount <= 0) return false;
    const attacker = match.getPlayer(attackerId);
    if (attacker?.team === 'OPS' && !config.mp_friendlyfire) return false;
    vip.health = Math.max(0,vip.health-amount);
    vip.alive = vip.health > 0;
    match.emit('vipDamage',{id, attacker:attackerId, amount});
    if (!vip.alive) {
      vip.leader = null;
      if (attacker?.team === 'MRC') attacker.points++;
      match.endRound('MRC','VIP intercepted',{objective:true});
    }
    return true;
  }
  function followEscort(dt) {
    const leader = match.getPlayer(vip.leader);
    if (!leader?.alive) { assignEscort(); return null; }
    const before = {...vip.position};
    vip.walking = !!(leader.walking || leader.crouching || leader.ducking);
    // A leader can stop just inside a kerbside pickup. Close the remaining
    // gap so the VIP's own feet actually cross the extraction boundary.
    const pickup=exits.find(([,destination])=>CZ.contains(destination.zone,leader.position));
    const target=pickup ? pickup[1].goal : leader.position;
    if (pickup || CZ.distance(vip.position,target)>config.hostageFollowDistance) {
      match.move(vip,target,dt,config.hostageSpeed * (vip.walking ? .52 : 1));
      const dx=vip.position.x-before.x, dz=vip.position.z-before.z;
      if (Math.hypot(dx,dz) > .002) vip.yaw = Math.atan2(dx,dz);
    }
    return leader;
  }
  return {
    combatants:humanVip ? state.players : [...state.players,vip], combatant:id => id === vip.id ? vip : null, damage,
    update(dt) {
      if (!vip.alive || vip.rescued) return;
      const scorer = humanVip ? vip : followEscort(dt);
      if (!scorer) return;
      for (const [exit, destination] of exits) {
        if (!CZ.contains(destination.zone,vip.position)) continue;
        vip.rescued = true;
        objective.exit = exit;
        scorer.points++;
        match.endRound('OPS','VIP extracted · '+exit,{objective:true});
        break;
      }
    },
    onDeath(player, attacker) {
      if (player === vip) {
        if (attacker?.team === 'MRC') attacker.points++;
        match.endRound('MRC','VIP intercepted',{objective:true});
      } else if (player.id === vip.leader) assignEscort();
    },
    onTimeout() { match.endRound('MRC','VIP held until timeout',{objective:true}); },
    botTarget(player) {
      if (player.id === vip.leader) return {position:map.rescueGoal};
      if (player.team === 'OPS') return {position:vip.position};
      return {position:map.guardPositions[0]};
    },
    radar:() => ({vip, rescueZones:map.rescueZones}),
  };
};
