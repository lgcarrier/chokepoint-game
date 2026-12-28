// Sound parameters and distance-based cues used by both the mixer and AI.
// Emitting a gameplay stimulus never requires an audio device.
const weaponGroups = {
  apex_338:'apex_338', bauer_recon:'sniper', rh_308_auto:'sniper', kron_550_dmr:'sniper', kz_47:'kz_47',
  falcon_50:'falcon_50', moretti_12g:'shotgun', moretti_auto12:'shotgun', arden_saw249:'heavy',
  rh_sub5:'smg', arden_r90:'arden_r90', bauer_s9:'smg', m10_micro:'smg', rh_u45:'smg',
  volk_9x19:'pistol', moretti_twin_40:'pistol', kron_p28:'pistol', arden_57:'pistol', rh_45_covert:'rh_45_covert', kestrel_m4:'kestrel_m4'
};
// Range, low resonance (Hz), body decay, bright crack decay, reflection strength.
const shots = {
  rifle:[46,128,.065,.025,.22], kz_47:[48,93,.11,.031,.31], apex_338:[55,65,.205,.046,.48],
  sniper:[51,96,.13,.035,.33], shotgun:[38,76,.128,.068,.18], smg:[34,172,.039,.018,.11],
  arden_r90:[36,186,.04,.021,.14], pistol:[34,198,.044,.019,.095], falcon_50:[45,100,.12,.03,.25],
  heavy:[50,107,.109,.039,.28], rh_45_covert:[34,130,.06,.02,.1], kestrel_m4:[46,110,.078,.025,.23]
};
function surface(value, fallback='concrete') {
  const s = String(value || '').toLowerCase();
  if (/water|puddle|wet/.test(s)) return 'water';
  if (/ladder|rung/.test(s)) return 'ladder';
  if (/duct|vent/.test(s)) return 'vent';
  if (/grate|grill|mesh/.test(s)) return 'grate';
  if (/metal|steel|iron|shield/.test(s)) return 'metal';
  if (/wood|crate|crte|crt(?:sm|md|lg)|timber|plank/.test(s)) return 'wood';
  if (/glass/.test(s)) return 'glass';
  if (/crete|stone|plaster|brick|asphalt|road|trim|wall|wll|marble|tile/.test(s)) return 'concrete';
  if (/dirt(?!y)|sand|gravel|grass|earth/.test(s)) return 'dirt';
  return fallback;
}
function footstepSurface(value, fallback='concrete') {
  const s = String(value || '').toLowerCase();
  const base = surface(s,null);
  if (s==='thaw_mud'||s==='slush') return s;
  if (/water_deep|deep.?water/.test(s)) return 'water_deep';
  if (base==='concrete') {
    if (/asphalt|road/.test(s)) return 'asphalt';
    if (/stone|marble/.test(s)) return 'stone';
  }
  if (base==='dirt' || !base) {
    if (/sand|dune/.test(s)) return 'sand';
    if (/gravel/.test(s)) return 'gravel';
    if (/snow|(?:^|[^a-z])ice(?:$|[^a-z])/.test(s)) return 'snow';
  }
  if (/cobbl|pavestone|paver/.test(s)) return 'stone';
  return base ?? fallback;
}

function profile(event) {
  const t = event.type;
  if (t === 'shot') return {range:event.silenced?18:shots[weaponGroups[event.weapon] || 'rifle'][0],gain:1,hearing:'shot'};
  if (t === 'step' || t === 'jump' || t === 'land') return {range:12,gain:t==='step'?.64:.66,hearing:'step'};
  if (t === 'grenade_he' || t === 'c4_explode') return {range:600,gain:1,hearing:'grenade',propagate:true};
  if (t === 'flash' || t === 'smoke_pop') return {range:600,gain:t==='flash'?.8:.6,hearing:'grenade',propagate:true};
  if (t === 'smoke_hiss') return {range:16,gain:.28,hearing:null,loop:true};
  if (t === 'thunder') return {range:270,gain:.48,hearing:null,bus:'world',propagate:true};
  if (t.startsWith('buy') || t === 'hostage_rescue') return {range:18,gain:.54,hearing:null};
  if (t === 'c4_tick') return {range:24,gain:.72,hearing:'impact'};
  if (t === 'shell_bounce') return {range:8,gain:.34,hearing:null};
  if (t === 'shield_block') return {range:14,gain:.74,hearing:null};
  if (t === 'grenade_bounce') return {range:16,gain:.64,hearing:'impact'};
  if (t === 'glassBreak' || t === 'fall') return {range:20,gain:.84,hearing:'impact'};
  return {range:14,gain:.72,hearing:'impact'};
}
function gearEvent(source, item) {
  const {x,y,z} = source.position;
  const type = !item ? 'gear_switch' : ['primammo','secammo'].includes(item) ? 'buy_ammo' : ['vest_helmet','ballistic_vest'].includes(item) ? 'buy_armor' : 'buy';
  return {type, source, position:{x,y:y+1.2,z}};
}

