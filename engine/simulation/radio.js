import { Box3, Ray, Vector3 } from '../../vendor/three/three.module.min.js';

// The only user-selectable messages. The host accepts IDs, never free text,
// coordinates, team IDs, sender IDs or automatic round announcements.
export const radioMenus = [
  ['coverme','takepoint','holdpos','regroup','followme','takingfire'],
  ['go','fallback','sticktog','getinpos','stormfront','report'],
  ['roger','enemyspot','needbackup','sectorclear','inposition','reportingin','getout','negative','enemydown'],
];
export const validRadio = id => id === 'ping' || radioMenus.some(menu => menu.includes(id));
export const radioCooldown = 2.5;

// Whether a report is admitted affects what tactical allies know, even
// without a player listening. Both hosts advance the clock after each step.
export function createRadioChannels(onAutomatic) {
  const channels = new Map();
  const nextCommand = new Map();
  function channelFor(team) {
    if (!channels.has(team)) channels.set(team, {until:0, nextRoutine:0, senderUntil:new Map()});
    return channels.get(team);
  }
  function hold(clock, sender) {
    for (const side of sender ? [sender.team] : ['OPS','MRC']) {
      const channel = channelFor(side);
      channel.until = Math.max(channel.until, clock + 2);
    }
  }
  function admit(clock, id, sender) {
    if (!sender?.alive) return false;
    const channel = channelFor(sender.team);
    const routine = id !== 'enemyspot';
    if (clock < channel.until || routine && clock < channel.nextRoutine ||
        clock < (channel.senderUntil.get(sender.id) || 0)) return false;
    channel.until = clock + 5;
    channel.senderUntil.set(sender.id, clock + 8);
    if (routine) channel.nextRoutine = clock + 10;
    onAutomatic?.(id, sender);
    return true;
  }
  function command(clock, sender) {
    if (!sender?.alive || clock < (nextCommand.get(sender.id) ?? 0)) return false;
    nextCommand.set(sender.id, clock + radioCooldown);
    hold(clock, sender);
    return true;
  }
  return {admit, hold, command, clear() { channels.clear(); nextCommand.clear(); }};
}

// Use the same first-body trace, walls, smoke and weather as bot sight.
// A miss is silent. In particular, a ping cannot spot enemies through cover.
export function contextualRadio({state, map, bots, sender, eye, direction}) {
  if (sender.visionBlockedUntil > state.elapsed) return null;
  const hit = bots.hitVolumes.raycast(eye, direction, Infinity, sender.id);
  if (hit && bots.opticalSegment(eye, hit.point)) {
    if (hit.actor.team && hit.actor.team !== sender.team) return 'enemyspot';
    if (!hit.actor.team || hit.actor.isVip) return 'go';
    return null;
  }
  const ray = new Ray(eye, direction), point = new Vector3();
  const objective = state.objective;
  const bomb = objective.planted ? objective.position : objective.dropped;
  if (bomb) {
    const center = new Vector3(bomb.x, bomb.y + .12, bomb.z);
    if (ray.distanceSqToPoint(center) < .35 ** 2 && bots.opticalSegment(eye, center)) return 'go';
  }
  const zones = [...Object.values(map.sites || {}), ...(map.rescueZones || [])];
  for (const {min,max} of zones) {
    const box = new Box3(new Vector3().copy(min), new Vector3().copy(max));
    if (ray.intersectBox(box, point) && bots.opticalSegment(eye, point)) return 'go';
  }
  return null;
}

export function dispatchRadio({match,bots,channels,clock,sender,id,eye,direction}) {
  const {state,map} = match;
  if (!sender?.alive || !['freeze','live','planted'].includes(state.phase) || !validRadio(id)) return false;
  const command = id === 'ping' ? contextualRadio({state,map,bots,sender,eye,direction}) : id;
  if (!command || !channels.command(clock, sender)) return false;
  bots.ai.issueOrder(command, sender);
  const {x,y,z} = sender.position;
  match.emit('radio', {player:sender.id, team:sender.team, command, origin:{x,y,z}, ping:id === 'ping'});
  return true;
}
