// Update the marked tables in the player manual appendix and its flat CSV.
// Run with --check to detect drift without rewriting either file.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {CP_WEAPON_DATA as arsenal, ammoLabel} from '../engine/combat/arsenal.js';
import {CPCombatRules, CPWeaponRules, typedArmor, aimFov, aimSensitivity, isSniper, lowAmmoLimit, reticleType,
  scopeFov, scopeLevels, scopeZoomLabel, showAimDot, sightLookScale, suppressorDuration, weaponModeProfile} from '../engine/combat/firearms.js';
import {MATCH_ROUND_CONFIG} from '../engine/rules/config.js';
import {roundAmmoOffer, roundBuyItems} from '../engine/rules/simulation.js';
import {roundConfig} from '../engine/simulation/round.js';
import {profile as sound} from '../engine/simulation/sounds.js';
import {CPEquipmentRules as rules, fragTarget} from '../engine/simulation/equipment.js';
import {knifeArmorRatio, knifeRange, knifeSwing} from '../engine/combat/knife.js';
import {FlashbangExposure} from '../engine/simulation/flashbang.js';
import '../match-rules.js';

const guns = Object.values(arsenal.guns);
const config = roundConfig(MATCH_ROUND_CONFIG, {mode:'defusal', firearms:Object.keys(arsenal.guns)});
const md = new URL('../docs/weapon-reference.md', import.meta.url);
const csv = new URL('../docs/weapon-reference.csv', import.meta.url);
let doc = readFileSync(md, 'utf8');
const round = (x, digits=2) => Number(x.toFixed(digits));
const price = n => '$' + n.toLocaleString('en-US');
const dash = '—';

function table(id, headers, rows, left=1) {
  const start = '<!-- ' + id + ' -->', end = '<!-- /' + id + ' -->';
  const a = doc.indexOf(start), b = doc.indexOf(end);
  assert.ok(a >= 0 && b > a, 'Missing table markers for ' + id);
  const lines = [headers, headers.map((_,i) => i < left ? '---' : '---:'), ...rows].map(row => {
    assert.equal(row.length, headers.length, id);
    return '| ' + row.join(' | ') + ' |';
  });
  doc = doc.slice(0,a + start.length) + '\n\n' + lines.join('\n') + '\n\n' + doc.slice(b);
}

// Range recommendations are editorial. Keep them alongside the technical comparisons.
const advice = {
  volk_9x19: ['Close', '20 rounds and repeatable bursts. Single shots lose damage quickly.'],
  rh_45_covert: ['Close', 'Tight first shot and an optional suppressor. Only 12 rounds.'],
  kron_p28: ['Close–mid', 'More damage through a vest than the Covert at 25 m. Crouching halves first-shot spread.'],
  falcon_50: ['Close–mid', 'Only pistol that can shoot through cover. Seven shots per magazine.'],
  moretti_twin_40: ['Close', 'Fastest pistol cycle and 30 rounds. Allow 4.5 s to reload.'],
  arden_57: ['Close–mid', 'Best damage retention in semi-auto among pistols. Low base damage.'],
  moretti_12g: ['Close', 'Nine pellets and a tighter pattern. A miss costs 0.875 s.'],
  moretti_auto12: ['Close', 'Four shells per second and fast top-ups. Six pellets per shell.'],
  m10_micro: ['Close', 'High damage at 857 RPM. A full vest cuts chest damage by more than half.'],
  bauer_s9: ['Close', 'Lowest SMG price and fastest SMG reload. Low damage per hit.'],
  rh_sub5: ['Close–mid', 'No initial ground spread and light recoil. Shares ammo with the Volk.'],
  rh_u45: ['Close–mid', 'Highest base damage among SMGs. Slower cycle and only 25 rounds.'],
  arden_r90: ['Close–mid', 'Fastest cycle, 50 rounds and strong armor performance. Slower than other SMGs on foot.'],
  sentinel_556: ['Mid–long', '35 rounds and high damage retention at the lowest rifle price.'],
  rafale_556: ['Mid', 'Burst mode tightens the first shot and raises its damage. Small magazine.'],
  kz_47: ['Mid–long', 'Lethal through a helmet at nearly 69 m. Strong upward kick.'],
  kestrel_m4: ['Mid–long', 'Tight opening shot. Remove the suppressor for more damage past 18.8 m.'],
  kron_552: ['Mid–long', 'High opening damage with an optic. Zoom slows movement and fire.'],
  bauer_a77: ['Mid–long', 'Keeps full running speed with the optic engaged. Zoom slows fire.'],
  bauer_recon: ['Long', 'Fastest run with a gun. A crouched, stationary scoped shot has zero spread.'],
  apex_338: ['Long', 'One chest hit through a vest at 100 m. Longest delay between shots.'],
  rh_308_auto: ['Long', '80 base damage and rapid follow-ups. Scope in to tighten the opening shot.'],
  kron_550_dmr: ['Mid–long', 'Tight scoped opening shot. Pause about 0.95 s to repeat it. A vest takes three chest hits at 10 m.'],
  arden_saw249: ['Mid', '100 rounds for sustained fire. Longest reload in the armory.'],
};
assert.deepEqual(Object.keys(advice).sort(), Object.keys(arsenal.guns).sort());

