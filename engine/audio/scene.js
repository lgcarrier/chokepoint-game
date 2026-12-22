import { Go, r_ } from '../synthesis.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';

function createCPHostAudio(G) {
  const buffers=new Map();
  function floorMaterial(p, classify) {
    if (!p) return 'concrete';
    const practice=G.practiceLayout?.audioMaterialAt(p);
    if (practice) return classify===CPAudioSFX.footstepSurface ? practice : classify(practice);
    const contact=G.level?.contactMaterial?.(p,classify===CPAudioSFX.footstepSurface);
    if (contact) return contact;
    for (const {zone:[x,y,z,X,Y,Z],surface} of G.level?.packageAudio?.floorOverrides || []) {
      if (p.x>=x && p.x<=X && p.y>y && p.y<Y && p.z>=z && p.z<=Z) return surface;
    }
    if (G.ground?.isPuddle?.(p.x,p.z) && Math.abs(p.y)<.2) return 'water';
    const T=G.THREE;
    const hit=G.physics?.raycast?.(new T.Vector3(p.x,p.y+.18,p.z),new T.Vector3(0,-1,0),.65);
    return classify(hit?.surface);
  }
  const surfaceAt = p => floorMaterial(p, CPAudioSFX.surface);
  const audioMaterialAt = p => floorMaterial(p, CPAudioSFX.footstepSurface);
  function legacyBuffer(e,variant,ctx){
    if(!e.native)return null;
    if(!Object.hasOwn(Go,e.type))return null;
    const def=Go[e.type];if(def.music||def.ir||def.bus==='music')return null;
    const take=variant%def.n,key=e.type+take;
    if(!buffers.has(key)){
      const sample=r_(e.type,take), b=ctx.createBuffer(sample.ch.length,sample.ch[0].length,sample.sr);
      sample.ch.forEach((c,i)=>b.copyToChannel(c,i));buffers.set(key,b);
    }
    return buffers.get(key);
  }
  function bindHost(game,audio){
    const off=[];
    const on=(name,cb)=>{const unsub=game.events.on(name,cb);if(unsub)off.push(unsub);};
    function native(type,options={}){return audio.emitGameplaySound({type,native:true,hearing:null,...options});}
    for(const type of ['click','hover'])on('ui:'+type,()=>native('ui_'+type,{gain:type==='click'?.45:.18,local:true}));
    on('enemy:fire', e => {
      if (e.weapon && audio.weaponBank?.mode === 3)
        audio.emitGameplaySound({type:'shot',source:e.enemy,position:e.pos,weapon:e.weapon,local:false,hearing:null});
    });
    if(game.level?.solo){
      const relays=new Map();
      for(const [event,cue] of [['alert','alert'],['telegraph','telegraph'],['melee','hound_step'],['step','hound_step']])
        on('enemy:'+event,e=>{native(cue,{position:e.pos||e.enemy?.pos,range:18});});
      on('enemy:fire',e=>{
        if(!e.weapon)native(e.type==='hound'?'hound_fire':'gull_fire',{position:e.pos||e.enemy?.pos,range:40});
      });
      on('enemy:killed',e=>native(e.type==='hound'?'hound_die':'gull_die',{position:e.pos||e.enemy?.pos,range:40}));
      on('game:state',({state})=>{
        for(const id of relays.values())audio.stopLoop(id);
        relays.clear();
        if(state==='playing')for(const obj of game.level?.objectives||[]){
          if(obj.done||!obj.pos)continue;
          const id='relay-'+obj.id;relays.set(obj.id,id);
          native('relay_hum',{position:obj.pos,loopId:id,range:10,gain:.09,bus:'world'});
        }
      });
      on('objective:done',e=>{
        audio.stopLoop(relays.get(e.id));relays.delete(e.id);
        const obj=game.level?.objectives?.find(o=>o.id===e.id);
        native('relay_cut',{position:obj?.pos,range:18,gain:.45});
      });
    }
    on('explosion',e=>{if(!game.matchRounds&&!e.equipmentAudio)native('explosion',{position:e.pos,range:600});});
    on('thunder',e=>{if(!game.matchRounds)native('thunder',{gain:.18*(e.intensity??1),bus:'world',local:true});});
    return ()=>{for(const fn of off)fn(); buffers.clear();};
  }
  const footstepBase=new URL('assets/audio/footsteps/',document.baseURI).href;
  const handlingBase=footstepBase && new URL('../handling/',footstepBase);
  const weaponBase=footstepBase && new URL('../proving/',footstepBase);
  const audio=createCPAudioEngine(G,{surfaceAt,audioMaterialAt,footstepBank:{baseURL:footstepBase},handlingBase,weaponBase,world:true,legacyBuffer,bindHost,disabled:!!G.params?.noaudio});
  // Training has no round actors. Sample the native controller after
  // level movement so its ladders and floor contacts use the match cadence.
  const steps=G.level?.harbor
    ? createCPFootsteps(e=>audio.emitGameplaySound({...e,source:G.player,local:true}),surfaceAt,audioMaterialAt)
    : createCPFootsteps(e=>audio.emitGameplaySound({...e,source:G.player,local:true,range:G.provingDrills?.stepRange(e.surface,e.walking)/(e.loudness||1)}),surfaceAt,audioMaterialAt,p=>surfaceAt(p)==="water");
  const operator={team:'player',human:true}, updateAudio=audio.update, resetAudio=audio.resetRound;
  audio.update=dt=>{
    updateAudio(dt);
    const p=G.player;
    if(G.matchRounds||!p||G.game?.state!=='playing')return;
    operator.position=p.pos;operator.alive=p.alive;
    steps.sample(operator,dt,{onGround:p.onGround,ladder:!!G.level?.onLadder,silent:p.walking||p.ducking||p.crouching});
  };
  audio.audioMaterialAt=audioMaterialAt;
  audio.resetRound=()=>{steps.reset();resetAudio();};
  // Positional loops follow the object that triggered them.
  const baseLoop=audio.loop;
  audio.loop=(name,o={})=>baseLoop(name,{native:true,range:25,...o});
  return audio;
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
    if (!actor.human && !ladder && !previous.onGround && previous.downSpeed > 2.5)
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

function itemLabel(id, field = 'display_name', locale = globalThis.window?.CZMapLanguage?.language) {
  const item = CP_WEAPON_DATA.items[id];
  if (!item) return null;
  return ((locale === 'fr' || locale === 'fr-CA') && item.fr_CA?.[field]) || item[field];
}

export { createCPFootsteps, createCPHostAudio, itemLabel };