// Gameplay and hearing share a single distance accumulator for each moving actor.
function createCPFootsteps(emit, surfaceAt, audioMaterialAt = surfaceAt, audibleWalkAt) {
  let tracks = new WeakMap();
  function sample(actor, dt, options = {}) {
    const position = actor.position;
    if (!(dt > 0) || !position || actor.alive === false || actor.health <= 0 || actor.rescued) {
      tracks.delete(actor);
      return;
    }
    const hostage = !actor.team;
    const previous = tracks.get(actor);
    const onGround = !!(options.onGround ?? actor.onGround);
    const ladder = !!options.ladder;
    const silent = options.silent ?? (actor.walking || actor.ducking || actor.crouching);
    const next = {...position, onGround, ladder, travel:0, side:previous?.side || 'left', downSpeed:0};
    tracks.set(actor, next);
    if (!previous) return;
    const vertical = position.y - previous.y;
    const horizontal = Math.hypot(position.x - previous.x, position.z - previous.z);
    if (horizontal > dt * 9 + .1 || Math.abs(vertical) > dt * 42 + .1) return;
    if (!onGround && !ladder) {
      next.downSpeed = Math.max(previous.downSpeed, -vertical / dt);
      return;
    }
    // Network players use the authoritative jump arc. A predicted correction
    // or midair tuck is not a second ground contact.
    if (!actor.human && !actor.networkHuman && !ladder && !previous.onGround && previous.downSpeed > 2.5)
      emit({type:'land', source:actor, position, surface:surfaceAt(position) || actor.groundSurface,
        audioMaterial:audioMaterialAt(position) || actor.groundSurface, landingSpeed:previous.downSpeed});
    const distance = ladder ? Math.abs(vertical) : horizontal;
    const threshold = hostage || silent ? .6 : ladder ? .8 : 3.4;
    if (hostage && !actor.leader || distance <= threshold * dt) return;
    if (silent && (ladder || !audibleWalkAt?.(position))) return;
    const stride = ladder ? .72 : hostage || silent ? 1.15 : 1.8;
    next.travel = (previous.ladder === ladder ? previous.travel : 0) + distance;
    if (next.travel < stride) return;
    next.travel %= stride;
    const surface = ladder ? 'ladder' : surfaceAt(position) || actor.groundSurface || 'concrete';
    const scale = surface === 'water' ? 1.15 : ['metal','grate'].includes(surface) ? 1.08 : 1;
    const loudness = scale * (options.loudness ?? 1);
    emit({type:'step', source:actor, position, surface, loudness, side:next.side, ...(silent && {walking:true}),
      audioMaterial:ladder ? 'ladder' : audioMaterialAt(position) || actor.groundSurface || 'concrete'});
    next.side = next.side === 'left' ? 'right' : 'left';
    return ladder ? 'ladder' : hostage ? 'hostages' : silent ? 'walking' : 'running';
  }
  return {sample, reset(){ tracks = new WeakMap(); }};
}

export function observeGameplaySound(ai, phase, event, position, soundProfile = profile(event)) {
  const hearing = event.hearing === undefined ? soundProfile.hearing : event.hearing;
  const loudness = event.loudness ?? 1;
  const radius = (event.range ?? soundProfile.range ?? 16) * loudness;
  if (!hearing || !(loudness > 0 && radius > 0) || !position || !Number.isFinite(position.x + position.y + position.z)
      || !ai || (phase !== 'live' && phase !== 'planted')) return false;
  ai.observeSound({
    type: hearing, cue: event.type, position, sourceId: event.source?.id ?? event.sourceId,
    team: event.source?.team ?? event.team, loudness, radius,
  });
  return true;
}

export { weaponGroups, shots, profile, surface, footstepSurface, gearEvent, createCPFootsteps };