// Item, draw/use, field notes. Shield and C4 are added by the mode.
const {visionThreshold, impairmentThreshold} = FlashbangExposure;
const fragHeight = crouching => fragTarget({x:0,y:0,z:0},crouching).y.toFixed(2);
const knifeSpeed = CZ.movement.speed('combat_knife');
const gear = [
  ['combat_knife','3','Run at '+knifeSpeed+' m/s with the knife drawn. Slash for reach or stab for damage. A stab from behind triples base damage.'],
  ['ballistic_shield','1','Solo only. Right-click to raise or lower. The pose takes ⅓ s. Lower to attack.'],
  ['frag_grenade','4','Cover blocks the blast if it shields a point '+fragHeight(false)+' m above the feet ('+fragHeight(true)+' m crouched).'],
  ['stun_grenade','4','Turn away to reduce exposure. Bots lose sight above '+round(visionThreshold*100)+'% opacity. Blind kill credit applies above '+round(impairmentThreshold*100)+'%.'],
  ['smoke_grenade','4','Screens a crossing for 21 s. Bullets pass through.'],
  ['ballistic_vest','Passive','Restores armor to 100. Protects chest and stomach.'],
  ['vest_helmet','Passive','Adds head protection while armor remains.'],
  ['nvg','N','Solo only. Toggle night vision without putting your weapon away.'],
  ['c4','5 or E','Bomb defusal. Plant in 3 s. Standard fuse 35 s, Legacy 45 s.'],
  ['defusal_kit','E','Bomb defusal. Cuts defuse time from 10 s to 5 s. No reticle while defusing.'],
];
const gearIds = gear.map(([id]) => id);
assert.deepEqual([...Object.keys(arsenal.guns), ...gearIds].sort(), [...Object.keys(arsenal.items),'c4'].sort());
assert.ok(Object.keys(config.items).every(id => arsenal.guns[id] || gearIds.includes(id)));
const team = id => ({OPS:'Spec-Ops', MRC:'Mercs', both:'Both'})[config.items[id]?.team] ?? (id === 'c4' ? 'Mercs' : 'Both');
const buy = (id, side) => {
  const offers = roundBuyItems(config, {team:side, inventory:[], ammo:{}});
  for (const category of [1,2,3,4,5,8]) {
    const item = CZ.buyMenu(side,category,offers).find(o => o.id === id);
    if (item) return 'B ' + category + ' ' + item.key;
  }
  return '';
};

const baseFov = 74; // Standing default in engine/world.js
const tangent = degrees => Math.tan(degrees * Math.PI / 360);
const ads = round(tangent(baseFov) / tangent(aimFov));
const steps = id => (scopeLevels[id] ?? []).map((_,i) => round(tangent(baseFov) / tangent(scopeFov(id,i+1))));
const sensitivity = (id,level) => round(100*sightLookScale(id,level,1),1);
const adsSight = id => showAimDot(id,1,0) ? 'Green dot' : 'Front post';
const burst = id => id === 'volk_9x19' || id === 'rafale_556';
const action = id => suppressorDuration(id) ? 'Suppressor' : burst(id) ? 'Burst' :
  isSniper(id) ? 'Cycle scope' : scopeLevels[id] ? 'Zoom in ADS' : '';
const ammo = id => roundAmmoOffer(config, {inventory:[id], ammo:{}},
  config.items[id].slot === 'primary' ? 'primammo' : 'secammo');
