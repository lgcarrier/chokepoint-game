// Use the same visible play time for solo actions and round deadlines.
export function installActiveClock(host, visibility = document, clock = CZ.createActiveClock()) {
  const sync = () => clock.setRunning(host.game.state === 'playing' && !visibility.hidden && !host.matchQA?.manual);
  host.events.on('game:state', sync);
  host.events.on('round:clockMode', () => { sync(); clock.take(); });
  visibility.addEventListener('visibilitychange', sync);
  sync();
  return clock;
}

// Bound catch-up after a stall so a held trigger can't empty a magazine
// without a rendered frame. Record this same interval for local playback.
export const combatInterval = seconds => Math.min(.25, Math.max(0, seconds));

// Movement, bot decisions and rendering still run once per frame. Combat can
// advance in several small steps so a slow display doesn't stretch a reload.
export function runCombatFrame(seconds, update, move) {
  const steps = Math.max(1, Math.ceil(seconds / .05));
  const dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
    update('cpModes', dt, i);
    if (i === 0) move();
    update('cpEquipment', dt, i);
    update('weapon', dt, i);
  }
}
