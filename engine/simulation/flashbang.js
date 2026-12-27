// All positions are in game metres. Facing is the cosine of the view angle.
export const FlashbangExposure = (() => {
  const radius = 1500 * .0254;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  // The faint tail counts for scoring. Automated visual acquisition only
  // stops while the overlay obscures more than half of the view.
  const impairmentThreshold = .08, visionThreshold = .5;

  function curve(distance, facing) {
    const range = smooth(clamp(1 - distance / radius));
    const angle = smooth(clamp((facing + 1) / 2));
    const alpha = range * (.12 + .88 * angle);
    return {alpha, hold: (4 / 1.5) * alpha * alpha, fade: 12 * alpha};
  }

  function sample(source, eye, forward, lineOfSight) {
    const dx = source.x - eye.x, dy = source.y - eye.y, dz = source.z - eye.z;
    const distance = Math.hypot(dx, dy, dz);
    if (distance >= radius || (distance > .0001 && !lineOfSight(source, eye))) return null;
    const dot = forward.x * dx + forward.y * dy + forward.z * dz;
    return curve(distance, distance > .0001 ? dot / distance : 1);
  }

  function impairedDuration(exposure, threshold = impairmentThreshold) {
    if (!exposure || exposure.alpha <= threshold) return 0;
    return exposure.hold + exposure.fade * (1 - threshold / exposure.alpha);
  }

  function record(actor, now, exposure) {
    const impaired = impairedDuration(exposure);
    const blocked = impairedDuration(exposure, visionThreshold);
    if (impaired) actor.blindedUntil = Math.max(actor.blindedUntil || 0, now + impaired);
    if (blocked) actor.visionBlockedUntil = Math.max(actor.visionBlockedUntil || 0, now + blocked);
  }

  // Each detonation keeps its own expiry. Taking the brightest remaining
  // envelope avoids splicing the peak of one flash to the tail of another.
  function envelope() {
    const active = [];
    function strength(entry, now) {
      if (now <= entry.heldUntil) return entry.alpha;
      return entry.alpha * clamp((entry.ends - now) / entry.fade);
    }
    function strongest(now) {
      let best = null, peak = 0;
      for (let i = active.length - 1; i >= 0; i--) {
        const entry = active[i];
        if (entry.ends <= now) {
          active.splice(i, 1);
          continue;
        }
        const alpha = strength(entry, now);
        if (alpha > peak) { best = entry; peak = alpha; }
      }
      return best;
    }
    return {
      add(exposure, now) {
        if (!exposure || exposure.alpha <= 0 || exposure.hold + exposure.fade <= 0) return false;
        const entry = {...exposure, heldUntil: now + exposure.hold, ends: now + exposure.hold + exposure.fade};
        active.push(entry);
        return strongest(now) === entry;
      },
      opacity(now) {
        const entry = strongest(now);
        return entry ? strength(entry, now) : 0;
      },
      dominant(now) {
        const entry = strongest(now);
        if (!entry) return null;
        const hold = Math.max(0, entry.heldUntil - now);
        return {alpha: strength(entry, now), hold, fade: Math.min(entry.fade, entry.ends - now)};
      },
      reset() { active.length = 0; },
    };
  }

  return {radius, curve, sample, impairedDuration, impairmentThreshold, visionThreshold, record, envelope};
})();