const fullReload = p => p.reloadTime ?? round(p.reloadStart + p.magSize * p.reloadShell);
const noise = p => sound({type:'shot',weapon:p.id,silenced:p.silenced}).range;
const exits = p => (p.penetrationCount || 1) - 1;
const speed = p => round(CZ.movement.speed(p.id,false,false,p.scope),4);
const rpm = p => Math.round((p.burst ? 180 : 60) / p.cycleTime);
const spread = (p, stance={}) => CPWeaponRules.previewSpread(p, {onGround:true,speed:0,...stance},
  CPWeaponRules.createAccuracy(p), 0, p);
const stances = p => [{},{crouching:true},{speed:speed(p)},{onGround:false}].map(s => round(1000 * spread(p,s),3));
function kick(p) {
  const sample = random => {
    const punch = {x:0,y:0};
    CPWeaponRules.recoil(p, {speed:0,onGround:true}, {shots:1,direction:0}, punch, () => random);
    return [round(-punch.x,4),round(Math.abs(punch.y),4)];
  };
  const [min, side] = sample(0), [max] = sample(.999999);
  return [min,max,side];
}
const damage = (p,d,armored) => {
  const raw = CPWeaponRules.damageAtDistance(p,d);
  return CPCombatRules.applyArmor(raw, armored ? config.armor : 0, p.armorRatio).healthDamage;
};

// Keep the CSV's Yes/No filter and describe the actual aiming mark in the manual.
const reticles = {
  dynamic: {label:'Dynamic', cross:'Yes', gap:'Spread'},
  dot: {label:'Dot only', cross:'Yes', gap:'Fixed 2 × 2 px dot only'},
  grenade: {label:'Four fixed marks', cross:'Yes', gap:'Fixed 6 px, four 5 × 2 px marks around an open center'},
  none: {label:'None', cross:'No', gap:''},
  passive: {label:'N/A', cross:'N/A', gap:''},
};
table('selection', ['Weapon','Suggested range','Hip crosshair','ADS','Scope steps','T','Strength and trade-off'],
  guns.map(({id,name}) => [name,advice[id][0],reticles[reticleType(id)].cross,isSniper(id) ? 'No' : ads+'× · '+adsSight(id),
    steps(id).map(x => x+'×').join(' / ') || dash, action(id) || dash,advice[id][1]]),7);

function optic(title,control,id,level) {
  const angle = scopeFov(id,level);
  return [title,control,round(angle)+'°',scopeZoomLabel(baseFov,angle),sensitivity(id,level)+'%'];
}
table('sights', ['View','How to enter it','Vertical field of view','Image size','Look speed'],[
  ['Normal','Draw a gun',baseFov+'°','1×','100%'],
  ['ADS','Hold right-click on any of the 20 non-snipers',aimFov+'°',ads+'×',aimSensitivity*100+'%'],
  optic('Bauer A-77 or Kron 552 optic','Hold right-click, then press T when the sights are up','bauer_a77',1),
  optic('All four snipers, first step','Tap right-click or T once','bauer_recon',1),
  optic('Bauer Recon, R&H 308 Auto or Kron 550 DMR, second step','Tap again','bauer_recon',2),
  optic('Apex .338, second step','Tap again','apex_338',2),
],2);

table('supply', ['Weapon','Sold to','Price','Ammo pool','Pack / cost','Loaded','Low at','Reserve','Reload (s)'],
  guns.map(p => [p.name,team(p.id),price(config.items[p.id].price),ammoLabel(p.ammoType),
    ammo(p.id).count+' / '+price(ammo(p.id).price),p.magSize,lowAmmoLimit(p.magSize),p.reserveMax,fullReload(p)]),2);

table('handling', ['Weapon','Trigger','Cycle (ms)','RPM','Run (m/s)','Scoped (m/s)','Shot sound (m)'],
  guns.map(p => [p.name,p.trigger === 'semi' ? 'Tap' : 'Hold',round(p.cycleTime*1000),rpm(p),speed(p),
    scopeLevels[p.id] ? speed({...p,scope:1}) : dash,noise(p)]),2);

