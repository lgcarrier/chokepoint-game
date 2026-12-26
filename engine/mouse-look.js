// Native pointer lock reports relative movement. Without it, keep only a
// baseline for the next mouse event. A stationary cursor never turns the view.
export function createMouseLook(surface, onFallback) {
  let origin, firstLocked = true, pending, timer;
  let escapeHeld = false, afterEscape = false, retry = false;
  function resetMotion() {
    origin = undefined;
    firstLocked = true;
  }
  function reset() {
    clearTimeout(timer);
    pending = undefined;
    afterEscape = retry = false;
    resetMotion();
  }
  // Restore gameplay on keydown. Keep the browser's Escape unlock gesture
  // separate from the request for unlimited movement. Reopening cancels it.
  window.addEventListener('keydown', event => {
    if (event.code === 'Escape') escapeHeld = true;
  }, true);
  window.addEventListener('keyup', event => {
    if (event.code !== 'Escape') return;
    escapeHeld = false;
    if (afterEscape && !document.hidden) capture(true);
  }, true);
  window.addEventListener('blur', () => { escapeHeld = false; reset(); });
  function request({fromViewClick = false, fromMenu = false} = {}) {
    reset();
    if (fromMenu) {
      onFallback(true);
      if (escapeHeld) {
        afterEscape = true;
        return;
      }
    }
    capture(fromMenu, fromViewClick);
  }
  function capture(fromMenu, fromViewClick = false) {
    afterEscape = retry = false;
    if (!surface.requestPointerLock) {
      if (!fromMenu) onFallback(fromViewClick);
      return;
    }
    const deny = () => {
      if (pending?.deny !== deny || document.pointerLockElement === surface) return;
      clearTimeout(timer);
      pending = undefined;
      retry = fromMenu;
      if (!fromMenu) onFallback(fromViewClick);
    };
    pending = {deny};
    timer = setTimeout(deny, 1200);
    try {
      const result = surface.requestPointerLock();
      // A delayed error event from an older request must not cancel a new
      // one. Only legacy browsers lack a per-request rejection callback.
      if (result?.catch) result.catch(deny);
      else if (pending?.deny === deny) pending.legacy = true;
    } catch {
      deny();
    }
  }
  // A normal gameplay action supplies fresh activation if Escape didn't.
  // It still moves, fires or aims while the browser upgrades the capture.
  function retryCapture(event) {
    if (!retry || !event.isTrusted || event.repeat || event.altKey || event.metaKey ||
        document.hidden || document.pointerLockElement) return;
    if (/^Key[WASD]$/.test(event.code) || event.type === 'mousedown') capture(true);
  }
  function move(event) {
    let dx = event.movementX, dy = event.movementY, first;
    if (document.pointerLockElement === surface) {
      first = firstLocked;
      firstLocked = false;
    } else {
      const previous = origin;
      origin = {x:event.clientX, y:event.clientY};
      first = !previous;
      if (previous) {
        dx = origin.x - previous.x;
        dy = origin.y - previous.y;
      }
    }
    // Filter cursor warps at capture boundaries, preserving small first moves.
    const limit = first ? 100 : 400;
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx)>limit || Math.abs(dy)>limit) return;
    return {dx,dy};
  }
  document.addEventListener('mouseleave', resetMotion);
  document.addEventListener('pointerlockerror', () => {
    if (pending?.legacy) pending.deny();
  });
  return {request, reset, move, retryCapture, get pending() { return !!pending; }};
}
