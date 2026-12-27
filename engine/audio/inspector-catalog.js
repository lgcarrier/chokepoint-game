import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { weaponGroups } from '../simulation/sounds.js';
import { loadSound } from './packs.js';
import { mixAutoReport } from './banks.js';
import './sound.js';

const {guns, items} = CP_WEAPON_DATA;
const labels = {
  shot:'Gunshot', suppressed:'Suppressed shot', dry:'Dry fire', case:'Case bounce',
  cycle:'Cycle action', reload_magout:'Magazine out', reload_magin:'Magazine in',
  reload_bolt:'Chamber round', settle:'Tactical reload', reload_shell:'Insert shell',
  selector:'Fire selector', scope:'Scope', silencer_on:'Attach suppressor', silencer_off:'Detach suppressor',
  combat_knife_air:'Swing', combat_knife_flesh:'Flesh hit', combat_knife_wall:'Wall hit',
  combat_knife_backstab:'Backstab', grenade_pin:'Pull pin', grenade_throw:'Throw',
  grenade_he:'Explosion', flash:'Flash burst', smoke_pop:'Smoke release', smoke_hiss:'Hiss loop',
  shield_block:'Shield impact', gear_switch:'Switch gear', c4_plant:'Plant', c4_tick:'Countdown',
  c4_defuse:'Start defusing', c4_defused:'Defused', c4_explode:'Explosion', c4_planted:'Planted',
  drop:'Drop', pickup:'Pick up', buy:'Purchase', buy_ammo:'Buy ammo', buy_armor:'Buy armor',
  buy_denied:'Purchase denied', hit_flesh:'Body hit', hit_head:'Head hit', hit_armor:'Vest hit',
  hit_helmet:'Helmet hit', death:'Death', glassBreak:'Glass break', silencer:'Suppressor',
  reload_settle:'Tactical reload'
};
const surfaces = ['concrete','metal','grate','wood','glass','dirt','water','ladder','vent'];
const title = s => s[0].toUpperCase()+s.slice(1).replaceAll('_',' ');
const manifests = {
  arsenal:['proving/arsenal',3,48000], weapons:['proving/weapons',2,48000],
  handling:['handling/handling',1,24000], impacts:['proving/impacts',2,48000]
};