// Flat 30 m run at 60 Hz. Use the controller's acceleration and count the
// first completed tick across the line, with the item already selected.
function runTicks(speed) {
  const velocity = {x:0,z:0};
  let distance = 0;
  for (let tick=1; tick<=1800; tick++) {
    CZ.movement.approach(velocity,0,speed,CZ.movement.groundAcceleration/60);
    distance += velocity.z/60;
    if (distance >= 30) return tick;
  }
  throw new Error('Failed to complete the 30 m run');
}
const knifeTicks = runTicks(knifeSpeed);
table('knife-movement', ['Weapon drawn','Run (m/s)','Walk (m/s)','Crouch (m/s)','30 m from rest','Time saved with knife'],
  ['combat_knife','bauer_recon','rh_45_covert','kestrel_m4','kz_47','apex_338'].map(id => {
    const run = CZ.movement.speed(id), ticks = runTicks(run);
    return [arsenal.items[id].display_name, round(run,4), round(CZ.movement.speed(id,true),4),
      round(CZ.movement.speed(id,false,true),4), (ticks/60).toFixed(2)+' s',
      id === 'combat_knife' ? dash : ((ticks-knifeTicks)/60).toFixed(2)+' s'];
  }));

table('ballistics', ['Weapon','Base × pellets','Max (m)','Retained / 12.7 m','HP through armor','Exits','Entry (m)','Power'],
  guns.map(p => [p.name,p.damage+' × '+p.pellets,p.maxDistance,p.rangeModifier ? round(100*p.rangeModifier)+'%' : 'Linear',round(100*p.armorRatio)+'%',
    exits(p),exits(p) ? p.penetrationDistance : dash,exits(p) ? p.penetrationPower : dash]));

const variants = guns.flatMap(p => {
  const mode = (label, state, following=false) => ({label, p:weaponModeProfile(p,state,following),following});
  const rows = [{label:'Standard',p}];
  if (suppressorDuration(p.id)) rows.push(mode('Suppressed',{silenced:true}));
  if (burst(p.id)) rows.push(mode('Burst 1',{burst:true}),mode('Burst 2–3',{burst:true},true));
  if (scopeLevels[p.id]) rows.push(mode('Scoped',{scope:1}));
  return rows;
});
const labelFor = ({p,label}) => p.name + (label === 'Standard' ? '' : ' · ' + label.toLowerCase());
table('damage', ['Weapon and mode','10 m','25 m','50 m','100 m'],
  variants.filter(v => !v.p.scope).map(v => [labelFor(v),...[10,25,50,100].map(d => d > v.p.maxDistance ? dash :
    [false,true].map(armor => damage(v.p,d,armor).toFixed(2)).join(' / '))]));

function lethalRange(p, group, armored) {
  const multiplier = CPCombatRules.hitgroupScale(group) * (armored ? p.armorRatio : 1);
  if (p.damage * multiplier <= config.health) return dash;
  const limit = 12.7 * Math.log(config.health / (p.damage * multiplier)) / Math.log(p.rangeModifier);
  return limit >= p.maxDistance ? 'Full range' : limit.toFixed(2);
}
table('lethal', ['Weapon and mode','Bare head (m)','Helmet (m)','Bare chest (m)','Vest (m)'],
  variants.filter(v => !v.p.scope && v.p.pellets === 1 && lethalRange(v.p,'head',false) !== dash)
    .map(v => [labelFor(v),...['head','chest'].flatMap(zone => [false,true].map(armor => lethalRange(v.p,zone,armor)))]));

// Count impacts using full precision. Process pellets one at a time against the remaining armor.
function chestHits(p, distance, armored) {
  let hp = config.health, armor = armored ? config.armor : 0;
  const raw = CPWeaponRules.damageAtDistance(p,distance);
  assert.ok(raw > 0 && p.armorRatio > 0);
  let hits = 0;
  while (hp > 0) {
    const result = CPCombatRules.applyArmor(raw,armor,p.armorRatio);
    armor = result.armorLeft;
    hp -= result.healthDamage;
    hits++;
  }
  return hits;
}
table('hits', ['Weapon','10 m','25 m','50 m','Earliest at 25 m vs vest (ms)'],
  guns.map(p => {
    const hits = [10,25,50].map(d => [false,true].map(armor => chestHits(p,d,armor)));
    const shots = Math.ceil(hits[1][1] / p.pellets);
    return [p.name,...hits.map(pair => pair.join(' / ')),round((shots-1)*p.cycleTime*1000)];
  }));

