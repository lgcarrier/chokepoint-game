import { CP_WEAPON_DATA } from '../combat/arsenal.js';
import { createGameplayClearance } from '../simulation/clearance.js';

globalThis.CPBotObservations = (() => {
  'use strict';
  const fields = Object.freeze([
    'velForward','velRight','velUp','isGrounded','isCrouching','hpRatio','ammoRatio','recoilPitch',
    'ads','reloading','canFire','isPistol','isRifle','isSniper',
    'navSin','navCos','navDist','navDeltaY',
    'clearance0','clearance1','clearance2','clearance3','clearance4',
    'clearance5','clearance6','clearance7','clearance8',
    'hasTarget','targetDeltaYaw','targetDeltaPitch','targetDist','targetVelRight','targetVelForward',
    'timeSinceLastSeen','dangerSin','dangerCos'
  ]);
  const scales = Object.freeze({
    horizontalMps:8, verticalMps:12, hp:100, recoilDegrees:16, navMetres:25, riseMetres:8,
    clearanceMetres:8, yawRadians:Math.PI, pitchRadians:Math.PI/2, targetMetres:50,
    memorySeconds:4, soundSeconds:.75
  });
  const finite = Number.isFinite;
  const radians = Math.PI/180;
  const sector = Math.PI/8;
  const firstRay = 18, lastRay = 26;

  function createState() {
    return {
      row:{values:new Float32Array(fields.length), mask:new Uint8Array(fields.length)},
      time:-Infinity, lastSeen:-Infinity, slot:null, part:null, sampleTime:-Infinity, x:0, z:0
    };
  }
  function put(row, index, value, divisor=1) {
    if (typeof value==='boolean') value=Number(value);
    if (!finite(value)) return;
    row.values[index]=Math.max(-1,Math.min(1,value/divisor)) || 0;
    row.mask[index]=1;
  }
  function inventory(row, self) {
    // The browser bundles the generated data as a lexical constant. Node can
    // inject the same table on globalThis before encoding the first example.
    const guns=typeof CP_WEAPON_DATA==='undefined' ? undefined : CP_WEAPON_DATA.guns;
    const gun=guns && Object.hasOwn(guns,self.weapon) && guns[self.weapon];
    if (!gun) return;
    if (gun.magSize>0 && self.ammo>=0) put(row,6,self.ammo,gun.magSize);
    const category=gun.category;
    if (category!=='Pistol' && category!=='Rifle' && category!=='Sniper') return;
    put(row,11,category==='Pistol');
    put(row,12,category==='Rifle');
    put(row,13,category==='Sniper');
  }
  function primaryContact(senses) {
    if (senses.blind || !Array.isArray(senses.visible)) return null;
    // Closest angular error, then distance. Never infer a VIP's team from
    // their slot. Only an explicitly hostile VIP can enter this selection.
    let best=null, error=Infinity;
    for (let i=0; i<senses.visible.length; i++) {
      const c=senses.visible[i];
      if (!(c?.kind==='enemy' || (c?.kind==='vip' && c.hostile===true)) ||
          !finite(c.yaw) || !finite(c.pitch) || !finite(c.distance) || c.distance<=0) continue;
      const d=c.yaw*c.yaw+c.pitch*c.pitch;
      if (d<error || (d===error && c.distance<best.distance)) { best=c; error=d; }
    }
    return best;
  }
  function contactFeatures(self, senses, state, time, sin, cos) {
    const row=state.row, target=primaryContact(senses);
    if (Array.isArray(senses.visible)) put(row,27,!!target);
    if (!target) {
      state.slot=null;
      let age=time-state.lastSeen;
      // A prior visual contact can provide an age, never a hidden bearing.
      const memory=senses.memory;
      if (Array.isArray(memory)) for (let i=0; i<memory.length; i++) {
        const elapsed=memory[i]?.age;
        if (finite(elapsed) && elapsed>=0) age=Math.min(age,elapsed);
      }
      if (age>=0 && age<=scales.memorySeconds) put(row,33,age,scales.memorySeconds);
      return;
    }
    put(row,28,target.yaw,scales.yawRadians);
    put(row,29,target.pitch,scales.pitchRadians);
    put(row,30,target.distance,scales.targetMetres);
    const age=target.age ?? 0;
    if (!finite(age) || age<0) { state.slot=null; return; }
    put(row,33,age,scales.memorySeconds);
    state.lastSeen=time-age;

    // Reconstruct the observed surface point from the observer's own pose
    // and relative angles. Compensate for observer translation and rotation
    // before differentiation. Camera bob and quantization remain approximate.
    if (target.slot==null || !finite(self.pos?.[0]) || !finite(self.pos?.[2]) ||
        !finite(self.yaw) || !finite(self.pitch)) { state.slot=null; return; }
    const yaw=self.yaw + (self.recoil?.[1] ?? 0)*radians + target.yaw;
    const pitch=self.pitch - (self.recoil?.[0] ?? 0)*radians + target.pitch;
    const horizontal=target.distance*Math.cos(pitch);
    const x=self.pos[0]-Math.sin(yaw)*horizontal, z=self.pos[2]-Math.cos(yaw)*horizontal;
    const dt=state.lastSeen-state.sampleTime;
    if (target.slot===state.slot && target.part===state.part && dt>0 && dt<=.125) {
      const vx=(x-state.x)/dt, vz=(z-state.z)/dt;
      put(row,31,cos*vx-sin*vz,scales.horizontalMps);
      put(row,32,-sin*vx-cos*vz,scales.horizontalMps);
    }
    state.slot=target.slot;
    state.part=target.part;
    state.sampleTime=state.lastSeen;
    state.x=x;
    state.z=z;
  }
  function heardFeatures(row, heard) {
    if (!Array.isArray(heard)) return;
    // Recorder cues are anonymous. Use only the most recent audible bearing,
    // quantized to a 22.5 degree sector with the recorder's 750 ms lifetime.
    let newest=scales.soundSeconds;
    for (let i=0; i<heard.length; i++) {
      const cue=heard[i];
      if (!finite(cue?.yaw) || !finite(cue.age) || cue.age<0 || cue.age>=newest) continue;
      newest=cue.age;
      const magnitude=1-newest/scales.soundSeconds, yaw=Math.round(cue.yaw/sector)*sector;
      put(row,34,Math.sin(yaw)*magnitude);
      put(row,35,Math.cos(yaw)*magnitude);
    }
  }
  function encode(obs, state=createState(), time=obs.clock) {
    const {self,nav,senses}=obs, row=state.row;
    row.values.fill(0);
    row.mask.fill(0);
    if (!(time>state.time)) { state.slot=null; state.lastSeen=-Infinity; }
    state.time=time;
    // Native yaw is zero along -Z and increases left. +X is right at zero yaw.
    const sin=Math.sin(self.yaw), cos=Math.cos(self.yaw);
    const vx=self.vel?.[0], vz=self.vel?.[2];
    if (finite(vx) && finite(vz)) {
      put(row,0,-sin*vx-cos*vz,scales.horizontalMps);
      put(row,1,cos*vx-sin*vz,scales.horizontalMps);
    }
    put(row,2,self.vel?.[1],scales.verticalMps);
    put(row,3,self.grounded);
    put(row,4,self.crouched);
    put(row,5,self.health,scales.hp);
    inventory(row,self);
    put(row,7,self.recoil?.[0],scales.recoilDegrees);
    put(row,8,self.ads);
    put(row,9,self.reloading);
    put(row,10,self.canFire);
    if (finite(nav?.yaw)) {
      put(row,14,Math.sin(nav.yaw));
      put(row,15,Math.cos(nav.yaw));
    }
    if (nav?.distance>=0) put(row,16,nav.distance,scales.navMetres);
    put(row,17,nav?.deltaY,scales.riseMetres);
    // Nine existing chest-height rays span +90 to -90 degrees, left to right.
    if (!senses.blind) for (let i=firstRay; i<=lastRay; i++) {
      const d=senses.clearance?.[i-firstRay];
      if (d>=0) put(row,i,d,scales.clearanceMetres);
    }
    contactFeatures(self,senses,state,time,sin,cos);
    heardFeatures(row,senses.heard);
    return row;
  }
  function mirrorMask(mask) {
    const copy=mask.slice();
    for (let i=firstRay; i<=lastRay; i++) copy[i]=mask[lastRay+firstRay-i];
    return copy;
  }
  const lateral=[1,14,28,31,34];
  function mirror(values) {
    const copy=mirrorMask(values);
    for (const i of lateral) if (copy[i]) copy[i]=-copy[i];
    return copy;
  }
  return Object.freeze({fields,scales,createState,encode,mirror,mirrorMask});
})();

