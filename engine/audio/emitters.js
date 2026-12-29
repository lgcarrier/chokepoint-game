
/* A map emitter keeps its world position and damage state even while its
 * voice is out of range, suspended, or waiting for an optional local file. */
(() => {
  const songs = {
    opera: {beat:.85, notes:[62,65,69,67,65,62,60,62], sustain:true},
    waltz: {beat:.48, notes:[60,64,67,62,65,69,59,62,67,60,64,67]},
    guitar: {beat:.38, notes:[57,64,69,67,64,60,55,62,67,64,59,62]},
    flamenco: {beat:.27, notes:[64,67,71,72,71,67,65,69,72,71,67,64]}
  };
  function blowingWind(ctx, sand=false){
    // A correlated low roar carries across the stereo field. Dry spindrift
    // and whistling eddies have shorter wavelengths and decorrelate at the ears.
    const rate=12000, length=16*rate, overlap=rate/4;
    const clip=ctx.createBuffer(2,length,rate),tau=Math.PI*2;
    for(let channel=0;channel<2;channel++){
      let common=251,seed=7127+channel*7901;
      let bass=0,body=0,grit=0,last=0,resonator=0,previous=0;
      const samples=new Float32Array(length+overlap);
      for(let i=0;i<samples.length;i++){
        common=(Math.imul(common,1664525)+1013904223)>>>0;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const shared=common/2147483648-1,noise=seed/2147483648-1;
        const t=i/rate,eddy=.5+.5*Math.sin(tau*t/7.1+.82*Math.sin(tau*t/4.2));
        bass+=(shared-bass)*.041;
        body+=(.45*noise+.55*shared-body)*.21;
        grit+=(noise-grit)*.56;
        const frequency=156+52*eddy+11*Math.sin(tau*t/3.9+channel*.7);
        const next=1.981*Math.cos(tau*frequency/rate)*resonator-.9814*previous+.0012*noise;
        previous=resonator;resonator=next;
        samples[i]=sand
          ? 1.4*bass+.87*(body-bass)+(.22+.44*eddy)*(noise-last)+.18*next
          : 1.65*bass+.71*(body-bass)+(.12+.16*eddy)*(grit-last)+(.38+.48*eddy)*next;
        last=grit+.50*(last-grit);
      }
      const out=clip.getChannelData(channel);
      out.set(samples.subarray(0,length));
      for(let i=0;i<overlap;i++){
        const blend=i/overlap;
        out[i]=samples[length+i]*(1-blend)+out[i]*blend;
      }
    }
    return clip;
  }
  // A distant, unintelligible crowd. Each voice excites two short vocal
  // resonances with a jittered pulse. Render once during map audio preload.
  function marketMurmur(ctx) {
    const rate=12000, length=rate*12, clip=ctx.createBuffer(1,length,rate);
    const mix=clip.getChannelData(0);
    let seed=0x50a4;
    const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const pole=hz=>1.91*Math.cos(2*Math.PI*hz/rate);
    for(let voice=0;voice<14;voice++){
      const pitch=97+106*rand();
      let phase=0,low=0,a=0,b=0,c=0,d=0;
      for(let i=0;i<length;){
        const n=Math.floor(rate*(.12+.18*rand()));
        const start=pitch*(.84+.35*rand())/rate, change=(rand()-.57)*.32*start/n;
        const f1=pole(300+rand()*480),f2=pole(970+rand()*810);
        const gain=rand()<.25?0:.012+.014*rand();
        for(let j=0;j<n&&i<length;j++,i++){
          phase+=start+change*j;
          const pulse=phase>=1?1:0;
          phase-=pulse;
          const source=pulse-start+.12*(rand()-.5);
          const x=source+f1*a-.92*b, y=source+f2*c-.92*d;
          b=a;a=x;d=c;c=y;
          low+=(x+.61*y-low)*.44;
          mix[i]+=gain*low*Math.min(1,j/390,(n-j)/760);
        }
      }
    }
    for(let i=0;i<length;i++)mix[i]*=Math.min(1,i/900,(length-i)/900);
    return clip;
  }
  function makeBuffer(ctx, synth) {
    if(synth==='market_murmur')return marketMurmur(ctx);
    if(synth==='alpine_blizzard'||synth==='sand_wind')return blowingWind(ctx,synth==='sand_wind');
    const rate=12000, tau=2*Math.PI, song=songs[synth];
    const duration=song ? song.beat*song.notes.length : synth==='bird' ? .72 : 4;
    const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate);
    const out=buffer.getChannelData(0);
    let low=0, previous=0, seed=321;
    for(let n=0;n<out.length;n++){
      const t=n/rate, end=(out.length-1-n)/rate;
      let value;
      if(song){
        const note=Math.min(song.notes.length-1,Math.floor(t/song.beat));
        const a=t-note*song.beat, f=440*Math.pow(2,(song.notes[note]-69)/12);
        const phase=tau*f*a+(song.sustain?.4*Math.sin(tau*5.4*a):0);
        const tone=Math.sin(phase)+.30*Math.sin(2*phase)+.16*Math.sin(3*phase);
        const envelope=song.sustain ? Math.min(1,a/.09,(song.beat-a)/.14) : Math.min(1,a/.008)*Math.exp(-6*a);
        value=.43*tone*envelope;
      } else {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        low+=(noise-low)*.065;
        switch(synth){
          case 'hum': value=.34*Math.sin(tau*60*t)+.13*Math.sin(tau*120*t+.09*Math.sin(tau*.5*t)); break;
          case 'fan': value=low*(.72+.13*Math.cos(tau*24*t))+.11*Math.sin(tau*144*t)+.04*Math.sin(tau*288*t); break;
          case 'steam': {
            const pressure=.74+.18*Math.sin(tau*t*.5)+.08*Math.sin(tau*t*2.25);
            value=pressure*(.46*(noise-low)+.06*Math.sin(tau*1690*t+.6*low));
            break;
          }
          case 'wood_fire': {
            // Sparse bursts of cracking resin over the roar of the draft.
            previous=noise>.997?.92:previous*.985;
            value=.83*low+previous*(noise-low)*.89;
            break;
          }
          case 'pipe': value=.34*Math.sin(tau*47*t+.38*Math.sin(tau*.5*t))+.14*Math.sin(tau*141*t)+.18*low; break;
          case 'rain': value=.40*noise+.40*low; break;
          case 'crickets': value=.25*Math.sin(tau*3200*t)*Math.max(0,Math.sin(tau*8*t))**4*Math.max(0,Math.sin(tau*.5*t)); break;
          case 'cicadas': {
            // Two overlapping tree stands call at different tymbal rates.
            const rattle=.50+.50*Math.sin(tau*74*t+.8*Math.sin(tau*1.5*t));
            const answer=.5+.5*Math.sin(tau*58*t+.4*Math.sin(tau*2*t));
            const swell=.62+.33*Math.sin(tau*.25*t);
            value=swell*(.24*rattle*Math.sin(tau*3180*t+.66*Math.sin(tau*83*t))+
              .16*answer*Math.sin(tau*3840*t+.53*Math.sin(tau*67*t))+.054*noise);
            break;
          }
          case 'coin_return': {
            // A coin striking the metal return tray and bouncing once.
            const a=t<.087?t:t-.087;
            value=(t<.087?.58:.22)*Math.exp(-37*a)*(Math.sin(tau*1817*a)+.45*Math.sin(tau*2978*a)+.38*noise);
            break;
          }
          case 'drip': { const a=t%1.333; value=.75*Math.exp(-38*a)*Math.sin(tau*(740*a+62*a*a)); break; }
          case 'fountain': {
            // A continuous basin wash with overlapping bright rivulets.
            const ripple=.5+.18*Math.sin(tau*2.75*t)+.12*Math.sin(tau*4.25*t);
            previous+=(low-previous)*.016;
            value=(low-previous)*1.35 + (noise-low)*.24*ripple;
            break;
          }
          case 'bird': value=.52*Math.sin(tau*(1400*t+760*t*t))*Math.max(0,Math.sin(tau*2.8*t))**2; break;
          case 'thunder': previous+=(low-previous)*.045; value=(2.2*previous+.23*low)*Math.exp(-.72*t)*(1+.4*Math.sin(tau*1.3*t)); break;
          case 'sea': value=1.3*low*(.6+.35*Math.sin(tau*t/4)); break;
          case 'flyby': value=(low+.09*Math.sin(tau*(170*t-8*t*t)))*Math.sin(Math.PI*t/duration)**2; break;
          case 'wind': value=1.1*low*(.62+.28*Math.sin(tau*t/4)); break;
          case 'cloth': {
            const gust=.58+.32*Math.sin(tau*t/4);
            const snap=Math.max(0,Math.sin(tau*9*t+1.2*Math.sin(tau*1.5*t)))**8;
            value=gust*(.16*low+.40*(noise-low)*snap); break;
          }
          case 'rope_creak': {
            const pull=Math.max(0,1-((t-1.3)/.9)**2);
            const phase=tau*(95*t+13*t*t)+.9*Math.sin(tau*(6*t+.8*t*t));
            const friction=.6+.4*Math.sin(tau*16*t+.6*Math.sin(tau*3*t));
            value=pull*pull*friction*(.36*Math.sin(phase)+.14*Math.sin(3*phase)+.38*low);
            break;
          }
          case 'ice_groan': {
            const swell=Math.sin(Math.PI*t/duration)**2;
            const bow=tau*(78*t+4*t*t)+.8*Math.sin(tau*.7*t);
            value=swell*(.37*Math.sin(bow)+.16*Math.sin(bow*1.53)+.44*low); break;
          }
          default: return null;
        }
      }
      out[n]=Math.max(-1,Math.min(1,value))*Math.min(1,t/.025,end/.04);
    }
    return buffer;
  }
  function mono(ctx, raw) {
    if(raw.numberOfChannels===1)return raw;
    const clip=ctx.createBuffer(1,raw.length,raw.sampleRate), output=clip.getChannelData(0);
    for(let c=0;c<raw.numberOfChannels;c++){
      const input=raw.getChannelData(c);
      for(let n=0;n<input.length;n++)output[n]+=input[n]/raw.numberOfChannels;
    }
    return clip;
  }
  function mapId() { return window.__CHOKEPOINT_MAP.id; }
  function assetsBase() { return new URL('assets/audio/maps/',document.baseURI); }
  function radioProp(G,s) {
    if(s.nativeBrush||!G.THREE||!G.level?.root)return null;
    const T=G.THREE, group=new T.Group(), geometries=[], materials=[];
    group.name='radio-'+s.id;
    group.position.set(...s.position);
    group.rotation.y=s.yaw||0;
    function part(w,h,d,x,y,z,color){
      const geometry=new T.BoxGeometry(w,h,d),material=new T.MeshStandardMaterial({color,roughness:.82});
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);group.add(mesh);geometries.push(geometry);materials.push(material);
      return mesh;
    }
    part(.63,.38,.27,0,0,0,0x38392f);
    part(.34,.25,.02,-.10,-.01,.14,0x20231f);
    for(let i=0;i<6;i++)part(.32,.011,.015,-.10,-.10+i*.037,.155,0x5a5b4d);
    part(.12,.04,.02,.20,.065,.146,0xbba87e);
    const light=part(.025,.025,.02,.22,-.08,.147,0x9ac971);
    part(.017,.24,.017,-.24,.29,0,0x999a92);
    G.level.root.add(group);
    // Bullet-only bounds give shots a real first-hit target without changing
    // movement, support heights, or pathfinding in narrow interior routes.
    const [x,y,z]=s.position,bounds=[[x-.315,y-.19,z-.14],[x+.315,y+.19,z+.14]];
    const box=G.physics?.addBox?.(...bounds,{surface:'metal',tag:group.name,bulletOnly:true,noNav:true});
    return {bounds, light, dispose(){
      if(box)G.physics.removeBox?.(box);
      group.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    }};
  }
  function createCPDiegeticAudio(G,audio,manifest=globalThis.CP_MAP_AUDIO_MANIFEST) {
    const base=assetsBase(), cache=new Map(), loads=new Map(), states=new Map(), releases=[];
    const controller=new AbortController();
    let level, originalReset, wrappedReset, installedId, disposed=false, ended=false, clock=0, untilCheck=0;
    let missing=0, decoded=0, manifestTask;
    const subscribe=(name,fn)=>{
      const off=G.events?.on(name,fn);
      releases.push(typeof off==='function'?off:()=>G.events?.off?.(name,fn));
    };
    if(!manifest&&base?.protocol!=='file:'&&base){
      manifestTask=fetch(new URL('manifest.json',base),{signal:controller.signal}).then(r=>r.ok?r.json():null)
        .then(data=>{if(!disposed)manifest=data;}).catch(()=>{if(!disposed)missing++;});
    }
    function stop(s) {
      if(s.active)audio.stopLoop(s.loopId);
      s.active=false;
      s.handle=null;
    }
    function silence(){for(const s of states.values())stop(s);untilCheck=0;}
    function install(){
      if(!manifest||!G.level)return;
      const id=mapId(G);
      if(level===G.level&&id===installedId)return;
      clear();
      level=G.level;installedId=id;
      for(const row of level.packageAudio?.emitters ?? [...manifest.maps?.[id]||[], ...level.ambientSources||[]]){
        if(!row.id||row.position?.length!==3||!(row.range>0))continue;
        const s={...row,loopId:'world:'+id+':'+row.id,next:clock+(row.interval||0),broken:false,active:false};
        if(s.breakable){s.prop=radioProp(G,s);s.bounds=s.bounds||s.prop?.bounds;}
        states.set(s.id,s);
      }
      if(typeof level.reset==='function'){
        originalReset=level.reset;
        wrappedReset=function(...args){const result=originalReset.apply(this,args);reset();return result;};
        level.reset=wrappedReset;
      }
    }
    function clear() {
      if(level&&level.reset===wrappedReset)level.reset=originalReset;
      for(const s of states.values()){stop(s);s.prop?.dispose();}
      states.clear();originalReset=wrappedReset=null;
    }
    function localBuffer(s) {
      if(!s.synth||!audio.ctx)return null;
      const key=s.variant||s.synth;
      if(!cache.has(key))cache.set(key,makeBuffer(audio.ctx,key));
      return cache.get(key);
    }
    function load(s) {
      const key=s.clip||s.track;
      if(!key||!audio.ctx||loads.has(key)||controller.signal.aborted)return;
      let data;
      if(s.clip){
        // Community maps supply a short validated Opus loop, never a URL.
        data=Promise.resolve(Uint8Array.from(atob(s.clip),c=>c.charCodeAt(0)).buffer);
      }else{
        if(!base)return;
        const url=new URL(s.track,base);
        if(url.origin!==base.origin || !url.href.startsWith(base.href))return;
        data=fetch(url,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Track unavailable');return r.arrayBuffer();});
      }
      loads.set(key,null);
      return data.then(bytes=>audio.ctx.decodeAudioData(bytes)).then(raw=>{
        if(controller.signal.aborted)return;
        loads.set(key,mono(audio.ctx,raw));decoded++;
        for(const other of states.values())if((other.clip||other.track)===key)stop(other);
        untilCheck=0;
      }).catch(()=>{if(!disposed)missing++;});
    }
    async function preload() {
      if(manifestTask)await manifestTask;
      if(controller.signal.aborted||!audio.ctx)return;
      install();
      // Include distant and triggered sources. Build the local fallback too,
      // so a failed track cannot force a first-use synthesis in combat.
      await Promise.all([...states.values()].map(s=>{
        const pending=load(s);
        localBuffer(s);
        return pending;
      }));
    }
    function near(s) {
      const listener=audio.listenerPosition||G.camera?.position;
      if(!listener)return false;
      const [x,y,z]=s.position;
      return Math.hypot(x-(listener.x??listener[0]),y-(listener.y??listener[1]),z-(listener.z??listener[2]))<s.range;
    }
    function playing(){
      return !disposed&&!ended&&G.game?.state==='playing'&&audio.audible!==false&&audio.ctx?.state==='running'&&
        !['roundEnd','matchEnd'].includes(G.matchRounds?.state?.phase);
    }
    function play(s,loop) {
      load(s);
      const buffer=loads.get(s.clip||s.track)||localBuffer(s);
      if(!buffer)return;
      const [x,y,z]=s.position;
      const result=audio.emitGameplaySound({type:'world_'+(s.synth||'track'),position:{x,y,z},local:s.diffuse,buffer,bus:'world',range:s.range,
        gain:level.ambientGain?.(s.id,s.gain)??s.gain,eqProfile:s.eqProfile,loopId:loop?s.loopId:undefined,hearing:null,occlusionInset:s.nativeBrush?.90:s.breakable?.40:.12});
      if(loop){s.active=!!result;s.handle=result;}
    }
    function trigger({id}={}) {
      const s=states.get(id);
      if(!s?.triggered||!playing()||!near(s)||s.broken||clock<(s.cooldown||0))return;
      play(s,false);s.cooldown=clock+(s.id==='thunder'?43:1);
      if(s.interval)s.next=clock+s.interval;
    }
    function update(dt) {
      if(disposed)return;
      install();
      if(!playing()){silence();return;}
      clock+=dt;untilCheck-=dt;
      if(untilCheck>0)return;
      untilCheck=.10;
      for(const s of states.values()){
        if(s.triggered){
          if(s.interval&&clock>=s.next){s.next=clock+s.interval;trigger({id:s.id});}
        }else if(!s.broken&&near(s)){
          if(!s.active)play(s,true);
          else if(level.ambientGain)s.handle?.setGain?.(level.ambientGain(s.id,s.gain));
        }
        else stop(s);
      }
    }
    function impact(hit,source=hit?.source) {
      if(disposed||ended||G.game?.state!=='playing'||hit?.enemy||!hit?.point)return false;
      const {x,y,z}=hit.point;
      for(const s of states.values()){
        if(!s.breakable||s.broken||!s.bounds)continue;
        const [a,b]=s.bounds,e=.004;
        if(x<a[0]-e||x>b[0]+e||y<a[1]-e||y>b[1]+e||z<a[2]-e||z>b[2]+e)continue;
        s.broken=true;stop(s);s.prop?.light.material.color.setHex(0x322a24);
        audio.emitGameplaySound({type:'radio_break',position:hit.point,source,local:false,hearing:'impact',loudness:.72,range:12});
        G.fx?.sparks?.(hit.point,hit.normal||new G.THREE.Vector3(0,1,0),3);
        return true;
      }
      return false;
    }
    function reset() {
      ended=false;untilCheck=0;
      for(const s of states.values()){
        stop(s);s.broken=false;s.cooldown=0;s.next=clock+(s.interval||0);
        s.prop?.light.material.color.setHex(0x9ac971);
      }
    }
    function endRound(){ended=true;silence();}
    function dispose(){
      if(disposed)return;
      disposed=true;controller.abort();clear();releases.forEach(off=>off());loads.clear();cache.clear();
    }
    subscribe('world:ambient',trigger);
    subscribe('game:state',({state})=>{if(state!=='playing')silence();});
    return {update,reset,endRound,dispose,impact,preload,cancelPreload:()=>controller.abort(),diagnostics(){
      return {map:installedId,brokenRadios:[...states.values()].filter(s=>s.broken).map(s=>s.id),
        active:[...states.values()].filter(s=>s.active).map(s=>s.id),sources:[...states.keys()],decoded,failedLoads:missing};
    }};
  }
  globalThis.createCPDiegeticAudio=createCPDiegeticAudio;
  if(typeof module!=='undefined'&&module.exports)module.exports=createCPDiegeticAudio;
})();