table('materials', ['Material','Power retained','Damage retained','Max thickness for a Kestrel M4'],
  ['Metal','Concrete','Grate','Vent','Tile','Computer','Wood','Other'].map(name => {
    const [power,damage] = CPCombatRules.material(name.toLowerCase());
    const thickness = Math.floor(arsenal.guns.kestrel_m4.penetrationPower * power) * 2.54;
    return [name, round(power*100)+'%', round(damage*100)+'%', thickness.toFixed(2)+' cm'];
  }));

table('flash', ['Distance to flash','Effect','Looking at it','Side-on','Looking away'],
  [10,20].flatMap(d => [[visionThreshold,'Sight blocked'],[impairmentThreshold,'Blind kill credit']].map(
    ([threshold,effect]) => [d+' m', effect+' (>'+round(threshold*100)+'%)', ...[1,0,-1].map(facing => {
      const exposure = FlashbangExposure.curve(d,facing);
      return round(FlashbangExposure.impairedDuration(exposure,threshold))+' s';
    })])),2);

const melee = [
  ['Opening slash or more than 0.8 s since the last slash',false,false,false],
  ['Repeat slash',false,true,false],
  ['Stab',true,false,false],
  ['Stab from behind',true,false,true],
].map(([label,stab,repeat,behind]) => {
  const swing = target => knifeSwing(stab,1,repeat ? .6 : undefined,{x:0,z:1},target);
  const hit = swing({yaw:behind ? 0 : Math.PI});
  const stats = {'Reach (m)':round(knifeRange(stab),4), 'Base damage':hit.damage, 'Recovery (s)':hit.cooldown,
    'Miss recovery (s)':swing(null).cooldown, 'Armor HP ratio':knifeArmorRatio};
  return {label,stab,stats};
});
table('knife', ['Combat Knife attack','Control','Reach','Base damage','Recovery on hit','Recovery on miss'],
  melee.map(({label,stab,stats}) => [label,stab ? 'Right-click' : 'Left-click',stats['Reach (m)']+' m',
    stats['Base damage'], stats['Recovery (s)'].toFixed(2)+' s', stats['Miss recovery (s)'].toFixed(2)+' s']),2);

table('spread', ['Weapon and mode','Stand','Crouch','Run','Air','Up (°)','Side (°)'],
  variants.filter(v => !v.following && (!v.p.scope || isSniper(v.p.id))).map(v => {
    const [min,max,side] = kick(v.p);
    return [labelFor(v),...stances(v.p),min === max ? min : min+'–'+max,side];
  }));

// Sample the first whole millisecond at which the next shot has its opening
// spread again. Release immediately after shot five. The preview leaves the
// continuous-fire series untouched, including the timing of shot six.
const standing = {onGround:true,speed:0};
function recoveryAfterFive(p, state, opening) {
  const released = {...state};
  const time = state.lastShot;
  CPWeaponRules.recoverAccuracy(released,p,time,false);
  for (let ms=0; ms<=5000; ms++) {
    const next = CPWeaponRules.previewSpread(p,standing,released,time+ms/1000,p);
    if (next <= opening + 1e-12) return ms;
  }
  throw new Error('No accuracy recovery within five seconds for ' + p.name);
}

// Compare spread relative to the current aim line, excluding the separate camera kick.
function series(p) {
  const state = CPWeaponRules.createAccuracy(p);
  const values = [];
  let opening, resetMs;
  for (let shot = 1; shot <= Math.min(p.magSize,10); shot++) {
    const spread = CPWeaponRules.prepareAccuracy(p, standing, state, (shot-1)*p.cycleTime, p);
    if (shot === 1) opening = spread;
    if (shot === 5) resetMs = recoveryAfterFive(p,state,opening);
    values.push(round(1000 * spread));
  }
  return {values,resetMs};
}
const samples = [1,2,3,5,10];
table('series', ['Weapon and mode',...samples.map(n => 'Shot '+n),'Reset after 5 (ms)'],
  variants.filter(({p}) => !p.burst && p.pellets === 1 && isSniper(p.id) === !!p.scope).map(v => {
    const {values,resetMs} = series(v.p);
    return [labelFor(v),...samples.map(n => values[n-1] ?? dash),resetMs];
  }));