// Recorder coordinates: +forward is along the view, +right strafes right.
// Yaw and pitch are deltas in radians (+left, +up), per simulation step.
globalThis.CPBotActions = (() => {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));
  function human(action) {
    return {forward:action.forward, right:action.right, yaw:action.yaw, pitch:action.pitch,
      held:action.held.slice(), pressed:action.pressed.slice(), released:action.released.slice(),
      commands:action.commands.map(c=>({...c}))};
  }

  function allowed(bot, native, dt, request, state) {
    if (!request || !native || !bot.alive || bot.human || !(dt>0 && dt<=.1) ||
        !Number.isFinite(request.forward) || !Number.isFinite(request.right) ||
        !Number.isFinite(request.yaw) || !Number.isFinite(request.pitch) ||
        !Array.isArray(request.held) || !Array.isArray(request.pressed) ||
        !['live','planted'].includes(state.phase)) return false;
    const target = native.target, nav = native.navContext;
    return !(target?.interact || target?.mustAdvance || target?.localPosition ||
      nav?.urgent || nav?.waitForAlly || nav?.entryJump || native.grenade ||
      native.switchTo || native.pickupDrop || native.interruptReload ||
      state.objective?.actor === bot.id ||
      ['plant','defuse','recover-bomb','rescue','recover-hostage','escort','escort-support'].includes(native.role));
  }

  // Authorize a subset of the existing controller's actions. The model cannot
  // specify targets, acquire fire rights, bypass reaction time, or apply hits.
  function steer(bot, native, request, dt, ai, view) {
    const held = key => request.held.includes(key);
    const active = key => held(key) || request.pressed.includes(key);
    const yaw = wrap((view.yaw || 0) + clamp(request.yaw, 3.9*dt));
    const pitch = clamp((view.pitch || 0) + clamp(request.pitch, 2.5*dt), 1.45);
    const aligned = Math.abs(wrap(yaw-native.yaw)) <= .08 && Math.abs(pitch-native.pitch) <= .06;
    const reload = native.reload || (active('reload') && !bot.reload);
    const fire = !!(native.fire && active('fire') && aligned && native.aimDirection &&
      (native.enemyId || native.coverPoint) && !reload && !bot.reload);
    // Recompute the firing ray from the accepted turn. The line-of-sight
    // check still uses the native sample and the host resolves actual spread.
    ai.syncView(bot, yaw, pitch);
    const c = Math.cos(pitch);
    return {...native, yaw, pitch, reload, fire, crouching:held('crouch'),
      walking:held('walk') && !held('crouch'),
      aimDirection:native.aimDirection && {x:Math.sin(yaw)*c,y:Math.sin(pitch),z:Math.cos(yaw)*c}};
  }

  function create({nav,getAI,getMatch}) {
    const slots = new Map();
    const reset = () => slots.clear();
    const motion = bot => slots.get(bot)?.motion;
    const detach = nav.attachMotor({
      motion,
      idleSpeed:bot=>motion(bot) ? getMatch().speed(bot) : 0,
      record(bot,x,z,speed,jump,input) {
        const slot = slots.get(bot);
        if (!slot) return;
        const a = slot.action;
        if (input) {
          a.forward = input.forward;
          a.right = input.right;
        } else if (speed>0) {
          const s = Math.sin(bot.yaw), c = Math.cos(bot.yaw);
          a.forward = clamp((s*x + c*z)/speed,1);
          a.right = clamp((-c*x + s*z)/speed,1);
        }
        if (jump) {
          a.pressed.push('jump');
          a.held.push('jump');
        }
      },
    });

    function control(bot, native, dt, request, view=bot) {
      if (!native || bot.human || !bot.alive) {
        slots.delete(bot);
        return native;
      }
      const prev = slots.get(bot);
      const use = allowed(bot,native,dt,request,getMatch().state) && !nav.landingCrouch(bot);
      const cmd = use ? steer(bot,native,request,dt,getAI(),view) : native;
      const held = [], commands = [];
      if (cmd.crouching) held.push('crouch');
      if (cmd.walking) held.push('walk');
      if (cmd.fire) held.push('fire');
      if (cmd.reload) held.push('reload');
      if (cmd.scoped) held.push('ads');
      if (cmd.target?.interact) held.push('interact');
      if (cmd.switchTo) commands.push({kind:'switch', value:cmd.switchTo});
      const before = prev?.action.held || [];
      const action = {
        forward:0, right:0,
        yaw:wrap((cmd.yaw ?? view.yaw ?? 0) - (view.yaw ?? cmd.yaw ?? 0)),
        pitch:(cmd.pitch ?? view.pitch ?? 0) - (view.pitch || 0),
        held, pressed:held.filter(k=>!before.includes(k)), released:before.filter(k=>!held.includes(k)),
        commands,
      };
      const jump = use && (request.pressed.includes('jump') || request.held.includes('jump'));
      const movement = use ? {forward:clamp(request.forward,1),right:clamp(request.right,1),
        jump:jump && !prev?.jump} : null;
      // A fresh action per recorded tick remains stable across later updates.
      // In particular noteShot() clears the native fire flag during this step.
      slots.set(bot,{action, motion:movement, jump, source:use ? 'model' : 'native'});
      return cmd;
    }
    return {control, reset, action:bot=>slots.get(bot)?.action, source:bot=>slots.get(bot)?.source,
      dispose(){detach();reset();}};
  }
  return {human,create};
})();

