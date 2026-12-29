import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createCPFootsteps} from '../engine/simulation/sounds.js';
import {createNodeMatch} from '../tools/frimas-headless.mjs';

// The atlas resolves its own URLs when loaded. Tests read only the authored
// frame metadata and record which strip the real spectator renderer draws.
globalThis.location = {href:'https://example.invalid/'};
const {createSnapshotCues, createSpectatorWeapon} = await import('../engine/spectator.js');
const {VintageAssets} = await import('../engine/sprites/atlas.js');

function fixture() {
  const sounds=[], actor={id:'OPS-0',team:'OPS',skin:'navtac',networkHuman:true,networkWeapon:{aim:0}};
  const cues = createSnapshotCues(()=>actor,{
    emitGameplaySound:e=>sounds.push(e), audioMaterialAt:()=> 'snow',
  });
  const player={id:actor.id,human:true,alive:true,position:{x:43,y:6,z:11},onGround:true,
    weapon:'rh_45_covert',ammo:{rh_45_covert:{ammo:12}},movement:{},scopeLevel:0};
  function send(elapsed,changes={},frame={},fresh=false,hidden=false) {
    Object.assign(player,changes);
    const p=structuredClone(player);
    Object.assign(actor,p,{human:false});
    cues({elapsed,players:[p],phase:'live',events:[],equipment:[],...frame},fresh,hidden);
  }
  return {actor,sounds,send};
}

test('Confirmed jump and landing play once despite a midair tuck and client prediction',()=>{
  const {actor,sounds}=fixture();
  const game=createNodeMatch({humans:[actor.id,'OPS-1']});
  while (game.state.phase==='freeze') game.step();
  const source=game.state.players.find(p=>p.id===actor.id);
  const sample=createSnapshotCues(()=>actor,{
    emitGameplaySound:e=>sounds.push(e), audioMaterialAt:()=> 'snow',
  });
  const steps=createCPFootsteps(e=>sounds.push(e),()=> 'snow');
  for (let i=0;i<65;i++) {
    game.step({[actor.id]:{jump:i===3,crouch:i>10 && i<24}});
    actor.position=source.position;
    actor.onGround=source.onGround;
    steps.sample(actor,1/60);
    if (i%3===0) sample({phase:'live',elapsed:game.state.elapsed,events:[],equipment:[],
      players:[{id:actor.id,human:true,alive:true,onGround:actor.onGround,
        position:{...source.position},crouching:source.crouching}]});
  }
  assert.deepEqual(sounds.map(s=>s.type),['jump','land']);
  assert.ok(sounds.every(s=>s.source===actor && s.local===false));
  assert.equal(sounds[1].audioMaterial,'snow');
  assert.ok(Math.abs(sounds[1].landingSpeed-CZ.movement.jumpImpulse)<.1);
});

test('Confirmed modes do not replay on repeated packets, respawn, rejoin, reveal or observation grants',()=>{
  const {sounds,send}=fixture();
  send(1);
  send(1.05,{silencerUntil:4.05});
  send(1.1);
  send(4.1,{silencerUntil:0,ammo:{rh_45_covert:{ammo:12,silenced:true}}});
  send(4.2,{silencerUntil:7.2});
  send(4.3,{}, {},true);
  send(4.4,{alive:false});
  send(4.5,{alive:true});
  send(4.6,{position:null});
  send(4.7,{position:{x:0,y:1,z:0},onGround:false});
  send(4.8,{weapon:'volk_9x19',ammo:{volk_9x19:{ammo:20}}});
  send(4.9,{ammo:{volk_9x19:{ammo:20,burst:true}}});
  send(5,{weapon:'bauer_recon',ammo:{bauer_recon:{ammo:10}}});
  send(5.1,{scopeLevel:1});
  send(5.2,{scopeLevel:0,cooldown:1});
  send(6.2,{scopeLevel:1,cooldown:0});
  send(6.3,{}, {},false,true);
  send(6.4,{weapon:'rh_45_covert',movement:undefined,ammo:undefined,silencerUntil:undefined});
  const ammo={rh_45_covert:{ammo:12}};
  send(6.5,{observation:{ammo,silencerUntil:9.4}});
  send(9.6,{observation:{ammo,silencerUntil:0}});
  send(9.7,{observation:{ammo,silencerUntil:12.7}});
  assert.deepEqual(sounds.map(s=>s.type),['silencer','silencer','selector','scope','silencer']);
  assert.deepEqual(sounds.filter(s=>s.type==='silencer').map(s=>[s.enabled,s.local]),
    [[true,true],[false,true],[true,false]]);
});