function equipmentSight(id) {
  if (['ballistic_vest','vest_helmet','nvg','defusal_kit'].includes(id)) return reticles.passive;
  if (id === 'ballistic_shield') {
    const pistol = reticles[reticleType(id,'rh_45_covert')], knife = reticles[reticleType(id,'combat_knife')];
    return {label:pistol.label+' with pistol, '+knife.label.toLowerCase()+' with knife',
      cross:pistol.cross, gap:pistol.gap+' with pistol, '+knife.gap.toLowerCase()+' with knife'};
  }
  return reticles[reticleType(id)];
}
const equipment = gear.map(([id,use,note]) => ({
  id, use, sight:equipmentSight(id), note, name:arsenal.items[id]?.display_name ?? 'C4',
  cost:config.items[id]?.price ?? 0, limit:config.grenadeLimits[id] ?? 1,
}));
table('equipment', ['Item','Sold or issued to','Price','Max','Draw or use','Hip crosshair','Use and limits'],
  equipment.map(g => [g.name,team(g.id),g.cost ? price(g.cost) : 'Issued',g.limit,g.use,g.sight.label,g.note]),7);

// Burst rows describe a shot's damage. Cycle and sustained RPM describe the whole repeating burst.
function common(id,name,family,mode,key,sight,note,limit=1) {
  const zoom = steps(id), duration = suppressorDuration(id) || '';
  const gun = arsenal.guns[id], hasAds = gun && !isSniper(id);
  return {
    Item:name, Class:family, Mode:mode, 'Buy or issue':team(id),
    'Spec-Ops keys':buy(id,'OPS'), 'Mercs keys':buy(id,'MRC'), 'Price ($)':config.items[id]?.price ?? 0,
    'Draw or use':key, 'Hip crosshair':sight.cross, 'Crosshair gap':sight.gap,
    'ADS (x)':hasAds ? ads : '', 'ADS sight':hasAds ? adsSight(id) : '', 'ADS look (%)':hasAds ? aimSensitivity*100 : '',
    'Scope steps':zoom.length, 'Scope 1 (x)':zoom[0], 'Scope 2 (x)':zoom[1],
    'Scope 1 look (%)':zoom[0] && sensitivity(id,1), 'Scope 2 look (%)':zoom[1] && sensitivity(id,2),
    'T action':action(id),
    'Attach (s)':duration, 'Remove (s)':duration, 'Suggested range':advice[id]?.[0],
    Notes:note, 'Carry limit':limit,
  };
}
const rows = variants.map(({p,label,following}) => {
  const id = p.id, pack = ammo(id), key = config.items[id].slot === 'primary' ? 1 : 2;
  const [stand,crouch,run,air] = following && id === 'volk_9x19' ? [50,50,50,50] : stances(p);
  const [low,high,side] = following ? [0,0,0] : kick(p);
  const row = {
    ...common(id,p.name,p.category,label,key,reticles[reticleType(id)],advice[id][1]),
    'Ammo pool':ammoLabel(p.ammoType), 'Pack rounds':pack.count, 'Pack ($)':pack.price, Loaded:p.magSize,
    'Low ammo (rounds)':lowAmmoLimit(p.magSize), 'Reserve cap':p.reserveMax, 'Full reload (s)':fullReload(p), Trigger:p.trigger === 'semi' ? 'Tap' : 'Hold',
    'Cycle (ms)':round(p.cycleTime*1000), RPM:rpm(p), 'Run (m/s)':speed(p), 'Shot sound (m)':noise(p),
    'Base per projectile':p.damage, 'Projectiles per shot':p.pellets, 'Range (m)':p.maxDistance,
    'Retention per 12.7 m':p.rangeModifier, 'Armor HP ratio':p.armorRatio,
    'Max exits':exits(p), 'Entry limit (m)':exits(p) ? p.penetrationDistance : '', Power:exits(p) ? p.penetrationPower : '',
  };
  for (const d of [10,25,50,100]) {
    for (const armor of [false,true]) {
      row[(armor ? 'Vest' : 'Bare')+' chest HP at '+d+' m'] = d > p.maxDistance ? '' : round(damage(p,d,armor),4);
    }
  }
  if (label === 'Standard') {
    for (const d of [10,25,50]) {
      row['Bare chest hits at '+d+' m'] = chestHits(p,d,false);
      row['Vest chest hits at '+d+' m'] = chestHits(p,d,true);
    }
    row['Ideal 25 m vest time (ms)'] = round((Math.ceil(chestHits(p,25,true)/p.pellets)-1)*p.cycleTime*1000);
  }
  row['Stand shot 1 (cm at 10 m)'] = stand;
  if (!p.burst) {
    const {values,resetMs} = series(p);
    for (const shot of samples.slice(1)) row['Stand shot '+shot+' (cm at 10 m)'] = values[shot-1];
    row['Spread reset after 5 shots (ms)'] = resetMs;
  }
  return {...row, 'Crouch (cm at 10 m)':crouch, 'Run (cm at 10 m)':run, 'Air (cm at 10 m)':air,
    'First kick min (deg)':low, 'First kick max (deg)':high, 'First side kick max (deg)':side};
});