// Build the same raw, pre-command observation as the human recorder. Only
// the listener's own sensor samples are eligible. Never look up an enemy by id.
function observeBotSeat(bot, host, clearance, t) {
  const p = bot.position, v = host.nav.velocity(bot), gun = bot.ammo[bot.weapon];
  const state = host.getMatch().state, o = state.objective;
  const {yaw,pitch,visible,sound} = host.getAI().observation(bot);
  const recoil = [bot.punch?.x || 0,bot.punch?.y || 0];
  const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
  const bearing = point => wrap(Math.atan2(point.x-p.x,point.z-p.z)-yaw);
  const waypoint = host.nav.status(bot).waypoint;
  const blind = host.blinded(bot) || bot.blindedUntil > state.elapsed;
  const height = host.eyeHeight(bot);
  const senses = {blind,visible:[],heard:[],
    ...(blind ? {clearance:Array(9).fill(-1),clearanceAge:-1} : clearance({position:p,yaw},height,t)),
    objective:{using:o.actor===bot.id ? o.action : null, carrying:o.carrier===bot.id,
      escorting:o.hostages?.some(h=>h.leader===bot.id && !h.rescued && h.health>0) || false, vip:!!bot.isVip}};
  if (!blind && visible) {
    const point = visible.point;
    const dx = point.x-p.x, dz = point.z-p.z, dy = point.y-p.y-height;
    senses.visible.push({kind:'enemy',slot:visible.id,age:visible.age,
      yaw:wrap(bearing(point)-recoil[1]*Math.PI/180),
      pitch:Math.atan2(dy,Math.hypot(dx,dz))-pitch+recoil[0]*Math.PI/180,
      distance:Math.hypot(dx,dy,dz)});
  }
  if (sound && sound.age<.75) {
    const sector = Math.PI/8;
    senses.heard.push({yaw:Math.round(bearing(sound.position)/sector)*sector,age:sound.age});
  }
  return {self:{pos:[p.x,p.y,p.z],vel:[v?.x??0,v?.y??0,v?.z??0],
    yaw:wrap(yaw-Math.PI),pitch,grounded:!!bot.onGround,crouched:!!bot.crouching,
    weapon:bot.weapon??null,health:bot.health,ammo:gun?.ammo??0,reserve:gun?.reserve??0,
    recoil,ads:Number(!!bot.scoped),reloading:!!bot.reload,
    canFire:!blind && !bot.reload && gun?.ammo>0 && !(bot.cooldown>0) &&
      !(bot.drawUntil>state.elapsed) && !(bot.scoped && bot.scopeReadyAt>state.elapsed)},
    nav:waypoint ? {yaw:bearing(waypoint),distance:Math.hypot(waypoint.x-p.x,waypoint.z-p.z),
      deltaY:waypoint.y-p.y} : null,senses};
}

// Optional synchronous policy seam. Each callback gets borrowed feature and
// validity buffers, oldest decision first. No reference to match state escapes.
function createBotDecisions(policy) {
  const slots = new Map(), step = 1/16, width = CPBotObservations.fields.length;
  let next = 0;
  function input(seat,t) {
    let slot = slots.get(seat.id);
    if (!slot) {
      slot = {state:CPBotObservations.createState(), input:{id:seat.id,
        values:new Float32Array(width*4),mask:new Uint8Array(width*4)}};
      slots.set(seat.id,slot);
    }
    const sample = t>next+1e-8 && slot.previous ? slot.previous : {obs:seat.obs,t};
    const row = CPBotObservations.encode(sample.obs,slot.state,sample.t);
    for (const name of ['values','mask']) {
      const history = slot.input[name];
      history.copyWithin(0,width);
      history.set(row[name],width*3);
    }
    return slot.input;
  }
  function begin(seats,t) {
    if (t+1e-8>=next) {
      const batch = seats.map(seat=>input(seat,t));
      const result = policy(batch);
      if (!Array.isArray(result) || result.length!==batch.length) throw Error('Expected one command or null per bot');
      for (const [i,seat] of seats.entries()) {
        const slot = slots.get(seat.id);
        slot.command = result[i];
        // A variable-rate tick can start after the nominal decision time.
        // Consume the entire turn before the next deadline, even at 30/60 Hz.
        slot.duration = slot.remaining = next+step-t;
      }
      next+=step;
    }
    for (const seat of seats) {
      const slot = slots.get(seat.id);
      if (slot) slot.previous = {obs:seat.obs,t};
    }
  }
  function request(bot,dt) {
    const slot = slots.get(bot.id), a = slot?.command;
    if (!a || !Array.isArray(a.pressed) || !Array.isArray(a.held) ||
        !Number.isFinite(a.yaw) || !Number.isFinite(a.pitch)) return null;
    const first = slot.remaining===slot.duration;
    const weight = Math.min(dt,slot.remaining)/slot.duration;
    slot.remaining = Math.max(0,slot.remaining-dt);
    return {forward:a.forward,right:a.right,yaw:a.yaw*weight,pitch:a.pitch*weight,
      held:a.held,pressed:first ? a.pressed : []};
  }
  return {begin,request,reset(){slots.clear(); next=0;}};
}