test('Damage remains visible while aimed, with direction only for a known attacker',t=>{
  const element=()=>({
    style:{setProperty(key,value){ this[key]=value; }}, dataset:{}, children:[],
    setAttribute(){},append(...nodes){this.children.push(...nodes);},prepend(node){this.children.unshift(node);},
  });
  const dock=element(), arcs=element(), arc=element();
  arcs.append(arc);
  globalThis.innerHeight=720;
  globalThis.document={createElement:element,querySelector:()=>({cloneNode:()=>arcs})};
  t.after(()=>{delete globalThis.innerHeight;delete globalThis.document;});
  const feedback=CZ.createSpectatorFeedback(dock,{rotation:{y:0},fov:74});
  const p={id:'OPS-0',health:50,weapon:'combat_knife',position:{x:0,z:0}};
  const other={id:'MRC-1',position:null};
  const match={state:{elapsed:1},config:{health:100},getPlayer:id=>[p,other].find(a=>a.id===id)};
  const layer=dock.children[0], cross=layer.children[0];
  for (const attacker of [null,other.id]) {
    feedback.damage(match,{player:p.id,attacker,amount:25,time:1});
    feedback.update(match,p,false);
    assert.ok(cross.hidden && arc.hidden && !layer.hidden);
    assert.ok(layer.style['--damage']>0);
  }
  other.position={x:12,z:6};
  feedback.damage(match,{player:p.id,attacker:other.id,amount:25,time:1});
  feedback.update(match,p,false);
  assert.ok(cross.hidden && !arc.hidden && !arc.style.transform.includes('NaN'));
  match.state.elapsed=3;
  feedback.update(match,p);
  assert.ok(!cross.hidden && arc.hidden);
  assert.equal(layer.style['--damage'],0);
  const dot=layer.children[1];
  Object.assign(p,{weapon:'kron_552',networkWeapon:{aim:1},scopeLevel:0});
  feedback.update(match,p,false);
  assert.ok(cross.hidden && !dot.hidden);
  p.scopeLevel=1;
  feedback.update(match,p,false);
  assert.ok(cross.hidden && dot.hidden);
  p.weapon='combat_knife';
  feedback.update(match,p);
  assert.ok(!cross.hidden && dot.hidden);
  assert.equal(cross.dataset.reticle,'dot');
  p.weapon='moretti_twin_40';
  p.scopeLevel=0;
  p.primedGrenade={type:'frag_grenade'};
  feedback.update(match,p);
  assert.equal(cross.dataset.reticle,'grenade');
  p.primedGrenade=null;
  p.networkEquipment={item:'frag_grenade',clip:'throw'};
  feedback.update(match,p);
  assert.equal(cross.dataset.reticle,'grenade');
  p.networkEquipment=null;
  match.state.objective={actor:p.id,action:'defuse'};
  feedback.update(match,p,false);
  assert.ok(cross.hidden && dot.hidden,'no ADS dot while defusing');
  feedback.update(match,p);
  assert.ok(cross.hidden && dot.hidden);
  match.state.objective.actor=other.id;
  feedback.update(match,p);
  assert.equal(cross.dataset.reticle,'dynamic');
  assert.ok(!cross.hidden && dot.hidden);
  feedback.update(match,null);
  assert.ok(layer.hidden);
});

function renderer(t,actor,gear) {
  const ctx={clearRect(){},drawImage(){}};
  const canvas={style:{},dataset:{},getContext:()=>ctx,setAttribute(){},removeAttribute(){},toggleAttribute(){}};
  globalThis.document={createElement:()=>canvas};
  globalThis.window={devicePixelRatio:1};
  const load=VintageAssets.loadView;
  t.after(()=>{VintageAssets.loadView=load;delete globalThis.document;delete globalThis.window;});
  VintageAssets.loadView=async (_,id,key)=>{
    const file=new URL('../assets/vintage/'+key+'.json',import.meta.url);
    const {clips:frames,hudSize,frameDurationsMs}=JSON.parse(readFileSync(file,'utf8'));
    const frameEnds={};
    for (const [clip,durations] of Object.entries(frameDurationsMs)) {
      let total=0;
      frameEnds[clip]=durations.map(ms=>total+=ms/1000);
    }
    return {frames,hudSize,frameEnds,paintedPistol:key.startsWith('pistols/')};
  };
  const view=createSpectatorWeapon({...gear,renderer:{domElement:{clientWidth:1280,clientHeight:720,after(){}}}});
  return async (elapsed,weapon,expected,objective,watch=actor)=>{
    view.update(watch,{elapsed,objective});
    if (!gear) await view.ready(); // A prepared camera must paint synchronously on the very first frame.
    assert.equal(canvas.hidden,false);
    assert.equal(canvas.dataset.weapon,weapon);
    assert.equal(canvas.dataset.frame.split('/')[0],expected);
    return Number(canvas.dataset.frame.split('/')[1]);
  };
}

