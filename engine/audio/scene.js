import { createCPFootsteps } from '../simulation/sounds.js';
import { Go, r_ } from '../synthesis.js';
import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { boundedAudioPreload } from './packs.js';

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
    for(const type of ['click','hover'])on('ui:'+type,()=>native('ui_'+type,{gain:type==='click'?.45:.18,local:true,bus:'ui'}));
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
  const audio=createCPAudioEngine(G,{surfaceAt,audioMaterialAt,footstepBank:{baseURL:footstepBase},handlingBase,weaponBase,
    world:true,legacyBuffer,bindHost,disabled:!!G.params?.noaudio,preload:boundedAudioPreload});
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

function itemLabel(id, field = 'display_name', locale = globalThis.window?.CZMapLanguage?.language) {
  const item = CP_WEAPON_DATA.items[id];
  if (!item) return null;
  return ((locale === 'fr' || locale === 'fr-CA') && item.fr_CA?.[field]) || item[field];
}

export { createCPFootsteps, createCPHostAudio, itemLabel };
