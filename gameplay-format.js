// Shared by file import and local playback. Replay data must never supply a
// URL, executable callback, object property name or unbounded simulation step.
globalThis.CPGameplayFormat = (() => {
  const finite = (n, limit=1e5) => Number.isFinite(n) && Math.abs(n) <= limit;
  const vector = (v,n) => Array.isArray(v) && v.length === n && v.every(x=>finite(x));
  const item = id => id === null || (typeof id === 'string' && /^[a-z][a-z0-9_]{0,47}$/.test(id));
  const pose = p => p && vector(p.pos,3) && vector(p.vel,3) && finite(p.yaw) && finite(p.pitch,2) &&
    finite(p.duckTime) && item(p.weapon) && finite(p.health) && finite(p.armor) && finite(p.ammo) && finite(p.reserve);
  const buttons = ['jump','fire','ads','crouch','walk','reload','interact'];
  const keys = a => Array.isArray(a) && a.length<=buttons.length && a.every(k=>buttons.includes(k));
  const actor = a => Array.isArray(a) && a.length===8 && a.every((x,i)=>i===6 ? item(x) : finite(x));
  const list = (a,n) => Array.isArray(a) && a.length<=n;
  const selfState = s => pose(s) && finite(s.ads) && Number.isInteger(s.scope) && s.scope>=0 && s.scope<=2 &&
    typeof s.burst==='boolean' && typeof s.silenced==='boolean' &&
    s.grenades && typeof s.grenades==='object' && !Array.isArray(s.grenades) &&
    Object.values(s.grenades).every(n=>finite(n,100)) &&
    vector(s.recoil,2) && list(s.inventory,32) && s.inventory.every(item);

  function validate(meta, frames) {
    if (meta?.version!==1 || meta.kind==='bots' || !Array.isArray(frames) || !frames.length || frames.length>500000 ||
        !Number.isSafeInteger(meta.seed) || meta.seed<=0 || !Number.isSafeInteger(meta.createdAt) ||
        typeof meta.complete!=='boolean' || typeof meta.vip!=='boolean' ||
        meta.style!=='vintage' || !['classic','tactical'].includes(meta.bots) ||
        !['legacy','chokepoint'].includes(meta.rules) ||
        !(meta.layer===null || typeof meta.layer==='string' && /^[a-z-]{1,24}$/.test(meta.layer)) ||
        !(meta.hour===null || Number.isInteger(meta.hour) && meta.hour>=0 && meta.hour<24) ||
        !Number.isSafeInteger(meta.round) || meta.round<1 || typeof meta.map!=='string' ||
        !/^[a-z0-9-]{1,90}$/.test(meta.map) ||
        typeof meta.variant!=='string' || !/^[a-z0-9_-]{1,90}$/.test(meta.variant) ||
        (meta.map.startsWith('mod-') && (typeof meta.mapVersion!=='string' || !meta.mapVersion ||
          typeof meta.mapHash!=='string' || !/^[0-9a-f]{64}$/.test(meta.mapHash))) ||
        !['OPS','MRC'].includes(meta.team) ||
        (meta.takeover!==undefined && typeof meta.takeover!=='boolean') ||
        (meta.teamSizes!==undefined && (!meta.teamSizes || Object.keys(meta.teamSizes).length!==2 ||
          !['OPS','MRC'].every(side=>Number.isInteger(meta.teamSizes[side]) &&
            meta.teamSizes[side]>=1 && meta.teamSizes[side]<=5))) ||
        !['hostage','defusal','vip'].includes(meta.mode) || typeof meta.build!=='string' ||
        typeof meta.id!=='string' || typeof meta.matchId!=='string' ||
        meta.frameCount!==frames.length || !finite(meta.duration)) throw Error('Unsupported recording');
    let t = 0;
    for (let i=0; i<frames.length; ++i) {
      const f=frames[i], a=f?.action, r=f?.replay, s=f?.obs?.self;
      if (f?.i!==i || !finite(f.dt,.051) || f.dt<=0 || !finite(f.t) || Math.abs(t-f.t)>1e-5 ||
          !Number.isFinite(f.wall) || (i && f.wall<frames[i-1].wall) ||
          typeof f.gap!=='boolean' || !selfState(s) || !pose(f.result) ||
          !finite(f.obs.clock) || !finite(f.obs.remaining) || !['live','planted'].includes(f.obs.phase) ||
          !vector(f.obs.senses?.clearance,9) || !vector(a?.look,2) || !finite(a.right,1.01) ||
          !finite(a.forward,1.01) || !finite(a.yaw) || !finite(a.pitch) ||
          !keys(a.held) || !keys(a.pressed) || !keys(a.released) ||
          !list(a.commands,32) || !a.commands.every(c=>['mode','radio','switch','drop','radar','drone','nvg'].includes(c?.kind)) ||
          !list(f.events,512) || !f.events.every(e=>typeof e?.type==='string') ||
          !vector(r?.view,7) || r.view[6]<=0 || r.view[6]>=180 || !item(r.item) ||
          (r.combatDt!==undefined && (!finite(r.combatDt,.25) || r.combatDt<f.dt)) ||
          (r.equipped!=null && (!selfState(r.equipped) || r.equipped.weapon!==r.item)) ||
          ((!i || f.gap || r.actors) && !(list(r.actors,16) && r.actors.every(actor)))) {
        throw Error('Invalid recording frame '+i);
      }
      t += f.dt;
    }
    if (Math.abs(meta.duration-t)>1e-5) throw Error('Invalid recording duration');
  }

  function time(seconds) {
    return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  }
  // Reconstruct only the host's normalized input surface. No OS events.
  function input(a) {
    const down = key => a.held.includes(key);
    return {move:{x:a.right,y:a.forward}, look:{dx:a.look[0],dy:a.look[1]},
      down, pressed:key=>a.pressed.includes(key), fire:down('fire'), ads:down('ads'), crouch:down('crouch')};
  }
  function difference(p, frame, shots) {
    const v=frame.result, delta=p.yaw-v.yaw;
    return {metres:Math.hypot(p.pos.x-v.pos[0],p.pos.y-v.pos[1],p.pos.z-v.pos[2]),
      degrees:Math.hypot(Math.atan2(Math.sin(delta),Math.cos(delta)),p.pitch-v.pitch)*180/Math.PI,
      shots:Math.abs(shots-frame.events.filter(e=>e.type==='fire').length)};
  }
  function sameMap(map,meta) {
    if (map.id!==meta.map) return false;
    if (map.hash===meta.mapHash && map.version===meta.mapVersion) return true;
    // Only the exact verified pre-package build has no content hash.
    return !!map.legacyBuild && !map.mod && map.legacyBuild===meta.build &&
      meta.mapHash===undefined && meta.mapVersion===undefined;
  }
  return {validate,time,input,difference,sameMap};
})();