// Keep one decision per distinct asset, including shared cues and backups.
// Neither actor shuffle order nor the hardware sample rate is part of its ID.
export async function soundCatalog(read = async path => {
  const response = await fetch('assets/audio/'+path);
  if (!response.ok) throw Error(path+' HTTP '+response.status);
  return response.json();
}) {
  const banks = {};
  await Promise.all(Object.entries(manifests).map(async ([key,[path,version,rate]]) => {
    const data = await read(path+'.json');
    if (data.version !== version || data.rate !== rate) throw Error('Unexpected audio bank '+path);
    banks[key] = data;
  }));
  const takes = [];
  let owner;
  function item(id, category, icon = id, name = items[id]?.display_name, aliases = '') {
    owner = {item:id, category, itemName:name, icon, aliases};
  }
  function add(cue, name, source, count, detail) {
    for (let i=0; i<count; i++) {
      const number = i+1, id = [source,owner.item,cue,number].join('/');
      const take = {...owner, id, cue, name, number, count, source, ...detail(i)};
      take.text = [id,owner.category,owner.itemName,owner.aliases,name,'take '+number,take.file,
        take.event?.type,take.event?.weapon].join(' ').toLowerCase();
      takes.push(take);
    }
  }
  function synth(type, options = {}, name = labels[type], cue = type, count = 3) {
    add(cue, name, 'synth', count, () => ({event:{type,...options}}));
  }
  function recorded(bank, cue, offsets, name = labels[cue] || title(cue), mix = false) {
    const {rate,frames} = banks[bank];
    const file = (bank === 'arsenal' ? 'proving/arsenal/'+owner.item : manifests[bank][0])+'.wav';
    const size = frames ?? banks.arsenal.weapons[owner.item].frames;
    const count = bank === 'impacts' ? 4 : ['shot','suppressed','layer'].includes(cue) ? 5 : 2;
    if (offsets?.length !== count || !Number.isSafeInteger(size)) throw Error('Missing takes in '+file);
    add(cue, name, mix ? 'mix' : bank, offsets.length, i => {
      const [start,length] = offsets[i];
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(length) || start < 0 || length <= 0 ||
          start+length > size) throw Error('Invalid '+cue+' in '+file);
      return {file,rate,frames:size,start,length,mix};
    });
  }

  const order = Object.keys(labels);
  const byCue = (a,b) => order.indexOf(a)-order.indexOf(b);
  const categories = new Set(['Rifle',...Object.values(guns).map(g => g.category)]);
  for (const category of categories) for (const gun of Object.values(guns)) {
    if (gun.category !== category) continue;
    const {id,name} = gun;
    item(id,category,id,name);
    const pilot = banks.weapons.weapons[id], extra = banks.arsenal.weapons[id]?.clips;
    if (id === 'moretti_12g') synth('shot',{weapon:id},'Gunshot','shot',5);
    else if (!pilot?.shot && !extra?.shot) throw Error('Missing gunshots for '+name);
    for (const cue of Object.keys({...pilot,...extra}).sort(byCue)) {
      const bank = extra?.[cue] ? 'arsenal' : 'weapons';
      const offsets = extra?.[cue] ?? pilot[cue];
      if (id === 'moretti_auto12' && cue === 'shot') {
        recorded(bank,cue,offsets,'Gunshot',true);
        recorded(bank,'layer',offsets,'Port & slide');
      } else recorded(bank,cue,offsets);
    }
  }

  // Event names follow CPAudioSFX.bind and the round audio emitters.
  function cues(...types) { for (const type of types) synth(type); }
  function contacts(type, materials = surfaces) {
    for (const surface of materials) synth(type,{surface},title(surface),type+'_'+surface);
  }
  item('combat_knife','Equipment');
  cues('combat_knife_air','combat_knife_wall','combat_knife_flesh','combat_knife_backstab');
  item('grenades','Equipment','frag_grenade','Grenade handling','frag smoke flash stun');
  cues('grenade_pin','grenade_throw');
  for (const surface of surfaces)
    synth('grenade_bounce',{surface},'Bounce · '+surface,'grenade_bounce_'+surface);
  item('frag_grenade','Equipment');
  cues('grenade_he');
  item('stun_grenade','Equipment','stun_grenade',items.stun_grenade.display_name,'flashbang');
  cues('flash');
  item('smoke_grenade','Equipment');
  cues('smoke_pop','smoke_hiss');
  item('ballistic_shield','Equipment');
  recorded('handling','shield_block',banks.handling.clips.shield_block);
  item('nvg','Equipment','nvg','NVG & shield','night vision ballistic shield switch');
  cues('gear_switch');
  item('c4','Equipment','c4','C4','bomb');
  cues('c4_plant','c4_tick','c4_explode');
  item('defusal_kit','Equipment','defusal_kit',items.defusal_kit.display_name,'c4 bomb');
  cues('c4_defuse','c4_defused');
  item('armor','Equipment','vest_helmet','Armor & helmet','ballistic_vest vest_helmet armour');
  cues('hit_armor','hit_helmet','buy_armor');
  item('inventory','Equipment',null,'Inventory & shop');
  cues('drop','pickup','buy','buy_ammo','buy_denied');

  item('hits','Impacts',null,'Player hits');
  cues('hit_flesh','hit_head','death');
  item('impact','Impacts',null,'Bullet impacts');
  contacts('impact');
  cues('glassBreak');
  item('ricochet','Impacts',null,'Ricochet tails');
  for (const [material,clips] of Object.entries(banks.impacts.clips))
    recorded('impacts',material,clips);
  item('cases','Impacts',null,'Case splash');
  contacts('shell_bounce',['water']);

  // Fallback reloads are pitched differently per gun. Listen to each
  // original cut once at native speed. Shield blocks are primary above.
  for (const [key,clips] of Object.entries(banks.handling.clips)) {
    if (key === 'shield_block') continue;
    const [id,cue] = key.split('/');
    item(id+'_handling','Backups',id,guns[id].name+' · reload','handling');
    recorded('handling',cue,clips);
  }
  item('original_shots','Backups',null,'Original gunshots');
  const groups = new Map();
  for (const {id,name} of Object.values(guns)) {
    const group = weaponGroups[id] || 'rifle';
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push({id,name});
  }
  for (const [group,members] of groups) {
    if (group === 'shotgun') continue; // The five original takes are under 12G.
    const weapon = members[0].id;
    const name = members.length === 1 ? members[0].name : group === 'smg' ? 'SMG' : title(group);
    owner.aliases = members.map(g => g.id+' '+g.name).join(' ');
    synth('shot',{weapon},name,group);
    if (group === 'rh_45_covert' || group === 'kestrel_m4')
      synth('shot',{weapon,silenced:true},name+' · suppressed',group+'_suppressed');
  }
  item('original_gear','Backups',null,'Original handling');
  cues('dry','reload_magout','reload_magin','reload_bolt','reload_settle','reload_shell',
    'scope','silencer','shield_block','c4_planted');
  item('original_cases','Backups',null,'Case bounces');
  contacts('shell_bounce',surfaces.filter(s => s !== 'water'));
  return takes;
}

// Decode only the selected bank. Resolve both sample boundaries independently
// as the game does, including when the browser resamples 24 kHz handling.
export function createTakeLoader(ctx, base = new URL('assets/audio/',document.baseURI)) {
  const files = new Map();
  return async take => {
    const index = take.number-1;
    if (take.event) {
      const buffer = globalThis.CPAudioSFX.buffer(ctx,take.event,index);
      if (!buffer) throw Error('Missing effect '+take.event.type);
      return buffer;
    }
    const {file,frames,rate,start,length,mix} = take;
    if (!files.has(file)) {
      files.set(file,loadSound(ctx,new URL(file,base)).then(source => {
        if (source.numberOfChannels !== 1 || Math.abs(source.length-frames*source.sampleRate/rate)>1)
          throw Error('Unexpected audio data in '+file);
        return source;
      }).catch(error => { files.delete(file); throw error; }));
    }
    const source = await files.get(file);
    const scale = source.sampleRate/rate;
    const from = Math.round(start*scale), to = Math.round((start+length)*scale);
    const buffer = ctx.createBuffer(1,to-from,source.sampleRate);
    buffer.copyToChannel(source.getChannelData(0).subarray(from,to),0);
    return mix ? mixAutoReport(ctx,buffer,index) : buffer;
  };
}