// Browser policy v1. Compile and pack once on opt-in. Each decision shares
// a single batch and two work buffers, including on the JavaScript path.
globalThis.CPBotInference = (() => {
  'use strict';
  const maxRows=10, history=144, stride=31;
  const sizes=[288,128,128,128,stride];
  const actions=['forward','right','crouch','jump','walk','fire','reload','yaw','pitch'];
  const widths=[3,3,1,1,1,1,1,11,9];
  const yaw=[-3.9/16,-.13,-.062,-.027,-.01,0,.01,.027,.062,.13,3.9/16];
  const pitch=[-2.5/16,-.038,-.013,-.004,0,.004,.013,.038,2.5/16];
  const same=(a,b)=>Array.isArray(a) && a.length===b.length && b.every((v,i)=>a[i]===v);
  const digest=value=>typeof value==='string' && /^[a-f0-9]{64}$/.test(value);

  function validate(manifest,buffer) {
    const {fields,scales}=CPBotObservations;
    const spec=manifest?.spec;
    if (manifest?.format!=='chokepoint.browser-policy.v1' ||
        !digest(manifest.sha256) || !digest(manifest.checkpointSha256) ||
        spec?.architecture!=='chokepoint.mlp.v1' || spec.hz!==16 || spec.history!==4 ||
        !same(spec.observations,fields) || Object.keys(scales).some(k=>spec.scales?.[k]!==scales[k]) ||
        !same(spec.input_layout,['observations_oldest_first','availability_oldest_first']) ||
        spec.input_dim!==sizes[0] || !same(spec.hidden,sizes.slice(1,-1)) || spec.activation!=='relu' ||
        spec.output_dim!==stride || !same(spec.actions,actions) || !same(spec.movement_classes,[-1,0,1]) ||
        !same(spec.yaw_bins,yaw) || !same(spec.pitch_bins,pitch) ||
        spec.angle_units!=='radians_per_decision' || spec.binary_logit_threshold!==0 ||
        !Array.isArray(spec.heads) || spec.heads.length!==actions.length ||
        !Array.isArray(manifest.layers) || manifest.layers.length!==4)
      throw Error('Incompatible bot policy schema');
    let offset=0;
    for (let i=0;i<actions.length;i++) {
      const head=spec.heads[i], width=widths[i];
      if (head?.name!==actions[i] || head.width!==width || head.offset!==offset ||
          head.loss!==(width===1?'bce_with_logits':'cross_entropy')) throw Error('Invalid bot output layout');
      offset+=width;
    }
    let floats=0;
    for (let i=0;i<4;i++) {
      const layer=manifest.layers[i], input=sizes[i], output=sizes[i+1];
      if (layer?.input!==input || layer.output!==output || layer.weights!==floats ||
          layer.bias!==floats+input*output) throw Error('Invalid bot weight layout');
      floats=layer.bias+output;
    }
    if (manifest.bytes!==floats*4 || buffer?.byteLength!==floats*4) throw Error('Invalid bot weight size');
  }

  // WebAssembly implementation of the inference kernel.
  const KERNEL='AGFzbQEAAAABjICAgAABYAh/f39/f39/fwACuoCAgAACA2Vudg9fX2xpbmVhcl9tZW1vcnkCAAADZW52GV9faW5kaXJlY3RfZnVuY3Rpb25fdGFibGUBcAAAA4KAgIAAAQAHiYCAgAABBWRlbnNlAAAKgYOAgAAB/gIECH8EewJ/AXsgBEECdCEIQQAhCQJAA0AgCSAFTw0BIAMgCUECdCIKaiELIAEgCmohDCACIAkgBGxBAnRqIQ1BACEOIAAhDwNAAkAgDiAGRw0AIAlBEGohCQwCCyAL/QAAMCEQIAv9AAAgIREgC/0AABAhEiAL/QAAACETIA8hFCAEIRUgDSEKA0ACQCAVDQACQCAHRQ0AIBD9DAAAAAAAAAAAAAAAAAAAAAAiFv3rASEQIBEgFv3rASERIBIgFv3rASESIBMgFv3rASETCyAMIA4gBWxBAnRqIgogEP0LADAgCiAR/QsAICAKIBL9CwAQIAogE/0LAAAgDyAIaiEPIA5BAWohDgwCCyAVQX9qIRUgCv0AAAAgFP0JAAAiFv3mASAT/eQBIRMgFiAKQTBq/QAAAP3mASAQ/eQBIRAgFiAKQSBq/QAAAP3mASAR/eQBIREgCkEQav0AAAAgFv3mASAS/eQBIRIgFEEEaiEUIApBwABqIQoMAAsLCwsLAJ6AgIAAB2xpbmtpbmcCCI+AgIAAAgCkAQAFZGVuc2UFkAEAAJ2BgIAAD3RhcmdldF9mZWF0dXJlcwkrC2J1bGstbWVtb3J5Kw9idWxrLW1lbW9yeS1vcHQrFmNhbGwtaW5kaXJlY3Qtb3ZlcmxvbmcrCm11bHRpdmFsdWUrD211dGFibGUtZ2xvYmFscysTbm9udHJhcHBpbmctZnB0b2ludCsPcmVmZXJlbmNlLXR5cGVzKwhzaWduLWV4dCsHc2ltZDEyOA==';
  function simd(bytes) {
    if (typeof WebAssembly==='undefined' || typeof atob==='undefined') return null;
    try {
      const pages=Math.ceil(bytes/65536);
      const memory=new WebAssembly.Memory({initial:pages,maximum:pages});
      const code=Uint8Array.from(atob(KERNEL),c=>c.charCodeAt(0));
      const module=new WebAssembly.Module(code);
      const instance=new WebAssembly.Instance(module,{env:{
        __linear_memory:memory,
        __indirect_function_table:new WebAssembly.Table({initial:0,element:'anyfunc'}),
      }});
      return {dense:instance.exports.dense, buffer:memory.buffer};
    } catch {
      // Older browsers, and sites with a CSP that disallows WebAssembly.
      return null;
    }
  }

  // Same tiles, no compiler or SIMD required. Offsets here count floats.
  function denseJS(m,x,y,weights,bias,dim,width,rows,relu) {
    for (let tile=0;tile<width;tile+=16) {
      for (let row=0;row<rows;row++) {
        for (let col=0;col<16;col+=4) {
          const b=bias+tile+col, out=y+row*width+tile+col;
          let a0=m[b], a1=m[b+1], a2=m[b+2], a3=m[b+3];
          let w=weights+tile*dim+col;
          for (let j=x+row*dim,end=j+dim;j<end;j++,w+=16) {
            const v=m[j];
            if (v===0) continue; // Masked history and inactive ReLUs.
            a0+=v*m[w]; a1+=v*m[w+1]; a2+=v*m[w+2]; a3+=v*m[w+3];
          }
          m[out]=relu?Math.max(0,a0):a0;
          m[out+1]=relu?Math.max(0,a1):a1;
          m[out+2]=relu?Math.max(0,a2):a2;
          m[out+3]=relu?Math.max(0,a3):a3;
        }
      }
    }
  }

  function create(manifest,buffer) {
    validate(manifest,buffer);
    // The only padding is one extra logit on the final layer. Store each
    // output tile in input-major order for contiguous 16-neuron weight loads.
    let cursor=16; // Keep WebAssembly pointers aligned and non-null.
    const layers=manifest.layers.map(({input,output})=>{
      const width=(output+15)&~15, w=cursor, b=w+width*input;
      cursor=b+width;
      return {input,width,w,b};
    });
    const first=cursor, second=first+maxRows*sizes[0];
    const bytes=(second+maxRows*sizes[1])*4;
    const wasm=simd(bytes);
    const m=new Float32Array(wasm ? wasm.buffer : new ArrayBuffer(bytes));
    const data=new DataView(buffer);
    for (let k=0;k<layers.length;k++) {
      const {input,w,b}=layers[k], {output,weights,bias}=manifest.layers[k];
      for (let i=0;i<output;i++) {
        const base=w+(i&~15)*input+(i&15);
        for (let j=0;j<input;j++) m[base+j*16]=data.getFloat32((weights+i*input+j)*4,true);
        m[b+i]=data.getFloat32((bias+i)*4,true);
      }
    }
    for (let i=0;i<cursor;i++) if (!Number.isFinite(m[i])) throw Error('Non-finite bot weights');
    const logits=new Float32Array(maxRows*stride);
    const views=Array.from({length:maxRows+1},(_,n)=>logits.subarray(0,n*stride));

    // The return value is borrowed until the next call. Back-to-back batches
    // with different seat counts cannot expose stale rows to the decoder.
    function predict(batch) {
      const rows=batch.length;
      if (!Array.isArray(batch) || rows>maxRows) throw Error('Invalid bot batch size');
      for (let row=0;row<rows;row++) {
        const {values,mask}=batch[row], base=first+row*sizes[0];
        if (values.length!==history || mask.length!==history) throw Error('Invalid bot input width');
        for (let j=0;j<history;j++) {
          const valid=mask[j], v=values[j];
          if ((valid!==0 && valid!==1) || !Number.isFinite(v) || Math.abs(v)>1)
            throw Error('Invalid bot observation');
          m[base+j]=valid?v:0;
          m[base+history+j]=valid;
        }
      }
      for (let i=0;i<4;i++) {
        const {input,width,w,b}=layers[i];
        const x=i%2?second:first, y=i%2?first:second;
        if (wasm) wasm.dense(x*4,y*4,w*4,b*4,input,width,rows,i<3);
        else denseJS(m,x,y,w,b,input,width,rows,i<3);
      }
      for (let i=0;i<rows;i++) for (let j=0;j<stride;j++) {
        const v=m[first+i*layers[3].width+j];
        if (!Number.isFinite(v)) throw Error('Non-finite bot output');
        logits[i*stride+j]=v;
      }
      return views[rows];
    }
    return {predict,backend:wasm?'wasm-simd':'js'};
  }
  return Object.freeze({create});
})();

