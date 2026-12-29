import test from 'node:test';
import assert from 'node:assert/strict';
import '../engine/audio.js';
import '../engine/audio/sound.js';
import { createRoundHearing } from '../engine/simulation/hearing.js';

const shooter = {id:'OPS-1', team:'OPS', position:{x:2,y:0,z:4}};
const shot = {type:'shot', player:shooter.id, weapon:'kestrel_m4', origin:shooter.position};

test('Snapshot cameras play positional shots and footsteps without touching offline bots', t => {
  const started = [], cues = [], handlers = new Map();
  const node = () => ({connect(){},disconnect(){}});
  const param = () => ({setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){}});
  globalThis.AudioContext = class {
    state = 'running';
    currentTime = 0;
    createGain(){return {...node(),gain:param()};}
    createDynamicsCompressor(){return {...node(),threshold:{},ratio:{},attack:{},release:{}};}
    createBiquadFilter(){return {...node(),frequency:param(),Q:{}};}
    createPanner(){return {...node(),positionX:{},positionY:{},positionZ:{}};}
    createBufferSource(){
      return {...node(),playbackRate:{},start(){started.push(this.buffer.type);},stop(){}};
    }
    async close(){}
  };
  t.after(()=>{delete globalThis.AudioContext;});
  const rounds = {
    state:{phase:'live',players:[shooter,{id:'MRC-0',hidden:true,position:null}]},
    get ai(){assert.fail('A partial roster cannot run a local bot simulation');},
  };
  const events = {on(name,handler){handlers.set(name,handler);}};
  const audio = createCPAudioEngine({matchRounds:rounds,events},{
    noMenu:true, legacyBuffer:({type})=>({type,numberOfChannels:1}),
  });
  t.after(()=>audio.dispose());
  // The camera takes ownership after the mixer has already been created.
  rounds.snapshotCues = () => {};
  audio.resume();
  audio.onSpatialCue((type,p)=>cues.push([type,p]));
  handlers.get('match:botShot')(shot);
  rounds.state.phase = 'planted';
  audio.emitGameplaySound({type:'step',source:shooter});
  assert.deepEqual(started,['shot','step']);
  assert.deepEqual(cues,[['shot',shooter.position],['step',shooter.position]]);
  assert.equal(audio.diagnostics().heard,0);
});

test('Solo and authoritative multiplayer bots still hear shots without an audio device', t => {
  const heard = [];
  const ai = {observeSound:event=>heard.push(event)};
  const state = {phase:'live'};
  const audio = createCPAudioEngine({matchRounds:{ai,state}},{disabled:true});
  t.after(()=>audio.dispose());
  audio.emitGameplaySound({...shot,source:shooter});
  assert.equal(audio.diagnostics().heard,1);
  const authority = createRoundHearing({
    match:{state,getPlayer:()=>shooter},map:{},getAI:()=>ai,
  });
  authority.onEvent(shot);
  assert.equal(heard.length,2);
  assert.deepEqual(heard[1],heard[0]);
  assert.equal(heard[0].type,'shot');
  assert.equal(heard[0].sourceId,shooter.id);
});
