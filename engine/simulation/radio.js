// Whether a report is admitted affects what tactical allies know, even
// without a player listening. Both hosts advance the clock after each step.
export function createRadioChannels() {
  const channels = new Map();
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
    return true;
  }
  return {admit, hold, clear:() => channels.clear()};
}