const blast = (type,damage,armor) => typedArmor(damage,armor,.5,'generic',false,type);
table('blast-armor', ['Armor before', 'HP saved', 'HP lost', 'Armor spent', 'Armor left'],
  [0,10,18,19,20,21,100].map(armor => {
    const hit = blast('frag_grenade',80,armor);
    assert.deepEqual(hit,blast('c4',80,armor));
    return [armor,80-hit.healthDamage,hit.healthDamage,hit.armorDamage,hit.armorLeft];
  }),0);

const grenade = {'Action (s)':rules.pullPinSeconds, 'Recovery (s)':rules.throwSeconds, 'Fuse (s)':rules.fuse};
const utility = {
  combat_knife: {'Equipment action':'Opening slash', 'Run (m/s)':knifeSpeed, ...melee[0].stats},
  ballistic_shield: {'Equipment action':'Raise or lower', 'Action (s)':round(1/3,4)},
  frag_grenade: {'Equipment action':'Pull pin', ...grenade, 'Radius (m)':round(rules.heRadius), 'Base damage':rules.heDamage},
  stun_grenade: {'Equipment action':'Pull pin', ...grenade, 'Radius (m)':round(rules.flashRadius)},
  smoke_grenade: {'Equipment action':'Pull pin', ...grenade, 'Radius (m)':rules.smokeRadius, 'Duration (s)':rules.smokeDuration},
  ballistic_vest: {'Armor points':config.armor},
  vest_helmet: {'Armor points':config.armor},
  nvg: {'Equipment action':'Toggle night vision'},
  c4: {'Equipment action':'Plant', 'Action (s)':config.plantTime, 'Fuse (s)':config.mp_c4timer,
    'Radius (m)':config.bombRadius, 'Base damage':config.bombDamage},
  defusal_kit: {'Equipment action':'Defuse', 'Action (s)':config.kitDefuseTime, 'Reach (m)':config.defuseDistance},
};
for (const g of equipment) {
  assert.ok(utility[g.id]);
  const row = {...common(g.id,g.name,'Equipment','Standard',g.use,g.sight,g.note,g.limit), ...utility[g.id]};
  if (g.id === 'frag_grenade' || g.id === 'c4') {
    row['Armor HP ratio'] = blast(g.id,100,config.armor).healthDamage / 100;
  }
  rows.push(row);
  if (g.id === 'combat_knife') {
    for (const {label,stats} of melee.slice(1)) {
      const mode = label === 'Stab from behind' ? 'Backstab' : label;
      rows.push({...row, Mode:mode, 'Equipment action':mode, ...stats});
    }
  }
  if (g.id === 'c4') {
    rows.push({...row, Mode:'Legacy', 'Fuse (s)':CZMatchRules.settings('defusal','legacy').mp_c4timer},
      {...row, Mode:'Practice', 'Buy or issue':'Training', 'Draw or use':'5 then hold fire',
        'Action (s)':rules.plantSeconds, 'Fuse (s)':rules.bombSeconds, 'Radius (m)':round(rules.bombRadius),
        'Base damage':rules.bombDamage, Notes:'Proving Grounds drill only. Starts with a kit.'});
  }
}
const columns = [...new Set(rows.flatMap(Object.keys))];
const escape = value => typeof value === 'number' ? value : '"' + String(value ?? '').replaceAll('"','""') + '"';
const data = [columns,...rows.map(row => columns.map(key => row[key]))]
  .map(row => row.map(escape).join(',')).join('\n')+'\n';
for (const [file,contents] of [[md,doc],[csv,data]]) {
  if (process.argv.includes('--check')) {
    assert.ok(readFileSync(file,'utf8') === contents, 'Out of date: ' + file.pathname);
  } else writeFileSync(file,contents);
}
console.log(guns.length + ' firearms, ' + equipment.length + ' equipment items, ' + rows.length + ' CSV rows.');