// Adapter for the packaged Chokepoint renderer and its metre-scale collision geometry.

globalThis.CP_MAP_AUDIO_MANIFEST={
  "version": 1,
  "maps": {
    "switchback": [
      {
        "id": "pine-wind",
        "position": [
          10,
          7.2,
          57
        ],
        "synth": "wind",
        "range": 45,
        "gain": 0.085
      },
      {
        "id": "cave-drip",
        "position": [
          85,
          3.2,
          71
        ],
        "synth": "drip",
        "range": 17,
        "gain": 0.12
      },
      {
        "id": "drain-drip",
        "position": [
          83.4,
          5.65,
          43
        ],
        "synth": "drip",
        "range": 12,
        "gain": 0.08
      },
      {
        "id": "furnace-hum",
        "position": [
          55.15,
          5.77,
          19.2
        ],
        "synth": "hum",
        "range": 14,
        "gain": 0.085
      }
    ],
    "marquee": [
      {
        "id": "limo-street-rain",
        "position": [
          8,
          2.8,
          68
        ],
        "synth": "rain",
        "eqProfile": "muffled_wall",
        "range": 29,
        "gain": 0.095
      },
      {
        "id": "dock-rain",
        "position": [
          106,
          3.2,
          24
        ],
        "synth": "rain",
        "eqProfile": "muffled_wall",
        "range": 26,
        "gain": 0.075
      },
      {
        "id": "hemp-rigging",
        "position": [
          80,
          8.5,
          47
        ],
        "synth": "rope_creak",
        "range": 24,
        "gain": 0.15,
        "triggered": true,
        "interval": 17
      }
    ],
    "nightshift": [
      {
        "id": "plaza-wind",
        "position": [
          44,
          2,
          82
        ],
        "synth": "wind",
        "range": 25,
        "gain": 0.085
      },
      {
        "id": "ballast",
        "position": [
          19,
          3.5,
          42
        ],
        "synth": "hum",
        "range": 14,
        "gain": 0.053
      },
      {
        "id": "rack-fans",
        "position": [
          80,
          1.9,
          27
        ],
        "synth": "fan",
        "range": 15,
        "gain": 0.1
      },
      {
        "id": "conference-projector",
        "position": [
          28.5,
          1.31,
          19.5
        ],
        "synth": "hum",
        "range": 9,
        "gain": 0.2,
        "triggered": true
      }
    ],
    "nocturne": [
      {
        "id": "bridge-crickets",
        "position": [
          43,
          0.4,
          86
        ],
        "synth": "crickets",
        "range": 29,
        "gain": 0.075
      },
      {
        "id": "garden-crickets",
        "position": [
          55,
          4.4,
          9
        ],
        "synth": "crickets",
        "range": 23,
        "gain": 0.065
      },
      {
        "id": "market-fountain",
        "position": [
          50,
          1.1,
          56
        ],
        "synth": "fountain",
        "range": 26,
        "gain": 0.17
      },
      {
        "id": "bistro-radio",
        "position": [
          60,
          1.24,
          61
        ],
        "track": "nocturne/bistro-waltz.ogg",
        "synth": "waltz",
        "eqProfile": "am_radio",
        "range": 11,
        "gain": 0.2,
        "breakable": true
      }
    ],
    "isotope": [
      {
        "id": "turbine",
        "position": [
          47,
          1.5,
          40
        ],
        "synth": "hum",
        "range": 18,
        "gain": 0.095
      },
      {
        "id": "yard-wind",
        "position": [
          78,
          3,
          54
        ],
        "synth": "wind",
        "range": 44,
        "gain": 0.08
      },
      {
        "id": "condenser-pipe",
        "position": [
          61,
          -3.5,
          39
        ],
        "synth": "pipe",
        "range": 17,
        "gain": 0.09
      }
    ],
    "chasm": [
      {
        "id": "bridge-wind",
        "position": [
          50,
          5,
          54
        ],
        "synth": "wind",
        "variant": "alpine_blizzard",
        "diffuse": true,
        "range": 180,
        "gain": 0.24
      },
      {
        "id": "cloister-flags",
        "position": [
          39,
          5.8,
          43
        ],
        "synth": "cloth",
        "range": 15,
        "gain": 0.08
      },
      {
        "id": "gorge-ice",
        "position": [
          54,
          -4,
          58
        ],
        "synth": "ice_groan",
        "range": 23,
        "gain": 0.14,
        "triggered": true,
        "interval": 19
      }
    ],
    "dry-dock": [
      {
        "id": "staging-wind",
        "position": [
          50,
          6,
          90
        ],
        "synth": "wind",
        "range": 30,
        "gain": 0.07
      },
      {
        "id": "courtyard-wind",
        "position": [
          20,
          5,
          33
        ],
        "synth": "wind",
        "range": 26,
        "gain": 0.06
      },
      {
        "id": "depot-generator",
        "position": [
          92.4,
          1.2,
          46.5
        ],
        "synth": "hum",
        "range": 16,
        "gain": 0.08
      },
      {
        "id": "tunnel-drip",
        "position": [
          14,
          3.2,
          60
        ],
        "synth": "drip",
        "range": 12,
        "gain": 0.1
      }
    ],
    "whiteout": [],
    "bayou": [],
    "canopy": [],
    "cloister": [],
    "bastion": [],
    "basilique": [],
    "proving-grounds": [],
    "frontenac": [],
    "kowloon": [],
    "rig09": [],
    "tarmac": [],
    "sandstone": [
      {
        "id": "desert-gust",
        "position": [
          50,
          2,
          50
        ],
        "synth": "wind",
        "variant": "sand_wind",
        "diffuse": true,
        "range": 160,
        "gain": 0.08
      }
    ]
  }
};
