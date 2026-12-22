import { CPProceduralWeaponAudio } from '../combat/firearms.js';

// Mono, deterministic original sounds. The mixer owns playback, space, and AI dispatch.
(() => {
  const tau = 2 * Math.PI;
  const caches = new WeakMap();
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

  // Each layer describes a decaying noise band, resonator, or voiced impulse.
  // Keeping layers as sample data lets first-person, world, and offline rendering share the same take.
  const noise = (at, level, decay, low, high) => ({ kind:'noise', at, level, decay, low, high });
  const tone = (at, level, decay, frequency, end = frequency) => ({ kind:'tone', at, level, decay, frequency, end });
  const voice = (at, level, decay, frequency) => ({ kind:'voice', at, level, decay, frequency, end:frequency * .67 });
  const materials = {
    concrete:[95,1450,7600,.023], dirt:[73,250,2500,.062], water:[125,500,6600,.09],
    metal:[675,1000,8700,.085], grate:[965,1500,8800,.07], vent:[208,350,4800,.13],
    ladder:[1200,1250,8400,.065], wood:[161,500,4100,.056], glass:[2470,1900,9000,.095],
    stone:[138,1400,8200,.039], asphalt:[92,750,5300,.035], sand:[64,170,1750,.067],
    gravel:[116,840,7100,.082], snow:[82,300,2700,.11], water_deep:[97,350,4700,.13]
  };
  async function warmContacts(ctx, requested, stopped) {
    const included = new Set(['concrete','ladder',...(requested ?? Object.keys(materials))]);
    const steps = new Set([...included,...[...included].map(mat => surface(mat))]);
    const contacts = [];
    for (const audioMaterial of steps)
      for (const side of ['left','right']) contacts.push({type:'step',audioMaterial,side});
    for (const audioMaterial of [undefined,...included])
      for (const type of ['land','fall']) contacts.push({type,audioMaterial});
    for (const event of contacts) {
      await new Promise(resolve => setTimeout(resolve,0));
      if(stopped())return;
      buffer(ctx,event);
    }
  }
  function contact(material, type, left) {
    const [fundamental, low, high, decay] = materials[material];
    const step = type === 'step', bounce = type === 'grenade_bounce' || type === 'shell_bounce';
    const weight = left ? .955 : 1.035;
    const layers = [noise(0,step?.52:.85,decay*.6,low,high), tone(.002,.43,decay,fundamental*weight,fundamental*.65)];
    if (step) {
      layers.push(tone(.012,.34,.044,100*weight,54),noise(left?.074:.088,.36,decay*.7,low*.7,high*.65));
      if (material === 'water' || material === 'water_deep') layers.push(noise(.033,.65,.085,440,5100),tone(.06,.22,.035,630,190));
      if (material === 'dirt' || material === 'sand' || material === 'gravel') layers.push(noise(.046,.38,.071,880,4800));
    } else if (bounce) {
      layers.push(tone(.004,.42,.045,type==='shell_bounce'?3400:1380,1100));
    } else if (material === 'glass') {
      const shards=type==='glassBreak'?8:1;
      for (let i=0;i<shards;i++) layers.push(tone(.007+i*.017,.27-i*.028,.045,1800+i*580));
    } else if (['metal','grate','ladder'].includes(material)) {
      layers.push(tone(.009,.35,.065,2900,880),noise(.024,.16,.04,1700,6900));
    }
    return layers;
  }
  function landingContact(material) {
    const [fundamental,low,high,decay]=materials[material];
    return [noise(.006,.52,decay,low,high),tone(.007,.4,decay,fundamental,fundamental*.68)];
  }

  const magOut = [noise(0,.66,.03,660,4500),tone(.046,.36,.023,800,375)];
  const magIn = [noise(0,.45,.025,420,2800),noise(.038,.72,.014,870,6500),tone(.039,.49,.035,280,180)];
  const rack = [noise(0,.63,.045,850,5100),noise(.097,.86,.016,1230,7900),tone(.097,.43,.028,530,210)];
  const click = [noise(0,.6,.006,1150,8200),tone(.001,.38,.012,1400,780)];
  const zip = [0,.024,.05,.074,.1,.12].map((at,i)=>noise(at,.31+i*.034,.02,760+i*220,5200));
  const fall = [noise(0,.85,.038,340,4100),tone(.001,.78,.067,110,42),voice(.031,.69,.11,139)];
  const cues = {
    reload_magout:magOut, reload_magin:magIn, reload_bolt:rack,
    reload_settle:[noise(0,.34,.017,180,2600),noise(.027,.19,.014,440,2200)],
    shield_block:[noise(0,.92,.016,220,3300),noise(.003,1.25,.042,65,540),noise(.029,.52,.029,90,1250)],
    reload_shell:[noise(0,.43,.029,500,3600),tone(.049,.42,.018,1470),noise(.051,.42,.015,1400,6700)],
    dry:[tone(0,.39,.009,730),noise(.001,.7,.005,550,5500)],
    scope:[tone(0,.44,.012,2200,1460),noise(.014,.46,.007,1700,7300)],
    silencer:[...zip,tone(.15,.35,.023,830,410)], grenade_pin:[...click,tone(.04,.43,.033,2400)],
    grenade_throw:[noise(0,.6,.055,250,2300),noise(.046,.32,.035,550,3200)],
    combat_knife_air:[noise(0,.29,.042,250,1900),noise(.026,.69,.055,650,4900)],
    combat_knife_wall:[noise(0,.7,.1,1500,7300),tone(.002,.42,.074,1680,990)],
    combat_knife_flesh:[noise(0,.65,.033,520,3800),tone(.01,.51,.055,155,66)],
    combat_knife_backstab:[noise(0,.83,.059,380,4100),tone(.006,.68,.083,140,43),noise(.06,.32,.041,700,2800)],
    hit_flesh:[tone(0,.65,.039,140,65),noise(.002,.54,.04,300,2800)],
    hit_head:[noise(0,.86,.055,700,5800),noise(.037,.42,.063,340,2300),tone(0,.55,.05,160,66)],
    hit_armor:[tone(0,.78,.035,160,52),noise(.003,.58,.022,320,2100)],
    hit_helmet:[tone(0,.8,.078,1940,1620),tone(.002,.34,.053,3250),noise(0,.6,.016,1500,7900)],
    death:[voice(0,.67,.15,130),noise(.205,.57,.05,300,2300),tone(.205,.64,.075,93,44)],
    hostage_death:[voice(0,.75,.17,175),tone(.22,.56,.067,95,42)],
    hostage_follow:[voice(0,.43,.065,138),voice(.12,.54,.085,168)],
    hostage_pain:[voice(0,.72,.09,194),noise(.003,.29,.035,650,2600)],
    land:[tone(0,.71,.065,115,48),noise(.003,.56,.035,300,4200)],
    jump:[noise(0,.42,.055,480,2800),tone(.001,.36,.03,100,65)], fall,
    c4_plant:[tone(0,.6,.027,1160),tone(.115,.58,.03,1510),tone(.23,.55,.03,1240)],
    c4_defuse:[noise(0,.78,.018,1400,7000),tone(.014,.5,.052,1860),noise(.062,.43,.022,460,3300)],
    c4_tick:[tone(0,.66,.022,2260),tone(.001,.12,.019,4520)],
    c4_defused:[tone(0,.62,.058,720),tone(.12,.62,.07,1040)],
    c4_planted:[tone(0,.51,.05,1280)],
    hostage_rescue:[tone(0,.47,.052,870),tone(.11,.46,.062,1160)],
    grenade_he:[noise(0,1.4,.053,800,9400),tone(0,1.2,.19,125,37),noise(.026,1.15,.18,45,760),
      noise(.124,.53,.145,280,3800),noise(.245,.3,.095,1200,6400)],
    c4_explode:[noise(0,1.4,.09,650,8200),tone(.002,1.3,.32,105,28),noise(.03,1.3,.33,35,810),
      noise(.15,.72,.29,250,3600),noise(.34,.32,.24,950,4600)],
    flash:[noise(0,1,.035,1700,9500),tone(.002,.64,.037,2350,690),tone(.001,.65,.06,145,52)],
    smoke_pop:[noise(0,.8,.027,1400,7900),tone(.001,.51,.043,170,78)],
    drop:[noise(0,.78,.019,700,6700),tone(.003,.54,.044,560,310),tone(.088,.34,.038,1400),noise(.158,.29,.016,1700,6100)],
    pickup:[...click,noise(.052,.49,.021,530,3800)], buy:click, buy_armor:zip, buy_ammo:magIn,
    buy_denied:[tone(0,.53,.061,162),tone(.005,.37,.055,246)],
    gear_switch:[...click,noise(.035,.26,.02,420,2800)],
    radio_break:[noise(0,.94,.037,1750,8900),tone(.001,.43,.035,2080,220),noise(.055,.29,.026,500,3800)],
    ice_crackle:[noise(0,.67,.008,1900,8600),tone(.012,.4,.035,620,260),
      noise(.054,.42,.012,1900,6600),tone(.071,.25,.074,330,180)],
    thunder:[noise(0,.85,.14,60,1600),tone(.02,.78,.34,80,34),noise(.14,.64,.31,40,440)],
    glassBreak:contact('glass','glassBreak',false)
  };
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
  function shotLayers(group) {
    const [,hz,body,crack,reflection] = shots[group];
    const layers = [noise(0,1.3,crack,1100,9500),noise(.001,.85,body,100,2450),tone(.001,.88,body,hz*1.8,hz*.62),
      noise(.056,reflection,.095,380,2900),noise(.117,reflection*.67,.135,190,1400)];
    if (group === 'shotgun') for (const at of [.007,.012,.022]) layers.push(noise(at,.64,.025,660,6100));
    return layers;
  }
  function render(ctx, layers, seed) {
    const sr=ctx.sampleRate;
    const duration=Math.max(...layers.map(l=>l.at+Math.min(2,l.decay*6)));
    const buffer=ctx.createBuffer(1,Math.ceil(sr*duration),sr);
    const data=buffer.getChannelData(0);
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
    for (const layer of layers) {
      const start=Math.floor(layer.at*sr),end=Math.min(data.length,start+Math.ceil(6*layer.decay*sr));
      const spectralVariation=1+random()*.026;
      const high=1-Math.exp(-tau*(layer.high||0)*spectralVariation/sr);
      const low=1-Math.exp(-tau*(layer.low||0)*spectralVariation/sr);
      const decay=Math.exp(-1/(layer.decay*sr));
      const slide=Math.exp(-1/(layer.decay*.52*sr));
      let upper=0,lower=0,phase=0,envelope=layer.level,sweep=1;
      for (let i=start;i<end;i++) {
        let sample;
        if (layer.kind === 'noise') {
          const n=random(); upper+=high*(n-upper);lower+=low*(n-lower);sample=upper-lower;
        } else {
          const frequency=(layer.end+(layer.frequency-layer.end)*sweep)*spectralVariation;
          phase+=tau*frequency/sr;
          sample=Math.sin(phase);
          if (layer.kind === 'voice') sample=.46*sample+.26*Math.sin(3*phase)+.17*Math.sin(6*phase)+.11*random();
        }
        data[i]+=sample*envelope*Math.min(1,(i-start)/(sr*.0007));
        envelope*=decay;sweep*=slide;
      }
    }
    for(let i=0;i<data.length;i++)data[i]=.93*Math.tanh(data[i]*1.3);
    return buffer;
  }
  function hiss(ctx,seed) {
    const sr=ctx.sampleRate,buffer=ctx.createBuffer(1,sr*2,sr),data=buffer.getChannelData(0);
    // Crossfade the preceding filtered samples across the splice for continuous looping.
    const overlap=Math.ceil(sr*.04),tail=new Float32Array(overlap);
    let high=0,low=0;
    for(let i=0;i<data.length+overlap;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const value=seed/2147483648-1;high+=.5*(value-high);low+=.10*(value-low);
      const sample=(high-low)*.77;
      if(i<data.length)data[i]=sample;else tail[i-data.length]=sample;
    }
    for(let i=0;i<overlap;i++){const mix=i/overlap;data[i]=tail[i]*(1-mix)+data[i]*mix;}
    return buffer;
  }
  // Pin the original noise sequence independently of the public item and cue names.
  const cueSeeds = {
    'shot/kz_47': 0xb2a89a02,
    'shot/apex_338': 0xc94d322a,
    'shot/arden_r90': 0x60c7006b,
    'shot/falcon_50': 0x86d9feaa,
    'shot/rh_45_covert': 0xd4766bb2,
    'shot/kestrel_m4': 0xaf4864a9,
    'combat_knife_air/': 0xa241430a,
    'combat_knife_wall/': 0x6d88a53c,
    'combat_knife_flesh/': 0x9e557d84,
    'combat_knife_backstab/': 0x2b0cf6c5,
  };
  function noiseHash(text, seed = 2166136261) {
    for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619) >>> 0;
    return seed;
  }
  function buffer(ctx,event,variant=0) {
    if (!ctx?.createBuffer) return null;
    const type=event.type==='reload_bolt' && event.empty===false?'reload_settle':event.type;
    const group=weaponGroups[event.weapon]||'rifle';
    const isLanding=type==='land'||type==='fall';
    const detailed=event.audioMaterial==null?null:footstepSurface(event.audioMaterial,null);
    const mat=isLanding?detailed:type==='step' && detailed?detailed:surface(event.surface);
    const isContact=['step','impact','shell_bounce','grenade_bounce'].includes(type);
    if (!isContact && type!=='shot' && type!=='smoke_hiss' && !Object.hasOwn(cues,type)) return null;
    const side=event.side==='left' || event.side===0;
    // The range can request two additional seeds for the original shotgun.
    // Normal mixer playback continues to supply only the original three.
    const take=(variant>>>0)%(type==='shot' && group==='shotgun'?5:3);
    const prefix=type+'/'+(type==='shot'?group:'');
    const variation='/'+[type==='shot'&&!!event.silenced,isContact||isLanding?mat:'',type==='step'&&side,take].join('/');
    const key=prefix+variation;
    let cache=caches.get(ctx);if(!cache)caches.set(ctx,cache=new Map());
    if (cache.has(key)) return cache.get(key);
    const seed=noiseHash(variation, cueSeeds[prefix] ?? noiseHash(prefix));
    let result;
    if (type==='shot' && (group==='rh_45_covert'||group==='kestrel_m4') && typeof CPProceduralWeaponAudio!=='undefined') {
      const takeData=CPProceduralWeaponAudio.synthesize(group,!!event.silenced,take,ctx.sampleRate);
      result=ctx.createBuffer(1,takeData.samples.length,ctx.sampleRate);result.getChannelData(0).set(takeData.samples);
    } else if(type==='smoke_hiss') result=hiss(ctx,seed);
    else if(isLanding && mat) result=render(ctx,[...cues[type],...landingContact(mat)],seed);
    else result=render(ctx,isContact?contact(mat,type,side):type==='shot'?shotLayers(group):cues[type],seed);
    cache.set(key,result);return result;
  }

  function bind(G,audio) {
    const off=[];
    if(!G.events?.on)return ()=>{};
    const on=(name,handler)=>off.push(G.events.on(name,handler));
    const human=()=>G.matchRounds?.human || G.player;
    const actor=id=>G.matchRounds?.state?.players?.find(p=>p.id===id);
    const emit=(type,position,source,local,options={})=>audio.emitGameplaySound({type,position,source,local,...options});
    const local=(type,data={})=>emit(type,data.position||G.player?.eye||G.player?.pos,human(),true,data);
    on('weapon:fire',e=>local('shot',{weapon:e.weaponId||G.weapon?.profile?.id,silenced:!!e.silenced,
      damage:e.damage,rangeModifier:e.rangeModifier,position:e.origin||G.player?.eye}));
    on('match:botShot',e=>emit('shot',e.origin,e.source||actor(e.player),false,{weapon:e.weapon,silenced:!!e.silenced}));
    on('weapon:dry',()=>local('dry',{weapon:G.weapon?.profile?.id}));
    const reload=e=>{
      if(['magout','magin','bolt','shell'].includes(e.phase))
        local('reload_'+e.phase,{weapon:e.weapon||G.weapon?.profile?.id,phase:e.phase,empty:e.empty});
    };
    on('weapon:reload',reload);on('equipment:ballisticShieldReload',reload);
    on('weapon:scope',e=>{if(e.manual)local('scope',{weapon:G.weapon?.profile?.id});});
    on('weapon:mode',e=>{if(e.mode==='silencer' && e.phase==='start')
      local('silencer',{weapon:G.weapon?.profile?.id,enabled:e.enabled});});
    on('weapon:melee',()=>local('combat_knife_air'));
    on('equipment:ballisticShieldFire',e=>local('shot',{weapon:e.weapon,silenced:!!e.silenced,
      damage:e.damage,rangeModifier:e.rangeModifier,position:e.origin||G.player?.eye}));
    on('equipment:dry',e=>local('dry',{weapon:e?.weapon}));
    for(const name of ['equipment:ballisticShieldToggle','equipment:nvg'])on(name,()=>local('gear_switch'));
    on('equipment:combat_knife',e=>local(e.backstab?'combat_knife_backstab':e.hit?'combat_knife_flesh':e.wall?'combat_knife_wall':'combat_knife_air'));
    for(const [name,type] of [['pin','grenade_pin'],['throw','grenade_throw']])on('equipment:'+name,e=>{
      const who=actor(e.ownerId)||(!e.ownerId?human():null);
      emit(type,e.position,who,who===human());
    });
    on('equipment:bounce',e=>emit('grenade_bounce',e.position,actor(e.ownerId),false,{surface:e.surface}));
    on('shell:bounce',e=>emit('shell_bounce',e.pos||e.position,human(),false,{surface:e.surface,weapon:e.weapon,bounce:e.bounce}));
    on('equipment:detonate',e=>{
      const who=actor(e.ownerId);
      if(e.type==='smoke_grenade'){
        emit('smoke_pop',e.position,who,false);
        emit('smoke_hiss',e.position,who,false,{loopId:'smoke:'+e.id});
      }else if(e.type==='stun_grenade'){
        emit('flash',e.position,who,false);
        if(e.exposure?.alpha>0 && e.dominant!==false)audio.flash(e.exposure);
      }else if(e.type==='frag_grenade'||e.type==='c4')emit(e.type==='c4'?'c4_explode':'grenade_he',e.position,who,false);
    });
    on('equipment:smokeEnd',e=>audio.stopLoop('smoke:'+e.id));
    for(const [name,type] of [['plantStart','c4_plant'],['defuseStart','c4_defuse'],['defused','c4_defused'],['beep','c4_tick']])
      on('equipment:'+name,e=>{if(e.practice)emit(type,e.position,human(),false);});
    on('inventory:drop',e=>emit('drop',e.position,human(),false));
    on('inventory:pickup',e=>local('pickup',{position:e.position}));
    on('impact',e=>{
      if(!e.point || e.enemy?.roundActor || e.melee || e.audioHandled)return;
      const source=e.source || (e.from==='player'?human():null);
      if(e.surface==='ballistic_shield'){
        // A shield strike belongs to its wearer, never a nearby map emitter.
        const original=audio.weaponBank?.enabled===false;
        emit(original?'impact':'shield_block',e.point,source,!original,
          {surface:e.surface,impactGroup:e.impactGroup,hearing:null});
        return;
      }
      if(!e.enemy && audio.hitWorldEmitter?.(e,source))return;
      emit(e.enemy?'hit_flesh':'impact',e.point,source,false,{surface:e.surface,impactGroup:e.impactGroup,target:e.enemy,
        dir:e.dir,normal:e.normal,from:e.from,practicePlate:e.practicePlate});
    });
    on('world:glassBreak',e=>emit('glassBreak',e.position,e.source||human(),false));
    on('player:jump',()=>local('jump'));
    let expectedLanding=null;
    on('player:land',e=>{
      expectedLanding=null;
      if((e.speed||0)<2.5)return;
      const landing={surface:e.surface,position:e.pos||G.player?.pos,landingSpeed:e.speed};
      landing.audioMaterial=audio.audioMaterialAt?.(landing.position) ?? landing.surface;
      if(e.speed>13 && !G.player?.invulnerable){
        // The native controller calls damage synchronously after the land event.
        if(!G.matchRounds){
          expectedLanding=landing;
          queueMicrotask(()=>{if(expectedLanding===landing)expectedLanding=null;});
        }
        return;
      }
      local('land',landing);
    });
    on('player:hit',e=>{
      if(G.matchRounds)return;
      const hit=G.cpCombat?.currentHit || e;
      const type=expectedLanding?'fall':hit.hitgroup==='head'?(hit.helmet?'hit_helmet':'hit_head'):hit.armorDamage>0?'hit_armor':'hit_flesh';
      const landing=expectedLanding;expectedLanding=null;
      local(type,landing?{landingSpeed:landing.landingSpeed,audioMaterial:landing.audioMaterial}:{});
    });
    on('player:dead',()=>{if(!G.matchRounds)local('death');});
    return ()=>{for(const remove of off)if(typeof remove==='function')remove();};
  }
  function gearEvent(source, item) {
    const {x,y,z} = source.position;
    const type = !item ? 'gear_switch' : ['primammo','secammo'].includes(item) ? 'buy_ammo' : ['vest_helmet','ballistic_vest'].includes(item) ? 'buy_armor' : 'buy';
    return {type, source, position:{x,y:y+1.2,z}};
  }
  globalThis.CPAudioSFX={profile,buffer,bind,surface,footstepSurface,warmContacts,gearEvent};
})();