// Native 5v5 only. The network receives the same 16 Hz egocentric history
// as the trainer. Native control and map state never enter the inference call.
globalThis.CPBrowserPolicy = (() => {
  const wrap = x => Math.atan2(Math.sin(x),Math.cos(x));

  const modelName = 'bots-v3-b';

  async function load(postPlant=false) {
    const hash=window.CPBotModelHash;
    if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Missing model fingerprint');
    const abort = new AbortController();
    const timer = setTimeout(()=>abort.abort(),5000);
    try {
      const base = 'assets/ml/'+modelName;
      const integrity = 'sha256-'+btoa(String.fromCharCode(...hash.match(/../g).map(p=>parseInt(p,16))));
      const [header,weights] = await Promise.all([
        fetch(base+'.json?v='+hash,{signal:abort.signal}),
        fetch(base+'.bin?v='+hash,{signal:abort.signal,integrity}),
      ]);
      if (!header.ok || !weights.ok) throw Error('Bot model unavailable');
      const [manifest,bytes] = await Promise.all([header.json(),weights.arrayBuffer()]);
      if (manifest.sha256!==hash) throw Error('Unexpected model version');
      const model={manifest,kernel:CPBotInference.create(manifest,bytes)};
      // Defusal changes combat rules at the plant. Both phases share the
      // same network, including its preallocated inference buffers.
      return postPlant ? {...model,postPlant:model} : model;
    } finally {
      clearTimeout(timer);
      abort.abort();
    }
  }

  function best(scores,offset,n) {
    let winner=0;
    for (let j=1;j<n;j++) if (scores[offset+j]>scores[offset+winner]) winner=j;
    return winner;
  }

  // The nine heads share a packed output buffer. The motor accepts radians
  // per decision and separates held buttons from one-shot edges.
  function decode(scores,i,spec,out) {
    out.forward=best(scores,i,3)-1;
    out.right=best(scores,i+3,3)-1;
    out.held.length=out.pressed.length=0;
    if (scores[i+6]>0) out.held.push('crouch');
    if (scores[i+7]>0) out.pressed.push('jump');
    if (scores[i+8]>0) out.held.push('walk');
    if (scores[i+9]>0) out.held.push('fire');
    if (scores[i+10]>0) out.pressed.push('reload');
    out.yaw=spec.yaw_bins[best(scores,i+11,11)];
    out.pitch=spec.pitch_bins[best(scores,i+22,9)];
    return out;
  }

  function create({manifest,kernel,postPlant},roster,limit,isPlanted=()=>false) {
    const slots=new Map(), inputs=[], indices=[], results=[];
    const stats={model:manifest.sha256,epoch:manifest.epoch,backend:kernel.backend,
      postPlantModel:postPlant?.manifest.sha256??null,postPlantBatches:0,postPlantApplied:0,
      batches:0,predictions:0,peakBatch:0,lastBatch:0,inferenceMs:0,maxInferenceMs:0,
      applied:0,fireRequests:0};
    let specialist=false;
    function reset() {
      specialist=false;
      // Interleave both teams for a partial roster. Selection includes dead
      // players so a death never hands their controller to another seat.
      slots.clear();
      const bots=roster().filter(p=>!p.human);
      const ops=bots.filter(p=>p.team==='OPS'), mrc=bots.filter(p=>p.team==='MRC');
      for (let i=0;i<Math.max(ops.length,mrc.length);i++) {
        for (const bot of [ops[i],mrc[i]]) if (bot && slots.size<limit) {
          slots.set(bot.id,{command:{held:[],pressed:[]},delay:0});
        }
      }
    }
    reset();
    function predict(batch) {
      inputs.length=indices.length=0;
      results.length=batch.length;
      results.fill(null);
      for (let i=0;i<batch.length;i++) if (slots.has(batch[i].id)) {
        inputs.push(batch[i]);
        indices.push(i);
      }
      if (!inputs.length) return results;
      const start=performance.now();
      // Phase is public. Choose one network for the whole batch without
      // putting the timer, objective coordinates or team IDs into its input.
      specialist=!!postPlant && isPlanted();
      if (specialist) stats.postPlantBatches++;
      const logits=(specialist?postPlant.kernel:kernel).predict(inputs);
      for (let i=0;i<inputs.length;i++) {
        const input=inputs[i], slot=slots.get(input.id);
        const cmd=decode(logits,31*i,specialist?postPlant.manifest.spec:manifest.spec,slot.command);
        // Use the latest *sampled* sight flag as well as live authorization.
        if (input.mask[108+27] && input.values[108+27]===1) results[indices[i]]=cmd;
        else slot.delay=0;
      }
      const cost=performance.now()-start;
      stats.inferenceMs+=cost;
      stats.maxInferenceMs=Math.max(stats.maxInferenceMs,cost);
      stats.peakBatch=Math.max(stats.peakBatch,inputs.length);
      stats.lastBatch=inputs.length;
      stats.batches++;
      stats.predictions+=inputs.length;
      return results;
    }
    function guard(bot,native,request,view,obs,dt) {
      if (!request || !native) return null;
      const slot=slots.get(bot.id);
      if (!native.enemyId || obs.senses.blind || obs.senses.visible[0]?.slot!==native.enemyId ||
          !bot.onGround || bot.reload || native.reload || bot.weapon==='combat_knife' ||
          native.counterBrake || native.scoped || bot.scoped || bot.isVip) {
        slot.delay=0;
        return null;
      }
      if (postPlant && isPlanted()) {
        slot.delay=0;
        // Discard pending pre-plant input until the first specialist batch.
        // Don't defer a settled shot or interrupt a peek or move to cover.
        if (!specialist || native.fire || native.role==='peek' ||
            native.target?.position && (native.navContext?.combatStop || native.target.coverPartnerId))
          return null;
        const contact=obs.senses.visible[0];
        // A learned turn lasts four ticks. Dampen residual error using only
        // the listener's last visible sample, which already includes recoil.
        const gain=1-Math.exp(-18*dt);
        const feedback=Math.max(0,1-(contact.age??0)/.24)*.4;
        const turn=(delta,learned,error)=>(1-feedback)*(.65*delta+.35*learned)+feedback*gain*error;
        request.yaw=turn(wrap(native.yaw-view.yaw),request.yaw,contact.yaw);
        request.pitch=turn(native.pitch-view.pitch,request.pitch,contact.pitch);
        if (native.navContext?.combatStop) request.forward=request.right=0;
        request.pressed=[]; // Leave reload and traversal to native control.
        return request;
      }
      // Keep a native firing stop. Navigation separately protects objectives,
      // traversal, crowd avoidance, recovery and the landing crouch.
      if (native.navContext?.combatStop && !native.target?.position) {
        request.forward=request.right=0;
      }
      // The learned turn contributes to tracking without accumulating aim error.
      // Compare signed angles across the recorder's +/- pi boundary.
      const yaw=wrap(native.yaw-view.yaw), pitch=native.pitch-view.pitch;
      request.yaw=yaw+.35*(request.yaw-yaw);
      request.pitch=pitch+.35*(request.pitch-pitch);
      // A missed trigger can delay one decision. Never grant a shot that
      // the native controller did not authorize, or initiate a reload mid-duel.
      if (native.fire && !request.held.includes('fire')) {
        if (slot.delay>=1/16) return null;
        slot.delay+=dt;
      } else slot.delay=0;
      if (request.pressed.includes('reload')) {
        request.pressed=request.pressed.filter(k=>k!=='reload');
      }
      return request;
    }
    function applied(command) {
      stats.applied++;
      if (specialist) stats.postPlantApplied++;
      if (command.fire) stats.fireRequests++;
    }
    function diagnostics() {
      return {...stats,seats:[...slots.keys()],meanInferenceMs:stats.inferenceMs/Math.max(1,stats.batches)};
    }
    return {predict,guard,reset,applied,diagnostics};
  }
  return {modelName,load,create,decode};
})();