for (const source of ['vintageAssets','networkGear']) {
  test(source+' supplies the first death-camera frame and holstered sidearm without any live load',async t=>{
    const {actor}=fixture(), ready = new Map();
    const gear = {preparedView:key=>ready.get(key), acquire:()=>assert.fail('unprepared network view')};
    const draw = renderer(t,actor,{[source]:gear});
    const ids=['bauer_recon','kron_p28','combat_knife'];
    for (const id of ids) {
      const key=VintageAssets.viewKey(actor.skin,id,actor.team);
      ready.set(key,await VintageAssets.loadView(null,id,key));
    }
    VintageAssets.loadView=()=>assert.fail('unprepared Solo view');
    for (const weapon of ids) {
      Object.assign(actor,{weapon,alive:true});
      await draw(10,weapon,'idle');
    }
  });
}

test('defuse follows the watched operator through early cancellation, retry and completion',async t=>{
  const {actor}=fixture(), draw=renderer(t,actor), gun='rh_45_covert';
  Object.assign(actor,{weapon:gun,alive:true,hasDefusalKit:false});
  const work={planted:true,actor:actor.id,action:'defuse',progress:.016,required:10};
  const stopped={planted:true};
  const entry=await draw(1,'defuse','nokit_full',work);
  const reverse=await draw(1.01,'defuse','nokit_abort',stopped);
  assert.equal(reverse,3-entry);
  assert.equal(await draw(1.01,'defuse','nokit_abort',stopped),reverse);
  await draw(1.3,gun,'idle',stopped);
  actor.observation={hasDefusalKit:true};
  work.progress=2;work.required=5;
  await draw(3,'defuse','kit_full',work);
  assert.equal(await draw(3.02,'defuse','kit_abort',stopped),0);
  await draw(3.05,'defuse','kit_full',work);
  const finished={planted:true,resolution:'defused'};
  await draw(3.06,'defuse','kit_done',finished);
  assert.equal(await draw(3.9,'defuse','kit_done',finished),2);
  await draw(4,gun,'idle',finished);
  await draw(5,'defuse','kit_full',work);
  await draw(5.01,gun,'idle',work,{...actor,id:'OPS-1'});
  await draw(5.02,gun,'idle',stopped);
  await draw(6,'defuse','kit_full',work);
  await draw(6.01,gun,'idle',{...stopped,resolution:'exploded'});
});

test('A primed bot grenade replaces its gun in both local and network first-person views',async t=>{
  const {actor}=fixture(), draw=renderer(t,actor);
  Object.assign(actor,{weapon:'kz_47',primedGrenade:{type:'frag_grenade',remaining:.5}});
  await draw(1,'frag_grenade','pullpin');
  actor.primedGrenade={type:'smoke_grenade'};
  await draw(2,'smoke_grenade','hold');
  actor.primedGrenade=null;
  await draw(3,'kz_47','idle');
});

test('First-person spectator renders the owner’s confirmed knife, grenade, shell and empty-magazine strips',async t=>{
  const {actor,send}=fixture(), draw=renderer(t,actor);
  const knife='combat_knife', grenade='smoke_grenade', shotgun='moretti_auto12', pistol='rh_45_covert';
  const attack={type:'shot',player:actor.id,weapon:knife};
  send(1,{weapon:knife,cooldown:.3},{events:[{...attack,time:.95,contact:'miss'}]});
  await draw(1,knife,'slash1');
  send(1.4,{cooldown:1.05},{events:[{...attack,time:1.35,contact:'hit',secondaryKnife:true}]});
  await draw(1.4,knife,'stab_hit');
  send(2.5,{cooldown:0});
  await draw(2.5,knife,'idle');
  const gear={type:grenade,ownerId:actor.id};
  send(3,{}, {equipment:[{...gear,name:'pin'}]});
  await draw(3,grenade,'pullpin');
  send(4);
  await draw(4,grenade,'hold');
  send(4.1,{drawUntil:4.85},{equipment:[{...gear,name:'throw'}]});
  await draw(4.1,grenade,'throw');
  send(5);
  await draw(5,knife,'idle');
  const reload={weapon:shotgun,duration:1.5,remaining:1.5};
  send(6,{weapon:shotgun,reload,ammo:{[shotgun]:{ammo:3}}});
  await draw(6,shotgun,'reloadStart');
  send(6.8,{reload:{...reload,remaining:.7}});
  await draw(6.8,shotgun,'reloadInsert');
  send(8,{weapon:pistol,reload:{weapon:pistol,empty:true,duration:2.7,remaining:2},
    ammo:{[pistol]:{ammo:0,silenced:true}}});
  await draw(8,pistol,'reloadEmptySuppressed');
});
