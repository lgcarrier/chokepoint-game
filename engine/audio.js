// One audio graph per document. Gameplay perception works even without Web Audio.
(function (root) {
  'use strict';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const xyz = p => Array.isArray(p) ? {x:p[0], y:p[1], z:p[2]} : p;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const valid = p => p && Number.isFinite(p.x+p.y+p.z);
  // Early reflections in seconds and relative amplitude. Keep them on the
  // original voice so the spatial cue and bot stimulus fire just once.
  const reflections = {
    stone_vault: [[.034,.25],[.068,.13]],
    glass_gallery: [[.012,.21],[.026,.15],[.047,.08]],
    parking_garage: [[.036,.31],[.064,.24],[.101,.17],[.148,.10]],
  };

  function menuBuffer(ctx) {
    // A quiet four-bar title phrase. Both channels end on the same zero crossing.
    const rate = 22050, beat = .5, duration = 8;
    const buffer = ctx.createBuffer(2, duration*rate, rate);
    const melody = [62,0,69,65, 0,64,60,0, 58,65,0,62, 60,0,57,0];
    for (let ch=0; ch<2; ch++) {
      const out=buffer.getChannelData(ch);
      for (let i=0; i<out.length; i++) {
        const t=i/rate, step=Math.floor(t/beat), age=t-step*beat;
        const note=melody[step], f=440*2**((note-69)/12);
        const env=Math.min(1,age/.016,(beat-age)/.035)*Math.exp(-age*4);
        const bass=[146.83,130.81,116.54,110][Math.floor(step/4)];
        const padAge=t%2, pad=Math.min(1,padAge/.22,(2-padAge)/.27);
        out[i]=.12*pad*Math.sin(2*Math.PI*bass*t+ch*.18)
          + (note ? .16*env*(Math.sin(2*Math.PI*f*age)+.18*Math.sin(4*Math.PI*f*age+ch*.3)) : 0);
      }
    }
    return buffer;
  }

  function create(G={}, options={}) {
    const Audio = root.AudioContext || root.webkitAudioContext;
    let ctx=null;
    try { if (!options.disabled && Audio) ctx=new Audio({latencyHint:'interactive'}); } catch {}
    let manager=null, paused=false, disposed=false, unlocked=false, blockedFocus=false, cancelled=false;
    const footstepBank=ctx && !options.menuOnly && options.footstepBank?.baseURL
      ? root.createCPFootstepBank?.(ctx,options.footstepBank) : null;
    const warmContacts=ctx && !options.menuOnly && options.footstepBank
      ? root.CPAudioSFX?.warmContacts?.(ctx,options.footstepBank.materials,()=>disposed||cancelled,!!options.preload) : null;
    const handling=ctx && options.handlingBase ? root.createCPHandlingBank?.(ctx,options.handlingBase) : null;
    const impacts=ctx && options.weaponBase ? root.createCPImpactBank(ctx,options.weaponBase) : null;
    const ready=Promise.all([footstepBank?.ready,warmContacts,handling?.ready,impacts?.ready]).then(()=>{});
    const footsteps={sampled:0,fallback:0,last:null};
    const buses={}, nodes=[], voices=new Set(), loops=new Map(), sustained=new Map(), off=[];
    let volume=.8, music=null, score=null, leaving=false, departure=null, leavingTimer=0;
    let phaseEnded=false, seq=0, raycasts=0, occlusionClock=0, ring=null, flashEnd=0;
    const roundEndCues=new Set(['c4_explode','c4_defused','hostage_rescue',
      'reload_magout','reload_magin','reload_bolt','reload_shell']);
    const counts={played:0, heard:0, culled:0, grouped:0}, perType={}, listener={x:0,y:0,z:0};
    const pelletContacts=new WeakMap();
    const filters={}, attenuation={}, directions={forward:[0,0,-1],up:[0,1,0]};
    let focusGain, gameGain, master, compressor, spatialCue;
    function own(node){nodes.push(node);return node;}
    function gain(to, v=1){const g=own(ctx.createGain());g.gain.value=v;g.connect(to);return g;}
    if(ctx){
      master=gain(ctx.destination,volume);
      compressor=own(ctx.createDynamicsCompressor());compressor.threshold.value=-12;
      compressor.ratio.value=6;compressor.attack.value=.003;compressor.release.value=.14;compressor.connect(master);
      focusGain=gain(compressor);
      // Menu feedback follows focus and master volume even when play is paused.
      buses.uiGain=gain(focusGain);
      gameGain=gain(focusGain);
      for(const key of ['sfx','world','voice','menu']){
        let out=gameGain;
        if(key==='sfx'||key==='world'){
          attenuation[key]=gain(out);
          const f=own(ctx.createBiquadFilter());f.type='lowpass';f.frequency.value=20000;f.Q.value=.6;
          f.connect(attenuation[key]);filters[key]=f;out=f;
        }
        buses[key+'Gain']=gain(out);
      }
      buses.masterGain=master;
    }
    const subscribe=(name,fn)=>{const unsub=G.events?.on(name,fn);if(typeof unsub==='function')off.push(unsub);};
    function listen(target,event,fn,options){target?.addEventListener?.(event,fn,options);off.push(()=>target?.removeEventListener?.(event,fn,options));}
    const isTitle=()=>!options.noMenu && (options.menuOnly || (!G.game || G.game.state==='title') && !G.params?.inspect && !G.params?.lab && !G.params?.shot && !G.params?.bench);
    function stopMenu(){
      if(!music)return;
      const m=music;music=null;m.source.onended=null;
      try{m.source.stop();}catch{}m.source.disconnect();m.gain.disconnect();
    }
    function startMenu(){
      if(!unlocked||disposed||leaving||blockedFocus||paused||music||ctx?.state!=='running'||!isTitle())return;
      score ||= menuBuffer(ctx);
      const source=ctx.createBufferSource(), g=ctx.createGain();
      source.buffer=score;source.loop=true;source.connect(g);g.connect(buses.menuGain);
      const now=ctx.currentTime;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.5,now+.18);
      music={source,gain:g};source.start();
    }
    function finishDeparture(){
      clearTimeout(leavingTimer);stopMenu();const action=departure;departure=null;if(!disposed)action?.();
    }
    function leaveMenu(action){
      if(disposed||departure)return;
      leaving=true;
      if(!music||ctx.state!=='running'){stopMenu();action?.();return;}
      departure=action||(()=>{});const now=ctx.currentTime, g=music.gain.gain;
      g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+.45);
      music.source.onended=finishDeparture;music.source.stop(now+.45);
      // Suspended contexts don't deliver ended until resumed.
      leavingTimer=setTimeout(finishDeparture,460);
    }
    function resume(){
      if(!ctx||disposed||root.document?.hidden)return;
      unlocked=true;blockedFocus=false;
      focusGain.gain.setTargetAtTime(1,ctx.currentTime,.012);
      if(ctx.state!=='running')ctx.resume().then(startMenu).catch(()=>{});else startMenu();
    }
    function setPaused(value){
      paused=!!value;if(!ctx)return;
      gameGain.gain.setTargetAtTime(paused?0:1,ctx.currentTime,.014);
      if(paused){stopMenu();api.weaponBank?.cancelActions();clearVoices();}
    }
    function focus(lost){
      blockedFocus=lost;
      if(!ctx)return;
      focusGain.gain.setTargetAtTime(lost?0:1,ctx.currentTime,.012);
      if(lost){api.weaponBank?.cancelActions();stopMenu();if(departure)finishDeparture();}
      else if(unlocked)resume();
    }
    function updateListener(){
      const camera=G.camera;
      if(!camera?.matrixWorld)return;
      camera.updateWorldMatrix?.(true,false);
      const m=camera.matrixWorld.elements;
      if(!Number.isFinite(m[12]+m[13]+m[14]))return;
      Object.assign(listener,{x:m[12],y:m[13],z:m[14]});
      directions.forward=[-m[8],-m[9],-m[10]];directions.up=[m[4],m[5],m[6]];
      const l=ctx?.listener;if(!l)return;
      if(l.positionX){
        for(const [i,k] of ['X','Y','Z'].entries()){
          l['position'+k].value=m[12+i];l['forward'+k].value=-m[8+i];l['up'+k].value=m[4+i];
        }
      }else{l.setPosition(listener.x,listener.y,listener.z);l.setOrientation(...directions.forward,...directions.up);}
    }
    function blocked(p,inset){
      const dist=distance(listener,p);
      if(dist<=inset)return false;
      if(G.audioLineOfSight){raycasts++;return !G.audioLineOfSight(listener,p);}
      if(!G.physics?.raycast||!G.THREE)return false;
      const eye=new G.THREE.Vector3(listener.x,listener.y,listener.z);
      const dir=new G.THREE.Vector3(p.x,p.y,p.z).sub(eye).multiplyScalar(1/dist);
      raycasts++;return !!G.physics.raycast(eye,dir,Math.max(0,dist-inset));
    }
    function setSpatial(v, instant=false){
      const p=v.position;if(!v.pan||!valid(p))return;
      if(v.pan.positionX){v.pan.positionX.value=p.x;v.pan.positionY.value=p.y;v.pan.positionZ.value=p.z;}
      else v.pan.setPosition(p.x,p.y,p.z);
      const inRange=distance(listener,p)<v.range;
      v.blocked=inRange&&blocked(p,v.inset);
      const amount=inRange?v.gain*(v.blocked?.55:1):0, cutoff=v.blocked?900:20000;
      if(instant){v.volume.gain.value=amount;v.filter.frequency.value=cutoff;}
      else{v.volume.gain.setTargetAtTime(amount,ctx.currentTime,.025);v.filter.frequency.setTargetAtTime(cutoff,ctx.currentTime,.025);}
    }
    function release(v,stop=true){
      if(!voices.delete(v))return;
      if(v.id && loops.get(v.id)===v)loops.delete(v.id);
      v.releaseReport?.();v.source.onended=null;if(stop){try{v.source.stop();}catch{}}
      for(const n of v.nodes)n.disconnect();
    }
    function stopLoop(id){sustained.delete(id);const v=loops.get(id);if(v)release(v);}
    // Smoke and moving legacy emitters persist in simulation when out of earshot.
    // Recreate their mono source on approach or after a pause.
    function rememberLoop(e){
      const id=e.loopId;const known=sustained.get(id);if(known)return known.handle;
      const descriptor={...e,position:valid(xyz(e.position))?{...xyz(e.position)}:null,hearing:null};
      const handle={stop:()=>stopLoop(id),
        setPos(p){if(valid(xyz(p)))descriptor.position={...xyz(p)};loops.get(id)?.handle.setPos(p);},
        setGain(g){descriptor.gain=g;loops.get(id)?.handle.setGain(g);},
        setPitch(v){descriptor.pitch=v;loops.get(id)?.handle.setPitch(v);}};
      sustained.set(id,{event:descriptor,handle});emit(descriptor,true);return handle;
    }
    function clearVoices(){for(const v of voices)release(v);clearFlash();}
    function eqChain(name, list, tail){
      function filter(type,hz){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=.7;tail.connect(f);list.push(f);tail=f;}
      if(name==='am_radio'||name==='pa_ceiling'){
        filter('highpass',name==='am_radio'?350:400);filter('lowpass',name==='am_radio'?3200:3500);
        if(name==='am_radio'){const sh=ctx.createWaveShaper();sh.curve=Float32Array.from({length:129},(_,i)=>Math.tanh((i/64-1)*1.4));tail.connect(sh);list.push(sh);tail=sh;}
      }else if(name==='muffled_wall')filter('lowpass',750);
      else if(Object.hasOwn(reflections,name)){
        const mix=ctx.createGain();
        tail.connect(mix);
        for(const [seconds,level] of reflections[name]){
          const delay=ctx.createDelay(.16), reflection=ctx.createGain();
          delay.delayTime.value=seconds;reflection.gain.value=level;
          tail.connect(delay);delay.connect(reflection);reflection.connect(mix);
          list.push(delay,reflection);
        }
        list.push(mix);tail=mix;
      }
      return tail;
    }
    const monoBuffers=new WeakMap();
    function mono(buffer){
      if(buffer.numberOfChannels===1)return buffer;
      let b=monoBuffers.get(buffer);if(b)return b;
      b=ctx.createBuffer(1,buffer.length,buffer.sampleRate);
      const out=b.getChannelData(0);
      for(let c=0;c<buffer.numberOfChannels;c++){const data=buffer.getChannelData(c);for(let i=0;i<data.length;i++)out[i]+=data[i]/buffer.numberOfChannels;}
      monoBuffers.set(buffer,b);return b;
    }
    // Each discharge supplies its own short-lived object. Keep one spatial
    // anchor per nearby cluster, so a chain of hits cannot span the whole wall.
    function repeatsContact(event,p){
      const group=event.impactGroup;
      let anchors=pelletContacts.get(group);
      if(!anchors)pelletContacts.set(group,anchors=[]);
      const material=event.type==='impact'?root.CPAudioSFX.surface(event.surface):event.type;
      if(anchors.some(a=>a.material===material && a.source===event.source && a.target===event.target &&
          distance(a,p)<=.65))return true;
      anchors.push({x:p.x,y:p.y,z:p.z,material,source:event.source,target:event.target});
      return false;
    }
    function emit(event,realizing=false){
      const ui=event?.bus==='ui';
      if(disposed||!event?.type || phaseEnded && !ui && !roundEndCues.has(event.type))return null;
      const profile=root.CPAudioSFX?.profile(event)||{};
      const source=event.source, p=xyz(event.position||source?.position||source?.pos);
      const local=event.local??(source?.human===true||source===G.player&&!!source);
      const strength=event.loudness??1, range=(event.range??profile.range??16)*strength;
      const rounds=G.matchRounds;
      if(strength<=0||range<=0)return null;
      // Snapshot cameras can have hidden players with no position. Frimas
      // already handles bot hearing on the host. Keep mixing the audible cue.
      const ai=rounds?.snapshotCues ? null : rounds?.ai;
      if(ai && root.CPAudioSFX.observeGameplaySound(ai,rounds.state.phase,event,p,profile))
        counts.heard++;
      if(event.loopId&&!realizing&&!event.loopId.startsWith('world:'))return rememberLoop(event);
      // A running context can play a hover before the first click. Never queue
      // those hovers behind browser autoplay restrictions.
      if(blockedFocus || event.gain===0 || !ui && (paused || !unlocked))return null;
      if(ctx?.state!=='running' && !(ui && event.type==='ui_click' && unlocked && ctx?.state==='suspended'))return null;
      const id=event.loopId;
      if(id&&loops.has(id))return loops.get(id).handle;
      const spatial=!local&&valid(p);
      if(spatial && distance(listener,p)>=range){counts.culled++;return null;}
      const original=api.weaponBank?.enabled===false;
      if(!original && event.impactGroup && valid(p) && repeatsContact(event,p)){
        counts.grouped++;
        return null;
      }
      const variant=(++seq)%3;
      const sfx=root.CPAudioSFX;
      const overrideBuffer=event.buffer||(!event.native && api.weaponBank?.pick?.(event,local))||
        options.legacyBuffer?.(event,variant,ctx);
      const action=!original && !overrideBuffer && handling?.pick(event);
      const step=event.type==='step';
      const material=step?(sfx?.footstepSurface?.(event.audioMaterial,null)
        ?? sfx?.surface(event.surface) ?? 'concrete'):null;
      const side=event.side==='left'||event.side===0?'left':'right';
      const take=step&&!overrideBuffer?footstepBank?.pick(source?.id??event.sourceId??source??(local?'local':'world'),material,side):null;
      const legacyStep=step && !take && footstepBank?.expects(material);
      const syntheticEvent=legacyStep?{...event,audioMaterial:undefined}:
        original && event.type==='reload_bolt'?{...event,empty:undefined}:event;
      const contactVariant=warmContacts && (step || event.type==='land' || event.type==='fall')?0:variant;
      let buf=overrideBuffer||action?.buffer||take?.buffer||sfx?.buffer(ctx,syntheticEvent,contactVariant);
      if(!buf)return null;
      // Use the original contact and its exact variation, including for comparison.
      if(impacts && spatial && event.type==='impact' && api.weaponBank?.mode===3 && !overrideBuffer)
        buf=impacts.layer(event,buf);
      if(voices.size>=72){
        const oldest=Array.from(voices).find(v=>!v.id);if(!oldest)return null;release(oldest);
      }
      let playbackGain=event.gain??profile.gain??.55;
      if(take)playbackGain*=footstepBank.gainFor(material);
      if(step && local)playbackGain*=.630957;
      if((event.type==='land'||event.type==='fall') && Number.isFinite(event.landingSpeed))
        playbackGain*=clamp(.32+.052*Math.abs(event.landingSpeed),.45,1.4);
      const src=ctx.createBufferSource(), vol=ctx.createGain(), list=[src,vol];
      const v={id,type:event.type,source:src,nodes:list,position:spatial?{...p}:null,range,
        inset:event.occlusionInset??.12,gain:playbackGain,volume:vol,blocked:false};
      if(spatial)buf=mono(buf);
      if(step && event.eqProfile && G.level?.footstepResponse)
        buf=G.level.footstepResponse(ctx,buf,event.eqProfile);
      src.buffer=buf;src.loop=!!id;src.playbackRate.value=event.pitch??action?.pitch??1;
      let tail=eqChain(event.eqProfile,list,src);
      if(spatial){
        v.filter=ctx.createBiquadFilter();v.filter.type='lowpass';v.filter.Q.value=.65;
        v.pan=ctx.createPanner();v.pan.panningModel='HRTF';v.pan.distanceModel=profile.propagate?'inverse':'linear';
        v.pan.refDistance=Math.min(profile.propagate?5:1,range*.15);v.pan.maxDistance=range;v.pan.rolloffFactor=1;
        tail.connect(v.filter);v.filter.connect(v.pan);tail=v.pan;list.push(v.filter,v.pan);setSpatial(v,true);
      }else vol.gain.value=v.gain;
      tail.connect(vol);vol.connect(buses[(event.bus||profile.bus||'sfx')+'Gain']||buses.sfxGain);
      v.handle={stop:()=>release(v),setPos(pos){if(valid(xyz(pos))&&v.pan)v.position={...xyz(pos)};},
        setPitch(pitch){src.playbackRate.value=clamp(pitch,.2,4);},
        setGain(g){
          v.gain=g;
          const audible=!v.pan||distance(listener,v.position)<v.range;
          vol.gain.setTargetAtTime(audible?g*(v.blocked?.55:1):0,ctx.currentTime,.025);
        }};
      voices.add(v);if(id)loops.set(id,v);src.onended=()=>release(v,false);
      const blast=profile.propagate||event.type==='explosion';
      const delay=(event.delay??0)+(spatial&&blast?distance(listener,p)/343:0);
      const start=ctx.currentTime+delay;
      src.start(start);
      // Report only spatial one-shots the audio graph accepted for this listener.
      const hearing = event.hearing === undefined ? profile.hearing : event.hearing;
      if(spatialCue && spatial && !id && hearing && volume>0 && playbackGain>0)
        spatialCue(hearing,p,v.blocked,start);
      if(step){
        const mode=overrideBuffer?'override':take?'sampled':'fallback';
        if(mode!=='override')footsteps[mode]++;
        footsteps.last={material,side,mode,take:take?.path??(overrideBuffer?null:contactVariant),local,gain:playbackGain};
        if(mode==='fallback')footsteps.last.syntheticMaterial=sfx?.footstepSurface?.(syntheticEvent.audioMaterial,null)
          ?? sfx?.surface(syntheticEvent.surface) ?? material;
      }
      if(event.type==='shot'&&local)v.releaseReport=G.cpAudio?.trackGameplayShot?.(event,ctx,buf,variant);
      counts.played++;perType[event.type]=(perType[event.type]||0)+1;
      return v.handle;
    }
    function clearFlash(){
      if(ring){ring.osc.onended=null;try{ring.osc.stop();}catch{}ring.osc.disconnect();ring.g.disconnect();ring=null;}
      flashEnd=0;if(!ctx)return;
      for(const key of ['sfx','world']){
        const now=ctx.currentTime;for(const [param,end] of [[filters[key].frequency,20000],[attenuation[key].gain,1]]){
          param.cancelScheduledValues(now);param.setValueAtTime(end,now);
        }
      }
    }
    function flash({hold=0,fade=0,alpha=1}={}){
      if(!ctx||ctx.state!=='running'||phaseEnded||paused||blockedFocus||alpha<=0||hold+fade<=0)return;
      const now=ctx.currentTime,end=Math.max(now+.08,now+hold+fade,flashEnd);
      clearFlash();flashEnd=end;
      const full=Math.min(end-.02,now+Math.max(.035,hold));
      for(const key of ['world','sfx']){
        const f=filters[key].frequency,g=attenuation[key].gain;
        const hz=20000*(300/20000)**alpha, level=1-.86*alpha;
        for(const [param,target,rest] of [[f,hz,20000],[g,level,1]]){
          param.exponentialRampToValueAtTime(target,now+.025);param.setValueAtTime(target,full);param.exponentialRampToValueAtTime(rest,end);
        }
      }
      const osc=ctx.createOscillator(),g=ctx.createGain();osc.frequency.value=4000;g.gain.setValueAtTime(.0001,now);
      g.gain.exponentialRampToValueAtTime(Math.max(.0002,.045*alpha),now+.018);g.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(g);g.connect(gameGain);ring={osc,g};
      osc.onended=()=>{
        osc.disconnect();g.disconnect();
        // A silent category may stop processing before a scheduled ramp ends.
        // Restore its AudioParams explicitly before its next sound is pulled.
        if(ring?.osc===osc){ring=null;clearFlash();}
      };
      osc.start();osc.stop(end);
    }
    function resetRound(){sustained.clear();clearVoices();footstepBank?.reset();handling?.reset();impacts?.reset();api.weaponBank?.reset();phaseEnded=false;manager?.reset();}
    function endRound(){sustained.clear();api.weaponBank?.cancelActions();clearVoices();phaseEnded=true;manager?.endRound?.();}
    function update(dt){
      if(disposed)return;updateListener();
      api.weaponBank?.update(dt);
      if(!isTitle()&&music&&!departure)stopMenu();
      if(isTitle())startMenu();
      if(G.game?.state==='playing' && options.world && !manager && root.createCPDiegeticAudio)manager=root.createCPDiegeticAudio(G,api);
      if(manager)manager.update(dt);
      occlusionClock+=dt;
      if(occlusionClock>=.16){
        occlusionClock=0;
        if(api.audible)for(const [id,{event}] of sustained){
          const voice=loops.get(id);
          if(!voice)emit(event,true);
          else if(voice.gain<=0 || voice.pan && distance(listener,voice.position)>=voice.range)release(voice);
        }
        for(const v of voices)if(v.id&&v.pan)setSpatial(v);
      }
    }
    function diagnostics(){
      const world=manager?.diagnostics()||{};
      return {music:music?'menu':'silent',menuSources:music?1:0,listenerPosition:{...listener},listenerForward:[...directions.forward],listenerUp:[...directions.up],
        active3DSources:Array.from(voices).filter(v=>v.pan).map(v=>({type:v.type,position:{...v.position},range:v.range,blocked:v.blocked,cutoff:v.filter.frequency.value})),
        activeSources:voices.size,loops:loops.size,occlusionRaycasts:raycasts,flashRemaining:Math.max(0,flashEnd-(ctx?.currentTime||0)),
        tinnitus:!!ring,perType:{...perType},...counts,diegetic:world,brokenRadios:world.brokenRadios||[],state:ctx?.state||'unavailable',disposed,
        handling:handling?.diagnostics(),weapons:api.weaponBank?.diagnostics?.(),impacts:impacts?.diagnostics(),
        footsteps:{...footstepBank?.diagnostics(),...footsteps,last:footsteps.last&&{...footsteps.last}}};
    }
    function dispose(){
      if(disposed)return;disposed=true;clearTimeout(leavingTimer);departure=null;stopMenu();
      spatialCue=null;
      G.matchRounds?.radio?.dispose?.();manager?.dispose();footstepBank?.dispose();handling?.dispose();impacts?.dispose();api.weaponBank?.dispose?.();sustained.clear();clearVoices();
      for(const cb of off.splice(0))cb();
      for(const n of nodes)n.disconnect();
      if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
    }
    let legacyId=0;
    const api={ctx,buses,get audible(){return unlocked&&!paused&&!blockedFocus&&ctx?.state==='running';},radioOutput:buses.voiceGain,listenerPosition:listener,emitGameplaySound:emit,stopLoop,flash,
      update,resetRound,endRound,leaveMenu,resume,setPaused,dispose,diagnostics,ready,impactBank:impacts,
      onSpatialCue(listener){spatialCue=listener;return ()=>{if(spatialCue===listener)spatialCue=null;};},
      hitWorldEmitter(hit,source){return manager?.impact(hit,source)===true;},
      setVolume(v){if(Number.isFinite(+v)){volume=clamp(+v,0,1);if(master)master.gain.value=volume;}},
      setInterior(){},setIntensity(){},get intensity(){return 0;},get interior(){return 0;},
      debug(){const d=diagnostics();return {...d,voices:d.activeSources,music:!!music,gameState:G.game?.state,queued:0,tracked:0};},
      play(type,o={}){return emit({type,position:o.pos,...o,hearing:null});},
      loop(type,o={}){return emit({type,position:o.pos,loopId:'native-'+(++legacyId),bus:'world',...o,hearing:null})||{stop(){},setGain(){},setPos(){},setPitch(){}};},
      surfaceAt:options.surfaceAt||(()=> 'concrete'),
      audioMaterialAt:options.audioMaterialAt||options.surfaceAt
    };
    if(ctx && options.weaponBase){
      api.weaponBank=root.createCPWeaponBank(G,api,options.weaponBase);
      api.ready=Promise.all([ready,api.weaponBank.ready]).then(()=>{});
    }
    if(ctx && options.preload){
      if(options.world)manager=root.createCPDiegeticAudio?.(G,api);
      api.ready=options.preload(Promise.all([api.ready,manager?.preload()]),()=>{
        cancelled=true;
        for(const bank of [footstepBank,handling,impacts,api.weaponBank,manager])bank?.cancelPreload();
      });
    }
    if(options.bind!==false){const unbind=root.CPAudioSFX?.bind?.(G,api);if(unbind)off.push(unbind);}
    if(options.bindHost){const unsub=options.bindHost(G,api);if(unsub)off.push(unsub);}
    subscribe('game:state',e=>{setPaused(e.state==='paused');if(e.state==='title')leaving=false;else if(e.state!=='playing')stopMenu();});
    for(const name of ['pointerdown','keydown','touchend'])listen(root,name,resume,{capture:true,passive:true});
    listen(root,'blur',()=>focus(true));listen(root,'focus',()=>focus(false));
    listen(root.document,'visibilitychange',()=>focus(!!root.document.hidden));
    listen(root,'pagehide',e=>{if(!e.persisted)dispose();else focus(true);});listen(root,'pageshow',e=>{if(e.persisted){leaving=false;focus(false);}});
    return api;
  }
  root.createCPAudioEngine=create;
})(globalThis);