// Sample and apply exactly the same pre-command observations and guards in
// the browser recorder and the renderer-free simulation.
function sampleSeats(G, host, players, sensors, seats, segmentTime) {
  const batch=[];
  for (const bot of players) {
    if (!bot.alive || bot.human) continue;
    if (!sensors.has(bot)) sensors.set(bot,createGameplayClearance(G));
    const obs=observeBotSeat(bot,host,sensors.get(bot),segmentTime);
    const seat={id:bot.id,team:bot.team,obs,action:null,source:'native',events:[]};
    batch.push(seat);
    seats.set(bot,seat);
  }
  return batch;
}

function controlSeat(seat, bot, native, dt, decisions, runtime, motor) {
  let input=decisions?.request(bot,dt);
  const self=seat.obs.self;
  const view={yaw:self.yaw+Math.PI,pitch:self.pitch};
  if (runtime) input=runtime.guard(bot,native,input,view,seat.obs,dt);
  const command=motor.control(bot,native,dt,input,view);
  seat.action=motor.action(bot) ?? null;
  seat.source=motor.source(bot) ?? 'native';
  if (runtime && seat.source==='model') runtime.applied(command);
  return command;
}

// The caller supplies validated weights. No fetch, preferences, visibility
// handlers or recording in a headless match. A failed model is a test error.
export function createSimulationPolicy(G, host, model) {
  const roster = () => host.getMatch().state.players;
  const runtime = CPBrowserPolicy.create({...model, postPlant:model}, roster, 10,
    () => host.getMatch().state.phase === 'planted');
  const decisions = createBotDecisions(runtime.predict);
  const motor = CPBotActions.create(host);
  const seats = new Map(), sensors = new Map();
  let segmentTime = 0;
  return {
    begin(dt) {
      seats.clear();
      decisions.begin(sampleSeats(G, host, roster(), sensors, seats, segmentTime), segmentTime);
      segmentTime += dt;
    },
    control(bot, native, dt) {
      const seat = seats.get(bot);
      return seat ? controlSeat(seat, bot, native, dt, decisions, runtime, motor) : native;
    },
    reset() {
      seats.clear();
      sensors.clear();
      decisions.reset();
      motor.reset();
      runtime.reset();
      segmentTime = 0;
    },
    diagnostics: runtime.diagnostics,
  };
}

// One export-only archive per round. Human replays keep their v1 format and
// never depend on this recorder being enabled, loaded or successfully saved.
function installBotPolicy(G, rounds, host) {
  const query = new URLSearchParams(location.search);
  const postPlant = rounds.mode==='defusal';
  const count=Number(query.get('mlBots'));
  let seatLimit=Number.isInteger(count) && count>=1 && count<=10 ? count : 10;
  let capture = false;
  try { capture = localStorage.getItem('chokepoint.record.bots.v1')==='1' &&
    !['inspect','bench','show','cam','lab','dt','renderProfile'].some(k=>query.has(k)); }
  catch { /* Local storage may be unavailable. */ }
  const fr = window.CZMapLanguage?.language==='fr';
  let badge, motor, decisions, meta, frame, samples=[], writes=Promise.resolve(), queued=0;
  let runtime=null, model=null, revision=0, loading=false, warning, lastError=null;
  let sequence=0, elapsed=0, segmentTime=0, nextSave=1, nextBadge=0, gap=true;
  const sensors = new Map(), seats = new Map();
  const active = () => ['live','planted'].includes(rounds.state.phase);
  if (capture) {
    badge=document.createElement('span');
    badge.className='cp-recording cp-bot-recording';
    badge.hidden=true;
    document.body.append(badge);
  }
  function syncMotor() {
    if (capture || decisions) motor ??= CPBotActions.create(host);
    else { motor?.dispose(); motor=null; }
  }
  function fail(error) {
    if (!capture) return;
    capture=false;
    meta=frame=null;
    samples=[];
    syncMotor();
    console.error('[bot recorder]',error);
    badge.hidden=false;
    badge.textContent=fr ? 'Enregistrement des bots interrompu' : 'Bot recording stopped';
  }
  function flush(complete=false) {
    if (!meta || (!samples.length && !complete)) return writes;
    // Bound outstanding data on slow devices and keep writes in frame order.
    if (queued>=32) { fail(Error('Bot recording storage backlog')); return writes; }
    const header={...meta}, batch=samples;
    samples=[];
    queued++;
    writes=writes.then(()=>{
      if (capture) return CPGameplayStore.append(header,batch,complete);
    }).catch(fail).finally(()=>queued--);
    return writes;
  }
  function recordModel() {
    if (!meta || !runtime) return;
    meta.model=model.manifest.sha256;
    if (model.postPlant) meta.postPlantModel=model.postPlant.manifest.sha256;
  }
  function start() {
    meta={version:1,kind:'bots',id:CPGameplayStore.newId(),createdAt:Date.now(),build:window.CPGameplayBuild,
      matchId:rounds.matchId,round:rounds.state.round,seed:host.seed(),bots:host.bots,
      map:window.__CHOKEPOINT_MAP.id,variant:window.__CHOKEPOINT_MAP.variant,
      mapVersion:window.__CHOKEPOINT_MAP.version,mapHash:window.__CHOKEPOINT_MAP.hash,mapName:rounds.mapName,
      mode:rounds.mode,rules:rounds.rules,botCount:rounds.state.players.filter(p=>!p.human).length};
    recordModel();
  }
  function seal() {
    // The match can advance twice in one render frame across an objective
    // deadline. Snapshot the preceding substep before beginning another.
    if (frame) {
      for (const [bot,seat] of seats) {
        const p=bot.position;
        seat.result={pos:[p.x,p.y,p.z],health:Math.max(0,bot.health),weapon:bot.weapon??null,
          ammo:bot.ammo[bot.weapon]?.ammo??0};
      }
      samples.push(frame);
    }
    frame=null;
    seats.clear();
  }
  function interrupt() {
    seal();
    sensors.clear();
    motor?.reset();
    decisions?.reset();
    runtime?.reset();
    gap=true;
    segmentTime=nextBadge=0;
    if (capture) badge.hidden=true;
    return flush();
  }
  function finish(reason) {
    seal();
    if (meta) {
      meta.end=reason;
      if (sequence) flush(true);
      meta=null;
    }
    sequence=elapsed=0;
    nextSave=1;
    return interrupt();
  }
  function setController(policy) {
    if (policy!=null && typeof policy!=='function') throw TypeError('Expected a function or null');
    revision++;
    loading=false;
    runtime=null;
    warning?.remove();
    lastError=null;
    interrupt();
    decisions=policy ? createBotDecisions(policy) : null;
    syncMotor();
  }
  function fallback(error) {
    console.warn('[bot controller] Returning to scripted control',error);
    lastError=String(error.message || error);
    if (runtime || loading) {
      warning ??= document.createElement('span');
      warning.className='cp-policy-warning';
      warning.setAttribute('role','status');
      warning.textContent=fr ? 'Modèle indisponible · Bots programmés' : 'Model unavailable · Scripted bots active';
      document.body.append(warning);
      setTimeout(()=>warning.remove(),6500);
    }
    decisions=runtime=model=null;
    loading=false;
    motor?.reset();
    syncMotor();
  }
  const mode=()=>runtime ? 'ml' : decisions ? 'custom' : 'scripted';
  async function setMode(name,limit=seatLimit) {
    if (!['scripted','ml'].includes(name) || !Number.isInteger(limit) || limit<1 || limit>10)
      throw RangeError('Expected scripted or ml and a seat limit from 1 to 10');
    setController(null);
    if (name==='scripted') return mode();
    seatLimit=limit;
    loading=true;
    const token=revision;
    try {
      const loaded=model || await CPBrowserPolicy.load(postPlant);
      // Changing settings during a fetch takes priority over its completion.
      if (revision!==token) return mode();
      model=loaded;
      const selected=CPBrowserPolicy.create(loaded,()=>rounds.state.players,limit,()=>rounds.state.phase==='planted');
      setController(selected.predict);
      runtime=selected;
      recordModel();
    } catch (error) {
      if (revision===token) fallback(error);
    }
    return mode();
  }
  function begin(dt) {
    if (!motor || !active()) return;
    if (!(dt>0 && dt<=.051)) { interrupt(); return; }
    try {
      // Retain the previous step until now to also credit damage inflicted
      // between bot updates (e.g. by the human or by a timed grenade).
      seal();
      if (capture) {
        if (!meta) start();
        if (elapsed>=nextSave || samples.length>=96) { flush(); nextSave=elapsed+1; }
      }
      const batch = sampleSeats(G, host, rounds.state.players, sensors, seats, segmentTime);
      if (decisions) {
        try { decisions.begin(batch,segmentTime); }
        catch (error) {
          fallback(error);
          gap=true;
        }
      }
      if (capture) frame={i:sequence++,t:elapsed,dt,gap,seats:batch};
      gap=false;
      elapsed+=dt;
      segmentTime+=dt;
    } catch (error) {
      if (decisions) fallback(error);
      fail(error);
      syncMotor();
    }
  }
  function control(bot,native,dt) {
    const seat=seats.get(bot);
    if (!motor || !seat) return native;
    return controlSeat(seat, bot, native, dt, decisions, runtime, motor);
  }
  const eventTypes=new Set(['shot','damage','death','reload','roundEnd','planted','defused','hostageRescued','vipEscaped']);
  function event(e) {
    if (!frame || !eventTypes.has(e.type)) return;
    const data={type:e.type==='shot' ? 'fire' : e.type,at:elapsed};
    for (const k of ['player','attacker','amount','weapon','hitgroup','winner','reason','site'])
      if (typeof e[k]==='string' || Number.isFinite(e[k])) data[k]=e[k];
    for (const seat of frame.seats) {
      if (seat.id===e.player || seat.id===e.attacker || e.type==='roundEnd') {
        seat.events.push(data);
      }
    }
  }
  function end() {
    if (!motor) return;
    if (frame) {
      if (elapsed>=nextBadge) {
        badge.textContent=(fr ? 'ENR. BOTS  ' : 'REC BOTS  ')+CPGameplayFormat.time(elapsed);
        badge.hidden=false;
        nextBadge=Math.floor(elapsed)+1;
      }
    }
    if (!active() && !gap) finish('round');
  }
  syncMotor();
  G.events.on('game:state',e=>{if (motor && e.state!=='playing') interrupt();});
  document.addEventListener('visibilitychange',()=>{if (motor && document.hidden) interrupt();});
  window.addEventListener('pagehide',e=>e.persisted ? interrupt() : finish('exit'));
  let initial=query.get('policy');
  if (initial!=='ml' && initial!=='scripted') {
    try { initial=localStorage.getItem('chokepoint.bot.policy.v1'); } catch { /* Use the default. */ }
  }
  const ready=initial!=='scripted' && !['playback','inspect','bench','show','lab','renderProfile'].some(k=>query.has(k))
    ? setMode('ml') : null;
  return {begin,control,event,end,finish,setController,setMode,ready,reset:()=>finish('reset'),
    get mode(){return mode();},get loading(){return loading;},
    diagnostics:()=>({mode:mode(),loading,error:lastError,...runtime?.diagnostics()}),
    get recording(){return !!meta && !badge.hidden;}};
}

// Collision-derived tactical positions. Inputs are the bot's remembered threat
// position, never a live enemy reference. Queries are intentionally bounded;
// callers should retain results briefly and fall back to objectives on null.

export { installBotPolicy };
